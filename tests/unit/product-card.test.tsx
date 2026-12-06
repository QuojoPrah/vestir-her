import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductCard } from "@/components/products/product-card";
import { demoProducts } from "@/lib/demo-content";

describe("ProductCard", () => {
  it("shows name, cedi price, colours and links to the product page", () => {
    const p = demoProducts.find((d) => d.slug === "blush-ruched-midi")!;
    render(<ProductCard product={p} />);
    expect(screen.getByRole("heading", { name: p.name })).toBeInTheDocument();
    expect(screen.getByText("GH₵450.00")).toBeInTheDocument();
    expect(screen.getByText("Blush Pink")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: p.name })[0]).toHaveAttribute("href", "/product/blush-ruched-midi");
  });

  it("shows the sale price and strikes through the original", () => {
    const p = demoProducts.find((d) => d.salePrice)!;
    render(<ProductCard product={p} />);
    expect(screen.getByText("Sale")).toBeInTheDocument();
    expect(screen.getByText("GH₵480.00").tagName).toBe("S");
  });

  it("labels illustrations so they are not mistaken for product photos", () => {
    const p = demoProducts.find((d) => !d.image)!;
    render(<ProductCard product={p} />);
    expect(screen.getByText(/photo coming soon/i)).toBeInTheDocument();
  });
});
