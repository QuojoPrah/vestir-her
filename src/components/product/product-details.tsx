import { ChevronDown } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { ProductDetail } from "@/lib/catalog/types";

function Item({ title, children, open }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group border-b border-line">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between text-[0.72rem] font-medium uppercase tracking-[0.16em] text-charcoal [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" strokeWidth={1.4} />
      </summary>
      <div className="pb-6 text-[0.95rem] leading-relaxed text-muted">{children}</div>
    </details>
  );
}

function Paragraphs({ text }: { text: string }) {
  return (
    <div className="space-y-3">
      {text.split(/\n{2,}/).map((p, i) => (
        <p key={i} className="whitespace-pre-line">{p}</p>
      ))}
    </div>
  );
}

export function ProductDetails({ product }: { product: ProductDetail }) {
  return (
    <div className="border-t border-line">
      <Item title="Description" open>
        <Paragraphs text={product.description} />
        <p className="mt-4 text-xs text-muted/80">Style code: {product.sku}</p>
      </Item>
      {product.fabricAndCare && (
        <Item title="Fabric & care">
          <Paragraphs text={product.fabricAndCare} />
        </Item>
      )}
      <Item title="Delivery & returns">
        <p>
          We deliver across Ghana and offer pickup in Accra. Delivery options and fees for your area are shown at checkout before you pay. Read our{" "}
          <Link href="/shipping" className="text-burgundy underline-offset-4 hover:underline">delivery information</Link> and{" "}
          <Link href="/returns" className="text-burgundy underline-offset-4 hover:underline">returns policy</Link>.
        </p>
      </Item>
    </div>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <span aria-label={`${rating} out of 5 stars`} className="text-gold">
      {"★".repeat(rating)}
      <span className="text-charcoal/15">{"★".repeat(5 - rating)}</span>
    </span>
  );
}

/** Only approved reviews are shown. There are no seeded or invented reviews. */
export function ProductReviews({ product }: { product: ProductDetail }) {
  return (
    <section id="reviews" aria-labelledby="reviews-title" className="scroll-mt-28">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="reviews-title" className="text-4xl text-charcoal">Reviews</h2>
        {product.averageRating != null && (
          <p className="text-sm text-muted">
            <Stars rating={Math.round(product.averageRating)} /> {product.averageRating.toFixed(1)} out of 5 · {product.reviewCount}{" "}
            {product.reviewCount === 1 ? "review" : "reviews"}
          </p>
        )}
      </div>
      {product.reviews.length ? (
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {product.reviews.map((r) => (
            <li key={r.id} className="py-6">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <Stars rating={r.rating} />
                <span className="font-medium text-charcoal">{r.authorName}</span>
                {r.verified && <span className="text-xs text-success">Verified buyer</span>}
                <time dateTime={r.createdAt} className="text-xs text-muted">
                  {new Date(r.createdAt).toLocaleDateString("en-GH", { day: "numeric", month: "long", year: "numeric" })}
                </time>
              </div>
              {r.title && <p className="mt-3 font-medium text-charcoal">{r.title}</p>}
              <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">{r.body}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 border border-line bg-white/40 px-6 py-8 text-sm leading-relaxed text-muted">
          No reviews yet. Reviews come from customers who have bought this dress, and appear here after a quick check by our team.
        </p>
      )}
    </section>
  );
}
