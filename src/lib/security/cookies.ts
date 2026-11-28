import "server-only";

import type { NextResponse } from "next/server";

import {
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
  isValidCsrfToken,
} from "@/lib/security/csrf";
import { isSameOrigin } from "@/lib/security/origin";
import {
  SESSION_MAX_AGE_SECONDS,
  SESSION_COOKIE_NAME,
} from "@/modules/auth/domain/session";

const isProduction = process.env.NODE_ENV === "production";

const baseCookieOptions = {
  path: "/",
  secure: isProduction,
  sameSite: "lax" as const,
};

export function sessionCookieOptions() {
  return {
    ...baseCookieOptions,
    httpOnly: true,
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export function csrfCookieOptions() {
  return {
    ...baseCookieOptions,
    httpOnly: false,
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export function clearedCookieOptions() {
  return {
    ...baseCookieOptions,
    httpOnly: true,
    maxAge: 0,
  };
}

export function clearAuthCookies(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE_NAME, "", clearedCookieOptions());
  response.cookies.set(CSRF_COOKIE_NAME, "", clearedCookieOptions());
}

export function readCsrfHeader(request: {
  headers: { get: (name: string) => string | null };
  cookies: { get: (name: string) => { value: string } | undefined };
}) {
  return isValidCsrfToken(
    request.cookies.get(CSRF_COOKIE_NAME)?.value,
    request.headers.get(CSRF_HEADER_NAME) ?? undefined,
  );
}

export function hasValidOrigin(request: {
  headers: { get: (name: string) => string | null };
  url: string;
}) {
  return isSameOrigin(
    request.headers.get("origin"),
    request.url,
    process.env.NEXT_PUBLIC_APP_URL,
  );
}
