import { describe, expect, it } from "vitest";

import { generateCsrfToken, isValidCsrfToken } from "@/lib/security/csrf";

describe("CSRF tokens", () => {
  it("generates a URL-safe random token", () => {
    expect(generateCsrfToken()).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("accepts matching cookie and header tokens", () => {
    const token = generateCsrfToken();

    expect(isValidCsrfToken(token, token)).toBe(true);
  });

  it("rejects mismatched or missing tokens", () => {
    const token = generateCsrfToken();

    expect(isValidCsrfToken(token, generateCsrfToken())).toBe(false);
    expect(isValidCsrfToken(undefined, token)).toBe(false);
    expect(isValidCsrfToken(token, undefined)).toBe(false);
  });
});
