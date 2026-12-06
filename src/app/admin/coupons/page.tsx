import Link from "next/link";
import { Suspense } from "react";
import { Badge, ButtonLink, PageHeader, PageLoading, Table, Td, formatDate } from "@/components/admin/ui";
import { requireTeamPage } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { formatGHS } from "@/lib/utils";

export const metadata = { title: "Coupons" };

async function Coupons() {
  await requireTeamPage("promotions:write", "/admin/coupons");
  const rows = await db.coupon.findMany({ orderBy: { createdAt: "desc" } });
  const now = new Date();
  return (
    <Table head={["Code", "Discount", "Used", "Runs", "Status"]} empty="No coupons yet. Coupons are applied at checkout from Milestone 5.">
      {rows.map((c) => {
        const expired = c.endsAt && c.endsAt < now;
        const full = c.usageLimit != null && c.usedCount >= c.usageLimit;
        return (
          <tr key={c.id}>
            <Td>
              <Link href={`/admin/coupons/${c.id}`} className="font-mono font-medium hover:text-burgundy">{c.code}</Link>
              {c.description && <span className="block text-xs text-muted">{c.description}</span>}
            </Td>
            <Td>
              {c.type === "PERCENTAGE" ? `${c.value}% off` : `${formatGHS(c.value)} off`}
              {c.minSubtotal && <span className="block text-xs text-muted">over {formatGHS(c.minSubtotal)}</span>}
            </Td>
            <Td>{c.usedCount}{c.usageLimit != null && ` / ${c.usageLimit}`}</Td>
            <Td className="text-xs">{c.startsAt || c.endsAt ? `${c.startsAt ? formatDate(c.startsAt) : "now"} – ${c.endsAt ? formatDate(c.endsAt) : "open"}` : "No dates"}</Td>
            <Td>{!c.isActive ? <Badge>off</Badge> : expired ? <Badge tone="gold">ended</Badge> : full ? <Badge tone="gold">used up</Badge> : <Badge tone="green">active</Badge>}</Td>
          </tr>
        );
      })}
    </Table>
  );
}

export default function CouponsPage() {
  return (
    <>
      <PageHeader eyebrow="Store" title="Coupons" description="Discount codes. The server re-checks every rule (dates, limits, minimum spend) when an order is placed." actions={<ButtonLink href="/admin/coupons/new">Add coupon</ButtonLink>} />
      <Suspense fallback={<PageLoading />}>
        <Coupons />
      </Suspense>
    </>
  );
}
