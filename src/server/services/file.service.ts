import "server-only";

import { AppError } from "@/lib/errors/app-error";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { hasPermission } from "@/modules/authorization/permissions";
import {
  createImageKitUploadAuth,
  type ImageKitUploadAuth,
} from "@/modules/files/server/imagekit-upload-auth";
import type { UploadAuthInput } from "@/modules/files/validation/file.schemas";
import type { Pagination } from "@/lib/api/pagination";
import { appendAuditEvent } from "@/server/repositories/audit.repository";
import {
  createPendingFile,
  listFiles,
  markFileUploaded,
  type FileView,
} from "@/server/repositories/file.repository";
import type { TenantContext } from "@/server/services/membership.service";

export type AuthorizedUpload = {
  upload: ImageKitUploadAuth;
  fileId: string;
};

export type CompleteFileUploadInput = {
  fileId: string;
  remoteFileId: string;
};

export async function authorizeFileUpload(
  ctx: TenantContext,
  input: UploadAuthInput,
): Promise<AuthorizedUpload> {
  if (!hasPermission(ctx.membership.role, "files.write")) {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }

  const resourceCollection =
    input.resourceType === "job" ? "jobs" : "customers";
  const resourceSnapshot = await getAdminFirestore()
    .collection("businesses")
    .doc(ctx.businessId)
    .collection(resourceCollection)
    .doc(input.resourceId)
    .get();

  if (!resourceSnapshot.exists) {
    throw new AppError("RESOURCE_NOT_FOUND", 404, "Resource not found.");
  }

  const upload = createImageKitUploadAuth();
  const fileId = await createPendingFile(ctx.businessId, input, ctx.user.uid);

  await appendAuditEvent({
    businessId: ctx.businessId,
    actorUid: ctx.user.uid,
    action: "file.upload_authorized",
    resourceType: input.resourceType,
    resourceId: input.resourceId,
    metadata: {
      fileId,
      fileName: input.fileName,
      mimeType: input.mimeType,
      size: input.size,
    },
  });

  return { upload, fileId };
}

export async function listBusinessFiles(
  ctx: TenantContext,
  pagination: Pagination,
): Promise<FileView[]> {
  if (!hasPermission(ctx.membership.role, "files.write")) {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }

  return listFiles(ctx.businessId, pagination);
}

export async function completeFileUpload(
  ctx: TenantContext,
  input: CompleteFileUploadInput,
): Promise<FileView> {
  if (!hasPermission(ctx.membership.role, "files.write")) {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }

  const fileId = input.fileId.trim();
  const remoteFileId = input.remoteFileId.trim();

  if (!fileId || !remoteFileId) {
    throw new AppError("INVALID_REQUEST", 400, "File reference is invalid.");
  }

  const file = await markFileUploaded(ctx.businessId, fileId, remoteFileId);

  await appendAuditEvent({
    businessId: ctx.businessId,
    actorUid: ctx.user.uid,
    action: "file.upload_completed",
    resourceType: file.resourceType,
    resourceId: file.resourceId,
    metadata: {
      fileId: file.id,
      fileName: file.fileName,
      remoteFileId,
    },
  });

  return file;
}

export const createUploadAuth = authorizeFileUpload;
