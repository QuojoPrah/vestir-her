import { describe, expect, it } from "vitest";
import { cedisToPesewas, normaliseGhanaPhone, slugify } from "@/lib/validation/common";
import { addressSchema, couponInputSchema, productInputSchema } from "@/lib/validation/schemas";
import { safeNext } from "@/lib/safe-redirect";

describe("normaliseGhanaPhone", () => {
  it.each([
    ["0241234567", "+233241234567"],
    ["024 123 4567", "+233241234567"],
    ["+233 24 123 4567", "+233241234567"],
    ["233501234567", "+233501234567"],
    ["(030) 123-4567", "+233301234567"],
  ])("%s → %s", (input, out) => expect(normaliseGhanaPhone(input)).toBe(out));

  it.each(["12345", "0141234567", "+44 7700 900123", "02412345678", "abc"])("rejects %s", (input) =>
    expect(normaliseGhanaPhone(input)).toBeNull(),
  );
});

describe("cedisToPesewas", () => {
  it("converts without floating-point error", () => {
    expect(cedisToPesewas.parse("450")).toBe(45000);
    expect(cedisToPesewas.parse("450.5")).toBe(45050);
    expect(cedisToPesewas.parse("0.29")).toBe(29);
    expect(cedisToPesewas.parse("1,250.99")).toBe(125099);
  });
  it("rejects bad amounts", () => {
    for (const bad of ["-5", "4.555", "abc", ""]) expect(cedisToPesewas.safeParse(bad).success).toBe(false);
  });
});

describe("addressSchema", () => {
  const ok = { firstName: "Ama", lastName: "Mensah", phone: "024 123 4567", region: "GREATER_ACCRA", city: "Accra", street: "12 Oxford St, Osu" };
  it("normalises phone and digital address", () => {
    const a = addressSchema.parse({ ...ok, digitalAddress: "ga-123-4567" });
    expect(a.phone).toBe("+233241234567");
    expect(a.digitalAddress).toBe("GA-123-4567");
  });
  it("rejects unknown regions and bad GPS codes", () => {
    expect(addressSchema.safeParse({ ...ok, region: "LAGOS" }).success).toBe(false);
    expect(addressSchema.safeParse({ ...ok, digitalAddress: "123" }).success).toBe(false);
  });
});

describe("productInputSchema", () => {
  const base = {
    name: "Amara Midi", slug: "amara-midi", sku: "vh-amr", description: "A beautiful dress.", price: "450", status: "ACTIVE",
    variants: [{ sizeId: "s", colourId: "c", sku: "vh-amr-s", initialStock: "3", isActive: "on" }],
  };
  it("accepts a valid product and converts money", () => {
    const p = productInputSchema.parse(base);
    expect(p.price).toBe(45000);
    expect(p.sku).toBe("VH-AMR");
    expect(p.variants[0].initialStock).toBe(3);
    expect(p.variants[0].isActive).toBe(true);
  });
  it("rejects a sale price at or above the price", () => {
    expect(productInputSchema.safeParse({ ...base, salePrice: "450" }).success).toBe(false);
  });
  it("rejects duplicate size/colour combinations", () => {
    expect(productInputSchema.safeParse({ ...base, variants: [...base.variants, { ...base.variants[0], sku: "vh-amr-s2" }] }).success).toBe(false);
  });
  it("rejects publishing with no active variant", () => {
    expect(productInputSchema.safeParse({ ...base, variants: [] }).success).toBe(false);
  });
});

describe("couponInputSchema", () => {
  it("upper-cases codes and converts fixed amounts to pesewas", () => {
    const c = couponInputSchema.parse({ code: "welcome10", type: "FIXED_AMOUNT", value: "50" });
    expect(c.code).toBe("WELCOME10");
    expect(c.value).toBe(5000);
  });
  it("rejects percentages over 100", () => {
    expect(couponInputSchema.safeParse({ code: "BIG", type: "PERCENTAGE", value: "150" }).success).toBe(false);
  });
});

describe("helpers", () => {
  it("slugify", () => expect(slugify("Dinner & Évening Dresses!")).toBe("dinner-and-evening-dresses"));
  it("safeNext blocks open redirects", () => {
    expect(safeNext("/account/orders")).toBe("/account/orders");
    expect(safeNext("//evil.example")).toBe("/account");
    expect(safeNext("https://evil.example")).toBe("/account");
    expect(safeNext("/\\evil")).toBe("/account");
  });
});
