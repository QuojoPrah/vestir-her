import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { addToCart } from "@/actions/cart";
import { ProductView } from "@/components/product/product-view";
import type { ProductDetail } from "@/lib/catalog/types";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }), usePathname: () => "/" }));

const v = (id: string, colour: string, size: string, available: number, lowStock = false) => ({ id, sku: id, colour, size, price: 45000, available, lowStock });

const product: ProductDetail = {
  id: "p1",
  slug: "amara",
  sku: "VH-AMR",
  name: "Amara Midi",
  shortDescription: null,
  description: "A dress.",
  price: 45000,
  salePrice: null,
  isNewArrival: false,
  sizingNote: null,
  fabricAndCare: null,
  seoTitle: null,
  seoDescription: null,
  category: null,
  images: [],
  illustration: { silhouette: "wrap", colour: "#000" },
  colours: [
    { name: "Black", hex: "#000", slug: "black" },
    { name: "Red", hex: "#f00", slug: "red" },
  ],
  sizes: ["S", "M", "L"],
  variants: [v("b-s", "Black", "S", 0), v("b-m", "Black", "M", 2, true), v("b-l", "Black", "L", 9), v("r-s", "Red", "S", 4)],
  reviews: [],
  reviewCount: 0,
  averageRating: null,
  primaryCategoryId: null,
};

const renderView = () => render(<ProductView product={product} whatsapp={{ number: "0241234567" }} productUrl="https://x/product/amara" sizeGuide={<p>chart</p>} />);

describe("ProductView", () => {
  it("disables sold-out sizes for the selected colour and shows low stock", () => {
    renderView();
    expect(screen.getByRole("radio", { name: /^S/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("radio", { name: "M" }));
    expect(screen.getByText("Only 2 left in this size")).toBeInTheDocument();
  });

  it("asks for a size before adding", async () => {
    renderView();
    fireEvent.click(screen.getByRole("button", { name: "Add to bag" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Please choose your size.");
    expect(addToCart).not.toHaveBeenCalled();
  });

  it("sends only the variant id and quantity, capped at what's available", async () => {
    renderView();
    fireEvent.click(screen.getByRole("radio", { name: "M" }));
    const plus = screen.getByRole("button", { name: "Increase quantity" });
    fireEvent.click(plus);
    fireEvent.click(plus);
    expect(plus).toBeDisabled(); // only 2 available
    fireEvent.click(screen.getByRole("button", { name: "Add to bag" }));
    await waitFor(() => expect(addToCart).toHaveBeenCalledWith("b-m", 2));
    expect(await screen.findByText(/Added to your bag/)).toBeInTheDocument();
  });

  it("clears an unavailable size when switching colour", () => {
    renderView();
    fireEvent.click(screen.getByRole("radio", { name: "L" }));
    fireEvent.click(screen.getByRole("radio", { name: "Red" }));
    expect(screen.queryByText("In stock")).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /^L/ })).toBeDisabled();
  });

  it("pre-fills the WhatsApp message with the chosen options", () => {
    renderView();
    fireEvent.click(screen.getByRole("radio", { name: "L" }));
    const href = screen.getByRole("link", { name: /Ask about this dress on WhatsApp/ }).getAttribute("href")!;
    expect(href).toContain("wa.me/233241234567");
    expect(decodeURIComponent(href)).toContain("Amara Midi, in Black, size L");
  });
});
