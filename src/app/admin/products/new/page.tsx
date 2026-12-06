import { Suspense } from "react";
import { ProductForm } from "@/components/admin/product-form";
import { PageHeader, PageLoading } from "@/components/admin/ui";
import { saveProductAction } from "@/actions/admin/products";
import { catalogueOptions } from "@/lib/admin/queries";
import { requireTeamPage } from "@/lib/auth/session";

export const metadata = { title: "New product" };

async function NewProduct() {
  await requireTeamPage("products:write", "/admin/products/new");
  const options = await catalogueOptions();
  return (
    <ProductForm
      isNew
      action={saveProductAction.bind(null, null)}
      {...options}
      initial={{
        name: "",
        slug: "",
        sku: "VH-",
        shortDescription: "",
        description: "",
        price: "",
        salePrice: "",
        status: "DRAFT",
        primaryCategoryId: "",
        categoryIds: [],
        collectionIds: [],
        isFeatured: false,
        isBestSeller: false,
        isNewArrival: true,
        sizingNote: "",
        fabricAndCare: "",
        seoTitle: "",
        seoDescription: "",
        variants: [],
      }}
    />
  );
}

export default function NewProductPage() {
  return (
    <>
      <PageHeader back={{ href: "/admin/products", label: "Products" }} title="New product" description="Save it as a draft first, then add photos. Set it to Active when it's ready for the shop." />
      <Suspense fallback={<PageLoading />}>
        <NewProduct />
      </Suspense>
    </>
  );
}
