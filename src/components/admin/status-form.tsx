"use client";

import { useState } from "react";
import type { FormState } from "@/lib/admin/action";
import { AdminForm, Field } from "./form";
import { inputClass } from "./styles";

/** Moves an order on. Only the next allowed steps are offered; the server checks again. */
export function OrderStatusForm({
  action,
  from,
  options,
  notifiable,
  tracking,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  from: string;
  options: { value: string; label: string }[];
  notifiable: string[];
  tracking: { courier: string; trackingNumber: string; trackingUrl: string };
}) {
  const [to, setTo] = useState(options[0]?.value ?? "");
  return (
    <AdminForm action={action} submitLabel="Update status" confirm={to === "CANCELLED" ? "Cancel this order? Any held stock goes back on sale." : undefined}>
      <input type="hidden" name="from" value={from} />
      <Field label="Move to" name="to">
        <select id="to" name="to" className={inputClass} value={to} onChange={(e) => setTo(e.target.value)}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </Field>
      {(to === "SHIPPED" || to === "READY_FOR_DISPATCH") && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Courier / rider" name="courier">
            <input id="courier" name="courier" className={inputClass} defaultValue={tracking.courier} />
          </Field>
          <Field label="Tracking number" name="trackingNumber">
            <input id="trackingNumber" name="trackingNumber" className={inputClass} defaultValue={tracking.trackingNumber} />
          </Field>
          <Field label="Tracking link" name="trackingUrl">
            <input id="trackingUrl" name="trackingUrl" className={inputClass} defaultValue={tracking.trackingUrl} placeholder="https://…" />
          </Field>
        </div>
      )}
      <Field label="Note for the timeline (optional)" name="note">
        <input id="note" name="note" className={inputClass} maxLength={500} />
      </Field>
      {notifiable.includes(to) && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="notify" defaultChecked className="h-4 w-4 accent-burgundy" /> Email the customer about this update
        </label>
      )}
    </AdminForm>
  );
}
