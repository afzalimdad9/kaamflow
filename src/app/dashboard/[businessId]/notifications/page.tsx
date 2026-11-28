"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { NotificationsList } from "@/components/notifications/notifications-list";
import { useLanguage } from "@/components/shared/language-provider";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function NotificationsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-4xl px-6 py-10">
          <Skeleton className="h-64 w-full" />
        </main>
      }
    >
      <NotificationsWorkspace />
    </Suspense>
  );
}

function NotificationsWorkspace() {
  const router = useRouter();
  const { status } = useAuth();
  const { t } = useLanguage();
  const params = useParams<{ businessId: string }>();
  const businessId = params?.businessId;

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10">
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("notifications.title")}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {t("notifications.description")}
          </p>
        </div>
        {businessId ? (
          <Button variant="outline" asChild>
            <Link href={`/dashboard/${businessId}`}>
              {t("common.backToWorkspace")}
            </Link>
          </Button>
        ) : null}
      </header>

      {status === "authenticated" && businessId ? (
        <NotificationsList businessId={businessId} />
      ) : (
        <Skeleton className="h-64 w-full" />
      )}
    </main>
  );
}
