import { expect, test as setup } from "@playwright/test";

export const TEAM = {
  owner: { email: process.env.E2E_OWNER_EMAIL ?? "owner@example.test", file: "playwright/.auth/owner.json" },
  staff: { email: process.env.E2E_STAFF_EMAIL ?? "staff@example.test", file: "playwright/.auth/staff.json" },
};
const password = process.env.E2E_TEAM_PASSWORD ?? "dev-password-123";

setup("sign in as customer", async ({ page }) => {
  await page.goto("/account/login");
  await page.fill("#email", process.env.E2E_CUSTOMER_EMAIL ?? "cust@example.test");
  await page.fill("#password", process.env.E2E_CUSTOMER_PASSWORD ?? "customer-pass-123");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/account$/);
  await page.context().storageState({ path: "playwright/.auth/customer.json" });
});

for (const [role, account] of Object.entries(TEAM)) {
  setup(`sign in as ${role}`, async ({ page }) => {
    await page.goto("/account/login?next=/admin");
    await page.fill("#email", account.email);
    await page.fill("#password", password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
    await page.context().storageState({ path: account.file });
  });
}
