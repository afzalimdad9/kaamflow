import type { NextRequest } from "next/server";

import { readJsonBody } from "@/lib/api/request";
import { jsonSuccess } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { parseAddMember } from "@/modules/businesses/validation/business.schemas";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import {
  createInvitationForUser,
  listInvitationsForUser,
} from "@/server/services/invitation.service";

type RouteContext = {
  params: Promise<{ businessId: string }>;
};

async function readBusinessId(context: RouteContext) {
  const { businessId } = await context.params;

  if (!businessId) {
    throw new AppError("INVALID_REQUEST", 400, "A business id is required.");
  }

  return businessId;
}

export const GET = (request: NextRequest, context: RouteContext) =>
  withApiHandler(
    async (authenticatedRequest: NextRequest) => {
      const user = await requireApiUser(authenticatedRequest);
      const businessId = await readBusinessId(context);
      const invitations = await listInvitationsForUser(user, businessId);

      return jsonSuccess({ invitations });
    },
    { rateLimit: { limit: 60, windowMs: 60000 } },
  )(request);

export const POST = (request: NextRequest, context: RouteContext) =>
  withApiHandler(
    async (authenticatedRequest: NextRequest) => {
      const user = await requireApiUser(authenticatedRequest);
      const businessId = await readBusinessId(context);
      const input = parseAddMember(await readJsonBody(authenticatedRequest));
      const invitation = await createInvitationForUser(user, businessId, input);

      return jsonSuccess({ invitation }, 201);
    },
    { csrf: true, rateLimit: { limit: 30, windowMs: 60000 } },
  )(request);
