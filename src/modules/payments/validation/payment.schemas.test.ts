import { describe, expect, it } from "vitest";

import {
  parsePaymentInput,
  parseRecordPaymentRequest,
} from "@/modules/payments/validation/payment.schemas";

describe("payment validation", () => {
  it("accepts a valid charge", () => {
    expect(
      parsePaymentInput({
        amountPaisa: 150000,
        method: "cash",
        direction: "charge",
        idempotencyKey: "job-1-receipt-1",
      }),
    ).toMatchObject({ amountPaisa: 150000 });
  });

  it("rejects fractional paisa", () => {
    expect(() =>
      parsePaymentInput({
        amountPaisa: 10.5,
        method: "cash",
        direction: "charge",
        idempotencyKey: "job-1-receipt-1",
      }),
    ).toThrow("Payment amount");
  });

  it("rejects short idempotency keys", () => {
    expect(() =>
      parsePaymentInput({
        amountPaisa: 100,
        method: "cash",
        direction: "charge",
        idempotencyKey: "short",
      }),
    ).toThrow("idempotency key");
  });

  it("requires a job id for record requests", () => {
    expect(() =>
      parseRecordPaymentRequest({
        amountPaisa: 100,
        method: "cash",
        direction: "charge",
        idempotencyKey: "job-1-receipt-1",
      }),
    ).toThrow("Job or payment details");
  });
});
