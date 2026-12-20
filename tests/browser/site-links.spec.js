import { verification } from "./verification.mjs";
import { test, expect } from "./evidence-fixture.mjs";

const { annotation } = verification({
  component: "page",
  category: "enhancements",
  states: [],
  variants: [],
  note: "Generated redirect pages, legacy 4.x hub hash translation, v1.38 section aliases with query preservation and focus restoration, and prerendered 404 recovery. Automated desktop/narrow/no-JS scopes only; no manual accessibility claim.",
});

test("legacy reference and port redirect pages land on canonical routes with query and hash preserved", { annotation }, async ({ page }, info) => {
  if (info.project.name === "nojs") {
    await page.goto("reference/");
    await expect(page).toHaveURL(/\/theme\/introduction\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Introduction");
    return;
  }

  await page.goto("reference/?from=bookmark#c-button--keyboard-and-accessibility");
  await expect(page).toHaveURL(/\/theme\/components\/j3button\/\?from=bookmark#accessibility$/);
  await expect(page.locator("main#main h1")).toHaveText("J3Button");

  await page.goto("ports/windows/?tab=terminal#install");
  await expect(page).toHaveURL(/\/theme\/app-themes\/windows\/\?tab=terminal#install$/);
  await expect(page.locator("main#main h1")).toHaveText("Windows");

  await page.goto("reference/decisions/?ref=old#d-024");
  await expect(page).toHaveURL(/\/theme\/changelog\/\?ref=old#d-024$/);
  await expect(page.locator("main#main h1")).toHaveText("Changelog");
});

test("legacy 4.x component slugs redirect to landed v5 components or fall back to /components/", { annotation }, async ({ page }, info) => {
  test.skip(info.project.name === "nojs", "Query and hash preservation on redirect requires JavaScript; meta refresh is covered above.");

  await page.goto("components/button/?q=1#do-and-dont");
  await expect(page).toHaveURL(/\/theme\/components\/j3button\/\?q=1#usage$/);
  await expect(page.locator("main#main h1")).toHaveText("J3Button");

  await page.goto("components/text-field/?q=1");
  await expect(page).toHaveURL(/\/theme\/components\/\?q=1$/);
  await expect(page.locator("main#main h1")).toHaveText("Components");
});

test("client-side legacy hash translation rewrites same-page v1.38 aliases, preserves query, and focuses the target", { annotation }, async ({ page }, info) => {
  test.skip(info.project.name === "nojs", "Client-side hash translation requires JavaScript.");

  await page.goto("components/j3button/?mode=compact#keyboard-and-accessibility");
  await expect(page).toHaveURL(/\/theme\/components\/j3button\/\?mode=compact#accessibility$/);
  await expect(page.locator("#accessibility")).toBeFocused();

  await page.goto("type/?view=all#scale");
  await expect(page).toHaveURL(/\/theme\/type\/\?view=all#type-scale$/);
  await expect(page.locator("#type-scale")).toBeFocused();

  await page.goto("components/?view=grid#cat-data");
  await expect(page).toHaveURL(/\/theme\/components\/\?view=grid#cat-data-display$/);
  await expect(page.locator("#cat-data-display")).toBeFocused();

  // Normal canonical #scale on /spacing-and-density/ remains untouched.
  await page.goto("spacing-and-density/#scale");
  await expect(page).toHaveURL(/\/theme\/spacing-and-density\/#scale$/);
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
