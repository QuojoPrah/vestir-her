import { Suspense } from "react";
import { setRoleAction } from "@/actions/admin/store";
import { AdminForm, Field } from "@/components/admin/form";
import { inputClass } from "@/components/admin/styles";
import { Badge, Card, PageHeader, PageLoading, Table, Td, formatDate } from "@/components/admin/ui";
import { requireTeamPage } from "@/lib/auth/session";
import { db } from "@/lib/database/client";

export const metadata = { title: "Team" };

const ROLE_INFO = [
  { role: "STAFF", text: "Orders, WhatsApp requests, stock, reviews. Sees customers without full contact details." },
  { role: "ADMIN", text: "Everything staff can do, plus products, prices, coupons, delivery fees and the homepage." },
  { role: "OWNER", text: "Everything, including store settings and the team." },
];

async function Team() {
  const session = await requireTeamPage("team:manage", "/admin/team");
  const members = await db.user.findMany({ where: { role: { not: "CUSTOMER" } }, orderBy: [{ role: "desc" }, { name: "asc" }], select: { id: true, name: true, email: true, role: true, createdAt: true } });
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <Card title="Team members">
        <Table head={["Name", "Email", "Role", "Since"]}>
          {members.map((m) => (
            <tr key={m.id}>
              <Td>{m.name}{m.id === session.user.id && <span className="ml-2 text-xs text-muted">(you)</span>}</Td>
              <Td className="text-xs">{m.email}</Td>
              <Td><Badge tone={m.role === "OWNER" ? "wine" : m.role === "ADMIN" ? "gold" : "neutral"}>{m.role.toLowerCase()}</Badge></Td>
              <Td className="text-xs">{formatDate(m.createdAt)}</Td>
            </tr>
          ))}
        </Table>
      </Card>
      <div className="space-y-6">
        <Card title="Change a role" description="They need an account first (they can sign up on the site). They're signed out so the change applies straight away.">
          <AdminForm action={setRoleAction} submitLabel="Change role" confirm="Change this person's access?">
            <Field label="Their account email" name="email"><input id="email" name="email" type="email" className={inputClass} /></Field>
            <Field label="New role" name="role">
              <select id="role" name="role" className={inputClass} defaultValue="STAFF">
                <option value="STAFF">Staff</option>
                <option value="ADMIN">Admin</option>
                <option value="OWNER">Owner</option>
                <option value="CUSTOMER">Customer (remove access)</option>
              </select>
            </Field>
          </AdminForm>
        </Card>
        <Card title="Roles">
          <dl className="space-y-3 text-sm">
            {ROLE_INFO.map((r) => (
              <div key={r.role}><dt className="font-medium">{r.role.toLowerCase()}</dt><dd className="text-muted">{r.text}</dd></div>
            ))}
          </dl>
        </Card>
      </div>
    </div>
  );
}

export default function TeamPage() {
  return (
    <>
      <PageHeader eyebrow="Store" title="Team" />
      <Suspense fallback={<PageLoading />}>
        <Team />
      </Suspense>
    </>
  );
}
