import "server-only";

import { FieldValue } from "firebase-admin/firestore";

import type { Pagination } from "@/lib/api/pagination";
import { getAdminFirestore } from "@/lib/firebase/admin";
import type { JobStatus } from "@/modules/authorization/workflow";
import type {
  CreateJobData,
  CustomFields,
  Job,
  UpdateJobData,
} from "@/modules/jobs/types";

function jobCollection(businessId: string) {
  return getAdminFirestore()
    .collection("businesses")
    .doc(businessId)
    .collection("jobs");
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

function toJob(id: string, data: Record<string, unknown>): Job {
  const customFields =
    data.customFields && typeof data.customFields === "object"
      ? (data.customFields as CustomFields)
      : {};

  return {
    id,
    customerId: typeof data.customerId === "string" ? data.customerId : "",
    title: typeof data.title === "string" ? data.title : "",
    description: typeof data.description === "string" ? data.description : "",
    status: (data.status as JobStatus) ?? "inquiry",
    pricePaisa: typeof data.pricePaisa === "number" ? data.pricePaisa : 0,
    paidPaisa: typeof data.paidPaisa === "number" ? data.paidPaisa : 0,
    balancePaisa: typeof data.balancePaisa === "number" ? data.balancePaisa : 0,
    assignedTo: typeof data.assignedTo === "string" ? data.assignedTo : null,
    jobTypeId: typeof data.jobTypeId === "string" ? data.jobTypeId : "",
    schemaVersion:
      typeof data.schemaVersion === "number" ? data.schemaVersion : 1,
    customFields,
    dueDate: typeof data.dueDate === "string" ? data.dueDate : null,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

export async function listJobs(
  businessId: string,
  pagination: Pagination,
  assignedTo?: string,
): Promise<Job[]> {
  const ordered = jobCollection(businessId).orderBy("createdAt", "desc");
  const filtered = assignedTo
    ? ordered.where("assignedTo", "==", assignedTo)
    : ordered;
  const snapshot = await filtered
    .limit(pagination.limit)
    .offset(pagination.offset)
    .get();

  return snapshot.docs.map((document) =>
    toJob(document.id, document.data() as Record<string, unknown>),
  );
}

export async function getJob(
  businessId: string,
  jobId: string,
): Promise<Job | null> {
  const snapshot = await jobCollection(businessId).doc(jobId).get();

  return snapshot.exists
    ? toJob(jobId, snapshot.data() as Record<string, unknown>)
    : null;
}

export async function createJob(
  businessId: string,
  input: CreateJobData,
): Promise<Job> {
  const reference = jobCollection(businessId).doc();
  const now = FieldValue.serverTimestamp();

  await reference.set({
    ...input,
    createdAt: now,
    updatedAt: now,
  });

  return {
    id: reference.id,
    ...input,
    createdAt: null,
    updatedAt: null,
  };
}

export async function updateJob(
  businessId: string,
  jobId: string,
  input: UpdateJobData,
): Promise<Job | null> {
  const reference = jobCollection(businessId).doc(jobId);
  const snapshot = await reference.get();

  if (!snapshot.exists) {
    return null;
  }

  await reference.update({
    ...input,
    updatedAt: FieldValue.serverTimestamp(),
  });

  return getJob(businessId, jobId);
}
