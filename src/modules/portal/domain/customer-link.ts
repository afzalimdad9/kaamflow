import "server-only";

export type CustomerLinkStatus = "active" | "revoked";

export type CustomerLink = {
  uid: string;
  businessId: string;
  customerId: string;
  status: CustomerLinkStatus;
};

export type PortalJob = {
  id: string;
  title: string;
  status: string;
  dueDate: string | null;
  pricePaisa: number;
  paidPaisa: number;
  balancePaisa: number;
};
