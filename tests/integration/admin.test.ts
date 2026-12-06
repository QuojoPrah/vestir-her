import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AdminError } from "@/lib/admin/core";
import { saveCoupon } from "@/lib/admin/catalogue";
import { adjustStock } from "@/lib/admin/inventory";
import { changeOrderStatus, releaseReservation } from "@/lib/admin/orders";
import { deleteProduct, saveProduct } from "@/lib/admin/products";
import { setUserRole } from "@/lib/admin/settings";
import { changeWhatsAppStatus } from "@/lib/admin/whatsapp";
import { db } from "@/lib/database/client";
import { productInputSchema } from "@/lib/validation/schemas";

let ownerId: string;
let sizes: { id: string; name: string }[];
let colours: { id: string; name: string }[];
const stamp = Date.now().toString(36).toUpperCase();

async function user(email: string, role: "CUSTOMER" | "STAFF" | "ADMIN" | "OWNER") {
  return db.user.upsert({ where: { email }, create: { id: `t-${email}`, email, name: email.split("@")[0], role, emailVerified: true }, update: { role } });
}

function productForm(over: Record<string, unknown> = {}) {
  return productInputSchema.parse({
    name: "Test Wrap Dress",
    slug: `test-wrap-${stamp.toLowerCase()}`,
    sku: `T-${stamp}`,
    description: "A wrap dress used by the admin integration tests.",
    price: "450",
    status: "ACTIVE",
    isNewArrival: "on",
    variants: [
      { sizeId: sizes[0].id, colourId: colours[0].id, sku: `T-${stamp}-A`, initialStock: "4", isActive: true },
      { sizeId: sizes[1].id, colourId: colours[0].id, sku: `T-${stamp}-B`, initialStock: "0", isActive: true },
    ],
    ...over,
  });
}

/** Seeded variants these tests change directly; restored afterwards so other suites see the seed. */
const touched = new Map<string, { stockOnHand: number; stockReserved: number }>();

async function variant(onHand: number, reserved = 0) {
  const v = await db.productVariant.findFirstOrThrow({ where: { isActive: true, product: { status: "ACTIVE", isDemo: true } }, orderBy: { sku: "asc" } });
  if (!touched.has(v.id)) touched.set(v.id, { stockOnHand: v.stockOnHand, stockReserved: v.stockReserved });
  return db.productVariant.update({ where: { id: v.id }, data: { stockOnHand: onHand, stockReserved: reserved } });
}

async function order(status: "PENDING_PAYMENT" | "PAID", variantId: string, quantity: number) {
  return db.order.create({
    data: {
      orderNumber: `VH-T-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      status,
      paymentStatus: status === "PAID" ? "PAID" : "PENDING",
      email: "buyer@example.test",
      phone: "+233241234567",
      firstName: "Ama",
      lastName: "Test",
      region: "GREATER_ACCRA",
      city: "Accra",
      street: "1 Test Street",
      deliveryMethodName: "Standard delivery",
      subtotal: 10000,
      total: 10000,
      items: { create: { variantId, productName: "Test", productSlug: "test", sku: "T", sizeName: "M", colourName: "Blush", unitPrice: 10000 / quantity, quantity, lineTotal: 10000 } },
    },
  });
}

beforeAll(async () => {
  ownerId = (await user("owner-admin-test@example.test", "OWNER")).id;
  sizes = await db.size.findMany({ orderBy: { sortOrder: "asc" } });
  colours = await db.colour.findMany({ orderBy: { name: "asc" } });
});
afterAll(async () => {
  // Leave the shared test database as the seed made it for the other suites.
  await db.order.deleteMany({ where: { orderNumber: { startsWith: "VH-T-" } } });
  await db.product.deleteMany({ where: { sku: { startsWith: `T-${stamp}` } } });
  for (const [id, stock] of touched) {
    await db.productVariant.update({ where: { id }, data: { stockReserved: 0 } });
    await db.productVariant.update({ where: { id }, data: stock });
    await db.inventoryTransaction.deleteMany({ where: { variantId: id, createdById: ownerId } });
  }
  await db.$disconnect();
});

describe("products", () => {
  let productId: string;

  it("creates a product with variants, opening stock in the ledger, and an audit entry", async () => {
    const p = await saveProduct(ownerId, null, productForm());
    productId = p.id;
    const saved = await db.product.findUniqueOrThrow({ where: { id: p.id }, include: { variants: { include: { inventory: true } } } });
    expect(saved.price).toBe(45000);
    expect(saved.publishedAt).not.toBeNull();
    expect(saved.variants).toHaveLength(2);
    const a = saved.variants.find((v) => v.sku.endsWith("-A"))!;
    expect(a.stockOnHand).toBe(4);
    expect(a.inventory).toEqual([expect.objectContaining({ type: "RESTOCK", onHandDelta: 4 })]);
    expect(saved.variants.find((v) => v.sku.endsWith("-B"))!.inventory).toHaveLength(0);
    expect(await db.auditLog.count({ where: { entityId: p.id, action: "product.create" } })).toBe(1);
  });

  it("never changes stock from the product form, and hides variants left out instead of deleting them", async () => {
    const before = await db.productVariant.findMany({ where: { productId }, orderBy: { sku: "asc" } });
    const [a] = before;
    await saveProduct(ownerId, productId, productForm({ variants: [{ id: a.id, sizeId: a.sizeId, colourId: a.colourId, sku: a.sku, initialStock: "99", isActive: true }] }));
    const after = await db.productVariant.findMany({ where: { productId }, orderBy: { sku: "asc" } });
    expect(after).toHaveLength(2);
    expect(after[0].stockOnHand).toBe(4);
    expect(after[1].isActive).toBe(false);
  });

  it("gives friendly errors for duplicate slugs and SKUs", async () => {
    await expect(saveProduct(ownerId, null, productForm({ sku: `T-${stamp}-NEW`, variants: [], status: "DRAFT" }))).rejects.toThrow(/web address/i);
    await expect(
      saveProduct(ownerId, null, productForm({ slug: `other-${stamp.toLowerCase()}`, sku: `T-${stamp}-X`, status: "DRAFT", variants: [{ sizeId: sizes[2].id, colourId: colours[1].id, sku: `T-${stamp}-A`, isActive: true }] })),
    ).rejects.toThrow(AdminError);
  });

  it("rejects a sale price above the price and a published product with no active variants", () => {
    expect(() => productForm({ salePrice: "500" })).toThrow(/lower than the regular price/);
    expect(() => productForm({ variants: [] })).toThrow(/at least one active/);
  });

  it("soft-deletes: hidden from the shop, removed from bags, kept for orders", async () => {
    const v = await db.productVariant.findFirstOrThrow({ where: { productId, isActive: true } });
    const cart = await db.cart.create({ data: { guestToken: `admin-test-${stamp}`, items: { create: { variantId: v.id, quantity: 1 } } } });
    await deleteProduct(ownerId, productId);
    const p = await db.product.findUniqueOrThrow({ where: { id: productId } });
    expect(p.deletedAt).not.toBeNull();
    expect(await db.cartItem.count({ where: { cartId: cart.id } })).toBe(0);
  });
});

describe("stock adjustments", () => {
  it("receives, removes and counts stock, recording each in the ledger", async () => {
    const v = await variant(5);
    expect((await adjustStock(ownerId, v.id, { mode: "receive", quantity: 3 })).stockOnHand).toBe(8);
    expect((await adjustStock(ownerId, v.id, { mode: "remove", quantity: 2, note: "Damaged" })).stockOnHand).toBe(6);
    expect((await adjustStock(ownerId, v.id, { mode: "count", quantity: 4 })).stockOnHand).toBe(4);
    expect((await adjustStock(ownerId, v.id, { mode: "count", quantity: 4 })).delta).toBe(0);
    const ledger = await db.inventoryTransaction.findMany({ where: { variantId: v.id }, orderBy: { createdAt: "desc" }, take: 3 });
    expect(ledger.map((t) => [t.type, t.onHandDelta])).toEqual([["ADJUSTMENT", -2], ["ADJUSTMENT", -2], ["RESTOCK", 3]]);
  });

  it("never lets stock on hand fall below what's held for unpaid orders", async () => {
    const v = await variant(5, 3);
    await expect(adjustStock(ownerId, v.id, { mode: "remove", quantity: 3, note: "x" })).rejects.toThrow(/held for unpaid orders/);
    await expect(adjustStock(ownerId, v.id, { mode: "count", quantity: 2 })).rejects.toThrow(AdminError);
    expect((await db.productVariant.findUniqueOrThrow({ where: { id: v.id } })).stockOnHand).toBe(5);
  });

  it("doesn't lose updates when two people adjust at once", async () => {
    const v = await variant(0);
    await Promise.all(Array.from({ length: 10 }, () => adjustStock(ownerId, v.id, { mode: "receive", quantity: 1 })));
    expect((await db.productVariant.findUniqueOrThrow({ where: { id: v.id } })).stockOnHand).toBe(10);
  });

  it("validates quantities", async () => {
    const v = await variant(5);
    await expect(adjustStock(ownerId, v.id, { mode: "receive", quantity: 0 })).rejects.toThrow(/how many/);
    await expect(adjustStock(ownerId, v.id, { mode: "receive", quantity: -1 })).rejects.toThrow(AdminError);
    await expect(adjustStock(ownerId, v.id, { mode: "receive", quantity: 1.5 })).rejects.toThrow(AdminError);
  });
});

describe("order status", () => {
  it("follows the allowed steps and never marks an order paid by hand", async () => {
    const v = await variant(5);
    const o = await order("PAID", v.id, 1);
    await expect(changeOrderStatus(ownerId, o.id, "PAID", { to: "DELIVERED" })).rejects.toThrow(/can't be moved/);
    const p = await order("PENDING_PAYMENT", v.id, 1);
    await expect(changeOrderStatus(ownerId, p.id, "PENDING_PAYMENT", { to: "PAID" })).rejects.toThrow(/can't be moved/);
    const r = await changeOrderStatus(ownerId, o.id, "PAID", { to: "PROCESSING", note: "Packing" });
    expect(r.from).toBe("PAID");
    const history = await db.orderStatusHistory.findMany({ where: { orderId: o.id } });
    expect(history).toEqual([expect.objectContaining({ fromStatus: "PAID", toStatus: "PROCESSING", note: "Packing", changedById: ownerId })]);
  });

  it("refuses a stale change (someone else moved the order first)", async () => {
    const v = await variant(5);
    const o = await order("PAID", v.id, 1);
    const results = await Promise.allSettled([
      changeOrderStatus(ownerId, o.id, "PAID", { to: "PROCESSING" }),
      changeOrderStatus(ownerId, o.id, "PAID", { to: "PROCESSING" }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await db.orderStatusHistory.count({ where: { orderId: o.id } })).toBe(1);
  });

  it("releases held stock exactly once when an unpaid order is cancelled", async () => {
    const v = await variant(5, 2);
    const o = await order("PENDING_PAYMENT", v.id, 2);
    await changeOrderStatus(ownerId, o.id, "PENDING_PAYMENT", { to: "CANCELLED" });
    expect((await db.productVariant.findUniqueOrThrow({ where: { id: v.id } })).stockReserved).toBe(0);
    expect(await db.$transaction((tx) => releaseReservation(tx, o.id, ownerId, "again"))).toBe(false);
    expect((await db.productVariant.findUniqueOrThrow({ where: { id: v.id } })).stockReserved).toBe(0);
    expect(await db.inventoryTransaction.count({ where: { orderId: o.id, type: "RELEASE" } })).toBe(1);
  });
});

describe("WhatsApp requests", () => {
  it("only moves forward after staff confirm the customer messaged", async () => {
    const r = await db.whatsAppOrderRequest.create({ data: { requestNumber: `WA-T-${stamp}`, source: "CART", estimatedSubtotal: 1000, messageText: "Hello" } });
    await expect(changeWhatsAppStatus(ownerId, r.id, "LINK_OPENED", "AVAILABILITY_CONFIRMED")).rejects.toThrow(/can't be moved/);
    await expect(changeWhatsAppStatus(ownerId, r.id, "LINK_OPENED", "CONVERTED")).rejects.toThrow(AdminError);
    await changeWhatsAppStatus(ownerId, r.id, "LINK_OPENED", "IN_CONVERSATION");
    await expect(changeWhatsAppStatus(ownerId, r.id, "LINK_OPENED", "IN_CONVERSATION")).rejects.toThrow(/Someone else/);
    const saved = await db.whatsAppOrderRequest.findUniqueOrThrow({ where: { id: r.id } });
    expect(saved.status).toBe("IN_CONVERSATION");
    expect(saved.handledById).toBe(ownerId);
  });
});

describe("team roles", () => {
  it("changes a role and signs the person out", async () => {
    const u = await user("staff-to-be@example.test", "CUSTOMER");
    await db.session.create({ data: { id: `s-${stamp}`, token: `tok-${stamp}`, userId: u.id, expiresAt: new Date(Date.now() + 3_600_000) } });
    expect(await setUserRole(ownerId, "Staff-To-Be@example.test", "STAFF")).toEqual({ name: "staff-to-be", changed: true });
    expect((await db.user.findUniqueOrThrow({ where: { id: u.id } })).role).toBe("STAFF");
    expect(await db.session.count({ where: { userId: u.id } })).toBe(0);
  });

  it("won't let you change your own role or remove the last owner", async () => {
    await expect(setUserRole(ownerId, "owner-admin-test@example.test", "STAFF")).rejects.toThrow(/your own role/);
    await db.user.updateMany({ where: { role: "OWNER", id: { not: ownerId } }, data: { role: "ADMIN" } });
    const other = await user("second-admin@example.test", "ADMIN");
    // Make "other" the only owner, then try to demote them from ownerId (who we demote to ADMIN first via the DB).
    await db.user.update({ where: { id: other.id }, data: { role: "OWNER" } });
    await db.user.update({ where: { id: ownerId }, data: { role: "ADMIN" } });
    await expect(setUserRole(ownerId, other.email, "STAFF")).rejects.toThrow(/at least one owner/);
    await db.user.update({ where: { id: ownerId }, data: { role: "OWNER" } });
  });

  it("asks for an existing account", async () => {
    await expect(setUserRole(ownerId, "nobody@example.test", "STAFF")).rejects.toThrow(/No account/);
  });
});

describe("coupons", () => {
  it("locks the code, type and value once a coupon has been used", async () => {
    const base = { code: `SAVE${stamp}`, type: "PERCENTAGE" as const, value: 10, isActive: true };
    const c = await saveCoupon(ownerId, null, base);
    await saveCoupon(ownerId, c!.id, { ...base, value: 15 }); // unused: fine
    await db.coupon.update({ where: { id: c!.id }, data: { usedCount: 1 } });
    await expect(saveCoupon(ownerId, c!.id, { ...base, value: 20 })).rejects.toThrow(/has been used/);
    await saveCoupon(ownerId, c!.id, { ...base, value: 15, isActive: false }); // switching off is allowed
    await expect(saveCoupon(ownerId, null, base)).rejects.toThrow(/already exists/);
  });
});
