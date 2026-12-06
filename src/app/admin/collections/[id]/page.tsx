import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CollectionForm } from "@/components/admin/catalogue-forms";
import { Notice } from "@/components/admin/form";
import { PageHeader, PageLoading } from "@/components/admin/ui";
import { requireTeamPage } from "@/lib/auth/session";
import { cloudinaryConfig } from "@/lib/cloudinary";
import { db } from "@/lib/database/client";

export const metadata = { title: "Edit collection" };

async function EditCollection({ params, searchParams }: PageProps<"/admin/collections/[id]">) {
  const { id } = await params;
  await requireTeamPage("categories:write", `/admin/collections/${id}`);
  const [c, products, sp] = await Promise.all([
    db.collection.findUnique({ where: { id }, include: { products: { orderBy: { sortOrder: "asc" }, select: { productId: true } } } }),
    db.product.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" }, select: { id: true, name: true, status: true } }),
    searchParams,
  ]);
  if (!c) notFound();
  return (
    <>
      <PageHeader back={{ href: "/admin/collections", label: "Collections" }} title={c.name} />
      {sp.created && <div className="mb-5"><Notice tone="success">Collection created.</Notice></div>}
      <CollectionForm c={{ ...c, productIds: c.products.map((p) => p.productId) }} products={products} uploadsEnabled={cloudinaryConfig() != null} />
    </>
  );
}

export default function EditCollectionPage(props: PageProps<"/admin/collections/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <EditCollection {...props} />
    </Suspense>
  );
}
