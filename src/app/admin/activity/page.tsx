import { Suspense } from "react";
import { FilterBar, PageHeader, PageLoading, Pager, Table, Td, filterInput, formatDate } from "@/components/admin/ui";
import { ADMIN_PAGE_SIZE, pageOf, str } from "@/lib/admin/queries";
import { requireTeamPage } from "@/lib/auth/session";
import { db } from "@/lib/database/client";

export const metadata = { title: "Activity log" };

async function Activity({ searchParams }: { searchParams: PageProps<"/admin/activity">["searchParams"] }) {
  await requireTeamPage("team:manage", "/admin/activity");
  const sp = await searchParams;
  const entity = str(sp.entity);
  const page = pageOf(sp.page);
  const where = entity ? { entity } : {};
  const [total, rows, entities] = await Promise.all([
    db.auditLog.count({ where }),
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * ADMIN_PAGE_SIZE, take: ADMIN_PAGE_SIZE, include: { actor: { select: { name: true } } } }),
    db.auditLog.findMany({ distinct: ["entity"], select: { entity: true }, orderBy: { entity: "asc" } }),
  ]);
  return (
    <>
      <FilterBar>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Type
          <select name="entity" defaultValue={entity} className={filterInput}>
            <option value="">Everything</option>
            {entities.map((e) => <option key={e.entity} value={e.entity}>{e.entity}</option>)}
          </select>
        </label>
      </FilterBar>
      <Table head={["When", "Who", "Action", "Details"]} empty="Nothing recorded yet.">
        {rows.map((r) => (
          <tr key={r.id}>
            <Td className="whitespace-nowrap text-xs">{formatDate(r.createdAt, true)}</Td>
            <Td>{r.actor?.name ?? "System"}</Td>
            <Td className="font-mono text-xs">{r.action}</Td>
            <Td className="max-w-md truncate font-mono text-[0.68rem] text-muted">{r.data ? JSON.stringify(r.data) : ""}</Td>
          </tr>
        ))}
      </Table>
      <Pager page={page} pageCount={Math.ceil(total / ADMIN_PAGE_SIZE)} href={(p) => `/admin/activity?${new URLSearchParams({ ...(entity && { entity }), page: String(p) })}`} />
    </>
  );
}

export default function ActivityPage(props: PageProps<"/admin/activity">) {
  return (
    <>
      <PageHeader eyebrow="Store" title="Activity log" description="Every change made in the dashboard, newest first. Entries can't be edited." />
      <Suspense fallback={<PageLoading />}>
        <Activity searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
