"use client";

import { getCsrfToken } from "@/lib/auth/client";
import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME } from "@/lib/constants";
import type { Customer } from "@/modules/customers/types";
import type { Job } from "@/modules/jobs/types";
import {
  ALLOWED_FILE_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
  type UploadAuthInput,
} from "@/modules/files/validation/file.schemas";

export type ApiEnvelope<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string } };

export type FileRecord = {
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

export type UploadAuthorization = {
  token: string;
  expire: number;
  signature: string;
  publicKey: string;
  fileId: string;
};

export type ImageKitUploadResult = {
  fileId: string;
  name?: string;
  url?: string;
  thumbnailUrl?: string;
  size?: number;
};

export type UploadProgressHandler = (percent: number) => void;

export { ALLOWED_FILE_MIME_TYPES, MAX_FILE_SIZE_BYTES };

type ApiFetchOptions = {
  method?: "GET" | "POST";
  body?: unknown;
};

function readCsrfCookie(): string | null {
  if (typeof document === "undefined") {
    return null;
  }

  const prefix = `${CSRF_COOKIE_NAME}=`;

  for (const part of document.cookie.split(";")) {
    const cookie = part.trim();

    if (cookie.startsWith(prefix)) {
      return decodeURIComponent(cookie.slice(prefix.length));
    }
  }

  return null;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const method = options.method ?? "GET";
  const headers: Record<string, string> = {};

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (method !== "GET") {
    headers[CSRF_HEADER_NAME] = readCsrfCookie() ?? (await getCsrfToken());
  }

  const response = await fetch(path, {
    method,
    credentials: "include",
    cache: "no-store",
    headers,
    ...(options.body !== undefined
      ? { body: JSON.stringify(options.body) }
      : {}),
  });
  const payload = (await response.json()) as ApiEnvelope<T>;

  if (!response.ok || !payload.success) {
    throw new Error(
      payload.success ? "Request failed." : payload.error.message,
    );
  }

  return payload.data;
}

export async function getFiles(businessId: string) {
  const path = `/api/v1/businesses/${encodeURIComponent(businessId)}/files?limit=100`;
  const data = await apiFetch<{ files: FileRecord[] }>(path);

  return data.files;
}

export function listUploadTargets(businessId: string) {
  const base = `/api/v1/businesses/${encodeURIComponent(businessId)}`;

  return apiFetch<{ customers: Customer[] }>(
    `${base}/customers?limit=100`,
  ).then(async (customersData) => {
    const jobsData = await apiFetch<{ jobs: Job[] }>(`${base}/jobs?limit=100`);

    return { customers: customersData.customers, jobs: jobsData.jobs };
  });
}

export function requestUploadAuthorization(
  businessId: string,
  input: UploadAuthInput,
) {
  const path = `/api/v1/businesses/${encodeURIComponent(businessId)}/files/upload-auth`;

  return apiFetch<UploadAuthorization>(path, { method: "POST", body: input });
}

function readUploadPayload(text: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(text);

    return value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function uploadErrorMessage(
  payload: Record<string, unknown> | null,
  status: number,
) {
  const message = payload?.message;

  if (typeof message === "string" && message.length > 0) {
    return message;
  }

  return `Upload failed (${status}).`;
}

export function uploadToImageKit({
  file,
  authorization,
  businessId,
  resourceType,
  onProgress,
}: {
  file: File;
  authorization: UploadAuthorization;
  businessId: string;
  resourceType: UploadAuthInput["resourceType"];
  onProgress?: UploadProgressHandler;
}): Promise<ImageKitUploadResult> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    const folderBusinessId = businessId
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 120);
    const resourceFolder = resourceType === "job" ? "jobs" : "customers";

    form.append("file", file, file.name);
    form.append("fileName", file.name);
    form.append("publicKey", authorization.publicKey);
    form.append("token", authorization.token);
    form.append("expire", String(authorization.expire));
    form.append("signature", authorization.signature);
    form.append("useUniqueFileName", "true");
    form.append("isPrivateFile", "true");
    form.append("folder", `/kaamflow/${folderBusinessId}/${resourceFolder}`);

    const request = new XMLHttpRequest();

    request.open(
      "POST",
      "https://upload.imagekit.io/api/v1/files/upload",
      true,
    );
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress?.(Math.round((event.loaded / event.total) * 100));
      }
    };
    request.onload = () => {
      const payload = readUploadPayload(request.responseText);

      if (request.status < 200 || request.status >= 300) {
        reject(new Error(uploadErrorMessage(payload, request.status)));
        return;
      }

      const remoteFileId =
        typeof payload?.fileId === "string" ? payload.fileId : "";

      if (!remoteFileId) {
        reject(new Error("ImageKit did not return a file ID."));
        return;
      }

      onProgress?.(100);
      resolve(payload as ImageKitUploadResult);
    };
    request.onerror = () => {
      reject(new Error("Upload failed. Check your connection and try again."));
    };
    request.send(form);
  });
}

export function completeFileUpload(
  businessId: string,
  fileId: string,
  remoteFileId: string,
) {
  const path = `/api/v1/businesses/${encodeURIComponent(businessId)}/files`;

  return apiFetch<{ file: FileRecord }>(path, {
    method: "POST",
    body: { fileId, remoteFileId },
  });
}
