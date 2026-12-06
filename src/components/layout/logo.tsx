import Link from "next/link";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/**
 * Typeset wordmark. Swap for the owner's logo file once supplied
 * (public/logos/vestir-her.svg) — keep the same component API.
 */
export function Logo({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <Link
      href="/"
      aria-label={`${siteConfig.name} — home`}
      className={cn("group inline-flex flex-col items-center leading-none", className)}
    >
      <span
        className={cn(
          "whitespace-nowrap font-display text-[1.2rem] font-medium tracking-[0.26em] pl-[0.26em] sm:text-[1.8rem] sm:tracking-[0.32em] sm:pl-[0.32em]",
          tone === "dark" ? "text-burgundy" : "text-ivory",
        )}
      >
        {siteConfig.wordmark}
      </span>
      <span className={cn("mt-1 whitespace-nowrap text-[0.46rem] tracking-[0.42em] pl-[0.42em] uppercase sm:text-[0.5rem] sm:tracking-[0.5em] sm:pl-[0.5em]", tone === "dark" ? "text-gold" : "text-gold-soft")}>
        {siteConfig.tagline}
      </span>
    </Link>
  );
}
