"use client";

import { Loader2, Upload, X } from "lucide-react";
import { useState, useTransition } from "react";
import { signImageUpload } from "@/actions/admin/store";
import { Field, Notice } from "./form";
import { inputClass } from "./styles";
import { checkFile, uploadToCloudinary } from "./uploader";

/** Single image for categories, collections and the hero banner: upload, or a path to an image already on the site. */
export function ImageField({ kind, label, initialUrl, initialPublicId, uploadsEnabled, hint }: { kind: "categories" | "banners" | "collections"; label: string; initialUrl: string | null; initialPublicId: string | null; uploadsEnabled: boolean; hint?: string }) {
  const [url, setUrl] = useState(initialUrl ?? "");
  const [publicId, setPublicId] = useState(initialPublicId ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();

  function pick(file: File | undefined) {
    if (!file) return;
    const problem = checkFile(file);
    if (problem) return setError(problem);
    setError(null);
    start(async () => {
      try {
        const sig = await signImageUpload(kind);
        if ("error" in sig) throw new Error(sig.error);
        const up = await uploadToCloudinary(file, sig);
        setUrl(up.url);
        setPublicId(up.publicId);
      } catch (e) {
        setError(e instanceof Error ? e.message : "The upload failed.");
      }
    });
  }

  return (
    <Field label={label} name="imageUrl" hint={hint ?? (uploadsEnabled ? "Upload a photo, or enter the path of an image already on the site (e.g. /images/hero.jpg)." : "Uploads need Cloudinary keys. Meanwhile you can use an image already on the site, e.g. /images/hero.jpg.")}>
      <input type="hidden" name="imagePublicId" value={publicId} />
      <div className="flex flex-wrap items-start gap-4">
        {url && (
          // eslint-disable-next-line @next/next/no-img-element -- preview of an arbitrary chosen image
          <img src={url} alt="" className="h-24 w-20 border border-line object-cover" />
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex gap-2">
            <input
              id="imageUrl"
              name="imageUrl"
              className={inputClass}
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setPublicId("");
              }}
              placeholder="/images/…"
            />
            {url && (
              <button type="button" aria-label="Clear image" onClick={() => { setUrl(""); setPublicId(""); }} className="px-2 text-muted hover:text-danger">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          {uploadsEnabled && (
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 border border-charcoal/25 px-3 text-xs font-medium hover:border-charcoal">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} {busy ? "Uploading…" : "Upload photo"}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
            </label>
          )}
          {error && <Notice tone="error">{error}</Notice>}
        </div>
      </div>
    </Field>
  );
}
