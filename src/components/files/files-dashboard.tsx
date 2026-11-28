"use client";

import Link from "next/link";
import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";

import {
  ALLOWED_FILE_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
  completeFileUpload,
  getFiles,
  listUploadTargets,
  requestUploadAuthorization,
  uploadToImageKit,
} from "@/components/files/client-api";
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

const resourceTypes = ["job", "customer"] as const;

type ResourceType = (typeof resourceTypes)[number];
type AllowedMimeType = (typeof ALLOWED_FILE_MIME_TYPES)[number];

const selectClassName = cn(
  "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 h-8 w-full min-w-0 rounded-lg border bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:ring-3",
);

const allowedTypeLabels = ALLOWED_FILE_MIME_TYPES.map(
  (type) => type.split("/")[1]?.toUpperCase() ?? type,
).join(", ");

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function formatSize(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isAllowedMimeType(value: string): value is AllowedMimeType {
  return (ALLOWED_FILE_MIME_TYPES as readonly string[]).includes(value);
}

export function FilesDashboard({ businessId }: { businessId: string }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [resourceType, setResourceType] = useState<ResourceType>("job");
  const [resourceId, setResourceId] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const fetchFiles = useCallback(() => getFiles(businessId), [businessId]);
  const fetchTargets = useCallback(
    () => listUploadTargets(businessId),
    [businessId],
  );
  const filesResource = useMemo(
    () => createAsyncResource(fetchFiles),
    [fetchFiles],
  );
  const targetsResource = useMemo(
    () => createAsyncResource(fetchTargets),
    [fetchTargets],
  );
  const {
    data: files,
    error: loadError,
    loading,
    refresh,
  } = useAsyncResource(filesResource);
  const { data: targets, error: targetsError } =
    useAsyncResource(targetsResource);

  const visibleError = error ?? loadError ?? targetsError;
  const options = resourceType === "job" ? targets?.jobs : targets?.customers;

  function handleResourceTypeChange(value: ResourceType) {
    setResourceType(value);
    setResourceId("");
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setSelectedFile(event.target.files?.[0] ?? null);
    setProgress(null);
    setError(null);
    setNotice(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (!selectedFile) {
      setError("Choose a file to upload.");
      return;
    }

    if (!isAllowedMimeType(selectedFile.type)) {
      setError(`Allowed file types: ${allowedTypeLabels}.`);
      return;
    }

    if (selectedFile.size <= 0 || selectedFile.size > MAX_FILE_SIZE_BYTES) {
      setError(`Files must be ${formatSize(MAX_FILE_SIZE_BYTES)} or smaller.`);
      return;
    }

    if (!resourceId) {
      setError("Select a job or customer for this file.");
      return;
    }

    setPending(true);
    setProgress(0);

    try {
      const authorization = await requestUploadAuthorization(businessId, {
        fileName: selectedFile.name,
        mimeType: selectedFile.type,
        size: selectedFile.size,
        resourceType,
        resourceId,
      });
      const uploaded = await uploadToImageKit({
        file: selectedFile,
        authorization,
        businessId,
        resourceType,
        onProgress: setProgress,
      });

      await completeFileUpload(
        businessId,
        authorization.fileId,
        uploaded.fileId,
      );
      setNotice("File uploaded.");
      setSelectedFile(null);
      setProgress(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      await refresh();
    } catch (uploadError) {
      setError(errorMessage(uploadError, "Could not upload the file."));
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Files</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Private documents attached to jobs and customers.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href={`/dashboard/${businessId}`}>Workspace</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href={`/dashboard/${businessId}/jobs`}>Jobs</Link>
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
            <CardTitle>Upload a file</CardTitle>
            <CardDescription>
              Allowed: {allowedTypeLabels}. Maximum size:{" "}
              {formatSize(MAX_FILE_SIZE_BYTES)}.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="file-resource-type">Attach to</Label>
                <select
                  id="file-resource-type"
                  className={selectClassName}
                  value={resourceType}
                  onChange={(event) =>
                    handleResourceTypeChange(event.target.value as ResourceType)
                  }
                  disabled={pending}
                >
                  {resourceTypes.map((value) => (
                    <option key={value} value={value}>
                      {value === "job" ? "Job" : "Customer"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="file-resource">
                  {resourceType === "job" ? "Job" : "Customer"}
                </Label>
                <select
                  id="file-resource"
                  className={selectClassName}
                  value={resourceId}
                  onChange={(event) => setResourceId(event.target.value)}
                  required
                  disabled={pending || !options?.length}
                >
                  <option value="">
                    {options?.length
                      ? `Select a ${resourceType}`
                      : `No ${resourceType}s available`}
                  </option>
                  {resourceType === "job"
                    ? targets?.jobs.map((job) => (
                        <option key={job.id} value={job.id}>
                          {job.title}
                        </option>
                      ))
                    : targets?.customers.map((customer) => (
                        <option key={customer.id} value={customer.id}>
                          {customer.name}
                        </option>
                      ))}
                </select>
                {!options?.length ? (
                  <p className="text-muted-foreground text-xs">
                    Add a {resourceType} before uploading a file.
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="file-input">File</Label>
                <Input
                  ref={fileInputRef}
                  id="file-input"
                  type="file"
                  accept={ALLOWED_FILE_MIME_TYPES.join(",")}
                  onChange={handleFileChange}
                  disabled={pending}
                />
              </div>

              {pending && progress !== null ? (
                <div className="space-y-1" role="status">
                  <div className="flex justify-between text-xs">
                    <span>
                      {progress === 0 ? "Preparing..." : "Uploading..."}
                    </span>
                    <span>{progress}%</span>
                  </div>
                  <progress
                    aria-label="Upload progress"
                    className="h-2 w-full"
                    max={100}
                    value={progress}
                  />
                </div>
              ) : null}

              {notice ? (
                <p className="text-sm" role="status">
                  {notice}
                </p>
              ) : null}

              <Button
                type="submit"
                className="w-full"
                disabled={pending || !options?.length}
              >
                {pending ? "Uploading..." : "Upload file"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Private files</CardTitle>
            <CardDescription>Newest records appear first.</CardDescription>
          </CardHeader>

          <CardContent>
            {loading && !files ? (
              <p className="text-muted-foreground text-sm">Loading...</p>
            ) : files?.length ? (
              <ul className="divide-y">
                {files.map((file) => (
                  <li key={file.id} className="py-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate font-medium">{file.fileName}</p>
                      <Badge
                        variant={
                          file.status === "uploaded" ? "secondary" : "outline"
                        }
                        className="capitalize"
                      >
                        {file.status}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground mt-1 truncate text-sm">
                      {formatSize(file.size)} · {file.resourceType}{" "}
                      {file.resourceId} ·{" "}
                      {file.createdAt
                        ? new Date(file.createdAt).toLocaleString()
                        : "Just now"}
                    </p>
                    {file.remoteFileId ? (
                      <p className="text-muted-foreground mt-1 truncate text-xs">
                        Storage ID {file.remoteFileId}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-sm">
                No files yet. Upload one to get started.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
