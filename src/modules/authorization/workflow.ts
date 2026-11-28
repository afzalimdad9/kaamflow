export const JOB_STATUSES = [
  "inquiry",
  "confirmed",
  "in_progress",
  "ready",
  "delivered",
] as const;

export type JobStatus = (typeof JOB_STATUSES)[number];

export type WorkflowTransitions = Record<JobStatus, readonly JobStatus[]>;

export type WorkflowSettings = {
  allowedTransitions: WorkflowTransitions;
  updatedAt: string | null;
};

export const DEFAULT_ALLOWED_TRANSITIONS: WorkflowTransitions = {
  inquiry: ["confirmed"],
  confirmed: ["in_progress"],
  in_progress: ["ready"],
  ready: ["delivered"],
  delivered: [],
};

export function isJobStatus(value: unknown): value is JobStatus {
  return JOB_STATUSES.some((status) => status === value);
}

export function copyWorkflowTransitions(
  transitions: WorkflowTransitions = DEFAULT_ALLOWED_TRANSITIONS,
): Record<JobStatus, JobStatus[]> {
  return {
    inquiry: [...transitions.inquiry],
    confirmed: [...transitions.confirmed],
    in_progress: [...transitions.in_progress],
    ready: [...transitions.ready],
    delivered: [...transitions.delivered],
  };
}

export function defaultWorkflowSettings(): WorkflowSettings {
  return {
    allowedTransitions: copyWorkflowTransitions(),
    updatedAt: null,
  };
}

export function parseWorkflowTransitions(
  value: unknown,
): WorkflowTransitions | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const source = value as Record<string, unknown>;
  const result = {} as Record<JobStatus, JobStatus[]>;

  for (const from of JOB_STATUSES) {
    const targets = source[from];

    if (!Array.isArray(targets)) {
      return null;
    }

    const parsed: JobStatus[] = [];

    for (const target of targets) {
      if (!isJobStatus(target) || parsed.includes(target)) {
        return null;
      }

      parsed.push(target);
    }

    result[from] = parsed;
  }

  return result;
}

export function resolveWorkflowSettings(value: unknown): WorkflowSettings {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return defaultWorkflowSettings();
  }

  const source = value as Record<string, unknown>;
  const transitions = parseWorkflowTransitions(source.allowedTransitions);

  return {
    allowedTransitions: transitions ?? copyWorkflowTransitions(),
    updatedAt: typeof source.updatedAt === "string" ? source.updatedAt : null,
  };
}

export function canTransitionJob(
  from: JobStatus,
  to: JobStatus,
  allowedTransitions: WorkflowTransitions = DEFAULT_ALLOWED_TRANSITIONS,
) {
  return allowedTransitions[from]?.includes(to) ?? false;
}
