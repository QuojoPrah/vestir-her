import { vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => cleanup());

// Server actions become RPC stubs in the browser bundle; in unit tests they are mocked.
vi.mock("@/actions/wishlist", () => ({
  syncWishlist: vi.fn(async () => null),
  setWishlisted: vi.fn(async () => {}),
  wishlistProducts: vi.fn(async () => []),
}));
vi.mock("@/actions/cart", () => ({
  addToCart: vi.fn(async () => ({ ok: true, count: 1 })),
  updateCartItem: vi.fn(async () => ({ ok: true, count: 1 })),
  removeCartItem: vi.fn(async () => ({ ok: true, count: 0 })),
}));
