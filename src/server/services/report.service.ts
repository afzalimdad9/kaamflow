import "server-only";

import { AppError } from "@/lib/errors/app-error";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { hasPermission } from "@/modules/authorization/permissions";
import type { TenantContext } from "@/server/services/membership.service";

const REPORT_QUERY_LIMIT = 500;
const TIMELINE_DAYS = 14;
const DAY_IN_MS = 86_400_000;
const MAX_DATE_MILLIS = 8_640_000_000_000_000;

export type ReportTimelineEntry = {
  date: string;
  jobsCreated: number;
  paymentsRecorded: number;
  activity: number;
};

export type BusinessReport = {
  customers: number;
  jobs: number;
  revenuePaisa: number;
  refundsPaisa: number;
  outstandingPaisa: number;
  jobsByStatus: Record<string, number>;
  timeline: ReportTimelineEntry[];
};

type TimelineDocument = {
  get: (field: string) => unknown;
};

type TimelineSource = {
  documents: readonly TimelineDocument[];
  field: keyof Omit<ReportTimelineEntry, "date">;
};

function isUsableMillis(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    Math.abs(value) <= MAX_DATE_MILLIS
  );
}

function createdAtMillis(document: TimelineDocument): number | null {
  const value = document.get("createdAt");

  if (isUsableMillis(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Date.parse(value);

    return isUsableMillis(parsed) ? parsed : null;
  }

  if (value instanceof Date) {
    const parsed = value.getTime();

    return isUsableMillis(parsed) ? parsed : null;
  }

  if (
    value &&
    typeof value === "object" &&
    "toMillis" in value &&
    typeof (value as { toMillis?: unknown }).toMillis === "function"
  ) {
    const parsed = (value as { toMillis: () => unknown }).toMillis();

    return isUsableMillis(parsed) ? parsed : null;
  }

  return null;
}

function buildTimeline(
  sources: readonly TimelineSource[],
  nowMillis: number,
): ReportTimelineEntry[] {
  const currentDayStart = Math.floor(nowMillis / DAY_IN_MS) * DAY_IN_MS;
  const firstDayStart = currentDayStart - (TIMELINE_DAYS - 1) * DAY_IN_MS;
  const timeline = new Map<string, ReportTimelineEntry>();

  for (let index = 0; index < TIMELINE_DAYS; index += 1) {
    const date = new Date(firstDayStart + index * DAY_IN_MS)
      .toISOString()
      .slice(0, 10);

    timeline.set(date, {
      date,
      jobsCreated: 0,
      paymentsRecorded: 0,
      activity: 0,
    });
  }

  for (const source of sources) {
    for (const document of source.documents) {
      const millis = createdAtMillis(document);

      if (millis === null || millis < firstDayStart || millis > nowMillis) {
        continue;
      }

      const date = new Date(millis).toISOString().slice(0, 10);
      const entry = timeline.get(date);

      if (entry) {
        entry[source.field] += 1;
      }
    }
  }

  return [...timeline.values()];
}

export async function getBusinessReport(
  ctx: TenantContext,
): Promise<BusinessReport> {
  if (!hasPermission(ctx.membership.role, "reports.read")) {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }

  const tenant = getAdminFirestore()
    .collection("businesses")
    .doc(ctx.businessId);
  const [jobsSnapshot, paymentsSnapshot, auditSnapshot] = await Promise.all([
    tenant.collection("jobs").limit(REPORT_QUERY_LIMIT).get(),
    tenant.collection("paymentEvents").limit(REPORT_QUERY_LIMIT).get(),
    tenant.collection("auditEvents").limit(REPORT_QUERY_LIMIT).get(),
  ]);

  let revenuePaisa = 0;
  let refundsPaisa = 0;

  for (const document of paymentsSnapshot.docs) {
    const amountPaisa = Math.abs(Number(document.get("amountPaisa") ?? 0));

    if (document.get("direction") === "refund") {
      refundsPaisa += amountPaisa;
    } else {
      revenuePaisa += amountPaisa;
    }
  }

  const customerIds = new Set<string>();
  const jobsByStatus: Record<string, number> = {};
  let outstandingPaisa = 0;

  for (const document of jobsSnapshot.docs) {
    const customerId = document.get("customerId");

    if (typeof customerId === "string" && customerId.length > 0) {
      customerIds.add(customerId);
    }

    const status = String(document.get("status") ?? "unknown");
    jobsByStatus[status] = (jobsByStatus[status] ?? 0) + 1;

    const balancePaisa = Number(document.get("balancePaisa") ?? 0);

    if (Number.isFinite(balancePaisa) && balancePaisa > 0) {
      outstandingPaisa += balancePaisa;
    }
  }

  return {
    customers: customerIds.size,
    jobs: jobsSnapshot.size,
    revenuePaisa,
    refundsPaisa,
    outstandingPaisa,
    jobsByStatus,
    timeline: buildTimeline(
      [
        { documents: jobsSnapshot.docs, field: "jobsCreated" },
        { documents: paymentsSnapshot.docs, field: "paymentsRecorded" },
        { documents: auditSnapshot.docs, field: "activity" },
      ],
      Date.now(),
    ),
  };
}
