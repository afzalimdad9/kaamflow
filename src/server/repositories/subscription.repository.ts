import "server-only";

import { FieldValue } from "firebase-admin/firestore";

import { getAdminFirestore } from "@/lib/firebase/admin";

export const PLAN_IDS = ["free", "pro"] as const;

export type PlanId = (typeof PLAN_IDS)[number];

export type SubscriptionRecord = {
  plan: PlanId;
  status: "active";
  updatedAt: string | null;
  updatedBy: string | null;
};

function businessReference(businessId: string) {
  return getAdminFirestore().collection("businesses").doc(businessId);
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

  if (value && typeof value === "object" && "toMillis" in value) {
    const toMillis = (value as { toMillis?: unknown }).toMillis;

    if (typeof toMillis === "function") {
      const millis = toMillis.call(value) as number;

      return Number.isFinite(millis) ? new Date(millis).toISOString() : null;
    }
  }

  return null;
}

export async function getSubscriptionDocument(
  businessId: string,
): Promise<SubscriptionRecord | null> {
  const snapshot = await businessReference(businessId).get();

  if (!snapshot.exists) {
    return null;
  }

  const stored = snapshot.get("subscription");

  if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
    return null;
  }

  const data = stored as Record<string, unknown>;
  const plan = PLAN_IDS.find((value) => value === data.plan);

  if (!plan) {
    return null;
  }

  return {
    plan,
    status: "active",
    updatedAt: timestampToIso(data.updatedAt),
    updatedBy: typeof data.updatedBy === "string" ? data.updatedBy : null,
  };
}

export async function saveSubscriptionDocument(
  businessId: string,
  plan: PlanId,
  updatedBy: string,
): Promise<SubscriptionRecord> {
  await businessReference(businessId).set(
    {
      subscription: {
        plan,
        status: "active",
        updatedAt: FieldValue.serverTimestamp(),
        updatedBy,
      },
    },
    { merge: true },
  );

  const saved = await getSubscriptionDocument(businessId);

  return (
    saved ?? {
      plan,
      status: "active",
      updatedAt: null,
      updatedBy,
    }
  );
}
