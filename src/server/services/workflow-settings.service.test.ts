import { describe, expect, it } from "vitest";

import { AppError } from "@/lib/errors/app-error";
import { DEFAULT_ALLOWED_TRANSITIONS } from "@/modules/authorization/workflow";
import { parseWorkflowSettingsInput } from "@/server/services/workflow-settings.service";

function expectInvalidRequest(run: () => unknown, message: string) {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    const appError = error as AppError;
    expect(appError.code).toBe("INVALID_REQUEST");
    expect(appError.status).toBe(400);
    expect(appError.message).toBe(message);
    return;
  }

  throw new Error(`Expected INVALID_REQUEST: ${message}`);
}

describe("parseWorkflowSettingsInput", () => {
  it("parses a complete transition map", () => {
    const allowedTransitions = {
      inquiry: ["confirmed"],
      confirmed: ["in_progress"],
      in_progress: ["ready"],
      ready: ["delivered"],
      delivered: [],
    };

    expect(parseWorkflowSettingsInput({ allowedTransitions })).toEqual(
      allowedTransitions,
    );
    expect(DEFAULT_ALLOWED_TRANSITIONS).toEqual(allowedTransitions);
  });

  it("rejects an invalid request body", () => {
    expectInvalidRequest(
      () => parseWorkflowSettingsInput(null),
      "Invalid request body.",
    );
    expectInvalidRequest(
      () => parseWorkflowSettingsInput([]),
      "Invalid request body.",
    );
  });

  it("rejects an invalid workflow shape", () => {
    expectInvalidRequest(
      () => parseWorkflowSettingsInput({}),
      "Invalid workflow transitions.",
    );
    expectInvalidRequest(
      () => parseWorkflowSettingsInput({ allowedTransitions: [] }),
      "Invalid workflow transitions.",
    );
    expectInvalidRequest(
      () =>
        parseWorkflowSettingsInput({
          allowedTransitions: { ...DEFAULT_ALLOWED_TRANSITIONS, ready: null },
        }),
      "Invalid workflow transitions.",
    );
  });

  it("rejects unknown and duplicate targets", () => {
    expectInvalidRequest(
      () =>
        parseWorkflowSettingsInput({
          allowedTransitions: {
            ...DEFAULT_ALLOWED_TRANSITIONS,
            inquiry: ["archived"],
          },
        }),
      "Invalid workflow transitions.",
    );
    expectInvalidRequest(
      () =>
        parseWorkflowSettingsInput({
          allowedTransitions: {
            ...DEFAULT_ALLOWED_TRANSITIONS,
            inquiry: ["confirmed", "confirmed"],
          },
        }),
      "Invalid workflow transitions.",
    );
  });

  it("rejects self-transitions", () => {
    expectInvalidRequest(
      () =>
        parseWorkflowSettingsInput({
          allowedTransitions: {
            ...DEFAULT_ALLOWED_TRANSITIONS,
            confirmed: ["confirmed"],
          },
        }),
      "A job status cannot transition to itself.",
    );
    expectInvalidRequest(
      () =>
        parseWorkflowSettingsInput({
          allowedTransitions: {
            ...DEFAULT_ALLOWED_TRANSITIONS,
            delivered: ["delivered"],
          },
        }),
      "A job status cannot transition to itself.",
    );
  });
});
