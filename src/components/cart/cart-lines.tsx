"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { removeCartItem, updateCartItem } from "@/actions/cart";
import { DressArt } from "@/components/shared/dress-art";
import type { CartLine } from "@/lib/cart/types";
import { MAX_LINE_QUANTITY } from "@/lib/pricing";
import { cn, formatGHS } from "@/lib/utils";

function Line({ line }: { line: CartLine }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const set = (q: number) =>
    start(async () => {
      setError(null);
      const r = q === 0 ? await removeCartItem(line.id) : await updateCartItem(line.id, q);
      if (!r.ok) setError(r.error);
    });
  const max = Math.min(line.available, MAX_LINE_QUANTITY);
  const href = `/product/${line.productSlug}`;

  return (
    <li className={cn("grid grid-cols-[5.5rem_1fr] gap-4 py-6 transition-opacity sm:grid-cols-[7rem_1fr] sm:gap-6", pending && "opacity-50")} aria-busy={pending}>
      <Link href={href} className="relative block aspect-[3/4] overflow-hidden bg-beige">
        {line.image ? (
          <Image src={line.image.src} alt={line.image.alt} fill sizes="112px" className="object-cover" />
        ) : line.illustration ? (
          <DressArt silhouette={line.illustration.silhouette} colour={line.illustration.colour} label={null} />
        ) : null}
      </Link>
      <div className="flex min-w-0 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-xl leading-tight text-charcoal">
              <Link href={href} className="hover:text-burgundy">{line.productName}</Link>
            </h3>
            <p className="mt-1 flex items-center gap-2 text-sm text-muted">
              <span className="inline-block h-3 w-3 rounded-full ring-1 ring-charcoal/15" style={{ background: line.colourHex }} />
              {line.colour} · Size {line.size}
            </p>
          </div>
          <p className="shrink-0 text-right text-sm">
            <span className={cn("block font-medium", line.issue ? "text-muted line-through" : "text-charcoal")}>{formatGHS(line.lineTotal)}</span>
            {line.quantity > 1 && <span className="block text-xs text-muted">{formatGHS(line.unitPrice)} each</span>}
            {line.compareAtPrice && <s className="block text-xs text-muted">{formatGHS(line.compareAtPrice)}</s>}
          </p>
        </div>

        {line.issue === "unavailable" && (
          <p role="alert" className="mt-3 text-sm text-danger">This item has sold out. Please remove it to continue.</p>
        )}
        {line.issue === "insufficient" && (
          <p role="alert" className="mt-3 text-sm text-danger">
            Only {line.available} left.{" "}
            <button type="button" onClick={() => set(line.available)} className="font-medium underline underline-offset-4">
              Change quantity to {line.available}
            </button>
          </p>
        )}
        {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}

        <div className="mt-auto flex items-center justify-between pt-4">
          {line.issue !== "unavailable" ? (
            <div className="flex items-center border border-charcoal/20" role="group" aria-label={`Quantity of ${line.productName}`}>
              <button type="button" onClick={() => set(line.quantity - 1)} disabled={pending || line.quantity <= 1} className="flex h-10 w-10 items-center justify-center disabled:opacity-30" aria-label="Decrease quantity">
                <Minus className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
              <span className="w-8 text-center text-sm tabular-nums">{line.quantity}</span>
              <button type="button" onClick={() => set(line.quantity + 1)} disabled={pending || line.quantity >= max} className="flex h-10 w-10 items-center justify-center disabled:opacity-30" aria-label="Increase quantity">
                <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>
          ) : (
            <span />
          )}
          <button type="button" onClick={() => set(0)} disabled={pending} className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-danger">
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} /> Remove
          </button>
        </div>
      </div>
    </li>
  );
}

export function CartLines({ lines }: { lines: CartLine[] }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {lines.map((l) => (
        <Line key={l.id} line={l} />
      ))}
    </ul>
  );
}
