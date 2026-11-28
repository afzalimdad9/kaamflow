export const INVITATION_ROLES = ["manager", "employee"] as const;

export type InvitationRole = (typeof INVITATION_ROLES)[number];

export type InvitationStatus = "pending" | "accepted" | "expired" | "revoked";

export type Invitation = {
  token: string;
  businessId: string;
  email: string;
  role: InvitationRole;
  status: InvitationStatus;
  expiresAt: string;
  createdAt: string;
  acceptedAt: string | null;
  acceptedBy: string | null;
};

export type InvitationView = {
  token: string;
  email: string;
  role: InvitationRole;
  status: InvitationStatus;
  expiresAt: string;
  createdAt: string;
  acceptPath: string;
};

export type AcceptInvitationResult = {
  businessId: string;
  role: InvitationRole;
  alreadyMember: boolean;
  alreadyAccepted: boolean;
};

export type PortalLinkStatus = "active" | "consumed" | "expired";

export type PortalLinkRecord = {
  token: string;
  businessId: string;
  customerId: string;
  status: PortalLinkStatus;
  expiresAt: string;
  createdAt: string;
  consumedAt: string | null;
  consumedBy: string | null;
};

export type PortalLinkView = {
  token: string;
  url: string;
  expiresAt: string;
  reused: boolean;
};

export type ConsumePortalLinkResult = {
  businessId: string;
  customerId: string;
  alreadyConsumedByUser: boolean;
};
