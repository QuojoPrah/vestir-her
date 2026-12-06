import { Suspense } from "react";
import { db } from "@/lib/database/client";
import { requireTeamPage } from "@/lib/auth/session";
import { formatGHS } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

async function Overview() {
  await requireTeamPage("dashboard:view");
  const [products, variants, lowStock, customers, pendingOrders, whatsapp, revenue, subscribers] = await Promise.all([
    db.product.count({ where: { deletedAt: null } }),
    db.productVariant.aggregate({ where: { isActive: true }, _sum: { stockOnHand: true }, _count: true }),
    db.$queryRaw<{ count: bigint }[]>`SELECT count(*) FROM "ProductVariant" WHERE "isActive" AND "stockOnHand" - "stockReserved" <= "lowStockThreshold"`,
    db.user.count({ where: { role: "CUSTOMER" } }),
    db.order.count({ where: { status: { in: ["PENDING_PAYMENT", "PAID", "PROCESSING"] } } }),
    db.whatsAppOrderRequest.count({ where: { status: { in: ["LINK_OPENED", "IN_CONVERSATION", "AVAILABILITY_CONFIRMED"] } } }),
    db.order.aggregate({ where: { paymentStatus: "PAID" }, _sum: { total: true } }),
    db.newsletterSubscriber.count({ where: { status: "SUBSCRIBED" } }),
  ]);
  const stats = [
    { label: "Revenue (paid orders)", value: formatGHS(revenue._sum.total ?? 0) },
    { label: "Open orders", value: pendingOrders },
    { label: "WhatsApp requests to follow up", value: whatsapp },
    { label: "Customers", value: customers },
    { label: "Products", value: products },
    { label: "Units in stock", value: `${variants._sum.stockOnHand ?? 0} across ${variants._count} variants` },
    { label: "Low-stock variants", value: Number(lowStock[0]?.count ?? 0) },
    { label: "Newsletter subscribers", value: subscribers },
  ];
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((s) => (
        <li key={s.label} className="border border-line bg-white p-6">
          <p className="text-[0.68rem] uppercase tracking-[0.14em] text-muted">{s.label}</p>
          <p className="mt-3 font-display text-3xl text-charcoal">{s.value}</p>
        </li>
      ))}
    </ul>
  );
}

export default function AdminHome() {
  return (
    <>
      <p className="eyebrow text-gold">Overview</p>
      <h1 className="mt-3 text-4xl">Dashboard</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Live figures from the database. Product, order, WhatsApp-request and settings management are built in Milestone 4.
      </p>
      <div className="mt-8">
        <Suspense fallback={<div className="h-40 animate-pulse bg-beige/60" />}>
          <Overview />
        </Suspense>
      </div>
    </>
  );
}
