import "server-only";

import type { Pagination } from "@/lib/api/pagination";
import { AppError } from "@/lib/errors/app-error";
import {
  canTransitionJob,
  type JobStatus,
} from "@/modules/authorization/workflow";
import type { AuthenticatedUser } from "@/modules/auth/domain/session";
import { getJobType, validateCustomFields } from "@/modules/jobs/job-types";
import type {
  CreateJobInput,
  JobReopenInput,
  JobStatusInput,
  UpdateJobInput,
} from "@/modules/jobs/validation/job.schemas";
import type { Job, UpdateJobData } from "@/modules/jobs/types";
import { appendAuditEvent } from "@/server/repositories/audit.repository";
import { getCustomer } from "@/server/repositories/customer.repository";
import {
  createJob,
  getJob,
  listJobs,
  updateJob,
} from "@/server/repositories/job.repository";
import {
  requireTenantContext,
  type TenantContext,
} from "@/server/services/membership.service";
import { getWorkflowSettingsForBusiness } from "@/server/services/workflow-settings.service";

function assertJobVisible(context: TenantContext, job: Job) {
  if (
    context.membership.role === "employee" &&
    job.assignedTo !== context.user.uid
  ) {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }
}

export async function listJobsForUser(
  user: AuthenticatedUser,
  businessId: string,
  pagination: Pagination,
): Promise<Job[]> {
  const context = await requireTenantContext(user, businessId, "jobs.read");

  return listJobs(
    context.businessId,
    pagination,
    context.membership.role === "employee" ? context.user.uid : undefined,
  );
}

export async function getJobForUser(
  user: AuthenticatedUser,
  businessId: string,
  jobId: string,
): Promise<Job> {
  const context = await requireTenantContext(user, businessId, "jobs.read");
  const job = await getJob(context.businessId, jobId);

  if (!job) {
    throw new AppError("NOT_FOUND", 404, "Job not found.");
  }

  assertJobVisible(context, job);

  return job;
}

export async function createJobForUser(
  user: AuthenticatedUser,
  businessId: string,
  input: CreateJobInput,
): Promise<Job> {
  const context = await requireTenantContext(user, businessId, "jobs.write");
  const customer = await getCustomer(context.businessId, input.customerId);

  if (!customer) {
    throw new AppError("NOT_FOUND", 404, "Customer not found.");
  }

  const jobType = await getJobType(context.businessId, input.jobTypeId);

  if (!jobType || !jobType.active) {
    throw new AppError("INVALID_REQUEST", 400, "Unknown job type.");
  }

  validateCustomFields(input.customFields, jobType.fields);

  const assignedTo =
    context.membership.role === "employee"
      ? context.user.uid
      : (input.assignedTo ?? null);

  if (
    context.membership.role === "employee" &&
    input.assignedTo !== undefined &&
    input.assignedTo !== context.user.uid
  ) {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }

  if (
    context.membership.role !== "employee" &&
    (input.assignedTo ?? null) !== null
  ) {
    await requireTenantContext(user, businessId, "jobs.assign");
  }

  const job = await createJob(context.businessId, {
    customerId: input.customerId,
    title: input.title,
    description: input.description ?? "",
    status: "inquiry",
    pricePaisa: input.pricePaisa,
    paidPaisa: 0,
    balancePaisa: input.pricePaisa,
    assignedTo,
    jobTypeId: input.jobTypeId,
    schemaVersion: jobType.version,
    customFields: input.customFields,
    dueDate: input.dueDate ?? null,
  });

  await appendAuditEvent({
    businessId: context.businessId,
    actorUid: context.user.uid,
    action: "job.created",
    resourceType: "job",
    resourceId: job.id,
    metadata: { customerId: job.customerId, jobTypeId: job.jobTypeId },
  });

  return job;
}

export async function updateJobForUser(
  user: AuthenticatedUser,
  businessId: string,
  jobId: string,
  input: UpdateJobInput,
): Promise<Job> {
  const context = await requireTenantContext(user, businessId, "jobs.write");
  const job = await getJob(context.businessId, jobId);

  if (!job) {
    throw new AppError("NOT_FOUND", 404, "Job not found.");
  }

  assertJobVisible(context, job);

  if (job.status === "delivered") {
    throw new AppError(
      "INVALID_STATE",
      409,
      "Delivered jobs must be reopened before editing.",
    );
  }

  const changes: UpdateJobData = {};

  if (input.title !== undefined) {
    changes.title = input.title;
  }

  if (input.description !== undefined) {
    changes.description = input.description ?? "";
  }

  if (input.pricePaisa !== undefined) {
    changes.pricePaisa = input.pricePaisa;
    changes.balancePaisa = Math.max(input.pricePaisa - job.paidPaisa, 0);
  }

  if (input.dueDate !== undefined) {
    changes.dueDate = input.dueDate ?? null;
  }

  if (input.assignedTo !== undefined) {
    const target = input.assignedTo ?? null;

    if (context.membership.role === "employee" && target !== context.user.uid) {
      throw new AppError("FORBIDDEN", 403, "Access denied.");
    }

    if (target !== null && target !== job.assignedTo) {
      await requireTenantContext(user, businessId, "jobs.assign");
    }

    changes.assignedTo = target;
  }

  if (input.customFields !== undefined) {
    const jobType = await getJobType(context.businessId, job.jobTypeId);

    if (!jobType) {
      throw new AppError("INVALID_REQUEST", 400, "Unknown job type.");
    }

    validateCustomFields(input.customFields, jobType.fields);
    changes.customFields = input.customFields;
  }

  const updated = await updateJob(context.businessId, jobId, changes);

  if (!updated) {
    throw new AppError("NOT_FOUND", 404, "Job not found.");
  }

  await appendAuditEvent({
    businessId: context.businessId,
    actorUid: context.user.uid,
    action: "job.updated",
    resourceType: "job",
    resourceId: updated.id,
    metadata: { fields: Object.keys(changes) },
  });

  if (updated.assignedTo !== job.assignedTo) {
    await appendAuditEvent({
      businessId: context.businessId,
      actorUid: context.user.uid,
      action: "job.assigned",
      resourceType: "job",
      resourceId: updated.id,
      metadata: {
        from: job.assignedTo,
        to: updated.assignedTo,
      },
    });
  }

  return updated;
}

export async function transitionJobStatusForUser(
  user: AuthenticatedUser,
  businessId: string,
  jobId: string,
  input: JobStatusInput,
): Promise<Job> {
  const context = await requireTenantContext(user, businessId, "jobs.write");
  const job = await getJob(context.businessId, jobId);

  if (!job) {
    throw new AppError("NOT_FOUND", 404, "Job not found.");
  }

  assertJobVisible(context, job);

  if (job.status === "delivered") {
    throw new AppError(
      "INVALID_TRANSITION",
      409,
      "Delivered jobs must be reopened before changing status.",
    );
  }

  const settings = await getWorkflowSettingsForBusiness(context.businessId);

  if (
    !canTransitionJob(job.status, input.status, settings.allowedTransitions)
  ) {
    throw new AppError(
      "INVALID_TRANSITION",
      409,
      `Cannot change status from ${job.status} to ${input.status}.`,
    );
  }

  const updated = await updateJob(context.businessId, jobId, {
    status: input.status,
  });

  if (!updated) {
    throw new AppError("NOT_FOUND", 404, "Job not found.");
  }

  await appendAuditEvent({
    businessId: context.businessId,
    actorUid: context.user.uid,
    action: "job.status_changed",
    resourceType: "job",
    resourceId: updated.id,
    metadata: { from: job.status, to: updated.status },
  });

  return updated;
}

export async function reopenJobForUser(
  user: AuthenticatedUser,
  businessId: string,
  jobId: string,
  input: JobReopenInput,
): Promise<Job> {
  await requireTenantContext(user, businessId, "jobs.write");
  const context = await requireTenantContext(user, businessId, "jobs.reopen");
  const job = await getJob(context.businessId, jobId);

  if (!job) {
    throw new AppError("NOT_FOUND", 404, "Job not found.");
  }

  assertJobVisible(context, job);

  if (job.status !== "delivered") {
    throw new AppError(
      "INVALID_TRANSITION",
      409,
      "Only delivered jobs can be reopened.",
    );
  }

  const updated = await updateJob(context.businessId, jobId, {
    status: "in_progress" satisfies JobStatus,
  });

  if (!updated) {
    throw new AppError("NOT_FOUND", 404, "Job not found.");
  }

  await appendAuditEvent({
    businessId: context.businessId,
    actorUid: context.user.uid,
    action: "job.reopened",
    resourceType: "job",
    resourceId: updated.id,
    metadata: { from: job.status, to: updated.status, reason: input.reason },
  });

  return updated;
}
