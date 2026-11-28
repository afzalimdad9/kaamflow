import type { NextRequest } from "next/server";

import { z } from "zod";

import { parsePagination } from "@/lib/api/pagination";
import { readJsonBody } from "@/lib/api/request";
import { jsonSuccess } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import {
  completeFileUpload,
  listBusinessFiles,
} from "@/server/services/file.service";
import { requireTenantContext } from "@/server/services/membership.service";

type RouteContext = {
  params: Promise<{ businessId: string }>;
};

const completeUploadSchema = z.object({
  fileId: z.string().trim().min(1).max(200),
  remoteFileId: z.string().trim().min(1).max(200),
});

async function readBusinessId(context: RouteContext) {
  const { businessId } = await context.params;

  if (!businessId) {
    throw new AppError("INVALID_REQUEST", 400, "A business id is required.");
  }

  return businessId;
}

function parseCompleteUpload(body: unknown) {
  const result = completeUploadSchema.safeParse(body);

  if (!result.success) {
    throw new AppError("INVALID_REQUEST", 400, "File reference is invalid.");
  }

  return result.data;
}

export const GET = (request: NextRequest, context: RouteContext) =>
  withApiHandler(async (authenticatedRequest: NextRequest) => {
    const user = await requireApiUser(authenticatedRequest);
    const businessId = await readBusinessId(context);
    const ctx = await requireTenantContext(user, businessId);
    const pagination = parsePagination(
      authenticatedRequest.nextUrl.searchParams,
    );
    const files = await listBusinessFiles(ctx, pagination);

    return jsonSuccess({ files });
  })(request);

export const POST = (request: NextRequest, context: RouteContext) =>
  withApiHandler(
    async (authenticatedRequest: NextRequest) => {
      const user = await requireApiUser(authenticatedRequest);
      const businessId = await readBusinessId(context);
      const ctx = await requireTenantContext(user, businessId, "files.write");
      const input = parseCompleteUpload(
        await readJsonBody(authenticatedRequest),
      );
      const file = await completeFileUpload(ctx, input);

      return jsonSuccess({ file }, 201);
    },
    { csrf: true, rateLimit: { limit: 30, windowMs: 60000 } },
  )(request);
