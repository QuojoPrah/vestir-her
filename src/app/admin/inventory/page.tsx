import Link from "next/link";
import { Suspense } from "react";
import { Badge, FilterBar, PageHeader, PageLoading, Pager, Table, Td, filterInput } from "@/components/admin/ui";
import { listInventory, pageOf, str } from "@/lib/admin/queries";
import { requireTeamPage } from "@/lib/auth/session";

export const metadata = { title: "Inventory" };

async function Inventory({ searchParams }: { searchParams: PageProps<"/admin/inventory">["searchParams"] }) {
  await requireTeamPage("inventory:write", "/admin/inventory");
  const sp = await searchParams;
  const q = str(sp.q);
  const low = str(sp.low) === "1";
  const page = pageOf(sp.page);
  const { rows, total, pageCount } = await listInventory({ q, low, page });
  const qs = (p: number) => `/admin/inventory?${new URLSearchParams({ ...(q && { q }), ...(low && { low: "1" }), page: String(p) })}`;

  return (
    <>
      <PageHeader
        eyebrow="Catalogue"
        title="Inventory"
        description="Stock for every size and colour, lowest first. “Held” units are reserved for orders waiting for payment and can't be sold twice."
      />
      <FilterBar>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Search
          <input name="q" defaultValue={q} placeholder="Product or SKU" className={filterInput} />
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="low" value="1" defaultChecked={low} className="h-4 w-4 accent-burgundy" /> Low stock only
        </label>
      </FilterBar>
      <p className="mb-3 text-xs text-muted">{total} item{total === 1 ? "" : "s"}</p>
      <Table head={["Item", "SKU", "On hand", "Held", "Available", ""]} empty={low ? "Nothing is low on stock." : "No items match."}>
        {rows.map((v) => {
          const avail = v.stockOnHand - v.stockReserved;
          return (
            <tr key={v.id} className={v.isActive ? "" : "opacity-60"}>
              <Td>
                <Link href={`/admin/products/${v.productId}`} className="font-medium hover:text-burgundy">{v.productName}</Link>
                <span className="block text-xs text-muted">{v.colour} · {v.size}{!v.isActive && " · hidden"}</span>
              </Td>
              <Td className="font-mono text-xs">{v.sku}</Td>
              <Td>{v.stockOnHand}</Td>
              <Td>{v.stockReserved || "—"}</Td>
              <Td>
                {avail}{" "}
                {v.isActive && (avail <= 0 ? <Badge tone="red">sold out</Badge> : avail <= v.lowStockThreshold ? <Badge tone="gold">low</Badge> : null)}
              </Td>
              <Td className="text-right">
                <Link href={`/admin/inventory/${v.id}`} className="text-xs text-burgundy hover:underline">Adjust</Link>
              </Td>
            </tr>
          );
        })}
      </Table>
      <Pager page={page} pageCount={pageCount} href={qs} />
    </>
  );
}

export default function InventoryPage(props: PageProps<"/admin/inventory">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Inventory searchParams={props.searchParams} />
    </Suspense>
  );
}
