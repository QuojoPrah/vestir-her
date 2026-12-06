import type { Metadata } from "next";
import { Suspense } from "react";
import { ListingHeader } from "@/components/shop/listing-header";
import { ListingSkeleton, ProductListing } from "@/components/shop/product-listing";
import { Container } from "@/components/shared/ui";

export const metadata: Metadata = {
  title: "Shop all dresses",
  description: "Shop Vestir Her dresses for dinners, church, the office and celebrations. Filter by size, colour and price, with delivery across Ghana.",
  alternates: { canonical: "/shop" },
};

export default function ShopPage({ searchParams }: PageProps<"/shop">) {
  return (
    <>
      <ListingHeader
        crumbs={[{ label: "Home", href: "/" }, { label: "Shop" }]}
        eyebrow="The collection"
        title="Shop all dresses"
        description="Elegant pieces for every moment, from Sunday service to a birthday dinner. Filter by size, colour and price to find yours."
      />
      <Container className="py-10 lg:py-14">
        <Suspense fallback={<ListingSkeleton />}>
          <ProductListing searchParams={searchParams} basePath="/shop" />
        </Suspense>
      </Container>
    </>
  );
}
