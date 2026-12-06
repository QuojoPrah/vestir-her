/**
 * The single source of truth for what a customer pays for one unit.
 * Used by product pages, the cart and (Milestone 5) checkout, always on the
 * server with values read from the database — never from the browser.
 */
export function unitPrice(product: { price: number; salePrice: number | null }, variant?: { priceOverride: number | null } | null): number {
  if (variant?.priceOverride != null) return variant.priceOverride;
  if (product.salePrice != null && product.salePrice < product.price) return product.salePrice;
  return product.price;
}

/** Units that can still be sold: on hand minus those held for unpaid orders. */
export function available(variant: { stockOnHand: number; stockReserved: number; isActive?: boolean }): number {
  if (variant.isActive === false) return 0;
  return Math.max(0, variant.stockOnHand - variant.stockReserved);
}

/** Largest quantity of one variant a single cart line may hold (matches the DB check). */
export const MAX_LINE_QUANTITY = 20;
