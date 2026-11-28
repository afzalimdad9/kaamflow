import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackupExportButton } from "@/components/business/backup-export-button";
import {
  LanguageProvider,
  languageStore,
} from "@/components/shared/language-provider";

function renderButton() {
  render(
    <LanguageProvider>
      <BackupExportButton businessId="biz/1" />
    </LanguageProvider>,
  );
}

describe("BackupExportButton", () => {
  beforeEach(() => {
    window.localStorage.clear();
    languageStore.set("en");
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("shows the server error message when the export API fails", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: false,
      json: async () => ({
        success: false,
        error: { code: "FORBIDDEN", message: "Export not allowed" },
      }),
    }));
    vi.stubGlobal("fetch", fetchMock);
    renderButton();

    fireEvent.click(screen.getByRole("button", { name: "Download backup" }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Export not allowed");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/businesses/biz%2F1/backup",
      { credentials: "include", cache: "no-store" },
    );
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("falls back to a generic message when the error body is unreadable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: false,
        json: async () => {
          throw new Error("invalid JSON");
        },
      })),
    );
    renderButton();

    fireEvent.click(screen.getByRole("button", { name: "Download backup" }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Could not export the backup.");
  });
});
