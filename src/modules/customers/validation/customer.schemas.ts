import { z } from "zod";

import { AppError } from "@/lib/errors/app-error";

export const createCustomerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(50).optional(),
  email: z.email().max(254).optional(),
  address: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

export const updateCustomerSchema = createCustomerSchema
  .partial()
  .refine(
    (value) => Object.keys(value).length > 0,
    "At least one customer field is required.",
  );

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;

function invalidRequest(error: z.ZodError): AppError {
  const field = error.issues[0]?.path.join(".") || "body";

  return new AppError(
    "INVALID_REQUEST",
    400,
    `Invalid request field: ${field}`,
  );
}

export function parseCreateCustomer(body: unknown): CreateCustomerInput {
  const result = createCustomerSchema.safeParse(body);

  if (!result.success) {
    throw invalidRequest(result.error);
  }

  return result.data;
}

export function parseUpdateCustomer(body: unknown): UpdateCustomerInput {
  const result = updateCustomerSchema.safeParse(body);

  if (!result.success) {
    throw invalidRequest(result.error);
  }

  return result.data;
}
