export const ROLES = ["owner", "manager", "employee", "customer"] as const;

export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "business.read",
  "business.write",
  "members.read",
  "members.write",
  "customers.read",
  "customers.write",
  "jobs.read",
  "jobs.write",
  "jobs.assign",
  "jobs.reopen",
  "payments.read",
  "payments.write",
  "files.write",
  "audit.read",
  "reports.read",
  "customer.portal",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const rolePermissions: Record<Role, readonly Permission[]> = {
  owner: PERMISSIONS,
  manager: [
    "business.read",
    "business.write",
    "members.read",
    "members.write",
    "customers.read",
    "customers.write",
    "jobs.read",
    "jobs.write",
    "jobs.assign",
    "jobs.reopen",
    "payments.read",
    "payments.write",
    "files.write",
    "audit.read",
    "reports.read",
  ],
  employee: [
    "business.read",
    "customers.read",
    "customers.write",
    "jobs.read",
    "jobs.write",
    "payments.write",
    "files.write",
  ],
  customer: ["customer.portal"],
};

export function hasPermission(role: Role, permission: Permission) {
  return rolePermissions[role].includes(permission);
}

export function isTenantRole(role: Role) {
  return role !== "customer";
}
