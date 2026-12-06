/**
 * Role-based access control. Every admin page, server action and route
 * handler checks one of these permissions on the server — hiding a button
 * in the UI is never the security boundary.
 *
 *   OWNER  – everything, including team roles and payment/store settings
 *   ADMIN  – runs the shop: catalogue, orders, customers, promotions, content
 *   STAFF  – daily operations: orders, WhatsApp requests, stock; no customer
 *            exports, refunds, pricing rules or settings
 *   CUSTOMER – no admin access
 */
export const ROLES = ["CUSTOMER", "STAFF", "ADMIN", "OWNER"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "dashboard:view",
  "products:read",
  "products:write",
  "categories:write",
  "inventory:write",
  "orders:read",
  "orders:update",
  "orders:refund",
  "whatsapp:manage",
  "customers:read",
  "customers:read-sensitive", // full contact details, notes, export
  "reviews:moderate",
  "promotions:write",
  "content:write",
  "delivery:write",
  "settings:write",
  "team:manage",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const STAFF: Permission[] = [
  "dashboard:view",
  "products:read",
  "inventory:write",
  "orders:read",
  "orders:update",
  "whatsapp:manage",
  "customers:read",
  "reviews:moderate",
];

const ADMIN: Permission[] = [
  ...STAFF,
  "products:write",
  "categories:write",
  "orders:refund",
  "customers:read-sensitive",
  "promotions:write",
  "content:write",
  "delivery:write",
];

const GRANTS: Record<Role, ReadonlySet<Permission>> = {
  CUSTOMER: new Set(),
  STAFF: new Set(STAFF),
  ADMIN: new Set(ADMIN),
  OWNER: new Set(PERMISSIONS),
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function can(role: unknown, permission: Permission): boolean {
  return isRole(role) && GRANTS[role].has(permission);
}

/** Anyone allowed into /admin at all. */
export function isTeamMember(role: unknown): boolean {
  return can(role, "dashboard:view");
}
