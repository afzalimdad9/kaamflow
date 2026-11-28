import { connection } from "next/server";

import { jsonSuccess } from "@/lib/api/response";
import { CSRF_COOKIE_NAME, generateCsrfToken } from "@/lib/security/csrf";
import { csrfCookieOptions } from "@/lib/security/cookies";
import { withApiHandler } from "@/server/middleware/api-handler";

export const GET = withApiHandler(async () => {
  await connection();

  const csrfToken = generateCsrfToken();
  const response = jsonSuccess({ csrfToken });

  response.cookies.set(CSRF_COOKIE_NAME, csrfToken, csrfCookieOptions());

  return response;
});
