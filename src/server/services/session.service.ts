import "server-only";

import { getAdminAuth } from "@/lib/firebase/admin";
import { AppError } from "@/lib/errors/app-error";
import {
  isRecentAuth,
  SESSION_DURATION_MS,
  type AuthenticatedUser,
} from "@/modules/auth/domain/session";
import {
  getActiveUser,
  markUserRevoked,
  upsertUserFromIdentity,
} from "@/server/repositories/user.repository";

type CreatedSession = {
  sessionCookie: string;
  user: AuthenticatedUser;
};

export async function createSession(idToken: string): Promise<CreatedSession> {
  const auth = getAdminAuth();

  let decoded;
  try {
    decoded = await auth.verifyIdToken(idToken);
  } catch {
    throw new AppError(
      "INVALID_CREDENTIALS",
      401,
      "Invalid or expired credentials.",
    );
  }

  if (!decoded.email_verified) {
    throw new AppError(
      "EMAIL_NOT_VERIFIED",
      403,
      "Verify your email before signing in.",
    );
  }

  if (!isRecentAuth(decoded.auth_time)) {
    throw new AppError(
      "RECENT_AUTH_REQUIRED",
      401,
      "Recent sign-in required. Please sign in again.",
    );
  }

  await upsertUserFromIdentity({
    uid: decoded.uid,
    email: decoded.email,
    emailVerified: decoded.email_verified,
    displayName: decoded.name,
    photoURL: decoded.picture,
  });

  let sessionCookie: string;
  try {
    sessionCookie = await auth.createSessionCookie(idToken, {
      expiresIn: SESSION_DURATION_MS,
    });
  } catch {
    throw new AppError(
      "INVALID_CREDENTIALS",
      401,
      "Invalid or expired credentials.",
    );
  }

  const user = await getActiveUser(decoded.uid);

  if (!user) {
    throw new AppError("ACCOUNT_INACTIVE", 403, "This account is not active.");
  }

  return { sessionCookie, user };
}

export async function verifySession(
  sessionCookie: string | undefined,
): Promise<AuthenticatedUser> {
  if (!sessionCookie) {
    throw new AppError("UNAUTHENTICATED", 401, "Authentication is required.");
  }

  const auth = getAdminAuth();

  let decoded;
  try {
    decoded = await auth.verifySessionCookie(sessionCookie, true);
  } catch {
    throw new AppError(
      "INVALID_SESSION",
      401,
      "Session is invalid or expired.",
    );
  }

  const user = await getActiveUser(decoded.uid);

  if (!user) {
    throw new AppError("ACCOUNT_INACTIVE", 403, "This account is not active.");
  }

  if (!user.emailVerified) {
    throw new AppError(
      "EMAIL_NOT_VERIFIED",
      403,
      "Verify your email before continuing.",
    );
  }

  return user;
}

export async function revokeSession(sessionCookie: string | undefined) {
  if (!sessionCookie) {
    return;
  }

  const auth = getAdminAuth();

  let decoded;
  try {
    decoded = await auth.verifySessionCookie(sessionCookie);
  } catch {
    return;
  }

  await auth.revokeRefreshTokens(decoded.uid);
  await markUserRevoked(decoded.uid);
}
