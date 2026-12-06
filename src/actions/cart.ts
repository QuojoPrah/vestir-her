"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { ownerForWrite } from "@/lib/cart/current";
import { addItem, setItemQuantity, type CartResult } from "@/lib/cart/service";
import { clientFingerprint, rateLimit } from "@/lib/rate-limit";

const id = z.string().trim().min(1).max(64);
const qty = z.coerce.number().int();

async function limited() {
  const r = await rateLimit(`cart:${await clientFingerprint()}`, 60, 60);
  return !r.ok;
}

const TOO_FAST: CartResult = { ok: false, error: "You're going a little fast. Please wait a moment and try again." };

export async function addToCart(variantId: string, quantity: number): Promise<CartResult> {
  const parsed = z.object({ variantId: id, quantity: qty }).safeParse({ variantId, quantity });
  if (!parsed.success) return { ok: false, error: "Please choose a size and colour." };
  if (await limited()) return TOO_FAST;
  const result = await addItem(await ownerForWrite(), parsed.data.variantId, parsed.data.quantity);
  if (result.ok) refresh(); // update the bag count in the header
  return result;
}

export async function updateCartItem(itemId: string, quantity: number): Promise<CartResult> {
  const parsed = z.object({ itemId: id, quantity: qty }).safeParse({ itemId, quantity });
  if (!parsed.success) return { ok: false, error: "Please choose a valid quantity." };
  if (await limited()) return TOO_FAST;
  const result = await setItemQuantity(await ownerForWrite(), parsed.data.itemId, parsed.data.quantity);
  refresh();
  return result;
}

export async function removeCartItem(itemId: string): Promise<CartResult> {
  return updateCartItem(itemId, 0);
}
