"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/shared/language-provider";

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function BackupExportButton({ businessId }: { businessId: string }) {
  const { t } = useLanguage();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleExport() {
    setPending(true);
    setError(null);
    setNotice(null);

    try {
      const path = `/api/v1/businesses/${encodeURIComponent(businessId)}/backup`;
      const response = await fetch(path, {
        credentials: "include",
        cache: "no-store",
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;

        throw new Error(payload?.error?.message ?? t("backup.error"));
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const safeId = businessId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
      const stamp = new Date().toISOString().slice(0, 10);

      anchor.href = url;
      anchor.download = `kaamflow-backup-${safeId || "business"}-${stamp}.json`;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      setNotice(t("backup.success"));
    } catch (error) {
      setError(errorMessage(error, t("backup.error")));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      <Button
        type="button"
        disabled={pending}
        onClick={() => void handleExport()}
      >
        {pending ? t("backup.downloading") : t("backup.button")}
      </Button>
      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="text-sm">
          {notice}
        </p>
      ) : null}
    </div>
  );
}
