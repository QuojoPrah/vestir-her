"use client";

export type Signature = { cloudName: string; apiKey: string; timestamp: number; folder: string; signature: string };
export type Uploaded = { url: string; publicId: string; width?: number; height?: number };

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export function checkFile(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) return "Use a JPG, PNG, WebP or AVIF photo.";
  if (file.size > MAX_UPLOAD_BYTES) return "That photo is over 10 MB. Export a smaller version and try again.";
  return null;
}

/** Sends the file straight from the browser to Cloudinary with a server-made signature. */
export async function uploadToCloudinary(file: File, sig: Signature): Promise<Uploaded> {
  const body = new FormData();
  body.append("file", file);
  body.append("api_key", sig.apiKey);
  body.append("timestamp", String(sig.timestamp));
  body.append("folder", sig.folder);
  body.append("signature", sig.signature);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(sig.cloudName)}/image/upload`, { method: "POST", body });
  const json = (await res.json().catch(() => ({}))) as { secure_url?: string; public_id?: string; width?: number; height?: number; error?: { message?: string } };
  if (!res.ok || !json.secure_url || !json.public_id) throw new Error(json.error?.message ?? "The upload didn't finish. Check your connection and try again.");
  return { url: json.secure_url, publicId: json.public_id, width: json.width, height: json.height };
}
