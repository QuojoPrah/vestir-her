import "server-only";
import { db } from "@/lib/database/client";
import type { ProductInput } from "@/lib/validation/schemas";
import { AdminError, audit, uniqueViolation } from "./core";

/**
 * Creates or updates a product with its categories, collections and
 * variants. Variants are never deleted (orders and carts point at them):
 * ones left out of the form are switched off. Stock for an existing variant
 * changes only through inventory adjustments, so the ledger stays complete.
 */
export async function saveProduct(actorId: string, id: string | null, input: ProductInput) {
  try {
    return await db.$transaction(async (tx) => {
      const existing = id ? await tx.product.findFirst({ where: { id, deletedAt: null }, select: { id: true, slug: true, publishedAt: true } }) : null;
      if (id && !existing) throw new AdminError("This product no longer exists.");

      const categoryIds = [...new Set([...(input.primaryCategoryId ? [input.primaryCategoryId] : []), ...input.categoryIds])];
      const data = {
        name: input.name,
        slug: input.slug,
        sku: input.sku,
        shortDescription: input.shortDescription ?? null,
        description: input.description,
        price: input.price,
        salePrice: input.salePrice ?? null,
        status: input.status,
        isFeatured: input.isFeatured,
        isBestSeller: input.isBestSeller,
        isNewArrival: input.isNewArrival,
        sizingNote: input.sizingNote ?? null,
        fabricAndCare: input.fabricAndCare ?? null,
        seoTitle: input.seoTitle ?? null,
        seoDescription: input.seoDescription ?? null,
        primaryCategoryId: input.primaryCategoryId ?? null,
        publishedAt: existing?.publishedAt ?? (input.status === "ACTIVE" ? new Date() : null),
      };
      const product = existing ? await tx.product.update({ where: { id: existing.id }, data }) : await tx.product.create({ data });

      await tx.productCategory.deleteMany({ where: { productId: product.id, categoryId: { notIn: categoryIds } } });
      for (const [i, categoryId] of categoryIds.entries()) {
        await tx.productCategory.upsert({
          where: { productId_categoryId: { productId: product.id, categoryId } },
          create: { productId: product.id, categoryId, sortOrder: i },
          update: {},
        });
      }
      await tx.collectionProduct.deleteMany({ where: { productId: product.id, collectionId: { notIn: input.collectionIds } } });
      for (const collectionId of input.collectionIds) {
        await tx.collectionProduct.upsert({
          where: { collectionId_productId: { collectionId, productId: product.id } },
          create: { collectionId, productId: product.id },
          update: {},
        });
      }

      const current = await tx.productVariant.findMany({ where: { productId: product.id }, select: { id: true, sizeId: true, colourId: true } });
      const byId = new Map(current.map((v) => [v.id, v]));
      const byCombo = new Map(current.map((v) => [`${v.sizeId}:${v.colourId}`, v]));
      const kept = new Set<string>();

      for (const v of input.variants) {
        const match = (v.id && byId.get(v.id)) || byCombo.get(`${v.sizeId}:${v.colourId}`);
        if (v.id && !byId.has(v.id)) throw new AdminError("A size/colour row doesn't belong to this product. Reload and try again.");
        if (match) {
          kept.add(match.id);
          await tx.productVariant.update({
            where: { id: match.id },
            data: { sizeId: v.sizeId, colourId: v.colourId, sku: v.sku, priceOverride: v.priceOverride ?? null, lowStockThreshold: v.lowStockThreshold, isActive: v.isActive },
          });
        } else {
          const created = await tx.productVariant.create({
            data: {
              productId: product.id,
              sizeId: v.sizeId,
              colourId: v.colourId,
              sku: v.sku,
              priceOverride: v.priceOverride ?? null,
              lowStockThreshold: v.lowStockThreshold,
              isActive: v.isActive,
              stockOnHand: v.initialStock,
              inventory: v.initialStock > 0 ? { create: { type: "RESTOCK", onHandDelta: v.initialStock, note: "Opening stock", createdById: actorId } } : undefined,
            },
          });
          kept.add(created.id);
        }
      }
      const dropped = current.filter((v) => !kept.has(v.id)).map((v) => v.id);
      if (dropped.length) await tx.productVariant.updateMany({ where: { id: { in: dropped } }, data: { isActive: false } });


      await audit(tx, actorId, existing ? "product.update" : "product.create", "Product", product.id, {
        name: product.name,
        status: product.status,
        variants: input.variants.length,
        deactivated: dropped.length,
      });
      return { id: product.id, slug: product.slug, previousSlug: existing?.slug ?? null };
    });
  } catch (error) {
    if (error instanceof AdminError) throw error;
    uniqueViolation(error, {
      slug: "Another product already uses this web address (slug).",
      sku: "This style code or a variant SKU is already in use.",
      productId_sizeId_colourId: "Each size and colour combination can only be added once.",
    });
  }
}

/** Hides the product everywhere but keeps it for order history. */
export async function deleteProduct(actorId: string, id: string) {
  return db.$transaction(async (tx) => {
    const p = await tx.product.findFirst({ where: { id, deletedAt: null }, select: { id: true, slug: true, name: true } });
    if (!p) throw new AdminError("This product no longer exists.");
    await tx.product.update({ where: { id }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
    await tx.cartItem.deleteMany({ where: { variant: { productId: id } } });
    await audit(tx, actorId, "product.delete", "Product", id, { name: p.name });
    return p;
  });
}

export async function addProductImage(actorId: string, productId: string, image: { url: string; publicId: string | null; alt: string; width?: number; height?: number }) {
  return db.$transaction(async (tx) => {
    const p = await tx.product.findFirst({ where: { id: productId, deletedAt: null }, select: { slug: true, _count: { select: { images: true } } } });
    if (!p) throw new AdminError("This product no longer exists.");
    if (p._count.images >= 12) throw new AdminError("A product can have up to 12 photos.");
    const created = await tx.productImage.create({ data: { productId, ...image, sortOrder: p._count.images } });
    await audit(tx, actorId, "product.image.add", "Product", productId, { imageId: created.id });
    return { image: created, slug: p.slug };
  });
}

export async function updateProductImage(actorId: string, imageId: string, data: { alt: string; colourId: string | null }) {
  return db.$transaction(async (tx) => {
    const img = await tx.productImage.update({ where: { id: imageId }, data, select: { productId: true, product: { select: { slug: true } } } });
    await audit(tx, actorId, "product.image.update", "Product", img.productId, { imageId });
    return { slug: img.product.slug };
  });
}

/** Moves a photo one place earlier or later. The first photo is the main one. */
export async function moveProductImage(actorId: string, imageId: string, direction: -1 | 1) {
  return db.$transaction(async (tx) => {
    const img = await tx.productImage.findUnique({ where: { id: imageId }, select: { productId: true, product: { select: { slug: true } } } });
    if (!img) throw new AdminError("This photo no longer exists.");
    const all = await tx.productImage.findMany({ where: { productId: img.productId }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } });
    const ids = all.map((i) => i.id);
    const at = ids.indexOf(imageId);
    const to = at + direction;
    if (to >= 0 && to < ids.length) [ids[at], ids[to]] = [ids[to], ids[at]];
    for (const [i, id] of ids.entries()) await tx.productImage.update({ where: { id }, data: { sortOrder: i } });
    await audit(tx, actorId, "product.image.reorder", "Product", img.productId, { imageId, direction });
    return { slug: img.product.slug };
  });
}

/** Removes the record; returns the Cloudinary public id so the caller can delete the file. */
export async function removeProductImage(actorId: string, imageId: string) {
  return db.$transaction(async (tx) => {
    const img = await tx.productImage.delete({ where: { id: imageId }, select: { productId: true, publicId: true, product: { select: { slug: true } } } });
    await audit(tx, actorId, "product.image.remove", "Product", img.productId, { imageId });
    return { slug: img.product.slug, publicId: img.publicId };
  });
}
