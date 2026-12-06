"use client";

import { ArrowDown, ArrowUp, ImagePlus, Loader2, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addProductImageAction, moveProductImageAction, removeProductImageAction, signProductUpload, updateProductImageAction } from "@/actions/admin/products";
import { ActionButton, AdminForm, Notice } from "./form";
import { inputClass } from "./styles";
import { checkFile, uploadToCloudinary } from "./uploader";

export type ManagedImage = { id: string; url: string; alt: string; colourId: string | null; isLocal: boolean };

export function ImageManager({ productId, productName, images, colours, uploadsEnabled }: { productId: string; productName: string; images: ManagedImage[]; colours: { id: string; name: string }[]; uploadsEnabled: boolean }) {
  const router = useRouter();
  const [alt, setAlt] = useState(productName);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();

  function upload() {
    setError(null);
    if (!file) return setError("Choose a photo first.");
    const problem = checkFile(file);
    if (problem) return setError(problem);
    if (alt.trim().length < 2) return setError("Describe the photo for customers using screen readers.");
    start(async () => {
      try {
        const sig = await signProductUpload();
        if ("error" in sig) throw new Error(sig.error);
        const up = await uploadToCloudinary(file, sig);
        const r = await addProductImageAction(productId, { ...up, alt: alt.trim() });
        if (!r.ok) throw new Error(r.message);
        setFile(null);
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "The upload failed.");
      }
    });
  }

  return (
    <div className="space-y-5">
      {images.length === 0 ? (
        <p className="text-sm text-muted">No photos yet. The shop shows an illustration until you add one.</p>
      ) : (
        <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {images.map((img, i) => (
            <li key={img.id} className="border border-line p-3">
              <div className="relative aspect-[4/5] bg-beige">
                <Image src={img.url} alt={img.alt} fill sizes="(min-width:1280px) 18rem, (min-width:640px) 40vw, 90vw" className="object-cover" unoptimized={img.isLocal} />
                {i === 0 && <span className="absolute left-2 top-2 bg-charcoal px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.12em] text-ivory">Main photo</span>}
              </div>
              <AdminForm action={updateProductImageAction.bind(null, img.id)} submitLabel="Save" className="mt-3 space-y-3 [&_button[type=submit]]:min-h-9 [&_button[type=submit]]:px-3">
                <label className="block text-xs">
                  <span className="text-muted">Description (alt text)</span>
                  <input name="alt" defaultValue={img.alt} className={`${inputClass} mt-1 min-h-9`} />
                </label>
                <label className="block text-xs">
                  <span className="text-muted">Shows colour</span>
                  <select name="colourId" defaultValue={img.colourId ?? ""} className={`${inputClass} mt-1 min-h-9`}>
                    <option value="">Any / not specific</option>
                    {colours.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
              </AdminForm>
              <div className="mt-3 flex flex-wrap gap-2">
                <ActionButton action={() => moveProductImageAction(img.id, -1)}><ArrowUp className="h-3.5 w-3.5" /> Earlier</ActionButton>
                <ActionButton action={() => moveProductImageAction(img.id, 1)}><ArrowDown className="h-3.5 w-3.5" /> Later</ActionButton>
                <ActionButton variant="danger" confirm="Remove this photo? It is also deleted from Cloudinary." action={() => removeProductImageAction(img.id)}>
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </ActionButton>
              </div>
            </li>
          ))}
        </ol>
      )}

      {uploadsEnabled ? (
        <div className="space-y-3 border border-dashed border-charcoal/25 p-4">
          <p className="text-[0.68rem] font-medium uppercase tracking-[0.12em]">Add a photo</p>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" aria-label="Photo file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full text-sm file:mr-3 file:border-0 file:bg-charcoal file:px-3 file:py-2 file:text-xs file:text-ivory" />
          <label className="block text-xs">
            <span className="text-muted">Describe the photo (for screen readers and Google)</span>
            <input value={alt} onChange={(e) => setAlt(e.target.value)} className={`${inputClass} mt-1`} placeholder="Model in the Amara wrap dress, blush, front view" />
          </label>
          <button type="button" onClick={upload} disabled={busy} className="inline-flex min-h-11 items-center gap-2 bg-burgundy px-5 text-xs font-medium uppercase tracking-[0.14em] text-ivory hover:bg-wine disabled:opacity-50">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} {busy ? "Uploading…" : "Upload photo"}
          </button>
          {error && <Notice tone="error">{error}</Notice>}
        </div>
      ) : (
        <Notice tone="info">Photo uploads are switched off until Cloudinary keys are added (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET). See the README.</Notice>
      )}
    </div>
  );
}
