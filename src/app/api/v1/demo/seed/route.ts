import type { NextRequest } from "next/server";

import { jsonSuccess } from "@/lib/api/response";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import { seedDemoWorkspace } from "@/server/services/demo.service";

export const POST = withApiHandler(
  async (request: NextRequest) => {
    const user = await requireApiUser(request);
    const result = await seedDemoWorkspace(user);

    return jsonSuccess(result, result.created ? 201 : 200);
  },
  { csrf: true, rateLimit: { limit: 10, windowMs: 60000 } },
);
