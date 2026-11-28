import "server-only";

import { AppError } from "@/lib/errors/app-error";
import {
  JOB_STATUSES,
  parseWorkflowTransitions,
  resolveWorkflowSettings,
  type WorkflowSettings,
  type WorkflowTransitions,
} from "@/modules/authorization/workflow";
import type { AuthenticatedUser } from "@/modules/auth/domain/session";
import { appendAuditEvent } from "@/server/repositories/audit.repository";
import {
  getWorkflowSettingsDocument,
  saveWorkflowSettingsDocument,
} from "@/server/repositories/workflow-settings.repository";
import {
  requireTenantContext,
  type TenantContext,
} from "@/server/services/membership.service";

function requireWorkflowAdmin(context: TenantContext) {
  if (
    context.membership.role !== "owner" &&
    context.membership.role !== "manager"
  ) {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }
}

export function parseWorkflowSettingsInput(body: unknown): WorkflowTransitions {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AppError("INVALID_REQUEST", 400, "Invalid request body.");
  }

  const transitions = parseWorkflowTransitions(
    (body as Record<string, unknown>).allowedTransitions,
  );

  if (!transitions) {
    throw new AppError("INVALID_REQUEST", 400, "Invalid workflow transitions.");
  }

  for (const from of JOB_STATUSES) {
    for (const to of transitions[from]) {
      if (from === to) {
        throw new AppError(
          "INVALID_REQUEST",
          400,
          "A job status cannot transition to itself.",
        );
      }
    }
  }

  return transitions;
}

export async function getWorkflowSettingsForBusiness(
  businessId: string,
): Promise<WorkflowSettings> {
  const stored = await getWorkflowSettingsDocument(businessId);

  return resolveWorkflowSettings(stored);
}

export async function getWorkflowSettingsForUser(
  user: AuthenticatedUser,
  businessId: string,
): Promise<WorkflowSettings> {
  const context = await requireTenantContext(user, businessId, "jobs.read");

  return getWorkflowSettingsForBusiness(context.businessId);
}

export async function updateWorkflowSettingsForUser(
  user: AuthenticatedUser,
  businessId: string,
  body: unknown,
): Promise<WorkflowSettings> {
  const context = await requireTenantContext(
    user,
    businessId,
    "business.write",
  );

  requireWorkflowAdmin(context);

  const transitions = parseWorkflowSettingsInput(body);

  await saveWorkflowSettingsDocument(
    context.businessId,
    transitions,
    context.user.uid,
  );

  await appendAuditEvent({
    businessId: context.businessId,
    actorUid: context.user.uid,
    action: "workflow_settings.updated",
    resourceType: "workflow_settings",
    resourceId: "workflow",
    metadata: { allowedTransitions: transitions },
  });

  return getWorkflowSettingsForBusiness(context.businessId);
}
