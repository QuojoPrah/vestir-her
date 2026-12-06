import "server-only";
import type { GhanaRegion } from "@/generated/prisma/client";
import { db } from "@/lib/database/client";
import { AdminError, audit, uniqueViolation } from "./core";

type CategoryData = {
  name: string;
  slug: string;
  description?: string;
  sortOrder: number;
  isActive: boolean;
  showOnHomepage: boolean;
  seoTitle?: string;
  seoDescription?: string;
  imageUrl?: string | null;
  imagePublicId?: string | null;
};

export async function saveCategory(actorId: string, id: string | null, input: CategoryData) {
  const data = { ...input, description: input.description ?? null, seoTitle: input.seoTitle ?? null, seoDescription: input.seoDescription ?? null };
  try {
    return await db.$transaction(async (tx) => {
      const c = id ? await tx.category.update({ where: { id }, data }) : await tx.category.create({ data });
      await audit(tx, actorId, id ? "category.update" : "category.create", "Category", c.id, { name: c.name });
      return c;
    });
  } catch (e) {
    uniqueViolation(e, { slug: "Another category already uses this web address (slug)." });
  }
}

/** Deletes an empty category; one with products is switched off instead. */
export async function deleteCategory(actorId: string, id: string) {
  return db.$transaction(async (tx) => {
    const c = await tx.category.findUnique({ where: { id }, select: { name: true, _count: { select: { products: true } } } });
    if (!c) throw new AdminError("This category no longer exists.");
    if (c._count.products > 0) {
      await tx.category.update({ where: { id }, data: { isActive: false, showOnHomepage: false } });
      await audit(tx, actorId, "category.deactivate", "Category", id, { name: c.name });
      return "deactivated" as const;
    }
    await tx.category.delete({ where: { id } });
    await audit(tx, actorId, "category.delete", "Category", id, { name: c.name });
    return "deleted" as const;
  });
}

type CollectionData = {
  name: string;
  slug: string;
  headline?: string;
  description?: string;
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  startsAt?: Date;
  endsAt?: Date;
  seoTitle?: string;
  seoDescription?: string;
  imageUrl?: string | null;
  imagePublicId?: string | null;
  productIds: string[];
};

export async function saveCollection(actorId: string, id: string | null, input: CollectionData) {
  if (input.startsAt && input.endsAt && input.endsAt <= input.startsAt) throw new AdminError("The end date must be after the start date.", "endsAt");
  const { productIds, ...rest } = input;
  const data = {
    ...rest,
    headline: rest.headline ?? null,
    description: rest.description ?? null,
    startsAt: rest.startsAt ?? null,
    endsAt: rest.endsAt ?? null,
    seoTitle: rest.seoTitle ?? null,
    seoDescription: rest.seoDescription ?? null,
  };
  try {
    return await db.$transaction(async (tx) => {
      const c = id ? await tx.collection.update({ where: { id }, data }) : await tx.collection.create({ data });
      await tx.collectionProduct.deleteMany({ where: { collectionId: c.id, productId: { notIn: productIds } } });
      for (const [i, productId] of productIds.entries()) {
        await tx.collectionProduct.upsert({
          where: { collectionId_productId: { collectionId: c.id, productId } },
          create: { collectionId: c.id, productId, sortOrder: i },
          update: { sortOrder: i },
        });
      }
      await audit(tx, actorId, id ? "collection.update" : "collection.create", "Collection", c.id, { name: c.name, products: productIds.length });
      return c;
    });
  } catch (e) {
    if (e instanceof AdminError) throw e;
    uniqueViolation(e, { slug: "Another collection already uses this web address (slug)." });
  }
}

export async function deleteCollection(actorId: string, id: string) {
  return db.$transaction(async (tx) => {
    const c = await tx.collection.delete({ where: { id }, select: { name: true } });
    await audit(tx, actorId, "collection.delete", "Collection", id, { name: c.name });
  });
}

export async function saveColour(actorId: string, id: string | null, input: { name: string; hex: string }) {
  try {
    return await db.$transaction(async (tx) => {
      const c = id ? await tx.colour.update({ where: { id }, data: input }) : await tx.colour.create({ data: input });
      await audit(tx, actorId, id ? "colour.update" : "colour.create", "Colour", c.id, input);
      return c;
    });
  } catch (e) {
    uniqueViolation(e, { name: "A colour with this name already exists." });
  }
}

// ── Promotions ────────────────────────────────────────────────────────────
type CouponData = {
  code: string;
  description?: string;
  type: "PERCENTAGE" | "FIXED_AMOUNT";
  value: number;
  minSubtotal?: number;
  maxDiscount?: number;
  startsAt?: Date;
  endsAt?: Date;
  usageLimit?: number;
  perCustomerLimit?: number;
  isActive: boolean;
};

export async function saveCoupon(actorId: string, id: string | null, input: CouponData) {
  const data = {
    ...input,
    description: input.description ?? null,
    minSubtotal: input.minSubtotal ?? null,
    maxDiscount: input.type === "PERCENTAGE" ? (input.maxDiscount ?? null) : null,
    startsAt: input.startsAt ?? null,
    endsAt: input.endsAt ?? null,
    usageLimit: input.usageLimit ?? null,
    perCustomerLimit: input.perCustomerLimit ?? null,
  };
  try {
    return await db.$transaction(async (tx) => {
      if (id) {
        const old = await tx.coupon.findUnique({ where: { id }, select: { usedCount: true, code: true, type: true, value: true } });
        if (!old) throw new AdminError("This coupon no longer exists.");
        if (old.usedCount > 0 && (old.code !== data.code || old.type !== data.type || old.value !== data.value)) {
          throw new AdminError("This coupon has been used, so its code, type and value can't change. Switch it off and create a new one.");
        }
      }
      const c = id ? await tx.coupon.update({ where: { id }, data }) : await tx.coupon.create({ data });
      await audit(tx, actorId, id ? "coupon.update" : "coupon.create", "Coupon", c.id, { code: c.code, type: c.type, value: c.value, isActive: c.isActive });
      return c;
    });
  } catch (e) {
    if (e instanceof AdminError) throw e;
    uniqueViolation(e, { code: "A coupon with this code already exists." });
  }
}

// ── Delivery ──────────────────────────────────────────────────────────────
export async function saveDeliveryZone(
  actorId: string,
  id: string | null,
  input: { name: string; description?: string; regions: GhanaRegion[]; areas: string[]; priority: number; isActive: boolean; sortOrder: number },
) {
  if (!input.regions.length) throw new AdminError("Choose at least one region.", "regions");
  return db.$transaction(async (tx) => {
    const data = { ...input, description: input.description ?? null };
    const z = id ? await tx.deliveryZone.update({ where: { id }, data }) : await tx.deliveryZone.create({ data });
    await audit(tx, actorId, id ? "delivery.zone.update" : "delivery.zone.create", "DeliveryZone", z.id, { name: z.name });
    return z;
  });
}

export async function saveDeliveryRate(
  actorId: string,
  zoneId: string,
  methodId: string,
  input: { fee: number; freeOverSubtotal: number | null; etaMinDays: number; etaMaxDays: number; isActive: boolean },
) {
  if (input.etaMaxDays < input.etaMinDays) throw new AdminError("The latest delivery day must be on or after the earliest.", "etaMaxDays");
  return db.$transaction(async (tx) => {
    const r = await tx.deliveryRate.upsert({
      where: { zoneId_methodId: { zoneId, methodId } },
      create: { zoneId, methodId, ...input },
      update: input,
    });
    await audit(tx, actorId, "delivery.rate.save", "DeliveryRate", r.id, { zoneId, methodId, ...input });
    return r;
  });
}

// ── Reviews ───────────────────────────────────────────────────────────────
export async function moderateReview(actorId: string, id: string, status: "APPROVED" | "REJECTED" | "PENDING") {
  return db.$transaction(async (tx) => {
    const r = await tx.review.update({
      where: { id },
      data: { status, moderatedById: actorId, moderatedAt: new Date() },
      select: { product: { select: { slug: true } } },
    });
    await audit(tx, actorId, "review.moderate", "Review", id, { status });
    return { slug: r.product.slug };
  });
}
