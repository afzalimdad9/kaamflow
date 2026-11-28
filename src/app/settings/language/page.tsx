"use client";

import Link from "next/link";

import { LanguageToggle } from "@/components/shared/language-toggle";
import { useLanguage } from "@/components/shared/language-provider";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LANGUAGE_LABELS } from "@/lib/i18n";

export default function LanguageSettingsPage() {
  const { language, t } = useLanguage();

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("language.title")}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {t("language.description")}
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/dashboard">{t("common.allBusinesses")}</Link>
        </Button>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>{t("language.label")}</CardTitle>
          <CardDescription>{t("language.note")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground text-sm">
            {t("language.current")}: {LANGUAGE_LABELS[language]}
          </p>
          <LanguageToggle />
        </CardContent>
      </Card>
    </main>
  );
}
