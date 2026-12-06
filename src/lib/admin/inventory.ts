import "server-only";
import { db } from "@/lib/database/client";
import { AdminError, audit } from "./core";

export type StockChange =
  | { mode: "receive"; quantity: number; note?: string }
  | { mode: "remove"; quantity: number; note: string }
  | { mode: "count"; quantity: number; note?: string }
  | { mode: "return"; quantity: number; note?: string };

/**
 * Changes stock on hand and records it in the ledger, in one transaction.
 * The row is locked while we compute the change, so two staff members
 * adjusting the same item at once can't lose an update. Stock on hand can
 * never fall below what is reserved for unpaid orders (the database enforces
 * this too).
 */
export async function adjustStock(actorId: string, variantId: string, change: StockChange) {
  if (!Number.isInteger(change.quantity) || change.quantity < 0 || change.quantity > 10_000) throw new AdminError("Enter a whole number from 0 to 10,000.", "quantity");
  if (change.mode !== "count" && change.quantity === 0) throw new AdminError("Enter how many units.", "quantity");

  return db.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ stockOnHand: number; stockReserved: number; sku: string; productId: string }[]>`
      SELECT "stockOnHand", "stockReserved", sku, "productId" FROM "ProductVariant" WHERE id = ${variantId} FOR UPDATE`;
    const v = rows[0];
    if (!v) throw new AdminError("This item no longer exists.");

    const delta =
      change.mode === "receive" || change.mode === "return" ? change.quantity : change.mode === "remove" ? -change.quantity : change.quantity - v.stockOnHand;
    const next = v.stockOnHand + delta;
    if (next < v.stockReserved) {
      throw new AdminError(
        v.stockReserved
          ? `${v.stockReserved} of these are held for unpaid orders, so stock can't go below ${v.stockReserved}.`
          : "Stock can't go below zero.",
        "quantity",
      );
    }
    if (delta === 0) return { sku: v.sku, productId: v.productId, stockOnHand: v.stockOnHand, delta: 0 };

    await tx.productVariant.update({ where: { id: variantId }, data: { stockOnHand: next } });
    const type = change.mode === "receive" ? "RESTOCK" : change.mode === "return" ? "RETURN" : "ADJUSTMENT";
    const note = change.note?.trim() || (change.mode === "count" ? `Stock count: ${v.stockOnHand} → ${next}` : null);
    await tx.inventoryTransaction.create({ data: { variantId, type, onHandDelta: delta, note, createdById: actorId } });
    await audit(tx, actorId, "inventory.adjust", "ProductVariant", variantId, { sku: v.sku, mode: change.mode, delta, from: v.stockOnHand, to: next });
    return { sku: v.sku, productId: v.productId, stockOnHand: next, delta };
  });
}
