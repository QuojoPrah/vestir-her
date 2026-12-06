import { Suspense } from "react";
import { saveHeroAction } from "@/actions/admin/store";
import { AdminForm, Field, Notice } from "@/components/admin/form";
import { inputClass } from "@/components/admin/styles";
import { ImageField } from "@/components/admin/image-field";
import { Card, PageHeader, PageLoading } from "@/components/admin/ui";
import { requireTeamPage } from "@/lib/auth/session";
import { cloudinaryConfig } from "@/lib/cloudinary";
import { db } from "@/lib/database/client";

export const metadata = { title: "Homepage banner" };

async function Hero() {
  await requireTeamPage("content:write", "/admin/homepage");
  const b = await db.banner.findFirst({ where: { placement: "HERO" }, orderBy: { sortOrder: "asc" } });
  const [line1, line2 = ""] = (b?.title ?? "").split("|").map((s) => s.trim());
  return (
    <Card title="Hero banner" description="The large photo and heading at the top of the homepage.">
      {!b && <div className="mb-5"><Notice tone="info">The homepage is showing the built-in launch banner. Saving here replaces it.</Notice></div>}
      <AdminForm action={saveHeroAction} submitLabel="Save banner">
        <ImageField kind="banners" label="Photo" initialUrl={b?.imageUrl ?? null} initialPublicId={b?.imagePublicId ?? null} uploadsEnabled={cloudinaryConfig() != null} />
        <Field label="Photo description (alt text)" name="imageAlt"><input id="imageAlt" name="imageAlt" className={inputClass} defaultValue={b?.imageAlt ?? ""} placeholder="Model in a blush pink wrap dress on a sunlit balcony" /></Field>
        <Field label="Small line above the heading" name="eyebrow"><input id="eyebrow" name="eyebrow" className={inputClass} defaultValue={b?.eyebrow ?? ""} maxLength={40} /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Heading, line 1" name="titleLine1"><input id="titleLine1" name="titleLine1" className={inputClass} defaultValue={line1} maxLength={40} /></Field>
          <Field label="Heading, line 2 (italic)" name="titleLine2"><input id="titleLine2" name="titleLine2" className={inputClass} defaultValue={line2} maxLength={40} /></Field>
        </div>
        <Field label="Text under the heading" name="subtitle"><textarea id="subtitle" name="subtitle" className={`${inputClass} min-h-20 py-2`} defaultValue={b?.subtitle ?? ""} maxLength={200} /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Main button text" name="ctaLabel"><input id="ctaLabel" name="ctaLabel" className={inputClass} defaultValue={b?.ctaLabel ?? "Shop Collection"} /></Field>
          <Field label="Main button link" name="ctaHref" hint="A page on this site, e.g. /shop"><input id="ctaHref" name="ctaHref" className={inputClass} defaultValue={b?.ctaHref ?? "/shop"} /></Field>
          <Field label="Second button text" name="secondaryLabel"><input id="secondaryLabel" name="secondaryLabel" className={inputClass} defaultValue={b?.secondaryLabel ?? "Explore New Arrivals"} /></Field>
          <Field label="Second button link" name="secondaryHref"><input id="secondaryHref" name="secondaryHref" className={inputClass} defaultValue={b?.secondaryHref ?? "/shop?sort=newest"} /></Field>
        </div>
      </AdminForm>
    </Card>
  );
}

export default function HomepagePage() {
  return (
    <>
      <PageHeader eyebrow="Store" title="Homepage banner" />
      <Suspense fallback={<PageLoading />}>
        <Hero />
      </Suspense>
    </>
  );
}
