import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CategoryForm } from "@/components/admin/catalogue-forms";
import { Notice } from "@/components/admin/form";
import { PageHeader, PageLoading } from "@/components/admin/ui";
import { requireTeamPage } from "@/lib/auth/session";
import { cloudinaryConfig } from "@/lib/cloudinary";
import { db } from "@/lib/database/client";

export const metadata = { title: "Edit category" };

async function EditCategory({ params, searchParams }: PageProps<"/admin/categories/[id]">) {
  const { id } = await params;
  await requireTeamPage("categories:write", `/admin/categories/${id}`);
  const [c, sp] = await Promise.all([db.category.findUnique({ where: { id } }), searchParams]);
  if (!c) notFound();
  return (
    <>
      <PageHeader back={{ href: "/admin/categories", label: "Categories" }} title={c.name} />
      {sp.created && <div className="mb-5"><Notice tone="success">Category created.</Notice></div>}
      <CategoryForm c={c} uploadsEnabled={cloudinaryConfig() != null} />
    </>
  );
}

export default function EditCategoryPage(props: PageProps<"/admin/categories/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <EditCategory {...props} />
    </Suspense>
  );
}
