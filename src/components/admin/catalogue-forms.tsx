import { deleteCategoryAction, deleteCollectionAction, saveCategoryAction, saveCollectionAction } from "@/actions/admin/store";
import { ActionButton, AdminForm, Field, Toggle } from "./form";
import { inputClass } from "./styles";
import { ImageField } from "./image-field";
import { dateTimeInput } from "./ui";

type Seo = { seoTitle: string | null; seoDescription: string | null };

function SeoFields({ seoTitle, seoDescription }: Seo) {
  return (
    <details className="border border-line p-4">
      <summary className="cursor-pointer text-sm font-medium">Search engine title & description</summary>
      <div className="mt-4 space-y-4">
        <Field label="Page title" name="seoTitle" hint="Up to 70 characters.">
          <input id="seoTitle" name="seoTitle" className={inputClass} defaultValue={seoTitle ?? ""} maxLength={70} />
        </Field>
        <Field label="Description" name="seoDescription" hint="Up to 170 characters.">
          <textarea id="seoDescription" name="seoDescription" className={`${inputClass} min-h-20 py-2`} defaultValue={seoDescription ?? ""} maxLength={170} />
        </Field>
      </div>
    </details>
  );
}

export type CategoryValues = Seo & { id?: string; name: string; slug: string; description: string | null; sortOrder: number; isActive: boolean; showOnHomepage: boolean; imageUrl: string | null; imagePublicId: string | null };

export function CategoryForm({ c, uploadsEnabled }: { c: CategoryValues; uploadsEnabled: boolean }) {
  return (
    <AdminForm
      action={saveCategoryAction.bind(null, c.id ?? null)}
      submitLabel={c.id ? "Save category" : "Create category"}
      className="border border-line bg-white p-5 sm:p-6"
      footer={
        c.id && (
          <span className="ml-auto">
            <ActionButton variant="danger" confirm="Delete this category? If it has products it is switched off instead." action={deleteCategoryAction.bind(null, c.id)}>
              Delete
            </ActionButton>
          </span>
        )
      }
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name" name="name"><input id="name" name="name" className={inputClass} defaultValue={c.name} required /></Field>
        <Field label="Web address" name="slug" hint="e.g. evening-dresses → /categories/evening-dresses"><input id="slug" name="slug" className={inputClass} defaultValue={c.slug} required /></Field>
      </div>
      <Field label="Description" name="description"><textarea id="description" name="description" className={`${inputClass} min-h-24 py-2`} defaultValue={c.description ?? ""} maxLength={300} /></Field>
      <ImageField kind="categories" label="Tile photo" initialUrl={c.imageUrl} initialPublicId={c.imagePublicId} uploadsEnabled={uploadsEnabled} />
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Order" name="sortOrder" hint="Lower numbers first."><input id="sortOrder" name="sortOrder" inputMode="numeric" className={inputClass} defaultValue={c.sortOrder} /></Field>
        <div className="space-y-3 sm:col-span-2 sm:pt-6">
          <Toggle name="isActive" label="Visible in the shop" defaultChecked={c.isActive} />
          <Toggle name="showOnHomepage" label="Show in “Shop by category” on the homepage" defaultChecked={c.showOnHomepage} />
        </div>
      </div>
      <SeoFields seoTitle={c.seoTitle} seoDescription={c.seoDescription} />
    </AdminForm>
  );
}

export type CollectionValues = Seo & {
  id?: string;
  name: string;
  slug: string;
  headline: string | null;
  description: string | null;
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  startsAt: Date | null;
  endsAt: Date | null;
  imageUrl: string | null;
  imagePublicId: string | null;
  productIds: string[];
};

export function CollectionForm({ c, products, uploadsEnabled }: { c: CollectionValues; products: { id: string; name: string; status: string }[]; uploadsEnabled: boolean }) {
  return (
    <AdminForm
      action={saveCollectionAction.bind(null, c.id ?? null)}
      submitLabel={c.id ? "Save collection" : "Create collection"}
      className="border border-line bg-white p-5 sm:p-6"
      footer={
        c.id && (
          <span className="ml-auto">
            <ActionButton variant="danger" confirm="Delete this collection? Its products are not deleted." action={deleteCollectionAction.bind(null, c.id)}>
              Delete
            </ActionButton>
          </span>
        )
      }
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name" name="name"><input id="name" name="name" className={inputClass} defaultValue={c.name} required /></Field>
        <Field label="Web address" name="slug"><input id="slug" name="slug" className={inputClass} defaultValue={c.slug} required /></Field>
      </div>
      <Field label="Headline" name="headline" hint="Short line shown over the collection banner."><input id="headline" name="headline" className={inputClass} defaultValue={c.headline ?? ""} maxLength={80} /></Field>
      <Field label="Description" name="description"><textarea id="description" name="description" className={`${inputClass} min-h-24 py-2`} defaultValue={c.description ?? ""} maxLength={500} /></Field>
      <ImageField kind="collections" label="Banner photo" initialUrl={c.imageUrl} initialPublicId={c.imagePublicId} uploadsEnabled={uploadsEnabled} />
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Starts (optional)" name="startsAt"><input id="startsAt" name="startsAt" type="datetime-local" className={inputClass} defaultValue={dateTimeInput(c.startsAt)} /></Field>
        <Field label="Ends (optional)" name="endsAt"><input id="endsAt" name="endsAt" type="datetime-local" className={inputClass} defaultValue={dateTimeInput(c.endsAt)} /></Field>
        <Field label="Order" name="sortOrder"><input id="sortOrder" name="sortOrder" inputMode="numeric" className={inputClass} defaultValue={c.sortOrder} /></Field>
      </div>
      <div className="space-y-3">
        <Toggle name="isActive" label="Visible in the shop" defaultChecked={c.isActive} />
        <Toggle name="isFeatured" label="Feature on the homepage" defaultChecked={c.isFeatured} />
      </div>
      <fieldset>
        <legend className="mb-2 text-[0.68rem] font-medium uppercase tracking-[0.12em]">Products ({products.length} available)</legend>
        <div className="grid max-h-80 gap-2 overflow-y-auto border border-line p-3 sm:grid-cols-2">
          {products.map((p) => (
            <label key={p.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="productIds" value={p.id} defaultChecked={c.productIds.includes(p.id)} className="h-4 w-4 accent-burgundy" />
              {p.name}
              {p.status !== "ACTIVE" && <span className="text-xs text-muted">({p.status.toLowerCase()})</span>}
            </label>
          ))}
        </div>
      </fieldset>
      <SeoFields seoTitle={c.seoTitle} seoDescription={c.seoDescription} />
    </AdminForm>
  );
}
