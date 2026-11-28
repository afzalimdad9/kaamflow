import { AppError } from "@/lib/errors/app-error";
import type {
  CustomFieldType,
  CustomFieldValue,
  CustomFields,
  JobTypeFieldDefinition,
} from "@/modules/jobs/types";

function isValidDateString(value: string) {
  return !Number.isNaN(Date.parse(value));
}

function matchesType(value: CustomFieldValue, type: CustomFieldType) {
  switch (type) {
    case "text":
      return typeof value === "string";
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "boolean":
      return typeof value === "boolean";
    case "date":
      return typeof value === "string" && isValidDateString(value);
  }
}

export function validateCustomFields(
  customFields: CustomFields,
  fields: readonly JobTypeFieldDefinition[],
) {
  if (
    !customFields ||
    typeof customFields !== "object" ||
    Array.isArray(customFields)
  ) {
    throw new AppError(
      "INVALID_REQUEST",
      400,
      "Custom fields must be an object.",
    );
  }

  const allowedKeys = new Set(fields.map((field) => field.key));

  for (const key of Object.keys(customFields)) {
    if (!allowedKeys.has(key)) {
      throw new AppError(
        "INVALID_REQUEST",
        400,
        `Unknown custom field: ${key}`,
      );
    }
  }

  for (const field of fields) {
    const value = customFields[field.key];

    if (value === undefined) {
      if (field.required) {
        throw new AppError(
          "INVALID_REQUEST",
          400,
          `Missing required custom field: ${field.key}`,
        );
      }

      continue;
    }

    if (!matchesType(value, field.type)) {
      throw new AppError(
        "INVALID_REQUEST",
        400,
        `Invalid custom field type: ${field.key}`,
      );
    }
  }
}
