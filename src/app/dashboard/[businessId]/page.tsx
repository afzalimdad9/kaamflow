"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { readApiData } from "@/components/business/client-api";
import { WorkspaceNav } from "@/components/business/workspace-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { Business } from "@/modules/businesses/types";

export default function BusinessWorkspacePage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-5xl px-6 py-10">
          <WorkspaceSkeleton />
        </main>
      }
    >
      <BusinessWorkspace />
    </Suspense>
  );
}

function WorkspaceSkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}

function BusinessWorkspace() {
  const router = useRouter();
  const params = useParams<{ businessId: string }>();
  const businessId = params?.businessId;
  const { status } = useAuth();
  const [business, setBusiness] = useState<Business | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated" || typeof businessId !== "string") {
      return;
    }

    let active = true;

    async function loadBusiness() {
      try {
        const response = await fetch(
          `/api/v1/businesses/${encodeURIComponent(businessId)}`,
          { credentials: "include", cache: "no-store" },
        );
        const data = await readApiData<{ business: Business }>(response);

        if (active) {
          setBusiness(data.business);
          setError(null);
        }
      } catch (error) {
        if (active) {
          setError(
            error instanceof Error
              ? error.message
              : "Could not load this business.",
          );
        }
      }
    }

    void loadBusiness();

    return () => {
      active = false;
    };
  }, [status, businessId]);

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Business workspace
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Manage operations for one tenant.
          </p>
        </div>

        <Button variant="outline" asChild>
          <Link href="/dashboard">All businesses</Link>
        </Button>
      </header>

      {status !== "authenticated" || (business === null && error === null) ? (
        <WorkspaceSkeleton />
      ) : error ? (
        <Card>
          <CardHeader>
            <CardTitle>Access denied</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
        </Card>
      ) : business ? (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-4">
                <CardTitle className="text-xl">{business.name}</CardTitle>
                <Badge variant="secondary" className="capitalize">
                  {business.status}
                </Badge>
              </div>
              <CardDescription className="capitalize">
                {business.industry.replaceAll("_", " ")}
              </CardDescription>
            </CardHeader>

            <CardContent className="text-muted-foreground text-sm">
              Tenant access verified. Choose a tool below to manage this
              workspace.
            </CardContent>
          </Card>

          <WorkspaceNav businessId={business.id} />
        </div>
      ) : null}
    </main>
  );
}
