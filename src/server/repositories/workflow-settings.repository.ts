import "server-only";

import { FieldValue } from "firebase-admin/firestore";

import { getAdminFirestore } from "@/lib/firebase/admin";
import type { WorkflowTransitions } from "@/modules/authorization/workflow";

export type WorkflowSettingsRecord = {
  allowedTransitions: unknown;
  updatedAt: string | null;
};

function workflowSettingsReference(businessId: string) {
  return getAdminFirestore()
    .collection("businesses")
    .doc(businessId)
    .collection("settings")
    .doc("workflow");
}

function timestampToIso(value: unknown): string | null {
  if (typeof value === "string") {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (value && typeof value === "object" && "toDate" in value) {
    const toDate = (value as { toDate?: unknown }).toDate;

    if (typeof toDate === "function") {
      return (toDate.call(value) as Date).toISOString();
    }
  }

  return null;
}

export async function getWorkflowSettingsDocument(
  businessId: string,
): Promise<WorkflowSettingsRecord | null> {
  const snapshot = await workflowSettingsReference(businessId).get();

  if (!snapshot.exists) {
    return null;
  }

  return {
    allowedTransitions: snapshot.get("allowedTransitions") ?? null,
    updatedAt: timestampToIso(snapshot.get("updatedAt")),
  };
}

export async function saveWorkflowSettingsDocument(
  businessId: string,
  allowedTransitions: WorkflowTransitions,
  updatedBy: string,
): Promise<void> {
  await workflowSettingsReference(businessId).set({
    allowedTransitions,
    updatedBy,
    updatedAt: FieldValue.serverTimestamp(),
  });
}
