import "server-only";
import { createHash } from "node:crypto";

/**
 * Photos upload from the admin's browser straight to Cloudinary using a
 * short-lived signature made here, so the API secret never leaves the server
 * and uploads are locked to the store's folder.
 */
export const CLOUDINARY_FOLDER = "vestir-her";

export function cloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  return cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null;
}

/** Cloudinary's signing rule: sorted key=value pairs joined with &, then the secret, SHA-1. */
export function signParams(params: Record<string, string | number>, apiSecret: string): string {
  const payload = Object.keys(params)
    .filter((k) => params[k] !== "" && params[k] != null)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(payload + apiSecret).digest("hex");
}

export function signUpload(subfolder: "products" | "categories" | "banners" | "collections", now = Date.now()) {
  const config = cloudinaryConfig();
  if (!config) return null;
  const timestamp = Math.floor(now / 1000);
  const folder = `${CLOUDINARY_FOLDER}/${subfolder}`;
  const params = { folder, timestamp };
  return {
    cloudName: config.cloudName,
    apiKey: config.apiKey,
    timestamp,
    folder,
    signature: signParams(params, config.apiSecret),
  };
}

/** Accepts only images that live in this store's Cloudinary folder. */
export function isOwnCloudinaryAsset(url: string, publicId: string): boolean {
  const config = cloudinaryConfig();
  if (!config) return false;
  return (
    url.startsWith(`https://res.cloudinary.com/${config.cloudName}/image/upload/`) &&
    publicId.startsWith(`${CLOUDINARY_FOLDER}/`) &&
    url.includes(publicId) &&
    /^[\w\-/]+$/.test(publicId)
  );
}

/** Deletes an uploaded file. Failures are logged, not thrown: the record is already gone. */
export async function destroyCloudinaryAsset(publicId: string | null) {
  const config = cloudinaryConfig();
  if (!config || !publicId) return;
  const timestamp = Math.floor(Date.now() / 1000);
  const body = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: config.apiKey,
    signature: signParams({ public_id: publicId, timestamp }, config.apiSecret),
  });
  try {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${config.cloudName}/image/destroy`, { method: "POST", body });
    if (!res.ok) console.error("[cloudinary] destroy failed", res.status, await res.text());
  } catch (error) {
    console.error("[cloudinary] destroy failed", error);
  }
}
