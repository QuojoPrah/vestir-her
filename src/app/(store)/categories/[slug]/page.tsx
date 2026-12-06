import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ListingHeader } from "@/components/shop/listing-header";
import { ListingSkeleton, ProductListing } from "@/components/shop/product-listing";
import { Container } from "@/components/shared/ui";
import { getCategory, staticSlugs } from "@/lib/catalog/listing";

export function generateStaticParams() {
  return staticSlugs("category");
}

export async function generateMetadata({ params }: PageProps<"/categories/[slug]">): Promise<Metadata> {
  const category = await getCategory((await params).slug);
  if (!category) return { title: "Category not found" };
  return {
    title: category.seoTitle ?? category.name,
    description: category.seoDescription ?? category.description ?? `Shop ${category.name} at Vestir Her, with delivery across Ghana.`,
    alternates: { canonical: `/categories/${category.slug}` },
  };
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/categories/[slug]">) {
  const category = await getCategory((await params).slug);
  if (!category) notFound();
  return (
    <>
      <ListingHeader
        crumbs={[{ label: "Home", href: "/" }, { label: "Shop", href: "/shop" }, { label: category.name }]}
        eyebrow="Shop by style"
        title={category.name}
        description={category.description}
      />
      <Container className="py-10 lg:py-14">
        <Suspense fallback={<ListingSkeleton />}>
          <ProductListing searchParams={searchParams} basePath={`/categories/${category.slug}`} scope={{ category: category.slug }} />
        </Suspense>
      </Container>
    </>
  );
}
