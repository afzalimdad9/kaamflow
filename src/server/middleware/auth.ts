import "server-only";

import { connection, type NextRequest } from "next/server";

import {
  SESSION_COOKIE_NAME,
  type AuthenticatedUser,
} from "@/modules/auth/domain/session";
import { verifySession } from "@/server/services/session.service";

export async function requireApiUser(
  request: NextRequest,
): Promise<AuthenticatedUser> {
  await connection();

  return verifySession(request.cookies.get(SESSION_COOKIE_NAME)?.value);
}
