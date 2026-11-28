import { SESSION_COOKIE_NAME } from "@/lib/constants";

export { SESSION_COOKIE_NAME };

export const SESSION_DURATION_MS = 5 * 24 * 60 * 60 * 1000;
export const SESSION_MAX_AGE_SECONDS = Math.floor(SESSION_DURATION_MS / 1000);
export const RECENT_AUTH_WINDOW_SECONDS = 5 * 60;

export type AuthenticatedUser = {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  status: "active";
};

export function isRecentAuth(
  authTimeSeconds: number | undefined,
  nowMs = Date.now(),
) {
  if (
    typeof authTimeSeconds !== "number" ||
    !Number.isFinite(authTimeSeconds) ||
    authTimeSeconds <= 0
  ) {
    return false;
  }

  return nowMs / 1000 - authTimeSeconds <= RECENT_AUTH_WINDOW_SECONDS;
}
