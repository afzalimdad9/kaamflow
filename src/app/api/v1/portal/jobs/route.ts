import type { NextRequest } from "next/server";

import { parsePagination } from "@/lib/api/pagination";
import { jsonSuccess } from "@/lib/api/response";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import { listPortalJobs } from "@/server/services/portal.service";

export const GET = withApiHandler(async (request: NextRequest) => {
  const user = await requireApiUser(request);
  const pagination = parsePagination(request.nextUrl.searchParams);
  const jobs = await listPortalJobs(user, pagination);

  return jsonSuccess({ jobs });
});
