import "server-only";

import { AppError } from "@/lib/errors/app-error";
import type { Pagination } from "@/lib/api/pagination";
import { getAdminAuth, getAdminFirestore } from "@/lib/firebase/admin";
import { hasPermission } from "@/modules/authorization/permissions";
import type { AuthenticatedUser } from "@/modules/auth/domain/session";
import type {
  ConsumePortalLinkResult,
  PortalLinkView,
} from "@/modules/membership/types";
import type {
  CustomerLink,
  PortalJob,
} from "@/modules/portal/domain/customer-link";
import { appendAuditEvent } from "@/server/repositories/audit.repository";
import { getBusiness } from "@/server/repositories/business.repository";
import {
  getCustomerLink,
  setCustomerLink,
} from "@/server/repositories/customer-link.repository";
import {
  consumePortalLinkRecord,
  createPortalLinkRecord,
  resolvePortalLinkTarget,
} from "@/server/repositories/invitation.repository";
import {
  requireTenantContext,
  type TenantContext,
} from "@/server/services/membership.service";

const PORTAL_JOB_LIMIT = 500;

function customerReference(businessId: string, customerId: string) {
  return getAdminFirestore()
    .collection("businesses")
    .doc(businessId)
    .collection("customers")
    .doc(customerId);
}

function serializeDueDate(value: unknown): string | null {
  if (
    value &&
    typeof value === "object" &&
    "toMillis" in value &&
    typeof (value as { toMillis?: unknown }).toMillis === "function"
  ) {
    const millis = (value as { toMillis: () => number }).toMillis();

    return Number.isFinite(millis) ? new Date(millis).toISOString() : null;
  }

  return typeof value === "string" ? value : null;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

async function requireActiveBusiness(businessId: string) {
  const business = await getBusiness(businessId);

  if (!business || business.status !== "active") {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }
}

export async function linkCustomerToUser(
  ctx: TenantContext,
  customerId: string,
  target?: string,
): Promise<CustomerLink> {
  if (!hasPermission(ctx.membership.role, "customers.write")) {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }

  const customerSnapshot = await customerReference(
    ctx.businessId,
    customerId,
  ).get();

  if (!customerSnapshot.exists) {
    throw new AppError("CUSTOMER_NOT_FOUND", 404, "Customer not found.");
  }

  let uid = ctx.user.uid;

  if (target && target.includes("@")) {
    try {
      uid = (await getAdminAuth().getUserByEmail(target)).uid;
    } catch {
      throw new AppError(
        "USER_NOT_FOUND",
        404,
        "No user exists with that email.",
      );
    }
  } else if (target) {
    uid = target;
  }

  const link: CustomerLink = {
    uid,
    businessId: ctx.businessId,
    customerId,
    status: "active",
  };

  await setCustomerLink(link);

  await appendAuditEvent({
    businessId: ctx.businessId,
    actorUid: ctx.user.uid,
    action: "customer.linked",
    resourceType: "customer",
    resourceId: customerId,
    metadata: { uid, customerId },
  });

  return link;
}

export async function linkSelfCustomer(
  user: AuthenticatedUser,
  businessId: string,
  customerId: string,
): Promise<CustomerLink> {
  if (!user.email || !user.emailVerified) {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }

  await requireActiveBusiness(businessId);

  const customerSnapshot = await customerReference(
    businessId,
    customerId,
  ).get();

  if (!customerSnapshot.exists) {
    throw new AppError("CUSTOMER_NOT_FOUND", 404, "Customer not found.");
  }

  const storedEmail = customerSnapshot.get("email");

  if (
    typeof storedEmail !== "string" ||
    normalizeEmail(storedEmail) !== normalizeEmail(user.email)
  ) {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }

  const link: CustomerLink = {
    uid: user.uid,
    businessId,
    customerId,
    status: "active",
  };

  await setCustomerLink(link);

  await appendAuditEvent({
    businessId,
    actorUid: user.uid,
    action: "customer.linked",
    resourceType: "customer",
    resourceId: customerId,
    metadata: { uid: user.uid, customerId },
  });

  return link;
}

export async function listPortalJobs(
  user: AuthenticatedUser,
  pagination: Pagination,
): Promise<PortalJob[]> {
  const link = await getCustomerLink(user.uid);

  if (!link || link.status !== "active") {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }

  await requireActiveBusiness(link.businessId);

  const snapshot = await getAdminFirestore()
    .collection("businesses")
    .doc(link.businessId)
    .collection("jobs")
    .where("customerId", "==", link.customerId)
    .limit(PORTAL_JOB_LIMIT)
    .get();

  return snapshot.docs
    .filter((document) => document.get("status") !== "inquiry")
    .map((document) => ({
      id: document.id,
      title: String(document.get("title") ?? ""),
      status: String(document.get("status") ?? ""),
      dueDate: serializeDueDate(document.get("dueDate")),
      pricePaisa: Number(document.get("pricePaisa") ?? 0),
      paidPaisa: Number(document.get("paidPaisa") ?? 0),
      balancePaisa: Number(document.get("balancePaisa") ?? 0),
    }))
    .slice(pagination.offset, pagination.offset + pagination.limit);
}

export async function createPortalLinkForUser(
  user: AuthenticatedUser,
  businessId: string,
  customerId: string,
): Promise<PortalLinkView> {
  const context = await requireTenantContext(
    user,
    businessId,
    "customers.write",
  );
  const customerSnapshot = await customerReference(
    context.businessId,
    customerId,
  ).get();

  if (!customerSnapshot.exists) {
    throw new AppError("CUSTOMER_NOT_FOUND", 404, "Customer not found.");
  }

  const { link, reused } = await createPortalLinkRecord(
    context.businessId,
    customerId,
  );

  if (!reused) {
    await appendAuditEvent({
      businessId: context.businessId,
      actorUid: user.uid,
      action: "portal.link.created",
      resourceType: "portalLink",
      resourceId: customerId,
      metadata: { customerId },
    });
  }

  return {
    token: link.token,
    url: `/portal/link/${link.token}`,
    expiresAt: link.expiresAt,
    reused,
  };
}

export async function consumePortalLink(
  user: AuthenticatedUser,
  token: string,
): Promise<ConsumePortalLinkResult> {
  const target = await resolvePortalLinkTarget(token);

  if (!target) {
    throw new AppError(
      "PORTAL_LINK_NOT_FOUND",
      404,
      "This portal link is invalid.",
    );
  }

  await requireActiveBusiness(target.businessId);

  const customerSnapshot = await customerReference(
    target.businessId,
    target.customerId,
  ).get();

  if (!customerSnapshot.exists) {
    throw new AppError("CUSTOMER_NOT_FOUND", 404, "Customer not found.");
  }

  const result = await consumePortalLinkRecord(token, user);

  await appendAuditEvent({
    businessId: result.businessId,
    actorUid: user.uid,
    action: result.alreadyConsumedByUser
      ? "portal.link.already_used"
      : "portal.link.consumed",
    resourceType: "portalLink",
    resourceId: result.customerId,
    metadata: {
      customerId: result.customerId,
      alreadyConsumedByUser: result.alreadyConsumedByUser,
    },
  });

  return result;
}
