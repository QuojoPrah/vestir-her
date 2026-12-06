import { describe, expect, it } from "vitest";
import { can, isTeamMember, PERMISSIONS } from "@/lib/auth/permissions";

describe("permissions", () => {
  it("gives customers and unknown roles nothing", () => {
    for (const p of PERMISSIONS) {
      expect(can("CUSTOMER", p)).toBe(false);
      expect(can("admin", p)).toBe(false); // case-sensitive: no accidental grants
      expect(can(undefined, p)).toBe(false);
    }
    expect(isTeamMember("CUSTOMER")).toBe(false);
  });

  it("lets staff run daily operations but not settings, refunds or sensitive data", () => {
    expect(can("STAFF", "orders:update")).toBe(true);
    expect(can("STAFF", "whatsapp:manage")).toBe(true);
    expect(can("STAFF", "inventory:write")).toBe(true);
    expect(can("STAFF", "settings:write")).toBe(false);
    expect(can("STAFF", "orders:refund")).toBe(false);
    expect(can("STAFF", "customers:read-sensitive")).toBe(false);
    expect(can("STAFF", "products:write")).toBe(false);
  });

  it("keeps team and store settings for the owner", () => {
    expect(can("ADMIN", "products:write")).toBe(true);
    expect(can("ADMIN", "settings:write")).toBe(false);
    expect(can("ADMIN", "team:manage")).toBe(false);
    for (const p of PERMISSIONS) expect(can("OWNER", p)).toBe(true);
  });
});
