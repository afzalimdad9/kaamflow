import "server-only";

import { AppError } from "@/lib/errors/app-error";
import { getBusiness } from "@/server/repositories/business.repository";
import { getUserMembership } from "@/server/repositories/membership.repository";
import {
  hasPermission,
  type Permission,
} from "@/modules/authorization/permissions";
import type { Membership } from "@/modules/authorization/membership";
import type { AuthenticatedUser } from "@/modules/auth/domain/session";

export type TenantContext = {
  user: AuthenticatedUser;
  businessId: string;
  membership: Membership;
};

export async function requireTenantContext(
  user: AuthenticatedUser,
  businessId: string,
  permission?: Permission,
): Promise<TenantContext> {
  const [business, membership] = await Promise.all([
    getBusiness(businessId),
    getUserMembership(user.uid, businessId),
  ]);

  if (
    !business ||
    business.status !== "active" ||
    !membership ||
    membership.status !== "active"
  ) {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }

  if (permission && !hasPermission(membership.role, permission)) {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }

  return { user, businessId, membership };
}
