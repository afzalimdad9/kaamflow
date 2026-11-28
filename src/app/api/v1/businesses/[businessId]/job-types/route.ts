import type { NextRequest } from "next/server";

import { parsePagination } from "@/lib/api/pagination";
import { jsonSuccess } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { listJobTypes } from "@/modules/jobs/job-types";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import { requireTenantContext } from "@/server/services/membership.service";

type RouteContext = {
  params: Promise<{ businessId: string }>;
};

export const GET = (request: NextRequest, context: RouteContext) =>
  withApiHandler(async (authenticatedRequest: NextRequest) => {
    const user = await requireApiUser(authenticatedRequest);
    const { businessId } = await context.params;
    const segments = authenticatedRequest.nextUrl.pathname
      .split("/")
      .filter(Boolean);
    const businessesIndex = segments.indexOf("businesses");
    const resolvedBusinessId =
      businessId ||
      (businessesIndex >= 0 ? segments[businessesIndex + 1] : undefined);

    if (!resolvedBusinessId) {
      throw new AppError("INVALID_REQUEST", 400, "A business id is required.");
    }

    await requireTenantContext(user, resolvedBusinessId, "jobs.read");
    const pagination = parsePagination(
      authenticatedRequest.nextUrl.searchParams,
    );
    const jobTypes = await listJobTypes(resolvedBusinessId);

    return jsonSuccess({
      jobTypes: jobTypes.slice(
        pagination.offset,
        pagination.offset + pagination.limit,
      ),
    });
  })(request);
