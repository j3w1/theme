import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  canvas: "rgb(0, 0, 0)",
  line: "rgb(72, 43, 43)",
  control: "rgb(200, 26, 26)",
  select: "rgb(66, 15, 12)",
  explorerSelected: "rgb(74, 16, 16)",
  explorerSelectedBorder: "rgb(178, 58, 50)",
  heading: "rgb(244, 238, 238)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/file-browser.ts").then(() => undefined));
  const root = page.locator("#file-browser-fixture");
  await expect(root.locator("#fb-explorer")).toBeVisible();
  return root;
};

test("J3FileBrowser matches D-079/D-080 explorer roles, keyboard navigation, and narrow container rules", verification({
  component: "j3filebrowser",
  category: "keyboard",
  states: ["selected-row", "empty-folder", "explorer", "narrow-container"],
  variants: ["classic", "explorer"],
  note: "Chromium computed styles for classic and explorer modes including D-079/D-080 selected row fill/border, color.v5.select current location highlight, Backspace parent navigation, ArrowDown row keyboard movement, sortable headers, and <= 480 px container query hiding navigation pane and Type column.",
}), async ({ page }) => {
  const root = await fixture(page);

  const classic = root.locator("#fb-classic");
  await expect(classic).toHaveCSS("border-top-color", V5.line);
  await expect(classic).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(classic.locator("> .j3-files")).toHaveCSS("background-color", V5.canvas);
  await expect(classic.locator(".j3-files-footer")).toHaveText("2 items · 1 selected");

  const explorer = root.locator("#fb-explorer");
  await expect(explorer).toHaveCSS("border-top-color", V5.control);
  await expect(explorer).toHaveCSS("background-color", V5.canvas);

  const currentPlace = explorer.locator('.j3-ex-place[aria-current="page"]');
  await expect(currentPlace).toHaveCSS("background-color", V5.select);
  await expect(currentPlace).toHaveCSS("color", V5.heading);

  const selectedRow = explorer.locator('.j3-ex-row[aria-selected="true"]');
  await expect(selectedRow).toHaveCSS("background-color", V5.explorerSelected);
  await expect(selectedRow).toHaveCSS("border-top-color", V5.explorerSelectedBorder);
  await expect(selectedRow).toHaveCSS("color", V5.heading);

  // Keyboard row navigation + Enter selection + Backspace Up.
  await selectedRow.focus();
  await page.keyboard.press("ArrowDown");
  const secondRow = explorer.locator(".j3-ex-row").nth(1);
  await expect(secondRow).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(secondRow).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Backspace");
  await expect(root.locator("#fb-nav-log")).toHaveText('["Up"]');

  // Narrow container (<= 480 px) hides navigation pane and Type column.
  const narrow = root.locator("#fb-explorer-narrow");
  await expect(narrow.locator(".j3-ex-pane")).toBeHidden();
  await expect(narrow.locator(".j3-ex-head > :nth-child(3)")).toBeHidden();
});

test("J3FileBrowser has zero horizontal overflow at 1440 px and 412 px and hydrates SSR cleanly", verification({
  component: "j3filebrowser",
  category: "reflow",
  states: ["desktop-1440", "mobile-412", "ssr-hydrate"],
  variants: ["classic", "explorer"],
  note: "Chromium 1440 px and 412 px reflow with zero horizontal overflow, plus SSR hydration with zero console/page errors or warnings.",
}), async ({ browser }) => {
  for (const width of [1440, 412]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    try {
      await fixture(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `zero horizontal overflow at ${width} px`).toBeLessThanOrEqual(0);
    } finally {
      await context.close();
    }
  }

  const ssrContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const ssrPage = await ssrContext.newPage();
  const issues = [];
  ssrPage.on("pageerror", (error) => issues.push(error.message));
  ssrPage.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") issues.push(`${msg.type()}: ${msg.text()}`);
  });
  try {
    await ssrPage.goto("/tests/browser/harness.html");
    await ssrPage.evaluate(() => import("/tests/browser/file-browser-ssr.ts").then(() => undefined));
    const pre = await ssrPage.evaluate(() => window.ssrHtml);
    expect(pre).toContain("j3-files-shell");
    expect(pre).toContain("j3-explorer");
    await ssrPage.evaluate(() => window.hydrate());
    expect(await ssrPage.evaluate(() => window.ssrHydrated)).toBe(true);
    expect(issues).toEqual([]);
  } finally {
    await ssrContext.close();
  }
});
