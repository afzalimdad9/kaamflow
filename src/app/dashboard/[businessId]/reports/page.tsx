import { Suspense } from "react";

import { ReportsDashboard } from "@/components/reports/reports-dashboard";
import { Skeleton } from "@/components/ui/skeleton";

export default function ReportsPage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-5xl px-6 py-10">
          <Skeleton className="h-8 w-48" />
        </main>
      }
    >
      <ReportsPageContent params={params} />
    </Suspense>
  );
}

async function ReportsPageContent({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;

  return <ReportsDashboard businessId={businessId} />;
}
