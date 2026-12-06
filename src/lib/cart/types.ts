import type { Silhouette } from "@/lib/demo-content";

export type CartLine = {
  id: string;
  variantId: string;
  sku: string;
  productName: string;
  productSlug: string;
  size: string;
  colour: string;
  colourHex: string;
  image: { src: string; alt: string } | null;
  illustration: { silhouette: Silhouette; colour: string } | null;
  /** Current price per unit, pesewas. */
  unitPrice: number;
  /** Regular price when the item is discounted. */
  compareAtPrice: number | null;
  quantity: number;
  available: number;
  lineTotal: number;
  /** "unavailable": sold out or withdrawn. "insufficient": fewer left than in the bag. */
  issue: "unavailable" | "insufficient" | null;
};

export type CartView = {
  lines: CartLine[];
  /** Units in lines without issues. */
  count: number;
  /** Sum of lines without issues, pesewas. Delivery and discounts come at checkout. */
  subtotal: number;
  hasIssues: boolean;
};
