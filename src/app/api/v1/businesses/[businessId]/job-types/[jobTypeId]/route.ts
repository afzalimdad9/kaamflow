import type { NextRequest } from "next/server";

import { readJsonBody } from "@/lib/api/request";
import { jsonSuccess } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { getJobType } from "@/modules/jobs/job-types";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import { updateJobTypeForUser } from "@/server/services/job-type.service";
import { requireTenantContext } from "@/server/services/membership.service";

type RouteContext = {
  params: Promise<{ businessId: string; jobTypeId: string }>;
};

async function readParams(request: NextRequest, context: RouteContext) {
  const { businessId, jobTypeId } = await context.params;
  const segments = request.nextUrl.pathname.split("/").filter(Boolean);
  const businessesIndex = segments.indexOf("businesses");
  const jobTypesIndex = segments.indexOf("job-types");
  const resolvedBusinessId =
    businessId ||
    (businessesIndex >= 0 ? segments[businessesIndex + 1] : undefined);
  const resolvedJobTypeId =
    jobTypeId || (jobTypesIndex >= 0 ? segments[jobTypesIndex + 1] : undefined);

  if (!resolvedBusinessId || !resolvedJobTypeId) {
    throw new AppError(
      "INVALID_REQUEST",
      400,
      "A business id and job type id are required.",
    );
  }

  return { businessId: resolvedBusinessId, jobTypeId: resolvedJobTypeId };
}

export const GET = (request: NextRequest, context: RouteContext) =>
  withApiHandler(async (authenticatedRequest: NextRequest) => {
    const user = await requireApiUser(authenticatedRequest);
    const { businessId, jobTypeId } = await readParams(
      authenticatedRequest,
      context,
    );
    const tenant = await requireTenantContext(user, businessId, "jobs.read");
    const jobType = await getJobType(tenant.businessId, jobTypeId);

    if (!jobType) {
      throw new AppError("NOT_FOUND", 404, "Job type not found.");
    }

    return jsonSuccess({ jobType });
  })(request);

export const PATCH = (request: NextRequest, context: RouteContext) =>
  withApiHandler(
    async (authenticatedRequest: NextRequest) => {
      const user = await requireApiUser(authenticatedRequest);
      const { businessId, jobTypeId } = await readParams(
        authenticatedRequest,
        context,
      );
      const body = await readJsonBody(authenticatedRequest);
      const jobType = await updateJobTypeForUser(
        user,
        businessId,
        jobTypeId,
        body,
      );

      return jsonSuccess({ jobType });
    },
    { csrf: true, rateLimit: { limit: 30, windowMs: 60000 } },
  )(request);
