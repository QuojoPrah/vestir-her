"use client";

import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { setWishlisted, syncWishlist } from "@/actions/wishlist";
import { cn } from "@/lib/utils";

/**
 * The wishlist is kept in localStorage so guests can use it. When the visitor
 * is signed in, the first hook on the page merges it with their account
 * (syncWishlist) and later changes are saved to the account too.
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

const SYNCED_KEY = "vh:wishlist:account";
let sync: Promise<boolean> | null = null;

function syncedAccount(): string | null {
  try {
    return localStorage.getItem(SYNCED_KEY);
  } catch {
    return null;
  }
}

/** On sign-out: the list stays in the account, not on a possibly shared device. */
export function clearLocalWishlist() {
  try {
    localStorage.removeItem(SYNCED_KEY);
  } catch {
    /* ignore */
  }
  sync = null;
  write([]);
}

/** Runs once per page load; resolves true when the visitor is signed in. */
function syncOnce(): Promise<boolean> {
  sync ??= syncWishlist(read(), syncedAccount())
    .then((result) => {
      if (!result) return false;
      try {
        localStorage.setItem(SYNCED_KEY, result.userId);
      } catch {
        /* ignore */
      }
      write(result.slugs);
      return true;
    })
    .catch(() => false);
  return sync;
}

export function useWishlist() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  useEffect(() => {
    void syncOnce();
  }, []);
  const toggle = (slug: string) => {
    const saved = !items.includes(slug);
    write(saved ? [slug, ...items] : items.filter((s) => s !== slug));
    void syncOnce().then((signedIn) => {
      if (signedIn) void setWishlisted(slug, saved);
    });
  };
  return { items, toggle, has: (slug: string) => items.includes(slug), synced: syncOnce };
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
