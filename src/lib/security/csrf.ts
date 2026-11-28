import "server-only";

import { randomBytes, timingSafeEqual } from "node:crypto";

import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME } from "@/lib/constants";

export { CSRF_COOKIE_NAME, CSRF_HEADER_NAME };

const CSRF_TOKEN_BYTES = 32;

export function generateCsrfToken() {
  return randomBytes(CSRF_TOKEN_BYTES).toString("base64url");
}

export function isValidCsrfToken(
  cookieToken: string | undefined,
  headerToken: string | undefined,
) {
  if (!cookieToken || !headerToken) {
    return false;
  }

  const cookieValue = Buffer.from(cookieToken);
  const headerValue = Buffer.from(headerToken);

  if (cookieValue.length !== headerValue.length) {
    return false;
  }

  return timingSafeEqual(cookieValue, headerValue);
}
