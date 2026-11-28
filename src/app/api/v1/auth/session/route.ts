import { connection, type NextRequest } from "next/server";

import { jsonSuccess } from "@/lib/api/response";
import { readJsonBody } from "@/lib/api/request";
import { CSRF_COOKIE_NAME, generateCsrfToken } from "@/lib/security/csrf";
import {
  clearAuthCookies,
  csrfCookieOptions,
  sessionCookieOptions,
} from "@/lib/security/cookies";
import {
  SESSION_COOKIE_NAME,
  type AuthenticatedUser,
} from "@/modules/auth/domain/session";
import { parseSessionCreate } from "@/modules/auth/validation/session.schemas";
import { withApiHandler } from "@/server/middleware/api-handler";
import {
  createSession,
  revokeSession,
  verifySession,
} from "@/server/services/session.service";

type SessionResponse = {
  user: AuthenticatedUser;
  csrfToken: string;
};

export const POST = withApiHandler(
  async (request: NextRequest) => {
    const body = await readJsonBody(request);
    const { idToken } = parseSessionCreate(body);
    const { sessionCookie, user } = await createSession(idToken);

    const csrfToken = generateCsrfToken();
    const response = jsonSuccess<SessionResponse>({
      user,
      csrfToken,
    });

    response.cookies.set(
      SESSION_COOKIE_NAME,
      sessionCookie,
      sessionCookieOptions(),
    );
    response.cookies.set(CSRF_COOKIE_NAME, csrfToken, csrfCookieOptions());

    return response;
  },
  {
    csrf: true,
    rateLimit: { limit: 10, windowMs: 60000 },
  },
);

export const GET = withApiHandler(
  async (request: NextRequest) => {
    await connection();

    const user = await verifySession(
      request.cookies.get(SESSION_COOKIE_NAME)?.value,
    );

    return jsonSuccess(user);
  },
  { rateLimit: { limit: 120, windowMs: 60000 } },
);

export const DELETE = withApiHandler(
  async (request: NextRequest) => {
    const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;

    try {
      await revokeSession(sessionCookie);
    } catch {
      // A failed remote revocation must never prevent local session cleanup.
    }

    const response = jsonSuccess({ revoked: true });
    clearAuthCookies(response);

    return response;
  },
  {
    csrf: true,
    rateLimit: { limit: 20, windowMs: 60000 },
  },
);
