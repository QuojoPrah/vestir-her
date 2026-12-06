import Image from "next/image";
import Link from "next/link";
import { DressArt } from "@/components/shared/dress-art";
import type { ProductSummary } from "@/lib/catalog/types";
import { formatGHS } from "@/lib/utils";
import { WishlistButton } from "./wishlist-button";

export function ProductCard({ product, priority = false }: { product: ProductSummary; priority?: boolean }) {
  const href = `/product/${product.slug}`;
  const onSale = product.salePrice != null && product.salePrice < product.price;
  const visibleColours = product.colours.slice(0, 4);

  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-[3/4] overflow-hidden bg-beige">
        <Link href={href} aria-label={product.name} className="absolute inset-0 block">
          {product.image ? (
            <Image
              src={product.image.src}
              alt={product.image.alt}
              fill
              priority={priority}
              sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 48vw"
              className="object-cover transition-transform duration-[1.2s] ease-[var(--ease-luxe)] group-hover:scale-[1.04]"
            />
          ) : product.illustration ? (
            <DressArt
              colour={product.illustration.colour}
              silhouette={product.illustration.silhouette}
              className="transition-transform duration-[1.2s] ease-[var(--ease-luxe)] group-hover:scale-[1.04]"
            />
          ) : (
            <span className="flex h-full items-center justify-center font-display text-lg text-muted">Photo coming soon</span>
          )}
        </Link>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
          {product.soldOut && <span className="bg-charcoal px-2.5 py-1 text-[0.6rem] font-medium uppercase tracking-[0.18em] text-ivory">Sold out</span>}
          {product.isNewArrival && !product.soldOut && <span className="bg-ivory px-2.5 py-1 text-[0.6rem] font-medium uppercase tracking-[0.18em] text-burgundy">New</span>}
          {onSale && <span className="bg-burgundy px-2.5 py-1 text-[0.6rem] font-medium uppercase tracking-[0.18em] text-ivory">Sale</span>}
        </div>
        <WishlistButton slug={product.slug} name={product.name} className="absolute right-2 top-2" />
        <Link
          href={href}
          className="absolute inset-x-3 bottom-3 hidden translate-y-3 items-center justify-center bg-ivory/95 py-3 text-[0.66rem] font-medium uppercase tracking-[0.18em] text-charcoal opacity-0 transition-all duration-500 hover:bg-burgundy hover:text-ivory group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 md:flex"
        >
          Select size
        </Link>
      </div>

      <div className="mt-4 flex flex-1 flex-col">
        {product.categoryName && <p className="text-[0.66rem] uppercase tracking-[0.16em] text-muted">{product.categoryName}</p>}
        <h3 className="mt-1.5 font-display text-[1.3rem] leading-tight text-charcoal">
          <Link href={href} className="hover:text-burgundy">
            {product.name}
          </Link>
        </h3>
        <p className="mt-2 flex items-baseline gap-2 text-sm">
          {onSale ? (
            <>
              <span className="font-medium text-burgundy">{formatGHS(product.salePrice!)}</span>
              <s className="text-muted">{formatGHS(product.price)}</s>
            </>
          ) : (
            <span className="font-medium text-charcoal">{formatGHS(product.price)}</span>
          )}
        </p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <ul className="flex items-center gap-1.5" aria-label="Available colours">
            {visibleColours.map((c) => (
              <li key={c.name} title={c.name} className="h-3.5 w-3.5 rounded-full ring-1 ring-charcoal/15 ring-offset-1 ring-offset-ivory" style={{ background: c.hex }}>
                <span className="sr-only">{c.name}</span>
              </li>
            ))}
          </ul>
          <p className="truncate text-[0.68rem] tracking-wide text-muted">
            {product.soldOut ? "Sold out" : product.sizesInStock.join(" · ")}
          </p>
        </div>
      </div>
    </article>
  );
}
