import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { saveCustomerNoteAction } from "@/actions/admin/store";
import { AdminForm } from "@/components/admin/form";
import { inputClass } from "@/components/admin/styles";
import { ORDER_TONE } from "@/components/admin/status";
import { Badge, Card, PageHeader, PageLoading, Stat, Table, Td, formatDate } from "@/components/admin/ui";
import { ORDER_STATUS_LABELS } from "@/lib/admin/orders";
import { can } from "@/lib/auth/permissions";
import { requireTeamPage, roleOf } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { formatGHS, maskEmail } from "@/lib/utils";
import { REGION_LABELS } from "@/lib/validation/common";

export const metadata = { title: "Customer" };

async function Customer({ params }: { params: PageProps<"/admin/customers/[id]">["params"] }) {
  const { id } = await params;
  const session = await requireTeamPage("customers:read", `/admin/customers/${id}`);
  const sensitive = can(roleOf(session), "customers:read-sensitive");
  const [user, spent] = await Promise.all([
    db.user.findFirst({
      where: { id, role: "CUSTOMER" },
      include: {
        profile: true,
        addresses: { orderBy: { isDefault: "desc" } },
        orders: { orderBy: { createdAt: "desc" }, take: 20, select: { id: true, orderNumber: true, status: true, total: true, createdAt: true } },
        _count: { select: { orders: true, reviews: true } },
      },
    }),
    db.order.aggregate({ where: { userId: id, paymentStatus: { in: ["PAID", "PARTIALLY_REFUNDED"] } }, _sum: { total: true } }),
  ]);
  if (!user) notFound();

  return (
    <>
      <PageHeader back={{ href: "/admin/customers", label: "Customers" }} eyebrow={`Customer since ${formatDate(user.createdAt)}`} title={user.name} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Orders" value={user._count.orders} />
        <Stat label="Paid total" value={formatGHS(spent._sum.total ?? 0)} />
        <Stat label="Reviews" value={user._count.reviews} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card title="Orders">
            <Table head={["Order", "Status", "Total", "Placed"]} empty="No orders yet.">
              {user.orders.map((o) => (
                <tr key={o.id}>
                  <Td><Link href={`/admin/orders/${o.id}`} className="font-mono text-xs text-burgundy hover:underline">{o.orderNumber}</Link></Td>
                  <Td><Badge tone={ORDER_TONE[o.status]}>{ORDER_STATUS_LABELS[o.status]}</Badge></Td>
                  <Td>{formatGHS(o.total)}</Td>
                  <Td className="text-xs">{formatDate(o.createdAt)}</Td>
                </tr>
              ))}
            </Table>
          </Card>
          {sensitive && (
            <Card title="Saved addresses">
              {user.addresses.length ? (
                <ul className="grid gap-4 sm:grid-cols-2">
                  {user.addresses.map((a) => (
                    <li key={a.id} className="border border-line p-4 text-sm">
                      <p className="font-medium">{a.label ?? "Address"}{a.isDefault && " · default"}</p>
                      <p>{a.firstName} {a.lastName} · {a.phone}</p>
                      <p>{a.street}{a.landmark && `, near ${a.landmark}`}</p>
                      <p>{a.city}, {REGION_LABELS[a.region]}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">None saved.</p>
              )}
            </Card>
          )}
        </div>
        <div className="space-y-6">
          <Card title="Contact">
            <p className="text-sm">{sensitive ? user.email : maskEmail(user.email)}</p>
            {sensitive && user.phone && <p className="text-sm">{user.phone}</p>}
            {!sensitive && <p className="mt-2 text-xs text-muted">Full contact details are visible to admins. Order pages show the delivery contact you need.</p>}
            {user.profile?.preferredSize && <p className="mt-3 text-xs text-muted">Usual size: {user.profile.preferredSize}</p>}
            <p className="mt-1 text-xs text-muted">Marketing emails: {user.profile?.marketingOptIn ? "yes" : "no"}</p>
          </Card>
          <Card title="Staff note" description="Only the team sees this.">
            <AdminForm action={saveCustomerNoteAction.bind(null, user.id)} submitLabel="Save note">
              <textarea name="adminNote" aria-label="Staff note" defaultValue={user.profile?.adminNote ?? ""} className={`${inputClass} min-h-28 py-2`} maxLength={2000} />
            </AdminForm>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function CustomerPage(props: PageProps<"/admin/customers/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Customer params={props.params} />
    </Suspense>
  );
}
