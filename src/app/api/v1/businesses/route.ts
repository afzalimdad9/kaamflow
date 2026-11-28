import type { NextRequest } from "next/server";

import { parsePagination } from "@/lib/api/pagination";
import { readJsonBody } from "@/lib/api/request";
import { jsonSuccess } from "@/lib/api/response";
import { parseCreateBusiness } from "@/modules/businesses/validation/business.schemas";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import {
  createBusinessForUser,
  listBusinessesForUser,
} from "@/server/services/business.service";

export const GET = withApiHandler(async (request: NextRequest) => {
  const user = await requireApiUser(request);
  const pagination = parsePagination(request.nextUrl.searchParams);
  const businesses = await listBusinessesForUser(user);

  return jsonSuccess({
    businesses: businesses.slice(
      pagination.offset,
      pagination.offset + pagination.limit,
    ),
  });
});

export const POST = withApiHandler(
  async (request: NextRequest) => {
    const user = await requireApiUser(request);
    const input = parseCreateBusiness(await readJsonBody(request));
    const business = await createBusinessForUser(user, input);

    return jsonSuccess({ business }, 201);
  },
  { csrf: true, rateLimit: { limit: 30, windowMs: 60000 } },
);
