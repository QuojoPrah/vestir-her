import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/shell";
import { ADMIN_NAV } from "@/components/admin/nav";
import { can } from "@/lib/auth/permissions";
import { requireTeamPage, roleOf } from "@/lib/auth/session";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · Vestir Her" }, robots: { index: false, follow: false } };

/** Every admin route renders inside this guard; each page and action also checks its own permission. */
async function Guard({ children }: { children: React.ReactNode }) {
  const session = await requireTeamPage();
  const role = roleOf(session);
  const groups = ADMIN_NAV.map((g) => ({ ...g, items: g.items.filter((i) => can(role, i.permission)) })).filter((g) => g.items.length);
  return (
    <AdminShell groups={groups} user={{ name: session.user.name, role: role ?? "" }}>
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#faf6ef]" />}>
      <Guard>{children}</Guard>
    </Suspense>
  );
}
