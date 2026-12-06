import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignOutButton } from "@/components/account/sign-out-button";
import { Container } from "@/components/shared/ui";
import { isTeamMember } from "@/lib/auth/permissions";
import { requireUser, roleOf } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

async function Overview() {
  const session = await requireUser("/account");
  const { user } = session;
  const firstName = user.name.split(" ")[0];
  const tiles = [
    { title: "Orders", body: "Your order history and delivery tracking.", href: "/account/orders", soon: true },
    { title: "Addresses", body: "Saved delivery addresses for faster checkout.", href: "/account/addresses", soon: true },
    { title: "Wishlist", body: "The dresses you've saved for later.", href: "/wishlist", soon: true },
    { title: "Profile", body: "Your name, phone number and password.", href: "/account/profile", soon: true },
  ];
  return (
    <>
      <div className="flex flex-col gap-6 border-b border-line pb-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow text-gold">Your account</p>
          <h1 className="mt-4 text-5xl">Hello, {firstName}.</h1>
          <p className="mt-3 text-sm text-muted">{user.email}</p>
          {!user.emailVerified && (
            <p className="mt-3 text-sm text-burgundy">Please confirm your email — we sent you a link when you registered.</p>
          )}
        </div>
        <div className="flex items-center gap-6">
          {isTeamMember(roleOf(session)) && (
            <Link href="/admin" className="eyebrow border border-burgundy px-4 py-3 text-burgundy hover:bg-burgundy hover:text-ivory">
              Admin dashboard
            </Link>
          )}
          <SignOutButton />
        </div>
      </div>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2">
        {tiles.map((t) => (
          <li key={t.title} className="border border-line bg-white/40 p-7">
            <h2 className="text-2xl">{t.title}</h2>
            <p className="mt-2 text-sm text-muted">{t.body}</p>
            {t.soon && <p className="mt-4 text-xs uppercase tracking-[0.14em] text-gold">Coming soon</p>}
          </li>
        ))}
      </ul>
    </>
  );
}

export default function AccountPage() {
  return (
    <Container className="max-w-4xl py-16 sm:py-20">
      <Suspense fallback={<div className="h-64 animate-pulse bg-beige/50" />}>
        <Overview />
      </Suspense>
    </Container>
  );
}
