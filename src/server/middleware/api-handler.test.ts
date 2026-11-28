import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { jsonSuccess } from "@/lib/api/response";
import { CSRF_HEADER_NAME } from "@/lib/constants";
import { withApiHandler } from "@/server/middleware/api-handler";

const endpoint = "http://localhost:3000/api/v1/auth/session";

function makeRequest(headers: Record<string, string>) {
  return new NextRequest(endpoint, { method: "POST", headers });
}

const ok = withApiHandler(async () => jsonSuccess({ ok: true }), {
  csrf: true,
});

describe("withApiHandler", () => {
  it("allows handlers without CSRF protection", async () => {
    const handler = withApiHandler(async () => jsonSuccess({ ok: true }));

    const response = await handler(makeRequest({}));

    expect(response.status).toBe(200);
  });

  it("rejects a missing origin", async () => {
    const response = await ok(
      makeRequest({
        cookie: "kaamflow_csrf=token",
        [CSRF_HEADER_NAME]: "token",
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body.error.code).toBe("INVALID_ORIGIN");
  });

  it("rejects a missing CSRF header", async () => {
    const response = await ok(
      makeRequest({
        origin: "http://localhost:3000",
        cookie: "kaamflow_csrf=token",
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body.error.code).toBe("CSRF_FAILED");
  });

  it("allows a same-origin request with matching CSRF values", async () => {
    const response = await ok(
      makeRequest({
        origin: "http://localhost:3000",
        cookie: "kaamflow_csrf=token",
        [CSRF_HEADER_NAME]: "token",
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ success: true, data: { ok: true } });
  });

  it("rethrows Next.js prerender control-flow signals", async () => {
    const signal = Object.assign(new Error("prerender signal"), {
      digest: "HANGING_PROMISE_REJECTION",
    });
    const handler = withApiHandler(async () => {
      throw signal;
    });

    await expect(handler(makeRequest({}))).rejects.toBe(signal);
  });
});
