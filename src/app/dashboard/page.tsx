"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { BusinessCard } from "@/components/business/business-card";
import { readApiData } from "@/components/business/client-api";
import { DemoWorkspaceButton } from "@/components/business/demo-workspace-button";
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

export default function DashboardPage() {
  const router = useRouter();
  const { status, user, signOut } = useAuth();
  const [businesses, setBusinesses] = useState<Business[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated") {
      return;
    }

    let active = true;

    async function loadBusinesses() {
      try {
        const response = await fetch("/api/v1/businesses", {
          credentials: "include",
          cache: "no-store",
        });
        const data = await readApiData<{ businesses: Business[] }>(response);

        if (active) {
          setBusinesses(data.businesses);
          setError(null);
        }
      } catch (error) {
        if (active) {
          setError(
            error instanceof Error
              ? error.message
              : "Could not load your businesses.",
          );
        }
      }
    }

    void loadBusinesses();

    return () => {
      active = false;
    };
  }, [status, reloadToken]);

  async function handleSignOut() {
    await signOut();
    router.replace("/login");
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Your businesses
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {user?.email ? `Signed in as ${user.email}` : "Your workspace"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/businesses/new">New business</Link>
          </Button>
          <Button variant="outline" onClick={() => void handleSignOut()}>
            Sign out
          </Button>
        </div>
      </header>

      {status !== "authenticated" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      ) : error ? (
        <Card>
          <CardHeader>
            <CardTitle>Could not load businesses</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
        </Card>
      ) : businesses === null ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      ) : businesses.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No businesses yet</CardTitle>
            <CardDescription>
              Create your first workspace to start tracking jobs and customers.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <DemoWorkspaceButton
              onSeeded={() => setReloadToken((token) => token + 1)}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {businesses.map((business) => (
            <BusinessCard key={business.id} business={business} />
          ))}
        </div>
      )}
    </main>
  );
}
