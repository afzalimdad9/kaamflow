import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PlanSelector } from "@/components/business/plan-selector";
import {
  LanguageProvider,
  languageStore,
} from "@/components/shared/language-provider";

type Subscription = {
  plan: "free" | "pro";
  status: "active";
  updatedAt: string | null;
  updatedBy: string | null;
};

const freeSubscription: Subscription = {
  plan: "free",
  status: "active",
  updatedAt: null,
  updatedBy: null,
};

const proSubscription: Subscription = {
  ...freeSubscription,
  plan: "pro",
};

function jsonResponse(data: unknown) {
  return {
    ok: true,
    json: async () => data,
  } as unknown as Response;
}

function renderSelector() {
  const fetchMock = vi.fn(
    async (_input: RequestInfo | URL, init?: RequestInit) => {
      const plan =
        init?.method === "PUT" ? proSubscription.plan : freeSubscription.plan;

      return jsonResponse({
        success: true,
        data: { subscription: { ...freeSubscription, plan } },
      });
    },
  );

  vi.stubGlobal("fetch", fetchMock);

  render(
    <LanguageProvider>
      <PlanSelector businessId="biz-1" />
    </LanguageProvider>,
  );

  return fetchMock;
}

describe("PlanSelector", () => {
  beforeEach(() => {
    window.localStorage.clear();
    languageStore.set("en");
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("renders Free and Pro plan options", async () => {
    renderSelector();

    expect(
      await screen.findByRole("button", { name: "Select Pro" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Selected" })).toBeTruthy();
    expect(screen.getAllByText("Free").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Pro").length).toBeGreaterThan(0);
  });

  it("submits the selected plan", async () => {
    const fetchMock = renderSelector();

    fireEvent.click(await screen.findByRole("button", { name: "Select Pro" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    expect(fetchMock.mock.calls[1]?.[0]).toBe(
      "/api/v1/businesses/biz-1/subscription",
    );
    expect(fetchMock.mock.calls[1]?.[1]?.method).toBe("PUT");
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({
      plan: "pro",
    });
    const status = await screen.findByRole("status");
    expect(status.textContent).toBe("Plan selection saved.");
    expect(screen.getByRole("button", { name: "Selected" })).toBeTruthy();
  });
});
