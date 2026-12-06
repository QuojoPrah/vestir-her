import { Suspense } from "react";
import { saveColourAction } from "@/actions/admin/store";
import { AdminForm, Field } from "@/components/admin/form";
import { inputClass } from "@/components/admin/styles";
import { Card, PageHeader, PageLoading } from "@/components/admin/ui";
import { requireTeamPage } from "@/lib/auth/session";
import { db } from "@/lib/database/client";

export const metadata = { title: "Colours" };

async function Colours() {
  await requireTeamPage("products:write", "/admin/colours");
  const colours = await db.colour.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { variants: true } } } });
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <Card title="Colours" description="Renaming a colour updates every product that uses it.">
        <ul className="divide-y divide-line">
          {colours.map((c) => (
            <li key={c.id} className="py-3">
              <AdminForm action={saveColourAction.bind(null, c.id)} submitLabel="Save" className="flex flex-wrap items-end gap-3 space-y-0 [&_button[type=submit]]:min-h-11">
                <span aria-hidden className="h-11 w-11 shrink-0 border border-line" style={{ backgroundColor: c.hex }} />
                <Field label="Name" name="name" className="min-w-40 flex-1"><input name="name" aria-label={`${c.name} name`} defaultValue={c.name} className={inputClass} /></Field>
                <Field label="Swatch" name="hex" className="w-32"><input name="hex" aria-label={`${c.name} swatch`} defaultValue={c.hex} className={`${inputClass} font-mono`} /></Field>
                <span className="pb-3 text-xs text-muted">{c._count.variants} item{c._count.variants === 1 ? "" : "s"}</span>
              </AdminForm>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Add a colour">
        <AdminForm action={saveColourAction.bind(null, null)} submitLabel="Add colour">
          <Field label="Name" name="name"><input id="name" name="name" className={inputClass} placeholder="Champagne" /></Field>
          <Field label="Swatch colour" name="hex" hint="A hex code, e.g. #E8D3B0. Prints: pick the main tone."><input id="hex" name="hex" className={`${inputClass} font-mono`} placeholder="#E8D3B0" /></Field>
        </AdminForm>
      </Card>
    </div>
  );
}

export default function ColoursPage() {
  return (
    <>
      <PageHeader eyebrow="Catalogue" title="Colours" />
      <Suspense fallback={<PageLoading />}>
        <Colours />
      </Suspense>
    </>
  );
}
