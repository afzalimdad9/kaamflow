import "server-only";

import { AppError } from "@/lib/errors/app-error";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { hasPermission } from "@/modules/authorization/permissions";
import type { TenantContext } from "@/server/services/membership.service";

const REPORT_QUERY_LIMIT = 500;

export type BusinessReport = {
  customers: number;
  jobs: number;
  revenuePaisa: number;
  refundsPaisa: number;
  outstandingPaisa: number;
  jobsByStatus: Record<string, number>;
};

export async function getBusinessReport(
  ctx: TenantContext,
): Promise<BusinessReport> {
  if (!hasPermission(ctx.membership.role, "reports.read")) {
    throw new AppError("FORBIDDEN", 403, "Access denied.");
  }

  const tenant = getAdminFirestore()
    .collection("businesses")
    .doc(ctx.businessId);
  const [jobsSnapshot, paymentsSnapshot] = await Promise.all([
    tenant.collection("jobs").limit(REPORT_QUERY_LIMIT).get(),
    tenant.collection("paymentEvents").limit(REPORT_QUERY_LIMIT).get(),
  ]);

  let revenuePaisa = 0;
  let refundsPaisa = 0;

  for (const document of paymentsSnapshot.docs) {
    const amountPaisa = Math.abs(Number(document.get("amountPaisa") ?? 0));

    if (document.get("direction") === "refund") {
      refundsPaisa += amountPaisa;
    } else {
      revenuePaisa += amountPaisa;
    }
  }

  const customerIds = new Set<string>();
  const jobsByStatus: Record<string, number> = {};
  let outstandingPaisa = 0;

  for (const document of jobsSnapshot.docs) {
    const customerId = document.get("customerId");

    if (typeof customerId === "string" && customerId.length > 0) {
      customerIds.add(customerId);
    }

    const status = String(document.get("status") ?? "unknown");
    jobsByStatus[status] = (jobsByStatus[status] ?? 0) + 1;

    const balancePaisa = Number(document.get("balancePaisa") ?? 0);

    if (Number.isFinite(balancePaisa) && balancePaisa > 0) {
      outstandingPaisa += balancePaisa;
    }
  }

  return {
    customers: customerIds.size,
    jobs: jobsSnapshot.size,
    revenuePaisa,
    refundsPaisa,
    outstandingPaisa,
    jobsByStatus,
  };
}
