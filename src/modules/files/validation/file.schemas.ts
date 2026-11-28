import { z } from "zod";

import { AppError } from "@/lib/errors/app-error";

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export const ALLOWED_FILE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export const uploadAuthRequestSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.enum(ALLOWED_FILE_MIME_TYPES),
  size: z.number().int().positive().max(MAX_FILE_SIZE_BYTES),
  resourceType: z.enum(["job", "customer"]),
  resourceId: z.string().min(1).max(200),
});

export const uploadAuthSchema = uploadAuthRequestSchema;

export type UploadAuthInput = z.infer<typeof uploadAuthRequestSchema>;

export function parseUploadAuthRequest(body: unknown): UploadAuthInput {
  const result = uploadAuthRequestSchema.safeParse(body);

  if (!result.success) {
    throw new AppError(
      "INVALID_REQUEST",
      400,
      "File name, type, size or linked resource is invalid.",
    );
  }

  return result.data;
}
