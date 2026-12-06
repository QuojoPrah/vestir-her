import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductCard } from "@/components/products/product-card";
import type { ProductSummary } from "@/lib/catalog/types";

const base: ProductSummary = {
  id: "p1",
  slug: "amara-blush-ruched-midi",
  name: "Amara Blush Ruched Midi",
  categoryName: "Bodycon Dresses",
  price: 45000,
  salePrice: null,
  colours: [
    { name: "Blush Pink", hex: "#EFB3A6" },
    { name: "Black", hex: "#1D1B1C" },
  ],
  sizesInStock: ["S", "M", "L"],
  image: { src: "/images/demo/blush-ruched-midi.jpg", alt: "Blush dress" },
  isNewArrival: true,
  soldOut: false,
  illustration: null,
};

describe("ProductCard", () => {
  it("shows name, cedi price, colours, sizes and links to the product page", () => {
    render(<ProductCard product={base} />);
    expect(screen.getByRole("heading", { name: base.name })).toBeInTheDocument();
    expect(screen.getByText("GH₵450.00")).toBeInTheDocument();
    expect(screen.getByText("Blush Pink")).toBeInTheDocument();
    expect(screen.getByText("S · M · L")).toBeInTheDocument();
    expect(screen.getByText("New")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: base.name })[0]).toHaveAttribute("href", "/product/amara-blush-ruched-midi");
  });

  it("shows the sale price and strikes through the original", () => {
    render(<ProductCard product={{ ...base, price: 48000, salePrice: 41000 }} />);
    expect(screen.getByText("Sale")).toBeInTheDocument();
    expect(screen.getByText("GH₵410.00")).toBeInTheDocument();
    expect(screen.getByText("GH₵480.00").tagName).toBe("S");
  });

  it("marks sold-out products and hides the New badge", () => {
    render(<ProductCard product={{ ...base, soldOut: true, sizesInStock: [] }} />);
    expect(screen.getAllByText("Sold out")).toHaveLength(2);
    expect(screen.queryByText("New")).not.toBeInTheDocument();
  });

  it("labels illustrations so they are not mistaken for product photos", () => {
    render(<ProductCard product={{ ...base, image: null, illustration: { silhouette: "maxi", colour: "#1D1B1C" } }} />);
    expect(screen.getByText(/photo coming soon/i)).toBeInTheDocument();
  });
});
