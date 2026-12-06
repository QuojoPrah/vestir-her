import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignOutButton } from "@/components/account/sign-out-button";
import { requireTeamPage, roleOf } from "@/lib/auth/session";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · Vestir Her" }, robots: { index: false, follow: false } };

/** Every admin route renders inside this guard; individual pages check finer permissions. */
async function Guard({ children }: { children: React.ReactNode }) {
  const session = await requireTeamPage();
  return (
    <div className="min-h-dvh bg-[#faf6ef]">
      <header className="border-b border-line bg-ivory">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
          <Link href="/admin" className="font-display text-xl tracking-[0.28em] text-burgundy">
            VESTIR HER <span className="ml-2 align-middle font-sans text-[0.6rem] tracking-[0.2em] text-gold">ADMIN</span>
          </Link>
          <div className="flex items-center gap-5 text-sm">
            <span className="hidden text-muted sm:inline">
              {session.user.name} · <span className="text-[0.7rem] uppercase tracking-[0.12em]">{roleOf(session)}</span>
            </span>
            <Link href="/" className="text-muted hover:text-burgundy">View store</Link>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-8">{children}</main>
    </div>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#faf6ef]" />}>
      <Guard>{children}</Guard>
    </Suspense>
  );
}
