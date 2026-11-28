"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { PortalJobs } from "@/components/portal/portal-jobs";

export default function PortalPage() {
  const router = useRouter();
  const { status, user } = useAuth();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">
          Customer portal
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {user?.email
            ? `Signed in as ${user.email}`
            : "Your jobs and progress"}
        </p>
      </header>

      <PortalJobs enabled={status === "authenticated"} />
    </main>
  );
}
