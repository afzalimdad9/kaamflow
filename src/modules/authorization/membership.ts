import type { Role } from "@/modules/authorization/permissions";

export type Membership = {
  businessId: string;
  uid: string;
  role: Role;
  status: "active" | "suspended";
};
