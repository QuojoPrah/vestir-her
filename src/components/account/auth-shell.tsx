import type { ReactNode } from "react";
import { Container } from "@/components/shared/ui";

export function AuthShell({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <Container className="flex justify-center py-16 sm:py-24">
      <div className="w-full max-w-md">
        <p className="eyebrow text-center text-gold">{eyebrow}</p>
        <h1 className="mt-4 text-center text-4xl sm:text-5xl">{title}</h1>
        {intro && <p className="mx-auto mt-4 max-w-sm text-center text-sm leading-relaxed text-muted">{intro}</p>}
        <div className="mt-10 border border-line bg-white/40 p-6 sm:p-9">{children}</div>
      </div>
    </Container>
  );
}
