import { describe, expect, it } from "vitest";

import { validateCustomFields } from "@/modules/jobs/validation/custom-fields";
import type { JobTypeFieldDefinition } from "@/modules/jobs/types";

const fields: readonly JobTypeFieldDefinition[] = [
  { key: "garment", label: "Garment", type: "text", required: true },
  { key: "quantity", label: "Quantity", type: "number", required: false },
  { key: "rush", label: "Rush", type: "boolean", required: false },
];

describe("validateCustomFields", () => {
  it("accepts valid fields", () => {
    expect(() =>
      validateCustomFields(
        { garment: "Shirt", quantity: 2, rush: true },
        fields,
      ),
    ).not.toThrow();
  });

  it("rejects missing required fields", () => {
    expect(() => validateCustomFields({}, fields)).toThrow(
      "Missing required custom field: garment",
    );
  });

  it("rejects unknown fields", () => {
    expect(() =>
      validateCustomFields({ garment: "Shirt", extra: "value" }, fields),
    ).toThrow("Unknown custom field: extra");
  });

  it("rejects incorrect types", () => {
    expect(() =>
      validateCustomFields({ garment: "Shirt", quantity: "two" }, fields),
    ).toThrow("Invalid custom field type: quantity");
  });
});
