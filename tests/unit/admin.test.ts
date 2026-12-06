import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ADMIN_NAV } from "@/components/admin/nav";
import { can } from "@/lib/auth/permissions";
import { isOwnCloudinaryAsset, signParams, signUpload } from "@/lib/cloudinary";
import { maskEmail } from "@/lib/utils";

vi.mock("server-only", () => ({}));

afterEach(() => vi.unstubAllEnvs());

describe("Cloudinary signing", () => {
  it("follows Cloudinary's rule: sorted params, &-joined, secret appended, SHA-1", () => {
    // Example from Cloudinary's documentation on authenticated API requests.
    const sig = signParams({ timestamp: 1315060510, public_id: "sample_image", eager: "w_400,h_300,c_pad|w_260,h_200,c_crop" }, "abcd");
    expect(sig).toBe(createHash("sha1").update("eager=w_400,h_300,c_pad|w_260,h_200,c_crop&public_id=sample_image&timestamp=1315060510abcd").digest("hex"));
    expect(sig).toBe("bfd09f95f331f558cbd1320e67aa8d488770583e");
  });

  it("skips empty values", () => {
    expect(signParams({ a: "1", b: "" }, "s")).toBe(signParams({ a: "1" }, "s"));
  });

  it("returns null without keys, and locks uploads to the store folder", () => {
    expect(signUpload("products")).toBeNull();
    vi.stubEnv("CLOUDINARY_CLOUD_NAME", "demo");
    vi.stubEnv("CLOUDINARY_API_KEY", "key");
    vi.stubEnv("CLOUDINARY_API_SECRET", "secret");
    const s = signUpload("products", 1_700_000_000_000)!;
    expect(s).toMatchObject({ cloudName: "demo", apiKey: "key", timestamp: 1_700_000_000, folder: "vestir-her/products" });
    expect(s).not.toHaveProperty("apiSecret");
    expect(s.signature).toBe(signParams({ folder: "vestir-her/products", timestamp: 1_700_000_000 }, "secret"));
  });

  it("only accepts images from the store's own account and folder", () => {
    vi.stubEnv("CLOUDINARY_CLOUD_NAME", "demo");
    vi.stubEnv("CLOUDINARY_API_KEY", "key");
    vi.stubEnv("CLOUDINARY_API_SECRET", "secret");
    const ok = "https://res.cloudinary.com/demo/image/upload/v1/vestir-her/products/abc.jpg";
    expect(isOwnCloudinaryAsset(ok, "vestir-her/products/abc")).toBe(true);
    expect(isOwnCloudinaryAsset("https://res.cloudinary.com/other/image/upload/v1/vestir-her/products/abc.jpg", "vestir-her/products/abc")).toBe(false);
    expect(isOwnCloudinaryAsset(ok.replace("vestir-her/", ""), "products/abc")).toBe(false);
    expect(isOwnCloudinaryAsset("https://evil.example/res.cloudinary.com/demo/image/upload/vestir-her/x.jpg", "vestir-her/x")).toBe(false);
  });
});

describe("maskEmail", () => {
  it("hides most of the local part", () => {
    expect(maskEmail("amara@example.com")).toBe("a••••@example.com");
    expect(maskEmail("jo@example.com")).toBe("j••@example.com");
    expect(maskEmail("broken")).toBe("•••");
  });
});

describe("admin navigation", () => {
  const visible = (role: string) => ADMIN_NAV.flatMap((g) => g.items).filter((i) => can(role, i.permission)).map((i) => i.href);

  it("shows staff only their day-to-day sections", () => {
    const staff = visible("STAFF");
    expect(staff).toEqual(expect.arrayContaining(["/admin", "/admin/orders", "/admin/whatsapp", "/admin/inventory", "/admin/reviews", "/admin/products"]));
    for (const hidden of ["/admin/settings", "/admin/team", "/admin/coupons", "/admin/delivery", "/admin/categories", "/admin/homepage", "/admin/activity"]) expect(staff).not.toContain(hidden);
  });

  it("keeps settings and team for the owner", () => {
    expect(visible("ADMIN")).not.toContain("/admin/settings");
    expect(visible("ADMIN")).not.toContain("/admin/team");
    expect(visible("OWNER")).toEqual(ADMIN_NAV.flatMap((g) => g.items).map((i) => i.href));
    expect(visible("CUSTOMER")).toEqual([]);
  });
});
