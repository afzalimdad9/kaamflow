import { Suspense } from "react";

import { WorkflowSettings } from "@/components/jobs/workflow-settings";
import { Skeleton } from "@/components/ui/skeleton";

export default function WorkflowSettingsPage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-5xl px-6 py-10">
          <Skeleton className="h-8 w-64" />
        </main>
      }
    >
      <WorkflowSettingsPageContent params={params} />
    </Suspense>
  );
}

async function WorkflowSettingsPageContent({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;

  return <WorkflowSettings businessId={businessId} />;
}
