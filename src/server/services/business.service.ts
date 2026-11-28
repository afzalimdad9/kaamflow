import "server-only";

import { getAdminFirestore } from "@/lib/firebase/admin";
import type { Business } from "@/modules/businesses/types";
import type { AuthenticatedUser } from "@/modules/auth/domain/session";
import type { CreateBusinessInput } from "@/modules/businesses/validation/business.schemas";
import { appendAuditEvent } from "@/server/repositories/audit.repository";
import {
  addBusinessCreationToBatch,
  getBusiness,
} from "@/server/repositories/business.repository";
import { listUserMemberships } from "@/server/repositories/membership.repository";

export async function createBusinessForUser(
  user: AuthenticatedUser,
  input: CreateBusinessInput,
): Promise<Business> {
  const firestore = getAdminFirestore();
  const businessId = firestore.collection("businesses").doc().id;
  const batch = firestore.batch();

  addBusinessCreationToBatch(
    batch,
    businessId,
    user.uid,
    input.name,
    input.industry,
  );

  await batch.commit();

  await appendAuditEvent({
    businessId,
    actorUid: user.uid,
    action: "business.created",
    resourceType: "business",
    resourceId: businessId,
  });

  return {
    id: businessId,
    name: input.name,
    industry: input.industry,
    status: "active",
    ownerUid: user.uid,
  };
}

export async function listBusinessesForUser(
  user: AuthenticatedUser,
): Promise<Business[]> {
  const memberships = await listUserMemberships(user.uid);

  const businesses = await Promise.all(
    memberships
      .filter((membership) => membership.status === "active")
      .map((membership) => getBusiness(membership.businessId)),
  );

  return businesses.filter(
    (business): business is Business =>
      business !== null && business.status === "active",
  );
}
