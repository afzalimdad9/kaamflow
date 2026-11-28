import "server-only";

import { FieldValue } from "firebase-admin/firestore";

import { getAdminFirestore } from "@/lib/firebase/admin";
import type { JobType, JobTypeFieldDefinition } from "@/modules/jobs/types";

export type JobTypeRecordInput = {
  id: string;
  name: string;
  version: number;
  fields: JobTypeFieldDefinition[];
  industry?: string | null;
  description?: string | null;
  active?: boolean;
};

function jobTypeCollection(businessId: string) {
  return getAdminFirestore()
    .collection("businesses")
    .doc(businessId)
    .collection("jobTypes");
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

export function toJobType(id: string, data: Record<string, unknown>): JobType {
  return {
    id,
    name: typeof data.name === "string" ? data.name : id,
    industry: typeof data.industry === "string" ? data.industry : null,
    description: typeof data.description === "string" ? data.description : null,
    active: data.active !== false,
    version: typeof data.version === "number" ? data.version : 1,
    fields: Array.isArray(data.fields)
      ? (data.fields as JobTypeFieldDefinition[])
      : [],
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

export async function getJobTypeDocument(
  businessId: string,
  jobTypeId: string,
): Promise<JobType | null> {
  const snapshot = await jobTypeCollection(businessId).doc(jobTypeId).get();

  return snapshot.exists
    ? toJobType(jobTypeId, snapshot.data() as Record<string, unknown>)
    : null;
}

export async function listJobTypeDocuments(
  businessId: string,
): Promise<JobType[]> {
  const snapshot = await jobTypeCollection(businessId).get();

  return snapshot.docs.map((document) =>
    toJobType(document.id, document.data() as Record<string, unknown>),
  );
}

export async function createJobTypeDocument(
  businessId: string,
  input: JobTypeRecordInput,
): Promise<JobType> {
  const now = FieldValue.serverTimestamp();
  const reference = jobTypeCollection(businessId).doc(input.id);

  await reference.set({
    name: input.name,
    industry: input.industry ?? null,
    description: input.description ?? null,
    active: input.active ?? true,
    version: input.version,
    fields: input.fields,
    createdAt: now,
    updatedAt: now,
  });

  return {
    id: input.id,
    name: input.name,
    industry: input.industry ?? null,
    description: input.description ?? null,
    active: input.active ?? true,
    version: input.version,
    fields: input.fields,
    createdAt: null,
    updatedAt: null,
  };
}

export async function updateJobTypeDocument(
  businessId: string,
  jobTypeId: string,
  input: JobTypeRecordInput,
): Promise<JobType | null> {
  const reference = jobTypeCollection(businessId).doc(jobTypeId);
  const snapshot = await reference.get();

  if (!snapshot.exists) {
    return null;
  }

  await reference.update({
    name: input.name,
    industry: input.industry ?? null,
    description: input.description ?? null,
    active: input.active ?? true,
    version: input.version,
    fields: input.fields,
    updatedAt: FieldValue.serverTimestamp(),
  });

  return getJobTypeDocument(businessId, jobTypeId);
}

export function newJobTypeId(businessId: string) {
  return jobTypeCollection(businessId).doc().id;
}

export {
  getJobTypeDocument as getJobType,
  listJobTypeDocuments as listJobTypes,
};
