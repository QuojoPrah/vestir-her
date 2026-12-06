"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { activeFilterCount, filtersToQuery, SORTS, type ShopFilters, type Sort } from "@/lib/catalog/filters";
import type { Facets } from "@/lib/catalog/listing";
import { cn } from "@/lib/utils";
import { useListing } from "./listing-transition";

type Props = { facets: Facets; filters: ShopFilters; hideCategories?: boolean; total: number };

function toggle(list: string[], value: string) {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value].sort();
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="border-b border-line py-6 first:pt-0">
      <p id={id} className="eyebrow mb-4 text-charcoal">{title}</p>
      {children}
    </div>
  );
}

function Filters({ facets, filters, hideCategories }: Omit<Props, "total">) {
  const { navigate } = useListing();
  const opts = { omitCategories: hideCategories };
  const go = (next: Partial<ShopFilters>) => navigate(filtersToQuery({ ...filters, ...next, page: 1 }, opts));

  function onPrice(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const toPesewas = (v: FormDataEntryValue | null) => (v && /^\d{1,6}$/.test(String(v)) ? Number(v) * 100 : null);
    go({ minPrice: toPesewas(f.get("min")), maxPrice: toPesewas(f.get("max")) });
  }

  return (
    <div>
      {!hideCategories && facets.categories.length > 0 && (
        <Group title="Category">
          <ul className="space-y-2.5">
            {facets.categories.map((c) => {
              const on = filters.categories.includes(c.slug);
              return (
                <li key={c.slug}>
                  <label className="flex cursor-pointer items-center gap-3 text-sm text-charcoal">
                    <input type="checkbox" checked={on} onChange={() => go({ categories: toggle(filters.categories, c.slug) })} className="peer sr-only" />
                    <span className={cn("flex h-4 w-4 items-center justify-center border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-burgundy/40", on ? "border-burgundy bg-burgundy text-ivory" : "border-charcoal/30")}>
                      {on && <Check className="h-3 w-3" strokeWidth={2.5} />}
                    </span>
                    {c.name}
                  </label>
                </li>
              );
            })}
          </ul>
        </Group>
      )}

      <Group title="Size">
        <div className="grid grid-cols-4 gap-2">
          {facets.sizes.map((s) => {
            const on = filters.sizes.includes(s.slug);
            return (
              <button
                key={s.slug}
                type="button"
                aria-pressed={on}
                onClick={() => go({ sizes: toggle(filters.sizes, s.slug) })}
                className={cn("min-h-10 border text-xs font-medium tracking-wide transition-colors", on ? "border-burgundy bg-burgundy text-ivory" : "border-charcoal/20 text-charcoal hover:border-charcoal")}
              >
                {s.name}
              </button>
            );
          })}
        </div>
      </Group>

      <Group title="Colour">
        <ul className="grid grid-cols-2 gap-x-3 gap-y-2.5">
          {facets.colours.map((c) => {
            const on = filters.colours.includes(c.slug);
            return (
              <li key={c.slug}>
                <button type="button" aria-pressed={on} onClick={() => go({ colours: toggle(filters.colours, c.slug) })} className="flex w-full items-center gap-2.5 text-left text-sm text-charcoal">
                  <span
                    className={cn("h-5 w-5 shrink-0 rounded-full ring-1 ring-offset-2 ring-offset-ivory transition-shadow", on ? "ring-2 ring-burgundy" : "ring-charcoal/15")}
                    style={{ background: c.hex }}
                  />
                  <span className={cn("truncate", on && "font-medium text-burgundy")}>{c.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </Group>

      <Group title="Price (GH₵)">
        <form key={`${filters.minPrice}-${filters.maxPrice}`} onSubmit={onPrice} className="flex items-end gap-2">
          <label className="flex-1 text-xs text-muted">
            Min
            <input name="min" inputMode="numeric" pattern="\d*" defaultValue={filters.minPrice != null ? filters.minPrice / 100 : ""} className="mt-1 min-h-10 w-full border border-charcoal/20 bg-white/70 px-3 text-sm text-charcoal focus:border-burgundy focus:outline-none" />
          </label>
          <label className="flex-1 text-xs text-muted">
            Max
            <input name="max" inputMode="numeric" pattern="\d*" defaultValue={filters.maxPrice != null ? filters.maxPrice / 100 : ""} className="mt-1 min-h-10 w-full border border-charcoal/20 bg-white/70 px-3 text-sm text-charcoal focus:border-burgundy focus:outline-none" />
          </label>
          <button type="submit" className="min-h-10 border border-charcoal px-3 text-[0.65rem] font-medium uppercase tracking-[0.14em] text-charcoal hover:bg-charcoal hover:text-ivory">
            Apply
          </button>
        </form>
      </Group>

      <Group title="Show">
        <div className="space-y-3">
          {([
            ["inStock", "In stock only"],
            ["onSale", "On sale"],
          ] as const).map(([key, label]) => (
            <label key={key} className="flex cursor-pointer items-center justify-between text-sm text-charcoal">
              {label}
              <input type="checkbox" checked={filters[key]} onChange={() => go({ [key]: !filters[key] })} className="peer sr-only" />
              <span className={cn("relative h-5 w-9 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-burgundy/40", filters[key] ? "bg-burgundy" : "bg-charcoal/20")}>
                <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-ivory transition-transform", filters[key] ? "translate-x-4" : "translate-x-0.5")} />
              </span>
            </label>
          ))}
        </div>
      </Group>
    </div>
  );
}

export function SortSelect({ filters, hideCategories }: { filters: ShopFilters; hideCategories?: boolean }) {
  const { navigate } = useListing();
  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      <span className="hidden sm:inline">Sort by</span>
      <select
        value={filters.sort}
        onChange={(e) => navigate(filtersToQuery({ ...filters, sort: e.target.value as Sort, page: 1 }, { omitCategories: hideCategories }))}
        className="min-h-10 border border-charcoal/20 bg-transparent px-3 pr-8 text-sm text-charcoal focus:border-burgundy focus:outline-none"
        aria-label="Sort products"
      >
        {Object.entries(SORTS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Desktop: a sticky sidebar. Mobile: a "Filter" button opening a drawer. */
export function FilterPanel(props: Props) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const count = activeFilterCount(props.filters, { omitCategories: props.hideCategories });
  const { navigate } = useListing();

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <aside className="hidden lg:block" aria-label="Filters">
        <div className="sticky top-28">
          <Filters {...props} />
        </div>
      </aside>

      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-10 items-center gap-2 border border-charcoal/20 px-4 text-[0.7rem] font-medium uppercase tracking-[0.16em] text-charcoal lg:hidden"
      >
        <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} /> Filter{count ? ` (${count})` : ""}
      </button>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
            <motion.div className="absolute inset-0 bg-charcoal/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.div
              className="absolute inset-y-0 right-0 flex w-[min(92vw,26rem)] flex-col bg-ivory"
              initial={reduce ? { opacity: 0 } : { x: "100%" }}
              animate={reduce ? { opacity: 1 } : { x: 0 }}
              exit={reduce ? { opacity: 0 } : { x: "100%" }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex h-16 items-center justify-between border-b border-line px-5">
                <span className="eyebrow text-charcoal">Filter{count ? ` (${count})` : ""}</span>
                <button ref={closeRef} type="button" onClick={() => setOpen(false)} className="inline-flex h-11 w-11 items-center justify-center" aria-label="Close filters">
                  <X className="h-5 w-5" strokeWidth={1.4} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-6">
                <Filters {...props} />
              </div>
              <div className="grid grid-cols-2 gap-3 border-t border-line p-4">
                <button
                  type="button"
                  disabled={!count}
                  onClick={() => navigate(filtersToQuery({ q: props.filters.q, sort: props.filters.sort }))}
                  className="min-h-12 border border-charcoal/30 text-[0.7rem] font-medium uppercase tracking-[0.16em] text-charcoal disabled:opacity-40"
                >
                  Clear all
                </button>
                <button type="button" onClick={() => setOpen(false)} className="min-h-12 bg-burgundy text-[0.7rem] font-medium uppercase tracking-[0.16em] text-ivory">
                  Show {props.total} {props.total === 1 ? "dress" : "dresses"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
