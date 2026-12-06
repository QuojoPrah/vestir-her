import Link from "next/link";
import { Suspense } from "react";
import { ORDER_TONE, PAYMENT_LABELS, PAYMENT_TONE } from "@/components/admin/status";
import { Badge, FilterBar, PageHeader, PageLoading, Pager, Table, Td, filterInput, formatDate } from "@/components/admin/ui";
import { ORDER_STATUS_LABELS } from "@/lib/admin/orders";
import { listOrders, pageOf, str } from "@/lib/admin/queries";
import { requireTeamPage } from "@/lib/auth/session";
import { formatGHS } from "@/lib/utils";

export const metadata = { title: "Orders" };

async function Orders({ searchParams }: { searchParams: PageProps<"/admin/orders">["searchParams"] }) {
  await requireTeamPage("orders:read", "/admin/orders");
  const sp = await searchParams;
  const q = str(sp.q);
  const status = str(sp.status);
  const page = pageOf(sp.page);
  const { rows, total, pageCount } = await listOrders({ q, status, page });
  const qs = (p: number) => `/admin/orders?${new URLSearchParams({ ...(q && { q }), ...(status && { status }), page: String(p) })}`;

  return (
    <>
      <PageHeader
        eyebrow="Sales"
        title="Orders"
        description={<>Website orders. An order is only marked <strong>paid</strong> after the payment provider confirms it on the server. {total} found.</>}
      />
      <FilterBar>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Search
          <input name="q" defaultValue={q} placeholder="Order number, email, phone, surname" className={`${filterInput} sm:w-72`} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Status
          <select name="status" defaultValue={status} className={filterInput}>
            <option value="">All</option>
            <option value="open">To fulfil (paid, not delivered)</option>
            {Object.entries(ORDER_STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </FilterBar>
      <Table head={["Order", "Customer", "Status", "Payment", "Total", "Placed"]} empty={q || status ? "No orders match." : "No orders yet. Orders appear here once checkout opens (Milestone 5)."}>
        {rows.map((o) => (
          <tr key={o.id}>
            <Td>
              <Link href={`/admin/orders/${o.id}`} className="font-mono text-xs font-medium text-burgundy hover:underline">{o.orderNumber}</Link>
              <span className="block text-xs text-muted">{o._count.items} item{o._count.items === 1 ? "" : "s"}{o.source !== "WEBSITE" && ` · ${o.source.toLowerCase()}`}</span>
            </Td>
            <Td>
              {o.firstName} {o.lastName}
              <span className="block text-xs text-muted">{o.city}</span>
            </Td>
            <Td><Badge tone={ORDER_TONE[o.status]}>{ORDER_STATUS_LABELS[o.status]}</Badge></Td>
            <Td><Badge tone={PAYMENT_TONE[o.paymentStatus]}>{PAYMENT_LABELS[o.paymentStatus]}</Badge></Td>
            <Td>{formatGHS(o.total)}</Td>
            <Td className="whitespace-nowrap text-xs">{formatDate(o.createdAt, true)}</Td>
          </tr>
        ))}
      </Table>
      <Pager page={page} pageCount={pageCount} href={qs} />
    </>
  );
}

export default function OrdersPage(props: PageProps<"/admin/orders">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Orders searchParams={props.searchParams} />
    </Suspense>
  );
}
