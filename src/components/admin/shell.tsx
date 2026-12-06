"use client";

import {
  Activity,
  BarChart3,
  FolderTree,
  Home,
  Image as ImageIcon,
  Layers,
  Menu,
  MessageCircle,
  Package,
  Palette,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  Ticket,
  Truck,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { SignOutButton } from "@/components/account/sign-out-button";
import { cn } from "@/lib/utils";
import type { AdminNavGroup } from "./nav";

const ICONS = {
  home: Home,
  orders: ShoppingBag,
  whatsapp: MessageCircle,
  customers: Users,
  products: Package,
  inventory: BarChart3,
  categories: FolderTree,
  collections: Layers,
  colours: Palette,
  reviews: Star,
  coupons: Ticket,
  delivery: Truck,
  homepage: ImageIcon,
  settings: Settings,
  team: ShieldCheck,
  activity: Activity,
} as const;

function NavLinks({ groups, onNavigate }: { groups: AdminNavGroup[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="space-y-7">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="mb-2 px-3 text-[0.62rem] font-medium uppercase tracking-[0.18em] text-ivory/45">{g.title}</p>
          <ul className="space-y-0.5">
            {g.items.map((item) => {
              const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
              const Icon = ICONS[item.icon as keyof typeof ICONS] ?? Home;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn("flex items-center gap-3 px-3 py-2 text-sm transition-colors", active ? "bg-ivory/10 text-ivory" : "text-ivory/70 hover:bg-ivory/5 hover:text-ivory")}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function AdminShell({ groups, user, children }: { groups: AdminNavGroup[]; user: { name: string; role: string }; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const brand = (
    <Link href="/admin" className="font-display text-xl tracking-[0.24em] text-ivory">
      VESTIR HER <span className="ml-1 align-middle font-sans text-[0.58rem] tracking-[0.2em] text-gold-soft">ADMIN</span>
    </Link>
  );
  const footer = (
    <div className="space-y-3 border-t border-ivory/10 pt-5 text-sm">
      <p className="text-ivory/80">
        {user.name}
        <span className="block text-[0.62rem] uppercase tracking-[0.16em] text-gold-soft">{user.role}</span>
      </p>
      <Link href="/" className="block text-ivory/60 hover:text-ivory">View store ↗</Link>
      <SignOutButton className="text-ivory/60 hover:text-ivory" />
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#faf6ef] lg:grid lg:grid-cols-[15.5rem_1fr]">
      <div className="hidden bg-wine lg:block">
        <aside className="sticky top-0 flex h-dvh flex-col gap-8 overflow-y-auto px-4 py-6">
          <div className="px-3">{brand}</div>
          <div className="flex-1">
            <NavLinks groups={groups} />
          </div>
          <div className="px-3">{footer}</div>
        </aside>
      </div>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-wine px-4 lg:hidden">
        {brand}
        <button type="button" onClick={() => setOpen(true)} aria-label="Open admin menu" aria-expanded={open} className="flex h-11 w-11 items-center justify-center text-ivory">
          <Menu className="h-5 w-5" />
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <div className="absolute inset-0 bg-charcoal/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 flex-col gap-6 overflow-y-auto bg-wine px-4 py-5">
            <div className="flex items-center justify-between px-3">
              {brand}
              <button type="button" onClick={() => setOpen(false)} aria-label="Close admin menu" className="flex h-11 w-11 items-center justify-center text-ivory">
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavLinks groups={groups} onNavigate={() => setOpen(false)} />
            <div className="px-3">{footer}</div>
          </div>
        </div>
      )}

      <main id="main" className="min-w-0 px-4 py-8 sm:px-8 lg:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
