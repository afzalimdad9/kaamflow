import type { NextRequest } from "next/server";

import { readJsonBody } from "@/lib/api/request";
import { jsonSuccess } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { parseUpdateJob } from "@/modules/jobs/validation/job.schemas";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import { getJobForUser, updateJobForUser } from "@/server/services/job.service";
import { requireTenantContext } from "@/server/services/membership.service";

type RouteContext = {
  params: Promise<{ businessId: string; jobId: string }>;
};

async function readParams(request: NextRequest, context: RouteContext) {
  const { businessId, jobId } = await context.params;
  const segments = request.nextUrl.pathname.split("/").filter(Boolean);
  const businessesIndex = segments.indexOf("businesses");
  const jobsIndex = segments.indexOf("jobs");
  const resolvedBusinessId =
    businessId ||
    (businessesIndex >= 0 ? segments[businessesIndex + 1] : undefined);
  const resolvedJobId =
    jobId || (jobsIndex >= 0 ? segments[jobsIndex + 1] : undefined);

  if (!resolvedBusinessId || !resolvedJobId) {
    throw new AppError(
      "INVALID_REQUEST",
      400,
      "A business id and job id are required.",
    );
  }

  return { businessId: resolvedBusinessId, jobId: resolvedJobId };
}

export const GET = (request: NextRequest, context: RouteContext) =>
  withApiHandler(async (authenticatedRequest: NextRequest) => {
    const user = await requireApiUser(authenticatedRequest);
    const { businessId, jobId } = await readParams(
      authenticatedRequest,
      context,
    );
    await requireTenantContext(user, businessId);
    const job = await getJobForUser(user, businessId, jobId);

    return jsonSuccess({ job });
  })(request);

export const PATCH = (request: NextRequest, context: RouteContext) =>
  withApiHandler(
    async (authenticatedRequest: NextRequest) => {
      const user = await requireApiUser(authenticatedRequest);
      const { businessId, jobId } = await readParams(
        authenticatedRequest,
        context,
      );
      await requireTenantContext(user, businessId);
      const input = parseUpdateJob(await readJsonBody(authenticatedRequest));
      const job = await updateJobForUser(user, businessId, jobId, input);

      return jsonSuccess({ job });
    },
    { csrf: true, rateLimit: { limit: 30, windowMs: 60000 } },
  )(request);
