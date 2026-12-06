import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/database/client";
import { demoProducts } from "@/lib/demo-content";
import { available, MAX_LINE_QUANTITY, unitPrice } from "@/lib/pricing";
import type { CartView } from "./types";

/**
 * Cart rules. Every price, name and stock figure is read from the database
 * here; the browser only ever sends a variant id and a quantity.
 *
 * A cart does not hold stock. Stock is reserved atomically when an order is
 * placed (Milestone 5), so the cart re-checks availability every time it is
 * shown and tells the customer when something has sold out or run low.
 */
export type CartOwner = { userId: string } | { guestToken: string };

export type CartResult = { ok: true; count: number } | { ok: false; error: string };

const GUEST_CART_DAYS = 30;

function ownerWhere(owner: CartOwner): Prisma.CartWhereUniqueInput {
  return "userId" in owner ? { userId: owner.userId } : { guestToken: owner.guestToken };
}

function freshExpiry(owner: CartOwner) {
  return "guestToken" in owner ? new Date(Date.now() + GUEST_CART_DAYS * 86_400_000) : null;
}

async function findCart(owner: CartOwner, tx: Prisma.TransactionClient = db) {
  const cart = await tx.cart.findUnique({ where: ownerWhere(owner), select: { id: true, expiresAt: true } });
  if (cart?.expiresAt && cart.expiresAt < new Date()) {
    await tx.cart.delete({ where: { id: cart.id } });
    return null;
  }
  return cart;
}

async function ensureCart(owner: CartOwner, tx: Prisma.TransactionClient) {
  const existing = await findCart(owner, tx);
  if (existing) {
    await tx.cart.update({ where: { id: existing.id }, data: { expiresAt: freshExpiry(owner) } });
    return existing.id;
  }
  const created = await tx.cart.create({ data: { ...owner, expiresAt: freshExpiry(owner) }, select: { id: true } });
  return created.id;
}

const variantForCart = {
  id: true,
  isActive: true,
  stockOnHand: true,
  stockReserved: true,
  priceOverride: true,
  size: { select: { name: true } },
  colour: { select: { name: true } },
  product: { select: { name: true, price: true, salePrice: true, status: true, deletedAt: true } },
} satisfies Prisma.ProductVariantSelect;

type VariantForCart = Prisma.ProductVariantGetPayload<{ select: typeof variantForCart }>;

function sellable(v: VariantForCart) {
  return v.isActive && v.product.status === "ACTIVE" && v.product.deletedAt == null;
}

function stockMessage(v: VariantForCart, qty: number) {
  if (qty <= 0) return `Sorry, ${v.product.name} in ${v.colour.name}, size ${v.size.name} has just sold out.`;
  return `Only ${qty} left of ${v.product.name} in ${v.colour.name}, size ${v.size.name}.`;
}

async function countItems(cartId: string, tx: Prisma.TransactionClient) {
  const agg = await tx.cartItem.aggregate({ where: { cartId }, _sum: { quantity: true } });
  return agg._sum.quantity ?? 0;
}

function validQuantity(q: unknown): q is number {
  return Number.isInteger(q) && (q as number) >= 1 && (q as number) <= MAX_LINE_QUANTITY;
}

export async function addItem(owner: CartOwner, variantId: string, quantity: number): Promise<CartResult> {
  if (!validQuantity(quantity)) return { ok: false, error: "Please choose a quantity between 1 and 20." };
  return db.$transaction(async (tx) => {
    const variant = await tx.productVariant.findUnique({ where: { id: variantId }, select: variantForCart });
    if (!variant || !sellable(variant)) return { ok: false, error: "This item is no longer available." };

    const cartId = await ensureCart(owner, tx);
    const line = await tx.cartItem.findUnique({ where: { cartId_variantId: { cartId, variantId } }, select: { quantity: true } });
    const wanted = (line?.quantity ?? 0) + quantity;
    const left = available(variant);
    if (wanted > left) {
      const inBag = line?.quantity ?? 0;
      return {
        ok: false,
        error: inBag && left > 0 ? `${stockMessage(variant, left)} You already have ${inBag} in your bag.` : stockMessage(variant, left),
      };
    }
    if (wanted > MAX_LINE_QUANTITY) return { ok: false, error: `You can add up to ${MAX_LINE_QUANTITY} of one item.` };

    await tx.cartItem.upsert({
      where: { cartId_variantId: { cartId, variantId } },
      create: { cartId, variantId, quantity: wanted },
      update: { quantity: wanted },
    });
    return { ok: true, count: await countItems(cartId, tx) };
  });
}

/** Sets a line's quantity; 0 removes it. The line must belong to this owner's cart. */
export async function setItemQuantity(owner: CartOwner, itemId: string, quantity: number): Promise<CartResult> {
  if (quantity !== 0 && !validQuantity(quantity)) return { ok: false, error: "Please choose a quantity between 1 and 20." };
  return db.$transaction(async (tx) => {
    const cart = await findCart(owner, tx);
    const item = cart && (await tx.cartItem.findFirst({ where: { id: itemId, cartId: cart.id }, select: { id: true, variant: { select: variantForCart } } }));
    if (!cart || !item) return { ok: false, error: "That item isn't in your bag any more." };
    if (quantity === 0) {
      await tx.cartItem.delete({ where: { id: item.id } });
    } else {
      if (!sellable(item.variant)) return { ok: false, error: "This item is no longer available. Please remove it." };
      const left = available(item.variant);
      if (quantity > left) return { ok: false, error: stockMessage(item.variant, left) };
      await tx.cartItem.update({ where: { id: item.id }, data: { quantity } });
    }
    return { ok: true, count: await countItems(cart.id, tx) };
  });
}

/**
 * Moves a guest's bag into the signed-in customer's bag, then deletes it.
 * Quantities are added together and capped at what's in stock.
 */
export async function mergeGuestCart(userId: string, guestToken: string): Promise<void> {
  await db.$transaction(async (tx) => {
    const guest = await tx.cart.findUnique({
      where: { guestToken },
      select: { id: true, userId: true, items: { select: { variantId: true, quantity: true, variant: { select: variantForCart } } } },
    });
    if (!guest) return;
    if (guest.items.length) {
      const cartId = await ensureCart({ userId }, tx);
      for (const item of guest.items) {
        if (!sellable(item.variant)) continue;
        const line = await tx.cartItem.findUnique({ where: { cartId_variantId: { cartId, variantId: item.variantId } }, select: { quantity: true } });
        const quantity = Math.min((line?.quantity ?? 0) + item.quantity, available(item.variant), MAX_LINE_QUANTITY);
        if (quantity < 1) continue;
        await tx.cartItem.upsert({
          where: { cartId_variantId: { cartId, variantId: item.variantId } },
          create: { cartId, variantId: item.variantId, quantity },
          update: { quantity },
        });
      }
    }
    await tx.cart.delete({ where: { id: guest.id } });
  });
}

const demoBySlug = new Map(demoProducts.map((p) => [p.slug, p]));

/** Everything the bag page shows, with current prices and stock problems flagged. */
export async function getCartView(owner: CartOwner): Promise<CartView> {
  const cart = await findCart(owner);
  if (!cart) return { lines: [], count: 0, subtotal: 0, hasIssues: false };

  const items = await db.cartItem.findMany({
    where: { cartId: cart.id },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      quantity: true,
      variant: {
        select: {
          ...variantForCart,
          sku: true,
          colour: { select: { name: true, hex: true } },
          product: {
            select: {
              ...variantForCart.product.select,
              slug: true,
              isDemo: true,
              images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true } },
            },
          },
        },
      },
    },
  });

  let subtotal = 0;
  let count = 0;
  let hasIssues = false;
  const lines = items.map((item) => {
    const v = item.variant;
    const left = sellable(v) ? available(v) : 0;
    const price = unitPrice(v.product, v);
    const issue: CartView["lines"][number]["issue"] =
      left === 0 ? "unavailable" : item.quantity > left ? "insufficient" : null;
    if (issue) hasIssues = true;
    else {
      subtotal += price * item.quantity;
      count += item.quantity;
    }
    const demo = v.product.isDemo && !v.product.images[0] ? demoBySlug.get(v.product.slug) : undefined;
    return {
      id: item.id,
      variantId: v.id,
      sku: v.sku,
      productName: v.product.name,
      productSlug: v.product.slug,
      size: v.size.name,
      colour: v.colour.name,
      colourHex: v.colour.hex,
      image: v.product.images[0] ? { src: v.product.images[0].url, alt: v.product.images[0].alt } : null,
      illustration: demo ? { silhouette: demo.silhouette, colour: v.colour.hex } : null,
      unitPrice: price,
      compareAtPrice: price < v.product.price ? v.product.price : null,
      quantity: item.quantity,
      available: left,
      lineTotal: price * item.quantity,
      issue,
    };
  });
  return { lines, count, subtotal, hasIssues };
}

export async function getCartCount(owner: CartOwner): Promise<number> {
  const cart = await findCart(owner);
  return cart ? countItems(cart.id, db) : 0;
}
