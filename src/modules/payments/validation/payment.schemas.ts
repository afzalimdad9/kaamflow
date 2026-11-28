import { z } from "zod";

import { AppError } from "@/lib/errors/app-error";

export const PAYMENT_METHODS = [
  "cash",
  "bank_transfer",
  "easypaisa",
  "jazzcash",
  "other",
] as const;

export const PAYMENT_DIRECTIONS = ["charge", "refund"] as const;

export const paymentInputSchema = z.object({
  amountPaisa: z.number().int().gt(0).max(1_000_000_000),
  method: z.enum(PAYMENT_METHODS),
  direction: z.enum(PAYMENT_DIRECTIONS),
  idempotencyKey: z.string().min(8).max(120),
  note: z.string().max(300).optional(),
});

export const recordPaymentRequestSchema = paymentInputSchema.extend({
  jobId: z.string().min(1).max(200),
});

export const paymentSchema = paymentInputSchema;
export const recordPaymentSchema = recordPaymentRequestSchema;

export type PaymentInput = z.infer<typeof paymentInputSchema>;
export type RecordPaymentInput = z.infer<typeof recordPaymentRequestSchema>;

export function parsePaymentInput(body: unknown): PaymentInput {
  const result = paymentInputSchema.safeParse(body);

  if (!result.success) {
    throw new AppError(
      "INVALID_REQUEST",
      400,
      "Payment amount, method, direction or idempotency key is invalid.",
    );
  }

  return result.data;
}

export function parseRecordPaymentRequest(body: unknown): RecordPaymentInput {
  const result = recordPaymentRequestSchema.safeParse(body);

  if (!result.success) {
    throw new AppError(
      "INVALID_REQUEST",
      400,
      "Job or payment details are invalid.",
    );
  }

  return result.data;
}
