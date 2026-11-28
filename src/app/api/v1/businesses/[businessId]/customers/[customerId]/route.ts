import type { NextRequest } from "next/server";

import { readJsonBody } from "@/lib/api/request";
import { jsonSuccess } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { parseUpdateCustomer } from "@/modules/customers/validation/customer.schemas";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import {
  getCustomerForUser,
  updateCustomerForUser,
} from "@/server/services/customer.service";
import { requireTenantContext } from "@/server/services/membership.service";

type RouteContext = {
  params: Promise<{ businessId: string; customerId: string }>;
};

async function readParams(request: NextRequest, context: RouteContext) {
  const { businessId, customerId } = await context.params;
  const segments = request.nextUrl.pathname.split("/").filter(Boolean);
  const businessesIndex = segments.indexOf("businesses");
  const resolvedBusinessId =
    businessId ||
    (businessesIndex >= 0 ? segments[businessesIndex + 1] : undefined);
  const customersIndex = segments.indexOf("customers");
  const resolvedCustomerId =
    customerId ||
    (customersIndex >= 0 ? segments[customersIndex + 1] : undefined);

  if (!resolvedBusinessId || !resolvedCustomerId) {
    throw new AppError(
      "INVALID_REQUEST",
      400,
      "A business id and customer id are required.",
    );
  }

  return { businessId: resolvedBusinessId, customerId: resolvedCustomerId };
}

export const GET = (request: NextRequest, context: RouteContext) =>
  withApiHandler(async (authenticatedRequest: NextRequest) => {
    const user = await requireApiUser(authenticatedRequest);
    const { businessId, customerId } = await readParams(
      authenticatedRequest,
      context,
    );
    await requireTenantContext(user, businessId);
    const customer = await getCustomerForUser(user, businessId, customerId);

    return jsonSuccess({ customer });
  })(request);

export const PATCH = (request: NextRequest, context: RouteContext) =>
  withApiHandler(
    async (authenticatedRequest: NextRequest) => {
      const user = await requireApiUser(authenticatedRequest);
      const { businessId, customerId } = await readParams(
        authenticatedRequest,
        context,
      );
      await requireTenantContext(user, businessId);
      const input = parseUpdateCustomer(
        await readJsonBody(authenticatedRequest),
      );
      const customer = await updateCustomerForUser(
        user,
        businessId,
        customerId,
        input,
      );

      return jsonSuccess({ customer });
    },
    { csrf: true, rateLimit: { limit: 30, windowMs: 60000 } },
  )(request);
