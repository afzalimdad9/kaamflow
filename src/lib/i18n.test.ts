import { describe, expect, it } from "vitest";

import {
  dictionaries,
  en,
  hasTranslationKey,
  isLanguage,
  translate,
  ur,
} from "@/lib/i18n";

describe("translate", () => {
  it("interpolates named values", () => {
    expect(
      translate("en", "notification.job.assigned.message", {
        title: "Wedding dress",
      }),
    ).toBe('The job "Wedding dress" was assigned to you.');
  });

  it("interpolates multiple values in Urdu", () => {
    expect(
      translate("ur", "notification.job.overdue.message", {
        title: "Shirt",
        dueDate: "2026-01-01",
      }),
    ).toBe('کام "Shirt" کی آخری تاریخ 2026-01-01 تھی۔');
  });

  it("stringifies numeric values", () => {
    expect(
      translate("en", "notification.payment.recorded.message", {
        amount: 1250,
      }),
    ).toBe("A payment of 1250 was recorded.");
  });

  it("leaves placeholders without a matching value unchanged", () => {
    expect(translate("en", "analytics.ofTotal", { count: 3 })).toBe(
      "3 of {total} jobs",
    );
  });
});

describe("translation dictionaries", () => {
  it("defines the same keys in English and Urdu", () => {
    const englishKeys = Object.keys(en).sort();
    const urduKeys = Object.keys(ur).sort();

    expect(urduKeys).toEqual(englishKeys);
    expect(Object.keys(dictionaries.en).sort()).toEqual(englishKeys);
    expect(Object.keys(dictionaries.ur).sort()).toEqual(englishKeys);
  });

  it("recognizes only known language codes and translation keys", () => {
    expect(isLanguage("en")).toBe(true);
    expect(isLanguage("ur")).toBe(true);
    expect(isLanguage("fr")).toBe(false);
    expect(isLanguage(null)).toBe(false);
    expect(hasTranslationKey("app.name")).toBe(true);
    expect(hasTranslationKey("missing.key")).toBe(false);
  });
});
