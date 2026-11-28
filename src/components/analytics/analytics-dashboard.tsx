"use client";

import { useEffect, useState } from "react";

import { apiFetch, formatPaisa } from "@/components/payments/client-api";
import { useLanguage } from "@/components/shared/language-provider";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { JOB_STATUSES } from "@/modules/authorization/workflow";
import { hasTranslationKey } from "@/lib/i18n";

type TimelineEntry = {
  date: string;
  jobsCreated: number;
  paymentsRecorded: number;
  activity: number;
};

type BusinessReport = {
  customers: number;
  jobs: number;
  revenuePaisa: number;
  refundsPaisa: number;
  outstandingPaisa: number;
  jobsByStatus: Record<string, number>;
  timeline: TimelineEntry[];
};

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <Card size="sm">
      <CardContent>
        <p className="text-muted-foreground text-xs uppercase">{label}</p>
        <p className="mt-1 text-xl font-semibold tracking-tight">{value}</p>
      </CardContent>
    </Card>
  );
}

function ProgressBar({ percent }: { percent: number }) {
  const width = Math.min(100, Math.max(0, percent));

  return (
    <div className="bg-muted h-2 w-full overflow-hidden rounded-full">
      <div
        className="bg-primary h-2 rounded-full"
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

function TimelineMetric({
  label,
  value,
  max,
}: {
  label: string;
  value: number;
  max: number;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{value}</span>
      </div>
      <ProgressBar percent={(value / max) * 100} />
    </div>
  );
}

export function AnalyticsDashboard({ businessId }: { businessId: string }) {
  const { t } = useLanguage();
  const [report, setReport] = useState<BusinessReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const path = `/api/v1/businesses/${encodeURIComponent(businessId)}/reports`;

    async function load() {
      try {
        const data = await apiFetch<BusinessReport>(path);

        if (active) {
          setReport(data);
          setError(null);
        }
      } catch (error) {
        if (active) {
          setError(
            error instanceof Error ? error.message : t("analytics.error"),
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
  }, [businessId, t]);

  function statusLabel(status: string) {
    const key = `status.${status}`;

    return hasTranslationKey(key) ? t(key) : status;
  }

  const timeline = report?.timeline ?? [];
  const hasTimelineData = timeline.some(
    (entry) =>
      entry.jobsCreated > 0 || entry.paymentsRecorded > 0 || entry.activity > 0,
  );

  if (loading) {
    return (
      <Card>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            {t("analytics.loading")}
          </p>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent>
          <p className="text-destructive text-sm" role="alert">
            {error}
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!report || (report.jobs === 0 && !hasTimelineData)) {
    return (
      <Card>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            {t("analytics.noData")}
          </p>
        </CardContent>
      </Card>
    );
  }

  const byStatus = report.jobsByStatus ?? {};
  const extraStatuses = Object.keys(byStatus)
    .filter(
      (status) =>
        !JOB_STATUSES.includes(status as (typeof JOB_STATUSES)[number]),
    )
    .sort((left, right) => left.localeCompare(right));
  const statuses = [...JOB_STATUSES, ...extraStatuses];
  const maxStatusCount = Math.max(
    1,
    ...statuses.map((status) => byStatus[status] ?? 0),
  );
  const delivered = byStatus.delivered ?? 0;
  const deliveryRate =
    report.jobs > 0 ? Math.round((delivered / report.jobs) * 100) : 0;
  const maxTimelineValue = Math.max(
    1,
    ...timeline.flatMap((entry) => [
      entry.jobsCreated,
      entry.paymentsRecorded,
      entry.activity,
    ]),
  );
  const grossPaisa =
    report.revenuePaisa + report.refundsPaisa + report.outstandingPaisa;
  const paymentMix = [
    { label: t("analytics.revenue"), value: report.revenuePaisa },
    { label: t("analytics.refunds"), value: report.refundsPaisa },
    { label: t("analytics.outstanding"), value: report.outstandingPaisa },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label={t("analytics.totalJobs")}
          value={String(report.jobs)}
        />
        <StatCard
          label={t("analytics.customers")}
          value={String(report.customers)}
        />
        <StatCard
          label={t("analytics.revenue")}
          value={formatPaisa(report.revenuePaisa)}
        />
        <StatCard
          label={t("analytics.refunds")}
          value={formatPaisa(report.refundsPaisa)}
        />
        <StatCard
          label={t("analytics.outstanding")}
          value={formatPaisa(report.outstandingPaisa)}
        />
        <StatCard
          label={t("analytics.deliveryRate")}
          value={`${deliveryRate}%`}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("analytics.timeline")}</CardTitle>
          <CardDescription>
            {t("analytics.timelineDescription")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {timeline.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {t("analytics.noData")}
            </p>
          ) : (
            <div className="space-y-4">
              {timeline.map((entry) => (
                <div key={entry.date} className="space-y-2">
                  <p className="font-mono text-xs">{entry.date}</p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <TimelineMetric
                      label={t("analytics.jobsCreated")}
                      value={entry.jobsCreated}
                      max={maxTimelineValue}
                    />
                    <TimelineMetric
                      label={t("analytics.paymentsRecorded")}
                      value={entry.paymentsRecorded}
                      max={maxTimelineValue}
                    />
                    <TimelineMetric
                      label={t("analytics.activity")}
                      value={entry.activity}
                      max={maxTimelineValue}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("analytics.statusBreakdown")}</CardTitle>
          <CardDescription>
            {t("analytics.ofTotal", {
              count: delivered,
              total: report.jobs,
            })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {statuses.map((status) => {
              const count = byStatus[status] ?? 0;
              const percent =
                report.jobs > 0 ? Math.round((count / report.jobs) * 100) : 0;

              return (
                <div key={status} className="space-y-1">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium">{statusLabel(status)}</span>
                    <span className="text-muted-foreground">
                      {count} ({percent}%)
                    </span>
                  </div>
                  <ProgressBar percent={(count / maxStatusCount) * 100} />
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("analytics.trends")}</CardTitle>
            <CardDescription>
              {t("analytics.deliveryRate")}: {deliveryRate}%
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {JOB_STATUSES.map((status) => {
                const count = byStatus[status] ?? 0;
                const percent =
                  report.jobs > 0 ? Math.round((count / report.jobs) * 100) : 0;

                return (
                  <div key={status} className="space-y-1">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span>{statusLabel(status)}</span>
                      <span className="text-muted-foreground">{percent}%</span>
                    </div>
                    <ProgressBar percent={percent} />
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("analytics.paymentMix")}</CardTitle>
            <CardDescription>
              {formatPaisa(grossPaisa)} {t("common.total").toLowerCase()}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {paymentMix.map((item) => {
                const percent =
                  grossPaisa > 0
                    ? Math.round((item.value / grossPaisa) * 100)
                    : 0;

                return (
                  <div key={item.label} className="space-y-1">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span>{item.label}</span>
                      <span className="text-muted-foreground">
                        {formatPaisa(item.value)} ({percent}%)
                      </span>
                    </div>
                    <ProgressBar percent={percent} />
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
