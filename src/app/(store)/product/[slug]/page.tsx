import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductRail } from "@/components/homepage/sections";
import { ProductDetails, ProductReviews } from "@/components/product/product-details";
import { MeasuringTips, SizeChart } from "@/components/product/size-guide";
import { ProductView } from "@/components/product/product-view";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Container } from "@/components/shared/ui";
import { siteConfig } from "@/config/site";
import { staticSlugs } from "@/lib/catalog/listing";
import { getProduct, getRelatedProducts, getSizeChart } from "@/lib/catalog/product";
import { getPublicSettings } from "@/lib/catalog/queries";

export function generateStaticParams() {
  return staticSlugs("product");
}

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return { title: "Dress not found" };
  const description = product.seoDescription ?? product.shortDescription ?? product.description.slice(0, 155);
  const image = product.images[0];
  return {
    title: product.seoTitle ?? product.name,
    description,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: { title: product.name, description, type: "website", images: image ? [{ url: image.src, alt: image.alt }] : undefined },
  };
}

export default async function ProductPage({ params }: PageProps<"/product/[slug]">) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  const [settings, sizeChart, related] = await Promise.all([getPublicSettings(), getSizeChart(), getRelatedProducts(product.id, product.primaryCategoryId)]);
  const url = `${siteConfig.url}/product/${product.slug}`;

  // Structured data from real values only: no rating unless real reviews exist.
  const anyAvailable = product.variants.some((v) => v.available > 0);
  const prices = product.variants.map((v) => v.price);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    description: product.shortDescription ?? product.description,
    image: product.images.map((i) => i.src),
    brand: { "@type": "Brand", name: settings.businessName },
    url,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "GHS",
      lowPrice: ((prices.length ? Math.min(...prices) : (product.salePrice ?? product.price)) / 100).toFixed(2),
      highPrice: ((prices.length ? Math.max(...prices) : product.price) / 100).toFixed(2),
      availability: anyAvailable ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
    ...(product.averageRating != null && product.reviewCount > 0
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: product.averageRating.toFixed(1), reviewCount: product.reviewCount } }
      : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Container className="pb-16 pt-6 lg:pt-10">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Shop", href: "/shop" },
            ...(product.category ? [{ label: product.category.name, href: `/categories/${product.category.slug}` }] : []),
            { label: product.name },
          ]}
        />
        <div className="mt-6 lg:mt-8">
          <ProductView
            product={product}
            productUrl={url}
            whatsapp={{ number: settings.whatsappNumber }}
            sizeGuide={
              <div className="space-y-8">
                <SizeChart rows={sizeChart} />
                <MeasuringTips />
              </div>
            }
          />
        </div>
        <div className="mt-16 grid gap-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
          <ProductReviews product={product} />
          <ProductDetails product={product} />
        </div>
      </Container>
      <ProductRail id="related" eyebrow="You may also love" title="Complete the look" products={related} viewAllHref={product.category ? `/categories/${product.category.slug}` : "/shop"} tone="beige" />
    </>
  );
}
