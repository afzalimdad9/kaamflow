import { describe, expect, it } from "vitest";

import { AppError } from "@/lib/errors/app-error";
import {
  parseCreateJobType,
  parseUpdateJobType,
} from "@/server/services/job-type.service";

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

const validField = {
  key: "garment",
  label: "Garment",
  type: "text",
  required: true,
};

describe("parseCreateJobType", () => {
  it("accepts valid fields and applies defaults", () => {
    expect(
      parseCreateJobType({ name: "Laundry", fields: [validField] }),
    ).toEqual({
      name: "Laundry",
      fields: [validField],
    });
    expect(parseCreateJobType({ name: "Laundry" }).fields).toEqual([]);
  });

  it("rejects duplicate custom field keys", () => {
    expectInvalidRequest(
      () =>
        parseCreateJobType({
          name: "Laundry",
          fields: [validField, { ...validField, label: "Other garment" }],
        }),
      "Duplicate custom field key: garment",
    );
  });

  it("rejects invalid field types", () => {
    expectInvalidRequest(
      () =>
        parseCreateJobType({
          name: "Laundry",
          fields: [{ ...validField, type: "select" }],
        }),
      "Invalid request field: fields.0.type",
    );
  });

  it("rejects invalid field keys and missing labels", () => {
    expectInvalidRequest(
      () =>
        parseCreateJobType({
          name: "Laundry",
          fields: [{ ...validField, key: "1garment" }],
        }),
      "Invalid request field: fields.0.key",
    );
    expectInvalidRequest(
      () =>
        parseCreateJobType({
          name: "Laundry",
          fields: [{ ...validField, label: "  " }],
        }),
      "Invalid request field: fields.0.label",
    );
  });
});

describe("parseUpdateJobType", () => {
  it("accepts a partial update", () => {
    expect(parseUpdateJobType({ active: false })).toEqual({
      fields: [],
      active: false,
    });
  });

  it("returns the empty field list for an empty update", () => {
    expect(parseUpdateJobType({})).toEqual({ fields: [] });
  });

  it("rejects duplicate keys in an update", () => {
    expectInvalidRequest(
      () =>
        parseUpdateJobType({
          fields: [validField, { ...validField, type: "number" }],
        }),
      "Duplicate custom field key: garment",
    );
  });

  it("rejects invalid field types in an update", () => {
    expectInvalidRequest(
      () =>
        parseUpdateJobType({
          fields: [{ ...validField, type: "checkbox" }],
        }),
      "Invalid request field: fields.0.type",
    );
  });
});
