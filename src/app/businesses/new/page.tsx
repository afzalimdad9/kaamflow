"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { NewBusinessForm } from "@/components/business/new-business-form";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function NewBusinessPage() {
  const router = useRouter();
  const { status } = useAuth();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            New business
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Create a protected workspace for your business.
          </p>
        </div>

        <Button variant="outline" asChild>
          <Link href="/dashboard">Back to businesses</Link>
        </Button>
      </header>

      {status === "authenticated" ? (
        <NewBusinessForm />
      ) : (
        <Skeleton className="h-72 w-full" />
      )}
    </main>
  );
}
