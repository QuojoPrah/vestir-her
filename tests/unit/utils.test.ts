import { describe, expect, it } from "vitest";
import { formatGHS, whatsappUrl } from "@/lib/utils";

describe("formatGHS", () => {
  it("formats pesewas as cedis", () => {
    expect(formatGHS(45000)).toBe("GH₵450.00");
    expect(formatGHS(199)).toBe("GH₵1.99");
    expect(formatGHS(0)).toBe("GH₵0.00");
  });
  it("rejects non-finite amounts", () => {
    expect(() => formatGHS(Number.NaN)).toThrow();
  });
});

describe("whatsappUrl", () => {
  it("normalises a local Ghanaian number to international format", () => {
    expect(whatsappUrl("024 123 4567", "Hi")).toBe("https://wa.me/233241234567?text=Hi");
  });
  it("strips formatting from an international number and encodes the message", () => {
    expect(whatsappUrl("+233 (24) 123-4567", "Size M & colour pink?")).toBe(
      "https://wa.me/233241234567?text=Size%20M%20%26%20colour%20pink%3F",
    );
  });
  it("falls back to the share picker when no number is configured", () => {
    expect(whatsappUrl("", "Hello")).toBe("https://wa.me/?text=Hello");
  });
});
