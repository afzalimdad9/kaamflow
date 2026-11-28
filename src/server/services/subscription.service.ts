import "server-only";

import { AppError } from "@/lib/errors/app-error";
import type { AuthenticatedUser } from "@/modules/auth/domain/session";
import { appendAuditEvent } from "@/server/repositories/audit.repository";
import {
  getSubscriptionDocument,
  saveSubscriptionDocument,
  type PlanId,
  type SubscriptionRecord,
} from "@/server/repositories/subscription.repository";
import {
  requireTenantContext,
  type TenantContext,
} from "@/server/services/membership.service";

function requireOwner(context: TenantContext) {
  if (context.membership.role !== "owner") {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }
}

export function parsePlanInput(body: unknown): PlanId {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AppError("INVALID_REQUEST", 400, "Invalid request body.");
  }

  const plan = (body as Record<string, unknown>).plan;

  if (plan === "free" || plan === "pro") {
    return plan;
  }

  throw new AppError("INVALID_REQUEST", 400, "Plan must be free or pro.");
}

export async function getSubscriptionForUser(
  user: AuthenticatedUser,
  businessId: string,
): Promise<SubscriptionRecord> {
  const context = await requireTenantContext(user, businessId, "business.read");

  requireOwner(context);

  const stored = await getSubscriptionDocument(context.businessId);

  return (
    stored ?? {
      plan: "free",
      status: "active",
      updatedAt: null,
      updatedBy: null,
    }
  );
}

export async function selectPlanForUser(
  user: AuthenticatedUser,
  businessId: string,
  body: unknown,
): Promise<SubscriptionRecord> {
  const context = await requireTenantContext(
    user,
    businessId,
    "business.write",
  );

  requireOwner(context);

  const plan = parsePlanInput(body);
  const previous = await getSubscriptionDocument(context.businessId);
  const subscription = await saveSubscriptionDocument(
    context.businessId,
    plan,
    context.user.uid,
  );

  await appendAuditEvent({
    businessId: context.businessId,
    actorUid: context.user.uid,
    action: "subscription.plan_selected",
    resourceType: "subscription",
    resourceId: "plan",
    metadata: { plan, previousPlan: previous?.plan ?? "free" },
  });

  return subscription;
}
