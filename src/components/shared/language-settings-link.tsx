"use client";

import { ArrowUpRight, Languages } from "lucide-react";
import Link from "next/link";

import { useLanguage } from "@/components/shared/language-provider";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function LanguageSettingsLink() {
  const { t } = useLanguage();

  return (
    <Link
      href="/settings/language"
      className="focus-visible:ring-ring rounded-xl focus-visible:ring-2 focus-visible:outline-none"
    >
      <Card className="hover:ring-primary/30 h-full transition-all hover:ring-2">
        <CardHeader>
          <div className="bg-primary/10 text-primary mb-3 flex size-11 items-center justify-center rounded-lg">
            <Languages className="size-5" />
          </div>

          <div className="flex items-center justify-between gap-3">
            <CardTitle>{t("nav.languageSettings")}</CardTitle>
            <ArrowUpRight className="text-muted-foreground size-4" />
          </div>

          <CardDescription>{t("language.description")}</CardDescription>
        </CardHeader>
      </Card>
    </Link>
  );
}
