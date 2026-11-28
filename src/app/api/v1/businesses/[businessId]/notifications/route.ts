import type { NextRequest } from "next/server";

import { parsePagination } from "@/lib/api/pagination";
import { readJsonBody } from "@/lib/api/request";
import { jsonSuccess } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import { requireTenantContext } from "@/server/services/membership.service";
import {
  getNotifications,
  markNotificationsRead,
  parseNotificationReadInput,
} from "@/server/services/notification.service";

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
    const tenant = await requireTenantContext(
      user,
      businessId,
      "business.read",
    );
    const pagination = parsePagination(
      authenticatedRequest.nextUrl.searchParams,
    );
    const result = await getNotifications(tenant, pagination);

    return jsonSuccess(result);
  })(request);

export const POST = (request: NextRequest, context: RouteContext) =>
  withApiHandler(
    async (authenticatedRequest: NextRequest) => {
      const user = await requireApiUser(authenticatedRequest);
      const businessId = await readBusinessId(context);
      const tenant = await requireTenantContext(
        user,
        businessId,
        "business.read",
      );
      const input = parseNotificationReadInput(
        await readJsonBody(authenticatedRequest),
      );
      const result = await markNotificationsRead(tenant, input);

      return jsonSuccess(result);
    },
    { csrf: true, rateLimit: { limit: 30, windowMs: 60000 } },
  )(request);
