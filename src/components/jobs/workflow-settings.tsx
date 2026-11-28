"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { apiFetch } from "@/components/jobs/api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  createAsyncResource,
  useAsyncResource,
} from "@/lib/hooks/use-async-resource";
import {
  copyWorkflowTransitions,
  JOB_STATUSES,
  type JobStatus,
  type WorkflowSettings,
} from "@/modules/authorization/workflow";

type MutableTransitions = Record<JobStatus, JobStatus[]>;

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function WorkflowSettings({ businessId }: { businessId: string }) {
  const [draft, setDraft] = useState<MutableTransitions | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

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
  const {
    data: settings,
    error: loadError,
    loading,
    refresh,
  } = useAsyncResource(settingsResource);
  const transitions =
    draft ?? copyWorkflowTransitions(settings?.allowedTransitions);

  function toggleTransition(from: JobStatus, to: JobStatus) {
    setDraft((current) => {
      const base =
        current ?? copyWorkflowTransitions(settings?.allowedTransitions);
      const targets = base[from];

      return {
        ...base,
        [from]: targets.includes(to)
          ? targets.filter((target) => target !== to)
          : [...targets, to],
      };
    });
  }

  async function save(next: MutableTransitions) {
    setPending(true);
    setError(null);
    setNotice(null);

    try {
      await apiFetch(
        `/api/v1/businesses/${encodeURIComponent(businessId)}/settings/workflow`,
        {
          method: "PUT",
          body: JSON.stringify({ allowedTransitions: next }),
        },
      );
      setNotice("Workflow settings saved.");
      setDraft(null);
      await refresh();
    } catch (error) {
      setError(errorMessage(error, "Could not save workflow settings."));
    } finally {
      setPending(false);
    }
  }

  async function handleReset() {
    const defaults = copyWorkflowTransitions();

    await save(defaults);
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Workflow settings
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Choose which status changes are allowed for this business.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href={`/dashboard/${businessId}`}>Workspace</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href={`/dashboard/${businessId}/jobs`}>Jobs</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href={`/dashboard/${businessId}/job-types`}>Job types</Link>
          </Button>
        </div>
      </header>

      {(error ?? loadError) ? (
        <p role="alert" className="text-destructive mb-4 text-sm">
          {error ?? loadError}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="mb-4 text-sm">
          {notice}
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Allowed transitions</CardTitle>
          <CardDescription>
            Rows are current statuses; columns are possible next statuses.
            Delivered jobs always use the permissioned reopen action.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {loading && !settings ? (
            <p className="text-muted-foreground text-sm">Loading...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="text-muted-foreground text-left font-medium">
                      From
                    </th>
                    {JOB_STATUSES.map((to) => (
                      <th
                        key={to}
                        className="text-muted-foreground px-2 text-center font-medium"
                      >
                        {to.replaceAll("_", " ")}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {JOB_STATUSES.map((from) => (
                    <tr key={from} className="border-t">
                      <td className="py-2 font-medium capitalize">
                        {from.replaceAll("_", " ")}
                      </td>
                      {JOB_STATUSES.map((to) => (
                        <td key={to} className="px-2 py-2 text-center">
                          <Input
                            type="checkbox"
                            className="size-4"
                            aria-label={`${from} to ${to}`}
                            checked={transitions[from].includes(to)}
                            onChange={() => toggleTransition(from, to)}
                            disabled={
                              pending || from === to || from === "delivered"
                            }
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => void save(transitions)}
              disabled={pending || loading}
            >
              {pending ? "Saving..." : "Save settings"}
            </Button>
            <Button
              variant="outline"
              onClick={() => void handleReset()}
              disabled={pending || loading}
            >
              Reset to defaults
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
