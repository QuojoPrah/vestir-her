import { z } from "zod";
import { GhanaRegion } from "@/generated/prisma/enums";

/** Trimmed text with a length cap; strips control characters. */
export const text = (max: number, min = 0) =>
  z
    .string()
    .transform((s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim())
    .pipe(min > 0 ? z.string().min(min, "This field is required.").max(max) : z.string().max(max));

export const optionalText = (max: number) =>
  text(max)
    .optional()
    .transform((v) => (v ? v : undefined));

export const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Please enter a valid email address.").max(254));

/**
 * Ghanaian mobile/landline number → E.164 (+233XXXXXXXXX).
 * Accepts 0241234567, 024 123 4567, 233241234567 and +233 24 123 4567.
 */
export function normaliseGhanaPhone(input: string): string | null {
  let digits = input.replace(/[\s\-().]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (!/^\d+$/.test(digits)) return null;
  if (digits.startsWith("233")) digits = digits.slice(3);
  else if (digits.startsWith("0")) digits = digits.slice(1);
  // National significant number: 9 digits, starting 2 (mobile/fixed) or 5 (mobile).
  if (!/^[235]\d{8}$/.test(digits)) return null;
  return `+233${digits}`;
}

export const ghanaPhone = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const n = normaliseGhanaPhone(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Enter a valid Ghana phone number, e.g. 024 123 4567." });
      return z.NEVER;
    }
    return n;
  });

/** GhanaPost GPS digital address, e.g. GA-123-4567 or AK-0039-5028. */
export const digitalAddress = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{2}-\d{3,4}-\d{4}$/, "Use the GhanaPost GPS format, e.g. GA-123-4567.");

export const region = z.enum(GhanaRegion, { message: "Please choose your region." });

export const REGION_LABELS: Record<GhanaRegion, string> = {
  AHAFO: "Ahafo",
  ASHANTI: "Ashanti",
  BONO: "Bono",
  BONO_EAST: "Bono East",
  CENTRAL: "Central",
  EASTERN: "Eastern",
  GREATER_ACCRA: "Greater Accra",
  NORTH_EAST: "North East",
  NORTHERN: "Northern",
  OTI: "Oti",
  SAVANNAH: "Savannah",
  UPPER_EAST: "Upper East",
  UPPER_WEST: "Upper West",
  VOLTA: "Volta",
  WESTERN: "Western",
  WESTERN_NORTH: "Western North",
};

/** Amount entered in cedis (e.g. "450" or "450.50") → integer pesewas. */
export const cedisToPesewas = z
  .union([z.string(), z.number()])
  .transform((v, ctx) => {
    const s = String(v).trim().replace(/,/g, "");
    if (!/^\d+(\.\d{1,2})?$/.test(s)) {
      ctx.addIssue({ code: "custom", message: "Enter an amount like 450 or 450.50." });
      return z.NEVER;
    }
    const [whole, frac = ""] = s.split(".");
    return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  });

export const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens.")
  .max(80);

export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export const hexColour = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #6F102B.")
  .transform((v) => v.toUpperCase());

/** Formats a Zod error as { field: message } for forms. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    out[key] ??= issue.message;
  }
  return out;
}

/**
 * HTML checkbox: present ("on") means true, absent means false. JSON booleans
 * and "true"/"false" strings are accepted too. (z.coerce.boolean() would treat
 * the string "false" as true, and a default would tick unticked boxes.)
 */
export const checkbox = z.preprocess((v) => v === true || v === "on" || v === "true" || v === "1", z.boolean());

/** Optional whole number from a form field; empty means undefined. */
export const optionalInt = (min: number, max: number) =>
  z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().int().min(min).max(max).optional());

/** Optional date from an <input type="date"> or datetime-local. */
export const optionalDate = z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.date().optional());

/** Optional cedi amount; empty means undefined. */
export const optionalCedis = z.preprocess((v) => (v === "" || v == null ? undefined : v), z.string().optional()).pipe(
  z.union([z.undefined(), z.string()]).transform((v, ctx) => {
    if (v === undefined) return undefined;
    const r = cedisToPesewas.safeParse(v);
    if (!r.success) {
      ctx.addIssue({ code: "custom", message: r.error.issues[0]?.message ?? "Enter an amount in cedis." });
      return z.NEVER;
    }
    return r.data;
  }),
);
