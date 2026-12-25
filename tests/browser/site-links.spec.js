import { verification } from "./verification.mjs";
import { test, expect } from "./site-fixture.mjs";

// One worker, so one site build.
test.describe.configure({ mode: "default" });

const { annotation } = verification({
  component: "page",
  category: "enhancements",
  states: [],
  variants: [],
  note: "Canonical section links and prerendered 404 recovery. Automated desktop/no-JS scopes only; no manual accessibility claim.",
});

test("canonical section address stays as it is", { annotation }, async ({ page }) => {
  await page.goto("spacing-and-density/#spacing-steps");
  await expect(page).toHaveURL(/\/theme\/spacing-and-density\/#spacing-steps$/);
});

test("unknown routes serve the real prerendered 404 page with /theme/ recovery links", { annotation }, async ({ page }) => {
  const response = await page.goto("nonexistent-page-d2-02/");
  expect(response?.status()).toBe(404);

  const main = page.locator("main#main");
  await expect(main).toBeVisible();
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Page not found");

  for (const [name, expectedHref] of [
    ["Home", "/theme/"],
    ["Introduction", "/theme/introduction/"],
    ["Components", "/theme/components/"],
    ["Token reference", "/theme/tokens/"],
  ]) {
    const link = main.getByRole("link", { name, exact: true });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", expectedHref);
  }
});
