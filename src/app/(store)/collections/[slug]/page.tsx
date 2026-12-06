import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ListingHeader } from "@/components/shop/listing-header";
import { ListingSkeleton, ProductListing } from "@/components/shop/product-listing";
import { Container } from "@/components/shared/ui";
import { getCollection, staticSlugs } from "@/lib/catalog/listing";

export function generateStaticParams() {
  return staticSlugs("collection");
}

export async function generateMetadata({ params }: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const collection = await getCollection((await params).slug);
  if (!collection) return { title: "Collection not found" };
  return {
    title: collection.seoTitle ?? collection.name,
    description: collection.seoDescription ?? collection.description ?? collection.headline ?? undefined,
    alternates: { canonical: `/collections/${collection.slug}` },
  };
}

export default async function CollectionPage({ params, searchParams }: PageProps<"/collections/[slug]">) {
  const collection = await getCollection((await params).slug);
  if (!collection) notFound();
  return (
    <>
      <ListingHeader
        crumbs={[{ label: "Home", href: "/" }, { label: "Collections", href: "/collections" }, { label: collection.name }]}
        eyebrow={collection.headline ?? "Collection"}
        title={collection.name}
        description={collection.description}
      />
      <Container className="py-10 lg:py-14">
        <Suspense fallback={<ListingSkeleton />}>
          <ProductListing searchParams={searchParams} basePath={`/collections/${collection.slug}`} scope={{ collection: collection.slug }} />
        </Suspense>
      </Container>
    </>
  );
}
