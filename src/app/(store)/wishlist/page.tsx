import type { Metadata } from "next";
import { WishlistGrid } from "@/components/products/wishlist-grid";
import { Container } from "@/components/shared/ui";

export const metadata: Metadata = { title: "Your wishlist", robots: { index: false } };

export default function WishlistPage() {
  return (
    <Container className="py-12 lg:py-16">
      <h1 className="text-5xl text-charcoal sm:text-6xl">Wishlist</h1>
      <div className="mt-4" />
      <WishlistGrid />
    </Container>
  );
}
