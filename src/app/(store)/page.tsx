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
import { brandPillars, demoProducts, homeCategories, occasions } from "@/lib/demo-content";

// Homepage content is demo data until Milestone 2 moves it into the database.
const heroSlide: HeroSlide = {
  eyebrow: "New season · Accra",
  title: ["Find Your Style.", "Wear Your Confidence."],
  subtitle: "Discover beautiful dresses designed to make every moment feel special.",
  image: {
    src: "/images/demo/blush-ruched-midi.jpg",
    alt: "Blush-pink ruched midi dress with sheer mesh yoke and long sleeves, styled in a boutique",
  },
  caption: { label: "The Amara Ruched Midi", href: "/product/blush-ruched-midi" },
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

export default function HomePage() {
  const newArrivals = demoProducts.filter((p) => p.isNew).slice(0, 4);
  const bestSellers = demoProducts.filter((p) => p.isBestSeller).slice(0, 4);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c") }}
      />
      <Hero slide={heroSlide} />
      <ServiceStrip />
      <ShopByCategory categories={homeCategories} />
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
      <FeaturedCollection />
      <OccasionInspiration occasions={occasions} />
      <CustomerReviews reviews={[]} />
      <InstagramGallery />
      <Newsletter />
    </>
  );
}
