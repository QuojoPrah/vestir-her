import Link from "next/link";
import { Suspense } from "react";
import { moderateReviewAction } from "@/actions/admin/store";
import { ActionButton } from "@/components/admin/form";
import { Badge, PageHeader, PageLoading, formatDate } from "@/components/admin/ui";
import { str } from "@/lib/admin/queries";
import { requireTeamPage } from "@/lib/auth/session";
import { db } from "@/lib/database/client";

export const metadata = { title: "Reviews" };

const TABS = [
  { value: "PENDING", label: "Waiting" },
  { value: "APPROVED", label: "Published" },
  { value: "REJECTED", label: "Hidden" },
] as const;

async function Reviews({ searchParams }: { searchParams: PageProps<"/admin/reviews">["searchParams"] }) {
  await requireTeamPage("reviews:moderate", "/admin/reviews");
  const sp = await searchParams;
  const status = TABS.find((t) => t.value === str(sp.status))?.value ?? "PENDING";
  const [rows, counts] = await Promise.all([
    db.review.findMany({
      where: { status },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { product: { select: { id: true, name: true } } },
    }),
    db.review.groupBy({ by: ["status"], _count: true }),
  ]);
  const count = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;

  return (
    <>
      <nav aria-label="Review status" className="mb-6 flex gap-2">
        {TABS.map((t) => (
          <Link key={t.value} href={`/admin/reviews?status=${t.value}`} aria-current={status === t.value ? "page" : undefined} className="border border-charcoal/15 px-4 py-2 text-sm aria-[current=page]:border-burgundy aria-[current=page]:bg-burgundy aria-[current=page]:text-ivory">
            {t.label} ({count(t.value)})
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <p className="border border-line bg-white px-4 py-12 text-center text-sm text-muted">No reviews here. Customers can review items after delivery (Milestone 6).</p>
      ) : (
        <ul className="space-y-4">
          {rows.map((r) => (
            <li key={r.id} className="border border-line bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm">
                  <span aria-label={`${r.rating} out of 5`} className="text-gold">{"★".repeat(r.rating)}<span className="text-charcoal/20">{"★".repeat(5 - r.rating)}</span></span>{" "}
                  <strong>{r.authorName}</strong> on <Link href={`/admin/products/${r.product.id}`} className="text-burgundy hover:underline">{r.product.name}</Link>
                </p>
                <span className="text-xs text-muted">{formatDate(r.createdAt)} {r.orderItemId && <Badge tone="green">verified buyer</Badge>}</span>
              </div>
              {r.title && <p className="mt-3 font-medium">{r.title}</p>}
              <p className="mt-1 whitespace-pre-line text-sm">{r.body}</p>
              <div className="mt-4 flex gap-2">
                {status !== "APPROVED" && <ActionButton variant="primary" action={moderateReviewAction.bind(null, r.id, "APPROVED")}>Publish</ActionButton>}
                {status !== "REJECTED" && <ActionButton variant="danger" action={moderateReviewAction.bind(null, r.id, "REJECTED")}>Hide</ActionButton>}
                {status !== "PENDING" && <ActionButton action={moderateReviewAction.bind(null, r.id, "PENDING")}>Back to waiting</ActionButton>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function ReviewsPage(props: PageProps<"/admin/reviews">) {
  return (
    <>
      <PageHeader eyebrow="Catalogue" title="Reviews" description="Only published reviews appear in the shop. Hide reviews that are abusive or not about the product — not ones that are simply critical." />
      <Suspense fallback={<PageLoading />}>
        <Reviews searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
