import { saveCouponAction } from "@/actions/admin/store";
import { AdminForm, Field, Notice, Toggle } from "./form";
import { inputClass } from "./styles";
import { cedis, dateTimeInput } from "./ui";

export type CouponValues = {
  id?: string;
  code: string;
  description: string | null;
  type: "PERCENTAGE" | "FIXED_AMOUNT";
  value: number;
  minSubtotal: number | null;
  maxDiscount: number | null;
  startsAt: Date | null;
  endsAt: Date | null;
  usageLimit: number | null;
  perCustomerLimit: number | null;
  isActive: boolean;
  usedCount: number;
};

export function CouponForm({ c }: { c: CouponValues }) {
  const locked = c.usedCount > 0;
  return (
    <AdminForm action={saveCouponAction.bind(null, c.id ?? null)} submitLabel={c.id ? "Save coupon" : "Create coupon"} className="border border-line bg-white p-5 sm:p-6">
      {locked && <Notice tone="info">Used {c.usedCount} time{c.usedCount === 1 ? "" : "s"}, so the code, type and value are fixed. Switch it off and create a new coupon to change them.</Notice>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Code" name="code" hint="Customers type this at checkout. Not case-sensitive.">
          <input id="code" name="code" className={`${inputClass} font-mono uppercase`} defaultValue={c.code} readOnly={locked} required />
        </Field>
        <Field label="Description (staff only)" name="description">
          <input id="description" name="description" className={inputClass} defaultValue={c.description ?? ""} />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Type" name="type">
          {locked ? (
            <>
              <input type="hidden" name="type" value={c.type} />
              <p className="min-h-11 py-3 text-sm">{c.type === "PERCENTAGE" ? "Percentage off" : "Fixed amount off"}</p>
            </>
          ) : (
            <select id="type" name="type" className={inputClass} defaultValue={c.type}>
              <option value="PERCENTAGE">Percentage off</option>
              <option value="FIXED_AMOUNT">Fixed amount off (GH₵)</option>
            </select>
          )}
        </Field>
        <Field label="Value" name="value" hint="Percent (e.g. 10) or cedis (e.g. 50).">
          <input id="value" name="value" inputMode="decimal" className={inputClass} defaultValue={c.id ? (c.type === "PERCENTAGE" ? String(c.value) : cedis(c.value)) : ""} readOnly={locked} required />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Minimum bag total (GH₵)" name="minSubtotal"><input id="minSubtotal" name="minSubtotal" inputMode="decimal" className={inputClass} defaultValue={cedis(c.minSubtotal)} /></Field>
        <Field label="Maximum discount (GH₵)" name="maxDiscount" hint="Percentage coupons only."><input id="maxDiscount" name="maxDiscount" inputMode="decimal" className={inputClass} defaultValue={cedis(c.maxDiscount)} /></Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Starts" name="startsAt"><input id="startsAt" name="startsAt" type="datetime-local" className={inputClass} defaultValue={dateTimeInput(c.startsAt)} /></Field>
        <Field label="Ends" name="endsAt"><input id="endsAt" name="endsAt" type="datetime-local" className={inputClass} defaultValue={dateTimeInput(c.endsAt)} /></Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Total uses allowed" name="usageLimit" hint="Empty = unlimited."><input id="usageLimit" name="usageLimit" inputMode="numeric" className={inputClass} defaultValue={c.usageLimit ?? ""} /></Field>
        <Field label="Uses per customer" name="perCustomerLimit" hint="Counted by email."><input id="perCustomerLimit" name="perCustomerLimit" inputMode="numeric" className={inputClass} defaultValue={c.perCustomerLimit ?? ""} /></Field>
      </div>
      <Toggle name="isActive" label="Active" defaultChecked={c.isActive} />
    </AdminForm>
  );
}
