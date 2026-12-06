"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { FormState } from "@/lib/admin/action";
import { AdminForm, Field, Toggle, useAdminForm } from "./form";
import { inputClass } from "./styles";

export type Option = { id: string; name: string };
export type VariantRow = {
  key: string;
  id?: string;
  sizeId: string;
  colourId: string;
  sku: string;
  priceOverride: string;
  initialStock: string;
  lowStockThreshold: string;
  isActive: boolean;
  stockOnHand?: number;
  stockReserved?: number;
};
export type ProductFormValues = {
  name: string;
  slug: string;
  sku: string;
  shortDescription: string;
  description: string;
  price: string;
  salePrice: string;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  primaryCategoryId: string;
  categoryIds: string[];
  collectionIds: string[];
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  sizingNote: string;
  fabricAndCare: string;
  seoTitle: string;
  seoDescription: string;
  variants: VariantRow[];
};

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const code = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3) || "X";

let keySeq = 0;
const newKey = () => `new-${++keySeq}`;

function VariantErrors({ count }: { count: number }) {
  const { state } = useAdminForm();
  const errs = state.errors ?? {};
  const list = Object.entries(errs).filter(([k]) => k === "variants" || k.startsWith("variants."));
  if (!list.length) return null;
  return (
    <ul role="alert" className="space-y-1 text-xs text-danger">
      {list.map(([k, msg]) => {
        const row = Number(k.split(".")[1]);
        return <li key={k}>{Number.isInteger(row) && row < count ? `Row ${row + 1}: ` : ""}{msg}</li>;
      })}
    </ul>
  );
}

export function ProductForm({
  action,
  initial,
  categories,
  collections,
  sizes,
  colours,
  isNew,
  footer,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  initial: ProductFormValues;
  categories: Option[];
  collections: Option[];
  sizes: Option[];
  colours: Option[];
  isNew: boolean;
  footer?: React.ReactNode;
}) {
  const [name, setName] = useState(initial.name);
  const [slug, setSlug] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [sku, setSku] = useState(initial.sku);
  const [rows, setRows] = useState<VariantRow[]>(initial.variants);
  const [pickSizes, setPickSizes] = useState<string[]>([]);
  const [pickColours, setPickColours] = useState<string[]>([]);

  const sizeName = (id: string) => sizes.find((s) => s.id === id)?.name ?? "";
  const colourName = (id: string) => colours.find((c) => c.id === id)?.name ?? "";
  const update = (key: string, patch: Partial<VariantRow>) => setRows((r) => r.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  function addCombinations() {
    setRows((current) => {
      const have = new Set(current.map((r) => `${r.sizeId}:${r.colourId}`));
      const added: VariantRow[] = [];
      for (const c of pickColours)
        for (const s of pickSizes) {
          if (have.has(`${s}:${c}`)) continue;
          added.push({
            key: newKey(),
            sizeId: s,
            colourId: c,
            sku: `${sku || "VH"}-${code(colourName(c))}-${sizeName(s)}`.toUpperCase(),
            priceOverride: "",
            initialStock: "0",
            lowStockThreshold: "2",
            isActive: true,
          });
        }
      return [...current, ...added];
    });
    setPickSizes([]);
    setPickColours([]);
  }

  const serialised = JSON.stringify(
    rows.map(({ id, sizeId, colourId, sku, priceOverride, initialStock, lowStockThreshold, isActive }) => ({ id, sizeId, colourId, sku, priceOverride, initialStock, lowStockThreshold, isActive })),
  );

  return (
    <AdminForm action={action} submitLabel={isNew ? "Create product" : "Save product"} footer={footer}>
      <input type="hidden" name="variants" value={serialised} />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <section className="space-y-5 border border-line bg-white p-5 sm:p-6">
            <h2 className="font-display text-2xl">Details</h2>
            <Field label="Name" name="name">
              <input
                id="name"
                name="name"
                className={inputClass}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                required
              />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Web address" name="slug" hint={`vestirher.com/product/${slug || "…"}`}>
                <input id="slug" name="slug" className={inputClass} value={slug} onChange={(e) => { setSlug(e.target.value); setSlugTouched(true); }} required />
              </Field>
              <Field label="Style code (SKU)" name="sku" hint="Size/colour SKUs start with this, e.g. VH-AMR.">
                <input id="sku" name="sku" className={inputClass} value={sku} onChange={(e) => setSku(e.target.value.toUpperCase())} required />
              </Field>
            </div>
            <Field label="Short description" name="shortDescription" hint="One line for product cards and search results.">
              <input id="shortDescription" name="shortDescription" className={inputClass} defaultValue={initial.shortDescription} maxLength={240} />
            </Field>
            <Field label="Description" name="description">
              <textarea id="description" name="description" className={`${inputClass} min-h-40 py-2`} defaultValue={initial.description} required />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Fit & sizing note" name="sizingNote" hint="E.g. “Runs small — size up if between sizes.”">
                <textarea id="sizingNote" name="sizingNote" className={`${inputClass} min-h-24 py-2`} defaultValue={initial.sizingNote} />
              </Field>
              <Field label="Fabric & care" name="fabricAndCare">
                <textarea id="fabricAndCare" name="fabricAndCare" className={`${inputClass} min-h-24 py-2`} defaultValue={initial.fabricAndCare} />
              </Field>
            </div>
          </section>

          <section className="space-y-5 border border-line bg-white p-5 sm:p-6">
            <div>
              <h2 className="font-display text-2xl">Sizes, colours & stock</h2>
              <p className="mt-1 text-sm text-muted">
                Each size/colour has its own SKU and stock. {isNew ? "Opening stock is recorded as a delivery." : "Change stock on hand from the Inventory page so every change is logged."}
              </p>
            </div>

            <div className="grid gap-4 border border-dashed border-charcoal/20 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <fieldset>
                <legend className="mb-2 text-[0.68rem] font-medium uppercase tracking-[0.12em]">Sizes</legend>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((s) => (
                    <label key={s.id} className="flex items-center gap-1.5 border border-charcoal/15 px-2.5 py-1.5 text-xs has-checked:border-burgundy has-checked:bg-burgundy/5">
                      <input type="checkbox" className="accent-burgundy" checked={pickSizes.includes(s.id)} onChange={(e) => setPickSizes((p) => (e.target.checked ? [...p, s.id] : p.filter((x) => x !== s.id)))} />
                      {s.name}
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-[0.68rem] font-medium uppercase tracking-[0.12em]">Colours</legend>
                <div className="flex flex-wrap gap-2">
                  {colours.map((c) => (
                    <label key={c.id} className="flex items-center gap-1.5 border border-charcoal/15 px-2.5 py-1.5 text-xs has-checked:border-burgundy has-checked:bg-burgundy/5">
                      <input type="checkbox" className="accent-burgundy" checked={pickColours.includes(c.id)} onChange={(e) => setPickColours((p) => (e.target.checked ? [...p, c.id] : p.filter((x) => x !== c.id)))} />
                      {c.name}
                    </label>
                  ))}
                </div>
              </fieldset>
              <button
                type="button"
                onClick={addCombinations}
                disabled={!pickSizes.length || !pickColours.length}
                className="inline-flex min-h-11 items-center gap-2 border border-charcoal/25 px-4 text-xs font-medium hover:border-charcoal disabled:opacity-40"
              >
                <Plus className="h-4 w-4" /> Add {pickSizes.length * pickColours.length || ""} combinations
              </button>
            </div>

            <VariantErrors count={rows.length} />

            {rows.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">No sizes or colours yet. Pick some above and add them.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[46rem] text-sm">
                  <thead className="text-left text-[0.62rem] uppercase tracking-[0.12em] text-muted">
                    <tr>
                      <th className="py-2 pr-2 font-medium">Size</th>
                      <th className="py-2 pr-2 font-medium">Colour</th>
                      <th className="py-2 pr-2 font-medium">SKU</th>
                      <th className="py-2 pr-2 font-medium">Own price (GH₵)</th>
                      <th className="py-2 pr-2 font-medium">{isNew ? "Opening stock" : "Stock"}</th>
                      <th className="py-2 pr-2 font-medium">Low at</th>
                      <th className="py-2 pr-2 font-medium">On sale</th>
                      <th className="py-2 font-medium"><span className="sr-only">Remove</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {rows.map((r, i) => (
                      <tr key={r.key}>
                        <td className="py-2 pr-2">
                          <select aria-label={`Row ${i + 1} size`} className={`${inputClass} min-w-20`} value={r.sizeId} onChange={(e) => update(r.key, { sizeId: e.target.value })} disabled={!!r.id}>
                            {sizes.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                          </select>
                        </td>
                        <td className="py-2 pr-2">
                          <select aria-label={`Row ${i + 1} colour`} className={`${inputClass} min-w-28`} value={r.colourId} onChange={(e) => update(r.key, { colourId: e.target.value })} disabled={!!r.id}>
                            {colours.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </select>
                        </td>
                        <td className="py-2 pr-2">
                          <input aria-label={`Row ${i + 1} SKU`} className={`${inputClass} min-w-44 font-mono text-xs`} value={r.sku} onChange={(e) => update(r.key, { sku: e.target.value.toUpperCase() })} />
                        </td>
                        <td className="py-2 pr-2">
                          <input aria-label={`Row ${i + 1} own price`} inputMode="decimal" placeholder="Same" className={`${inputClass} w-24`} value={r.priceOverride} onChange={(e) => update(r.key, { priceOverride: e.target.value })} />
                        </td>
                        <td className="py-2 pr-2">
                          {r.id ? (
                            <span className="whitespace-nowrap text-xs text-muted">
                              {r.stockOnHand} on hand{r.stockReserved ? `, ${r.stockReserved} held` : ""}
                            </span>
                          ) : (
                            <input aria-label={`Row ${i + 1} opening stock`} inputMode="numeric" className={`${inputClass} w-20`} value={r.initialStock} onChange={(e) => update(r.key, { initialStock: e.target.value })} />
                          )}
                        </td>
                        <td className="py-2 pr-2">
                          <input aria-label={`Row ${i + 1} low-stock level`} inputMode="numeric" className={`${inputClass} w-16`} value={r.lowStockThreshold} onChange={(e) => update(r.key, { lowStockThreshold: e.target.value })} />
                        </td>
                        <td className="py-2 pr-2 text-center">
                          <input aria-label={`Row ${i + 1} on sale`} type="checkbox" className="h-4 w-4 accent-burgundy" checked={r.isActive} onChange={(e) => update(r.key, { isActive: e.target.checked })} />
                        </td>
                        <td className="py-2 text-right">
                          {r.id ? (
                            <span className="text-[0.65rem] text-muted">untick to hide</span>
                          ) : (
                            <button type="button" aria-label={`Remove row ${i + 1}`} onClick={() => setRows((all) => all.filter((x) => x.key !== r.key))} className="p-2 text-muted hover:text-danger">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="space-y-5 border border-line bg-white p-5 sm:p-6">
            <h2 className="font-display text-2xl">Search engines</h2>
            <Field label="Page title" name="seoTitle" hint="Up to 70 characters. Leave empty to use the product name.">
              <input id="seoTitle" name="seoTitle" className={inputClass} defaultValue={initial.seoTitle} maxLength={70} />
            </Field>
            <Field label="Description" name="seoDescription" hint="Up to 170 characters.">
              <textarea id="seoDescription" name="seoDescription" className={`${inputClass} min-h-20 py-2`} defaultValue={initial.seoDescription} maxLength={170} />
            </Field>
          </section>
        </div>

        <div className="space-y-6">
          <section className="space-y-5 border border-line bg-white p-5">
            <Field label="Status" name="status" hint="Only active products appear in the shop.">
              <select id="status" name="status" className={inputClass} defaultValue={initial.status}>
                <option value="DRAFT">Draft (hidden)</option>
                <option value="ACTIVE">Active (in the shop)</option>
                <option value="ARCHIVED">Archived (hidden)</option>
              </select>
            </Field>
            <Field label="Price (GH₵)" name="price">
              <input id="price" name="price" inputMode="decimal" className={inputClass} defaultValue={initial.price} required />
            </Field>
            <Field label="Sale price (GH₵)" name="salePrice" hint="Optional. Must be lower than the price.">
              <input id="salePrice" name="salePrice" inputMode="decimal" className={inputClass} defaultValue={initial.salePrice} />
            </Field>
          </section>

          <section className="space-y-4 border border-line bg-white p-5">
            <h2 className="text-[0.68rem] font-medium uppercase tracking-[0.12em]">Highlights</h2>
            <Toggle name="isNewArrival" label="New arrival" defaultChecked={initial.isNewArrival} />
            <Toggle name="isBestSeller" label="Best seller" defaultChecked={initial.isBestSeller} />
            <Toggle name="isFeatured" label="Featured on the homepage" defaultChecked={initial.isFeatured} />
          </section>

          <section className="space-y-5 border border-line bg-white p-5">
            <Field label="Main category" name="primaryCategoryId" hint="Shown in breadcrumbs.">
              <select id="primaryCategoryId" name="primaryCategoryId" className={inputClass} defaultValue={initial.primaryCategoryId}>
                <option value="">None</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <fieldset>
              <legend className="mb-2 text-[0.68rem] font-medium uppercase tracking-[0.12em]">Also in categories</legend>
              <div className="space-y-2">
                {categories.map((c) => (
                  <label key={c.id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="categoryIds" value={c.id} defaultChecked={initial.categoryIds.includes(c.id)} className="h-4 w-4 accent-burgundy" />
                    {c.name}
                  </label>
                ))}
              </div>
            </fieldset>
            {collections.length > 0 && (
              <fieldset>
                <legend className="mb-2 text-[0.68rem] font-medium uppercase tracking-[0.12em]">Collections</legend>
                <div className="space-y-2">
                  {collections.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" name="collectionIds" value={c.id} defaultChecked={initial.collectionIds.includes(c.id)} className="h-4 w-4 accent-burgundy" />
                      {c.name}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </section>
        </div>
      </div>
    </AdminForm>
  );
}
