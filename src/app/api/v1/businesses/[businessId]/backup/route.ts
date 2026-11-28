import { NextResponse, type NextRequest } from "next/server";

import { AppError } from "@/lib/errors/app-error";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import { createBackupSnapshot } from "@/server/services/backup.service";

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

function backupFileName(businessId: string, generatedAt: string) {
  const safeId = businessId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  const stamp = generatedAt.replace(/[:.]/g, "-");

  return `kaamflow-backup-${safeId || "business"}-${stamp}.json`;
}

export const GET = (request: NextRequest, context: RouteContext) =>
  withApiHandler(
    async (authenticatedRequest: NextRequest) => {
      const user = await requireApiUser(authenticatedRequest);
      const businessId = await readBusinessId(context);
      const snapshot = await createBackupSnapshot(user, businessId);

      return NextResponse.json(snapshot, {
        headers: {
          "Cache-Control": "no-store, private",
          "Content-Disposition": `attachment; filename="${backupFileName(businessId, snapshot.generatedAt)}"`,
        },
      });
    },
    { rateLimit: { limit: 30, windowMs: 60000 } },
  )(request);
