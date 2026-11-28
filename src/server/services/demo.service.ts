import "server-only";

import type { JobStatus } from "@/modules/authorization/workflow";
import type { AuthenticatedUser } from "@/modules/auth/domain/session";
import type { Business } from "@/modules/businesses/types";
import type { CreateCustomerInput } from "@/modules/customers/types";
import { ensureDefaultJobTypes } from "@/modules/jobs/job-types";
import type { CreateJobInput } from "@/modules/jobs/validation/job.schemas";
import type { PaymentInput } from "@/modules/payments/validation/payment.schemas";
import { appendAuditEvent } from "@/server/repositories/audit.repository";
import { getCustomerLink } from "@/server/repositories/customer-link.repository";
import {
  createBusinessForUser,
  listBusinessesForUser,
} from "@/server/services/business.service";
import { createCustomerForUser } from "@/server/services/customer.service";
import {
  createJobForUser,
  transitionJobStatusForUser,
} from "@/server/services/job.service";
import { requireTenantContext } from "@/server/services/membership.service";
import { recordPayment } from "@/server/services/payment.service";
import { linkCustomerToUser } from "@/server/services/portal.service";

const DEMO_BUSINESS_NAME = "Demo Workspace";
const STATUS_FLOW: JobStatus[] = [
  "inquiry",
  "confirmed",
  "in_progress",
  "ready",
  "delivered",
];

type DemoJobSeed = {
  customerIndex: number;
  title: string;
  description: string;
  jobTypeId: string;
  pricePaisa: number;
  dueInDays: number;
  customFields: CreateJobInput["customFields"];
  targetStatus: JobStatus;
};

type DemoPaymentSeed = {
  jobIndex: number;
  amountPaisa: number;
  method: PaymentInput["method"];
  direction: PaymentInput["direction"];
  note: string;
};

export async function seedDemoWorkspace(user: AuthenticatedUser): Promise<{
  business: Business;
  created: boolean;
}> {
  const existing = (await listBusinessesForUser(user)).find(
    (business) => business.name === DEMO_BUSINESS_NAME,
  );

  if (existing) {
    return { business: existing, created: false };
  }

  const business = await createBusinessForUser(user, {
    name: DEMO_BUSINESS_NAME,
    industry: "other",
  });
  const context = await requireTenantContext(
    user,
    business.id,
    "customers.write",
  );

  await ensureDefaultJobTypes(business.id);

  const customerSeeds: CreateCustomerInput[] = [
    {
      name: "Demo Customer One",
      phone: "+92 300 0000001",
      notes: "Sample customer for the demo workspace.",
    },
    {
      name: "Demo Customer Two",
      phone: "+92 300 0000002",
      notes: "Sample customer for the demo workspace.",
    },
    {
      name: "Demo Customer Three",
      phone: "+92 300 0000003",
      notes: "Sample customer for the demo workspace.",
    },
  ];

  const customers = [];

  for (const input of customerSeeds) {
    customers.push(await createCustomerForUser(user, business.id, input));
  }

  const jobSeeds: DemoJobSeed[] = [
    {
      customerIndex: 0,
      title: "Demo consultation",
      description: "Sample job in the inquiry stage.",
      jobTypeId: "generic",
      pricePaisa: 250000,
      dueInDays: 7,
      customFields: { details: "Initial consultation", quantity: 1 },
      targetStatus: "inquiry",
    },
    {
      customerIndex: 1,
      title: "Demo tailoring order",
      description: "Sample job confirmed with a customer.",
      jobTypeId: "tailoring",
      pricePaisa: 450000,
      dueInDays: 10,
      customFields: { garment: "Shirt", rush: false },
      targetStatus: "confirmed",
    },
    {
      customerIndex: 2,
      title: "Demo electronics repair",
      description: "Sample job currently in progress.",
      jobTypeId: "electronics_repair",
      pricePaisa: 850000,
      dueInDays: 5,
      customFields: { device: "Phone", fault: "Cracked screen" },
      targetStatus: "in_progress",
    },
    {
      customerIndex: 0,
      title: "Demo signage setup",
      description: "Sample completed job.",
      jobTypeId: "generic",
      pricePaisa: 1200000,
      dueInDays: -2,
      customFields: { details: "Store signage", notes: "Delivered" },
      targetStatus: "delivered",
    },
  ];

  const jobIds: string[] = [];

  for (const seed of jobSeeds) {
    const job = await createJobForUser(user, business.id, {
      customerId: customers[seed.customerIndex].id,
      title: seed.title,
      description: seed.description,
      jobTypeId: seed.jobTypeId,
      pricePaisa: seed.pricePaisa,
      dueDate: new Date(
        Date.now() + seed.dueInDays * 24 * 60 * 60 * 1000,
      ).toISOString(),
      customFields: seed.customFields,
    });

    const transitions = STATUS_FLOW.slice(
      1,
      STATUS_FLOW.indexOf(seed.targetStatus) + 1,
    );

    for (const status of transitions) {
      await transitionJobStatusForUser(user, business.id, job.id, { status });
    }

    jobIds.push(job.id);
  }

  const paymentSeeds: DemoPaymentSeed[] = [
    {
      jobIndex: 1,
      amountPaisa: 200000,
      method: "cash",
      direction: "charge",
      note: "Demo advance payment",
    },
    {
      jobIndex: 2,
      amountPaisa: 300000,
      method: "bank_transfer",
      direction: "charge",
      note: "Demo milestone payment",
    },
    {
      jobIndex: 1,
      amountPaisa: 50000,
      method: "cash",
      direction: "refund",
      note: "Demo adjustment",
    },
  ];

  for (const [index, seed] of paymentSeeds.entries()) {
    await recordPayment(context, jobIds[seed.jobIndex], {
      amountPaisa: seed.amountPaisa,
      method: seed.method,
      direction: seed.direction,
      idempotencyKey: `demo-${business.id}-${index + 1}`,
      note: seed.note,
    });
  }

  const existingLink = await getCustomerLink(user.uid);

  if (!existingLink || existingLink.status !== "active") {
    await linkCustomerToUser(context, customers[0].id);
  }

  await appendAuditEvent({
    businessId: business.id,
    actorUid: user.uid,
    action: "demo.workspace_seeded",
    resourceType: "business",
    resourceId: business.id,
  });

  return { business, created: true };
}
