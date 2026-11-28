"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { MembersView } from "@/components/payments/members-view";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function MembersPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl px-6 py-10">
          <Skeleton className="h-64 w-full" />
        </main>
      }
    >
      <MembersWorkspace />
    </Suspense>
  );
}

function MembersWorkspace() {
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
          <h1 className="text-2xl font-semibold tracking-tight">Members</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Manage who can access this workspace and with which role.
          </p>
        </div>
        {businessId ? (
          <Button variant="outline" asChild>
            <Link href={`/dashboard/${businessId}`}>Back to workspace</Link>
          </Button>
        ) : null}
      </header>

      {status === "authenticated" && businessId ? (
        <MembersView />
      ) : (
        <Skeleton className="h-64 w-full" />
      )}
    </main>
  );
}
