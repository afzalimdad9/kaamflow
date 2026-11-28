import "server-only";

import { getAdminFirestore } from "@/lib/firebase/admin";
import type { CustomerLink } from "@/modules/portal/domain/customer-link";

function customerLinkReference(uid: string) {
  return getAdminFirestore().collection("userCustomerLinks").doc(uid);
}

export async function getCustomerLink(
  uid: string,
): Promise<CustomerLink | null> {
  const snapshot = await customerLinkReference(uid).get();

  if (!snapshot.exists) {
    return null;
  }

  return {
    uid: String(snapshot.get("uid") ?? uid),
    businessId: String(snapshot.get("businessId") ?? ""),
    customerId: String(snapshot.get("customerId") ?? ""),
    status: snapshot.get("status") as CustomerLink["status"],
  };
}

export async function setCustomerLink(link: CustomerLink): Promise<void> {
  await customerLinkReference(link.uid).set({
    uid: link.uid,
    businessId: link.businessId,
    customerId: link.customerId,
    status: link.status,
  });
}
