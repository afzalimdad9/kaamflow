import { Suspense } from "react";

import { JobDetail } from "@/components/jobs/job-detail";
import { Skeleton } from "@/components/ui/skeleton";

export default function JobDetailPage({
  params,
}: {
  params: Promise<{ businessId: string; jobId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-5xl px-6 py-10">
          <Skeleton className="h-8 w-64" />
        </main>
      }
    >
      <JobDetailPageContent params={params} />
    </Suspense>
  );
}

async function JobDetailPageContent({
  params,
}: {
  params: Promise<{ businessId: string; jobId: string }>;
}) {
  const { businessId, jobId } = await params;

  return <JobDetail businessId={businessId} jobId={jobId} />;
}
