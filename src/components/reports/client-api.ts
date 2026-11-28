"use client";

export type ApiEnvelope<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string } };

export type BusinessReport = {
  customers: number;
  jobs: number;
  revenuePaisa: number;
  refundsPaisa: number;
  outstandingPaisa: number;
  jobsByStatus: Record<string, number>;
};

export async function fetchBusinessReport(
  businessId: string,
): Promise<BusinessReport> {
  const path = `/api/v1/businesses/${encodeURIComponent(businessId)}/reports`;
  const response = await fetch(path, {
    credentials: "include",
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  const payload = (await response.json()) as ApiEnvelope<BusinessReport>;

  if (!response.ok || !payload.success) {
    throw new Error(
      payload.success ? "Request failed." : payload.error.message,
    );
  }

  return payload.data;
}

export function formatPaisa(paisa: number): string {
  return `PKR ${(paisa / 100).toFixed(2)}`;
}
