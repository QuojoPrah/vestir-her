import { Breadcrumbs, type Crumb } from "@/components/shared/breadcrumbs";
import { Container, GoldRule } from "@/components/shared/ui";

export function ListingHeader({ crumbs, eyebrow, title, description }: { crumbs: Crumb[]; eyebrow?: string; title: string; description?: string | null }) {
  return (
    <div className="border-b border-line bg-beige/40">
      <Container className="py-10 lg:py-14">
        <Breadcrumbs items={crumbs} />
        <div className="mt-8 max-w-2xl">
          {eyebrow && <p className="eyebrow mb-4 text-burgundy">{eyebrow}</p>}
          <h1 className="text-5xl text-charcoal sm:text-6xl">{title}</h1>
          <GoldRule className="mt-6" />
          {description && <p className="mt-6 text-[0.95rem] leading-relaxed text-muted">{description}</p>}
        </div>
      </Container>
    </div>
  );
}
