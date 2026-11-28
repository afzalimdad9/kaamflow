import { describe, expect, it } from "vitest";

import {
  hasPermission,
  isTenantRole,
  PERMISSIONS,
  type Role,
} from "@/modules/authorization/permissions";

describe("role permissions", () => {
  it("grants every permission to owners", () => {
    for (const permission of PERMISSIONS) {
      expect(hasPermission("owner", permission)).toBe(true);
    }
  });

  it("denies employee management to employees", () => {
    expect(hasPermission("employee", "members.write")).toBe(false);
    expect(hasPermission("employee", "jobs.write")).toBe(true);
  });

  it("scopes customers to the portal role", () => {
    expect(hasPermission("customer", "customer.portal")).toBe(true);
    expect(hasPermission("customer", "jobs.read")).toBe(false);
  });

  it("separates tenant and customer roles", () => {
    const roles: Role[] = ["owner", "manager", "employee", "customer"];

    expect(roles.filter((role) => isTenantRole(role))).toEqual([
      "owner",
      "manager",
      "employee",
    ]);
  });
});
