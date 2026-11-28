import { Suspense } from "react";

import { PlanSelector } from "@/components/business/plan-selector";
import { Skeleton } from "@/components/ui/skeleton";

export default function BillingPage({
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
      <BillingPageContent params={params} />
    </Suspense>
  );
}

async function BillingPageContent({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;

  return <PlanSelector businessId={businessId} />;
}
