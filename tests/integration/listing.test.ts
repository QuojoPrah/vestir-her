import { afterAll, describe, expect, it } from "vitest";
import { parseFilters } from "@/lib/catalog/filters";
import { getFacets, listProducts } from "@/lib/catalog/listing";
import { getProduct } from "@/lib/catalog/product";
import { db } from "@/lib/database/client";
import { unitPrice } from "@/lib/pricing";

afterAll(() => db.$disconnect());
const list = (params: Record<string, string>, scope = {}) => listProducts(parseFilters(params), scope);

describe("product listing", () => {
  it("lists every active product by default", async () => {
    const active = await db.product.count({ where: { status: "ACTIVE", deletedAt: null } });
    expect((await list({})).total).toBe(active);
  });

  it("hides drafts and soft-deleted products", async () => {
    const p = await db.product.findFirstOrThrow({ where: { status: "ACTIVE" } });
    const before = (await list({})).total;
    await db.product.update({ where: { id: p.id }, data: { deletedAt: new Date() } });
    try {
      expect((await list({})).total).toBe(before - 1);
      expect(await getProduct(p.slug)).toBeNull();
    } finally {
      await db.product.update({ where: { id: p.id }, data: { deletedAt: null } });
    }
  });

  it("sorts by effective price, including sale prices", async () => {
    const asc = (await list({ sort: "price-asc" })).products;
    const prices = asc.map((p) => unitPrice(p));
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    const desc = (await list({ sort: "price-desc" })).products.map((p) => unitPrice(p));
    expect(desc).toEqual([...desc].sort((a, b) => b - a));
  });

  it("filters by category", async () => {
    const cat = await db.category.findFirstOrThrow({ where: { products: { some: {} } }, include: { _count: { select: { products: true } } } });
    const r = await list({ category: cat.slug });
    expect(r.total).toBe(cat._count.products);
  });

  it("filters size and colour on the same in-stock variant", async () => {
    const v = await db.productVariant.findFirstOrThrow({ where: { isActive: true, stockOnHand: { gt: 0 } }, include: { size: true, colour: true, product: true } });
    const facets = await getFacets();
    const colourSlug = facets.colours.find((c) => c.name === v.colour.name)!.slug;
    const r = await list({ size: v.size.name.toLowerCase(), colour: colourSlug, availability: "in-stock" });
    expect(r.products.map((p) => p.slug)).toContain(v.product.slug);

    // Sell out every variant in that size and colour: the product must drop out of "in stock".
    const same = await db.productVariant.findMany({ where: { sizeId: v.sizeId, colourId: v.colourId } });
    await db.productVariant.updateMany({ where: { id: { in: same.map((s) => s.id) } }, data: { stockOnHand: 0, stockReserved: 0 } });
    try {
      const after = await list({ size: v.size.name.toLowerCase(), colour: colourSlug, availability: "in-stock" });
      expect(after.total).toBe(0);
    } finally {
      for (const s of same) await db.productVariant.update({ where: { id: s.id }, data: { stockOnHand: s.stockOnHand, stockReserved: s.stockReserved } });
    }
  });

  it("filters by price range on the effective price", async () => {
    const r = await list({ min: "400", max: "460" });
    for (const p of r.products) {
      expect(unitPrice(p)).toBeGreaterThanOrEqual(40000);
      expect(unitPrice(p)).toBeLessThanOrEqual(46000);
    }
  });

  it("searches names, categories and colours, case-insensitively", async () => {
    const p = await db.product.findFirstOrThrow({ where: { status: "ACTIVE" } });
    const word = p.name.split(" ")[0].toUpperCase();
    expect((await list({ q: word })).products.map((x) => x.slug)).toContain(p.slug);
    expect((await list({ q: "zzzz-not-a-dress" })).total).toBe(0);
  });

  it("returns nothing for an unknown size rather than ignoring the filter", async () => {
    expect((await list({ size: "xxxxl" })).total).toBe(0);
  });

  it("scopes to a collection", async () => {
    const c = await db.collection.findFirstOrThrow({ include: { _count: { select: { products: true } } } });
    expect((await list({}, { collection: c.slug })).total).toBe(c._count.products);
  });
});

describe("product detail", () => {
  it("never exposes exact stock counts above the low-stock threshold", async () => {
    const p = await db.product.findFirstOrThrow({ where: { status: "ACTIVE" } });
    const detail = (await getProduct(p.slug))!;
    expect(detail.variants.length).toBeGreaterThan(0);
    for (const v of detail.variants) expect(typeof v.lowStock).toBe("boolean");
    expect(detail.reviews).toEqual([]); // no seeded reviews
    expect(detail.averageRating).toBeNull();
  });
});
