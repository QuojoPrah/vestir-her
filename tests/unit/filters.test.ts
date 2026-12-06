import { describe, expect, it } from "vitest";
import { activeFilterCount, filtersToQuery, parseFilters, searchTerms } from "@/lib/catalog/filters";
import { available, unitPrice } from "@/lib/pricing";

describe("parseFilters", () => {
  it("defaults safely", () => {
    const f = parseFilters({});
    expect(f).toMatchObject({ q: null, categories: [], sizes: [], colours: [], minPrice: null, maxPrice: null, inStock: false, onSale: false, sort: "featured", page: 1 });
  });

  it("reads lists, prices and toggles", () => {
    const f = parseFilters({ size: "M,s", colour: ["blush-pink", "black"], min: "500", max: "200", availability: "in-stock", sale: "1", sort: "price-asc", page: "3" });
    expect(f.sizes).toEqual(["m", "s"]);
    expect(f.colours).toEqual(["black", "blush-pink"]);
    expect([f.minPrice, f.maxPrice]).toEqual([20000, 50000]); // swapped into order
    expect(f.inStock && f.onSale).toBe(true);
    expect(f.sort).toBe("price-asc");
    expect(f.page).toBe(3);
  });

  it("drops junk and hostile input", () => {
    const f = parseFilters({ size: "<script>,m", sort: "DROP TABLE", page: "-4", min: "1e9", q: "a" });
    expect(f.sizes).toEqual(["m"]);
    expect(f.sort).toBe("featured");
    expect(f.page).toBe(1);
    expect(f.minPrice).toBeNull();
    expect(f.q).toBeNull(); // too short
  });

  it("caps list length and query length", () => {
    const f = parseFilters({ colour: Array.from({ length: 50 }, (_, i) => `c${i}`).join(","), q: "x".repeat(200) });
    expect(f.colours.length).toBeLessThanOrEqual(12);
    expect(f.q!.length).toBe(80);
  });

  it("round-trips through the query string", () => {
    const f = parseFilters({ q: "red dress", category: "dinner-dresses", size: "m", min: "100", sort: "newest", page: "2" });
    const back = parseFilters(Object.fromEntries(new URLSearchParams(filtersToQuery(f).slice(1))));
    expect(back).toEqual(f);
    expect(filtersToQuery(parseFilters({}))).toBe("");
  });

  it("keeps a page's fixed category out of the URL and the count", () => {
    const f = parseFilters({ size: "m" }, { categories: ["office-wear"] });
    expect(f.categories).toEqual(["office-wear"]);
    expect(filtersToQuery(f, { omitCategories: true })).toBe("?size=m");
    expect(activeFilterCount(f, { omitCategories: true })).toBe(1);
  });

  it("splits search terms", () => {
    expect(searchTerms("Red  maxi, Dress! a")).toEqual(["red", "maxi", "dress"]);
  });
});

describe("pricing", () => {
  it("picks override, then sale, then regular price", () => {
    expect(unitPrice({ price: 50000, salePrice: null })).toBe(50000);
    expect(unitPrice({ price: 50000, salePrice: 45000 })).toBe(45000);
    expect(unitPrice({ price: 50000, salePrice: 55000 })).toBe(50000); // invalid sale ignored
    expect(unitPrice({ price: 50000, salePrice: 45000 }, { priceOverride: 47000 })).toBe(47000);
  });
  it("computes availability", () => {
    expect(available({ stockOnHand: 5, stockReserved: 2 })).toBe(3);
    expect(available({ stockOnHand: 1, stockReserved: 3 })).toBe(0);
    expect(available({ stockOnHand: 5, stockReserved: 0, isActive: false })).toBe(0);
  });
});
