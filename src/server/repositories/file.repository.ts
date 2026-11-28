import "server-only";

import { FieldValue } from "firebase-admin/firestore";

import type { Pagination } from "@/lib/api/pagination";
import { AppError } from "@/lib/errors/app-error";
import { getAdminFirestore } from "@/lib/firebase/admin";
import type { UploadAuthInput } from "@/modules/files/validation/file.schemas";

export type FileView = {
  id: string;
  businessId: string;
  fileName: string;
  mimeType: string;
  size: number;
  resourceType: "job" | "customer";
  resourceId: string;
  status: "pending" | "uploaded";
  remoteFileId: string | null;
  uploadedBy: string;
  createdAt: string | null;
};

type FileDocument = {
  id: string;
  get: (field: string) => unknown;
};

function filesCollection(businessId: string) {
  return getAdminFirestore()
    .collection("businesses")
    .doc(businessId)
    .collection("files");
}

function timestampToIso(value: unknown): string | null {
  if (
    value &&
    typeof value === "object" &&
    "toMillis" in value &&
    typeof (value as { toMillis?: unknown }).toMillis === "function"
  ) {
    const millis = (value as { toMillis: () => number }).toMillis();

    return Number.isFinite(millis) ? new Date(millis).toISOString() : null;
  }

  return typeof value === "string" ? value : null;
}

function toFileView(businessId: string, document: FileDocument): FileView {
  const remoteFileId = document.get("remoteFileId");

  return {
    id: document.id,
    businessId,
    fileName: String(document.get("fileName") ?? ""),
    mimeType: String(document.get("mimeType") ?? ""),
    size: Number(document.get("size") ?? 0),
    resourceType: document.get("resourceType") as FileView["resourceType"],
    resourceId: String(document.get("resourceId") ?? ""),
    status: document.get("status") as FileView["status"],
    remoteFileId: typeof remoteFileId === "string" ? remoteFileId : null,
    uploadedBy: String(document.get("uploadedBy") ?? ""),
    createdAt: timestampToIso(document.get("createdAt")),
  };
}

export async function createPendingFile(
  businessId: string,
  input: UploadAuthInput,
  uid: string,
): Promise<string> {
  const reference = filesCollection(businessId).doc();

  await reference.set({
    id: reference.id,
    businessId,
    fileName: input.fileName,
    mimeType: input.mimeType,
    size: input.size,
    resourceType: input.resourceType,
    resourceId: input.resourceId,
    status: "pending",
    remoteFileId: null,
    uploadedBy: uid,
    createdAt: FieldValue.serverTimestamp(),
  });

  return reference.id;
}

export async function listFiles(
  businessId: string,
  pagination: Pagination,
): Promise<FileView[]> {
  const snapshot = await filesCollection(businessId)
    .orderBy("createdAt", "desc")
    .limit(pagination.limit)
    .offset(pagination.offset)
    .get();

  return snapshot.docs.map((document) => toFileView(businessId, document));
}

export async function markFileUploaded(
  businessId: string,
  fileId: string,
  remoteFileId: string,
): Promise<FileView> {
  const reference = filesCollection(businessId).doc(fileId);

  return getAdminFirestore().runTransaction(async (transaction) => {
    const snapshot = await transaction.get(reference);

    if (!snapshot.exists || snapshot.get("businessId") !== businessId) {
      throw new AppError("FILE_NOT_FOUND", 404, "File record not found.");
    }

    if (
      snapshot.get("status") === "uploaded" &&
      snapshot.get("remoteFileId") === remoteFileId
    ) {
      return toFileView(businessId, snapshot);
    }

    if (snapshot.get("status") !== "pending") {
      throw new AppError(
        "FILE_CONFLICT",
        409,
        "This file record has already been finalized.",
      );
    }

    transaction.update(reference, {
      status: "uploaded",
      remoteFileId,
      uploadedAt: FieldValue.serverTimestamp(),
    });

    return toFileView(businessId, {
      id: reference.id,
      get: (field) => {
        if (field === "status") {
          return "uploaded";
        }

        if (field === "remoteFileId") {
          return remoteFileId;
        }

        return snapshot.get(field);
      },
    });
  });
}
