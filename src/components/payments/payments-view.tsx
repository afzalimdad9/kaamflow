"use client";

import { useParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { apiFetch, formatPaisa } from "@/components/payments/client-api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type PaymentEvent = {
  id: string;
  jobId: string;
  amountPaisa: number;
  signedAmountPaisa: number;
  method: string;
  direction: "charge" | "refund";
  idempotencyKey: string;
  note: string | null;
  actorUid: string;
  createdAt: string | null;
};

const methods = [
  "cash",
  "bank_transfer",
  "easypaisa",
  "jazzcash",
  "other",
] as const;

const selectClass = cn(
  "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 h-8 w-full min-w-0 rounded-lg border bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:ring-3",
);

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : "Request failed.";
}

export function PaymentsView() {
  const params = useParams<{ businessId: string }>();
  const businessId = params?.businessId;
  const [events, setEvents] = useState<PaymentEvent[]>([]);
  const [jobId, setJobId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<(typeof methods)[number]>("cash");
  const [direction, setDirection] = useState<"charge" | "refund">("charge");
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!businessId) {
      return;
    }

    let active = true;
    const path = `/api/v1/businesses/${encodeURIComponent(businessId)}/payments`;

    async function load() {
      try {
        const data = await apiFetch<{ events: PaymentEvent[] }>(path);

        if (active) {
          setEvents(data.events);
          setError(null);
        }
      } catch (error) {
        if (active) {
          setError(describeError(error));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [businessId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const rupees = Number(amount);

    if (!Number.isFinite(rupees) || rupees <= 0 || rupees > 10_000_000) {
      setError("Enter an amount between 1 and 10,000,000 PKR.");
      return;
    }

    if (!businessId) {
      setError("Business identity is unavailable.");
      return;
    }

    setPending(true);

    try {
      const path = `/api/v1/businesses/${encodeURIComponent(businessId)}/payments`;
      const result = await apiFetch<{ duplicate: boolean }>(path, {
        method: "POST",
        body: {
          jobId,
          amountPaisa: Math.round(rupees * 100),
          method,
          direction,
          idempotencyKey: idempotencyKey.trim() || crypto.randomUUID(),
          ...(note.trim() ? { note: note.trim() } : {}),
        },
      });
      const data = await apiFetch<{ events: PaymentEvent[] }>(path);

      setEvents(data.events);
      setNotice(
        result.duplicate
          ? "This payment was already recorded."
          : "Payment recorded.",
      );
      setAmount("");
      setNote("");
      setIdempotencyKey("");
    } catch (error) {
      setError(describeError(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <Card>
        <CardHeader>
          <CardTitle>Record payment</CardTitle>
          <CardDescription>
            Amounts entered in rupees are saved as paisa in an immutable ledger.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="jobId">Job ID</Label>
              <Input
                id="jobId"
                required
                maxLength={200}
                value={jobId}
                onChange={(event) => setJobId(event.target.value)}
                disabled={pending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount">Amount (PKR)</Label>
              <Input
                id="amount"
                type="number"
                min="0.01"
                max="10000000"
                step="0.01"
                required
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                disabled={pending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="method">Method</Label>
              <select
                id="method"
                className={selectClass}
                value={method}
                onChange={(event) =>
                  setMethod(event.target.value as (typeof methods)[number])
                }
                disabled={pending}
              >
                {methods.map((value) => (
                  <option key={value} value={value}>
                    {value.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="direction">Direction</Label>
              <select
                id="direction"
                className={selectClass}
                value={direction}
                onChange={(event) =>
                  setDirection(event.target.value as "charge" | "refund")
                }
                disabled={pending}
              >
                <option value="charge">Charge</option>
                <option value="refund">Refund</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="idempotencyKey">Idempotency key</Label>
              <Input
                id="idempotencyKey"
                minLength={8}
                maxLength={120}
                placeholder="Leave blank to generate"
                value={idempotencyKey}
                onChange={(event) => setIdempotencyKey(event.target.value)}
                disabled={pending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="note">Note (optional)</Label>
              <Input
                id="note"
                maxLength={300}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                disabled={pending}
              />
            </div>

            {error ? (
              <p className="text-destructive text-sm" role="alert">
                {error}
              </p>
            ) : null}
            {notice ? (
              <p className="text-sm" role="status">
                {notice}
              </p>
            ) : null}

            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? "Recording..." : "Record payment"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent payment events</CardTitle>
          <CardDescription>Ledger entries are read-only.</CardDescription>
        </CardHeader>

        <CardContent className="space-y-2">
          {loading ? (
            <p className="text-muted-foreground text-sm">Loading...</p>
          ) : events.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No payments recorded yet.
            </p>
          ) : (
            events.map((event) => (
              <div
                key={event.id}
                className="flex items-center justify-between gap-4 rounded-lg border p-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {formatPaisa(event.amountPaisa)}
                  </p>
                  <p className="text-muted-foreground truncate text-xs">
                    Job {event.jobId} &middot; {event.method} &middot;{" "}
                    {event.createdAt
                      ? new Date(event.createdAt).toLocaleString()
                      : "Just now"}
                  </p>
                </div>
                <Badge
                  variant={
                    event.direction === "refund" ? "destructive" : "secondary"
                  }
                  className="capitalize"
                >
                  {event.direction}
                </Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
