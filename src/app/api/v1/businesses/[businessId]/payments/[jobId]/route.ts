import type { NextRequest } from "next/server";

import { readJsonBody } from "@/lib/api/request";
import { jsonSuccess } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { parsePaymentInput } from "@/modules/payments/validation/payment.schemas";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import { requireTenantContext } from "@/server/services/membership.service";
import { recordPayment } from "@/server/services/payment.service";

type RouteContext = {
  params: Promise<{ businessId: string; jobId: string }>;
};

export const POST = (request: NextRequest, context: RouteContext) =>
  withApiHandler(
    async (authenticatedRequest: NextRequest) => {
      const { businessId, jobId } = await context.params;

      if (!businessId || !jobId) {
        throw new AppError(
          "INVALID_REQUEST",
          400,
          "Business and job identifiers are required.",
        );
      }

      const user = await requireApiUser(authenticatedRequest);
      const ctx = await requireTenantContext(
        user,
        businessId,
        "payments.write",
      );
      const input = parsePaymentInput(await readJsonBody(authenticatedRequest));
      const result = await recordPayment(ctx, jobId, input);

      return jsonSuccess(result, 201);
    },
    { csrf: true, rateLimit: { limit: 30, windowMs: 60000 } },
  )(request);
