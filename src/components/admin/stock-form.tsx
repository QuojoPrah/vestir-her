"use client";

import { useState } from "react";
import type { FormState } from "@/lib/admin/action";
import { AdminForm, Field } from "./form";
import { inputClass } from "./styles";

const MODES = {
  receive: { label: "Received stock", hint: "Units delivered to you. Added to stock on hand.", qty: "Units received" },
  return: { label: "Customer return", hint: "A returned item that can be sold again.", qty: "Units returned" },
  remove: { label: "Remove (damaged, lost…)", hint: "Taken out of stock. A reason is required.", qty: "Units to remove" },
  count: { label: "Set to counted amount", hint: "After a stock count: replaces stock on hand with what you counted.", qty: "Counted on hand" },
} as const;

export function StockForm({ action, onHand, reserved }: { action: (prev: FormState, form: FormData) => Promise<FormState>; onHand: number; reserved: number }) {
  const [mode, setMode] = useState<keyof typeof MODES>("receive");
  return (
    <AdminForm action={action} submitLabel="Record change">
      <fieldset>
        <legend className="mb-2 text-[0.68rem] font-medium uppercase tracking-[0.12em]">What happened?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(Object.keys(MODES) as (keyof typeof MODES)[]).map((m) => (
            <label key={m} className="flex cursor-pointer items-start gap-2 border border-charcoal/15 p-3 text-sm has-checked:border-burgundy has-checked:bg-burgundy/5">
              <input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} className="mt-1 accent-burgundy" />
              <span>
                {MODES[m].label}
                <span className="block text-xs text-muted">{MODES[m].hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={MODES[mode].qty} name="quantity" hint={mode === "count" ? `Now ${onHand}. Can't be below ${reserved} held for unpaid orders.` : reserved ? `${reserved} held for unpaid orders.` : undefined}>
          <input id="quantity" name="quantity" inputMode="numeric" className={inputClass} required key={mode} defaultValue={mode === "count" ? String(onHand) : ""} />
        </Field>
        <Field label={mode === "remove" ? "Reason" : "Note (optional)"} name="note">
          <input id="note" name="note" className={inputClass} maxLength={300} placeholder={mode === "remove" ? "e.g. Damaged at the seam" : "e.g. Delivery from tailor"} />
        </Field>
      </div>
    </AdminForm>
  );
}
