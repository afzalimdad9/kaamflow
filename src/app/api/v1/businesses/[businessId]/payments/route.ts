import type { NextRequest } from "next/server";

import { parsePagination } from "@/lib/api/pagination";
import { readJsonBody } from "@/lib/api/request";
import { jsonSuccess } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { parseRecordPaymentRequest } from "@/modules/payments/validation/payment.schemas";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import { requireTenantContext } from "@/server/services/membership.service";
import {
  listPaymentsForContext,
  recordPayment,
} from "@/server/services/payment.service";

type RouteContext = {
  params: Promise<{ businessId: string }>;
};

async function readBusinessId(context: RouteContext) {
  const { businessId } = await context.params;

  if (!businessId) {
    throw new AppError("INVALID_REQUEST", 400, "A business id is required.");
  }

  return businessId;
}

export const GET = (request: NextRequest, context: RouteContext) =>
  withApiHandler(async (authenticatedRequest: NextRequest) => {
    const user = await requireApiUser(authenticatedRequest);
    const businessId = await readBusinessId(context);
    const ctx = await requireTenantContext(user, businessId);
    const pagination = parsePagination(
      authenticatedRequest.nextUrl.searchParams,
    );
    const events = await listPaymentsForContext(ctx, pagination);

    return jsonSuccess({ events, payments: events });
  })(request);

export const POST = (request: NextRequest, context: RouteContext) =>
  withApiHandler(
    async (authenticatedRequest: NextRequest) => {
      const user = await requireApiUser(authenticatedRequest);
      const businessId = await readBusinessId(context);
      const ctx = await requireTenantContext(
        user,
        businessId,
        "payments.write",
      );
      const input = parseRecordPaymentRequest(
        await readJsonBody(authenticatedRequest),
      );
      const result = await recordPayment(ctx, input.jobId, input);

      return jsonSuccess(result, 201);
    },
    { csrf: true, rateLimit: { limit: 30, windowMs: 60000 } },
  )(request);
