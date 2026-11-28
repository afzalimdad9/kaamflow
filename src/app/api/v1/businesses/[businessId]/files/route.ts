import type { NextRequest } from "next/server";

import { parsePagination } from "@/lib/api/pagination";
import { jsonSuccess } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import { listBusinessFiles } from "@/server/services/file.service";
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
    const ctx = await requireTenantContext(user, businessId);
    const pagination = parsePagination(
      authenticatedRequest.nextUrl.searchParams,
    );
    const files = await listBusinessFiles(ctx, pagination);

    return jsonSuccess({ files });
  })(request);
