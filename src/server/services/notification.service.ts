import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";

import type { Pagination } from "@/lib/api/pagination";
import { AppError } from "@/lib/errors/app-error";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { listAuditEvents } from "@/server/repositories/audit.repository";
import { listJobs } from "@/server/repositories/job.repository";
import { listPaymentEvents } from "@/server/repositories/payment.repository";
import type { TenantContext } from "@/server/services/membership.service";

const AUDIT_LIMIT = 100;
const JOB_LIMIT = 100;
const PAYMENT_LIMIT = 50;

export const NOTIFICATION_KINDS = [
  "job.assigned",
  "job.created",
  "job.ready",
  "job.delivered",
  "job.overdue",
  "job.balance_due",
  "job.reopened",
  "payment.recorded",
  "payment.refunded",
  "customer.created",
  "customer.updated",
  "member.added",
  "file.uploaded",
  "business.created",
  "activity",
] as const;

export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];
export type NotificationData = Record<string, string | number>;

export type NotificationItem = {
  id: string;
  kind: NotificationKind;
  createdAt: string | null;
  read: boolean;
  href: string | null;
  data: NotificationData;
};

export type NotificationResult = {
  notifications: NotificationItem[];
  total: number;
  unreadCount: number;
};

const auditKindByAction: Record<string, NotificationKind> = {
  "job.created": "job.created",
  "job.reopened": "job.reopened",
  "customer.created": "customer.created",
  "customer.updated": "customer.updated",
  "member.added": "member.added",
  "file.upload_authorized": "file.uploaded",
  "business.created": "business.created",
};

const skippedAuditActions = new Set([
  "job.status_changed",
  "job.assigned",
  "payment.recorded",
  "payment.duplicate_ignored",
  "demo.workspace_seeded",
]);

const readInputSchema = z
  .object({
    ids: z.array(z.string().min(1).max(200)).max(100).optional(),
    all: z.boolean().optional(),
  })
  .refine(
    (value) =>
      (value.all === true) !==
      (value.ids !== undefined && value.ids.length > 0),
    { message: "Provide ids or all." },
  );

export type NotificationReadInput = z.infer<typeof readInputSchema>;

export function parseNotificationReadInput(
  body: unknown,
): NotificationReadInput {
  const result = readInputSchema.safeParse(body);

  if (!result.success) {
    throw new AppError(
      "INVALID_REQUEST",
      400,
      "Notification selection is invalid.",
    );
  }

  return result.data;
}

function timestampToIso(value: unknown): string | null {
  if (typeof value === "string") {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (value && typeof value === "object") {
    const candidate = value as {
      toDate?: unknown;
      toMillis?: unknown;
    };

    if (typeof candidate.toDate === "function") {
      return (candidate.toDate.call(value) as Date).toISOString();
    }

    if (typeof candidate.toMillis === "function") {
      const millis = candidate.toMillis.call(value) as number;

      if (Number.isFinite(millis)) {
        return new Date(millis).toISOString();
      }
    }
  }

  return null;
}

function readStateCollection(ctx: TenantContext) {
  return getAdminFirestore()
    .collection("businesses")
    .doc(ctx.businessId)
    .collection("notificationReads");
}

async function readIdsForUser(ctx: TenantContext): Promise<string[]> {
  const snapshot = await readStateCollection(ctx).doc(ctx.user.uid).get();
  const ids: unknown = snapshot.get("readIds");

  return Array.isArray(ids)
    ? ids.filter((id): id is string => typeof id === "string")
    : [];
}

async function deriveNotifications(ctx: TenantContext) {
  const base = `/dashboard/${encodeURIComponent(ctx.businessId)}`;
  const [events, jobs, payments] = await Promise.all([
    listAuditEvents(ctx.businessId, { limit: AUDIT_LIMIT, offset: 0 }),
    listJobs(ctx.businessId, { limit: JOB_LIMIT, offset: 0 }),
    listPaymentEvents(ctx.businessId, { limit: PAYMENT_LIMIT, offset: 0 }),
  ]);
  const notifications = new Map<string, NotificationItem>();

  function add(item: NotificationItem) {
    if (!notifications.has(item.id)) {
      notifications.set(item.id, item);
    }
  }

  for (const rawEvent of events) {
    const event = rawEvent as typeof rawEvent & Record<string, unknown>;

    if (typeof event.id !== "string" || event.id.length === 0) {
      continue;
    }

    const action = typeof event.action === "string" ? event.action : "unknown";

    if (skippedAuditActions.has(action)) {
      continue;
    }

    const resourceType =
      typeof event.resourceType === "string" ? event.resourceType : "";
    const resourceId =
      typeof event.resourceId === "string" ? event.resourceId : "";

    add({
      id: `audit-${event.id}`,
      kind: auditKindByAction[action] ?? "activity",
      createdAt: timestampToIso(event.createdAt),
      read: false,
      href:
        resourceType === "job" && resourceId
          ? `${base}/jobs/${encodeURIComponent(resourceId)}`
          : null,
      data: { action, resourceType, resourceId },
    });
  }

  const today = new Date().toISOString().slice(0, 10);

  for (const job of jobs) {
    const title = job.title || "Untitled job";
    const href = `${base}/jobs/${encodeURIComponent(job.id)}`;
    const createdAt = job.updatedAt ?? job.createdAt;
    const balancePaisa = Number.isFinite(job.balancePaisa)
      ? Math.max(job.balancePaisa, 0)
      : 0;
    const data: NotificationData = {
      title,
      dueDate: job.dueDate ?? "",
      amountPaisa: balancePaisa,
    };

    if (job.assignedTo === ctx.user.uid) {
      add({
        id: `job-assigned-${job.id}`,
        kind: "job.assigned",
        createdAt,
        read: false,
        href,
        data,
      });
    }

    if (job.status === "ready") {
      add({
        id: `job-ready-${job.id}`,
        kind: "job.ready",
        createdAt,
        read: false,
        href,
        data,
      });
    }

    if (job.status === "delivered") {
      add({
        id: `job-delivered-${job.id}`,
        kind: "job.delivered",
        createdAt,
        read: false,
        href,
        data,
      });
    }

    if (job.dueDate && job.dueDate < today && job.status !== "delivered") {
      add({
        id: `job-overdue-${job.id}`,
        kind: "job.overdue",
        createdAt,
        read: false,
        href,
        data,
      });
    }

    if (balancePaisa > 0) {
      add({
        id: `job-balance-${job.id}`,
        kind: "job.balance_due",
        createdAt,
        read: false,
        href,
        data,
      });
    }
  }

  for (const payment of payments) {
    const amountPaisa = Number.isFinite(payment.amountPaisa)
      ? Math.abs(payment.amountPaisa)
      : 0;

    add({
      id: `payment-${payment.id}`,
      kind:
        payment.direction === "refund"
          ? "payment.refunded"
          : "payment.recorded",
      createdAt: payment.createdAt,
      read: false,
      href: `${base}/payments`,
      data: {
        amountPaisa,
        jobId: payment.jobId,
      },
    });
  }

  return [...notifications.values()].sort((left, right) => {
    const byTime = (right.createdAt ?? "").localeCompare(left.createdAt ?? "");

    return byTime === 0 ? left.id.localeCompare(right.id) : byTime;
  });
}

export async function getNotifications(
  ctx: TenantContext,
  pagination: Pagination,
): Promise<NotificationResult> {
  const [derived, readIds] = await Promise.all([
    deriveNotifications(ctx),
    readIdsForUser(ctx),
  ]);
  const readSet = new Set(readIds);
  const notifications = derived.map((item) => ({
    ...item,
    read: readSet.has(item.id),
  }));

  return {
    notifications: notifications.slice(
      pagination.offset,
      pagination.offset + pagination.limit,
    ),
    total: notifications.length,
    unreadCount: notifications.filter((item) => !item.read).length,
  };
}

export async function markNotificationsRead(
  ctx: TenantContext,
  input: NotificationReadInput,
): Promise<{ marked: number }> {
  const derived = await deriveNotifications(ctx);
  const validIds = new Set(derived.map((item) => item.id));
  const ids = input.all
    ? derived.map((item) => item.id)
    : (input.ids ?? []).filter((id) => validIds.has(id));

  if (ids.length === 0) {
    return { marked: 0 };
  }

  await readStateCollection(ctx)
    .doc(ctx.user.uid)
    .set(
      {
        readIds: FieldValue.arrayUnion(...ids),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

  return { marked: ids.length };
}
