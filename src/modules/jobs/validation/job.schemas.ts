import { z } from "zod";

import { AppError } from "@/lib/errors/app-error";
import { JOB_STATUSES } from "@/modules/authorization/workflow";
import type { CustomFieldValue } from "@/modules/jobs/types";

const customFieldValueSchema = z.union([
  z.string(),
  z.number().finite(),
  z.boolean(),
]);

const isoDateString = z
  .string()
  .trim()
  .min(1)
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: "Must be an ISO date string.",
  });

export const createJobSchema = z.object({
  customerId: z.string().trim().min(1).max(200),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().optional(),
  jobTypeId: z.string().trim().min(1).max(200),
  pricePaisa: z.number().int().nonnegative(),
  dueDate: isoDateString.optional(),
  assignedTo: z.string().trim().min(1).max(128).nullable().optional(),
  customFields: z.record(z.string(), customFieldValueSchema).default({}),
});

export const updateJobSchema = z
  .object({
    title: z.string().trim().min(2).max(160).optional(),
    description: z.string().trim().nullable().optional(),
    pricePaisa: z.number().int().nonnegative().optional(),
    dueDate: isoDateString.nullable().optional(),
    assignedTo: z.string().trim().min(1).max(128).nullable().optional(),
    customFields: z.record(z.string(), customFieldValueSchema).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one job field is required.",
  });

export const jobStatusSchema = z.object({
  status: z.enum(JOB_STATUSES),
});

export const jobReopenSchema = z.object({
  reason: z.string().trim().min(5),
});

export type CreateJobInput = z.infer<typeof createJobSchema>;
export type UpdateJobInput = z.infer<typeof updateJobSchema>;
export type JobStatusInput = z.infer<typeof jobStatusSchema>;
export type JobReopenInput = z.infer<typeof jobReopenSchema>;

function invalidRequest(error: z.ZodError): AppError {
  const field = error.issues[0]?.path.join(".") || "body";

  return new AppError(
    "INVALID_REQUEST",
    400,
    `Invalid request field: ${field}`,
  );
}

export function parseCreateJob(body: unknown): CreateJobInput {
  const result = createJobSchema.safeParse(body);

  if (!result.success) {
    throw invalidRequest(result.error);
  }

  return result.data;
}

export function parseUpdateJob(body: unknown): UpdateJobInput {
  const result = updateJobSchema.safeParse(body);

  if (!result.success) {
    throw invalidRequest(result.error);
  }

  return result.data;
}

export function parseJobStatus(body: unknown): JobStatusInput {
  const result = jobStatusSchema.safeParse(body);

  if (!result.success) {
    throw invalidRequest(result.error);
  }

  return result.data;
}

export function parseJobReopen(body: unknown): JobReopenInput {
  const result = jobReopenSchema.safeParse(body);

  if (!result.success) {
    throw invalidRequest(result.error);
  }

  return result.data;
}

export type { CustomFieldValue };
