import { Suspense } from "react";
import { CouponForm } from "@/components/admin/coupon-form";
import { PageHeader, PageLoading } from "@/components/admin/ui";
import { requireTeamPage } from "@/lib/auth/session";

export const metadata = { title: "New coupon" };

async function NewCoupon() {
  await requireTeamPage("promotions:write", "/admin/coupons/new");
  return (
    <CouponForm
      c={{ code: "", description: null, type: "PERCENTAGE", value: 0, minSubtotal: null, maxDiscount: null, startsAt: null, endsAt: null, usageLimit: null, perCustomerLimit: 1, isActive: true, usedCount: 0 }}
    />
  );
}

export default function NewCouponPage() {
  return (
    <>
      <PageHeader back={{ href: "/admin/coupons", label: "Coupons" }} title="New coupon" />
      <Suspense fallback={<PageLoading />}>
        <NewCoupon />
      </Suspense>
    </>
  );
}
