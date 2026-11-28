import "server-only";

import { z } from "zod";

import { AppError } from "@/lib/errors/app-error";
import { INDUSTRIES } from "@/modules/businesses/types";
import type { JobType } from "@/modules/jobs/types";
import type { AuthenticatedUser } from "@/modules/auth/domain/session";
import { listJobTypes as listBusinessJobTypes } from "@/modules/jobs/job-types";
import { appendAuditEvent } from "@/server/repositories/audit.repository";
import {
  createJobTypeDocument,
  getJobTypeDocument,
  newJobTypeId,
  updateJobTypeDocument,
} from "@/server/repositories/job-type.repository";
import {
  requireTenantContext,
  type TenantContext,
} from "@/server/services/membership.service";

const jobTypeFieldDefinitionSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[A-Za-z][A-Za-z0-9_-]*$/),
  label: z.string().trim().min(1).max(120),
  type: z.enum(["text", "number", "boolean", "date"]),
  required: z.boolean(),
});

export const createJobTypeSchema = z.object({
  name: z.string().trim().min(2).max(120),
  industry: z.enum(INDUSTRIES).nullable().optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  fields: z.array(jobTypeFieldDefinitionSchema).max(50).default([]),
  active: z.boolean().optional(),
});

export const updateJobTypeSchema = createJobTypeSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one job type field is required.",
  });

export type CreateJobTypeInput = z.infer<typeof createJobTypeSchema>;
export type UpdateJobTypeInput = z.infer<typeof updateJobTypeSchema>;

function invalidRequest(error: z.ZodError): AppError {
  const field = error.issues[0]?.path.join(".") || "body";

  return new AppError(
    "INVALID_REQUEST",
    400,
    `Invalid request field: ${field}`,
  );
}

function assertUniqueKeys(fields: { key: string }[]) {
  const keys = new Set<string>();

  for (const field of fields) {
    if (keys.has(field.key)) {
      throw new AppError(
        "INVALID_REQUEST",
        400,
        `Duplicate custom field key: ${field.key}`,
      );
    }

    keys.add(field.key);
  }
}

export function parseCreateJobType(body: unknown): CreateJobTypeInput {
  const result = createJobTypeSchema.safeParse(body);

  if (!result.success) {
    throw invalidRequest(result.error);
  }

  assertUniqueKeys(result.data.fields);

  return result.data;
}

export function parseUpdateJobType(body: unknown): UpdateJobTypeInput {
  const result = updateJobTypeSchema.safeParse(body);

  if (!result.success) {
    throw invalidRequest(result.error);
  }

  if (result.data.fields) {
    assertUniqueKeys(result.data.fields);
  }

  return result.data;
}

function requireJobTypeAdmin(context: TenantContext) {
  if (
    context.membership.role !== "owner" &&
    context.membership.role !== "manager"
  ) {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }
}

export async function listJobTypesForUser(
  user: AuthenticatedUser,
  businessId: string,
): Promise<JobType[]> {
  const context = await requireTenantContext(user, businessId, "jobs.read");

  return listBusinessJobTypes(context.businessId);
}

export async function createJobTypeForUser(
  user: AuthenticatedUser,
  businessId: string,
  body: unknown,
): Promise<JobType> {
  const context = await requireTenantContext(user, businessId, "jobs.write");

  requireJobTypeAdmin(context);

  const input = parseCreateJobType(body);
  const id = newJobTypeId(context.businessId);
  const jobType = await createJobTypeDocument(context.businessId, {
    id,
    name: input.name,
    industry: input.industry ?? null,
    description: input.description ?? null,
    active: input.active ?? true,
    version: 1,
    fields: input.fields,
  });

  await appendAuditEvent({
    businessId: context.businessId,
    actorUid: context.user.uid,
    action: "job_type.created",
    resourceType: "job_type",
    resourceId: jobType.id,
    metadata: { name: jobType.name, version: jobType.version },
  });

  return jobType;
}

export async function updateJobTypeForUser(
  user: AuthenticatedUser,
  businessId: string,
  jobTypeId: string,
  body: unknown,
): Promise<JobType> {
  const context = await requireTenantContext(user, businessId, "jobs.write");

  requireJobTypeAdmin(context);

  const input = parseUpdateJobType(body);
  const existing = await getJobTypeDocument(context.businessId, jobTypeId);

  if (!existing) {
    throw new AppError("NOT_FOUND", 404, "Job type not found.");
  }

  const updated = await updateJobTypeDocument(context.businessId, jobTypeId, {
    id: jobTypeId,
    name: input.name ?? existing.name,
    industry: input.industry !== undefined ? input.industry : existing.industry,
    description:
      input.description !== undefined
        ? input.description
        : existing.description,
    active: input.active ?? existing.active,
    fields: input.fields ?? existing.fields,
    version: existing.version + 1,
  });

  if (!updated) {
    throw new AppError("NOT_FOUND", 404, "Job type not found.");
  }

  await appendAuditEvent({
    businessId: context.businessId,
    actorUid: context.user.uid,
    action: "job_type.updated",
    resourceType: "job_type",
    resourceId: updated.id,
    metadata: {
      fields: Object.keys(input),
      version: updated.version,
      fieldsChanged: input.fields !== undefined,
    },
  });

  return updated;
}
