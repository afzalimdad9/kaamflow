"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { BackupExportButton } from "@/components/business/backup-export-button";
import { useLanguage } from "@/components/shared/language-provider";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function BackupPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-5xl px-6 py-10">
          <Skeleton className="h-64 w-full" />
        </main>
      }
    >
      <BackupWorkspace />
    </Suspense>
  );
}

function BackupWorkspace() {
  const { t } = useLanguage();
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
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("backup.title")}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {t("backup.description")}
          </p>
        </div>

        <Button variant="outline" asChild>
          <Link href={`/dashboard/${businessId ?? ""}`}>
            {t("common.backToWorkspace")}
          </Link>
        </Button>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>{t("backup.title")}</CardTitle>
          <CardDescription>{t("backup.note")}</CardDescription>
        </CardHeader>
        <CardContent>
          {status === "authenticated" && businessId ? (
            <BackupExportButton businessId={businessId} />
          ) : (
            <Skeleton className="h-8 w-48" />
          )}
        </CardContent>
      </Card>
    </main>
  );
}
