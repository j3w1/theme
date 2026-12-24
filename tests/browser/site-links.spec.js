import { verification } from "./verification.mjs";
import { test, expect } from "./site-fixture.mjs";

// One worker, so one site build.
test.describe.configure({ mode: "default" });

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

  await page.goto("reference/decisions/?ref=old#d-decisions--d-024");
  await expect(page).toHaveURL(/\/theme\/changelog\/\?ref=old#releases$/);
  await expect(page.locator("main#main h1")).toHaveText("Changelog");
  await expect(page.locator("#releases")).toBeVisible();

  await page.goto("reference/?profile=default#t-color-text-default");
  await expect(page).toHaveURL(/\/theme\/tokens\/\?profile=default#token-groups$/);
  await expect(page.locator("main#main h1")).toHaveText("Token reference");
  await expect(page.locator("#token-groups")).toBeVisible();

  await page.goto("reference/?from=old#s-stress");
  await expect(page).toHaveURL(/\/theme\/checklist\/\?from=old#visual-and-motion$/);
  await expect(page.locator("main#main h1")).toHaveText("Checklist");
  await expect(page.locator("#visual-and-motion")).toBeVisible();

  await page.goto("reference/?from=hub#button-states");
  await expect(page).toHaveURL(/\/theme\/components\/j3button\/\?from=hub#states$/);
  await expect(page.locator("main#main h1")).toHaveText("J3Button");
  await expect(page.locator("#states")).toBeVisible();
});

test("legacy 4.x component slugs redirect to landed v5 components or fall back to /components/", { annotation }, async ({ page }, info) => {
  test.skip(info.project.name === "nojs", "Query and hash preservation on redirect requires JavaScript; meta refresh is covered above.");

  await page.goto("components/button/?q=1#do-and-dont");
  await expect(page).toHaveURL(/\/theme\/components\/j3button\/\?q=1#usage$/);
  await expect(page.locator("main#main h1")).toHaveText("J3Button");
  await expect(page.locator("#usage")).toBeVisible();

  await page.goto("components/button/?q=1#button-states");
  await expect(page).toHaveURL(/\/theme\/components\/j3button\/\?q=1#states$/);
  await expect(page.locator("main#main h1")).toHaveText("J3Button");
  await expect(page.locator("#states")).toBeVisible();

  // Already-retired 4.x component slugs still redirect to landed v5 components
  for (const [slug, targetId, heading] of [
    ["field", "j3field", "J3Field"],
    ["fieldset", "j3fieldset", "J3Fieldset"],
    ["kbd", "j3kbd", "J3Kbd"],
    ["loading-indicator", "j3loadingindicator", "J3LoadingIndicator"],
    ["switch", "j3switch", "J3Switch"],
  ]) {
    await page.goto(`components/${slug}/?from=legacy`);
    await expect(page).toHaveURL(new RegExp(`/theme/components/${targetId}/\\?from=legacy$`));
    await expect(page.locator("main#main h1")).toHaveText(heading);
  }

  // Non-v5 retired 4.x slug falls back cleanly to /components/
  await page.goto("components/i3-window-frame/?q=1");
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

  for (const [alias, expectedId] of [
    ["tools", "cat-developer-tools"],
    ["editors-and-tools", "cat-developer-tools"],
    ["data", "cat-data-display"],
    ["data-display", "cat-data-display"],
  ]) {
    await page.goto(`components/?from=bookmark#${alias}`);
    await expect(page).toHaveURL(new RegExp(`/theme/components/\\?from=bookmark#${expectedId}$`));
    await expect(page.locator(`#${expectedId}`)).toBeFocused();
  }

  // Normal canonical #scale on /spacing-and-density/ remains untouched.
  await page.goto("spacing-and-density/#scale");
  await expect(page).toHaveURL(/\/theme\/spacing-and-density\/#scale$/);
});

test("unknown routes serve the real prerendered 404 page with /theme/ recovery links and do not trigger legacy hash redirects", { annotation }, async ({ page }, info) => {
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

  // Regression a2.6: a 404 URL carrying a legacy hash must stay on the 404 recovery screen
  const hashResponse = await page.goto("nonexistent-page-d2-02/?from=old#c-button");
  expect(hashResponse?.status()).toBe(404);
  if (info.project.name !== "nojs") {
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  }
  await expect(page).toHaveURL(/\/theme\/nonexistent-page-d2-02\/\?from=old#c-button$/);
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Page not found");
});
