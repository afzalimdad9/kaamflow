import type { NextRequest } from "next/server";

import { jsonSuccess } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { getBusiness } from "@/server/repositories/business.repository";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import { requireTenantContext } from "@/server/services/membership.service";

export const GET = withApiHandler(async (request: NextRequest) => {
  const user = await requireApiUser(request);
  const segments = request.nextUrl.pathname.split("/").filter(Boolean);
  const businessId = segments[3];

  if (!businessId) {
    throw new AppError("INVALID_REQUEST", 400, "A business id is required.");
  }

  await requireTenantContext(user, businessId, "business.read");

  const business = await getBusiness(businessId);

  if (!business) {
    throw new AppError("NOT_FOUND", 404, "Business not found.");
  }

  return jsonSuccess({ business });
});
