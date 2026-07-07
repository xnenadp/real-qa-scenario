const { test, expect } = require("@playwright/test");

// Unique names per run so assertions never match leftovers from previous runs.
const uniqueName = (base) => `${base}-${Date.now()}`;

test.describe("user management", () => {
  test("add user", async ({ page }) => {
    const name = uniqueName("Marko");

    // 1. Open the page
    await page.goto("/");

    // 2. Enter a name
    await page.fill("input", name);

    // 3. Click the button
    await page.click("button");

    // 4. Verify the result
    await expect(page.locator("li", { hasText: name })).toBeVisible();
  });

  test("empty input is rejected", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toContainText("Users");

    const countBefore = await page.locator("li").count();
    await page.click("button");

    await expect(page.locator(".error")).toContainText("Name is required");
    await expect(page.locator("li")).toHaveCount(countBefore);
  });

  test("users are persisted across a page reload", async ({ page }) => {
    const name = uniqueName("Ana");

    await page.goto("/");
    await page.fill("input", name);
    await page.click("button");
    await expect(page.locator("li", { hasText: name })).toBeVisible();

    // The user must come back from the database, not just from React state.
    await page.reload();
    await expect(page.locator("li", { hasText: name })).toBeVisible();
  });
});
