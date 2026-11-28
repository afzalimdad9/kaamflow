"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { apiFetch } from "@/components/jobs/api";
import { useLanguage } from "@/components/shared/language-provider";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { TranslationKey } from "@/lib/i18n";

type PlanId = "free" | "pro";

type Subscription = {
  plan: PlanId;
  status: "active";
  updatedAt: string | null;
  updatedBy: string | null;
};

const planOptions = [
  {
    plan: "free",
    titleKey: "billing.plan.free",
    descriptionKey: "billing.freeDescription",
  },
  {
    plan: "pro",
    titleKey: "billing.plan.pro",
    descriptionKey: "billing.proDescription",
  },
] as const satisfies ReadonlyArray<{
  plan: PlanId;
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
}>;

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function PlanSelector({ businessId }: { businessId: string }) {
  const { t } = useLanguage();
  const path = `/api/v1/businesses/${encodeURIComponent(businessId)}/subscription`;
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    const data = await apiFetch<{ subscription: Subscription }>(path);

    return data.subscription;
  }, [path]);

  useEffect(() => {
    let active = true;

    async function run() {
      try {
        const value = await load();

        if (active) {
          setSubscription(value);
          setError(null);
        }
      } catch (error) {
        if (active) {
          setError(errorMessage(error, t("billing.error")));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void run();

    return () => {
      active = false;
    };
  }, [load, t]);

  async function selectPlan(plan: PlanId) {
    setPending(true);
    setError(null);
    setNotice(null);

    try {
      const data = await apiFetch<{ subscription: Subscription }>(path, {
        method: "PUT",
        body: JSON.stringify({ plan }),
      });

      setSubscription(data.subscription);
      setNotice(t("billing.saved"));
    } catch (error) {
      setError(errorMessage(error, t("billing.error")));
    } finally {
      setPending(false);
    }
  }

  const currentOption = planOptions.find(
    (option) => option.plan === subscription?.plan,
  );

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("billing.title")}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {t("billing.description")}
          </p>
        </div>

        <Button variant="outline" asChild>
          <Link href={`/dashboard/${businessId}`}>
            {t("common.backToWorkspace")}
          </Link>
        </Button>
      </header>

      <p className="bg-muted text-muted-foreground mb-6 rounded-lg p-3 text-sm">
        {t("billing.notice")}
      </p>

      {error ? (
        <p role="alert" className="text-destructive mb-4 text-sm">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="mb-4 text-sm">
          {notice}
        </p>
      ) : null}

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>{t("billing.currentPlan")}</CardTitle>
          <CardDescription>
            {subscription
              ? t(currentOption?.titleKey ?? "billing.plan.free")
              : t("billing.loading")}
          </CardDescription>
        </CardHeader>
        {subscription?.updatedAt ? (
          <CardContent className="text-muted-foreground text-xs">
            {t("billing.updatedAt", { value: subscription.updatedAt })}
          </CardContent>
        ) : null}
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {planOptions.map((option) => (
          <Card key={option.plan} size="sm">
            <CardHeader>
              <CardTitle>{t(option.titleKey)}</CardTitle>
              <CardDescription>{t(option.descriptionKey)}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                type="button"
                variant={
                  subscription?.plan === option.plan ? "default" : "outline"
                }
                aria-pressed={subscription?.plan === option.plan}
                disabled={pending || loading}
                onClick={() => void selectPlan(option.plan)}
              >
                {subscription?.plan === option.plan
                  ? t("billing.selected")
                  : t("billing.select", { plan: t(option.titleKey) })}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </main>
  );
}
