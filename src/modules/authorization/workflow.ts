export const JOB_STATUSES = [
  "inquiry",
  "confirmed",
  "in_progress",
  "ready",
  "delivered",
] as const;

export type JobStatus = (typeof JOB_STATUSES)[number];

const allowedTransitions: Record<JobStatus, readonly JobStatus[]> = {
  inquiry: ["confirmed"],
  confirmed: ["in_progress"],
  in_progress: ["ready"],
  ready: ["delivered"],
  delivered: [],
};

export function canTransitionJob(from: JobStatus, to: JobStatus) {
  return allowedTransitions[from].includes(to);
}
