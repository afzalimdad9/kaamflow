import "server-only";

import { AppError } from "@/lib/errors/app-error";
import type { JobType } from "@/modules/jobs/types";
import {
  createJobTypeDocument,
  getJobTypeDocument,
  listJobTypeDocuments,
  type JobTypeRecordInput,
} from "@/server/repositories/job-type.repository";

export { validateCustomFields } from "@/modules/jobs/validation/custom-fields";

export const DEFAULT_JOB_TYPES: readonly JobTypeRecordInput[] = [
  {
    id: "generic",
    name: "Generic job",
    version: 1,
    fields: [
      { key: "details", label: "Details", type: "text", required: false },
      { key: "notes", label: "Notes", type: "text", required: false },
      { key: "quantity", label: "Quantity", type: "number", required: false },
    ],
  },
  {
    id: "tailoring",
    name: "Tailoring",
    version: 1,
    fields: [
      { key: "garment", label: "Garment", type: "text", required: true },
      {
        key: "measurements",
        label: "Measurements",
        type: "text",
        required: false,
      },
      { key: "rush", label: "Rush order", type: "boolean", required: false },
      { key: "dueOn", label: "Due on", type: "date", required: false },
    ],
  },
  {
    id: "electronics_repair",
    name: "Electronics repair",
    version: 1,
    fields: [
      { key: "device", label: "Device", type: "text", required: true },
      { key: "fault", label: "Fault", type: "text", required: true },
      {
        key: "underWarranty",
        label: "Under warranty",
        type: "boolean",
        required: false,
      },
    ],
  },
];

const DEFAULT_JOB_TYPE_IDS = new Set(DEFAULT_JOB_TYPES.map((type) => type.id));

export async function ensureDefaultJobTypes(businessId: string) {
  if (!businessId) {
    throw new AppError("INVALID_REQUEST", 400, "A business id is required.");
  }

  await Promise.all(
    DEFAULT_JOB_TYPES.map(async (template) => {
      const existing = await getJobTypeDocument(businessId, template.id);

      if (!existing) {
        await createJobTypeDocument(businessId, template);
      }
    }),
  );
}

export async function getJobType(
  businessId: string,
  jobTypeId: string,
): Promise<JobType | null> {
  const existing = await getJobTypeDocument(businessId, jobTypeId);

  if (existing) {
    return existing;
  }

  if (DEFAULT_JOB_TYPE_IDS.has(jobTypeId)) {
    await ensureDefaultJobTypes(businessId);

    return getJobTypeDocument(businessId, jobTypeId);
  }

  return null;
}

export async function listJobTypes(businessId: string): Promise<JobType[]> {
  await ensureDefaultJobTypes(businessId);

  const jobTypes = await listJobTypeDocuments(businessId);

  return jobTypes.sort((left, right) => left.id.localeCompare(right.id));
}
