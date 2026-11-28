import "server-only";

import { randomBytes } from "node:crypto";
import type { DocumentSnapshot, Transaction } from "firebase-admin/firestore";

import { AppError } from "@/lib/errors/app-error";
import { getAdminFirestore } from "@/lib/firebase/admin";
import type { AuthenticatedUser } from "@/modules/auth/domain/session";
import type {
  AcceptInvitationResult,
  ConsumePortalLinkResult,
  Invitation,
  InvitationRole,
  InvitationStatus,
  PortalLinkRecord,
} from "@/modules/membership/types";

const TOKEN_BYTES = 32;
const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const PORTAL_LINK_TTL_MS = 24 * 60 * 60 * 1000;

function createToken() {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function stringValue(value: unknown) {
  return typeof value === "string" ? value : "";
}

function nullableString(value: unknown) {
  return typeof value === "string" ? value : null;
}

function invitationCollection(businessId: string) {
  return getAdminFirestore()
    .collection("businesses")
    .doc(businessId)
    .collection("invitations");
}

function invitationReference(businessId: string, token: string) {
  return invitationCollection(businessId).doc(token);
}

function invitationIndexReference(token: string) {
  return getAdminFirestore().collection("invitationTokens").doc(token);
}

function portalLinkCollection(businessId: string) {
  return getAdminFirestore()
    .collection("businesses")
    .doc(businessId)
    .collection("portalLinks");
}

function portalLinkReference(businessId: string, token: string) {
  return portalLinkCollection(businessId).doc(token);
}

function portalLinkIndexReference(token: string) {
  return getAdminFirestore().collection("portalLinkTokens").doc(token);
}

function membershipReference(uid: string, businessId: string) {
  return getAdminFirestore()
    .collection("users")
    .doc(uid)
    .collection("businesses")
    .doc(businessId);
}

function customerLinkReference(uid: string) {
  return getAdminFirestore().collection("userCustomerLinks").doc(uid);
}

function businessMemberReference(businessId: string, uid: string) {
  return getAdminFirestore()
    .collection("businesses")
    .doc(businessId)
    .collection("members")
    .doc(uid);
}

function setMembershipInTransaction(
  transaction: Transaction,
  uid: string,
  businessId: string,
  role: InvitationRole,
) {
  const membership = { uid, businessId, role, status: "active" };

  transaction.set(membershipReference(uid, businessId), membership);
  transaction.set(businessMemberReference(businessId, uid), membership);
}

function toInvitation(snapshot: DocumentSnapshot): Invitation {
  const role = snapshot.get("role");
  const status = snapshot.get("status");

  return {
    token: snapshot.id,
    businessId: stringValue(snapshot.get("businessId")),
    email: stringValue(snapshot.get("email")),
    role: role === "manager" || role === "employee" ? role : "employee",
    status:
      status === "accepted" || status === "expired" || status === "revoked"
        ? status
        : "pending",
    expiresAt: stringValue(snapshot.get("expiresAt")),
    createdAt: stringValue(snapshot.get("createdAt")),
    acceptedAt: nullableString(snapshot.get("acceptedAt")),
    acceptedBy: nullableString(snapshot.get("acceptedBy")),
  };
}

function toPortalLink(snapshot: DocumentSnapshot): PortalLinkRecord {
  const status = snapshot.get("status");

  return {
    token: snapshot.id,
    businessId: stringValue(snapshot.get("businessId")),
    customerId: stringValue(snapshot.get("customerId")),
    status: status === "consumed" || status === "expired" ? status : "active",
    expiresAt: stringValue(snapshot.get("expiresAt")),
    createdAt: stringValue(snapshot.get("createdAt")),
    consumedAt: nullableString(snapshot.get("consumedAt")),
    consumedBy: nullableString(snapshot.get("consumedBy")),
  };
}

export async function listPendingInvitations(
  businessId: string,
): Promise<Invitation[]> {
  const snapshot = await invitationCollection(businessId)
    .where("status", "==", "pending")
    .limit(100)
    .get();
  const now = Date.now();

  return snapshot.docs
    .map((document) => toInvitation(document))
    .filter((invitation) => Date.parse(invitation.expiresAt) > now)
    .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt));
}

export async function createInvitationRecord(input: {
  businessId: string;
  email: string;
  role: InvitationRole;
}): Promise<Invitation> {
  const email = normalizeEmail(input.email);
  const token = createToken();
  const createdAt = new Date().toISOString();
  const invitation: Invitation = {
    token,
    businessId: input.businessId,
    email,
    role: input.role,
    status: "pending",
    expiresAt: new Date(Date.now() + INVITATION_TTL_MS).toISOString(),
    createdAt,
    acceptedAt: null,
    acceptedBy: null,
  };

  await getAdminFirestore().runTransaction(async (transaction) => {
    const pending = await transaction.get(
      invitationCollection(input.businessId)
        .where("email", "==", email)
        .limit(20),
    );
    const now = Date.now();
    const hasPending = pending.docs.some((document) => {
      const status: InvitationStatus = document.get("status");
      const expiresAt = stringValue(document.get("expiresAt"));

      return status === "pending" && Date.parse(expiresAt) > now;
    });

    if (hasPending) {
      throw new AppError(
        "INVITATION_EXISTS",
        409,
        "An invitation is already pending for that email.",
      );
    }

    transaction.set(invitationReference(input.businessId, token), invitation);
    transaction.set(invitationIndexReference(token), {
      token,
      businessId: input.businessId,
      status: "pending",
    });
  });

  return invitation;
}

export async function resolveInvitationBusinessId(
  token: string,
): Promise<string> {
  const snapshot = await invitationIndexReference(token).get();
  const businessId = stringValue(snapshot.get("businessId"));

  if (!snapshot.exists || !businessId) {
    throw new AppError(
      "INVITATION_NOT_FOUND",
      404,
      "This invitation link is invalid.",
    );
  }

  return businessId;
}

export async function acceptInvitationRecord(
  token: string,
  businessId: string,
  user: AuthenticatedUser,
): Promise<AcceptInvitationResult> {
  return getAdminFirestore().runTransaction(async (transaction) => {
    const [invitationSnapshot, indexSnapshot, membershipSnapshot] =
      await Promise.all([
        transaction.get(invitationReference(businessId, token)),
        transaction.get(invitationIndexReference(token)),
        transaction.get(membershipReference(user.uid, businessId)),
      ]);

    if (
      !invitationSnapshot.exists ||
      !indexSnapshot.exists ||
      stringValue(indexSnapshot.get("businessId")) !== businessId
    ) {
      throw new AppError(
        "INVITATION_NOT_FOUND",
        404,
        "This invitation link is invalid.",
      );
    }

    const invitation = toInvitation(invitationSnapshot);

    if (!user.email || normalizeEmail(user.email) !== invitation.email) {
      throw new AppError(
        "EMAIL_MISMATCH",
        403,
        `Sign in as ${invitation.email} to accept this invitation.`,
      );
    }

    if (
      invitation.status === "accepted" &&
      invitation.acceptedBy === user.uid
    ) {
      return {
        businessId,
        role: invitation.role,
        alreadyMember: true,
        alreadyAccepted: true,
      };
    }

    if (invitation.status !== "pending") {
      throw new AppError(
        "INVITATION_UNAVAILABLE",
        409,
        "This invitation is no longer available.",
      );
    }

    if (Date.parse(invitation.expiresAt) <= Date.now()) {
      throw new AppError(
        "INVITATION_EXPIRED",
        410,
        "This invitation has expired. Ask for a new link.",
      );
    }

    const existingRole = membershipSnapshot.get("role");
    const existingStatus = membershipSnapshot.get("status");
    const keepExisting =
      existingRole === "owner" || existingStatus === "active";

    transaction.update(invitationReference(businessId, token), {
      status: "accepted",
      acceptedAt: new Date().toISOString(),
      acceptedBy: user.uid,
    });
    transaction.update(invitationIndexReference(token), {
      status: "accepted",
    });

    if (!keepExisting) {
      setMembershipInTransaction(
        transaction,
        user.uid,
        businessId,
        invitation.role,
      );
    }

    return {
      businessId,
      role: invitation.role,
      alreadyMember: existingStatus === "active",
      alreadyAccepted: false,
    };
  });
}

export async function createPortalLinkRecord(
  businessId: string,
  customerId: string,
): Promise<{ link: PortalLinkRecord; reused: boolean }> {
  const token = createToken();
  const createdAt = new Date().toISOString();
  const link: PortalLinkRecord = {
    token,
    businessId,
    customerId,
    status: "active",
    expiresAt: new Date(Date.now() + PORTAL_LINK_TTL_MS).toISOString(),
    createdAt,
    consumedAt: null,
    consumedBy: null,
  };

  return getAdminFirestore().runTransaction(async (transaction) => {
    const existing = await transaction.get(
      portalLinkCollection(businessId)
        .where("customerId", "==", customerId)
        .limit(20),
    );
    const now = Date.now();
    const reusable = existing.docs
      .map((document) => toPortalLink(document))
      .find(
        (record) =>
          record.status === "active" && Date.parse(record.expiresAt) > now,
      );

    if (reusable) {
      return { link: reusable, reused: true };
    }

    transaction.set(portalLinkReference(businessId, token), link);
    transaction.set(portalLinkIndexReference(token), {
      token,
      businessId,
      status: "active",
    });

    return { link, reused: false };
  });
}

export async function resolvePortalLinkTarget(
  token: string,
): Promise<{ businessId: string; customerId: string } | null> {
  const indexSnapshot = await portalLinkIndexReference(token).get();
  const businessId = stringValue(indexSnapshot.get("businessId"));

  if (!indexSnapshot.exists || !businessId) {
    return null;
  }

  const linkSnapshot = await portalLinkReference(businessId, token).get();

  if (!linkSnapshot.exists) {
    return null;
  }

  return {
    businessId,
    customerId: stringValue(linkSnapshot.get("customerId")),
  };
}

export async function consumePortalLinkRecord(
  token: string,
  user: AuthenticatedUser,
): Promise<ConsumePortalLinkResult> {
  const indexSnapshot = await portalLinkIndexReference(token).get();
  const businessId = stringValue(indexSnapshot.get("businessId"));

  if (!indexSnapshot.exists || !businessId) {
    throw new AppError(
      "PORTAL_LINK_NOT_FOUND",
      404,
      "This portal link is invalid.",
    );
  }

  return getAdminFirestore().runTransaction(async (transaction) => {
    const [linkSnapshot, indexAfter] = await Promise.all([
      transaction.get(portalLinkReference(businessId, token)),
      transaction.get(portalLinkIndexReference(token)),
    ]);

    if (
      !linkSnapshot.exists ||
      !indexAfter.exists ||
      stringValue(indexAfter.get("businessId")) !== businessId
    ) {
      throw new AppError(
        "PORTAL_LINK_NOT_FOUND",
        404,
        "This portal link is invalid.",
      );
    }

    const link = toPortalLink(linkSnapshot);

    if (link.status === "consumed" && link.consumedBy === user.uid) {
      return {
        businessId,
        customerId: link.customerId,
        alreadyConsumedByUser: true,
      };
    }

    if (link.status !== "active") {
      throw new AppError(
        "PORTAL_LINK_UNAVAILABLE",
        409,
        "This portal link has already been used.",
      );
    }

    if (Date.parse(link.expiresAt) <= Date.now()) {
      throw new AppError(
        "PORTAL_LINK_EXPIRED",
        410,
        "This portal link has expired. Ask for a new link.",
      );
    }

    transaction.update(portalLinkReference(businessId, token), {
      status: "consumed",
      consumedAt: new Date().toISOString(),
      consumedBy: user.uid,
    });
    transaction.update(portalLinkIndexReference(token), {
      status: "consumed",
    });
    transaction.set(customerLinkReference(user.uid), {
      uid: user.uid,
      businessId,
      customerId: link.customerId,
      status: "active",
    });

    return {
      businessId,
      customerId: link.customerId,
      alreadyConsumedByUser: false,
    };
  });
}
