import Link from "next/link";
import { Suspense } from "react";
import { ORDER_TONE, WHATSAPP_TONE } from "@/components/admin/status";
import { Badge, Card, PageHeader, PageLoading, Stat, formatDate } from "@/components/admin/ui";
import { ORDER_STATUS_LABELS } from "@/lib/admin/orders";
import { WHATSAPP_STATUS_LABELS } from "@/lib/admin/whatsapp";
import { can } from "@/lib/auth/permissions";
import { requireTeamPage, roleOf } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { formatGHS } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

async function Overview() {
  const session = await requireTeamPage("dashboard:view");
  const role = roleOf(session);
  const since = daysAgo(30);
  const [toFulfil, awaiting, whatsapp, lowStock, revenue30, orders30, recentOrders, requests, pendingReviews] = await Promise.all([
    db.order.count({ where: { status: { in: ["PAID", "PROCESSING", "READY_FOR_DISPATCH"] } } }),
    db.order.count({ where: { status: "PENDING_PAYMENT" } }),
    db.whatsAppOrderRequest.count({ where: { status: { in: ["LINK_OPENED", "IN_CONVERSATION", "AVAILABILITY_CONFIRMED"] } } }),
    db.$queryRaw<{ id: string; sku: string; name: string; size: string; colour: string; available: number }[]>`
      SELECT v.id, v.sku, p.name, s.name AS size, c.name AS colour, (v."stockOnHand" - v."stockReserved")::int AS available
      FROM "ProductVariant" v JOIN "Product" p ON p.id = v."productId" JOIN "Size" s ON s.id = v."sizeId" JOIN "Colour" c ON c.id = v."colourId"
      WHERE v."isActive" AND p."deletedAt" IS NULL AND p.status = 'ACTIVE' AND v."stockOnHand" - v."stockReserved" <= v."lowStockThreshold"
      ORDER BY available, p.name LIMIT 8`,
    db.order.aggregate({ where: { paymentStatus: { in: ["PAID", "PARTIALLY_REFUNDED"] }, paidAt: { gte: since } }, _sum: { total: true } }),
    db.order.count({ where: { paymentStatus: { in: ["PAID", "PARTIALLY_REFUNDED"] }, paidAt: { gte: since } } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, orderNumber: true, firstName: true, lastName: true, status: true, total: true, createdAt: true } }),
    db.whatsAppOrderRequest.findMany({ where: { status: { in: ["LINK_OPENED", "IN_CONVERSATION", "AVAILABILITY_CONFIRMED"] } }, orderBy: { createdAt: "desc" }, take: 6, select: { id: true, requestNumber: true, status: true, customerName: true, createdAt: true } }),
    db.review.count({ where: { status: "PENDING" } }),
  ]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Paid sales, last 30 days" value={formatGHS(revenue30._sum.total ?? 0)} />
        <Stat label="Paid orders, last 30 days" value={orders30} />
        <Stat label="Orders to fulfil" value={toFulfil} href="/admin/orders?status=open" tone={toFulfil ? "alert" : undefined} />
        <Stat label="WhatsApp requests to follow up" value={whatsapp} href={can(role, "whatsapp:manage") ? "/admin/whatsapp" : undefined} tone={whatsapp ? "alert" : undefined} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Recent orders" actions={<Link href="/admin/orders" className="text-xs text-burgundy hover:underline">All orders</Link>}>
          {recentOrders.length ? (
            <ul className="divide-y divide-line text-sm">
              {recentOrders.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span>
                    <Link href={`/admin/orders/${o.id}`} className="font-mono text-xs text-burgundy hover:underline">{o.orderNumber}</Link>
                    <span className="block text-xs text-muted">{o.firstName} {o.lastName} · {formatDate(o.createdAt, true)}</span>
                  </span>
                  <span className="text-right">
                    <Badge tone={ORDER_TONE[o.status]}>{ORDER_STATUS_LABELS[o.status]}</Badge>
                    <span className="block text-xs">{formatGHS(o.total)}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No orders yet. Checkout opens in Milestone 5.</p>
          )}
          {awaiting > 0 && <p className="mt-3 text-xs text-muted">{awaiting} order{awaiting === 1 ? " is" : "s are"} waiting for payment confirmation.</p>}
        </Card>
        <Card title="WhatsApp follow-ups" actions={can(role, "whatsapp:manage") && <Link href="/admin/whatsapp" className="text-xs text-burgundy hover:underline">All requests</Link>}>
          {requests.length ? (
            <ul className="divide-y divide-line text-sm">
              {requests.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span>
                    <Link href={`/admin/whatsapp/${r.id}`} className="font-mono text-xs text-burgundy hover:underline">{r.requestNumber}</Link>
                    <span className="block text-xs text-muted">{r.customerName ?? "Name not known yet"} · {formatDate(r.createdAt, true)}</span>
                  </span>
                  <Badge tone={WHATSAPP_TONE[r.status]}>{WHATSAPP_STATUS_LABELS[r.status]}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Nothing to follow up.</p>
          )}
        </Card>
        <Card title="Low stock" description="Available units at or below each item's low-stock level." actions={can(role, "inventory:write") && <Link href="/admin/inventory?low=1" className="text-xs text-burgundy hover:underline">Inventory</Link>}>
          {lowStock.length ? (
            <ul className="divide-y divide-line text-sm">
              {lowStock.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span>
                    {v.name}
                    <span className="block text-xs text-muted">{v.colour} · {v.size} · <span className="font-mono">{v.sku}</span></span>
                  </span>
                  {v.available <= 0 ? <Badge tone="red">sold out</Badge> : <Badge tone="gold">{v.available} left</Badge>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Everything is well stocked.</p>
          )}
        </Card>
        {can(role, "reviews:moderate") && (
          <Card title="Reviews waiting">
            <p className="text-sm">
              {pendingReviews ? <Link href="/admin/reviews" className="text-burgundy hover:underline">{pendingReviews} review{pendingReviews === 1 ? "" : "s"} to check</Link> : <span className="text-muted">None waiting.</span>}
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}

export default function AdminHome() {
  return (
    <>
      <PageHeader eyebrow="Overview" title="Dashboard" description="Live figures. Sales only count orders whose payment was confirmed by the payment provider." />
      <Suspense fallback={<PageLoading />}>
        <Overview />
      </Suspense>
    </>
  );
}
