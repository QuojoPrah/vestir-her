import Link from "next/link";
import { Suspense } from "react";
import { Notice } from "@/components/admin/form";
import { Badge, ButtonLink, PageHeader, PageLoading, Table, Td } from "@/components/admin/ui";
import { requireTeamPage } from "@/lib/auth/session";
import { db } from "@/lib/database/client";

export const metadata = { title: "Categories" };

async function Categories({ searchParams }: { searchParams: PageProps<"/admin/categories">["searchParams"] }) {
  await requireTeamPage("categories:write", "/admin/categories");
  const [rows, sp] = await Promise.all([
    db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { _count: { select: { products: true } } } }),
    searchParams,
  ]);
  return (
    <>
      <PageHeader eyebrow="Catalogue" title="Categories" actions={<ButtonLink href="/admin/categories/new">Add category</ButtonLink>} />
      {sp.deleted && <div className="mb-5"><Notice tone="success">Category deleted.</Notice></div>}
      <Table head={["Category", "Products", "Visibility", "Order"]}>
        {rows.map((c) => (
          <tr key={c.id}>
            <Td>
              <Link href={`/admin/categories/${c.id}`} className="font-medium hover:text-burgundy">{c.name}</Link>
              <span className="block text-xs text-muted">/categories/{c.slug}</span>
            </Td>
            <Td>{c._count.products}</Td>
            <Td className="space-x-1">
              {c.isActive ? <Badge tone="green">visible</Badge> : <Badge>hidden</Badge>}
              {c.showOnHomepage && <Badge tone="wine">homepage</Badge>}
            </Td>
            <Td>{c.sortOrder}</Td>
          </tr>
        ))}
      </Table>
    </>
  );
}

export default function CategoriesPage(props: PageProps<"/admin/categories">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Categories searchParams={props.searchParams} />
    </Suspense>
  );
}
