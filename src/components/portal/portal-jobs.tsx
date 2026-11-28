"use client";

import { useEffect, useState, type FormEvent } from "react";

import { apiFetch, formatPaisa } from "@/components/payments/client-api";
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

type PortalJob = {
  id: string;
  title: string;
  status: string;
  dueDate: string | null;
  pricePaisa: number;
  paidPaisa: number;
  balancePaisa: number;
};

export function PortalJobs({ enabled }: { enabled: boolean }) {
  const [jobs, setJobs] = useState<PortalJob[]>([]);
  const [businessId, setBusinessId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let active = true;

    async function load() {
      try {
        const data = await apiFetch<{ jobs: PortalJob[] }>(
          "/api/v1/portal/jobs",
        );

        if (active) {
          setJobs(data.jobs);
          setError(null);
        }
      } catch (error) {
        if (active) {
          setError(
            error instanceof Error
              ? error.message
              : "Could not load your jobs.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [enabled, refreshKey]);

  async function handleLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setPending(true);

    try {
      await apiFetch("/api/v1/portal/link", {
        method: "POST",
        body: { businessId, customerId },
      });
      setNotice("Your customer profile is linked.");
      setRefreshKey((value) => value + 1);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not link your profile.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <Card>
        <CardHeader>
          <CardTitle>Link your profile</CardTitle>
          <CardDescription>
            Use the business and customer identifiers shared with you. The
            customer email must match your account email.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleLink} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="businessId">Business ID</Label>
              <Input
                id="businessId"
                required
                maxLength={200}
                value={businessId}
                onChange={(event) => setBusinessId(event.target.value)}
                disabled={pending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="customerId">Customer ID</Label>
              <Input
                id="customerId"
                required
                maxLength={200}
                value={customerId}
                onChange={(event) => setCustomerId(event.target.value)}
                disabled={pending}
              />
            </div>

            {error ? (
              <p className="text-destructive text-sm" role="alert">
                {error}
              </p>
            ) : null}
            {notice ? (
              <p className="text-sm" role="status">
                {notice}
              </p>
            ) : null}

            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? "Linking..." : "Link profile"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your jobs</CardTitle>
          <CardDescription>
            Read-only progress for jobs linked to your customer profile.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-2">
          {loading ? (
            <p className="text-muted-foreground text-sm">Loading...</p>
          ) : jobs.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No jobs are available yet.
            </p>
          ) : (
            jobs.map((job) => (
              <div
                key={job.id}
                className="space-y-2 rounded-lg border p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-4">
                  <p className="font-medium">{job.title}</p>
                  <Badge variant="secondary" className="capitalize">
                    {job.status.replaceAll("_", " ")}
                  </Badge>
                </div>
                <p className="text-muted-foreground text-xs">
                  {job.dueDate
                    ? `Due ${new Date(job.dueDate).toLocaleDateString()}`
                    : "No due date"}
                </p>
                <div className="text-muted-foreground flex flex-wrap gap-4 text-xs">
                  <span>Total {formatPaisa(job.pricePaisa)}</span>
                  <span>Paid {formatPaisa(job.paidPaisa)}</span>
                  <span>Balance {formatPaisa(job.balancePaisa)}</span>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
