import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({ eyebrow, title, description, actions, back }: { eyebrow?: string; title: string; description?: ReactNode; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {back && (
          <Link href={back.href} className="mb-3 inline-block text-xs text-muted hover:text-burgundy">
            ← {back.label}
          </Link>
        )}
        {eyebrow && <p className="eyebrow text-gold">{eyebrow}</p>}
        <h1 className="mt-2 text-4xl text-charcoal">{title}</h1>
        {description && <div className="mt-2 max-w-2xl text-sm text-muted">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, description, children, className, actions }: { title?: string; description?: ReactNode; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section className={cn("border border-line bg-white p-5 sm:p-6", className)}>
      {(title || actions) && (
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            {title && <h2 className="font-display text-2xl text-charcoal">{title}</h2>}
            {description && <p className="mt-1 text-sm text-muted">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

const tones = {
  neutral: "bg-charcoal/5 text-charcoal",
  green: "bg-success/10 text-success",
  red: "bg-danger/10 text-danger",
  gold: "bg-gold/15 text-[#7a5d22]",
  wine: "bg-burgundy/10 text-burgundy",
} as const;

export function Badge({ tone = "neutral", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={cn("inline-flex items-center whitespace-nowrap px-2 py-0.5 text-[0.68rem] font-medium", tones[tone])}>{children}</span>;
}

export function ButtonLink({ href, children, variant = "primary" }: { href: string; children: ReactNode; variant?: "primary" | "secondary" }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-h-11 items-center justify-center px-5 text-[0.7rem] font-medium uppercase tracking-[0.16em]",
        variant === "primary" ? "bg-burgundy text-ivory hover:bg-wine" : "border border-charcoal/25 text-charcoal hover:border-charcoal",
      )}
    >
      {children}
    </Link>
  );
}

export function Table({ head, children, empty }: { head: ReactNode[]; children: ReactNode; empty?: ReactNode }) {
  const rows = Array.isArray(children) ? children.flat().filter(Boolean) : children ? [children] : [];
  return (
    <div className="overflow-x-auto border border-line bg-white">
      <table className="w-full min-w-[40rem] text-left text-sm">
        <thead className="border-b border-line bg-beige/40 text-[0.66rem] uppercase tracking-[0.12em] text-muted">
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className="px-4 py-3 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.length ? children : (
            <tr>
              <td colSpan={head.length} className="px-4 py-12 text-center text-muted">{empty ?? "Nothing here yet."}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cn("px-4 py-3 align-top", className)}>{children}</td>;
}

/** GET search/filter bar: plain form so filters are in the URL. */
export function FilterBar({ children }: { children: ReactNode }) {
  return <form className="mb-5 flex flex-wrap items-end gap-3" role="search">{children}{" "}<button className="min-h-11 border border-charcoal/25 px-4 text-xs font-medium uppercase tracking-[0.12em] hover:border-charcoal">Apply</button></form>;
}

export const filterInput = "min-h-11 border border-charcoal/20 bg-white px-3 text-sm focus:border-burgundy focus:outline-none";

export function Pager({ page, pageCount, href }: { page: number; pageCount: number; href: (p: number) => string }) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-5 flex items-center justify-between text-sm">
      <span className="text-muted">Page {page} of {pageCount}</span>
      <span className="flex gap-2">
        {page > 1 && <Link href={href(page - 1)} className="border border-charcoal/20 px-3 py-2 hover:border-charcoal">Previous</Link>}
        {page < pageCount && <Link href={href(page + 1)} className="border border-charcoal/20 px-3 py-2 hover:border-charcoal">Next</Link>}
      </span>
    </nav>
  );
}

export function formatDate(d: Date | string, withTime = false) {
  return new Date(d).toLocaleString("en-GH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Africa/Accra",
  });
}

export function PageLoading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-4">
      <div className="h-10 w-64 animate-pulse bg-beige/70" />
      <div className="h-72 animate-pulse bg-beige/50" />
    </div>
  );
}

export function cedis(pesewas: number | null | undefined) {
  return pesewas == null ? "" : (pesewas / 100).toFixed(2);
}

export function Stat({ label, value, href, tone }: { label: string; value: ReactNode; href?: string; tone?: "alert" }) {
  const body = (
    <>
      <p className="text-[0.66rem] uppercase tracking-[0.14em] text-muted">{label}</p>
      <p className={cn("mt-2 font-display text-3xl lining-nums tabular-nums", tone === "alert" ? "text-burgundy" : "text-charcoal")}>{value}</p>
    </>
  );
  return href ? (
    <Link href={href} className="block border border-line bg-white p-5 transition-colors hover:border-charcoal/40">{body}</Link>
  ) : (
    <div className="border border-line bg-white p-5">{body}</div>
  );
}

/** Value for <input type="datetime-local">. Accra is on UTC all year, so UTC is local time. */
export function dateTimeInput(d: Date | null | undefined) {
  return d ? d.toISOString().slice(0, 16) : "";
}
