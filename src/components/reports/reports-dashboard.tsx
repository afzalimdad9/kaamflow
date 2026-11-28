"use client";

import Link from "next/link";
import { useCallback, useMemo } from "react";

import {
  fetchBusinessReport,
  formatPaisa,
} from "@/components/reports/client-api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  createAsyncResource,
  useAsyncResource,
} from "@/lib/hooks/use-async-resource";

export function ReportsDashboard({ businessId }: { businessId: string }) {
  const fetchReport = useCallback(
    () => fetchBusinessReport(businessId),
    [businessId],
  );
  const reportResource = useMemo(
    () => createAsyncResource(fetchReport),
    [fetchReport],
  );
  const { data: report, error, loading } = useAsyncResource(reportResource);

  const statusRows = useMemo(
    () =>
      Object.entries(report?.jobsByStatus ?? {}).sort(
        (left, right) => right[1] - left[1] || left[0].localeCompare(right[0]),
      ),
    [report],
  );

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Current all-time snapshot of this workspace.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href={`/dashboard/${businessId}`}>Workspace</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href={`/dashboard/${businessId}/payments`}>Payments</Link>
          </Button>
        </div>
      </header>

      {error ? (
        <p role="alert" className="text-destructive mb-4 text-sm">
          {error}
        </p>
      ) : null}

      {loading && !report ? (
        <p className="text-muted-foreground text-sm">Loading...</p>
      ) : report ? (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card size="sm">
              <CardHeader>
                <CardDescription>Customers</CardDescription>
                <CardTitle>{report.customers}</CardTitle>
              </CardHeader>
            </Card>
            <Card size="sm">
              <CardHeader>
                <CardDescription>Jobs</CardDescription>
                <CardTitle>{report.jobs}</CardTitle>
              </CardHeader>
            </Card>
            <Card size="sm">
              <CardHeader>
                <CardDescription>Revenue</CardDescription>
                <CardTitle>{formatPaisa(report.revenuePaisa)}</CardTitle>
              </CardHeader>
            </Card>
            <Card size="sm">
              <CardHeader>
                <CardDescription>Refunds</CardDescription>
                <CardTitle>{formatPaisa(report.refundsPaisa)}</CardTitle>
              </CardHeader>
            </Card>
            <Card size="sm">
              <CardHeader>
                <CardDescription>Outstanding</CardDescription>
                <CardTitle>{formatPaisa(report.outstandingPaisa)}</CardTitle>
              </CardHeader>
            </Card>
          </section>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Jobs by status</CardTitle>
              <CardDescription>
                Counts across current job records.
              </CardDescription>
            </CardHeader>

            <CardContent>
              {statusRows.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  No jobs recorded yet.
                </p>
              ) : (
                <ul className="divide-y">
                  {statusRows.map(([status, count]) => (
                    <li
                      key={status}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <Badge variant="secondary" className="capitalize">
                        {status.replaceAll("_", " ")}
                      </Badge>
                      <span className="font-medium">{count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <p className="text-muted-foreground mt-4 text-xs">
            Scope: up to 500 recent jobs and 500 recent payment events. Date
            filtering is not available for this report.
          </p>
        </>
      ) : null}
    </main>
  );
}
