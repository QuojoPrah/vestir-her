"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, use, useTransition, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Ctx = { pending: boolean; navigate: (query: string) => void };
const ListingContext = createContext<Ctx>({ pending: false, navigate: () => {} });

/** Filter, sort and pagination changes update the URL inside one transition, so the grid can dim while results load. */
export function ListingTransition({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const navigate = (query: string) => start(() => router.push(`${pathname}${query}`, { scroll: false }));
  return <ListingContext value={{ pending, navigate }}>{children}</ListingContext>;
}

export function useListing() {
  return use(ListingContext);
}

export function PendingArea({ children, className }: { children: ReactNode; className?: string }) {
  const { pending } = useListing();
  return (
    <div aria-busy={pending} className={cn("transition-opacity duration-300", pending && "pointer-events-none opacity-50", className)}>
      {children}
    </div>
  );
}
