import { describe, expect, it } from "vitest";

import { AppError } from "@/lib/errors/app-error";
import { parseSessionCreate } from "@/modules/auth/validation/session.schemas";

describe("parseSessionCreate", () => {
  it("accepts a valid ID token", () => {
    expect(parseSessionCreate({ idToken: "a-valid-id-token" })).toEqual({
      idToken: "a-valid-id-token",
    });
  });

  it("rejects a short ID token", () => {
    let thrown: unknown;

    try {
      parseSessionCreate({ idToken: "x" });
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(AppError);
    expect((thrown as AppError).code).toBe("INVALID_REQUEST");
    expect((thrown as AppError).status).toBe(400);
  });
});
