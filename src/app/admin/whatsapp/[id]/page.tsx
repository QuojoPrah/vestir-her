import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { changeWhatsAppStatusAction, saveWhatsAppDetailsAction } from "@/actions/admin/orders";
import { AdminForm, Field, Notice } from "@/components/admin/form";
import { inputClass } from "@/components/admin/styles";
import { WHATSAPP_TONE } from "@/components/admin/status";
import { Badge, Card, PageHeader, PageLoading, formatDate } from "@/components/admin/ui";
import { getWhatsAppRequest } from "@/lib/admin/queries";
import { WHATSAPP_STATUS_LABELS, WHATSAPP_TRANSITIONS } from "@/lib/admin/whatsapp";
import { requireTeamPage } from "@/lib/auth/session";
import { available } from "@/lib/pricing";
import { formatGHS } from "@/lib/utils";
import { REGION_LABELS } from "@/lib/validation/common";

export const metadata = { title: "WhatsApp request" };

const BUTTON_LABELS: Record<string, string> = {
  IN_CONVERSATION: "Customer has messaged us",
  AVAILABILITY_CONFIRMED: "Availability confirmed",
  CANCELLED: "Cancel request",
  EXPIRED: "Mark as no reply",
};

async function Request({ params }: { params: PageProps<"/admin/whatsapp/[id]">["params"] }) {
  const { id } = await params;
  await requireTeamPage("whatsapp:manage", `/admin/whatsapp/${id}`);
  const r = await getWhatsAppRequest(id);
  if (!r) notFound();
  const next = WHATSAPP_TRANSITIONS[r.status];

  return (
    <>
      <PageHeader
        back={{ href: "/admin/whatsapp", label: "WhatsApp requests" }}
        eyebrow={`Opened ${formatDate(r.createdAt, true)}`}
        title={r.requestNumber}
        actions={<Badge tone={WHATSAPP_TONE[r.status]}>{WHATSAPP_STATUS_LABELS[r.status]}</Badge>}
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          {r.status === "LINK_OPENED" && (
            <Notice tone="info">The customer opened WhatsApp with this message. It hasn&apos;t been confirmed that they sent it — look for {r.requestNumber} in the chat before moving it on.</Notice>
          )}
          <Card title="Requested items" description="Prices and stock as estimated when the link was opened. Current stock is shown for checking.">
            <ul className="divide-y divide-line">
              {r.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-4 py-3 text-sm">
                  <span>
                    {i.productName}
                    <span className="block text-xs text-muted">{i.colourName} · {i.sizeName} · <span className="font-mono">{i.sku}</span></span>
                  </span>
                  <span className="whitespace-nowrap text-right">
                    {i.quantity} × {formatGHS(i.unitPrice)}
                    <span className="block text-xs text-muted">{i.variant ? `${available(i.variant)} available now` : "no longer listed"}</span>
                  </span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Estimated subtotal</dt><dd>{formatGHS(r.estimatedSubtotal)}</dd></div>
              {r.estimatedDeliveryFee != null && <div className="flex justify-between"><dt className="text-muted">Estimated delivery</dt><dd>{formatGHS(r.estimatedDeliveryFee)}</dd></div>}
              {r.estimatedTotal != null && <div className="flex justify-between font-medium"><dt>Estimated total</dt><dd>{formatGHS(r.estimatedTotal)}</dd></div>}
            </dl>
          </Card>
          <Card title="Message the customer was given">
            <pre className="whitespace-pre-wrap bg-beige/40 p-4 font-sans text-sm">{r.messageText}</pre>
          </Card>
          <Card title="Update status">
            {next.length ? (
              <div className="flex flex-wrap gap-3">
                {next.map((to) => (
                  <AdminForm key={to} action={changeWhatsAppStatusAction.bind(null, r.id)} submitLabel={BUTTON_LABELS[to] ?? WHATSAPP_STATUS_LABELS[to]} submitVariant={to === "CANCELLED" || to === "EXPIRED" ? "secondary" : "primary"} className="space-y-2">
                    <input type="hidden" name="from" value={r.status} />
                    <input type="hidden" name="to" value={to} />
                  </AdminForm>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">
                {r.convertedOrder ? <>Converted to order <Link className="text-burgundy hover:underline" href={`/admin/orders/${r.convertedOrder.id}`}>{r.convertedOrder.orderNumber}</Link>.</> : "This request is closed."}
              </p>
            )}
            {r.status === "AVAILABILITY_CONFIRMED" && <p className="mt-4 text-xs text-muted">Creating an order and payment link from a request arrives with payments in Milestone 5.</p>}
          </Card>
        </div>
        <div className="space-y-6">
          <Card title="Customer details" description="Fill in from the WhatsApp chat.">
            {r.user && <p className="mb-4 text-xs text-muted">Signed in as {r.user.name} ({r.user.email})</p>}
            <AdminForm action={saveWhatsAppDetailsAction.bind(null, r.id)} submitLabel="Save">
              <Field label="Name" name="customerName">
                <input id="customerName" name="customerName" defaultValue={r.customerName ?? ""} className={inputClass} />
              </Field>
              <Field label="Phone" name="phone">
                <input id="phone" name="phone" defaultValue={r.phone ?? ""} className={inputClass} inputMode="tel" />
              </Field>
              <Field label="Staff note" name="adminNote">
                <textarea id="adminNote" name="adminNote" defaultValue={r.adminNote ?? ""} className={`${inputClass} min-h-24 py-2`} />
              </Field>
            </AdminForm>
            {(r.region || r.city) && <p className="mt-4 text-xs text-muted">Delivery estimate for {[r.city, r.region && REGION_LABELS[r.region]].filter(Boolean).join(", ")}</p>}
            {r.handledBy && <p className="mt-2 text-xs text-muted">Last handled by {r.handledBy.name}</p>}
          </Card>
        </div>
      </div>
    </>
  );
}

export default function WhatsAppRequestPage(props: PageProps<"/admin/whatsapp/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Request params={props.params} />
    </Suspense>
  );
}
