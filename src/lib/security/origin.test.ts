import { describe, expect, it } from "vitest";

import { isSameOrigin } from "@/lib/security/origin";

describe("isSameOrigin", () => {
  it("accepts matching request origins", () => {
    expect(
      isSameOrigin("http://localhost:3000", "http://localhost:3000/api"),
    ).toBe(true);
  });

  it("rejects cross-site origins", () => {
    expect(
      isSameOrigin("http://evil.example", "http://localhost:3000/api"),
    ).toBe(false);
  });

  it("accepts a configured public app origin", () => {
    expect(
      isSameOrigin(
        "https://app.example.com",
        "https://internal.local/api",
        "https://app.example.com",
      ),
    ).toBe(true);
  });

  it("rejects missing or malformed origins", () => {
    expect(isSameOrigin(null, "http://localhost:3000/api")).toBe(false);
    expect(isSameOrigin("not-a-url", "http://localhost:3000/api")).toBe(false);
  });
});
