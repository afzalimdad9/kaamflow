import { describe, expect, it } from "vitest";

import { cn } from "@/lib/utils";

describe("cn utility", () => {
  it("combines CSS classes", () => {
    expect(cn("text-sm", "font-medium")).toContain("text-sm");
    expect(cn("text-sm", "font-medium")).toContain("font-medium");
  });

  it("resolves conflicting Tailwind classes", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
  });

  it("supports conditional class values", () => {
    expect(cn("block", false && "hidden")).toBe("block");
  });
});
