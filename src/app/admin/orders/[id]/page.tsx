import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { changeOrderStatusAction, saveOrderNoteAction } from "@/actions/admin/orders";
import { AdminForm, Notice } from "@/components/admin/form";
import { inputClass } from "@/components/admin/styles";
import { OrderStatusForm } from "@/components/admin/status-form";
import { ORDER_TONE, PAYMENT_LABELS, PAYMENT_TONE } from "@/components/admin/status";
import { Badge, Card, PageHeader, PageLoading, Table, Td, formatDate } from "@/components/admin/ui";
import { ORDER_STATUS_LABELS, ORDER_TRANSITIONS } from "@/lib/admin/orders";
import { getOrder } from "@/lib/admin/queries";
import { can } from "@/lib/auth/permissions";
import { requireTeamPage, roleOf } from "@/lib/auth/session";
import { formatGHS } from "@/lib/utils";
import { REGION_LABELS } from "@/lib/validation/common";

export const metadata = { title: "Order" };

const NOTIFIABLE = ["PROCESSING", "READY_FOR_DISPATCH", "SHIPPED", "DELIVERED", "CANCELLED"];

async function OrderDetail({ params }: { params: PageProps<"/admin/orders/[id]">["params"] }) {
  const { id } = await params;
  const session = await requireTeamPage("orders:read", `/admin/orders/${id}`);
  const order = await getOrder(id);
  if (!order) notFound();
  const canUpdate = can(roleOf(session), "orders:update");
  const next = ORDER_TRANSITIONS[order.status];

  return (
    <>
      <PageHeader
        back={{ href: "/admin/orders", label: "Orders" }}
        eyebrow={`Placed ${formatDate(order.createdAt, true)}`}
        title={order.orderNumber}
        actions={
          <>
            <Badge tone={ORDER_TONE[order.status]}>{ORDER_STATUS_LABELS[order.status]}</Badge>
            <Badge tone={PAYMENT_TONE[order.paymentStatus]}>Payment: {PAYMENT_LABELS[order.paymentStatus]}</Badge>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card title="Items">
            <ul className="divide-y divide-line">
              {order.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-4 py-3 text-sm">
                  <span>
                    {i.productName}
                    <span className="block text-xs text-muted">{i.colourName} · {i.sizeName} · <span className="font-mono">{i.sku}</span></span>
                  </span>
                  <span className="whitespace-nowrap text-right">
                    {i.quantity} × {formatGHS(i.unitPrice)}
                    <span className="block font-medium">{formatGHS(i.lineTotal)}</span>
                  </span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatGHS(order.subtotal)}</dd></div>
              {order.discountTotal > 0 && <div className="flex justify-between"><dt className="text-muted">Discount {order.couponCode && `(${order.couponCode})`}</dt><dd>−{formatGHS(order.discountTotal)}</dd></div>}
              <div className="flex justify-between"><dt className="text-muted">Delivery ({order.deliveryMethodName})</dt><dd>{formatGHS(order.deliveryFee)}</dd></div>
              <div className="flex justify-between text-base font-medium"><dt>Total</dt><dd>{formatGHS(order.total)}</dd></div>
            </dl>
          </Card>

          {canUpdate && (
            <Card title="Update status">
              {next.length ? (
                <OrderStatusForm
                  action={changeOrderStatusAction.bind(null, order.id)}
                  from={order.status}
                  options={next.map((s) => ({ value: s, label: ORDER_STATUS_LABELS[s] }))}
                  notifiable={NOTIFIABLE}
                  tracking={{ courier: order.courier ?? "", trackingNumber: order.trackingNumber ?? "", trackingUrl: order.trackingUrl ?? "" }}
                />
              ) : (
                <p className="text-sm text-muted">This order is {ORDER_STATUS_LABELS[order.status].toLowerCase()}; there are no further steps.</p>
              )}
              {order.status === "PENDING_PAYMENT" && (
                <div className="mt-4">
                  <Notice tone="info">Orders become “Paid” only when the payment provider confirms the payment on the server. They can&apos;t be marked paid by hand.</Notice>
                </div>
              )}
              {order.paymentStatus === "PAID" && order.status !== "REFUNDED" && (
                <p className="mt-4 text-xs text-muted">To cancel a paid order, refund it first. Refunds arrive with payments in Milestone 5.</p>
              )}
            </Card>
          )}

          <Card title="Timeline">
            <ol className="space-y-4 text-sm">
              {order.statusHistory.map((h) => (
                <li key={h.id} className="border-l-2 border-line pl-4">
                  <p className="font-medium">{ORDER_STATUS_LABELS[h.toStatus]}</p>
                  <p className="text-xs text-muted">
                    {formatDate(h.createdAt, true)} · {h.changedBy?.name ?? "System"}
                    {h.customerNotified && " · customer emailed"}
                  </p>
                  {h.note && <p className="mt-1 text-sm">{h.note}</p>}
                </li>
              ))}
            </ol>
          </Card>

          <Card title="Payments" description="Attempts recorded from the payment provider.">
            <Table head={["Reference", "Provider", "Status", "Amount", "When"]} empty="No payment attempts.">
              {order.payments.map((p) => (
                <tr key={p.id}>
                  <Td className="font-mono text-xs">{p.reference}</Td>
                  <Td>{p.provider.toLowerCase()}{p.channel && <span className="block text-xs text-muted">{p.channel.replace("_", " ")} {p.channelDetail}</span>}</Td>
                  <Td>{p.status.toLowerCase()}{p.failureReason && <span className="block text-xs text-danger">{p.failureReason}</span>}</Td>
                  <Td>{formatGHS(p.amount)}{p.amountRefunded > 0 && <span className="block text-xs text-muted">refunded {formatGHS(p.amountRefunded)}</span>}</Td>
                  <Td className="text-xs">{formatDate(p.verifiedAt ?? p.createdAt, true)}</Td>
                </tr>
              ))}
            </Table>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Customer">
            <p className="text-sm">
              {order.firstName} {order.lastName}
              {order.user && <Link href={`/admin/customers/${order.user.id}`} className="ml-2 text-xs text-burgundy hover:underline">account</Link>}
            </p>
            <p className="mt-1 text-sm"><a href={`mailto:${order.email}`} className="hover:text-burgundy">{order.email}</a></p>
            <p className="text-sm"><a href={`tel:${order.phone}`} className="hover:text-burgundy">{order.phone}</a></p>
            {order.whatsappRequest && (
              <p className="mt-2 text-xs text-muted">From WhatsApp request <Link href={`/admin/whatsapp/${order.whatsappRequest.id}`} className="text-burgundy hover:underline">{order.whatsappRequest.requestNumber}</Link></p>
            )}
          </Card>
          <Card title="Delivery">
            <address className="space-y-0.5 text-sm not-italic">
              <p>{order.street}</p>
              {order.landmark && <p>Near {order.landmark}</p>}
              <p>{order.city}, {REGION_LABELS[order.region]}</p>
              {order.digitalAddress && <p className="font-mono text-xs">{order.digitalAddress}</p>}
            </address>
            {order.deliveryInstructions && <p className="mt-3 text-sm text-muted">“{order.deliveryInstructions}”</p>}
            <p className="mt-3 text-xs text-muted">{order.deliveryMethodName}{order.deliveryEtaText && ` · ${order.deliveryEtaText}`}</p>
            {order.trackingNumber && (
              <p className="mt-2 text-sm">
                {order.courier} {order.trackingUrl ? <a href={order.trackingUrl} target="_blank" rel="noreferrer" className="text-burgundy underline">{order.trackingNumber}</a> : order.trackingNumber}
              </p>
            )}
          </Card>
          {order.customerNote && <Card title="Customer's note"><p className="text-sm">{order.customerNote}</p></Card>}
          <Card title="Staff note" description="Only the team sees this.">
            {canUpdate ? (
              <AdminForm action={saveOrderNoteAction.bind(null, order.id)} submitLabel="Save note">
                <textarea name="internalNote" aria-label="Staff note" defaultValue={order.internalNote ?? ""} className={`${inputClass} min-h-28 py-2`} maxLength={2000} />
              </AdminForm>
            ) : (
              <p className="text-sm">{order.internalNote ?? "—"}</p>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

export default function OrderPage(props: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <OrderDetail params={props.params} />
    </Suspense>
  );
}
