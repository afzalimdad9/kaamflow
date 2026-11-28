"use client";

import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/shared/language-provider";
import { LANGUAGES, LANGUAGE_LABELS, type Language } from "@/lib/i18n";

export function LanguageToggle() {
  const { language, setLanguage, t } = useLanguage();

  function select(next: Language) {
    setLanguage(next);
  }

  return (
    <div
      role="group"
      aria-label={t("language.label")}
      className="border-border bg-background inline-flex rounded-lg border p-1"
    >
      {LANGUAGES.map((option) => (
        <Button
          key={option}
          type="button"
          size="sm"
          variant={language === option ? "default" : "ghost"}
          aria-pressed={language === option}
          onClick={() => select(option)}
        >
          {LANGUAGE_LABELS[option]}
        </Button>
      ))}
    </div>
  );
}
