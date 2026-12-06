import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/database/client";
import { demoProducts } from "@/lib/demo-content";
import type { CategoryTileData, HeroBanner, ProductSummary, StorePublicSettings } from "./types";

/** Cache tags — admin mutations call revalidateTag() with these. */
export const TAGS = { catalog: "catalog", content: "content", settings: "settings" } as const;

/** Visible in the storefront: published, not deleted. */
export const visibleProduct = { status: "ACTIVE", deletedAt: null } satisfies Prisma.ProductWhereInput;

export const summarySelect = {
  id: true,
  slug: true,
  name: true,
  price: true,
  salePrice: true,
  isNewArrival: true,
  isDemo: true,
  primaryCategory: { select: { name: true } },
  images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true } },
  variants: {
    where: { isActive: true },
    select: {
      stockOnHand: true,
      stockReserved: true,
      size: { select: { name: true, sortOrder: true } },
      colour: { select: { name: true, hex: true } },
    },
  },
} satisfies Prisma.ProductSelect;

type SummaryRow = Prisma.ProductGetPayload<{ select: typeof summarySelect }>;

const demoBySlug = new Map(demoProducts.map((p) => [p.slug, p]));

export function toSummary(p: SummaryRow): ProductSummary {
  const colours = new Map<string, string>();
  const sizes = new Map<string, number>();
  for (const v of p.variants) {
    colours.set(v.colour.name, v.colour.hex);
    if (v.stockOnHand - v.stockReserved > 0) sizes.set(v.size.name, v.size.sortOrder);
  }
  const image = p.images[0] ? { src: p.images[0].url, alt: p.images[0].alt } : null;
  const demo = p.isDemo && !image ? demoBySlug.get(p.slug) : undefined;
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    categoryName: p.primaryCategory?.name ?? null,
    price: p.price,
    salePrice: p.salePrice,
    colours: [...colours].map(([name, hex]) => ({ name, hex })),
    sizesInStock: [...sizes].sort((a, b) => a[1] - b[1]).map(([n]) => n),
    image,
    isNewArrival: p.isNewArrival,
    soldOut: sizes.size === 0,
    illustration: demo ? { silhouette: demo.silhouette, colour: demo.colours[0].hex } : null,
  };
}

async function productList(where: Prisma.ProductWhereInput, take: number, orderBy: Prisma.ProductOrderByWithRelationInput[]) {
  const rows = await db.product.findMany({ where: { ...visibleProduct, ...where }, orderBy, take, select: summarySelect });
  return rows.map(toSummary);
}

export async function getNewArrivals(take = 4): Promise<ProductSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.catalog);
  return productList({ isNewArrival: true }, take, [{ publishedAt: "desc" }, { createdAt: "desc" }]);
}

export async function getBestSellers(take = 4): Promise<ProductSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.catalog);
  return productList({ isBestSeller: true }, take, [{ publishedAt: "desc" }]);
}

export async function getHomepageCategories(): Promise<CategoryTileData[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.catalog);
  const rows = await db.category.findMany({
    where: { isActive: true, showOnHomepage: true },
    orderBy: { sortOrder: "asc" },
    take: 6,
    select: {
      name: true,
      slug: true,
      description: true,
      imageUrl: true,
      // Fall back to the newest product photo in the category.
      products: {
        where: { product: { ...visibleProduct, images: { some: {} } } },
        take: 1,
        orderBy: { sortOrder: "asc" },
        select: { product: { select: { images: { take: 1, orderBy: { sortOrder: "asc" }, select: { url: true, alt: true } } } } },
      },
    },
  });
  return rows.map((c) => {
    const fallback = c.products[0]?.product.images[0];
    return {
      name: c.name,
      slug: c.slug,
      description: c.description,
      image: c.imageUrl ? { src: c.imageUrl, alt: c.name } : fallback ? { src: fallback.url, alt: fallback.alt } : null,
    };
  });
}

export async function getFeaturedCollection() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.catalog);
  const now = new Date();
  return db.collection.findFirst({
    where: {
      isActive: true,
      isFeatured: true,
      OR: [{ startsAt: null }, { startsAt: { lte: now } }],
      AND: [{ OR: [{ endsAt: null }, { endsAt: { gt: now } }] }],
    },
    orderBy: { sortOrder: "asc" },
    select: { name: true, slug: true, headline: true, description: true, imageUrl: true },
  });
}

export async function getHeroBanner(): Promise<HeroBanner | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.content);
  const b = await db.banner.findFirst({ where: { placement: "HERO", isActive: true }, orderBy: { sortOrder: "asc" } });
  if (!b) return null;
  const [first, second = ""] = b.title.split("|").map((s) => s.trim());
  return {
    eyebrow: b.eyebrow ?? "",
    title: [first, second],
    subtitle: b.subtitle ?? "",
    image: { src: b.imageUrl, alt: b.imageAlt },
    primary: { label: b.ctaLabel ?? "Shop Collection", href: b.ctaHref ?? "/shop" },
    secondary: { label: b.secondaryLabel ?? "Explore New Arrivals", href: b.secondaryHref ?? "/shop?sort=newest" },
  };
}

export async function getPublicSettings(): Promise<StorePublicSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.settings);
  const s = await db.storeSettings.findUnique({ where: { id: "store" } });
  return {
    businessName: s?.businessName ?? "Vestir Her",
    tagline: s?.tagline ?? "Wear the Mood.",
    whatsappNumber: s?.whatsappNumber ?? process.env.WHATSAPP_BUSINESS_NUMBER ?? "",
    whatsappGreeting: s?.whatsappGreeting ?? "Hello Vestir Her, I would like assistance with your dresses.",
    instagramUrl: s?.instagramUrl ?? null,
    announcements: s?.announcements ?? [],
  };
}
