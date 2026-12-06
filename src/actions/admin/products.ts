"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { adminAction, allowed, formObject, type FormState } from "@/lib/admin/action";
import { AdminError } from "@/lib/admin/core";
import { adjustStock } from "@/lib/admin/inventory";
import { addProductImage, deleteProduct, moveProductImage, removeProductImage, saveProduct, updateProductImage } from "@/lib/admin/products";
import { TAGS } from "@/lib/catalog/queries";
import { destroyCloudinaryAsset, isOwnCloudinaryAsset, signUpload } from "@/lib/cloudinary";
import { productInputSchema } from "@/lib/validation/schemas";

function refreshCatalog() {
  updateTag(TAGS.catalog);
}

export async function saveProductAction(id: string | null, _prev: FormState, form: FormData): Promise<FormState> {
  return adminAction("products:write", async (actorId) => {
    let variants: unknown = [];
    try {
      variants = JSON.parse(String(form.get("variants") ?? "[]"));
    } catch {
      throw new AdminError("The sizes and colours couldn't be read. Reload and try again.");
    }
    const input = productInputSchema.parse({ ...formObject(form, ["categoryIds", "collectionIds"]), variants });
    const saved = await saveProduct(actorId, id, input);
    refreshCatalog();
    if (!id) redirect(`/admin/products/${saved.id}?created=1`);
    return { ok: true, message: "Product saved. The shop shows the changes now." };
  });
}

export async function deleteProductAction(id: string): Promise<FormState> {
  return adminAction("products:write", async (actorId) => {
    await deleteProduct(actorId, id);
    refreshCatalog();
    redirect("/admin/products?deleted=1");
  });
}

export async function signProductUpload(): Promise<NonNullable<ReturnType<typeof signUpload>> | { error: string }> {
  if (!(await allowed("products:write"))) return { error: "You don't have permission to do that." };
  return signUpload("products") ?? { error: "Photo uploads need Cloudinary keys (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET)." };
}

const uploaded = z.object({
  url: z.string().url(),
  publicId: z.string().min(1).max(200),
  alt: z.string().trim().min(2, "Describe the photo for customers using screen readers.").max(200),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
});

export async function addProductImageAction(productId: string, image: z.input<typeof uploaded>): Promise<FormState> {
  return adminAction("products:write", async (actorId) => {
    const data = uploaded.parse(image);
    if (!isOwnCloudinaryAsset(data.url, data.publicId)) throw new AdminError("That photo isn't from the store's Cloudinary account.");
    await addProductImage(actorId, productId, data);
    refreshCatalog();
    return { ok: true, message: "Photo added." };
  });
}

export async function updateProductImageAction(imageId: string, _prev: FormState, form: FormData): Promise<FormState> {
  return adminAction("products:write", async (actorId) => {
    const data = z
      .object({ alt: z.string().trim().min(2, "Add a short description.").max(200), colourId: z.string().optional() })
      .parse(formObject(form));
    await updateProductImage(actorId, imageId, { alt: data.alt, colourId: data.colourId || null });
    refreshCatalog();
    return { ok: true, message: "Photo updated." };
  });
}

export async function moveProductImageAction(imageId: string, direction: -1 | 1): Promise<FormState> {
  return adminAction("products:write", async (actorId) => {
    await moveProductImage(actorId, imageId, direction === -1 ? -1 : 1);
    refreshCatalog();
  });
}

export async function removeProductImageAction(imageId: string): Promise<FormState> {
  return adminAction("products:write", async (actorId) => {
    const { publicId } = await removeProductImage(actorId, imageId);
    await destroyCloudinaryAsset(publicId);
    refreshCatalog();
    return { ok: true, message: "Photo removed." };
  });
}

const stockForm = z.object({
  mode: z.enum(["receive", "remove", "count", "return"]),
  quantity: z.coerce.number().int(),
  note: z.string().trim().max(300).optional(),
});

export async function adjustStockAction(variantId: string, _prev: FormState, form: FormData): Promise<FormState> {
  return adminAction("inventory:write", async (actorId) => {
    const data = stockForm.parse(formObject(form));
    if (data.mode === "remove" && !data.note) throw new AdminError("Say why stock is being removed (damaged, lost, gifted…).", "note");
    const r = await adjustStock(actorId, variantId, { ...data, note: data.note ?? "" } as Parameters<typeof adjustStock>[2]);
    refreshCatalog();
    return { ok: true, message: r.delta === 0 ? "No change: the count matches." : `${r.sku} now has ${r.stockOnHand} on hand.` };
  });
}
