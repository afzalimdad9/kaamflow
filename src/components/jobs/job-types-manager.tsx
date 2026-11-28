"use client";

import Link from "next/link";
import { useCallback, useMemo, useState, type FormEvent } from "react";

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
import { INDUSTRIES } from "@/modules/businesses/types";
import type { CustomFieldType, JobType } from "@/modules/jobs/types";

const selectClassName = cn(
  "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 h-8 w-full min-w-0 rounded-lg border bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:ring-3",
);

type FieldDraft = {
  key: string;
  label: string;
  type: CustomFieldType;
  required: boolean;
};

type JobTypeForm = {
  name: string;
  industry: string;
  description: string;
  active: boolean;
  fields: FieldDraft[];
};

const emptyForm: JobTypeForm = {
  name: "",
  industry: "",
  description: "",
  active: true,
  fields: [],
};

const fieldTypes: readonly CustomFieldType[] = [
  "text",
  "number",
  "boolean",
  "date",
];

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function JobTypesManager({ businessId }: { businessId: string }) {
  const [form, setForm] = useState<JobTypeForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const fetchJobTypes = useCallback(async () => {
    const data = await apiFetch<{ jobTypes: JobType[] }>(
      `/api/v1/businesses/${encodeURIComponent(businessId)}/job-types?limit=100`,
    );

    return data.jobTypes;
  }, [businessId]);

  const jobTypesResource = useMemo(
    () => createAsyncResource(fetchJobTypes),
    [fetchJobTypes],
  );
  const {
    data: jobTypes,
    error: loadError,
    loading,
    refresh,
  } = useAsyncResource(jobTypesResource);

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function handleEdit(jobType: JobType) {
    setForm({
      name: jobType.name,
      industry: jobType.industry ?? "",
      description: jobType.description ?? "",
      active: jobType.active,
      fields: jobType.fields.map((field) => ({ ...field })),
    });
    setEditingId(jobType.id);
    setError(null);
    setNotice(null);
  }

  function updateField(index: number, changes: Partial<FieldDraft>) {
    setForm((current) => ({
      ...current,
      fields: current.fields.map((field, position) =>
        position === index ? { ...field, ...changes } : field,
      ),
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setNotice(null);

    try {
      const payload = {
        name: form.name.trim(),
        industry: form.industry || null,
        description: form.description.trim() || null,
        active: form.active,
        fields: form.fields
          .map((field) => ({
            ...field,
            key: field.key.trim(),
            label: field.label.trim(),
          }))
          .filter((field) => field.key || field.label),
      };
      const base = `/api/v1/businesses/${encodeURIComponent(businessId)}/job-types`;
      await apiFetch(
        editingId ? `${base}/${encodeURIComponent(editingId)}` : base,
        {
          method: editingId ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        },
      );
      resetForm();
      setNotice(editingId ? "Job type updated." : "Job type created.");
      await refresh();
    } catch (error) {
      setError(errorMessage(error, "Could not save the job type."));
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Job types</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Manage templates, custom fields, and workflow availability.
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
            <Link href={`/dashboard/${businessId}/settings/workflow`}>
              Workflow settings
            </Link>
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

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              {editingId ? "Edit job type" : "New job type"}
            </CardTitle>
            <CardDescription>
              Each save creates a new version. Jobs keep their original schema
              version.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="job-type-name">Name</Label>
                <Input
                  id="job-type-name"
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  minLength={2}
                  maxLength={120}
                  required
                  disabled={pending}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="job-type-industry">Industry</Label>
                  <select
                    id="job-type-industry"
                    className={selectClassName}
                    value={form.industry}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        industry: event.target.value,
                      }))
                    }
                    disabled={pending}
                  >
                    <option value="">All industries</option>
                    {INDUSTRIES.map((industry) => (
                      <option key={industry} value={industry}>
                        {industry.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2 pt-6">
                  <Input
                    id="job-type-active"
                    type="checkbox"
                    className="size-4"
                    checked={form.active}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        active: event.target.checked,
                      }))
                    }
                    disabled={pending}
                  />
                  <Label htmlFor="job-type-active">Active</Label>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="job-type-description">Description</Label>
                <Input
                  id="job-type-description"
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  maxLength={2000}
                  disabled={pending}
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <Label>Custom fields</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        fields: [
                          ...current.fields,
                          {
                            key: "",
                            label: "",
                            type: "text",
                            required: false,
                          },
                        ],
                      }))
                    }
                    disabled={pending}
                  >
                    Add field
                  </Button>
                </div>

                {form.fields.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    No custom fields defined.
                  </p>
                ) : (
                  form.fields.map((field, index) => (
                    <div
                      key={index}
                      className="space-y-2 rounded-lg border p-3"
                    >
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div className="space-y-1">
                          <Label htmlFor={`field-key-${index}`}>Key</Label>
                          <Input
                            id={`field-key-${index}`}
                            value={field.key}
                            onChange={(event) =>
                              updateField(index, { key: event.target.value })
                            }
                            maxLength={64}
                            required
                            disabled={pending}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor={`field-label-${index}`}>Label</Label>
                          <Input
                            id={`field-label-${index}`}
                            value={field.label}
                            onChange={(event) =>
                              updateField(index, { label: event.target.value })
                            }
                            maxLength={120}
                            required
                            disabled={pending}
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-4">
                        <div className="space-y-1">
                          <Label htmlFor={`field-type-${index}`}>Type</Label>
                          <select
                            id={`field-type-${index}`}
                            className={selectClassName}
                            value={field.type}
                            onChange={(event) =>
                              updateField(index, {
                                type: event.target.value as CustomFieldType,
                              })
                            }
                            disabled={pending}
                          >
                            {fieldTypes.map((type) => (
                              <option key={type} value={type}>
                                {type}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="flex items-center gap-2">
                          <Input
                            id={`field-required-${index}`}
                            type="checkbox"
                            className="size-4"
                            checked={field.required}
                            onChange={(event) =>
                              updateField(index, {
                                required: event.target.checked,
                              })
                            }
                            disabled={pending}
                          />
                          <Label htmlFor={`field-required-${index}`}>
                            Required
                          </Label>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setForm((current) => ({
                              ...current,
                              fields: current.fields.filter(
                                (_, position) => position !== index,
                              ),
                            }))
                          }
                          disabled={pending}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={pending}>
                  {pending
                    ? "Saving..."
                    : editingId
                      ? "Save changes"
                      : "Create job type"}
                </Button>
                {editingId ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetForm}
                    disabled={pending}
                  >
                    Cancel
                  </Button>
                ) : null}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Templates</CardTitle>
            <CardDescription>
              Newest versions appear in this list.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {loading && !jobTypes ? (
              <p className="text-muted-foreground text-sm">Loading...</p>
            ) : !jobTypes || jobTypes.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                No job types found.
              </p>
            ) : (
              <ul className="divide-y">
                {jobTypes.map((jobType) => (
                  <li key={jobType.id} className="space-y-2 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium">{jobType.name}</p>
                      <div className="flex gap-2">
                        <Badge variant="secondary">v{jobType.version}</Badge>
                        <Badge variant={jobType.active ? "default" : "outline"}>
                          {jobType.active ? "active" : "inactive"}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-muted-foreground text-xs">
                      {jobType.industry?.replaceAll("_", " ") ??
                        "all industries"}{" "}
                      · {jobType.fields.length} fields
                    </p>
                    {jobType.description ? (
                      <p className="text-muted-foreground text-sm">
                        {jobType.description}
                      </p>
                    ) : null}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(jobType)}
                      disabled={pending}
                    >
                      Edit
                    </Button>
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
