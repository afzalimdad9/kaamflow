import "server-only";

import { FieldValue } from "firebase-admin/firestore";

import type { Pagination } from "@/lib/api/pagination";
import { getAdminFirestore } from "@/lib/firebase/admin";
import type {
  CreateCustomerInput,
  Customer,
  UpdateCustomerInput,
} from "@/modules/customers/types";

function customerCollection(businessId: string) {
  return getAdminFirestore()
    .collection("businesses")
    .doc(businessId)
    .collection("customers");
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

function toCustomer(id: string, data: Record<string, unknown>): Customer {
  return {
    id,
    name: typeof data.name === "string" ? data.name : "",
    phone: typeof data.phone === "string" ? data.phone : null,
    email: typeof data.email === "string" ? data.email : null,
    address: typeof data.address === "string" ? data.address : null,
    notes: typeof data.notes === "string" ? data.notes : null,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

export async function listCustomers(
  businessId: string,
  pagination: Pagination,
): Promise<Customer[]> {
  const snapshot = await customerCollection(businessId)
    .orderBy("name")
    .limit(pagination.limit)
    .offset(pagination.offset)
    .get();

  return snapshot.docs.map((document) =>
    toCustomer(document.id, document.data() as Record<string, unknown>),
  );
}

export async function getCustomer(
  businessId: string,
  customerId: string,
): Promise<Customer | null> {
  const snapshot = await customerCollection(businessId).doc(customerId).get();

  return snapshot.exists
    ? toCustomer(customerId, snapshot.data() as Record<string, unknown>)
    : null;
}

export async function createCustomer(
  businessId: string,
  input: CreateCustomerInput,
): Promise<Customer> {
  const reference = customerCollection(businessId).doc();
  const now = FieldValue.serverTimestamp();

  await reference.set({
    name: input.name,
    phone: input.phone ?? null,
    email: input.email ?? null,
    address: input.address ?? null,
    notes: input.notes ?? null,
    createdAt: now,
    updatedAt: now,
  });

  return {
    id: reference.id,
    name: input.name,
    phone: input.phone ?? null,
    email: input.email ?? null,
    address: input.address ?? null,
    notes: input.notes ?? null,
    createdAt: null,
    updatedAt: null,
  };
}

export async function updateCustomer(
  businessId: string,
  customerId: string,
  input: UpdateCustomerInput,
): Promise<Customer | null> {
  const reference = customerCollection(businessId).doc(customerId);
  const snapshot = await reference.get();

  if (!snapshot.exists) {
    return null;
  }

  await reference.update({
    ...input,
    updatedAt: FieldValue.serverTimestamp(),
  });

  return getCustomer(businessId, customerId);
}
