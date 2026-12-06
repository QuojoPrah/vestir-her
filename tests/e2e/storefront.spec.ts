import { expect, test, type Page } from "@playwright/test";

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1280) < 1024;

test.describe("browsing", () => {
  test("shop lists dresses and filters by size via the URL", async ({ page }) => {
    await page.goto("/shop");
    await expect(page.getByRole("heading", { level: 1, name: "Shop all dresses" })).toBeVisible();
    const count = page.getByText(/^\d+ dresses?$/).first();
    await expect(count).toBeVisible();

    if (isMobile(page)) await page.getByRole("button", { name: /^Filter/ }).click();
    await page.getByRole("dialog", { name: "Filters" }).or(page.getByRole("complementary", { name: "Filters" })).getByRole("button", { name: "XS", exact: true }).click();
    await expect(page).toHaveURL(/size=xs/);
    if (isMobile(page)) await page.getByRole("button", { name: /^Show \d+/ }).click();
    await expect(page.getByRole("link", { name: /Remove filter: Size XS/ })).toBeVisible();

    await page.getByRole("link", { name: /Remove filter: Size XS/ }).click();
    await expect(page).not.toHaveURL(/size=/);
  });

  test("sorting by price puts the cheapest first", async ({ page }) => {
    await page.goto("/shop?sort=price-asc");
    const prices = await page.locator("article p.mt-2 span:first-child").allTextContents();
    const values = prices.map((p) => Number(p.replace(/[^\d.]/g, "")));
    expect(values.length).toBeGreaterThan(1);
    expect(values).toEqual([...values].sort((a, b) => a - b));
  });

  test("search finds a dress and shows an empty state for nonsense", async ({ page }) => {
    await page.goto("/shop?q=blush");
    await expect(page.getByText(/Results for/)).toBeVisible();
    await expect(page.locator("article").first()).toBeVisible();
    await page.goto("/shop?q=zzzzqqq");
    await expect(page.getByText("No dresses match")).toBeVisible();
  });

  test("category and collection pages load", async ({ page }) => {
    await page.goto("/categories/bodycon-dresses");
    await expect(page.getByRole("heading", { level: 1, name: "Bodycon Dresses" })).toBeVisible();
    await page.goto("/collections");
    await page.getByRole("link", { name: /Evening/ }).first().click();
    await expect(page).toHaveURL(/\/collections\/evening-edit/);
  });

  test("unknown product shows the not-found page and is kept out of search", async ({ page }) => {
    // With Cache Components the shell streams first, so the status is 200 and
    // Next.js adds noindex instead (see node_modules/next/dist/docs, loading.md "Status codes").
    await page.goto(`/product/not-a-real-dress-${Date.now()}`);
    await expect(page.getByText("Page not found")).toBeVisible();
    await expect(page.locator('meta[name="robots"][content="noindex"]')).toHaveCount(1);
  });
});

test.describe("buying", () => {
  test("choose a size, add to bag, change quantity and remove", async ({ page }) => {
    await page.goto("/product/blush-ruched-midi");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.getByRole("button", { name: "Add to bag" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Please choose your size" })).toBeVisible();

    const size = page.locator('input[name="size"]:not([disabled])').first();
    await size.check({ force: true });
    await page.getByRole("button", { name: "Add to bag" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Added to your bag" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Shopping bag" })).toContainText("1");

    await page.getByRole("link", { name: "View bag" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Your bag" })).toBeVisible();
    await expect(page.getByText("Subtotal (1 item)")).toBeVisible();

    await page.getByRole("button", { name: "Increase quantity" }).click();
    await expect(page.getByText("Subtotal (2 items)")).toBeVisible();

    await page.getByRole("button", { name: "Remove" }).click();
    await expect(page.getByText("Your bag is empty")).toBeVisible();
  });

  test("the bag can't be checked out yet and says so honestly", async ({ page }) => {
    await page.goto("/product/blush-ruched-midi");
    await page.locator('input[name="size"]:not([disabled])').first().check({ force: true });
    await page.getByRole("button", { name: "Add to bag" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Added" })).toBeVisible();
    await page.goto("/cart");
    await expect(page.getByRole("button", { name: /Checkout opening soon/ })).toBeDisabled();
  });
});

test.describe("wishlist", () => {
  test("guest saves a dress and sees it on the wishlist page", async ({ page }) => {
    await page.goto("/shop");
    const first = page.locator("article").first();
    const name = (await first.locator("h3").textContent())!.trim();
    await first.getByRole("button", { name: `Save ${name} to wishlist` }).click();
    await page.goto("/wishlist");
    await expect(page.getByText("Saved on this device.")).toBeVisible();
    await expect(page.getByRole("heading", { name })).toBeVisible();
  });

  test("a signed-in customer's wishlist follows them to a new device", async ({ browser, baseURL }) => {
    const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.test`;
    const password = "e2e-password-123";

    const a = await browser.newContext();
    const pa = await a.newPage();
    await pa.goto(`${baseURL}/account/register`);
    await pa.fill("#name", "E2E Shopper");
    await pa.fill("#email", email);
    await pa.fill("#password", password);
    await pa.getByRole("button", { name: "Create account" }).click();
    await expect(pa).toHaveURL(/\/account$/);

    await pa.goto(`${baseURL}/product/blush-ruched-midi`);
    const name = (await pa.getByRole("heading", { level: 1 }).textContent())!.trim();
    await pa.getByRole("button", { name: `Save ${name} to wishlist` }).click();
    await pa.goto(`${baseURL}/wishlist`);
    await expect(pa.getByText("Saved to your account.")).toBeVisible();
    await expect(pa.getByRole("heading", { name })).toBeVisible();
    await a.close();

    const b = await browser.newContext();
    const pb = await b.newPage();
    await pb.goto(`${baseURL}/account/login?next=/wishlist`);
    await pb.fill("#email", email);
    await pb.fill("#password", password);
    await pb.getByRole("button", { name: "Sign in" }).click();
    await expect(pb).toHaveURL(/\/wishlist$/);
    await expect(pb.getByRole("heading", { name })).toBeVisible();
    await b.close();
  });
});
