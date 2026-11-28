import { Suspense } from "react";

import { FilesDashboard } from "@/components/files/files-dashboard";
import { Skeleton } from "@/components/ui/skeleton";

export default function FilesPage({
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
      <FilesPageContent params={params} />
    </Suspense>
  );
}

async function FilesPageContent({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;

  return <FilesDashboard businessId={businessId} />;
}
