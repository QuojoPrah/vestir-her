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
