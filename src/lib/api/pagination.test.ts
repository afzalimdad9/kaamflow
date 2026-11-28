import { describe, expect, it } from "vitest";

import { parsePagination } from "@/lib/api/pagination";

describe("parsePagination", () => {
  it("uses safe defaults", () => {
    expect(parsePagination(new URLSearchParams())).toEqual({
      limit: 25,
      offset: 0,
    });
  });

  it("clamps limit and offset", () => {
    expect(
      parsePagination(new URLSearchParams({ limit: "500", offset: "5000" })),
    ).toEqual({ limit: 100, offset: 1000 });
  });

  it("rejects non-integer values", () => {
    expect(() =>
      parsePagination(new URLSearchParams({ limit: "10.5" })),
    ).toThrow("Pagination values must be integers.");
  });
});
