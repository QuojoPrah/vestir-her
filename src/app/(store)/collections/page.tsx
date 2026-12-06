import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ListingHeader } from "@/components/shop/listing-header";
import { DressArt } from "@/components/shared/dress-art";
import { ButtonLink, Container } from "@/components/shared/ui";
import { getCollections } from "@/lib/catalog/listing";

export const metadata: Metadata = {
  title: "Collections",
  description: "Curated Vestir Her edits for evenings, celebrations and everyday elegance.",
  alternates: { canonical: "/collections" },
};

export default async function CollectionsPage() {
  const collections = await getCollections();
  return (
    <>
      <ListingHeader crumbs={[{ label: "Home", href: "/" }, { label: "Collections" }]} eyebrow="Curated edits" title="Collections" description="Pieces chosen together, for the moments that matter." />
      <Container className="py-12 lg:py-16">
        {collections.length ? (
          <ul className="grid gap-8 md:grid-cols-2">
            {collections.map((c) => {
              const cover = c.imageUrl ? { src: c.imageUrl, alt: c.name } : c.cover?.image;
              return (
                <li key={c.slug}>
                  <Link href={`/collections/${c.slug}`} className="group block">
                    <div className="relative aspect-[4/3] overflow-hidden bg-beige">
                      {cover ? (
                        <Image src={cover.src} alt={cover.alt} fill sizes="(min-width: 768px) 45vw, 92vw" className="object-cover transition-transform duration-[1.2s] ease-[var(--ease-luxe)] group-hover:scale-[1.03]" />
                      ) : c.cover?.illustration ? (
                        <DressArt silhouette={c.cover.illustration.silhouette} colour={c.cover.illustration.colour} />
                      ) : null}
                      <div className="absolute inset-0 bg-gradient-to-t from-wine/80 via-wine/10 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-6 text-ivory sm:p-8">
                        {c.headline && <p className="eyebrow mb-3 text-gold-soft">{c.headline}</p>}
                        <h2 className="text-4xl">{c.name}</h2>
                        <p className="mt-2 text-sm text-ivory/80">
                          {c.count} {c.count === 1 ? "piece" : "pieces"}
                        </p>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="py-20 text-center">
            <p className="font-display text-3xl text-charcoal">New collections are on the way</p>
            <ButtonLink href="/shop" className="mt-8">
              Shop all dresses
            </ButtonLink>
          </div>
        )}
      </Container>
    </>
  );
}
