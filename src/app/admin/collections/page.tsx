import Link from "next/link";
import { Suspense } from "react";
import { Notice } from "@/components/admin/form";
import { Badge, ButtonLink, PageHeader, PageLoading, Table, Td, formatDate } from "@/components/admin/ui";
import { requireTeamPage } from "@/lib/auth/session";
import { db } from "@/lib/database/client";

export const metadata = { title: "Collections" };

async function Collections({ searchParams }: { searchParams: PageProps<"/admin/collections">["searchParams"] }) {
  await requireTeamPage("categories:write", "/admin/collections");
  const [rows, sp] = await Promise.all([
    db.collection.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { _count: { select: { products: true } } } }),
    searchParams,
  ]);
  return (
    <>
      <PageHeader eyebrow="Catalogue" title="Collections" description="Edits and campaigns, such as Wedding Guest or Owambe Season. They can run between dates." actions={<ButtonLink href="/admin/collections/new">Add collection</ButtonLink>} />
      {sp.deleted && <div className="mb-5"><Notice tone="success">Collection deleted.</Notice></div>}
      <Table head={["Collection", "Products", "Visibility", "Runs"]} empty="No collections yet.">
        {rows.map((c) => (
          <tr key={c.id}>
            <Td>
              <Link href={`/admin/collections/${c.id}`} className="font-medium hover:text-burgundy">{c.name}</Link>
              <span className="block text-xs text-muted">/collections/{c.slug}</span>
            </Td>
            <Td>{c._count.products}</Td>
            <Td className="space-x-1">
              {c.isActive ? <Badge tone="green">visible</Badge> : <Badge>hidden</Badge>}
              {c.isFeatured && <Badge tone="wine">featured</Badge>}
            </Td>
            <Td className="text-xs">{c.startsAt || c.endsAt ? `${c.startsAt ? formatDate(c.startsAt) : "now"} – ${c.endsAt ? formatDate(c.endsAt) : "open"}` : "Always"}</Td>
          </tr>
        ))}
      </Table>
    </>
  );
}

export default function CollectionsPage(props: PageProps<"/admin/collections">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Collections searchParams={props.searchParams} />
    </Suspense>
  );
}
