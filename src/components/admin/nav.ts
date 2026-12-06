import type { Permission } from "@/lib/auth/permissions";

export type AdminNavItem = { href: string; label: string; permission: Permission; icon: string };
export type AdminNavGroup = { title: string; items: AdminNavItem[] };

/** Sidebar sections. Items a role can't use are hidden; every page and action also checks on the server. */
export const ADMIN_NAV: AdminNavGroup[] = [
  {
    title: "Sales",
    items: [
      { href: "/admin", label: "Dashboard", permission: "dashboard:view", icon: "home" },
      { href: "/admin/orders", label: "Orders", permission: "orders:read", icon: "orders" },
      { href: "/admin/whatsapp", label: "WhatsApp requests", permission: "whatsapp:manage", icon: "whatsapp" },
      { href: "/admin/customers", label: "Customers", permission: "customers:read", icon: "customers" },
    ],
  },
  {
    title: "Catalogue",
    items: [
      { href: "/admin/products", label: "Products", permission: "products:read", icon: "products" },
      { href: "/admin/inventory", label: "Inventory", permission: "inventory:write", icon: "inventory" },
      { href: "/admin/categories", label: "Categories", permission: "categories:write", icon: "categories" },
      { href: "/admin/collections", label: "Collections", permission: "categories:write", icon: "collections" },
      { href: "/admin/colours", label: "Colours", permission: "products:write", icon: "colours" },
      { href: "/admin/reviews", label: "Reviews", permission: "reviews:moderate", icon: "reviews" },
    ],
  },
  {
    title: "Store",
    items: [
      { href: "/admin/coupons", label: "Coupons", permission: "promotions:write", icon: "coupons" },
      { href: "/admin/delivery", label: "Delivery fees", permission: "delivery:write", icon: "delivery" },
      { href: "/admin/homepage", label: "Homepage banner", permission: "content:write", icon: "homepage" },
      { href: "/admin/settings", label: "Settings", permission: "settings:write", icon: "settings" },
      { href: "/admin/team", label: "Team", permission: "team:manage", icon: "team" },
      { href: "/admin/activity", label: "Activity log", permission: "team:manage", icon: "activity" },
    ],
  },
];
