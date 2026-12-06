"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { clearLocalWishlist } from "@/components/products/wishlist-button";
import { signOut } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

export function SignOutButton({ className }: { className?: string }) {
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await signOut();
        clearLocalWishlist();
        // Full reload on purpose: prefetched pages belong to the signed-in customer.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/");
      }}
      className={cn("inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-burgundy disabled:opacity-50", className)}
    >
      <LogOut className="h-4 w-4" strokeWidth={1.5} /> {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
