import { Suspense } from "react";

import { JobsDashboard } from "@/components/jobs/jobs-dashboard";
import { Skeleton } from "@/components/ui/skeleton";

export default function JobsPage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl px-6 py-10">
          <Skeleton className="h-8 w-48" />
        </main>
      }
    >
      <JobsPageContent params={params} />
    </Suspense>
  );
}

async function JobsPageContent({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;

  return <JobsDashboard businessId={businessId} />;
}
