"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { PaymentsView } from "@/components/payments/payments-view";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function PaymentsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl px-6 py-10">
          <Skeleton className="h-64 w-full" />
        </main>
      }
    >
      <PaymentsWorkspace />
    </Suspense>
  );
}

function PaymentsWorkspace() {
  const router = useRouter();
  const { status } = useAuth();
  const params = useParams<{ businessId: string }>();
  const businessId = params?.businessId;

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Payments</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Record charges and refunds against jobs.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {businessId ? (
            <>
              <Button variant="outline" asChild>
                <Link href={`/dashboard/${businessId}`}>Workspace</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href={`/dashboard/${businessId}/audit`}>Audit</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href={`/dashboard/${businessId}/members`}>Members</Link>
              </Button>
            </>
          ) : null}
        </div>
      </header>

      {status === "authenticated" && businessId ? (
        <PaymentsView />
      ) : (
        <Skeleton className="h-64 w-full" />
      )}
    </main>
  );
}
