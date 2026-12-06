import { z } from "zod";
import { cedisToPesewas, checkbox, digitalAddress, email, ghanaPhone, hexColour, optionalCedis, optionalDate, optionalInt, optionalText, region, slug, text } from "./common";

// ── Accounts ────────────────────────────────────────────────────────
export const password = z
  .string()
  .min(10, "Use at least 10 characters.")
  .max(128, "Use at most 128 characters.");

export const registerSchema = z.object({
  name: text(80, 2),
  email,
  phone: ghanaPhone.optional().or(z.literal("").transform(() => undefined)),
  password,
});

export const signInSchema = z.object({ email, password: z.string().min(1, "Enter your password.").max(128) });

// ── Addresses & checkout contact ───────────────────────────────────
export const addressSchema = z.object({
  label: optionalText(40),
  firstName: text(60, 1),
  lastName: text(60, 1),
  phone: ghanaPhone,
  region,
  city: text(80, 2),
  street: text(160, 3),
  landmark: optionalText(160),
  digitalAddress: digitalAddress.optional().or(z.literal("").transform(() => undefined)),
  instructions: optionalText(300),
  isDefault: z.coerce.boolean().default(false),
});
export type AddressInput = z.infer<typeof addressSchema>;

// ── Newsletter & contact ───────────────────────────────────────────
export const newsletterSchema = z.object({
  email,
  /** Honeypot — must stay empty. */
  company: z.string().max(0).optional(),
});

export const contactSchema = z.object({
  name: text(80, 2),
  email,
  phone: ghanaPhone.optional().or(z.literal("").transform(() => undefined)),
  subject: optionalText(120),
  message: text(3000, 10),
  company: z.string().max(0).optional(),
});

// ── Catalogue (admin) ──────────────────────────────────────────────
export const variantInputSchema = z.object({
  id: z.string().optional(),
  sizeId: z.string().min(1, "Choose a size."),
  colourId: z.string().min(1, "Choose a colour."),
  sku: text(60, 3)
    .transform((s) => s.toUpperCase())
    .pipe(z.string().regex(/^[A-Z0-9-]+$/, "SKU: letters, numbers and hyphens only.")),
  priceOverride: optionalCedis,
  /** Only used when the variant is created. Later changes go through stock adjustments. */
  initialStock: z.coerce.number().int().min(0).max(10_000).default(0),
  lowStockThreshold: z.coerce.number().int().min(0).max(1000).default(2),
  isActive: checkbox,
});

export const productInputSchema = z
  .object({
    name: text(120, 2),
    slug,
    sku: text(40, 3)
      .transform((s) => s.toUpperCase())
      .pipe(z.string().regex(/^[A-Z0-9-]+$/, "Letters, numbers and hyphens only.")),
    shortDescription: optionalText(240),
    description: text(5000, 10),
    price: cedisToPesewas.refine((p) => p > 0, "Price must be more than zero."),
    salePrice: optionalCedis,
    status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
    primaryCategoryId: z.preprocess((v) => (v === "" ? undefined : v), z.string().optional()),
    categoryIds: z.array(z.string()).max(20).default([]),
    collectionIds: z.array(z.string()).max(20).default([]),
    isFeatured: checkbox,
    isBestSeller: checkbox,
    isNewArrival: checkbox,
    sizingNote: optionalText(500),
    fabricAndCare: optionalText(1000),
    seoTitle: optionalText(70),
    seoDescription: optionalText(170),
    variants: z.array(variantInputSchema).max(200),
  })
  .superRefine((p, ctx) => {
    if (p.salePrice != null && p.salePrice >= p.price) {
      ctx.addIssue({ code: "custom", path: ["salePrice"], message: "Sale price must be lower than the regular price." });
    }
    const combos = new Set<string>();
    const skus = new Set<string>();
    p.variants.forEach((v, i) => {
      if (v.priceOverride != null && v.priceOverride <= 0) ctx.addIssue({ code: "custom", path: ["variants", i], message: "A variant price must be more than zero." });
      if (skus.has(v.sku)) ctx.addIssue({ code: "custom", path: ["variants", i], message: `SKU ${v.sku} is used twice.` });
      skus.add(v.sku);
      const key = `${v.sizeId}:${v.colourId}`;
      if (combos.has(key)) ctx.addIssue({ code: "custom", path: ["variants", i], message: "This size and colour already exists." });
      combos.add(key);
    });
    if (p.status === "ACTIVE" && p.variants.filter((v) => v.isActive).length === 0) {
      ctx.addIssue({ code: "custom", path: ["variants"], message: "A published product needs at least one active size/colour." });
    }
  });
export type ProductInput = z.infer<typeof productInputSchema>;

export const categoryInputSchema = z.object({
  name: text(60, 2),
  slug,
  description: optionalText(300),
  sortOrder: z.coerce.number().int().min(0).max(10_000).default(0),
  isActive: checkbox,
  showOnHomepage: checkbox,
  seoTitle: optionalText(70),
  seoDescription: optionalText(170),
});

export const colourInputSchema = z.object({ name: text(40, 2), hex: hexColour });

export const couponInputSchema = z
  .object({
    code: text(30, 3)
      .transform((c) => c.toUpperCase())
      .pipe(z.string().regex(/^[A-Z0-9_-]+$/, "Use letters, numbers, - or _ only.")),
    description: optionalText(200),
    type: z.enum(["PERCENTAGE", "FIXED_AMOUNT"]),
    value: z.string(),
    minSubtotal: optionalCedis,
    maxDiscount: optionalCedis,
    startsAt: optionalDate,
    endsAt: optionalDate,
    usageLimit: optionalInt(1, 1_000_000),
    perCustomerLimit: optionalInt(1, 1000),
    isActive: checkbox,
  })
  .transform((c, ctx) => {
    let value: number;
    if (c.type === "PERCENTAGE") {
      value = Number(c.value);
      if (!Number.isInteger(value) || value < 1 || value > 100) {
        ctx.addIssue({ code: "custom", path: ["value"], message: "Enter a whole percentage from 1 to 100." });
        return z.NEVER;
      }
    } else {
      const parsed = cedisToPesewas.safeParse(c.value);
      if (!parsed.success || parsed.data <= 0) {
        ctx.addIssue({ code: "custom", path: ["value"], message: "Enter an amount in cedis, e.g. 50." });
        return z.NEVER;
      }
      value = parsed.data;
    }
    if (c.startsAt && c.endsAt && c.endsAt <= c.startsAt) {
      ctx.addIssue({ code: "custom", path: ["endsAt"], message: "The end date must be after the start date." });
      return z.NEVER;
    }
    return { ...c, value };
  });
