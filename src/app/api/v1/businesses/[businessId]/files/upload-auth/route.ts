import type { NextRequest } from "next/server";

import { readJsonBody } from "@/lib/api/request";
import { jsonSuccess } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { parseUploadAuthRequest } from "@/modules/files/validation/file.schemas";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import { authorizeFileUpload } from "@/server/services/file.service";
import { requireTenantContext } from "@/server/services/membership.service";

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

export const POST = (request: NextRequest, context: RouteContext) =>
  withApiHandler(
    async (authenticatedRequest: NextRequest) => {
      const user = await requireApiUser(authenticatedRequest);
      const businessId = await readBusinessId(context);
      const ctx = await requireTenantContext(user, businessId, "files.write");
      const input = parseUploadAuthRequest(
        await readJsonBody(authenticatedRequest),
      );
      const { upload, fileId } = await authorizeFileUpload(ctx, input);

      return jsonSuccess({ ...upload, fileId }, 201);
    },
    { csrf: true, rateLimit: { limit: 30, windowMs: 60000 } },
  )(request);
