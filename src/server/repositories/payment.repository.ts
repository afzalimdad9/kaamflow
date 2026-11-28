import "server-only";

import {
  FieldValue,
  type DocumentSnapshot,
  type Transaction,
} from "firebase-admin/firestore";

import type { Pagination } from "@/lib/api/pagination";
import { getAdminFirestore } from "@/lib/firebase/admin";
import type { PaymentInput } from "@/modules/payments/validation/payment.schemas";

export type PaymentEventView = {
  id: string;
  businessId: string;
  jobId: string;
  amountPaisa: number;
  signedAmountPaisa: number;
  method: PaymentInput["method"];
  direction: PaymentInput["direction"];
  idempotencyKey: string;
  note: string | null;
  actorUid: string;
  createdAt: string | null;
};

export type NewPaymentEvent = Omit<
  PaymentEventView,
  "id" | "businessId" | "createdAt" | "note"
> & {
  note?: string;
};

function paymentEventsCollection(businessId: string) {
  return getAdminFirestore()
    .collection("businesses")
    .doc(businessId)
    .collection("paymentEvents");
}

export function paymentEventReference(businessId: string, eventId: string) {
  return paymentEventsCollection(businessId).doc(eventId);
}

export function paymentIdempotencyReference(businessId: string, key: string) {
  return getAdminFirestore()
    .collection("businesses")
    .doc(businessId)
    .collection("paymentIdempotency")
    .doc(encodeURIComponent(key));
}

function timestampToIso(value: unknown): string | null {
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

export function serializePaymentEvent(
  document: DocumentSnapshot,
): PaymentEventView | null {
  const data = document.data();

  if (!data) {
    return null;
  }

  return {
    id: typeof data.id === "string" ? data.id : document.id,
    businessId: String(data.businessId ?? ""),
    jobId: String(data.jobId ?? ""),
    amountPaisa: Number(data.amountPaisa ?? 0),
    signedAmountPaisa: Number(data.signedAmountPaisa ?? 0),
    method: data.method as PaymentEventView["method"],
    direction: data.direction as PaymentEventView["direction"],
    idempotencyKey: String(data.idempotencyKey ?? ""),
    note: typeof data.note === "string" ? data.note : null,
    actorUid: String(data.actorUid ?? ""),
    createdAt: timestampToIso(data.createdAt),
  };
}

export async function readIdempotencyEventId(
  transaction: Transaction,
  businessId: string,
  key: string,
): Promise<string | null> {
  const snapshot = await transaction.get(
    paymentIdempotencyReference(businessId, key),
  );

  if (!snapshot.exists) {
    return null;
  }

  const eventId = snapshot.get("eventId");

  return typeof eventId === "string" && eventId.length > 0 ? eventId : null;
}

export function addPaymentEventToBatch(
  transaction: Transaction,
  businessId: string,
  event: NewPaymentEvent,
  idempotencyKey: string,
): string {
  const eventId = paymentEventsCollection(businessId).doc().id;

  transaction.set(paymentEventReference(businessId, eventId), {
    id: eventId,
    businessId,
    ...event,
    note: event.note ?? null,
    createdAt: FieldValue.serverTimestamp(),
  });

  transaction.set(paymentIdempotencyReference(businessId, idempotencyKey), {
    businessId,
    key: idempotencyKey,
    eventId,
    createdAt: FieldValue.serverTimestamp(),
  });

  return eventId;
}

export async function listPaymentEvents(
  businessId: string,
  pagination: Pagination,
): Promise<PaymentEventView[]> {
  const snapshot = await paymentEventsCollection(businessId)
    .orderBy("createdAt", "desc")
    .limit(pagination.limit)
    .offset(pagination.offset)
    .get();

  return snapshot.docs
    .map((document) => serializePaymentEvent(document))
    .filter((event): event is PaymentEventView => event !== null);
}

export async function listPaymentEventsForJobs(
  businessId: string,
  jobIds: string[],
  pagination: Pagination,
): Promise<PaymentEventView[]> {
  if (jobIds.length === 0) {
    return [];
  }

  const fetchLimit = pagination.offset + pagination.limit;
  const snapshots = await Promise.all(
    chunkIds(jobIds, 10).map((ids) =>
      paymentEventsCollection(businessId)
        .where("jobId", "in", ids)
        .limit(fetchLimit)
        .get(),
    ),
  );

  const byId = new Map<string, PaymentEventView>();

  for (const snapshot of snapshots) {
    for (const document of snapshot.docs) {
      const event = serializePaymentEvent(document);

      if (event) {
        byId.set(event.id, event);
      }
    }
  }

  return [...byId.values()]
    .sort((left, right) =>
      (right.createdAt ?? "").localeCompare(left.createdAt ?? ""),
    )
    .slice(pagination.offset, pagination.offset + pagination.limit);
}

function chunkIds(ids: string[], size: number): string[][] {
  const chunks: string[][] = [];

  for (let index = 0; index < ids.length; index += size) {
    chunks.push(ids.slice(index, index + size));
  }

  return chunks;
}
