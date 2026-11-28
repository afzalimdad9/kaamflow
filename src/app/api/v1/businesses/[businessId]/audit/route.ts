import type { NextRequest } from "next/server";

import { parsePagination } from "@/lib/api/pagination";
import { jsonSuccess } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { listAuditEvents } from "@/server/repositories/audit.repository";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import { requireTenantContext } from "@/server/services/membership.service";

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

    await requireTenantContext(user, businessId, "audit.read");

    const pagination = parsePagination(
      authenticatedRequest.nextUrl.searchParams,
    );
    const events = await listAuditEvents(businessId, pagination);

    return jsonSuccess({ events });
  })(request);
