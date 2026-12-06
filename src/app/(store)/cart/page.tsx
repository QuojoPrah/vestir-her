import { Lock, ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CartLines } from "@/components/cart/cart-lines";
import { ButtonLink, Container } from "@/components/shared/ui";
import { paymentMethods } from "@/config/site";
import { currentCart } from "@/lib/cart/current";
import { formatGHS } from "@/lib/utils";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default function CartPage() {
  return (
    <Container className="py-12 lg:py-16">
      <h1 className="text-5xl text-charcoal sm:text-6xl">Your bag</h1>
      <Suspense fallback={<div className="mt-10 h-64 animate-pulse bg-beige/60" aria-label="Loading your bag" />}>
        <CartContents />
      </Suspense>
    </Container>
  );
}

async function CartContents() {
  const cart = await currentCart();
  if (!cart.lines.length) {
    return (
      <div className="mt-10 flex flex-col items-center border border-line bg-white/40 px-6 py-20 text-center">
        <ShoppingBag className="h-10 w-10 text-gold" strokeWidth={1} />
        <p className="mt-6 font-display text-3xl text-charcoal">Your bag is empty</p>
        <p className="mt-3 max-w-sm text-sm text-muted">Discover elegant dresses for every moment, and add your favourites here.</p>
        <ButtonLink href="/shop" className="mt-8">Shop dresses</ButtonLink>
      </div>
    );
  }

  return (
    <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16">
      <section aria-label="Items in your bag">
        <CartLines lines={cart.lines} />
        <ButtonLink href="/shop" variant="ghost" className="mt-4 px-0">← Continue shopping</ButtonLink>
      </section>

      <aside aria-labelledby="summary-title" className="h-fit border border-line bg-white/50 p-6 sm:p-8 lg:sticky lg:top-28">
        <h2 id="summary-title" className="text-3xl text-charcoal">Summary</h2>
        <dl className="mt-6 space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal ({cart.count} {cart.count === 1 ? "item" : "items"})</dt>
            <dd className="font-medium text-charcoal">{formatGHS(cart.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Delivery</dt>
            <dd className="text-muted">Calculated at checkout</dd>
          </div>
        </dl>
        <div className="mt-6 flex items-baseline justify-between border-t border-line pt-6">
          <span className="eyebrow text-charcoal">Total so far</span>
          <span className="font-display text-3xl text-charcoal">{formatGHS(cart.subtotal)}</span>
        </div>
        {cart.hasIssues && (
          <p role="alert" className="mt-5 border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
            Some items need your attention before you can check out.
          </p>
        )}
        {/* Checkout (Paystack, WhatsApp ordering, delivery) is built in Milestone 5. */}
        <button type="button" disabled className="mt-6 inline-flex min-h-12 w-full cursor-not-allowed items-center justify-center gap-2 bg-burgundy/50 text-[0.72rem] font-medium uppercase tracking-[0.18em] text-ivory">
          <Lock className="h-4 w-4" strokeWidth={1.5} /> Checkout opening soon
        </button>
        <p className="mt-3 text-center text-xs text-muted">Online checkout is not open yet. Your bag is saved.</p>
        <ul className="mt-6 flex flex-wrap justify-center gap-1.5" aria-label="Payment methods we will accept">
          {paymentMethods.map((m) => (
            <li key={m} className="border border-line px-2 py-1 text-[0.62rem] text-muted">{m}</li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
