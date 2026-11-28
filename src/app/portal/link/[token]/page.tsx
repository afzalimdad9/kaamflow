"use client";

import { useParams, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { apiFetch } from "@/components/payments/client-api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function PortalLinkPage() {
  return (
    <Suspense fallback={<PortalLinkSkeleton />}>
      <PortalLinkAcceptance />
    </Suspense>
  );
}

function PortalLinkSkeleton() {
  return (
    <main className="mx-auto w-full max-w-xl px-6 py-10">
      <Skeleton className="h-64 w-full" />
    </main>
  );
}

function PortalLinkAcceptance() {
  const params = useParams<{ token: string }>();
  const token = params?.token;
  const router = useRouter();
  const { status, user, refresh } = useAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linked, setLinked] = useState(false);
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
      await apiFetch(`/api/v1/portal/links/${encodeURIComponent(token)}`, {
        method: "POST",
        body: {},
      });
      setLinked(true);
      router.replace("/portal");
    } catch (error) {
      attempted.current = null;
      setError(
        error instanceof Error
          ? error.message
          : "Could not link your customer record.",
      );
    } finally {
      setPending(false);
    }
  }, [token, status, user, router]);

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
          <CardTitle>Customer portal link</CardTitle>
          <CardDescription>
            {linked
              ? "Your customer record is linked."
              : "Connect your account to your customer record."}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {linked ? (
            <>
              <p className="text-sm">Opening your portal...</p>
              <Button type="button" onClick={() => router.replace("/portal")}>
                Go to portal
              </Button>
            </>
          ) : status === "unauthenticated" ? (
            <SignInPrompt
              title="Sign in to continue"
              description="Sign in or create an account with your email, then return to this link."
              onRefresh={() => void refresh()}
            />
          ) : status === "loading" ? (
            <p className="text-muted-foreground text-sm">Checking session...</p>
          ) : (
            <>
              <p className="text-muted-foreground text-sm">
                {pending
                  ? "Verifying your portal link..."
                  : "Ready to verify your portal link."}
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
