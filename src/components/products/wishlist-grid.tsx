"use client";

import { Heart } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { wishlistProducts } from "@/actions/wishlist";
import { ButtonLink } from "@/components/shared/ui";
import type { ProductSummary } from "@/lib/catalog/types";
import { ProductCard } from "./product-card";
import { useWishlist } from "./wishlist-button";

export function WishlistGrid() {
  const { items, synced } = useWishlist();
  const [products, setProducts] = useState<ProductSummary[] | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const key = items.join(",");

  useEffect(() => {
    let cancelled = false;
    void synced()
      .then((s) => {
        if (!cancelled) setSignedIn(s);
        return wishlistProducts(key ? key.split(",") : []);
      })
      .then((rows) => !cancelled && setProducts(rows))
      .catch(() => !cancelled && setProducts([]));
    return () => {
      cancelled = true;
    };
  }, [key, synced]);

  const note =
    signedIn === false ? (
      <p className="mb-10 text-sm text-muted">
        Saved on this device.{" "}
        <Link
          href="/account/login?next=/wishlist"
          className="text-burgundy underline-offset-4 hover:underline"
        >
          Sign in
        </Link>{" "}
        to keep your wishlist on every device.
      </p>
    ) : signedIn ? (
      <p className="mb-10 text-sm text-muted">Saved to your account.</p>
    ) : (
      <p className="mb-10 h-5" />
    );

  if (products == null) {
    return (
      <>
        {note}
        <div
          className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-4"
          aria-label="Loading your wishlist"
        >
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="aspect-[3/4] animate-pulse bg-beige" />
          ))}
        </div>
      </>
    );
  }

  // Hide items the visitor removed while this page is open.
  const visible = products.filter((p) => items.includes(p.slug));
  if (!visible.length) {
    return (
      <>
        {note}
        <div className="flex flex-col items-center border border-line bg-white/40 px-6 py-20 text-center">
          <Heart className="h-10 w-10 text-gold" strokeWidth={1} />
          <p className="mt-6 font-display text-3xl text-charcoal">
            Nothing saved yet
          </p>
          <p className="mt-3 max-w-sm text-sm text-muted">
            Tap the heart on any dress to save it here.
          </p>
          <ButtonLink href="/shop" className="mt-8">
            Shop dresses
          </ButtonLink>
        </div>
      </>
    );
  }
  return (
    <>
      {note}
      <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
        {visible.map((p) => (
          <li key={p.id}>
            <ProductCard product={p} />
          </li>
        ))}
      </ul>
    </>
  );
}
