"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Minus, Plus, Ruler, Truck, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { addToCart } from "@/actions/cart";
import { WhatsAppIcon } from "@/components/shared/brand-icons";
import { DressArt } from "@/components/shared/dress-art";
import { Button } from "@/components/shared/ui";
import { WishlistButton } from "@/components/products/wishlist-button";
import type { ProductDetail } from "@/lib/catalog/types";
import { MAX_LINE_QUANTITY } from "@/lib/pricing";
import { cn, formatGHS, whatsappUrl } from "@/lib/utils";

type Props = {
  product: ProductDetail;
  whatsapp: { number: string };
  productUrl: string;
  sizeGuide: ReactNode;
};

export function ProductView({ product, whatsapp, productUrl, sizeGuide }: Props) {
  const inStockColour = product.colours.find((c) => product.variants.some((v) => v.colour === c.name && v.available > 0));
  const [colour, setColour] = useState(inStockColour?.name ?? product.colours[0]?.name ?? "");
  const [size, setSize] = useState<string | null>(product.sizes.length === 1 ? product.sizes[0] : null);
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [guideOpen, setGuideOpen] = useState(false);

  const variantFor = (c: string, s: string | null) => product.variants.find((v) => v.colour === c && v.size === s);
  const variant = variantFor(colour, size);
  const soldOut = !product.variants.some((v) => v.available > 0);
  const maxQty = Math.max(1, Math.min(variant?.available ?? 1, MAX_LINE_QUANTITY));
  const price = variant?.price ?? product.salePrice ?? product.price;
  const compareAt = price < product.price ? product.price : null;

  function chooseColour(name: string) {
    setColour(name);
    setMessage(null);
    // Keep the size if it exists in the new colour; otherwise ask again.
    if (size && !product.variants.some((v) => v.colour === name && v.size === size && v.available > 0)) setSize(null);
    setQuantity(1);
  }

  function add() {
    if (!variant) return setMessage({ tone: "error", text: "Please choose your size." });
    setMessage(null);
    start(async () => {
      const result = await addToCart(variant.id, quantity);
      setMessage(result.ok ? { tone: "success", text: `Added to your bag · ${colour}, size ${variant.size}` } : { tone: "error", text: result.error });
      if (result.ok) setQuantity(1);
    });
  }

  const waMessage = [
    `Hello Vestir Her, I'm interested in the ${product.name}`,
    colour && `in ${colour}`,
    size && `size ${size}`,
  ]
    .filter(Boolean)
    .join(", ")
    .concat(`. Is it available?\n${productUrl}`);

  const stockNote = !size
    ? null
    : !variant || variant.available === 0
      ? { tone: "text-danger", text: "Sold out in this size" }
      : variant.lowStock
        ? { tone: "text-burgundy", text: `Only ${variant.available} left in this size` }
        : { tone: "text-success", text: "In stock" };

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
      <Gallery product={product} colour={colour} />

      <div className="lg:sticky lg:top-28 lg:self-start">
        {product.category && (
          <Link href={`/categories/${product.category.slug}`} className="eyebrow text-burgundy hover:text-wine">
            {product.category.name}
          </Link>
        )}
        <h1 className="mt-3 text-4xl leading-tight text-charcoal sm:text-5xl">{product.name}</h1>
        <p className="mt-4 flex items-baseline gap-3 text-xl" aria-live="polite">
          <span className={cn("font-medium", compareAt ? "text-burgundy" : "text-charcoal")}>{formatGHS(price)}</span>
          {compareAt && (
            <>
              <s className="text-base text-muted">{formatGHS(compareAt)}</s>
              <span className="bg-burgundy px-2 py-0.5 text-[0.6rem] font-medium uppercase tracking-[0.16em] text-ivory">Sale</span>
            </>
          )}
        </p>
        {product.averageRating != null && (
          <a href="#reviews" className="mt-2 inline-block text-sm text-muted hover:text-burgundy">
            {"★".repeat(Math.round(product.averageRating))}
            <span className="text-charcoal/20">{"★".repeat(5 - Math.round(product.averageRating))}</span> {product.averageRating.toFixed(1)} · {product.reviewCount}{" "}
            {product.reviewCount === 1 ? "review" : "reviews"}
          </a>
        )}
        {product.shortDescription && <p className="mt-5 text-[0.95rem] leading-relaxed text-muted">{product.shortDescription}</p>}

        {/* Colour */}
        <fieldset className="mt-8">
          <legend className="text-[0.7rem] font-medium uppercase tracking-[0.16em] text-charcoal">
            Colour:{" "}<span className="font-normal normal-case tracking-normal text-muted">{colour}</span>
          </legend>
          <div className="mt-3 flex flex-wrap gap-3">
            {product.colours.map((c) => {
              const any = product.variants.some((v) => v.colour === c.name && v.available > 0);
              return (
                <label key={c.name} className="relative cursor-pointer" title={any ? c.name : `${c.name} (sold out)`}>
                  <input type="radio" name="colour" value={c.name} checked={colour === c.name} onChange={() => chooseColour(c.name)} className="peer sr-only" />
                  <span
                    className="block h-9 w-9 rounded-full ring-1 ring-charcoal/15 ring-offset-[3px] ring-offset-ivory transition-shadow peer-checked:ring-2 peer-checked:ring-burgundy peer-focus-visible:ring-2 peer-focus-visible:ring-burgundy/50"
                    style={{ background: c.hex }}
                  />
                  {!any && <span aria-hidden className="absolute left-1/2 top-1/2 h-px w-10 -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-charcoal/60" />}
                  <span className="sr-only">{any ? c.name : `${c.name}, sold out`}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Size */}
        <fieldset className="mt-7">
          <div className="flex items-center justify-between">
            <legend className="text-[0.7rem] font-medium uppercase tracking-[0.16em] text-charcoal">
              Size{size ? ": " : ""}
              {size && <span className="font-normal normal-case tracking-normal text-muted">{size}</span>}
            </legend>
            <button type="button" onClick={() => setGuideOpen(true)} className="inline-flex items-center gap-1.5 text-xs text-burgundy underline-offset-4 hover:underline">
              <Ruler className="h-3.5 w-3.5" strokeWidth={1.5} /> Size guide
            </button>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
            {product.sizes.map((s) => {
              const v = variantFor(colour, s);
              const out = !v || v.available === 0;
              return (
                <label key={s} className={cn("relative", out ? "cursor-not-allowed" : "cursor-pointer")}>
                  <input
                    type="radio"
                    name="size"
                    value={s}
                    checked={size === s}
                    disabled={out}
                    onChange={() => {
                      setSize(s);
                      setQuantity(1);
                      setMessage(null);
                    }}
                    className="peer sr-only"
                  />
                  <span
                    className={cn(
                      "flex min-h-12 items-center justify-center border text-sm transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-burgundy/40",
                      out
                        ? "border-charcoal/10 text-charcoal/30 line-through"
                        : "border-charcoal/25 text-charcoal hover:border-charcoal peer-checked:border-burgundy peer-checked:bg-burgundy peer-checked:text-ivory",
                    )}
                  >
                    {s}
                  </span>
                  {out && <span className="sr-only"> (sold out)</span>}
                </label>
              );
            })}
          </div>
          {product.sizingNote && <p className="mt-3 text-xs leading-relaxed text-muted">{product.sizingNote}</p>}
          {stockNote && <p className={cn("mt-3 text-sm", stockNote.tone)}>{stockNote.text}</p>}
        </fieldset>

        {/* Quantity + add */}
        <div className="mt-7 flex gap-3">
          <div className="flex min-h-12 items-center border border-charcoal/25" role="group" aria-label="Quantity">
            <button type="button" className="flex h-12 w-11 items-center justify-center disabled:opacity-30" onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity <= 1} aria-label="Decrease quantity">
              <Minus className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
            <span className="w-8 text-center text-sm tabular-nums" aria-live="polite">{quantity}</span>
            <button type="button" className="flex h-12 w-11 items-center justify-center disabled:opacity-30" onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))} disabled={!variant || quantity >= maxQty} aria-label="Increase quantity">
              <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          </div>
          <Button type="button" onClick={add} disabled={pending || soldOut || (variant != null && variant.available === 0)} className="flex-1">
            {soldOut ? "Sold out" : pending ? "Adding…" : "Add to bag"}
          </Button>
          <WishlistButton slug={product.slug} name={product.name} className="h-12 w-12 rounded-none border border-charcoal/25 bg-transparent" />
        </div>

        <AnimatePresence>
          {message && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role={message.tone === "error" ? "alert" : "status"}
              className={cn("mt-4 flex items-start justify-between gap-3 border px-4 py-3 text-sm", message.tone === "error" ? "border-danger/30 bg-danger/5 text-danger" : "border-success/30 bg-success/5 text-success")}
            >
              <span className="flex items-start gap-2">
                {message.tone === "success" && <Check className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />}
                {message.text}
              </span>
              {message.tone === "success" && (
                <Link href="/cart" className="shrink-0 font-medium text-burgundy underline underline-offset-4">
                  View bag
                </Link>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <a
          href={whatsappUrl(whatsapp.number, waMessage)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex min-h-12 items-center justify-center gap-2 border border-[#1f7a4d]/40 text-[0.72rem] font-medium uppercase tracking-[0.16em] text-[#1f7a4d] transition-colors hover:bg-[#1f7a4d] hover:text-white"
        >
          <WhatsAppIcon className="h-5 w-5" /> Ask about this dress on WhatsApp
        </a>

        <p className="mt-6 flex items-start gap-3 border-t border-line pt-6 text-sm leading-relaxed text-muted">
          <Truck className="mt-0.5 h-4 w-4 shrink-0 text-gold" strokeWidth={1.5} />
          <span>
            Delivery across Ghana, or pick up in Accra. Your delivery fee is shown at checkout. <Link href="/shipping" className="text-burgundy underline-offset-4 hover:underline">Delivery details</Link>
          </span>
        </p>
      </div>

      <SizeGuideDialog open={guideOpen} onClose={() => setGuideOpen(false)}>
        {sizeGuide}
      </SizeGuideDialog>
    </div>
  );
}

function Gallery({ product, colour }: { product: ProductDetail; colour: string }) {
  // Photos of the selected colour first, then the rest.
  const images = useMemo(() => {
    const mine = product.images.filter((i) => i.colour === colour);
    return mine.length ? [...mine, ...product.images.filter((i) => i.colour !== colour)] : product.images;
  }, [product.images, colour]);
  const [active, setActive] = useState(0);
  const [lastColour, setLastColour] = useState(colour);
  if (lastColour !== colour) {
    setLastColour(colour);
    setActive(0);
  }
  const scroller = useRef<HTMLDivElement>(null);
  const colourHex = product.colours.find((c) => c.name === colour)?.hex ?? product.illustration?.colour;

  if (!images.length) {
    return (
      <div className="relative aspect-[3/4] overflow-hidden bg-beige">
        {product.illustration && colourHex ? (
          <DressArt silhouette={product.illustration.silhouette} colour={colourHex} />
        ) : (
          <span className="flex h-full items-center justify-center font-display text-xl text-muted">Photo coming soon</span>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col-reverse gap-3 lg:flex-row">
      {images.length > 1 && (
        <ul className="hidden gap-3 lg:flex lg:w-20 lg:flex-col" aria-label="Product photos">
          {images.map((img, i) => (
            <li key={img.src}>
              <button
                type="button"
                onClick={() => {
                  setActive(i);
                  scroller.current?.children[i]?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" });
                }}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === active}
                className={cn("relative block aspect-[3/4] w-full overflow-hidden bg-beige ring-offset-2 ring-offset-ivory", i === active && "ring-1 ring-burgundy")}
              >
                <Image src={img.src} alt="" fill sizes="80px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="relative flex-1">
        <div
          ref={scroller}
          onScroll={(e) => {
            const el = e.currentTarget;
            setActive(Math.round(el.scrollLeft / el.clientWidth));
          }}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
        >
          {images.map((img, i) => (
            <div key={img.src} className="relative aspect-[3/4] w-full shrink-0 snap-start bg-beige">
              <Image src={img.src} alt={img.alt} fill priority={i === 0} sizes="(min-width: 1024px) 50vw, 100vw" quality={85} className="object-cover" />
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5 lg:hidden" aria-hidden>
            {images.map((img, i) => (
              <span key={img.src} className={cn("h-1.5 rounded-full transition-all", i === active ? "w-5 bg-ivory" : "w-1.5 bg-ivory/60")} />
            ))}
          </div>
        )}
        {product.isNewArrival && <span className="absolute left-4 top-4 bg-ivory px-2.5 py-1 text-[0.6rem] font-medium uppercase tracking-[0.18em] text-burgundy">New</span>}
      </div>
    </div>
  );
}

function SizeGuideDialog({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-labelledby="size-guide-title" onKeyDown={(e) => e.key === "Escape" && onClose()}>
          <motion.div className="absolute inset-0 bg-charcoal/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative max-h-[88vh] w-full max-w-xl overflow-y-auto bg-ivory p-6 sm:p-10"
          >
            <div className="mb-6 flex items-start justify-between">
              <h2 id="size-guide-title" className="text-3xl text-charcoal">Size guide</h2>
              <button type="button" onClick={onClose} autoFocus className="-mr-2 -mt-2 inline-flex h-11 w-11 items-center justify-center" aria-label="Close size guide">
                <X className="h-5 w-5" strokeWidth={1.4} />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
