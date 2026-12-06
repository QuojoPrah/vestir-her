import { Suspense } from "react";
import { CollectionForm } from "@/components/admin/catalogue-forms";
import { PageHeader, PageLoading } from "@/components/admin/ui";
import { requireTeamPage } from "@/lib/auth/session";
import { cloudinaryConfig } from "@/lib/cloudinary";
import { db } from "@/lib/database/client";

export const metadata = { title: "New collection" };

async function NewCollection() {
  await requireTeamPage("categories:write", "/admin/collections/new");
  const products = await db.product.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" }, select: { id: true, name: true, status: true } });
  return (
    <CollectionForm
      products={products}
      uploadsEnabled={cloudinaryConfig() != null}
      c={{ name: "", slug: "", headline: null, description: null, isActive: true, isFeatured: false, sortOrder: 0, startsAt: null, endsAt: null, imageUrl: null, imagePublicId: null, productIds: [], seoTitle: null, seoDescription: null }}
    />
  );
}

export default function NewCollectionPage() {
  return (
    <>
      <PageHeader back={{ href: "/admin/collections", label: "Collections" }} title="New collection" />
      <Suspense fallback={<PageLoading />}>
        <NewCollection />
      </Suspense>
    </>
  );
}
