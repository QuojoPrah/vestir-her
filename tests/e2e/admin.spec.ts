import { expect, test, type Page } from "@playwright/test";

const OWNER = "playwright/.auth/owner.json";
const STAFF = "playwright/.auth/staff.json";
const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1280) < 1024;

test.describe("admin access", () => {
  test("signed-out visitors are sent to sign in", async ({ page }) => {
    await page.goto("/admin/orders");
    await expect(page).toHaveURL(/\/account\/login\?next=%2Fadmin/);
  });

  test.describe("customers", () => {
    test.use({ storageState: "playwright/.auth/customer.json" });
    test("can't open the dashboard", async ({ page, baseURL }) => {
      await page.goto("/admin");
      await expect(page).toHaveURL(`${baseURL}/`);
    });
  });
});

test.describe("staff", () => {
  test.use({ storageState: STAFF });

  test("sees only day-to-day sections and can't open owner pages", async ({ page }) => {
    await page.goto("/admin");
    if (isMobile(page)) await page.getByRole("button", { name: "Open admin menu" }).click();
    const nav = page.getByRole("navigation", { name: "Admin" }).last();
    await expect(nav.getByRole("link", { name: "Orders" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Inventory" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Settings" })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Team" })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Coupons" })).toHaveCount(0);

    for (const path of ["/admin/settings", "/admin/team", "/admin/products/new", "/admin/coupons"]) {
      await page.goto(path);
      await expect(page).not.toHaveURL(new RegExp(`${path}$`));
    }
  });

  test("can view a product but not change it", async ({ page }) => {
    await page.goto("/admin/products");
    await expect(page.getByRole("link", { name: "Add product" })).toHaveCount(0);
    await page.locator("table a", { hasText: /\w/ }).first().click();
    await expect(page.getByText("You can view products but not change them.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save product" })).toBeDisabled();
  });
});

test.describe("owner", () => {
  test.use({ storageState: OWNER });

  test("creates a product, publishes it, stocks it and deletes it", async ({ page }) => {
    test.skip(isMobile(page), "full catalogue flow runs on desktop");
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    const name = `E2E Dress ${id}`;
    const slug = `e2e-dress-${id}`;

    await page.goto("/admin/products/new");
    await page.fill("#name", name);
    await expect(page.locator("#slug")).toHaveValue(slug);
    await page.fill("#sku", `E2E-${id.toUpperCase()}`);
    await page.fill("#description", "A dress created by the end-to-end tests. It is deleted at the end.");
    await page.fill("#price", "380");

    // Publishing with no sizes is refused by the server, and what was typed is kept.
    await page.selectOption("#status", "ACTIVE");
    await page.getByRole("button", { name: "Create product" }).click();
    await expect(page.getByText("A published product needs at least one active size/colour.")).toBeVisible();
    await expect(page.locator("#name")).toHaveValue(name);

    await page.getByRole("checkbox", { name: "M", exact: true }).check();
    await page.getByRole("checkbox", { name: "L", exact: true }).check();
    await page.locator("fieldset", { hasText: "Colours" }).getByRole("checkbox").first().check();
    await page.getByRole("button", { name: /Add 2 combinations/ }).click();
    await page.getByLabel("Row 1 opening stock").fill("3");
    await page.getByRole("button", { name: "Create product" }).click();

    await expect(page.getByText("Product created.")).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/products\/[\w]+\?created=1/);
    await expect(page.getByText("3 on hand")).toBeVisible();

    // The shop shows it straight away.
    await page.goto(`/product/${slug}`);
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();

    // Stock change through the inventory page, with history.
    await page.goto(`/admin/inventory?q=${encodeURIComponent(`E2E-${id.toUpperCase()}`)}`);
    await page.getByRole("link", { name: "Adjust" }).first().click();
    await page.getByLabel(/Remove/).check();
    await page.fill("#quantity", "1");
    await page.getByRole("button", { name: "Record change" }).click();
    await expect(page.locator("#note-error")).toHaveText(/Say why stock is being removed/);
    await page.getByLabel(/Received stock/).check();
    await page.fill("#quantity", "2");
    await page.fill("#note", "E2E delivery");
    await page.getByRole("button", { name: "Record change" }).click();
    await expect(page.getByRole("status").filter({ hasText: /now has \d+ on hand/ })).toBeVisible();
    await expect(page.getByRole("cell", { name: "E2E delivery" })).toBeVisible();

    // Delete it again.
    await page.goto(`/admin/products?q=${encodeURIComponent(name)}`);
    await page.getByRole("link", { name }).click();
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Delete product" }).click();
    await expect(page).toHaveURL(/\/admin\/products\?deleted=1/);
    const res = await page.goto(`/product/${slug}`);
    expect(res?.status() === 404 || (await page.locator('meta[name="robots"][content*="noindex"]').count()) > 0).toBe(true);
  });

  test("validation messages appear next to the field", async ({ page }) => {
    await page.goto("/admin/coupons/new");
    await page.fill("#code", "x");
    await page.fill("#value", "10");
    await page.getByRole("button", { name: "Create coupon" }).click();
    await expect(page.getByText("Please check the highlighted fields.")).toBeVisible();
    await expect(page.locator("#code-error")).toBeVisible();
    await expect(page.locator("#code")).toHaveValue("x"); // what was typed is kept

    await page.fill("#code", `E2E${Date.now()}`);
    await page.fill("#value", "250");
    await page.getByRole("button", { name: "Create coupon" }).click();
    await expect(page.locator("#value-error")).toHaveText(/whole percentage from 1 to 100/);
  });

  test("can't change their own role", async ({ page }) => {
    await page.goto("/admin/team");
    await page.fill("#email", process.env.E2E_OWNER_EMAIL ?? "owner@example.test");
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Change role" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "You can't change your own role." })).toBeVisible();
  });

  test("the admin menu works on a phone", async ({ page }) => {
    test.skip(!isMobile(page), "mobile only");
    await page.goto("/admin");
    await page.getByRole("button", { name: "Open admin menu" }).click();
    const menu = page.getByRole("dialog", { name: "Admin menu" });
    await menu.getByRole("link", { name: "Settings" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
    await expect(menu).toHaveCount(0);
  });
});
