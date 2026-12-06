import Link from "next/link";
import { Suspense } from "react";
import { Notice } from "@/components/admin/form";
import { Badge, ButtonLink, FilterBar, PageHeader, PageLoading, Pager, Table, Td, filterInput } from "@/components/admin/ui";
import { listAdminProducts, pageOf, str } from "@/lib/admin/queries";
import { can } from "@/lib/auth/permissions";
import { requireTeamPage, roleOf } from "@/lib/auth/session";
import { available } from "@/lib/pricing";
import { formatGHS } from "@/lib/utils";

export const metadata = { title: "Products" };

const STATUS_TONE = { ACTIVE: "green", DRAFT: "gold", ARCHIVED: "neutral" } as const;

async function Products({ searchParams }: { searchParams: PageProps<"/admin/products">["searchParams"] }) {
  const session = await requireTeamPage("products:read", "/admin/products");
  const sp = await searchParams;
  const q = str(sp.q);
  const status = str(sp.status);
  const page = pageOf(sp.page);
  const { rows, total, pageCount } = await listAdminProducts({ q, status, page });
  const canWrite = can(roleOf(session), "products:write");
  const qs = (p: number) => `/admin/products?${new URLSearchParams({ ...(q && { q }), ...(status && { status }), page: String(p) })}`;

  return (
    <>
      <PageHeader eyebrow="Catalogue" title="Products" description={`${total} product${total === 1 ? "" : "s"}.`} actions={canWrite && <ButtonLink href="/admin/products/new">Add product</ButtonLink>} />
      {str(sp.deleted) && <div className="mb-5"><Notice tone="success">Product deleted. It stays in past orders.</Notice></div>}
      <FilterBar>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Search
          <input name="q" defaultValue={q} placeholder="Name or SKU" className={filterInput} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Status
          <select name="status" defaultValue={status} className={filterInput}>
            <option value="">All</option>
            <option value="ACTIVE">Active</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </label>
      </FilterBar>
      <Table head={["Product", "Status", "Price", "Available", ""]} empty={q || status ? "No products match." : "No products yet."}>
        {rows.map((p) => {
          const stock = p.variants.reduce((n, v) => n + available({ ...v, isActive: true }), 0);
          const low = p.variants.some((v) => available({ ...v, isActive: true }) <= v.lowStockThreshold);
          return (
            <tr key={p.id}>
              <Td>
                <Link href={`/admin/products/${p.id}`} className="font-medium text-charcoal hover:text-burgundy">{p.name}</Link>
                <span className="block font-mono text-[0.68rem] text-muted">{p.sku}{p.primaryCategory ? ` · ${p.primaryCategory.name}` : ""}</span>
                {p.isDemo && <span className="mt-1 inline-block"><Badge tone="gold">Demo</Badge></span>}
              </Td>
              <Td><Badge tone={STATUS_TONE[p.status]}>{p.status.toLowerCase()}</Badge></Td>
              <Td>
                {p.salePrice ? (
                  <>
                    {formatGHS(p.salePrice)} <s className="text-xs text-muted">{formatGHS(p.price)}</s>
                  </>
                ) : (
                  formatGHS(p.price)
                )}
              </Td>
              <Td>
                {stock} <span className="text-xs text-muted">in {p.variants.length} options</span>
                {low && <span className="ml-2"><Badge tone="red">low</Badge></span>}
              </Td>
              <Td className="text-right">
                <Link href={`/admin/products/${p.id}`} className="text-xs text-burgundy hover:underline">{canWrite ? "Edit" : "View"}</Link>
              </Td>
            </tr>
          );
        })}
      </Table>
      <Pager page={page} pageCount={pageCount} href={qs} />
    </>
  );
}

export default function ProductsPage(props: PageProps<"/admin/products">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Products searchParams={props.searchParams} />
    </Suspense>
  );
}
