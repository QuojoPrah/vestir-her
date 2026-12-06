"use client";

import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

/**
 * Guest wishlist kept in localStorage. In Milestone 3 signed-in customers'
 * wishlists move to the database and this store syncs into it on sign-in.
 */
const KEY = "vh:wishlist";
const listeners = new Set<() => void>();
const EMPTY: string[] = [];
let cache: string[] | null = null;

function read(): string[] {
  if (cache) return cache;
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === "string") : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: string[]) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable (private mode) — keep in memory only */
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useWishlist() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  const toggle = (slug: string) => write(items.includes(slug) ? items.filter((s) => s !== slug) : [...items, slug]);
  return { items, toggle, has: (slug: string) => items.includes(slug) };
}

export function WishlistButton({ slug, name, className }: { slug: string; name: string; className?: string }) {
  const { has, toggle } = useWishlist();
  const saved = has(slug);
  return (
    <button
      type="button"
      onClick={() => toggle(slug)}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      className={cn(
        "inline-flex h-10 w-10 items-center justify-center rounded-full bg-ivory/85 text-charcoal backdrop-blur transition-colors hover:text-burgundy",
        className,
      )}
    >
      <motion.span key={String(saved)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}>
        <Heart className={cn("h-[18px] w-[18px]", saved && "fill-burgundy text-burgundy")} strokeWidth={1.5} />
      </motion.span>
    </button>
  );
}
