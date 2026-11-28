"use client";

import { useState } from "react";

import { readApiData } from "@/components/business/client-api";
import { Button } from "@/components/ui/button";
import { getCsrfToken } from "@/lib/auth/client";
import { CSRF_HEADER_NAME } from "@/lib/constants";
import type { Business } from "@/modules/businesses/types";

type DemoWorkspaceButtonProps = {
  onSeeded?: (business: Business) => void | Promise<void>;
};

export function DemoWorkspaceButton({ onSeeded }: DemoWorkspaceButtonProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate() {
    setPending(true);
    setError(null);

    try {
      const csrfToken = await getCsrfToken();
      const response = await fetch("/api/v1/demo/seed", {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        headers: {
          [CSRF_HEADER_NAME]: csrfToken,
        },
      });
      const data = await readApiData<{ business: Business }>(response);

      await onSeeded?.(data.business);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not create the demo workspace. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        onClick={() => void handleCreate()}
        disabled={pending}
      >
        {pending ? "Creating..." : "Create demo workspace"}
      </Button>

      {error ? <p className="text-destructive text-sm">{error}</p> : null}
    </div>
  );
}
