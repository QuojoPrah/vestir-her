import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CouponForm } from "@/components/admin/coupon-form";
import { Notice } from "@/components/admin/form";
import { PageHeader, PageLoading } from "@/components/admin/ui";
import { requireTeamPage } from "@/lib/auth/session";
import { db } from "@/lib/database/client";

export const metadata = { title: "Edit coupon" };

async function EditCoupon({ params, searchParams }: PageProps<"/admin/coupons/[id]">) {
  const { id } = await params;
  await requireTeamPage("promotions:write", `/admin/coupons/${id}`);
  const [c, sp] = await Promise.all([db.coupon.findUnique({ where: { id } }), searchParams]);
  if (!c) notFound();
  return (
    <>
      <PageHeader back={{ href: "/admin/coupons", label: "Coupons" }} title={c.code} />
      {sp.created && <div className="mb-5"><Notice tone="success">Coupon created.</Notice></div>}
      <CouponForm c={c} />
    </>
  );
}

export default function EditCouponPage(props: PageProps<"/admin/coupons/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <EditCoupon {...props} />
    </Suspense>
  );
}
