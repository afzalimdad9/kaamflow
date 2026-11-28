import type { NextRequest } from "next/server";

import { readJsonBody } from "@/lib/api/request";
import { jsonSuccess } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import {
  getSubscriptionForUser,
  selectPlanForUser,
} from "@/server/services/subscription.service";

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
  withApiHandler(async (authenticatedRequest: NextRequest) => {
    const user = await requireApiUser(authenticatedRequest);
    const businessId = await readBusinessId(context);
    const subscription = await getSubscriptionForUser(user, businessId);

    return jsonSuccess({ subscription });
  })(request);

export const PUT = (request: NextRequest, context: RouteContext) =>
  withApiHandler(
    async (authenticatedRequest: NextRequest) => {
      const user = await requireApiUser(authenticatedRequest);
      const businessId = await readBusinessId(context);
      const body = await readJsonBody(authenticatedRequest);
      const subscription = await selectPlanForUser(user, businessId, body);

      return jsonSuccess({ subscription });
    },
    { csrf: true, rateLimit: { limit: 30, windowMs: 60000 } },
  )(request);
