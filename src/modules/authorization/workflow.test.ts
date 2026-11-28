import { describe, expect, it } from "vitest";

import { canTransitionJob } from "@/modules/authorization/workflow";

describe("job workflow", () => {
  it("allows the default forward path", () => {
    expect(canTransitionJob("inquiry", "confirmed")).toBe(true);
    expect(canTransitionJob("confirmed", "in_progress")).toBe(true);
    expect(canTransitionJob("in_progress", "ready")).toBe(true);
    expect(canTransitionJob("ready", "delivered")).toBe(true);
  });

  it("rejects skipped and backward transitions", () => {
    expect(canTransitionJob("inquiry", "delivered")).toBe(false);
    expect(canTransitionJob("ready", "confirmed")).toBe(false);
    expect(canTransitionJob("delivered", "in_progress")).toBe(false);
  });
});
