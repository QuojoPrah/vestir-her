import type { Silhouette } from "@/lib/demo-content";

/** What a product card needs — built on the server from the database. */
export type ProductSummary = {
  id: string;
  slug: string;
  name: string;
  categoryName: string | null;
  price: number;
  salePrice: number | null;
  colours: { name: string; hex: string }[];
  /** Sizes with at least one unit available, in size order. */
  sizesInStock: string[];
  image: { src: string; alt: string } | null;
  isNewArrival: boolean;
  soldOut: boolean;
  /** Demo products without photos render a labelled illustration. */
  illustration: { silhouette: Silhouette; colour: string } | null;
};

export type CategoryTileData = {
  name: string;
  slug: string;
  description: string | null;
  image: { src: string; alt: string } | null;
};

export type HeroBanner = {
  eyebrow: string;
  title: [string, string];
  subtitle: string;
  image: { src: string; alt: string };
  primary: { label: string; href: string };
  secondary: { label: string; href: string };
};

export type StorePublicSettings = {
  businessName: string;
  tagline: string;
  whatsappNumber: string;
  whatsappGreeting: string;
  instagramUrl: string | null;
  announcements: string[];
};

export type ProductVariantOption = {
  id: string;
  sku: string;
  size: string;
  colour: string;
  /** Effective unit price in pesewas. */
  price: number;
  available: number;
  lowStock: boolean;
};

export type ProductDetail = {
  id: string;
  slug: string;
  sku: string;
  name: string;
  shortDescription: string | null;
  description: string;
  price: number;
  salePrice: number | null;
  isNewArrival: boolean;
  sizingNote: string | null;
  fabricAndCare: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  category: { name: string; slug: string } | null;
  images: { src: string; alt: string; width: number | null; height: number | null; colour: string | null }[];
  illustration: { silhouette: Silhouette; colour: string } | null;
  colours: { name: string; hex: string; slug: string }[];
  sizes: string[];
  variants: ProductVariantOption[];
  reviews: { id: string; authorName: string; rating: number; title: string | null; body: string; createdAt: string; verified: boolean }[];
  reviewCount: number;
  averageRating: number | null;
  primaryCategoryId: string | null;
};

export type SizeChartRow = {
  name: string;
  bust: [number | null, number | null];
  waist: [number | null, number | null];
  hips: [number | null, number | null];
};
