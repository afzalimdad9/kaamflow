"use client";

import { useState } from "react";

import { apiFetch } from "@/components/customers/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PortalLinkView } from "@/modules/membership/types";

export function CustomerPortalLinkButton({
  businessId,
  customerId,
}: {
  businessId: string;
  customerId: string;
}) {
  const [link, setLink] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate() {
    setPending(true);
    setError(null);
    setCopied(false);

    try {
      const data = await apiFetch<{ link: PortalLinkView }>(
        "/api/v1/portal/links",
        {
          method: "POST",
          body: JSON.stringify({ businessId, customerId }),
        },
      );
      setLink(`${window.location.origin}${data.link.url}`);
      setExpiresAt(data.link.expiresAt);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not create the link.",
      );
    } finally {
      setPending(false);
    }
  }

  async function handleCopy() {
    if (!link) {
      return;
    }

    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setError(null);
    } catch {
      setError("Could not copy the link. Select it and copy it manually.");
    }
  }

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="xs"
        onClick={() => void handleCreate()}
        disabled={pending}
      >
        {pending ? "Creating..." : link ? "New link" : "Portal link"}
      </Button>

      {link ? (
        <>
          <Input
            value={link}
            readOnly
            aria-label="Portal link"
            className="h-7 min-w-0 flex-1 font-mono text-xs"
          />
          <Button
            type="button"
            variant="secondary"
            size="xs"
            onClick={() => void handleCopy()}
          >
            {copied ? "Copied" : "Copy"}
          </Button>
          {expiresAt ? (
            <p className="text-muted-foreground w-full text-xs">
              Single-use link expires {new Date(expiresAt).toLocaleString()}.
            </p>
          ) : null}
        </>
      ) : null}

      {error ? (
        <p role="alert" className="text-destructive w-full text-xs">
          {error}
        </p>
      ) : null}
    </div>
  );
}
