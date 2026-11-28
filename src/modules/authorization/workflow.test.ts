import { describe, expect, it } from "vitest";

import {
  canTransitionJob,
  copyWorkflowTransitions,
  DEFAULT_ALLOWED_TRANSITIONS,
  defaultWorkflowSettings,
  isJobStatus,
  parseWorkflowTransitions,
  resolveWorkflowSettings,
  type WorkflowTransitions,
} from "@/modules/authorization/workflow";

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

  it("rejects self-transitions", () => {
    for (const status of [
      "inquiry",
      "confirmed",
      "in_progress",
      "ready",
      "delivered",
    ] as const) {
      expect(canTransitionJob(status, status)).toBe(false);
    }
  });

  it("uses the supplied transitions when checking a move", () => {
    const transitions: WorkflowTransitions = {
      ...copyWorkflowTransitions(),
      delivered: ["inquiry"],
    };

    expect(canTransitionJob("delivered", "inquiry", transitions)).toBe(true);
    expect(canTransitionJob("inquiry", "confirmed", transitions)).toBe(true);
    expect(canTransitionJob("inquiry", "delivered", transitions)).toBe(false);
    expect(DEFAULT_ALLOWED_TRANSITIONS.delivered).toEqual([]);
  });
});

describe("parseWorkflowTransitions", () => {
  it("parses a complete custom transition map", () => {
    const input = {
      inquiry: ["confirmed", "in_progress"],
      confirmed: [],
      in_progress: [],
      ready: ["delivered"],
      delivered: [],
    };

    expect(parseWorkflowTransitions(input)).toEqual(input);
  });

  it("rejects invalid shapes and missing statuses", () => {
    expect(parseWorkflowTransitions(null)).toBeNull();
    expect(parseWorkflowTransitions([])).toBeNull();
    expect(parseWorkflowTransitions({})).toBeNull();
    expect(
      parseWorkflowTransitions({
        ...DEFAULT_ALLOWED_TRANSITIONS,
        ready: "delivered",
      }),
    ).toBeNull();
  });

  it("rejects unknown and duplicate target statuses", () => {
    expect(
      parseWorkflowTransitions({
        ...DEFAULT_ALLOWED_TRANSITIONS,
        inquiry: ["unknown"],
      }),
    ).toBeNull();
    expect(
      parseWorkflowTransitions({
        ...DEFAULT_ALLOWED_TRANSITIONS,
        inquiry: ["confirmed", "confirmed"],
      }),
    ).toBeNull();
  });

  it("recognizes only declared job statuses", () => {
    expect(isJobStatus("ready")).toBe(true);
    expect(isJobStatus("archived")).toBe(false);
    expect(isJobStatus(undefined)).toBe(false);
  });
});

describe("resolveWorkflowSettings", () => {
  it("falls back to defaults for invalid stored settings", () => {
    expect(resolveWorkflowSettings(null)).toEqual(defaultWorkflowSettings());
    expect(resolveWorkflowSettings({ allowedTransitions: [] })).toEqual(
      defaultWorkflowSettings(),
    );
  });

  it("keeps valid stored transitions and timestamps", () => {
    const settings = resolveWorkflowSettings({
      allowedTransitions: {
        inquiry: ["confirmed"],
        confirmed: [],
        in_progress: [],
        ready: [],
        delivered: [],
      },
      updatedAt: "2026-01-01T00:00:00.000Z",
    });

    expect(settings.updatedAt).toBe("2026-01-01T00:00:00.000Z");
    expect(
      canTransitionJob("inquiry", "confirmed", settings.allowedTransitions),
    ).toBe(true);
    expect(
      canTransitionJob("ready", "delivered", settings.allowedTransitions),
    ).toBe(false);
  });

  it("copies transitions so callers cannot mutate the defaults", () => {
    const first = copyWorkflowTransitions();
    first.inquiry.push("delivered");

    expect(DEFAULT_ALLOWED_TRANSITIONS.inquiry).toEqual(["confirmed"]);
    expect(copyWorkflowTransitions().inquiry).toEqual(["confirmed"]);
  });
});
