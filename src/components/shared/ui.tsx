import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Container({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-[88rem] px-4 sm:px-6 lg:px-10", className)} {...props} />;
}

type Variant = "primary" | "secondary" | "ghost" | "light";

const variants: Record<Variant, string> = {
  primary: "bg-burgundy text-ivory hover:bg-wine",
  secondary: "border border-charcoal/80 text-charcoal hover:bg-charcoal hover:text-ivory",
  ghost: "text-charcoal hover:text-burgundy",
  light: "border border-ivory/70 text-ivory hover:bg-ivory hover:text-wine",
};

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 px-7 text-[0.72rem] font-medium uppercase tracking-[0.18em] transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-50";

export function buttonClasses(variant: Variant = "primary", className?: string) {
  return cn(base, variants[variant], className);
}

export function Button({ variant = "primary", className, ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={buttonClasses(variant, className)} {...props} />;
}

export function ButtonLink({ variant = "primary", className, ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={buttonClasses(variant, className)} {...props} />;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = "left",
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-10 flex flex-col gap-4 md:mb-14",
        align === "center" ? "items-center text-center" : "md:flex-row md:items-end md:justify-between",
        className,
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow && <p className="eyebrow mb-4 text-burgundy">{eyebrow}</p>}
        <h2 className="text-4xl text-charcoal sm:text-5xl">{title}</h2>
        {description && <p className="mt-4 text-[0.95rem] leading-relaxed text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function GoldRule({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block h-px w-12 bg-gold", className)} />;
}
