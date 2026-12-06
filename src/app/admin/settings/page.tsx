import { Suspense } from "react";
import { saveSettingsAction } from "@/actions/admin/store";
import { AdminForm, Field } from "@/components/admin/form";
import { inputClass } from "@/components/admin/styles";
import { Card, PageHeader, PageLoading } from "@/components/admin/ui";
import { requireTeamPage } from "@/lib/auth/session";
import { db } from "@/lib/database/client";

export const metadata = { title: "Settings" };

const CHANNELS = [
  { value: "mobile_money", label: "Mobile Money (MTN, Telecel, AirtelTigo)" },
  { value: "card", label: "Card (Visa, Mastercard)" },
  { value: "bank_transfer", label: "Bank transfer" },
];

async function Settings() {
  await requireTeamPage("settings:write", "/admin/settings");
  const s = await db.storeSettings.findUnique({ where: { id: "store" } });
  const v = {
    businessName: s?.businessName ?? "Vestir Her",
    tagline: s?.tagline ?? "Wear the Mood.",
    email: s?.email ?? "",
    phone: s?.phone ?? "",
    whatsappNumber: s?.whatsappNumber ? `+${s.whatsappNumber}` : "",
    whatsappGreeting: s?.whatsappGreeting ?? "Hello Vestir Her, I would like assistance with your dresses.",
    address: s?.address ?? "",
    city: s?.city ?? "Accra",
    instagramUrl: s?.instagramUrl ?? "",
    tiktokUrl: s?.tiktokUrl ?? "",
    facebookUrl: s?.facebookUrl ?? "",
    announcements: (s?.announcements ?? []).join("\n"),
    paymentChannels: s?.paymentChannels ?? ["mobile_money", "card"],
    reservationMinutes: s?.reservationMinutes ?? 30,
    lowStockThreshold: s?.lowStockThreshold ?? 2,
  };
  return (
    <AdminForm action={saveSettingsAction} submitLabel="Save settings">
      <Card title="Business">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Business name" name="businessName"><input id="businessName" name="businessName" className={inputClass} defaultValue={v.businessName} /></Field>
          <Field label="Tagline" name="tagline"><input id="tagline" name="tagline" className={inputClass} defaultValue={v.tagline} /></Field>
          <Field label="Customer email" name="email"><input id="email" name="email" type="email" className={inputClass} defaultValue={v.email} /></Field>
          <Field label="Phone" name="phone"><input id="phone" name="phone" inputMode="tel" className={inputClass} defaultValue={v.phone} placeholder="024 123 4567" /></Field>
          <Field label="Address" name="address"><input id="address" name="address" className={inputClass} defaultValue={v.address} /></Field>
          <Field label="City" name="city"><input id="city" name="city" className={inputClass} defaultValue={v.city} /></Field>
        </div>
      </Card>
      <Card title="WhatsApp">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="WhatsApp business number" name="whatsappNumber" hint="Used for every “Order via WhatsApp” and chat button. Ghana number, e.g. 024 123 4567.">
            <input id="whatsappNumber" name="whatsappNumber" inputMode="tel" className={inputClass} defaultValue={v.whatsappNumber} />
          </Field>
          <Field label="Greeting for the chat button" name="whatsappGreeting"><textarea id="whatsappGreeting" name="whatsappGreeting" className={`${inputClass} min-h-20 py-2`} defaultValue={v.whatsappGreeting} /></Field>
        </div>
      </Card>
      <Card title="Social links">
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Instagram" name="instagramUrl"><input id="instagramUrl" name="instagramUrl" className={inputClass} defaultValue={v.instagramUrl} /></Field>
          <Field label="TikTok" name="tiktokUrl"><input id="tiktokUrl" name="tiktokUrl" className={inputClass} defaultValue={v.tiktokUrl} /></Field>
          <Field label="Facebook" name="facebookUrl"><input id="facebookUrl" name="facebookUrl" className={inputClass} defaultValue={v.facebookUrl} /></Field>
        </div>
      </Card>
      <Card title="Announcement bar">
        <Field label="Messages" name="announcements" hint="One per line, up to 6. They rotate at the top of every page. Only promise what you actually offer.">
          <textarea id="announcements" name="announcements" className={`${inputClass} min-h-28 py-2`} defaultValue={v.announcements} />
        </Field>
      </Card>
      <Card title="Checkout & stock">
        <fieldset>
          <legend className="mb-2 text-[0.68rem] font-medium uppercase tracking-[0.12em]">Payment methods offered</legend>
          <div className="space-y-2">
            {CHANNELS.map((c) => (
              <label key={c.value} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="paymentChannels" value={c.value} defaultChecked={v.paymentChannels.includes(c.value)} className="h-4 w-4 accent-burgundy" /> {c.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <Field label="Hold stock for unpaid orders (minutes)" name="reservationMinutes" hint="10–240. Stock returns to sale if payment isn't confirmed in time.">
            <input id="reservationMinutes" name="reservationMinutes" inputMode="numeric" className={inputClass} defaultValue={v.reservationMinutes} />
          </Field>
          <Field label="Default low-stock level" name="lowStockThreshold" hint="Used for new sizes/colours.">
            <input id="lowStockThreshold" name="lowStockThreshold" inputMode="numeric" className={inputClass} defaultValue={v.lowStockThreshold} />
          </Field>
        </div>
      </Card>
    </AdminForm>
  );
}

export default function SettingsPage() {
  return (
    <>
      <PageHeader eyebrow="Store" title="Settings" description="Owner only. Payment keys are not stored here: they live in the hosting environment's secret settings." />
      <Suspense fallback={<PageLoading />}>
        <Settings />
      </Suspense>
    </>
  );
}
