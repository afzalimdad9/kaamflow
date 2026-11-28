import "server-only";

import type { Pagination } from "@/lib/api/pagination";
import { AppError } from "@/lib/errors/app-error";
import type { AuthenticatedUser } from "@/modules/auth/domain/session";
import type {
  CreateCustomerInput,
  Customer,
  UpdateCustomerInput,
} from "@/modules/customers/types";
import { appendAuditEvent } from "@/server/repositories/audit.repository";
import {
  createCustomer,
  getCustomer,
  listCustomers,
  updateCustomer,
} from "@/server/repositories/customer.repository";
import { requireTenantContext } from "@/server/services/membership.service";

export async function listCustomersForUser(
  user: AuthenticatedUser,
  businessId: string,
  pagination: Pagination,
): Promise<Customer[]> {
  const context = await requireTenantContext(
    user,
    businessId,
    "customers.read",
  );

  return listCustomers(context.businessId, pagination);
}

export async function getCustomerForUser(
  user: AuthenticatedUser,
  businessId: string,
  customerId: string,
): Promise<Customer> {
  const context = await requireTenantContext(
    user,
    businessId,
    "customers.read",
  );
  const customer = await getCustomer(context.businessId, customerId);

  if (!customer) {
    throw new AppError("NOT_FOUND", 404, "Customer not found.");
  }

  return customer;
}

export async function createCustomerForUser(
  user: AuthenticatedUser,
  businessId: string,
  input: CreateCustomerInput,
): Promise<Customer> {
  const context = await requireTenantContext(
    user,
    businessId,
    "customers.write",
  );
  const customer = await createCustomer(context.businessId, input);

  await appendAuditEvent({
    businessId: context.businessId,
    actorUid: context.user.uid,
    action: "customer.created",
    resourceType: "customer",
    resourceId: customer.id,
  });

  return customer;
}

export async function updateCustomerForUser(
  user: AuthenticatedUser,
  businessId: string,
  customerId: string,
  input: UpdateCustomerInput,
): Promise<Customer> {
  const context = await requireTenantContext(
    user,
    businessId,
    "customers.write",
  );
  const customer = await updateCustomer(context.businessId, customerId, input);

  if (!customer) {
    throw new AppError("NOT_FOUND", 404, "Customer not found.");
  }

  await appendAuditEvent({
    businessId: context.businessId,
    actorUid: context.user.uid,
    action: "customer.updated",
    resourceType: "customer",
    resourceId: customer.id,
    metadata: { fields: Object.keys(input) },
  });

  return customer;
}
