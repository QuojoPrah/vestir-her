import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { adjustStockAction } from "@/actions/admin/products";
import { StockForm } from "@/components/admin/stock-form";
import { Card, PageHeader, PageLoading, Stat, Table, Td, formatDate } from "@/components/admin/ui";
import { getVariantWithHistory } from "@/lib/admin/queries";
import { requireTeamPage } from "@/lib/auth/session";

export const metadata = { title: "Adjust stock" };

const TYPE_LABELS = {
  RESTOCK: "Received",
  ADJUSTMENT: "Adjustment",
  RESERVATION: "Held for order",
  RELEASE: "Hold released",
  SALE: "Sold",
  RETURN: "Returned",
} as const;

const signed = (n: number) => (n > 0 ? `+${n}` : n === 0 ? "—" : String(n));

async function Variant({ params }: { params: PageProps<"/admin/inventory/[id]">["params"] }) {
  const { id } = await params;
  await requireTeamPage("inventory:write", `/admin/inventory/${id}`);
  const v = await getVariantWithHistory(id);
  if (!v) notFound();
  return (
    <>
      <PageHeader back={{ href: "/admin/inventory", label: "Inventory" }} eyebrow={v.sku} title={`${v.product.name}`} description={`${v.colour.name}, size ${v.size.name}`} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="On hand" value={v.stockOnHand} />
        <Stat label="Held for unpaid orders" value={v.stockReserved} />
        <Stat label="Available to sell" value={v.stockOnHand - v.stockReserved} tone={v.stockOnHand - v.stockReserved <= v.lowStockThreshold ? "alert" : undefined} />
      </div>
      <div className="space-y-6">
        <Card title="Record a stock change">
          <StockForm action={adjustStockAction.bind(null, v.id)} onHand={v.stockOnHand} reserved={v.stockReserved} />
        </Card>
        <Card title="History" description="The last 50 movements. Entries can't be edited or deleted.">
          <Table head={["When", "What", "On hand", "Held", "Note", "By"]} empty="No movements yet.">
            {v.inventory.map((t) => (
              <tr key={t.id}>
                <Td className="whitespace-nowrap text-xs">{formatDate(t.createdAt, true)}</Td>
                <Td>{TYPE_LABELS[t.type]}</Td>
                <Td>{signed(t.onHandDelta)}</Td>
                <Td>{signed(t.reservedDelta)}</Td>
                <Td className="text-xs">
                  {t.note}
                  {t.order && (
                    <Link href={`/admin/orders/${t.order.id}`} className="ml-1 text-burgundy hover:underline">{t.order.orderNumber}</Link>
                  )}
                </Td>
                <Td className="text-xs text-muted">{t.createdBy?.name ?? "System"}</Td>
              </tr>
            ))}
          </Table>
        </Card>
      </div>
    </>
  );
}

export default function VariantPage(props: PageProps<"/admin/inventory/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Variant params={props.params} />
    </Suspense>
  );
}
