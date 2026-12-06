import { randomBytes } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { addItem, getCartView, mergeGuestCart, setItemQuantity, type CartOwner } from "@/lib/cart/service";
import { db } from "@/lib/database/client";
import { unitPrice } from "@/lib/pricing";

const guest = (): CartOwner => ({ guestToken: randomBytes(32).toString("base64url") });

async function variantWithStock(stock: number) {
  const v = await db.productVariant.findFirstOrThrow({ where: { isActive: true, product: { status: "ACTIVE", salePrice: null } }, include: { product: true } });
  await db.productVariant.update({ where: { id: v.id }, data: { stockOnHand: stock, stockReserved: 0, priceOverride: null } });
  return v;
}

let userId: string;
beforeEach(async () => {
  await db.cart.deleteMany({});
  const u = await db.user.upsert({
    where: { email: "cart-test@example.test" },
    create: { id: "cart-test-user", email: "cart-test@example.test", name: "Cart Test", emailVerified: true },
    update: {},
  });
  userId = u.id;
});
afterAll(() => db.$disconnect());

describe("cart service", () => {
  it("adds an item using the database price, never a client value", async () => {
    const v = await variantWithStock(5);
    const owner = guest();
    expect(await addItem(owner, v.id, 2)).toEqual({ ok: true, count: 2 });
    const view = await getCartView(owner);
    expect(view.lines).toHaveLength(1);
    expect(view.lines[0].unitPrice).toBe(unitPrice(v.product));
    expect(view.subtotal).toBe(unitPrice(v.product) * 2);
  });

  it("refuses more than is in stock, counting what's already in the bag", async () => {
    const v = await variantWithStock(3);
    const owner = guest();
    expect((await addItem(owner, v.id, 2)).ok).toBe(true);
    const r = await addItem(owner, v.id, 2);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/Only 3 left.*already have 2/);
  });

  it("counts reserved units as unavailable", async () => {
    const v = await variantWithStock(2);
    await db.productVariant.update({ where: { id: v.id }, data: { stockReserved: 2 } });
    const r = await addItem(guest(), v.id, 1);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/sold out/);
  });

  it("rejects invalid quantities, unknown variants and unpublished products", async () => {
    const v = await variantWithStock(5);
    expect((await addItem(guest(), v.id, 0)).ok).toBe(false);
    expect((await addItem(guest(), v.id, 21)).ok).toBe(false);
    expect((await addItem(guest(), v.id, 1.5)).ok).toBe(false);
    expect((await addItem(guest(), "nope", 1)).ok).toBe(false);
    await db.product.update({ where: { id: v.productId }, data: { status: "DRAFT" } });
    try {
      expect((await addItem(guest(), v.id, 1)).ok).toBe(false);
    } finally {
      await db.product.update({ where: { id: v.productId }, data: { status: "ACTIVE" } });
    }
  });

  it("uses the variant price override and sale price", async () => {
    const v = await variantWithStock(5);
    const owner = guest();
    await db.product.update({ where: { id: v.productId }, data: { salePrice: v.product.price - 1000 } });
    try {
      await addItem(owner, v.id, 1);
      expect((await getCartView(owner)).lines[0].unitPrice).toBe(v.product.price - 1000);
      expect((await getCartView(owner)).lines[0].compareAtPrice).toBe(v.product.price);
      await db.productVariant.update({ where: { id: v.id }, data: { priceOverride: 12345 } });
      expect((await getCartView(owner)).lines[0].unitPrice).toBe(12345);
    } finally {
      await db.product.update({ where: { id: v.productId }, data: { salePrice: null } });
      await db.productVariant.update({ where: { id: v.id }, data: { priceOverride: null } });
    }
  });

  it("flags lines whose stock ran out after they were added, and leaves them out of the subtotal", async () => {
    const v = await variantWithStock(5);
    const owner = guest();
    await addItem(owner, v.id, 4);
    await db.productVariant.update({ where: { id: v.id }, data: { stockOnHand: 2 } });
    let view = await getCartView(owner);
    expect(view.lines[0].issue).toBe("insufficient");
    expect(view.hasIssues).toBe(true);
    expect(view.subtotal).toBe(0);
    await db.productVariant.update({ where: { id: v.id }, data: { stockOnHand: 0 } });
    view = await getCartView(owner);
    expect(view.lines[0].issue).toBe("unavailable");
  });

  it("only lets an owner change their own lines", async () => {
    const v = await variantWithStock(5);
    const a = guest();
    const b = guest();
    await addItem(a, v.id, 1);
    const line = (await getCartView(a)).lines[0];
    expect((await setItemQuantity(b, line.id, 3)).ok).toBe(false);
    expect((await setItemQuantity(b, line.id, 0)).ok).toBe(false);
    expect((await getCartView(a)).lines[0].quantity).toBe(1);
    expect(await setItemQuantity(a, line.id, 3)).toEqual({ ok: true, count: 3 });
    expect(await setItemQuantity(a, line.id, 0)).toEqual({ ok: true, count: 0 });
  });

  it("merges a guest bag into the account on sign-in, capped by stock", async () => {
    const v = await variantWithStock(3);
    const g = guest();
    const user: CartOwner = { userId };
    await addItem(user, v.id, 2);
    await addItem(g, v.id, 2);
    await mergeGuestCart(userId, (g as { guestToken: string }).guestToken);
    const view = await getCartView(user);
    expect(view.lines[0].quantity).toBe(3);
    expect((await getCartView(g)).lines).toHaveLength(0);
  });

  it("ignores expired guest carts", async () => {
    const v = await variantWithStock(5);
    const g = guest();
    await addItem(g, v.id, 1);
    await db.cart.updateMany({ where: { guestToken: (g as { guestToken: string }).guestToken }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await getCartView(g)).lines).toHaveLength(0);
  });
});
