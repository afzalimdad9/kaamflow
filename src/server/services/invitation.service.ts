import "server-only";

import { AppError } from "@/lib/errors/app-error";
import { getAdminAuth } from "@/lib/firebase/admin";
import type { AddMemberInput } from "@/modules/businesses/validation/business.schemas";
import type { AuthenticatedUser } from "@/modules/auth/domain/session";
import type {
  AcceptInvitationResult,
  Invitation,
  InvitationView,
} from "@/modules/membership/types";
import { appendAuditEvent } from "@/server/repositories/audit.repository";
import { getBusiness } from "@/server/repositories/business.repository";
import {
  acceptInvitationRecord,
  createInvitationRecord,
  listPendingInvitations,
  resolveInvitationBusinessId,
} from "@/server/repositories/invitation.repository";
import { getUserMembership } from "@/server/repositories/membership.repository";
import { requireTenantContext } from "@/server/services/membership.service";

function toView(invitation: Invitation): InvitationView {
  return {
    token: invitation.token,
    email: invitation.email,
    role: invitation.role,
    status: invitation.status,
    expiresAt: invitation.expiresAt,
    createdAt: invitation.createdAt,
    acceptPath: `/invitations/${invitation.token}`,
  };
}

export async function listInvitationsForUser(
  user: AuthenticatedUser,
  businessId: string,
): Promise<InvitationView[]> {
  await requireTenantContext(user, businessId, "members.read");

  const invitations = await listPendingInvitations(businessId);

  return invitations.map(toView);
}

export async function createInvitationForUser(
  user: AuthenticatedUser,
  businessId: string,
  input: AddMemberInput,
): Promise<InvitationView> {
  const context = await requireTenantContext(user, businessId, "members.write");
  const email = input.email.trim().toLowerCase();

  try {
    const existingUser = await getAdminAuth().getUserByEmail(email);
    const membership = await getUserMembership(existingUser.uid, businessId);

    if (membership && membership.status === "active") {
      throw new AppError(
        "MEMBER_EXISTS",
        409,
        "That user is already a member.",
      );
    }
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
  }

  const invitation = await createInvitationRecord({
    businessId: context.businessId,
    email,
    role: input.role,
  });

  await appendAuditEvent({
    businessId: context.businessId,
    actorUid: user.uid,
    action: "invitation.created",
    resourceType: "invitation",
    resourceId: invitation.token,
    metadata: { email, role: invitation.role },
  });

  return toView(invitation);
}

export async function acceptInvitation(
  user: AuthenticatedUser,
  token: string,
): Promise<AcceptInvitationResult> {
  const businessId = await resolveInvitationBusinessId(token);
  const business = await getBusiness(businessId);

  if (!business || business.status !== "active") {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }

  const result = await acceptInvitationRecord(token, businessId, user);

  await appendAuditEvent({
    businessId,
    actorUid: user.uid,
    action: result.alreadyAccepted
      ? "invitation.already_accepted"
      : "invitation.accepted",
    resourceType: "invitation",
    resourceId: token,
    metadata: {
      email: user.email,
      role: result.role,
      alreadyMember: result.alreadyMember,
    },
  });

  return result;
}
