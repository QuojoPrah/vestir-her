import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { deleteProductAction, saveProductAction } from "@/actions/admin/products";
import { ActionButton, Notice } from "@/components/admin/form";
import { ImageManager } from "@/components/admin/image-manager";
import { ProductForm } from "@/components/admin/product-form";
import { Badge, Card, PageHeader, PageLoading, cedis } from "@/components/admin/ui";
import { catalogueOptions, getAdminProduct } from "@/lib/admin/queries";
import { can } from "@/lib/auth/permissions";
import { requireTeamPage, roleOf } from "@/lib/auth/session";
import { cloudinaryConfig } from "@/lib/cloudinary";

export const metadata = { title: "Edit product" };

async function EditProduct({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  const { id } = await params;
  const session = await requireTeamPage("products:read", `/admin/products/${id}`);
  const [product, options, sp] = await Promise.all([getAdminProduct(id), catalogueOptions(), searchParams]);
  if (!product) notFound();
  const canWrite = can(roleOf(session), "products:write");

  return (
    <>
      <PageHeader
        back={{ href: "/admin/products", label: "Products" }}
        eyebrow={product.sku}
        title={product.name}
        actions={
          <>
            {product.isDemo && <Badge tone="gold">Demo product</Badge>}
            {product.status === "ACTIVE" && (
              <Link href={`/product/${product.slug}`} target="_blank" className="inline-flex min-h-11 items-center border border-charcoal/25 px-4 text-xs hover:border-charcoal">
                View in shop ↗
              </Link>
            )}
          </>
        }
      />
      <div className="space-y-6">
        {sp.created && <Notice tone="success">Product created. Add photos below, then set it to Active when it&apos;s ready.</Notice>}
        {!canWrite && <Notice tone="info">You can view products but not change them.</Notice>}

        <Card title="Photos" description="The first photo is the main one in the shop. Up to 12.">
          {canWrite ? (
            <ImageManager
              productId={product.id}
              productName={product.name}
              uploadsEnabled={cloudinaryConfig() != null}
              colours={options.colours}
              images={product.images.map((i) => ({ id: i.id, url: i.url, alt: i.alt, colourId: i.colourId, isLocal: i.url.startsWith("/") }))}
            />
          ) : (
            <p className="text-sm text-muted">{product.images.length} photo(s).</p>
          )}
        </Card>

        <fieldset disabled={!canWrite} className="min-w-0">
          <ProductForm
            isNew={false}
            action={saveProductAction.bind(null, product.id)}
            {...options}
            footer={
              canWrite && (
                <span className="ml-auto">
                  <ActionButton variant="danger" confirm={`Delete ${product.name}? It disappears from the shop and from customers' bags. Past orders keep their copy.`} action={deleteProductAction.bind(null, product.id)}>
                    Delete product
                  </ActionButton>
                </span>
              )
            }
            initial={{
              name: product.name,
              slug: product.slug,
              sku: product.sku,
              shortDescription: product.shortDescription ?? "",
              description: product.description,
              price: cedis(product.price),
              salePrice: cedis(product.salePrice),
              status: product.status,
              primaryCategoryId: product.primaryCategoryId ?? "",
              categoryIds: product.categories.map((c) => c.categoryId),
              collectionIds: product.collections.map((c) => c.collectionId),
              isFeatured: product.isFeatured,
              isBestSeller: product.isBestSeller,
              isNewArrival: product.isNewArrival,
              sizingNote: product.sizingNote ?? "",
              fabricAndCare: product.fabricAndCare ?? "",
              seoTitle: product.seoTitle ?? "",
              seoDescription: product.seoDescription ?? "",
              variants: product.variants.map((v) => ({
                key: v.id,
                id: v.id,
                sizeId: v.sizeId,
                colourId: v.colourId,
                sku: v.sku,
                priceOverride: cedis(v.priceOverride),
                initialStock: "0",
                lowStockThreshold: String(v.lowStockThreshold),
                isActive: v.isActive,
                stockOnHand: v.stockOnHand,
                stockReserved: v.stockReserved,
              })),
            }}
          />
        </fieldset>
      </div>
    </>
  );
}

export default function EditProductPage(props: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <EditProduct {...props} />
    </Suspense>
  );
}
