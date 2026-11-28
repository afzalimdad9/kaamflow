import type { NextRequest } from "next/server";

import { parsePagination } from "@/lib/api/pagination";
import { readJsonBody } from "@/lib/api/request";
import { jsonSuccess } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { parseCreateJob } from "@/modules/jobs/validation/job.schemas";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import {
  createJobForUser,
  listJobsForUser,
} from "@/server/services/job.service";
import { requireTenantContext } from "@/server/services/membership.service";

type RouteContext = {
  params: Promise<{ businessId: string }>;
};

async function readBusinessId(request: NextRequest, context: RouteContext) {
  const { businessId } = await context.params;
  const segments = request.nextUrl.pathname.split("/").filter(Boolean);
  const businessesIndex = segments.indexOf("businesses");
  const resolved =
    businessId ||
    (businessesIndex >= 0 ? segments[businessesIndex + 1] : undefined);

  if (!resolved) {
    throw new AppError("INVALID_REQUEST", 400, "A business id is required.");
  }

  return resolved;
}

export const GET = (request: NextRequest, context: RouteContext) =>
  withApiHandler(async (authenticatedRequest: NextRequest) => {
    const user = await requireApiUser(authenticatedRequest);
    const businessId = await readBusinessId(authenticatedRequest, context);
    await requireTenantContext(user, businessId);
    const pagination = parsePagination(
      authenticatedRequest.nextUrl.searchParams,
    );
    const jobs = await listJobsForUser(user, businessId, pagination);

    return jsonSuccess({ jobs });
  })(request);

export const POST = (request: NextRequest, context: RouteContext) =>
  withApiHandler(
    async (authenticatedRequest: NextRequest) => {
      const user = await requireApiUser(authenticatedRequest);
      const businessId = await readBusinessId(authenticatedRequest, context);
      await requireTenantContext(user, businessId);
      const input = parseCreateJob(await readJsonBody(authenticatedRequest));
      const job = await createJobForUser(user, businessId, input);

      return jsonSuccess({ job }, 201);
    },
    { csrf: true, rateLimit: { limit: 30, windowMs: 60000 } },
  )(request);
