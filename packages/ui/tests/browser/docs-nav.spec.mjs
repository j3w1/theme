import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  canvas: "rgb(0, 0, 0)",
  line: "rgb(72, 43, 43)",
  text: "rgb(233, 148, 153)",
  bright: "rgb(255, 162, 167)",
  heading: "rgb(244, 238, 238)",
  active: "rgb(229, 57, 53)",
  focus: "rgb(229, 57, 53)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/docs-nav.ts").then(() => undefined));
  const root = page.locator("#docs-nav-fixture");
  await expect(root.locator("#dn-search button.j3-docs-search-trigger")).toBeVisible();
  return root;
};

test("J3DocsSearch, J3VersionSwitch and J3PageActions match v5 styles, keyboard journeys and container overflow", verification({
  component: "j3docssearch,j3versionswitch,j3pageactions",
  category: "keyboard",
  states: ["rest", "open", "markdown-open", "overflow-menu", "focus-visible"],
  variants: ["default", "narrow-container"],
  note: "Chromium computed styles, J3DocsSearch Ctrl+K/Cmd+K/Enter/Escape command-palette journey and focus return, J3VersionSwitch ArrowDown/Escape focus restore and selection, J3PageActions toggle aria-pressed and link focus rings, plus @container page-actions (max-width: 540px) hiding extra links into the More menu with keyboard open/roving/Escape focus return.",
}), async ({ page }) => {
  const root = await fixture(page);

  // J3DocsSearch trigger styles and keyboard palette open/select/close (Tab+Enter, Ctrl+K, Meta+K).
  const searchTrigger = root.locator("#dn-search > button.j3-docs-search-trigger");
  await expect(searchTrigger).toHaveCSS("height", "24px");
  await expect(searchTrigger).toHaveCSS("width", "220px");
  await expect(searchTrigger.locator(".j3-docs-search-kbd")).toHaveText("Ctrl K");
  // Without its variable the icon uses v5 text rose on its own, and the label's colour in a row.
  const searchIcon = searchTrigger.locator('[data-j3-cmp="J3Icon"]').first();
  const inkOf = (locator) => locator.evaluate((el) => getComputedStyle(el).color);
  const tokenText = await root.evaluate((el) => {
    const probe = el.querySelector("#dn-search").appendChild(document.createElement("i"));
    probe.style.color = "var(--color-v5-rose)";
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  });
  await expect(searchIcon).toHaveCSS("color", tokenText);
  await searchTrigger.evaluate((el) => el.setAttribute("data-j3-in-row", ""));
  await expect.poll(async () => (await inkOf(searchIcon)) === (await inkOf(searchTrigger))).toBe(true);
  await searchTrigger.evaluate((el) => el.style.setProperty("--j3-docs-search-icon-color", "var(--color-v5-active)"));
  await expect(searchIcon).toHaveCSS("color", V5.active);
  await searchTrigger.evaluate((el) => { el.style.removeProperty("--j3-docs-search-icon-color"); el.removeAttribute("data-j3-in-row"); });

  await page.evaluate(() => {
    const anchor = document.body.insertBefore(document.createElement("span"), document.body.firstChild);
    anchor.tabIndex = -1;
    anchor.focus();
    anchor.remove();
  });
  await page.keyboard.press("Tab");
  await expect(searchTrigger).toBeFocused();
  await expect(searchTrigger).toHaveCSS("outline-style", "solid");
  await expect(searchTrigger).toHaveCSS("outline-color", V5.focus);
  await expect(searchTrigger).toHaveCSS("outline-offset", "2px");

  await page.keyboard.press("Enter");
  const paletteInput = page.locator("input.j3-command-palette-input");
  await expect(paletteInput).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(paletteInput).toBeHidden();
  await expect(searchTrigger).toBeFocused();

  // Ctrl+K from body opens palette and Escape restores focus to trigger.
  await page.evaluate(() => (document.activeElement instanceof HTMLElement ? document.activeElement.blur() : undefined));
  await page.keyboard.press("Control+k");
  await expect(paletteInput).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(paletteInput).toBeHidden();
  await expect(searchTrigger).toBeFocused();

  // Cmd+K (Meta+k) from a focused control opens palette and Escape returns focus to that control.
  const wideToggle = root.locator("#dn-actions-wide button.j3-page-actions-toggle");
  await wideToggle.focus();
  await page.keyboard.press("Meta+k");
  await expect(paletteInput).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(paletteInput).toBeHidden();
  await expect(wideToggle).toBeFocused();

  await searchTrigger.click();
  await expect(paletteInput).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(root.locator("#search-selected")).toHaveText("Tokens");
  await expect(paletteInput).toBeHidden();

  // J3VersionSwitch compact chip styles, Escape focus restore, and keyboard menu selection.
  const versionRoot = root.locator("#dn-version");
  await expect(versionRoot).toHaveCSS("border-top-width", "1px");
  await expect(versionRoot).toHaveCSS("border-top-color", V5.line);
  await expect(versionRoot).toHaveCSS("color", V5.bright);
  await expect(versionRoot).toHaveCSS("font-size", "11px");

  const versionTrigger = versionRoot.locator(".j3-popover-trigger > button.j3-button");
  await versionTrigger.focus();
  await page.keyboard.press("ArrowDown");
  const firstOption = versionRoot.locator('[role="menuitem"]').first();
  await expect(firstOption).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(versionRoot.locator('[role="menuitem"]')).toHaveCount(0);
  await expect(versionTrigger).toBeFocused();

  await page.keyboard.press("ArrowDown");
  await expect(firstOption).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(root.locator("#version-selected")).toHaveText("previous:2.2 · archive");
  await expect(versionTrigger).toBeFocused();

  // J3PageActions wide layout styles and Markdown toggle.
  const wide = root.locator("#dn-actions-wide");
  const wideEdit = wide.locator("a.j3-page-actions-edit");
  const widePlay = wide.locator("a.j3-page-actions-playground");
  await expect(wideToggle).toHaveCSS("height", "24px");
  await expect(wideToggle).toHaveCSS("border-top-color", V5.line);
  await expect(wideToggle).toHaveCSS("background-color", V5.canvas);
  await expect(wideToggle).toHaveCSS("color", V5.text);
  await expect(wide.locator(".j3-page-actions-copy > .j3-button")).toHaveCSS("color", V5.text);
  await expect(wideEdit).toHaveCSS("color", V5.text);
  await expect(widePlay).toHaveCSS("color", V5.text);
  await expect(wideEdit).toBeVisible();
  await expect(widePlay).toBeVisible();
  await expect(wide.locator(".j3-page-actions-more")).toBeHidden();

  await wideToggle.click();
  await expect(wideToggle).toHaveAttribute("aria-pressed", "true");
  await expect(wideToggle).toHaveText("View page");
  await expect(wideToggle).toHaveCSS("border-top-color", V5.active);
  await expect(wideToggle).toHaveCSS("color", V5.heading);
  await expect(root.locator("#page-toggle-log")).toHaveText("[true]");

  // Markdown open initial state.
  const mdOpen = root.locator("#dn-actions-markdown button.j3-page-actions-toggle");
  await expect(mdOpen).toHaveAttribute("aria-pressed", "true");
  await expect(mdOpen).toHaveText("View page");

  // Narrow @container page-actions (max-width: 540px) hides extra links into More menu with keyboard open/roving/Escape.
  const narrow = root.locator("#dn-actions-narrow");
  await expect(narrow.locator("a.j3-page-actions-edit")).toBeHidden();
  await expect(narrow.locator("a.j3-page-actions-playground")).toBeHidden();
  const moreBtn = narrow.locator("button.j3-page-actions-more-btn");
  await expect(moreBtn).toBeVisible();
  await expect(moreBtn).toHaveCSS("width", "24px");
  await expect(moreBtn).toHaveCSS("height", "24px");
  await moreBtn.focus();
  await page.keyboard.press("Enter");
  const moreItems = narrow.locator('[role="menuitem"]');
  await expect(moreItems).toHaveCount(2);
  await expect(moreItems.first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(moreItems.nth(1)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(moreItems).toHaveCount(0);
  await expect(moreBtn).toBeFocused();
});

test("C6-03 docs-nav components have zero horizontal overflow at 1440 px and 412 px and hydrate SSR cleanly", verification({
  component: "j3docssearch,j3versionswitch,j3pageactions",
  category: "reflow",
  states: ["desktop-1440", "mobile-412", "ssr-hydrate"],
  variants: ["default", "coarse-pointer"],
  note: "Chromium 1440 px and 412 px reflow with zero horizontal overflow, coarse-pointer short labels on J3PageActions, and SSR hydration with zero console/page errors or warnings.",
}), async ({ browser }) => {
  // Desktop 1440 + mobile 412 fine pointer overflow checks.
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

  // Coarse pointer short labels on mobile 412.
  const touchContext = await browser.newContext({ hasTouch: true, viewport: { width: 412, height: 900 } });
  const touchPage = await touchContext.newPage();
  try {
    const root = await fixture(touchPage);
    await expect(root.locator("#dn-actions-wide .j3-page-actions-copy button.j3-button")).toContainText("Copy Markdown");
    await expect(root.locator("#dn-actions-wide button.j3-page-actions-toggle")).toHaveText("Read Markdown");
    await expect(root.locator("#dn-actions-wide a.j3-page-actions-playground")).toHaveText("Playground");
    const overflow = await touchPage.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, "zero horizontal overflow on 412 px coarse pointer").toBeLessThanOrEqual(0);
  } finally {
    await touchContext.close();
  }

  // SSR hydration check.
  const ssrContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const ssrPage = await ssrContext.newPage();
  const issues = [];
  ssrPage.on("pageerror", (error) => issues.push(error.message));
  ssrPage.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") issues.push(`${msg.type()}: ${msg.text()}`);
  });
  try {
    await ssrPage.goto("/tests/browser/harness.html");
    await ssrPage.evaluate(() => import("/tests/browser/docs-nav-ssr.ts").then(() => undefined));
    const pre = await ssrPage.evaluate(() => window.ssrHtml);
    expect(pre).toContain('data-j3-cmp="J3DocsSearch"');
    expect(pre).toContain('data-j3-cmp="J3VersionSwitch"');
    expect(pre).toContain('data-j3-cmp="J3PageActions"');
    await ssrPage.evaluate(() => window.hydrate());
    expect(await ssrPage.evaluate(() => window.ssrHydrated)).toBe(true);
    await ssrPage.locator("#ssr-dn-actions button.j3-page-actions-toggle").click();
    await expect(ssrPage.locator("#ssr-dn-actions button.j3-page-actions-toggle")).toHaveAttribute("aria-pressed", "true");
    expect(issues).toEqual([]);
  } finally {
    await ssrContext.close();
  }
});

test("J3DocsSearch: the button's name holds what it shows", verification({
  component: "j3docssearch", category: "axe", states: ["rest"], variants: ["default"], note: "axe-core label-content-name-mismatch.",
}), async ({ page }) => {
  await fixture(page);
  const scan = await new AxeBuilder({ page }).include("#dn-search").withRules(["label-content-name-mismatch"]).analyze();
  expect(scan.violations.map((v) => v.id)).toEqual([]);
  expect(scan.passes.map((v) => v.id)).toEqual(["label-content-name-mismatch"]);
});

test("reduced motion also reaches pseudo-elements", verification({
  component: "j3provider", category: "motion", states: ["rest"], variants: ["reduced-motion"],
  note: "Computed transition of ::before and ::after inside J3Provider, by the system setting and by the provider's own.",
}), async ({ page }) => {
  await fixture(page);
  const longest = (own) => page.locator(".j3-provider").first().evaluate((el, own) => {
    const before = el.getAttribute("data-j3-motion");
    if (own) el.setAttribute("data-j3-motion", "reduce"); else el.removeAttribute("data-j3-motion");
    const probe = el.appendChild(document.createElement("i"));
    const css = document.head.appendChild(document.createElement("style"));
    css.textContent = ".rm-probe::before, .rm-probe::after { content: ''; transition: opacity 200ms; }";
    probe.className = "rm-probe";
    const out = ["::before", "::after"].map((pseudo) => parseFloat(getComputedStyle(probe, pseudo).transitionDuration));
    probe.remove(); css.remove();
    if (before === null) el.removeAttribute("data-j3-motion"); else el.setAttribute("data-j3-motion", before);
    return Math.max(...out);
  }, own);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  expect(await longest(false)).toBe(0.2);
  expect(await longest(true)).toBeLessThanOrEqual(0.0001);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await longest(false)).toBeLessThanOrEqual(0.0001);
});
