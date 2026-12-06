import { ArrowRight, Sparkles, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { InstagramIcon } from "@/components/shared/brand-icons";
import { DressArt } from "@/components/shared/dress-art";
import { Reveal } from "@/components/shared/reveal";
import { ButtonLink, Container, GoldRule, SectionHeading } from "@/components/shared/ui";
import { ProductCard } from "@/components/products/product-card";
import { siteConfig } from "@/config/site";
import type { CategoryTileData, ProductSummary } from "@/lib/catalog/types";
import type { Silhouette } from "@/lib/demo-content";

// Placeholder artwork for categories that have no photo yet.
const TILE_ART: { tone: string; silhouette: Silhouette }[] = [
  { tone: "#4b1022", silhouette: "maxi" },
  { tone: "#c6a15b", silhouette: "a-line" },
  { tone: "#6b6168", silhouette: "bodycon" },
  { tone: "#a64b23", silhouette: "wrap" },
  { tone: "#efb3a6", silhouette: "bodycon" },
  { tone: "#b3122e", silhouette: "mini" },
];

/* ------------------------------------------------------------ Categories */

export function ShopByCategory({ categories }: { categories: CategoryTileData[] }) {
  if (categories.length === 0) return null;
  return (
    <section className="py-20 sm:py-28" aria-labelledby="categories-title">
      <Container>
        <SectionHeading
          eyebrow="Shop by category"
          title={<span id="categories-title">Dressed for every moment</span>}
          action={
            <Link href="/shop" className="eyebrow link-underline self-start text-burgundy md:self-auto">
              All dresses
            </Link>
          }
        />
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {categories.map((cat, i) => (
            <li key={cat.slug}>
              <Reveal delay={(i % 3) * 0.08}>
                <Link href={`/categories/${cat.slug}`} className="group relative block aspect-[4/5] overflow-hidden bg-beige sm:aspect-[5/6]">
                  {cat.image ? (
                    <Image src={cat.image.src} alt={cat.image.alt} fill sizes="(min-width:1024px) 31vw, 48vw" className="object-cover transition-transform duration-[1.4s] ease-[var(--ease-luxe)] group-hover:scale-105" />
                  ) : (
                    <DressArt colour={TILE_ART[i % TILE_ART.length].tone} silhouette={TILE_ART[i % TILE_ART.length].silhouette} background="#ede2d3" label={null} className="transition-transform duration-[1.4s] ease-[var(--ease-luxe)] group-hover:scale-105" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-wine/85 via-wine/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4 text-ivory sm:p-7">
                    <h3 className="text-[1.45rem] leading-tight sm:text-[2.1rem]">{cat.name}</h3>
                    <p className="mt-2 hidden max-w-xs text-sm text-ivory/80 sm:block">{cat.description ?? ""}</p>
                    <span className="eyebrow mt-3 inline-flex items-center gap-2 text-gold-soft sm:mt-5">
                      Shop now <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" strokeWidth={1.5} />
                    </span>
                  </div>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------ Product rails */

export function ProductRail({
  id,
  eyebrow,
  title,
  description,
  products,
  viewAllHref,
  tone = "ivory",
}: {
  id: string;
  eyebrow: string;
  title: string;
  description?: string;
  products: ProductSummary[];
  viewAllHref: string;
  tone?: "ivory" | "beige";
}) {
  if (products.length === 0) return null;
  return (
    <section className={tone === "beige" ? "bg-beige/60 py-20 sm:py-28" : "py-20 sm:py-28"} aria-labelledby={`${id}-title`}>
      <Container>
        <SectionHeading
          eyebrow={eyebrow}
          title={<span id={`${id}-title`}>{title}</span>}
          description={description}
          action={
            <ButtonLink href={viewAllHref} variant="secondary" className="self-start md:self-auto">
              View all
            </ButtonLink>
          }
        />
        <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-5 sm:gap-y-12 sm:overflow-visible sm:px-0 lg:grid-cols-4">
          {products.map((p, i) => (
            <li key={p.id} className="w-[68vw] shrink-0 snap-start sm:w-auto">
              <Reveal delay={(i % 4) * 0.07}>
                <ProductCard product={p} priority={false} />
              </Reveal>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------ Brand story */

export function BrandStory({ pillars }: { pillars: { title: string; body: string }[] }) {
  return (
    <section className="relative overflow-hidden bg-burgundy py-24 text-ivory sm:py-32" aria-labelledby="story-title">
      <span aria-hidden className="pointer-events-none absolute -right-24 top-1/2 hidden -translate-y-1/2 select-none font-display text-[22rem] leading-none text-ivory/[0.04] lg:block">
        VH
      </span>
      <Container className="relative grid gap-16 lg:grid-cols-2 lg:gap-24">
        <Reveal>
          <p className="eyebrow text-gold-soft">The Vestir Her difference</p>
          <h2 id="story-title" className="mt-6 text-5xl leading-[1.02] sm:text-6xl">
            Style That Speaks.
            <br />
            <em className="font-normal text-gold-soft">Confidence That Shows.</em>
          </h2>
          <GoldRule className="mt-10" />
          <p className="mt-8 max-w-lg text-[1.02rem] leading-[1.8] text-ivory/80">
            At Vestir Her, we believe every woman deserves to feel beautiful, confident, and effortlessly stylish. From elegant
            evenings to everyday moments, discover outfits that reflect your personality and celebrate your individuality.
          </p>
          <ButtonLink href="/about" variant="light" className="mt-10">
            Our story
          </ButtonLink>
        </Reveal>
        <ul className="grid content-center gap-px bg-ivory/10 sm:grid-cols-2">
          {pillars.map((p, i) => (
            <li key={p.title} className="bg-burgundy p-7 sm:p-9">
              <Reveal delay={i * 0.08}>
                <span className="font-display text-sm text-gold">0{i + 1}</span>
                <h3 className="mt-3 text-[1.7rem] leading-tight">{p.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-ivory/70">{p.body}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------ Featured collection */

export function FeaturedCollection({
  collection,
}: {
  collection: { name: string; slug: string; headline: string | null; description: string | null; imageUrl: string | null } | null;
}) {
  if (!collection) return null;
  const [lead, ...rest] = (collection.headline ?? collection.name).split(" ");
  const last = rest.pop();
  return (
    <section className="py-20 sm:py-28" aria-labelledby="featured-title">
      <Container>
        <div className="grid overflow-hidden bg-wine lg:grid-cols-2">
          <div className="relative grid aspect-[4/5] grid-cols-2 gap-px bg-wine sm:aspect-[16/11] lg:aspect-auto lg:min-h-[38rem]">
            <DressArt colour="#25439a" silhouette="maxi" background="#3a0d1b" />
            <DressArt colour="#b3122e" silhouette="wrap" background="#4b1022" />
          </div>
          <Reveal className="flex flex-col justify-center px-6 py-14 text-ivory sm:px-14 lg:px-16">
            <p className="eyebrow text-gold-soft">Featured collection · {collection.name}</p>
            <h2 id="featured-title" className="mt-6 text-5xl sm:text-6xl">
              {[lead, ...rest].join(" ")} {last && <em className="font-normal text-gold-soft">{last}</em>}
            </h2>
            <p className="mt-6 max-w-md text-[0.98rem] leading-relaxed text-ivory/75">
              {collection.description}
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href={`/collections/${collection.slug}`} className="bg-ivory text-wine hover:bg-gold-soft">
                Shop the collection
              </ButtonLink>
              <ButtonLink href="/collections" variant="light">
                All collections
              </ButtonLink>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------ Occasions */

export function OccasionInspiration({ occasions }: { occasions: { title: string; href: string; tone: string; silhouette: Silhouette }[] }) {
  return (
    <section className="pb-20 sm:pb-28" aria-labelledby="occasion-title">
      <Container>
        <SectionHeading eyebrow="Occasion inspiration" title={<span id="occasion-title">What&apos;s the moment?</span>} align="center" />
        <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0">
          {occasions.map((o) => (
            <li key={o.title} className="w-[42vw] shrink-0 snap-start sm:w-auto">
              <Link href={o.href} className="group block">
                <div className="relative aspect-[3/4] overflow-hidden rounded-t-full bg-beige">
                  <DressArt colour={o.tone} silhouette={o.silhouette} background="#f3ebdf" label={null} className="transition-transform duration-[1.2s] group-hover:scale-105" />
                </div>
                <p className="mt-4 text-center font-display text-xl text-charcoal transition-colors group-hover:text-burgundy">{o.title}</p>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------ Reviews */

export type Review = { id: string; name: string; rating: number; body: string; product: string; date: string };

/** Shows approved, verified-purchase reviews only. No reviews → honest empty state. */
export function CustomerReviews({ reviews }: { reviews: Review[] }) {
  return (
    <section className="border-y border-line bg-ivory py-20 sm:py-24" aria-labelledby="reviews-title">
      <Container>
        <SectionHeading eyebrow="Customer love" title={<span id="reviews-title">In their words</span>} align="center" />
        {reviews.length === 0 ? (
          <div className="mx-auto max-w-xl text-center">
            <Sparkles className="mx-auto h-6 w-6 text-gold" strokeWidth={1.3} />
            <p className="mt-5 font-display text-2xl text-charcoal">Reviews from verified customers will appear here.</p>
            <p className="mt-3 text-sm text-muted">Bought from us? You&apos;ll be invited to review your dress once it&apos;s delivered.</p>
          </div>
        ) : (
          <ul className="grid gap-5 md:grid-cols-3">
            {reviews.map((r) => (
              <li key={r.id} className="border border-line bg-white/50 p-8">
                <div className="flex gap-0.5 text-gold" aria-label={`${r.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star key={i} className={i < r.rating ? "h-4 w-4 fill-gold" : "h-4 w-4"} strokeWidth={1.2} />
                  ))}
                </div>
                <blockquote className="mt-5 font-display text-xl leading-snug text-charcoal">“{r.body}”</blockquote>
                <p className="mt-6 text-sm font-medium text-charcoal">{r.name}</p>
                <p className="text-xs text-muted">
                  {r.product} · {r.date}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------ Instagram */

export function InstagramGallery() {
  const tiles: { colour: string; silhouette: Silhouette; bg: string }[] = [
    { colour: "#1d1b1c", silhouette: "maxi", bg: "#ede2d3" },
    { colour: "#b9cf3a", silhouette: "bodycon", bg: "#f3ebdf" },
    { colour: "#d98a9a", silhouette: "a-line", bg: "#e8dccb" },
    { colour: "#a64b23", silhouette: "wrap", bg: "#f3ebdf" },
  ];
  return (
    <section className="py-20 sm:py-28" aria-labelledby="ig-title">
      <Container>
        <SectionHeading
          eyebrow={siteConfig.instagram.handle}
          title={<span id="ig-title">Stay in Style with Vestir Her.</span>}
          action={
            <ButtonLink href={siteConfig.instagram.url} target="_blank" rel="noopener noreferrer" variant="secondary" className="self-start md:self-auto">
              <InstagramIcon className="h-4 w-4" /> Follow us
            </ButtonLink>
          }
        />
        <ul className="grid grid-cols-3 gap-1.5 sm:gap-3 lg:grid-cols-4">
          <li className="relative col-span-2 row-span-2 aspect-square overflow-hidden">
            <a href={siteConfig.instagram.url} target="_blank" rel="noopener noreferrer" className="group block h-full" aria-label="View on Instagram">
              <Image src="/images/demo/blush-ruched-midi.jpg" alt="Blush ruched midi dress on a dress form" fill sizes="(min-width:1024px) 33vw, 66vw" className="object-cover transition-transform duration-1000 group-hover:scale-105" />
            </a>
          </li>
          {tiles.map((t, i) => (
            <li key={i} className={i > 1 ? "relative aspect-square overflow-hidden max-lg:hidden" : "relative aspect-square overflow-hidden"}>
              <a href={siteConfig.instagram.url} target="_blank" rel="noopener noreferrer" className="group block h-full" aria-label="View on Instagram">
                <DressArt colour={t.colour} silhouette={t.silhouette} background={t.bg} label={null} className="transition-transform duration-1000 group-hover:scale-105" />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-muted">Gallery images are illustrations until real posts are added from the admin dashboard.</p>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------ Service strip */

export function ServiceStrip() {
  const items = [
    { title: "Nationwide delivery", body: "From Accra to every region of Ghana." },
    { title: "Mobile Money & cards", body: "MTN MoMo, Telecel Cash, AT Money, Visa, Mastercard." },
    { title: "Help on WhatsApp", body: "Sizing and styling advice from our team." },
  ];
  return (
    <section className="border-y border-line bg-ivory" aria-label="Why shop with us">
      <Container>
        <ul className="grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {items.map((it) => (
            <li key={it.title} className="px-2 py-6 text-center sm:px-8 sm:py-8">
              <p className="font-display text-xl text-charcoal">{it.title}</p>
              <p className="mt-1 text-xs text-muted">{it.body}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
