import "server-only";

import { AppError } from "@/lib/errors/app-error";
import { getAdminFirestore } from "@/lib/firebase/admin";
import type { AuthenticatedUser } from "@/modules/auth/domain/session";
import { appendAuditEvent } from "@/server/repositories/audit.repository";
import {
  requireTenantContext,
  type TenantContext,
} from "@/server/services/membership.service";

const BACKUP_COLLECTIONS = [
  "customers",
  "jobTypes",
  "jobs",
  "paymentEvents",
  "paymentIdempotency",
  "members",
  "files",
  "auditEvents",
  "settings",
] as const;

const MAX_DOCS_PER_COLLECTION = 500;
const MAX_SERIALIZATION_DEPTH = 20;

type BackupCollectionName = (typeof BACKUP_COLLECTIONS)[number];

type JsonObject = { [key: string]: JsonValue };

type JsonValue = string | number | boolean | null | JsonValue[] | JsonObject;

type BackupDocument = JsonObject & { id: string };

export type BackupSnapshot = {
  generatedAt: string;
  businessId: string;
  business: BackupDocument;
  collections: Record<BackupCollectionName, BackupDocument[]>;
} & Record<BackupCollectionName, BackupDocument[]>;

function requireOwner(context: TenantContext) {
  if (context.membership.role !== "owner") {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }
}

function isSensitiveKey(key: string): boolean {
  const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, "");

  return (
    normalized.includes("secret") ||
    normalized.includes("password") ||
    normalized.includes("privatekey") ||
    normalized.includes("serviceaccount") ||
    normalized.includes("credential") ||
    normalized.includes("apikey") ||
    normalized.includes("token") ||
    normalized.includes("authorization") ||
    normalized === "csrf"
  );
}

function looksLikeSecret(value: string): boolean {
  return (
    value.includes("BEGIN PRIVATE KEY") ||
    value.includes("BEGIN RSA PRIVATE KEY") ||
    value.includes("service_account")
  );
}

function dateToIso(date: Date): string | null {
  const time = date.getTime();

  return Number.isFinite(time) ? date.toISOString() : null;
}

function toJsonValue(value: unknown, depth: number): JsonValue {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "string") {
    return looksLikeSecret(value) ? "[redacted]" : value;
  }

  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (value instanceof Date) {
    return dateToIso(value);
  }

  if (value instanceof Uint8Array) {
    return "[redacted]";
  }

  if (Array.isArray(value)) {
    if (depth >= MAX_SERIALIZATION_DEPTH) {
      return null;
    }

    return value.map((item) => toJsonValue(item, depth + 1));
  }

  if (typeof value !== "object" || depth >= MAX_SERIALIZATION_DEPTH) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const toMillis = record.toMillis;

  if (typeof toMillis === "function") {
    const millis = toMillis.call(value);

    if (typeof millis === "number" && Number.isFinite(millis)) {
      return dateToIso(new Date(millis));
    }
  }

  const toDate = record.toDate;

  if (typeof toDate === "function") {
    const date = toDate.call(value);

    if (date instanceof Date) {
      return dateToIso(date);
    }
  }

  if (typeof record.path === "string" && typeof record.id === "string") {
    return record.path;
  }

  if (
    typeof record.latitude === "number" &&
    typeof record.longitude === "number"
  ) {
    return {
      latitude: record.latitude,
      longitude: record.longitude,
    };
  }

  return serializeFields(record, depth + 1);
}

function serializeFields(data: Record<string, unknown>, depth = 0): JsonObject {
  const result: JsonObject = {};

  for (const [key, value] of Object.entries(data)) {
    if (isSensitiveKey(key) || value === undefined) {
      continue;
    }

    result[key] = toJsonValue(value, depth);
  }

  return result;
}

function serializeDocument(id: string, data: Record<string, unknown>) {
  return {
    ...serializeFields(data),
    id,
  };
}

export async function createBackupSnapshot(
  user: AuthenticatedUser,
  businessId: string,
): Promise<BackupSnapshot> {
  const context = await requireTenantContext(user, businessId, "business.read");

  requireOwner(context);

  const businessReference = getAdminFirestore()
    .collection("businesses")
    .doc(context.businessId);
  const businessSnapshot = await businessReference.get();

  if (!businessSnapshot.exists) {
    throw new AppError("NOT_FOUND", 404, "Business not found.");
  }

  const collectionSnapshots = await Promise.all(
    BACKUP_COLLECTIONS.map((name) =>
      businessReference.collection(name).limit(MAX_DOCS_PER_COLLECTION).get(),
    ),
  );
  const collections = Object.fromEntries(
    BACKUP_COLLECTIONS.map((name, index) => [
      name,
      collectionSnapshots[index].docs.map((document) =>
        serializeDocument(
          document.id,
          document.data() as Record<string, unknown>,
        ),
      ),
    ]),
  ) as Record<BackupCollectionName, BackupDocument[]>;
  const generatedAt = new Date().toISOString();
  const snapshot: BackupSnapshot = {
    generatedAt,
    businessId: context.businessId,
    business: serializeDocument(
      context.businessId,
      (businessSnapshot.data() ?? {}) as Record<string, unknown>,
    ),
    collections,
    ...collections,
  };
  const counts = Object.fromEntries(
    BACKUP_COLLECTIONS.map((name) => [name, collections[name].length]),
  );

  await appendAuditEvent({
    businessId: context.businessId,
    actorUid: context.user.uid,
    action: "backup.exported",
    resourceType: "backup",
    resourceId: context.businessId,
    metadata: { generatedAt, counts },
  });

  return snapshot;
}
