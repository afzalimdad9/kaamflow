import "server-only";

import { createHmac, randomUUID } from "node:crypto";

import { AppError } from "@/lib/errors/app-error";

export type ImageKitUploadAuth = {
  token: string;
  expire: number;
  signature: string;
  publicKey: string;
};

export function createImageKitUploadAuth(): ImageKitUploadAuth {
  const publicKey = process.env.IMAGEKIT_PUBLIC_KEY;
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;

  if (!publicKey || !privateKey) {
    throw new AppError(
      "FILE_CONFIG_MISSING",
      500,
      "File storage is not configured.",
    );
  }

  const token = randomUUID();
  const expire = Math.floor(Date.now() / 1000) + 600;
  const signature = createHmac("sha1", privateKey)
    .update(token + expire)
    .digest("hex");

  return { token, expire, signature, publicKey };
}

export const getImageKitUploadAuth = createImageKitUploadAuth;
