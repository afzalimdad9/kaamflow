import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  LanguageProvider,
  languageStore,
} from "@/components/shared/language-provider";
import { LanguageToggle } from "@/components/shared/language-toggle";

function renderToggle() {
  return render(
    <LanguageProvider>
      <LanguageToggle />
    </LanguageProvider>,
  );
}

describe("LanguageToggle", () => {
  beforeEach(() => {
    window.localStorage.clear();
    languageStore.set("en");
    document.documentElement.lang = "";
    document.documentElement.dir = "";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders English and Urdu options with the current language selected", () => {
    renderToggle();

    expect(
      screen.getByRole("group", { name: "Interface language" }),
    ).toBeTruthy();
    expect(
      screen
        .getByRole("button", { name: "English" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      screen.getByRole("button", { name: "اردو" }).getAttribute("aria-pressed"),
    ).toBe("false");
  });

  it("calls setLanguage when Urdu is clicked", () => {
    const setLanguage = vi.spyOn(languageStore, "set");
    renderToggle();

    fireEvent.click(screen.getByRole("button", { name: "اردو" }));

    expect(setLanguage).toHaveBeenCalledWith("ur");
    expect(
      screen.getByRole("button", { name: "اردو" }).getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      screen
        .getByRole("button", { name: "English" })
        .getAttribute("aria-pressed"),
    ).toBe("false");
    expect(window.localStorage.getItem("kaamflow:language")).toBe("ur");
    expect(document.documentElement.lang).toBe("ur");
    expect(document.documentElement.dir).toBe("rtl");
  });
});
