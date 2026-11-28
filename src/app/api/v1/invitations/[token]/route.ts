import type { NextRequest } from "next/server";

import { jsonSuccess } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import { acceptInvitation } from "@/server/services/invitation.service";

type RouteContext = {
  params: Promise<{ token: string }>;
};

function readToken(value: string | undefined) {
  if (!value || !/^[A-Za-z0-9_-]{16,128}$/.test(value)) {
    throw new AppError("INVALID_REQUEST", 400, "Invitation token is invalid.");
  }

  return value;
}

export const POST = (request: NextRequest, context: RouteContext) =>
  withApiHandler(
    async (authenticatedRequest: NextRequest) => {
      const user = await requireApiUser(authenticatedRequest);
      const { token } = await context.params;
      const result = await acceptInvitation(user, readToken(token));

      return jsonSuccess(result);
    },
    { csrf: true, rateLimit: { limit: 20, windowMs: 60000 } },
  )(request);
