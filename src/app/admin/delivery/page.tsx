import Link from "next/link";
import { Suspense } from "react";
import { saveDeliveryRateAction, saveDeliveryZoneAction } from "@/actions/admin/store";
import { AdminForm, Field, Notice, Toggle } from "@/components/admin/form";
import { inputClass } from "@/components/admin/styles";
import { Badge, Card, PageHeader, PageLoading, cedis } from "@/components/admin/ui";
import { str } from "@/lib/admin/queries";
import { requireTeamPage } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { formatGHS } from "@/lib/utils";
import { REGION_LABELS } from "@/lib/validation/common";

export const metadata = { title: "Delivery fees" };

type Zone = { id?: string; name: string; description: string | null; regions: string[]; areas: string[]; priority: number; sortOrder: number; isActive: boolean };

function ZoneForm({ zone }: { zone: Zone }) {
  return (
    <AdminForm action={saveDeliveryZoneAction.bind(null, zone.id ?? null)} submitLabel={zone.id ? "Save zone" : "Create zone"}>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Zone name" name="name"><input id="name" name="name" className={inputClass} defaultValue={zone.name} placeholder="Accra Central" /></Field>
        <Field label="Description" name="description"><input id="description" name="description" className={inputClass} defaultValue={zone.description ?? ""} /></Field>
      </div>
      <fieldset>
        <legend className="mb-2 text-[0.68rem] font-medium uppercase tracking-[0.12em]">Regions</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {Object.entries(REGION_LABELS).map(([v, l]) => (
            <label key={v} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="regions" value={v} defaultChecked={zone.regions.includes(v)} className="h-4 w-4 accent-burgundy" /> {l}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Only these towns / areas (optional)" name="areas" hint="One per line or comma-separated, e.g. East Legon, Osu, Airport. Leave empty to cover the whole region.">
        <textarea id="areas" name="areas" className={`${inputClass} min-h-24 py-2`} defaultValue={zone.areas.join("\n")} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Priority" name="priority" hint="Higher wins when zones overlap (a town list should beat its region)."><input id="priority" name="priority" inputMode="numeric" className={inputClass} defaultValue={zone.priority} /></Field>
        <Field label="Order" name="sortOrder"><input id="sortOrder" name="sortOrder" inputMode="numeric" className={inputClass} defaultValue={zone.sortOrder} /></Field>
        <div className="sm:pt-7"><Toggle name="isActive" label="Active" defaultChecked={zone.isActive} /></div>
      </div>
    </AdminForm>
  );
}

async function Delivery({ searchParams }: { searchParams: PageProps<"/admin/delivery">["searchParams"] }) {
  await requireTeamPage("delivery:write", "/admin/delivery");
  const sp = await searchParams;
  const selected = str(sp.zone);
  const [zones, methods] = await Promise.all([
    db.deliveryZone.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { rates: true } }),
    db.deliveryMethod.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  const zone = zones.find((z) => z.id === selected);

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
      <Card title="Zones">
        <ul className="space-y-1">
          {zones.map((z) => (
            <li key={z.id}>
              <Link href={`/admin/delivery?zone=${z.id}`} aria-current={z.id === selected ? "page" : undefined} className="flex items-center justify-between px-3 py-2 text-sm hover:bg-beige/50 aria-[current=page]:bg-burgundy/10 aria-[current=page]:text-burgundy">
                {z.name}
                {!z.isActive && <Badge>off</Badge>}
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/admin/delivery?zone=new" className="mt-4 inline-block text-sm text-burgundy hover:underline">+ Add a zone</Link>
      </Card>

      <div className="space-y-6">
        {selected === "new" ? (
          <Card title="New zone"><ZoneForm zone={{ name: "", description: null, regions: [], areas: [], priority: 0, sortOrder: zones.length, isActive: true }} /></Card>
        ) : zone ? (
          <>
            <Card title={zone.name}><ZoneForm zone={zone} /></Card>
            <Card title="Fees & delivery times" description="Fees are charged at checkout and recalculated on the server. Leave a method switched off if you don't offer it here.">
              <div className="space-y-6">
                {methods.map((m) => {
                  const r = zone.rates.find((x) => x.methodId === m.id);
                  return (
                    <div key={m.id} className="border border-line p-4">
                      <p className="mb-3 text-sm font-medium">
                        {m.name} {r ? (r.isActive ? <Badge tone="green">{formatGHS(r.fee)}</Badge> : <Badge>off</Badge>) : <Badge>not set</Badge>}
                      </p>
                      <AdminForm action={saveDeliveryRateAction.bind(null, zone.id, m.id)} submitLabel="Save rate" className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-4">
                          <Field label="Fee (GH₵)" name="fee"><input name="fee" aria-label={`${m.name} fee`} inputMode="decimal" className={inputClass} defaultValue={r ? cedis(r.fee) : ""} /></Field>
                          <Field label="Free over (GH₵)" name="freeOverSubtotal"><input name="freeOverSubtotal" aria-label={`${m.name} free over`} inputMode="decimal" className={inputClass} defaultValue={cedis(r?.freeOverSubtotal)} /></Field>
                          <Field label="Earliest (days)" name="etaMinDays"><input name="etaMinDays" aria-label={`${m.name} earliest days`} inputMode="numeric" className={inputClass} defaultValue={r?.etaMinDays ?? 1} /></Field>
                          <Field label="Latest (days)" name="etaMaxDays"><input name="etaMaxDays" aria-label={`${m.name} latest days`} inputMode="numeric" className={inputClass} defaultValue={r?.etaMaxDays ?? 3} /></Field>
                        </div>
                        <Toggle name="isActive" label={`Offer ${m.name.toLowerCase()} in this zone`} defaultChecked={r?.isActive ?? true} />
                      </AdminForm>
                    </div>
                  );
                })}
              </div>
            </Card>
          </>
        ) : (
          <Notice tone="info">Choose a zone to edit its areas and fees. The starting fees are placeholders until you confirm your real delivery prices.</Notice>
        )}
      </div>
    </div>
  );
}

export default function DeliveryPage(props: PageProps<"/admin/delivery">) {
  return (
    <>
      <PageHeader eyebrow="Store" title="Delivery fees" description="Where you deliver, how much it costs and how long it takes. A customer's region and town decide which zone applies." />
      <Suspense fallback={<PageLoading />}>
        <Delivery searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
