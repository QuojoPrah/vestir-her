/**
 * Shop filters live in the URL so results can be shared, bookmarked and
 * crawled. This module turns untrusted search params into a clean, bounded
 * object (and back), with no database access, so it is easy to test.
 */
export const SORTS = {
  featured: "Featured",
  newest: "Newest",
  "best-selling": "Best selling",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
} as const;
export type Sort = keyof typeof SORTS;

export const PAGE_SIZE = 24;

export type ShopFilters = {
  q: string | null;
  categories: string[];
  sizes: string[];
  colours: string[];
  /** Effective price bounds in pesewas. */
  minPrice: number | null;
  maxPrice: number | null;
  inStock: boolean;
  onSale: boolean;
  sort: Sort;
  page: number;
};

type Params = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

/** Accepts `size=S,M` or repeated `size=S&size=M`; keeps safe slug-like tokens only. */
function list(v: string | string[] | undefined, max = 12): string[] {
  const raw = (Array.isArray(v) ? v : v ? [v] : []).flatMap((s) => s.split(","));
  const out = new Set<string>();
  for (const token of raw) {
    const t = token.trim().toLowerCase();
    if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(t) && t.length <= 60) out.add(t);
    if (out.size >= max) break;
  }
  return [...out].sort();
}

function cedis(v: string | undefined): number | null {
  if (!v || !/^\d{1,6}$/.test(v.trim())) return null;
  return Number(v.trim()) * 100;
}

export function parseFilters(params: Params, defaults: Partial<ShopFilters> = {}): ShopFilters {
  const qRaw = first(params.q)?.replace(/\s+/g, " ").trim().slice(0, 80) ?? "";
  const sortRaw = first(params.sort);
  const page = Number(first(params.page));
  let minPrice = cedis(first(params.min));
  let maxPrice = cedis(first(params.max));
  if (minPrice != null && maxPrice != null && minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice];
  return {
    q: qRaw.length >= 2 ? qRaw : null,
    categories: defaults.categories ?? list(params.category),
    sizes: list(params.size),
    colours: list(params.colour),
    minPrice,
    maxPrice,
    inStock: first(params.availability) === "in-stock",
    onSale: first(params.sale) === "1",
    sort: sortRaw && sortRaw in SORTS ? (sortRaw as Sort) : (defaults.sort ?? "featured"),
    page: Number.isInteger(page) && page >= 1 && page <= 500 ? page : 1,
  };
}

/** Serialises filters back into a query string, omitting defaults. */
export function filtersToQuery(f: Partial<ShopFilters>, options: { omitCategories?: boolean } = {}): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (!options.omitCategories && f.categories?.length) p.set("category", f.categories.join(","));
  if (f.sizes?.length) p.set("size", f.sizes.join(","));
  if (f.colours?.length) p.set("colour", f.colours.join(","));
  if (f.minPrice != null) p.set("min", String(Math.round(f.minPrice / 100)));
  if (f.maxPrice != null) p.set("max", String(Math.round(f.maxPrice / 100)));
  if (f.inStock) p.set("availability", "in-stock");
  if (f.onSale) p.set("sale", "1");
  if (f.sort && f.sort !== "featured") p.set("sort", f.sort);
  if (f.page && f.page > 1) p.set("page", String(f.page));
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** Number of narrowing filters applied (for the "Filters (3)" badge). */
export function activeFilterCount(f: ShopFilters, options: { omitCategories?: boolean } = {}): number {
  return (
    (options.omitCategories ? 0 : f.categories.length) +
    f.sizes.length +
    f.colours.length +
    (f.minPrice != null || f.maxPrice != null ? 1 : 0) +
    (f.inStock ? 1 : 0) +
    (f.onSale ? 1 : 0)
  );
}

/** Splits a search query into lowercase words worth matching. */
export function searchTerms(q: string | null): string[] {
  if (!q) return [];
  return [...new Set(q.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 2))].slice(0, 6);
}
