"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { apiFetch } from "@/components/jobs/api";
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
import type { Customer } from "@/modules/customers/types";
import type {
  CustomFieldType,
  CustomFieldValue,
  Job,
  JobType,
} from "@/modules/jobs/types";

const selectClassName = cn(
  "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 h-8 w-full min-w-0 rounded-lg border bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:ring-3",
);

type Member = {
  uid: string;
  businessId: string;
  role: string;
  status: string;
};

type JobForm = {
  customerId: string;
  jobTypeId: string;
  title: string;
  description: string;
  priceRupees: string;
  dueDate: string;
  assignedTo: string;
};

const emptyForm: JobForm = {
  customerId: "",
  jobTypeId: "",
  title: "",
  description: "",
  priceRupees: "",
  dueDate: "",
  assignedTo: "",
};

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function formatPaisa(paisa: number) {
  return `PKR ${(paisa / 100).toFixed(2)}`;
}

export function JobsDashboard({ businessId }: { businessId: string }) {
  const { user } = useAuth();
  const [form, setForm] = useState<JobForm>(emptyForm);
  const [customFields, setCustomFields] = useState<
    Record<string, CustomFieldValue>
  >({});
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

  const fetchDashboard = useCallback(async () => {
    const base = `/api/v1/businesses/${encodeURIComponent(businessId)}`;
    const [customersData, jobTypesData, jobsData] = await Promise.all([
      apiFetch<{ customers: Customer[] }>(`${base}/customers?limit=100`),
      apiFetch<{ jobTypes: JobType[] }>(`${base}/job-types?limit=100`),
      apiFetch<{ jobs: Job[] }>(`${base}/jobs?limit=100`),
    ]);

    return {
      customers: customersData.customers,
      jobTypes: jobTypesData.jobTypes,
      jobs: jobsData.jobs,
    };
  }, [businessId]);

  const dashboardResource = useMemo(
    () => createAsyncResource(fetchDashboard),
    [fetchDashboard],
  );
  const {
    data: dashboardData,
    error: loadError,
    loading,
    refresh,
  } = useAsyncResource(dashboardResource);

  const customers = dashboardData?.customers ?? [];
  const jobTypes = (dashboardData?.jobTypes ?? []).filter(
    (jobType) => jobType.active,
  );
  const jobs = dashboardData?.jobs ?? [];
  const visibleError = error ?? loadError;
  const assigneeOptions =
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

  function assigneeLabel(uid: string | null) {
    if (!uid) {
      return null;
    }

    const member = members.find((candidate) => candidate.uid === uid);

    return member ? `${member.uid} (${member.role})` : uid;
  }

  const selectedJobType = jobTypes.find((type) => type.id === form.jobTypeId);

  function handleJobTypeChange(jobTypeId: string) {
    const jobType = jobTypes.find((type) => type.id === jobTypeId);
    const nextFields: Record<string, CustomFieldValue> = {};

    for (const field of jobType?.fields ?? []) {
      nextFields[field.key] =
        field.type === "boolean" ? false : field.type === "number" ? 0 : "";
    }

    setCustomFields(nextFields);
    setForm((current) => ({ ...current, jobTypeId }));
  }

  function handleCustomFieldChange(
    key: string,
    type: CustomFieldType,
    value: string | boolean,
  ) {
    let parsed: CustomFieldValue = value;

    if (type === "number") {
      parsed = value === "" ? 0 : Number(value);
    }

    setCustomFields((current) => ({ ...current, [key]: parsed }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const rupees = Number(form.priceRupees);

      if (!Number.isFinite(rupees) || rupees < 0) {
        throw new Error("Enter a valid price in PKR.");
      }

      const payload: Record<string, unknown> = {
        customerId: form.customerId,
        title: form.title.trim(),
        jobTypeId: form.jobTypeId,
        pricePaisa: Math.round(rupees * 100),
        customFields,
      };

      if (form.description.trim()) {
        payload.description = form.description.trim();
      }

      if (form.dueDate) {
        payload.dueDate = form.dueDate;
      }

      if (form.assignedTo.trim()) {
        payload.assignedTo = form.assignedTo.trim();
      }

      await apiFetch(
        `/api/v1/businesses/${encodeURIComponent(businessId)}/jobs`,
        { method: "POST", body: JSON.stringify(payload) },
      );

      setForm(emptyForm);
      setCustomFields({});
      await refresh();
    } catch (error) {
      setError(errorMessage(error, "Could not create the job."));
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Jobs</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Create work, assign it, and follow each status change.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href={`/dashboard/${businessId}`}>Workspace</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href={`/dashboard/${businessId}/customers`}>Customers</Link>
          </Button>
        </div>
      </header>

      {visibleError ? (
        <p role="alert" className="text-destructive mb-4 text-sm">
          {visibleError}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>New job</CardTitle>
            <CardDescription>
              Prices are entered in rupees and stored in paisa.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="job-customer">Customer</Label>
                <select
                  id="job-customer"
                  className={selectClassName}
                  value={form.customerId}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      customerId: event.target.value,
                    }))
                  }
                  required
                  disabled={pending}
                >
                  <option value="">Select a customer</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="job-type">Job type</Label>
                <select
                  id="job-type"
                  className={selectClassName}
                  value={form.jobTypeId}
                  onChange={(event) => handleJobTypeChange(event.target.value)}
                  required
                  disabled={pending}
                >
                  <option value="">Select a job type</option>
                  {jobTypes.map((jobType) => (
                    <option key={jobType.id} value={jobType.id}>
                      {jobType.name}
                    </option>
                  ))}
                </select>
              </div>

              {selectedJobType?.fields.map((field) => (
                <div key={field.key} className="space-y-2">
                  <Label htmlFor={`custom-${field.key}`}>
                    {field.label}
                    {field.required ? " *" : ""}
                  </Label>

                  {field.type === "boolean" ? (
                    <Input
                      id={`custom-${field.key}`}
                      type="checkbox"
                      className="size-4"
                      checked={Boolean(customFields[field.key])}
                      onChange={(event) =>
                        handleCustomFieldChange(
                          field.key,
                          field.type,
                          event.target.checked,
                        )
                      }
                      disabled={pending}
                    />
                  ) : (
                    <Input
                      id={`custom-${field.key}`}
                      type={
                        field.type === "number"
                          ? "number"
                          : field.type === "date"
                            ? "date"
                            : "text"
                      }
                      value={String(customFields[field.key] ?? "")}
                      onChange={(event) =>
                        handleCustomFieldChange(
                          field.key,
                          field.type,
                          event.target.value,
                        )
                      }
                      required={field.required}
                      disabled={pending}
                    />
                  )}
                </div>
              ))}

              <div className="space-y-2">
                <Label htmlFor="job-title">Title</Label>
                <Input
                  id="job-title"
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  minLength={2}
                  maxLength={160}
                  required
                  disabled={pending}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="job-description">Description</Label>
                <Input
                  id="job-description"
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  maxLength={5000}
                  disabled={pending}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="job-price">Price (PKR)</Label>
                  <Input
                    id="job-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.priceRupees}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        priceRupees: event.target.value,
                      }))
                    }
                    required
                    disabled={pending}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="job-due-date">Due date</Label>
                  <Input
                    id="job-due-date"
                    type="date"
                    value={form.dueDate}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        dueDate: event.target.value,
                      }))
                    }
                    disabled={pending}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="job-assignee">Assigned to (optional)</Label>
                <select
                  id="job-assignee"
                  className={selectClassName}
                  value={form.assignedTo}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      assignedTo: event.target.value,
                    }))
                  }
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

              <Button type="submit" disabled={pending}>
                {pending ? "Creating..." : "Create job"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Job list</CardTitle>
            <CardDescription>Newest jobs appear first.</CardDescription>
          </CardHeader>

          <CardContent>
            {loading && !dashboardData ? (
              <p className="text-muted-foreground text-sm">Loading...</p>
            ) : jobs.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                No jobs yet. Create one to get started.
              </p>
            ) : (
              <ul className="divide-y">
                {jobs.map((job) => (
                  <li key={job.id} className="py-3">
                    <div className="flex items-center justify-between gap-3">
                      <Link
                        href={`/dashboard/${businessId}/jobs/${job.id}`}
                        className="font-medium hover:underline"
                      >
                        {job.title}
                      </Link>
                      <Badge variant="secondary" className="capitalize">
                        {job.status.replaceAll("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground mt-1 text-sm">
                      {formatPaisa(job.pricePaisa)} · {job.jobTypeId}
                      {assigneeLabel(job.assignedTo)
                        ? ` · ${assigneeLabel(job.assignedTo)}`
                        : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
