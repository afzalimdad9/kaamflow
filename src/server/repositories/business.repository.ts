import "server-only";

import { FieldValue, type WriteBatch } from "firebase-admin/firestore";

import { getAdminFirestore } from "@/lib/firebase/admin";
import { addMembershipToBatch } from "@/server/repositories/membership.repository";
import type { Business, Industry } from "@/modules/businesses/types";

function businessReference(businessId: string) {
  return getAdminFirestore().collection("businesses").doc(businessId);
}

export async function getBusiness(
  businessId: string,
): Promise<Business | null> {
  const snapshot = await businessReference(businessId).get();

  if (!snapshot.exists) {
    return null;
  }

  return {
    id: businessId,
    name: snapshot.get("name"),
    industry: snapshot.get("industry") as Industry,
    status: snapshot.get("status") as Business["status"],
    ownerUid: snapshot.get("ownerUid"),
  };
}

export function addBusinessCreationToBatch(
  batch: WriteBatch,
  businessId: string,
  ownerUid: string,
  name: string,
  industry: Industry,
) {
  const now = FieldValue.serverTimestamp();

  batch.set(businessReference(businessId), {
    name,
    industry,
    status: "active",
    ownerUid,
    createdAt: now,
    updatedAt: now,
  });

  addMembershipToBatch(batch, ownerUid, businessId, "owner");
}
