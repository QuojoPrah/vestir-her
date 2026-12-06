"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { GhanaRegion, Role } from "@/generated/prisma/enums";
import { adminAction, allowed, formObject, type FormState } from "@/lib/admin/action";
import { AdminError } from "@/lib/admin/core";
import {
  deleteCategory,
  deleteCollection,
  moderateReview,
  saveCategory,
  saveCollection,
  saveColour,
  saveCoupon,
  saveDeliveryRate,
  saveDeliveryZone,
} from "@/lib/admin/catalogue";
import { saveCustomerNote, saveHeroBanner, saveSettings, setUserRole } from "@/lib/admin/settings";
import { TAGS } from "@/lib/catalog/queries";
import { isOwnCloudinaryAsset, signUpload } from "@/lib/cloudinary";
import { checkbox, normaliseGhanaPhone, optionalCedis, optionalDate, optionalText, slug, text } from "@/lib/validation/common";
import { categoryInputSchema, colourInputSchema, couponInputSchema } from "@/lib/validation/schemas";

/** Optional image picked with the uploader (url + publicId), or a site image path. */
function imageFields(raw: Record<string, unknown>) {
  const url = typeof raw.imageUrl === "string" ? raw.imageUrl.trim() : "";
  const publicId = typeof raw.imagePublicId === "string" ? raw.imagePublicId.trim() : "";
  if (!url) return { imageUrl: null, imagePublicId: null };
  if (publicId ? !isOwnCloudinaryAsset(url, publicId) : !/^\/images\/[\w\-/]+\.(jpe?g|png|webp|avif)$/.test(url)) {
    throw new AdminError("Use a photo uploaded here, or an image already on the site.", "imageUrl");
  }
  return { imageUrl: url, imagePublicId: publicId || null };
}

export async function signImageUpload(kind: "categories" | "banners" | "collections") {
  const permission = kind === "banners" ? "content:write" : "categories:write";
  if (!(await allowed(permission))) return { error: "You don't have permission to do that." };
  if (!["categories", "banners", "collections"].includes(kind)) return { error: "Unknown upload type." };
  return signUpload(kind) ?? { error: "Photo uploads need Cloudinary keys (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET)." };
}

// ── Categories, collections, colours ──────────────────────────────────────
export async function saveCategoryAction(id: string | null, _prev: FormState, form: FormData): Promise<FormState> {
  return adminAction("categories:write", async (actorId) => {
    const raw = formObject(form);
    const input = categoryInputSchema.parse(raw);
    const c = await saveCategory(actorId, id, { ...input, ...imageFields(raw) });
    updateTag(TAGS.catalog);
    if (!id) redirect(`/admin/categories/${c.id}?created=1`);
    return { ok: true, message: "Category saved." };
  });
}

export async function deleteCategoryAction(id: string): Promise<FormState> {
  return adminAction("categories:write", async (actorId) => {
    const r = await deleteCategory(actorId, id);
    updateTag(TAGS.catalog);
    if (r === "deleted") redirect("/admin/categories?deleted=1");
    return { ok: true, message: "This category has products, so it was switched off instead of deleted." };
  });
}

const collectionSchema = z.object({
  name: text(80, 2),
  slug,
  headline: optionalText(80),
  description: optionalText(500),
  isActive: checkbox,
  isFeatured: checkbox,
  sortOrder: z.coerce.number().int().min(0).max(10_000).default(0),
  startsAt: optionalDate,
  endsAt: optionalDate,
  seoTitle: optionalText(70),
  seoDescription: optionalText(170),
  productIds: z.array(z.string()).max(200),
});

export async function saveCollectionAction(id: string | null, _prev: FormState, form: FormData): Promise<FormState> {
  return adminAction("categories:write", async (actorId) => {
    const raw = formObject(form, ["productIds"]);
    const input = collectionSchema.parse(raw);
    const c = await saveCollection(actorId, id, { ...input, ...imageFields(raw) });
    updateTag(TAGS.catalog);
    if (!id) redirect(`/admin/collections/${c.id}?created=1`);
    return { ok: true, message: "Collection saved." };
  });
}

export async function deleteCollectionAction(id: string): Promise<FormState> {
  return adminAction("categories:write", async (actorId) => {
    await deleteCollection(actorId, id);
    updateTag(TAGS.catalog);
    redirect("/admin/collections?deleted=1");
  });
}

export async function saveColourAction(id: string | null, _prev: FormState, form: FormData): Promise<FormState> {
  return adminAction("products:write", async (actorId) => {
    const input = colourInputSchema.parse(formObject(form));
    await saveColour(actorId, id, input);
    updateTag(TAGS.catalog);
    return { ok: true, message: id ? "Colour updated." : `${input.name} added.` };
  });
}

// ── Coupons ───────────────────────────────────────────────────────────────
export async function saveCouponAction(id: string | null, _prev: FormState, form: FormData): Promise<FormState> {
  return adminAction("promotions:write", async (actorId) => {
    const input = couponInputSchema.parse(formObject(form));
    const c = await saveCoupon(actorId, id, input);
    if (!id) redirect(`/admin/coupons/${c.id}?created=1`);
    return { ok: true, message: "Coupon saved." };
  });
}

// ── Delivery ──────────────────────────────────────────────────────────────
const zoneSchema = z.object({
  name: text(60, 2),
  description: optionalText(200),
  regions: z.array(z.enum(GhanaRegion)).max(16),
  areas: z.string().max(2000).default(""),
  priority: z.coerce.number().int().min(0).max(1000).default(0),
  sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
  isActive: checkbox,
});

export async function saveDeliveryZoneAction(id: string | null, _prev: FormState, form: FormData): Promise<FormState> {
  return adminAction("delivery:write", async (actorId) => {
    const input = zoneSchema.parse(formObject(form, ["regions"]));
    const areas = [...new Set(input.areas.split(/[\n,]/).map((a) => a.trim()).filter(Boolean))].slice(0, 100);
    const z1 = await saveDeliveryZone(actorId, id, { ...input, areas });
    if (!id) redirect(`/admin/delivery?zone=${z1.id}`);
    return { ok: true, message: "Zone saved." };
  });
}

const rateSchema = z.object({
  fee: optionalCedis,
  freeOverSubtotal: optionalCedis,
  etaMinDays: z.coerce.number().int().min(0).max(30),
  etaMaxDays: z.coerce.number().int().min(0).max(30),
  isActive: checkbox,
});

export async function saveDeliveryRateAction(zoneId: string, methodId: string, _prev: FormState, form: FormData): Promise<FormState> {
  return adminAction("delivery:write", async (actorId) => {
    const r = rateSchema.parse(formObject(form));
    await saveDeliveryRate(actorId, zoneId, methodId, { fee: r.fee ?? 0, freeOverSubtotal: r.freeOverSubtotal ?? null, etaMinDays: r.etaMinDays, etaMaxDays: r.etaMaxDays, isActive: r.isActive });
    return { ok: true, message: "Rate saved." };
  });
}

// ── Reviews ───────────────────────────────────────────────────────────────
export async function moderateReviewAction(id: string, status: "APPROVED" | "REJECTED" | "PENDING"): Promise<FormState> {
  return adminAction("reviews:moderate", async (actorId) => {
    await moderateReview(actorId, id, z.enum(["APPROVED", "REJECTED", "PENDING"]).parse(status));
    updateTag(TAGS.catalog);
    return { ok: true, message: status === "APPROVED" ? "Review published." : status === "REJECTED" ? "Review hidden." : "Moved back to pending." };
  });
}

// ── Settings ──────────────────────────────────────────────────────────────
const url = z.union([z.literal(""), z.string().trim().url("Enter a full link starting with https://").max(300)]).optional();

const settingsSchema = z.object({
  businessName: text(60, 2),
  tagline: text(80, 2),
  email: z.union([z.literal(""), z.string().trim().email("Enter a valid email address.")]).optional(),
  phone: z.string().trim().max(30).optional(),
  whatsappNumber: z.string().trim().max(30).optional(),
  whatsappGreeting: text(300, 5),
  address: optionalText(200),
  city: text(60, 2),
  instagramUrl: url,
  tiktokUrl: url,
  facebookUrl: url,
  announcements: z.string().max(1000).default(""),
  paymentChannels: z.array(z.enum(["mobile_money", "card", "bank_transfer"])).min(1, "Allow at least one payment method."),
  reservationMinutes: z.coerce.number().int().min(10, "At least 10 minutes.").max(240, "At most 4 hours."),
  lowStockThreshold: z.coerce.number().int().min(0).max(100),
});

export async function saveSettingsAction(_prev: FormState, form: FormData): Promise<FormState> {
  return adminAction("settings:write", async (actorId) => {
    const s = settingsSchema.parse(formObject(form, ["paymentChannels"]));
    const phone = (v?: string, field = "phone") => {
      if (!v) return null;
      const n = normaliseGhanaPhone(v);
      if (!n) throw new AdminError("Enter a valid Ghana phone number, e.g. 024 123 4567.", field);
      return n;
    };
    await saveSettings(actorId, {
      ...s,
      email: s.email || null,
      phone: phone(s.phone),
      whatsappNumber: phone(s.whatsappNumber, "whatsappNumber")?.replace("+", "") ?? null,
      address: s.address ?? null,
      instagramUrl: s.instagramUrl || null,
      tiktokUrl: s.tiktokUrl || null,
      facebookUrl: s.facebookUrl || null,
      announcements: s.announcements.split("\n").map((a) => a.trim()).filter(Boolean).slice(0, 6),
    });
    updateTag(TAGS.settings);
    return { ok: true, message: "Settings saved. The shop shows them now." };
  });
}

const heroSchema = z.object({
  eyebrow: optionalText(40),
  titleLine1: text(40, 2),
  titleLine2: optionalText(40),
  subtitle: optionalText(200),
  imageAlt: text(200, 4),
  ctaLabel: optionalText(30),
  ctaHref: optionalText(200),
  secondaryLabel: optionalText(30),
  secondaryHref: optionalText(200),
});

export async function saveHeroAction(_prev: FormState, form: FormData): Promise<FormState> {
  return adminAction("content:write", async (actorId) => {
    const raw = formObject(form);
    const h = heroSchema.parse(raw);
    const image = imageFields(raw);
    if (!image.imageUrl) throw new AdminError("Choose a hero photo.", "imageUrl");
    for (const href of [h.ctaHref, h.secondaryHref]) {
      if (href && !href.startsWith("/")) throw new AdminError("Buttons must link to a page on this site, e.g. /shop.", "ctaHref");
    }
    await saveHeroBanner(actorId, {
      eyebrow: h.eyebrow ?? null,
      title: h.titleLine2 ? `${h.titleLine1} | ${h.titleLine2}` : h.titleLine1,
      subtitle: h.subtitle ?? null,
      imageUrl: image.imageUrl,
      imagePublicId: image.imagePublicId,
      imageAlt: h.imageAlt,
      ctaLabel: h.ctaLabel ?? null,
      ctaHref: h.ctaHref ?? null,
      secondaryLabel: h.secondaryLabel ?? null,
      secondaryHref: h.secondaryHref ?? null,
    });
    updateTag(TAGS.content);
    return { ok: true, message: "Homepage banner saved." };
  });
}

// ── Team & customers ──────────────────────────────────────────────────────
export async function setRoleAction(_prev: FormState, form: FormData): Promise<FormState> {
  return adminAction("team:manage", async (actorId) => {
    const data = z.object({ email: z.string().trim().email("Enter their account email."), role: z.enum(Role) }).parse(formObject(form));
    const r = await setUserRole(actorId, data.email, data.role);
    return { ok: true, message: r.changed ? `${r.name} is now ${data.role.toLowerCase()}. They've been signed out so the change applies straight away.` : `${r.name} already has that role.` };
  });
}

export async function saveCustomerNoteAction(userId: string, _prev: FormState, form: FormData): Promise<FormState> {
  return adminAction("customers:read", async (actorId) => {
    const note = z.string().trim().max(2000).parse(String(form.get("adminNote") ?? ""));
    await saveCustomerNote(actorId, userId, note || null);
    return { ok: true, message: "Note saved." };
  });
}
