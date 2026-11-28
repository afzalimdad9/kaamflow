import { Suspense } from "react";

import { CustomersDashboard } from "@/components/customers/customers-dashboard";
import { Skeleton } from "@/components/ui/skeleton";

export default function CustomersPage({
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
      <CustomersPageContent params={params} />
    </Suspense>
  );
}

async function CustomersPageContent({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;

  return <CustomersDashboard businessId={businessId} />;
}
