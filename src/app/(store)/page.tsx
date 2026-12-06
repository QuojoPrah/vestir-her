import { Hero, type HeroSlide } from "@/components/homepage/hero";
import { Newsletter } from "@/components/homepage/newsletter";
import {
  BrandStory,
  CustomerReviews,
  FeaturedCollection,
  InstagramGallery,
  OccasionInspiration,
  ProductRail,
  ServiceStrip,
  ShopByCategory,
} from "@/components/homepage/sections";
import { siteConfig } from "@/config/site";
import {
  getBestSellers,
  getFeaturedCollection,
  getHeroBanner,
  getHomepageCategories,
  getNewArrivals,
} from "@/lib/catalog/queries";
import { brandPillars, occasions } from "@/lib/demo-content";

// Copy used when the admin has not set up a hero banner yet.
const fallbackHero: HeroSlide = {
  eyebrow: "New season · Accra",
  title: ["Find Your Style.", "Wear Your Confidence."],
  subtitle: "Discover beautiful dresses designed to make every moment feel special.",
  image: {
    src: "/images/demo/blush-ruched-midi.jpg",
    alt: "Blush-pink ruched midi dress with sheer mesh yoke and long sleeves, styled in a boutique",
  },
  primary: { label: "Shop Collection", href: "/shop" },
  secondary: { label: "Explore New Arrivals", href: "/shop?sort=newest" },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "ClothingStore",
  name: siteConfig.name,
  slogan: siteConfig.tagline,
  url: siteConfig.url,
  address: { "@type": "PostalAddress", addressLocality: "Accra", addressCountry: "GH" },
  areaServed: "GH",
  currenciesAccepted: "GHS",
  sameAs: [siteConfig.instagram.url],
};

export default async function HomePage() {
  const [hero, categories, newArrivals, bestSellers, featured] = await Promise.all([
    getHeroBanner(),
    getHomepageCategories(),
    getNewArrivals(4),
    getBestSellers(4),
    getFeaturedCollection(),
  ]);
  const slide = hero ?? fallbackHero;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c") }}
      />
      <Hero slide={slide} />
      <ServiceStrip />
      <ShopByCategory categories={categories} />
      <ProductRail
        id="new"
        eyebrow="Just landed"
        title="New Arrivals"
        description="The latest pieces, chosen for the season ahead."
        products={newArrivals}
        viewAllHref="/shop?sort=newest"
        tone="beige"
      />
      <BrandStory pillars={brandPillars} />
      <ProductRail
        id="best"
        eyebrow="Most loved"
        title="Best Sellers"
        description="The dresses our customers keep coming back for."
        products={bestSellers}
        viewAllHref="/shop?sort=best-selling"
      />
      <FeaturedCollection collection={featured} />
      <OccasionInspiration occasions={occasions} />
      <CustomerReviews reviews={[]} />
      <InstagramGallery />
      <Newsletter />
    </>
  );
}
