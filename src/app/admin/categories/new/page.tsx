import { Suspense } from "react";
import { CategoryForm } from "@/components/admin/catalogue-forms";
import { PageHeader, PageLoading } from "@/components/admin/ui";
import { requireTeamPage } from "@/lib/auth/session";
import { cloudinaryConfig } from "@/lib/cloudinary";

export const metadata = { title: "New category" };

async function NewCategory() {
  await requireTeamPage("categories:write", "/admin/categories/new");
  return (
    <CategoryForm
      uploadsEnabled={cloudinaryConfig() != null}
      c={{ name: "", slug: "", description: null, sortOrder: 0, isActive: true, showOnHomepage: false, imageUrl: null, imagePublicId: null, seoTitle: null, seoDescription: null }}
    />
  );
}

export default function NewCategoryPage() {
  return (
    <>
      <PageHeader back={{ href: "/admin/categories", label: "Categories" }} title="New category" />
      <Suspense fallback={<PageLoading />}>
        <NewCategory />
      </Suspense>
    </>
  );
}
