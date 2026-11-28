import { Suspense } from "react";

import { JobTypesManager } from "@/components/jobs/job-types-manager";
import { Skeleton } from "@/components/ui/skeleton";

export default function JobTypesPage({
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
      <JobTypesPageContent params={params} />
    </Suspense>
  );
}

async function JobTypesPageContent({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;

  return <JobTypesManager businessId={businessId} />;
}
