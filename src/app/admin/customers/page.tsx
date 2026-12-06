import Link from "next/link";
import { Suspense } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { FilterBar, PageHeader, PageLoading, Pager, Table, Td, filterInput, formatDate } from "@/components/admin/ui";
import { ADMIN_PAGE_SIZE, pageOf, str } from "@/lib/admin/queries";
import { can } from "@/lib/auth/permissions";
import { requireTeamPage, roleOf } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { maskEmail } from "@/lib/utils";

export const metadata = { title: "Customers" };

async function Customers({ searchParams }: { searchParams: PageProps<"/admin/customers">["searchParams"] }) {
  const session = await requireTeamPage("customers:read", "/admin/customers");
  const sensitive = can(roleOf(session), "customers:read-sensitive");
  const sp = await searchParams;
  const q = str(sp.q);
  const page = pageOf(sp.page);
  const where: Prisma.UserWhereInput = {
    role: "CUSTOMER",
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { phone: { contains: q.replace(/\s/g, "") } }] } : {}),
  };
  const [total, rows] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      select: { id: true, name: true, email: true, phone: true, createdAt: true, _count: { select: { orders: true } } },
    }),
  ]);
  const pageCount = Math.ceil(total / ADMIN_PAGE_SIZE);

  return (
    <>
      <PageHeader eyebrow="Sales" title="Customers" description={`${total} customer account${total === 1 ? "" : "s"}.${sensitive ? "" : " Contact details are partly hidden for your role."}`} />
      <FilterBar>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Search
          <input name="q" defaultValue={q} placeholder="Name, email or phone" className={`${filterInput} sm:w-72`} />
        </label>
      </FilterBar>
      <Table head={["Customer", "Contact", "Orders", "Joined"]} empty={q ? "No customers match." : "No customer accounts yet."}>
        {rows.map((u) => (
          <tr key={u.id}>
            <Td>
              <Link href={`/admin/customers/${u.id}`} className="font-medium hover:text-burgundy">{u.name}</Link>
            </Td>
            <Td className="text-xs">
              {sensitive ? u.email : maskEmail(u.email)}
              {sensitive && u.phone && <span className="block text-muted">{u.phone}</span>}
            </Td>
            <Td>{u._count.orders}</Td>
            <Td className="text-xs">{formatDate(u.createdAt)}</Td>
          </tr>
        ))}
      </Table>
      <Pager page={page} pageCount={pageCount} href={(p) => `/admin/customers?${new URLSearchParams({ ...(q && { q }), page: String(p) })}`} />
    </>
  );
}

export default function CustomersPage(props: PageProps<"/admin/customers">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Customers searchParams={props.searchParams} />
    </Suspense>
  );
}
