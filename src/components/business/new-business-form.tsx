"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { FormError } from "@/components/auth/auth-card";
import { FormField } from "@/components/auth/form-field";
import { readApiData } from "@/components/business/client-api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { getCsrfToken } from "@/lib/auth/client";
import { CSRF_HEADER_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";
import {
  INDUSTRIES,
  type Business,
  type Industry,
} from "@/modules/businesses/types";

const industryLabels: Record<Industry, string> = {
  tailoring: "Tailoring",
  electronics_repair: "Electronics repair",
  printing: "Printing",
  furniture: "Furniture",
  automotive: "Automotive",
  signage: "Signage",
  gifts: "Gifts",
  other: "Other",
};

export function NewBusinessForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [industry, setIndustry] = useState<Industry>("other");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      const csrfToken = await getCsrfToken();
      const response = await fetch("/api/v1/businesses", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          [CSRF_HEADER_NAME]: csrfToken,
        },
        body: JSON.stringify({ name, industry }),
      });
      const data = await readApiData<{ business: Business }>(response);

      router.replace(`/dashboard/${data.business.id}`);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not create the business. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="w-full max-w-xl">
      <CardHeader>
        <CardTitle>Business details</CardTitle>
        <CardDescription>
          Name your workspace and choose the industry that best fits your work.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField
            id="name"
            label="Business name"
            type="text"
            autoComplete="organization"
            minLength={2}
            maxLength={100}
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={pending}
          />

          <div className="space-y-2">
            <Label htmlFor="industry">Industry</Label>
            <select
              id="industry"
              className={cn(
                "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 disabled:bg-input/50 h-8 w-full min-w-0 rounded-lg border bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
              )}
              value={industry}
              onChange={(event) => setIndustry(event.target.value as Industry)}
              disabled={pending}
            >
              {INDUSTRIES.map((value) => (
                <option key={value} value={value}>
                  {industryLabels[value]}
                </option>
              ))}
            </select>
          </div>

          <FormError message={error} />

          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Creating..." : "Create business"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
