import type { NextRequest } from "next/server";

import { parsePagination } from "@/lib/api/pagination";
import { readJsonBody } from "@/lib/api/request";
import { jsonSuccess } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { parseCreateCustomer } from "@/modules/customers/validation/customer.schemas";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import {
  createCustomerForUser,
  listCustomersForUser,
} from "@/server/services/customer.service";
import { requireTenantContext } from "@/server/services/membership.service";

type RouteContext = {
  params: Promise<{ businessId: string }>;
};

async function readBusinessId(request: NextRequest, context: RouteContext) {
  const { businessId } = await context.params;
  const resolved = businessId || pathBusinessId(request);

  if (!resolved) {
    throw new AppError("INVALID_REQUEST", 400, "A business id is required.");
  }

  return resolved;
}

function pathBusinessId(request: NextRequest) {
  const segments = request.nextUrl.pathname.split("/").filter(Boolean);
  const businessesIndex = segments.indexOf("businesses");

  return businessesIndex >= 0 ? segments[businessesIndex + 1] : undefined;
}

export const GET = (request: NextRequest, context: RouteContext) =>
  withApiHandler(async (authenticatedRequest: NextRequest) => {
    const user = await requireApiUser(authenticatedRequest);
    const businessId = await readBusinessId(authenticatedRequest, context);
    await requireTenantContext(user, businessId);
    const pagination = parsePagination(
      authenticatedRequest.nextUrl.searchParams,
    );
    const customers = await listCustomersForUser(user, businessId, pagination);

    return jsonSuccess({ customers });
  })(request);

export const POST = (request: NextRequest, context: RouteContext) =>
  withApiHandler(
    async (authenticatedRequest: NextRequest) => {
      const user = await requireApiUser(authenticatedRequest);
      const businessId = await readBusinessId(authenticatedRequest, context);
      await requireTenantContext(user, businessId);
      const input = parseCreateCustomer(
        await readJsonBody(authenticatedRequest),
      );
      const customer = await createCustomerForUser(user, businessId, input);

      return jsonSuccess({ customer }, 201);
    },
    { csrf: true, rateLimit: { limit: 30, windowMs: 60000 } },
  )(request);
