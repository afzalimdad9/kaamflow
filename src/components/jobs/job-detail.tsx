"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { apiFetch } from "@/components/jobs/api";
import { WhatsAppShareButton } from "@/components/jobs/whatsapp-share-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createAsyncResource,
  useAsyncResource,
} from "@/lib/hooks/use-async-resource";
import { cn } from "@/lib/utils";
import type {
  JobStatus,
  WorkflowSettings,
} from "@/modules/authorization/workflow";
import type { Job } from "@/modules/jobs/types";

type Member = {
  uid: string;
  businessId: string;
  role: string;
  status: string;
};

const selectClassName = cn(
  "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 h-8 w-full min-w-0 rounded-lg border bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:ring-3",
);

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function formatPaisa(paisa: number) {
  return `PKR ${(paisa / 100).toFixed(2)}`;
}

export function JobDetail({
  businessId,
  jobId,
}: {
  businessId: string;
  jobId: string;
}) {
  const { user } = useAuth();
  const [assignmentDraft, setAssignmentDraft] = useState<string | null>(null);
  const [reopenReason, setReopenReason] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [memberError, setMemberError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadMembers() {
      try {
        const data = await apiFetch<{ members: Member[] }>(
          `/api/v1/businesses/${encodeURIComponent(businessId)}/members?limit=100`,
        );

        if (active) {
          setMembers(
            data.members.filter((member) => member.status === "active"),
          );
          setMemberError(null);
        }
      } catch (error) {
        if (active) {
          setMembers([]);
          setMemberError(
            errorMessage(error, "Could not load business members."),
          );
        }
      }
    }

    void loadMembers();

    return () => {
      active = false;
    };
  }, [businessId]);

  const fetchJob = useCallback(async () => {
    const data = await apiFetch<{ job: Job }>(
      `/api/v1/businesses/${encodeURIComponent(businessId)}/jobs/${encodeURIComponent(jobId)}`,
    );

    return data.job;
  }, [businessId, jobId]);

  const jobResource = useMemo(() => createAsyncResource(fetchJob), [fetchJob]);
  const {
    data: job,
    error: loadError,
    refresh,
  } = useAsyncResource(jobResource);

  const fetchSettings = useCallback(async () => {
    const data = await apiFetch<{ settings: WorkflowSettings }>(
      `/api/v1/businesses/${encodeURIComponent(businessId)}/settings/workflow`,
    );

    return data.settings;
  }, [businessId]);

  const settingsResource = useMemo(
    () => createAsyncResource(fetchSettings),
    [fetchSettings],
  );
  const { data: settings, error: settingsError } =
    useAsyncResource(settingsResource);
  const visibleError = error ?? loadError ?? settingsError;

  const availableTransitions =
    job && settings && job.status !== "delivered"
      ? settings.allowedTransitions[job.status]
      : [];
  const assignmentValue = assignmentDraft ?? job?.assignedTo ?? "";
  const baseAssigneeOptions =
    members.length > 0
      ? members
      : user
        ? [
            {
              uid: user.uid,
              businessId,
              role: "employee",
              status: "active",
            },
          ]
        : [];
  const assigneeOptions =
    job?.assignedTo &&
    !baseAssigneeOptions.some((member) => member.uid === job.assignedTo)
      ? [
          ...baseAssigneeOptions,
          {
            uid: job.assignedTo,
            businessId,
            role: "assigned",
            status: "active",
          },
        ]
      : baseAssigneeOptions;

  async function handleStatusChange(status: JobStatus) {
    setPending(true);
    setError(null);

    try {
      await apiFetch(
        `/api/v1/businesses/${encodeURIComponent(businessId)}/jobs/${encodeURIComponent(jobId)}/status`,
        { method: "POST", body: JSON.stringify({ status }) },
      );
      await refresh();
    } catch (error) {
      setError(errorMessage(error, "Could not change the job status."));
    } finally {
      setPending(false);
    }
  }

  async function handleAssignmentSave() {
    setPending(true);
    setError(null);

    try {
      const assignedTo = assignmentValue.trim() || null;

      await apiFetch(
        `/api/v1/businesses/${encodeURIComponent(businessId)}/jobs/${encodeURIComponent(jobId)}`,
        { method: "PATCH", body: JSON.stringify({ assignedTo }) },
      );
      setAssignmentDraft(null);
      await refresh();
    } catch (error) {
      setError(errorMessage(error, "Could not update the assignment."));
    } finally {
      setPending(false);
    }
  }

  async function handleReopen() {
    setPending(true);
    setError(null);

    try {
      await apiFetch(
        `/api/v1/businesses/${encodeURIComponent(businessId)}/jobs/${encodeURIComponent(jobId)}/reopen`,
        { method: "POST", body: JSON.stringify({ reason: reopenReason }) },
      );
      setReopenReason("");
      await refresh();
    } catch (error) {
      setError(errorMessage(error, "Could not reopen the job."));
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10">
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {job ? job.title : "Job detail"}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Customer {job?.customerId ?? "..."} · Job type{" "}
            {job?.jobTypeId ?? "..."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {job ? (
            <WhatsAppShareButton
              text={`${job.title} is ${job.status.replaceAll("_", " ")}. Balance: ${formatPaisa(job.balancePaisa)}.`}
            />
          ) : null}
          <Button variant="outline" asChild>
            <Link href={`/dashboard/${businessId}/jobs`}>Back to jobs</Link>
          </Button>
        </div>
      </header>

      {visibleError ? (
        <p role="alert" className="text-destructive mb-4 text-sm">
          {visibleError}
        </p>
      ) : null}

      {job === null ? (
        <p className="text-muted-foreground text-sm">Loading...</p>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-4">
                <CardTitle>Overview</CardTitle>
                <Badge variant="secondary" className="capitalize">
                  {job.status.replaceAll("_", " ")}
                </Badge>
              </div>
              <CardDescription>
                Schema version {job.schemaVersion}
                {job.dueDate ? ` · Due ${job.dueDate}` : ""}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <p className="text-sm">{job.description || "No description."}</p>

              {Object.keys(job.customFields).length > 0 ? (
                <dl className="grid gap-2 text-sm sm:grid-cols-2">
                  {Object.entries(job.customFields).map(([key, value]) => (
                    <div key={key}>
                      <dt className="text-muted-foreground text-xs">{key}</dt>
                      <dd>{String(value)}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}

              <div className="flex flex-wrap gap-2">
                {availableTransitions.length > 0 ? (
                  availableTransitions.map((status) => (
                    <Button
                      key={status}
                      onClick={() => void handleStatusChange(status)}
                      disabled={pending}
                    >
                      Move to {status.replaceAll("_", " ")}
                    </Button>
                  ))
                ) : (
                  <p className="text-muted-foreground text-sm">
                    {job.status === "delivered"
                      ? "This job is delivered. Reopen it to make changes."
                      : "No status changes are configured from this stage."}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Assignment</CardTitle>
              <CardDescription>
                Assignment changes require the jobs.assign permission.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1 space-y-2">
                  <Label htmlFor="job-assignee">Assigned member</Label>
                  <select
                    id="job-assignee"
                    className={selectClassName}
                    value={assignmentValue}
                    onChange={(event) => setAssignmentDraft(event.target.value)}
                    disabled={pending}
                  >
                    <option value="">Unassigned</option>
                    {assigneeOptions.map((member) => (
                      <option key={member.uid} value={member.uid}>
                        {member.uid} ({member.role})
                      </option>
                    ))}
                  </select>
                  {memberError ? (
                    <p className="text-muted-foreground text-xs">
                      {memberError} Only self-assignment is available.
                    </p>
                  ) : null}
                </div>
                <Button
                  onClick={() => void handleAssignmentSave()}
                  disabled={pending}
                >
                  Save assignment
                </Button>
              </div>
            </CardContent>
          </Card>

          {job.status === "delivered" ? (
            <Card>
              <CardHeader>
                <CardTitle>Reopen job</CardTitle>
                <CardDescription>
                  Reopening returns a delivered job to in progress.
                </CardDescription>
              </CardHeader>

              <CardContent>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <div className="flex-1 space-y-2">
                    <Label htmlFor="reopen-reason">Reason</Label>
                    <Input
                      id="reopen-reason"
                      value={reopenReason}
                      onChange={(event) => setReopenReason(event.target.value)}
                      minLength={5}
                      placeholder="Why is this job reopening?"
                      disabled={pending}
                    />
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => void handleReopen()}
                    disabled={pending || reopenReason.trim().length < 5}
                  >
                    Reopen
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Payment summary</CardTitle>
              <CardDescription>
                Read-only record of amounts in paisa.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <dl className="grid gap-3 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-muted-foreground text-xs">Price</dt>
                  <dd className="font-medium">{formatPaisa(job.pricePaisa)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-xs">Paid</dt>
                  <dd className="font-medium">{formatPaisa(job.paidPaisa)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-xs">Balance</dt>
                  <dd className="font-medium">
                    {formatPaisa(job.balancePaisa)}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>
      )}
    </main>
  );
}
