import type { NextRequest } from "next/server";

import { readJsonBody } from "@/lib/api/request";
import { jsonSuccess } from "@/lib/api/response";
import { parsePortalLinkRequest } from "@/modules/portal/validation/portal.schemas";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import { createPortalLinkForUser } from "@/server/services/portal.service";

export const POST = withApiHandler(
  async (request: NextRequest) => {
    const user = await requireApiUser(request);
    const input = parsePortalLinkRequest(await readJsonBody(request));
    const link = await createPortalLinkForUser(
      user,
      input.businessId,
      input.customerId,
    );

    return jsonSuccess({ link }, 201);
  },
  { csrf: true, rateLimit: { limit: 30, windowMs: 60000 } },
);
