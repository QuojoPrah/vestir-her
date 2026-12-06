import { X } from "lucide-react";
import Link from "next/link";
import { ProductCard } from "@/components/products/product-card";
import { ButtonLink } from "@/components/shared/ui";
import { filtersToQuery, parseFilters, type ShopFilters } from "@/lib/catalog/filters";
import { getFacets, listProducts, type Facets } from "@/lib/catalog/listing";
import { formatGHS } from "@/lib/utils";
import { FilterPanel, SortSelect } from "./filter-panel";
import { ListingTransition, PendingArea } from "./listing-transition";

type Scope = { category?: string; collection?: string };
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * The shared shop grid: filters, sort, results and pagination. Reads the
 * URL, so it renders at request time — wrap it in <Suspense>.
 */
export async function ProductListing({ searchParams, basePath, scope = {} }: { searchParams: SearchParams; basePath: string; scope?: Scope }) {
  const params = await searchParams;
  const hideCategories = Boolean(scope.category);
  const filters = parseFilters(params, scope.category ? { categories: [scope.category] } : {});
  const [facets, result] = await Promise.all([getFacets(), listProducts(filters, { collection: scope.collection })]);
  return (
    <ListingTransition>
      <div className="grid gap-10 lg:grid-cols-[15rem_1fr] xl:gap-14">
        <div className="hidden lg:block">
          <FilterPanel facets={facets} filters={filters} hideCategories={hideCategories} total={result.total} />
        </div>
        <div>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
            <p className="text-sm text-muted" aria-live="polite">
              {filters.q && (
                <>
                  Results for <span className="font-medium text-charcoal">&ldquo;{filters.q}&rdquo;</span> ·{" "}
                </>
              )}
              {result.total} {result.total === 1 ? "dress" : "dresses"}
            </p>
            <div className="flex items-center gap-3">
              <div className="lg:hidden">
                <FilterPanel facets={facets} filters={filters} hideCategories={hideCategories} total={result.total} />
              </div>
              <SortSelect filters={filters} hideCategories={hideCategories} />
            </div>
          </div>

          <ActiveFilters filters={filters} facets={facets} basePath={basePath} hideCategories={hideCategories} />

          <PendingArea>
            {result.products.length ? (
              <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:gap-y-14">
                {result.products.map((p, i) => (
                  <li key={p.id}>
                    <ProductCard product={p} priority={i < 3} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center border border-line bg-white/40 px-6 py-20 text-center">
                <p className="font-display text-3xl text-charcoal">No dresses match</p>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
                  {filters.q ? "Try a different word, or browse everything we have." : "Try removing a filter or two to see more styles."}
                </p>
                <ButtonLink href={basePath} variant="secondary" className="mt-8">
                  {filters.q ? "Browse all dresses" : "Clear filters"}
                </ButtonLink>
              </div>
            )}
          </PendingArea>

          {result.pageCount > 1 && <Pagination filters={filters} page={result.page} pageCount={result.pageCount} basePath={basePath} omitCategories={hideCategories} />}
        </div>
      </div>
    </ListingTransition>
  );
}

function ActiveFilters({ filters, facets, basePath, hideCategories }: { filters: ShopFilters; facets: Facets; basePath: string; hideCategories: boolean }) {
  const opts = { omitCategories: hideCategories };
  const chips: { label: string; next: Partial<ShopFilters> }[] = [];
  if (!hideCategories)
    for (const slug of filters.categories)
      chips.push({ label: facets.categories.find((c) => c.slug === slug)?.name ?? slug, next: { categories: filters.categories.filter((c) => c !== slug) } });
  for (const slug of filters.sizes) chips.push({ label: `Size ${slug.toUpperCase()}`, next: { sizes: filters.sizes.filter((s) => s !== slug) } });
  for (const slug of filters.colours)
    chips.push({ label: facets.colours.find((c) => c.slug === slug)?.name ?? slug, next: { colours: filters.colours.filter((c) => c !== slug) } });
  if (filters.minPrice != null || filters.maxPrice != null) {
    const label =
      filters.minPrice != null && filters.maxPrice != null
        ? `${formatGHS(filters.minPrice)} – ${formatGHS(filters.maxPrice)}`
        : filters.minPrice != null
          ? `From ${formatGHS(filters.minPrice)}`
          : `Up to ${formatGHS(filters.maxPrice!)}`;
    chips.push({ label, next: { minPrice: null, maxPrice: null } });
  }
  if (filters.inStock) chips.push({ label: "In stock", next: { inStock: false } });
  if (filters.onSale) chips.push({ label: "On sale", next: { onSale: false } });
  if (!chips.length) return null;

  return (
    <ul className="mb-8 flex flex-wrap items-center gap-2" aria-label="Active filters">
      {chips.map((c) => (
        <li key={c.label}>
          <Link
            href={`${basePath}${filtersToQuery({ ...filters, ...c.next, page: 1 }, opts)}`}
            scroll={false}
            className="inline-flex items-center gap-1.5 border border-charcoal/15 bg-white/60 px-3 py-1.5 text-xs text-charcoal hover:border-burgundy hover:text-burgundy"
            aria-label={`Remove filter: ${c.label}`}
          >
            {c.label} <X className="h-3 w-3" strokeWidth={1.8} />
          </Link>
        </li>
      ))}
      <li>
        <Link href={`${basePath}${filtersToQuery({ q: filters.q, sort: filters.sort })}`} scroll={false} className="ml-1 text-xs text-burgundy underline-offset-4 hover:underline">
          Clear all
        </Link>
      </li>
    </ul>
  );
}

function Pagination({ filters, page, pageCount, basePath, omitCategories }: { filters: ShopFilters; page: number; pageCount: number; basePath: string; omitCategories: boolean }) {
  const href = (p: number) => `${basePath}${filtersToQuery({ ...filters, page: p }, { omitCategories })}`;
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1).filter((p) => p === 1 || p === pageCount || Math.abs(p - page) <= 1);
  return (
    <nav aria-label="Pagination" className="mt-16 flex items-center justify-center gap-1">
      {page > 1 && (
        <Link href={href(page - 1)} className="min-h-10 px-3 py-2.5 text-xs uppercase tracking-[0.14em] text-charcoal hover:text-burgundy" rel="prev">
          Previous
        </Link>
      )}
      {pages.map((p, i) => (
        <span key={p} className="flex items-center">
          {i > 0 && p - pages[i - 1] > 1 && <span className="px-1 text-muted">…</span>}
          <Link
            href={href(p)}
            aria-current={p === page ? "page" : undefined}
            className={p === page ? "flex h-10 w-10 items-center justify-center bg-burgundy text-sm text-ivory" : "flex h-10 w-10 items-center justify-center text-sm text-charcoal hover:text-burgundy"}
          >
            {p}
          </Link>
        </span>
      ))}
      {page < pageCount && (
        <Link href={href(page + 1)} className="min-h-10 px-3 py-2.5 text-xs uppercase tracking-[0.14em] text-charcoal hover:text-burgundy" rel="next">
          Next
        </Link>
      )}
    </nav>
  );
}

export function ListingSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-[15rem_1fr] xl:gap-14" aria-hidden>
      <div className="hidden space-y-4 lg:block">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-5 w-3/4 animate-pulse bg-beige" />
        ))}
      </div>
      <div>
        <div className="mb-6 h-10 animate-pulse border-b border-line" />
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i}>
              <div className="aspect-[3/4] animate-pulse bg-beige" />
              <div className="mt-4 h-4 w-2/3 animate-pulse bg-beige" />
              <div className="mt-2 h-4 w-1/3 animate-pulse bg-beige" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
