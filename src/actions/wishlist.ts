"use server";

import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { getSummariesBySlug } from "@/lib/catalog/product";
import { visibleProduct } from "@/lib/catalog/queries";
import type { ProductSummary } from "@/lib/catalog/types";
import { db } from "@/lib/database/client";
import { clientFingerprint, rateLimit } from "@/lib/rate-limit";

const slugs = z.array(z.string().regex(/^[a-z0-9-]{1,80}$/)).max(100);

/**
 * Guests keep their wishlist in the browser. The first time a browser syncs
 * with an account, its list is merged in; after that (`syncedUserId` matches)
 * the account's list is the truth, so removing a dress on one device doesn't
 * get undone by another. Returns null for guests.
 */
export async function syncWishlist(local: string[], syncedUserId: string | null): Promise<{ userId: string; slugs: string[] } | null> {
  const session = await getSession();
  if (!session) return null;
  const parsed = slugs.safeParse(local);
  const incoming = parsed.success && syncedUserId !== session.user.id ? parsed.data : [];

  const wishlist = await db.wishlist.upsert({ where: { userId: session.user.id }, create: { userId: session.user.id }, update: {}, select: { id: true } });
  if (incoming.length) {
    const products = await db.product.findMany({ where: { ...visibleProduct, slug: { in: incoming } }, select: { id: true } });
    await db.wishlistItem.createMany({ data: products.map((p) => ({ wishlistId: wishlist.id, productId: p.id })), skipDuplicates: true });
  }
  const items = await db.wishlistItem.findMany({
    where: { wishlistId: wishlist.id, product: visibleProduct },
    orderBy: { createdAt: "desc" },
    select: { product: { select: { slug: true } } },
  });
  return { userId: session.user.id, slugs: items.map((i) => i.product.slug) };
}

/** Saves or removes one product for a signed-in customer. No-op for guests. */
export async function setWishlisted(slug: string, saved: boolean): Promise<void> {
  const session = await getSession();
  if (!session || !/^[a-z0-9-]{1,80}$/.test(slug)) return;
  const limit = await rateLimit(`wishlist:${session.user.id}`, 120, 60);
  if (!limit.ok) return;
  const product = await db.product.findFirst({ where: { slug, deletedAt: null }, select: { id: true } });
  if (!product) return;
  const wishlist = await db.wishlist.upsert({ where: { userId: session.user.id }, create: { userId: session.user.id }, update: {}, select: { id: true } });
  if (saved) {
    await db.wishlistItem.createMany({ data: [{ wishlistId: wishlist.id, productId: product.id }], skipDuplicates: true });
  } else {
    await db.wishlistItem.deleteMany({ where: { wishlistId: wishlist.id, productId: product.id } });
  }
}

/** Card data for the wishlist page. Public catalogue data only. */
export async function wishlistProducts(list: string[]): Promise<ProductSummary[]> {
  const parsed = slugs.safeParse(list);
  if (!parsed.success || !parsed.data.length) return [];
  const limit = await rateLimit(`wishlist-view:${await clientFingerprint()}`, 60, 60);
  if (!limit.ok) return [];
  return getSummariesBySlug(parsed.data);
}
