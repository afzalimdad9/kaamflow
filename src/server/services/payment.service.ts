import "server-only";

import { FieldValue } from "firebase-admin/firestore";

import { AppError } from "@/lib/errors/app-error";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { hasPermission } from "@/modules/authorization/permissions";
import type { PaymentInput } from "@/modules/payments/validation/payment.schemas";
import type { Pagination } from "@/lib/api/pagination";
import { appendAuditEvent } from "@/server/repositories/audit.repository";
import {
  addPaymentEventToBatch,
  listPaymentEvents,
  listPaymentEventsForJobs,
  paymentEventReference,
  readIdempotencyEventId,
  serializePaymentEvent,
  type PaymentEventView,
} from "@/server/repositories/payment.repository";
import type { TenantContext } from "@/server/services/membership.service";

function jobReference(businessId: string, jobId: string) {
  return getAdminFirestore()
    .collection("businesses")
    .doc(businessId)
    .collection("jobs")
    .doc(jobId);
}

export type RecordPaymentResult = {
  event: PaymentEventView;
  duplicate: boolean;
};

export async function recordPayment(
  ctx: TenantContext,
  jobId: string,
  input: PaymentInput,
): Promise<RecordPaymentResult> {
  if (!hasPermission(ctx.membership.role, "payments.write")) {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }

  const result = await getAdminFirestore().runTransaction(
    async (transaction) => {
      const existingEventId = await readIdempotencyEventId(
        transaction,
        ctx.businessId,
        input.idempotencyKey,
      );

      if (existingEventId) {
        const existingEvent = serializePaymentEvent(
          await transaction.get(
            paymentEventReference(ctx.businessId, existingEventId),
          ),
        );

        if (!existingEvent) {
          throw new AppError(
            "PAYMENT_EVENT_MISSING",
            500,
            "Payment record is unavailable.",
          );
        }

        return { event: existingEvent, duplicate: true };
      }

      const jobReferenceForUpdate = jobReference(ctx.businessId, jobId);
      const jobSnapshot = await transaction.get(jobReferenceForUpdate);

      if (!jobSnapshot.exists) {
        throw new AppError("JOB_NOT_FOUND", 404, "Job not found.");
      }

      if (
        ctx.membership.role === "employee" &&
        jobSnapshot.get("assignedTo") !== ctx.user.uid
      ) {
        throw new AppError("FORBIDDEN", 403, "Access denied.");
      }

      const signedAmountPaisa =
        input.direction === "charge" ? input.amountPaisa : -input.amountPaisa;
      const currentPaidPaisa = Number(jobSnapshot.get("paidPaisa") ?? 0);

      if (
        input.direction === "refund" &&
        input.amountPaisa > currentPaidPaisa
      ) {
        throw new AppError(
          "INSUFFICIENT_PAID_BALANCE",
          400,
          "Refund exceeds the paid balance.",
        );
      }

      const pricePaisa = Number(jobSnapshot.get("pricePaisa") ?? 0);
      const paidPaisa = currentPaidPaisa + signedAmountPaisa;
      const eventId = addPaymentEventToBatch(
        transaction,
        ctx.businessId,
        {
          jobId,
          amountPaisa: input.amountPaisa,
          signedAmountPaisa,
          method: input.method,
          direction: input.direction,
          idempotencyKey: input.idempotencyKey,
          note: input.note,
          actorUid: ctx.user.uid,
        },
        input.idempotencyKey,
      );

      transaction.update(jobReferenceForUpdate, {
        paidPaisa,
        balancePaisa: pricePaisa - paidPaisa,
        updatedAt: FieldValue.serverTimestamp(),
      });

      return {
        event: {
          id: eventId,
          businessId: ctx.businessId,
          jobId,
          amountPaisa: input.amountPaisa,
          signedAmountPaisa,
          method: input.method,
          direction: input.direction,
          idempotencyKey: input.idempotencyKey,
          note: input.note ?? null,
          actorUid: ctx.user.uid,
          createdAt: null,
        },
        duplicate: false,
      };
    },
  );

  await appendAuditEvent({
    businessId: ctx.businessId,
    actorUid: ctx.user.uid,
    action: result.duplicate ? "payment.duplicate_ignored" : "payment.recorded",
    resourceType: "paymentEvent",
    resourceId: result.event.id,
    metadata: {
      jobId,
      amountPaisa: input.amountPaisa,
      direction: input.direction,
      method: input.method,
      idempotencyKey: input.idempotencyKey,
    },
  });

  return result;
}

export async function listPaymentsForContext(
  ctx: TenantContext,
  pagination: Pagination,
): Promise<PaymentEventView[]> {
  const isEmployee = ctx.membership.role === "employee";

  if (!isEmployee && !hasPermission(ctx.membership.role, "payments.read")) {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }

  if (isEmployee && !hasPermission(ctx.membership.role, "payments.write")) {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }

  if (!isEmployee) {
    return listPaymentEvents(ctx.businessId, pagination);
  }

  const assignedJobs = await getAdminFirestore()
    .collection("businesses")
    .doc(ctx.businessId)
    .collection("jobs")
    .where("assignedTo", "==", ctx.user.uid)
    .limit(500)
    .get();

  return listPaymentEventsForJobs(
    ctx.businessId,
    assignedJobs.docs.map((document) => document.id),
    pagination,
  );
}

export const listPayments = listPaymentsForContext;
