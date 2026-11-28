import { describe, expect, it } from "vitest";

import {
  isRecentAuth,
  RECENT_AUTH_WINDOW_SECONDS,
} from "@/modules/auth/domain/session";

describe("isRecentAuth", () => {
  it("accepts a current auth_time", () => {
    expect(isRecentAuth(Math.floor(Date.now() / 1000))).toBe(true);
  });

  it("rejects an old auth_time", () => {
    const oldAuthTime =
      Math.floor(Date.now() / 1000) - RECENT_AUTH_WINDOW_SECONDS - 10;

    expect(isRecentAuth(oldAuthTime)).toBe(false);
  });

  it("rejects a missing auth_time", () => {
    expect(isRecentAuth(undefined)).toBe(false);
  });
});
