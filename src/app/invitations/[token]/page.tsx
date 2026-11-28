"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { apiFetch } from "@/components/payments/client-api";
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
import type { AcceptInvitationResult } from "@/modules/membership/types";

export default function InvitationPage() {
  return (
    <Suspense fallback={<InvitationSkeleton />}>
      <InvitationAcceptance />
    </Suspense>
  );
}

function InvitationSkeleton() {
  return (
    <main className="mx-auto w-full max-w-xl px-6 py-10">
      <Skeleton className="h-64 w-full" />
    </main>
  );
}

function InvitationAcceptance() {
  const params = useParams<{ token: string }>();
  const token = params?.token;
  const { status, user, refresh } = useAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AcceptInvitationResult | null>(null);
  const attempted = useRef<string | null>(null);

  const accept = useCallback(async () => {
    if (!token || status !== "authenticated" || !user) {
      return;
    }

    const key = `${token}:${user.uid}`;

    if (attempted.current === key) {
      return;
    }

    attempted.current = key;
    setPending(true);
    setError(null);

    try {
      const data = await apiFetch<AcceptInvitationResult>(
        `/api/v1/invitations/${encodeURIComponent(token)}`,
        { method: "POST", body: {} },
      );
      setResult(data);
    } catch (error) {
      attempted.current = null;
      setError(
        error instanceof Error
          ? error.message
          : "Could not accept the invitation.",
      );
    } finally {
      setPending(false);
    }
  }, [token, status, user]);

  useEffect(() => {
    if (status !== "authenticated") {
      return;
    }

    let active = true;

    void Promise.resolve().then(() => {
      if (active) {
        void accept();
      }
    });

    return () => {
      active = false;
    };
  }, [status, accept]);

  useEffect(() => {
    function handleFocus() {
      void refresh();
    }

    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, [refresh]);

  function retry() {
    attempted.current = null;
    void accept();
  }

  return (
    <main className="mx-auto w-full max-w-xl px-6 py-10">
      <Card>
        <CardHeader>
          <CardTitle>Workspace invitation</CardTitle>
          <CardDescription>
            {result
              ? "Your membership is active."
              : "Accept the invitation to join this workspace."}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {result ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="capitalize">
                  {result.role}
                </Badge>
                <span className="text-sm">
                  {result.alreadyAccepted
                    ? "You had already accepted this invitation."
                    : result.alreadyMember
                      ? "You were already a member of this workspace."
                      : "You now have access to this workspace."}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button asChild>
                  <Link href={`/dashboard/${result.businessId}`}>
                    Open workspace
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/dashboard">Go to dashboard</Link>
                </Button>
              </div>
            </>
          ) : status === "unauthenticated" ? (
            <SignInPrompt
              title="Sign in to accept"
              description="Sign in with the invited email address in a new tab, then return to this page to finish."
              onRefresh={() => void refresh()}
            />
          ) : status === "loading" ? (
            <p className="text-muted-foreground text-sm">Checking session...</p>
          ) : (
            <>
              <p className="text-muted-foreground text-sm">
                {pending
                  ? "Accepting your invitation..."
                  : "Ready to accept your invitation."}
              </p>
              {error ? (
                <p role="alert" className="text-destructive text-sm">
                  {error}
                </p>
              ) : null}
              {!pending ? (
                <Button type="button" onClick={retry}>
                  Try again
                </Button>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

function SignInPrompt({
  title,
  description,
  onRefresh,
}: {
  title: string;
  description: string;
  onRefresh: () => void;
}) {
  function openInNewTab(path: string) {
    window.open(path, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">{title}</p>
      <p className="text-muted-foreground text-sm">{description}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => openInNewTab("/login")}>
          Sign in
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => openInNewTab("/register")}
        >
          Create account
        </Button>
      </div>
      <Button type="button" variant="secondary" onClick={onRefresh}>
        I&apos;ve signed in
      </Button>
    </div>
  );
}
