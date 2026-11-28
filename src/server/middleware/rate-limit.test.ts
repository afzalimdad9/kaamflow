import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { withRateLimit } from "@/server/middleware/rate-limit";

function requestFor(ip: string) {
  return new NextRequest("http://localhost:3000/api/v1/test", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
  });
}

describe("withRateLimit", () => {
  it("allows requests under the limit", async () => {
    const request = requestFor("203.0.113.10");
    const rule = { limit: 2, windowMs: 60000 };

    await expect(withRateLimit(request, rule, async () => "ok")).resolves.toBe(
      "ok",
    );
    await expect(withRateLimit(request, rule, async () => "ok")).resolves.toBe(
      "ok",
    );
  });

  it("rejects requests over the limit", async () => {
    const request = requestFor("203.0.113.11");
    const rule = { limit: 1, windowMs: 60000 };

    await withRateLimit(request, rule, async () => "ok");

    let thrown: unknown;

    try {
      await withRateLimit(request, rule, async () => "ok");
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toMatchObject({ code: "RATE_LIMITED", status: 429 });
  });
});
