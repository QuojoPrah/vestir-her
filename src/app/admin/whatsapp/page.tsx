import Link from "next/link";
import { Suspense } from "react";
import { WHATSAPP_TONE } from "@/components/admin/status";
import { Badge, FilterBar, PageHeader, PageLoading, Pager, Table, Td, filterInput, formatDate } from "@/components/admin/ui";
import { listWhatsAppRequests, pageOf, str } from "@/lib/admin/queries";
import { WHATSAPP_STATUS_LABELS } from "@/lib/admin/whatsapp";
import { requireTeamPage } from "@/lib/auth/session";
import { formatGHS } from "@/lib/utils";

export const metadata = { title: "WhatsApp requests" };

async function Requests({ searchParams }: { searchParams: PageProps<"/admin/whatsapp">["searchParams"] }) {
  await requireTeamPage("whatsapp:manage", "/admin/whatsapp");
  const sp = await searchParams;
  const q = str(sp.q);
  const status = str(sp.status);
  const page = pageOf(sp.page);
  const { rows, total, pageCount } = await listWhatsAppRequests({ q, status, page });
  const qs = (p: number) => `/admin/whatsapp?${new URLSearchParams({ ...(q && { q }), ...(status && { status }), page: String(p) })}`;

  return (
    <>
      <PageHeader
        eyebrow="Sales"
        title="WhatsApp requests"
        description="Created when a customer taps “Order via WhatsApp”. That only opens WhatsApp with a prepared message — we can't tell whether they sent it. Match the request number in the chat, then update the status."
      />
      <FilterBar>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Search
          <input name="q" defaultValue={q} placeholder="WA number, name, phone" className={filterInput} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Status
          <select name="status" defaultValue={status} className={filterInput}>
            <option value="">Open (needs follow-up)</option>
            <option value="all">All</option>
            {Object.entries(WHATSAPP_STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </FilterBar>
      <p className="mb-3 text-xs text-muted">{total} request{total === 1 ? "" : "s"}</p>
      <Table head={["Request", "Customer", "Status", "Estimate", "Opened"]} empty="No requests here.">
        {rows.map((r) => (
          <tr key={r.id}>
            <Td>
              <Link href={`/admin/whatsapp/${r.id}`} className="font-mono text-xs font-medium text-burgundy hover:underline">{r.requestNumber}</Link>
              <span className="block text-xs text-muted">{r._count.items} item{r._count.items === 1 ? "" : "s"} · from {r.source === "CART" ? "bag" : "product page"}</span>
            </Td>
            <Td>
              {r.customerName ?? <span className="text-muted">Unknown</span>}
              {r.phone && <span className="block text-xs text-muted">{r.phone}</span>}
            </Td>
            <Td>
              <Badge tone={WHATSAPP_TONE[r.status]}>{WHATSAPP_STATUS_LABELS[r.status]}</Badge>
              {r.handledBy && <span className="block text-[0.68rem] text-muted">{r.handledBy.name}</span>}
            </Td>
            <Td>{formatGHS(r.estimatedSubtotal)}</Td>
            <Td className="whitespace-nowrap text-xs">{formatDate(r.createdAt, true)}</Td>
          </tr>
        ))}
      </Table>
      <Pager page={page} pageCount={pageCount} href={qs} />
    </>
  );
}

export default function WhatsAppPage(props: PageProps<"/admin/whatsapp">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Requests searchParams={props.searchParams} />
    </Suspense>
  );
}
