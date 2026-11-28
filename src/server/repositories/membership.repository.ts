import "server-only";

import type { WriteBatch } from "firebase-admin/firestore";

import { getAdminFirestore } from "@/lib/firebase/admin";
import type { Membership } from "@/modules/authorization/membership";
import type { Role } from "@/modules/authorization/permissions";

function userBusinessReference(uid: string, businessId: string) {
  return getAdminFirestore()
    .collection("users")
    .doc(uid)
    .collection("businesses")
    .doc(businessId);
}

export async function getUserMembership(
  uid: string,
  businessId: string,
): Promise<Membership | null> {
  const snapshot = await userBusinessReference(uid, businessId).get();

  if (!snapshot.exists) {
    return null;
  }

  return {
    businessId,
    uid,
    role: snapshot.get("role") as Role,
    status: snapshot.get("status") as Membership["status"],
  };
}

export async function listUserMemberships(uid: string): Promise<Membership[]> {
  const snapshot = await getAdminFirestore()
    .collection("users")
    .doc(uid)
    .collection("businesses")
    .get();

  return snapshot.docs.map((document) => ({
    businessId: document.id,
    uid,
    role: document.get("role") as Role,
    status: document.get("status") as Membership["status"],
  }));
}

export function addMembershipToBatch(
  batch: WriteBatch,
  uid: string,
  businessId: string,
  role: Role,
) {
  batch.set(userBusinessReference(uid, businessId), {
    uid,
    businessId,
    role,
    status: "active",
  });

  batch.set(
    getAdminFirestore()
      .collection("businesses")
      .doc(businessId)
      .collection("members")
      .doc(uid),
    {
      uid,
      businessId,
      role,
      status: "active",
    },
  );
}
