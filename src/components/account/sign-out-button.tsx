"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

export function SignOutButton({ className }: { className?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await signOut();
        router.replace("/");
        router.refresh();
      }}
      className={cn("inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-burgundy disabled:opacity-50", className)}
    >
      <LogOut className="h-4 w-4" strokeWidth={1.5} /> {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
