import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/database/client";
import { unitPrice } from "@/lib/pricing";
import { slugify } from "@/lib/validation/common";
import { PAGE_SIZE, searchTerms, type ShopFilters } from "./filters";
import { summarySelect, TAGS, toSummary, visibleProduct } from "./queries";
import type { ProductSummary } from "./types";

export type Facets = {
  categories: { name: string; slug: string }[];
  sizes: { name: string; slug: string }[];
  colours: { name: string; slug: string; hex: string }[];
};

/** Filter options: only values that at least one visible product actually uses. */
export async function getFacets(): Promise<Facets> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.catalog);
  const liveVariant = { isActive: true, product: visibleProduct } satisfies Prisma.ProductVariantWhereInput;
  const [categories, sizes, colours] = await Promise.all([
    db.category.findMany({
      where: { isActive: true, products: { some: { product: visibleProduct } } },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { name: true, slug: true },
    }),
    db.size.findMany({ where: { variants: { some: liveVariant } }, orderBy: { sortOrder: "asc" }, select: { name: true } }),
    db.colour.findMany({ where: { variants: { some: liveVariant } }, orderBy: { name: "asc" }, select: { name: true, hex: true } }),
  ]);
  return {
    categories,
    sizes: sizes.map((s) => ({ name: s.name, slug: s.name.toLowerCase() })),
    colours: colours.map((c) => ({ ...c, slug: slugify(c.name) })),
  };
}

export type ListingResult = {
  products: ProductSummary[];
  total: number;
  page: number;
  pageCount: number;
};

/**
 * Filtered, sorted, paginated product listing. Cached per distinct filter
 * set; admin edits and stock changes invalidate it through the catalog tag.
 *
 * The catalogue is a boutique's (hundreds of products, not millions), so we
 * select light rows for every match, sort by the *effective* price in memory
 * (sale and variant prices can't be ordered on in Prisma), then load full
 * card data for one page only.
 */
export async function listProducts(filters: ShopFilters, scope: { collection?: string } = {}): Promise<ListingResult> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.catalog);

  const facets = await getFacets();
  const and: Prisma.ProductWhereInput[] = [visibleProduct];

  if (scope.collection) and.push({ collections: { some: { collection: { slug: scope.collection, isActive: true } } } });
  if (filters.categories.length) and.push({ categories: { some: { category: { slug: { in: filters.categories }, isActive: true } } } });

  for (const term of searchTerms(filters.q)) {
    const contains = { contains: term, mode: "insensitive" } as const;
    and.push({
      OR: [
        { name: contains },
        { shortDescription: contains },
        { description: contains },
        { sku: contains },
        { categories: { some: { category: { name: contains } } } },
        { variants: { some: { isActive: true, colour: { name: contains } } } },
      ],
    });
  }

  // Size, colour and availability apply to the same variant: "size M, in black, in stock".
  const sizeNames = facets.sizes.filter((s) => filters.sizes.includes(s.slug)).map((s) => s.name);
  const colourNames = facets.colours.filter((c) => filters.colours.includes(c.slug)).map((c) => c.name);
  if ((filters.sizes.length && !sizeNames.length) || (filters.colours.length && !colourNames.length)) {
    return { products: [], total: 0, page: 1, pageCount: 0 };
  }
  if (sizeNames.length || colourNames.length || filters.inStock) {
    and.push({
      variants: {
        some: {
          isActive: true,
          ...(sizeNames.length ? { size: { name: { in: sizeNames } } } : {}),
          ...(colourNames.length ? { colour: { name: { in: colourNames } } } : {}),
          ...(filters.inStock ? { stockOnHand: { gt: db.productVariant.fields.stockReserved } } : {}),
        },
      },
    });
  }
  if (filters.onSale) and.push({ salePrice: { not: null } });

  const rows = await db.product.findMany({
    where: { AND: and },
    select: { id: true, price: true, salePrice: true, isFeatured: true, isBestSeller: true, publishedAt: true, createdAt: true, name: true },
  });

  let matches = rows.map((r) => ({ ...r, effective: unitPrice(r), published: (r.publishedAt ?? r.createdAt).getTime() }));
  if (filters.onSale) matches = matches.filter((r) => r.effective < r.price);
  if (filters.minPrice != null) matches = matches.filter((r) => r.effective >= filters.minPrice!);
  if (filters.maxPrice != null) matches = matches.filter((r) => r.effective <= filters.maxPrice!);

  const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);
  const sorters: Record<ShopFilters["sort"], (a: (typeof matches)[number], b: (typeof matches)[number]) => number> = {
    featured: (a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.published - a.published || byName(a, b),
    newest: (a, b) => b.published - a.published || byName(a, b),
    "best-selling": (a, b) => Number(b.isBestSeller) - Number(a.isBestSeller) || b.published - a.published || byName(a, b),
    "price-asc": (a, b) => a.effective - b.effective || byName(a, b),
    "price-desc": (a, b) => b.effective - a.effective || byName(a, b),
  };
  matches.sort(sorters[filters.sort]);

  const total = matches.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(filters.page, pageCount);
  const ids = matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((m) => m.id);
  const cards = await db.product.findMany({ where: { id: { in: ids } }, select: summarySelect });
  const byId = new Map(cards.map((c) => [c.id, toSummary(c)]));
  return { products: ids.map((id) => byId.get(id)!).filter(Boolean), total, page, pageCount: total ? pageCount : 0 };
}

export async function getCategory(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.catalog);
  return db.category.findFirst({
    where: { slug, isActive: true },
    select: { name: true, slug: true, description: true, imageUrl: true, seoTitle: true, seoDescription: true },
  });
}

export async function getCollection(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.catalog);
  const now = new Date();
  return db.collection.findFirst({
    where: {
      slug,
      isActive: true,
      AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gt: now } }] }],
    },
    select: { name: true, slug: true, headline: true, description: true, imageUrl: true, seoTitle: true, seoDescription: true },
  });
}

export async function getCollections() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.catalog);
  const now = new Date();
  const rows = await db.collection.findMany({
    where: {
      isActive: true,
      AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gt: now } }] }],
    },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
    select: {
      name: true,
      slug: true,
      headline: true,
      description: true,
      imageUrl: true,
      products: {
        where: { product: visibleProduct },
        orderBy: { sortOrder: "asc" },
        take: 1,
        select: { product: { select: summarySelect } },
      },
      _count: { select: { products: { where: { product: visibleProduct } } } },
    },
  });
  return rows.map((c) => ({
    name: c.name,
    slug: c.slug,
    headline: c.headline,
    description: c.description,
    imageUrl: c.imageUrl,
    cover: c.products[0] ? toSummary(c.products[0].product) : null,
    count: c._count.products,
  }));
}

/** Slugs to prerender at build time. Cache Components needs at least one. */
export async function staticSlugs(kind: "product" | "category" | "collection"): Promise<{ slug: string }[]> {
  const rows =
    kind === "product"
      ? await db.product.findMany({ where: visibleProduct, select: { slug: true }, take: 200 })
      : kind === "category"
        ? await db.category.findMany({ where: { isActive: true }, select: { slug: true } })
        : await db.collection.findMany({ where: { isActive: true }, select: { slug: true } });
  return rows.length ? rows : [{ slug: "__none__" }];
}
