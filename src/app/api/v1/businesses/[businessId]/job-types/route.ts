import type { NextRequest } from "next/server";

import { parsePagination } from "@/lib/api/pagination";
import { readJsonBody } from "@/lib/api/request";
import { jsonSuccess } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import {
  createJobTypeForUser,
  listJobTypesForUser,
} from "@/server/services/job-type.service";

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
    const pagination = parsePagination(
      authenticatedRequest.nextUrl.searchParams,
    );
    const jobTypes = await listJobTypesForUser(user, businessId);

    return jsonSuccess({
      jobTypes: jobTypes.slice(
        pagination.offset,
        pagination.offset + pagination.limit,
      ),
    });
  })(request);

export const POST = (request: NextRequest, context: RouteContext) =>
  withApiHandler(
    async (authenticatedRequest: NextRequest) => {
      const user = await requireApiUser(authenticatedRequest);
      const businessId = await readBusinessId(authenticatedRequest, context);
      const body = await readJsonBody(authenticatedRequest);
      const jobType = await createJobTypeForUser(user, businessId, body);

      return jsonSuccess({ jobType }, 201);
    },
    { csrf: true, rateLimit: { limit: 30, windowMs: 60000 } },
  )(request);
