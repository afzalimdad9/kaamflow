import "server-only";

import { FieldValue } from "firebase-admin/firestore";

import { getAdminFirestore } from "@/lib/firebase/admin";
import type { Pagination } from "@/lib/api/pagination";
import type { AuditEventInput } from "@/modules/audit/validation/audit.schemas";

function auditCollection(businessId: string) {
  return getAdminFirestore()
    .collection("businesses")
    .doc(businessId)
    .collection("auditEvents");
}

export async function appendAuditEvent(input: AuditEventInput) {
  await auditCollection(input.businessId).add({
    ...input,
    createdAt: FieldValue.serverTimestamp(),
  });
}

export async function listAuditEvents(
  businessId: string,
  pagination: Pagination,
) {
  const snapshot = await auditCollection(businessId)
    .orderBy("createdAt", "desc")
    .limit(pagination.limit)
    .offset(pagination.offset)
    .get();

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  }));
}
