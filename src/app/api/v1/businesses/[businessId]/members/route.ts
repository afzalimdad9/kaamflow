import type { NextRequest } from "next/server";

import { parsePagination } from "@/lib/api/pagination";
import { readJsonBody } from "@/lib/api/request";
import { jsonSuccess } from "@/lib/api/response";
import { AppError } from "@/lib/errors/app-error";
import { getAdminAuth, getAdminFirestore } from "@/lib/firebase/admin";
import { parseAddMember } from "@/modules/businesses/validation/business.schemas";
import { withApiHandler } from "@/server/middleware/api-handler";
import { requireApiUser } from "@/server/middleware/auth";
import { appendAuditEvent } from "@/server/repositories/audit.repository";
import {
  addMembershipToBatch,
  getUserMembership,
} from "@/server/repositories/membership.repository";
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

export const GET = (request: NextRequest, context: RouteContext) =>
  withApiHandler(async (authenticatedRequest: NextRequest) => {
    const user = await requireApiUser(authenticatedRequest);
    const businessId = await readBusinessId(context);

    await requireTenantContext(user, businessId, "members.read");

    const pagination = parsePagination(
      authenticatedRequest.nextUrl.searchParams,
    );
    const snapshot = await getAdminFirestore()
      .collection("businesses")
      .doc(businessId)
      .collection("members")
      .limit(pagination.limit)
      .offset(pagination.offset)
      .get();

    const members = snapshot.docs.map((document) => ({
      uid: document.id,
      businessId,
      role: document.get("role"),
      status: document.get("status"),
    }));

    return jsonSuccess({ members });
  })(request);

export const POST = (request: NextRequest, context: RouteContext) =>
  withApiHandler(
    async (authenticatedRequest: NextRequest) => {
      const user = await requireApiUser(authenticatedRequest);
      const businessId = await readBusinessId(context);

      await requireTenantContext(user, businessId, "members.write");

      const { email, role } = parseAddMember(
        await readJsonBody(authenticatedRequest),
      );

      let targetUid: string;

      try {
        targetUid = (await getAdminAuth().getUserByEmail(email)).uid;
      } catch {
        throw new AppError(
          "USER_NOT_FOUND",
          404,
          "No user exists with that email.",
        );
      }

      const existingMembership = await getUserMembership(targetUid, businessId);

      if (existingMembership) {
        throw new AppError(
          "MEMBER_EXISTS",
          409,
          "That user is already a member.",
        );
      }

      const batch = getAdminFirestore().batch();

      addMembershipToBatch(batch, targetUid, businessId, role);

      await batch.commit();

      await appendAuditEvent({
        businessId,
        actorUid: user.uid,
        action: "member.added",
        resourceType: "member",
        resourceId: targetUid,
        metadata: { email, role },
      });

      return jsonSuccess(
        { member: { uid: targetUid, email, role, status: "active" } },
        201,
      );
    },
    { csrf: true, rateLimit: { limit: 30, windowMs: 60000 } },
  )(request);
