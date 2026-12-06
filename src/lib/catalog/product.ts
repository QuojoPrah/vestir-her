import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/database/client";
import { demoProducts } from "@/lib/demo-content";
import { available, unitPrice } from "@/lib/pricing";
import { slugify } from "@/lib/validation/common";
import { summarySelect, TAGS, toSummary, visibleProduct } from "./queries";
import type { ProductDetail, SizeChartRow } from "./types";

const demoBySlug = new Map(demoProducts.map((p) => [p.slug, p]));

export async function getProduct(slug: string): Promise<ProductDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.catalog, `product:${slug}`);

  const p = await db.product.findFirst({
    where: { slug, ...visibleProduct },
    select: {
      id: true,
      slug: true,
      sku: true,
      name: true,
      shortDescription: true,
      description: true,
      price: true,
      salePrice: true,
      isNewArrival: true,
      isDemo: true,
      sizingNote: true,
      fabricAndCare: true,
      seoTitle: true,
      seoDescription: true,
      primaryCategoryId: true,
      primaryCategory: { select: { name: true, slug: true } },
      images: { orderBy: { sortOrder: "asc" }, select: { url: true, alt: true, width: true, height: true, colour: { select: { name: true } } } },
      variants: {
        where: { isActive: true },
        select: {
          id: true,
          sku: true,
          priceOverride: true,
          stockOnHand: true,
          stockReserved: true,
          lowStockThreshold: true,
          size: { select: { name: true, sortOrder: true } },
          colour: { select: { name: true, hex: true } },
        },
      },
      reviews: {
        where: { status: "APPROVED" },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: { id: true, authorName: true, rating: true, title: true, body: true, createdAt: true, orderItemId: true },
      },
      _count: { select: { reviews: { where: { status: "APPROVED" } } } },
    },
  });
  if (!p) return null;

  const ratingAgg = p._count.reviews
    ? await db.review.aggregate({ where: { productId: p.id, status: "APPROVED" }, _avg: { rating: true } })
    : null;

  const colours = new Map<string, { name: string; hex: string; slug: string }>();
  const sizes = new Map<string, number>();
  for (const v of p.variants) {
    colours.set(v.colour.name, { name: v.colour.name, hex: v.colour.hex, slug: slugify(v.colour.name) });
    sizes.set(v.size.name, v.size.sortOrder);
  }
  const demo = p.isDemo && p.images.length === 0 ? demoBySlug.get(p.slug) : undefined;

  return {
    id: p.id,
    slug: p.slug,
    sku: p.sku,
    name: p.name,
    shortDescription: p.shortDescription,
    description: p.description,
    price: p.price,
    salePrice: p.salePrice != null && p.salePrice < p.price ? p.salePrice : null,
    isNewArrival: p.isNewArrival,
    sizingNote: p.sizingNote,
    fabricAndCare: p.fabricAndCare,
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    category: p.primaryCategory,
    images: p.images.map((i) => ({ src: i.url, alt: i.alt, width: i.width, height: i.height, colour: i.colour?.name ?? null })),
    illustration: demo ? { silhouette: demo.silhouette, colour: demo.colours[0].hex } : null,
    colours: [...colours.values()],
    sizes: [...sizes].sort((a, b) => a[1] - b[1]).map(([name]) => name),
    variants: p.variants.map((v) => {
      const qty = available(v);
      return {
        id: v.id,
        sku: v.sku,
        size: v.size.name,
        colour: v.colour.name,
        price: unitPrice(p, v),
        available: qty,
        // Exact counts are only shown when low, so competitors can't read stock levels.
        lowStock: qty > 0 && qty <= v.lowStockThreshold,
      };
    }),
    reviews: p.reviews.map(({ orderItemId, createdAt, ...r }) => ({ ...r, verified: orderItemId != null, createdAt: createdAt.toISOString() })),
    reviewCount: p._count.reviews,
    averageRating: ratingAgg?._avg.rating ?? null,
    primaryCategoryId: p.primaryCategoryId,
  };
}

/** Same primary category first, then anything else, excluding the product itself. */
export async function getRelatedProducts(productId: string, categoryId: string | null, take = 4) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.catalog);
  const same = categoryId
    ? await db.product.findMany({
        where: { ...visibleProduct, primaryCategoryId: categoryId, id: { not: productId } },
        orderBy: [{ isBestSeller: "desc" }, { publishedAt: "desc" }],
        take,
        select: summarySelect,
      })
    : [];
  const rest =
    same.length < take
      ? await db.product.findMany({
          where: { ...visibleProduct, id: { notIn: [productId, ...same.map((s) => s.id)] } },
          orderBy: [{ isBestSeller: "desc" }, { publishedAt: "desc" }],
          take: take - same.length,
          select: summarySelect,
        })
      : [];
  return [...same, ...rest].map(toSummary);
}

export async function getSizeChart(): Promise<SizeChartRow[]> {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.catalog);
  const rows = await db.size.findMany({ orderBy: { sortOrder: "asc" } });
  return rows.map((s) => ({
    name: s.name,
    bust: [s.bustMinCm, s.bustMaxCm],
    waist: [s.waistMinCm, s.waistMaxCm],
    hips: [s.hipsMinCm, s.hipsMaxCm],
  }));
}

/** Card data for a list of slugs, in the given order (used by the wishlist). */
export async function getSummariesBySlug(slugs: string[]) {
  const rows = await db.product.findMany({ where: { ...visibleProduct, slug: { in: slugs.slice(0, 100) } }, select: summarySelect });
  const bySlug = new Map(rows.map((r) => [r.slug, toSummary(r)]));
  return slugs.map((s) => bySlug.get(s)).filter((p) => p != null);
}
