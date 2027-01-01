import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  focus: "rgb(229, 57, 53)",
  green: "rgb(130, 217, 160)",
  danger: "rgb(240, 113, 120)",
  heading: "rgb(244, 238, 238)",
  rose: "rgb(196, 187, 187)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/docs-kit.ts").then(() => undefined));
  const root = page.locator("#docs-kit-fixture");
  await expect(root.locator("#dk-outline a.j3-docs-outline-link").first()).toBeVisible();
  return root;
};

test("J3Callout keeps the reading width of J3Prose and fills a narrower place", verification({
  component: "j3callout",
  category: "appearance",
  states: ["tip"],
  variants: ["container-1000", "container-300"],
  note: "Chromium layout widths against a J3Prose with the same text size in the same container (A499).",
}), async ({ page }) => {
  const root = await fixture(page);
  const place = root.locator("#dk-callouts");
  const widthOf = (id) => root.locator(id).evaluate((el) => el.getBoundingClientRect().width);
  for (const width of [1000, 300]) {
    await place.evaluate((el, value) => { el.style.width = `${value}px`; }, width);
    const callout = await widthOf("#dk-callout-tip");
    expect(callout).toBeCloseTo(await widthOf("#dk-callout-prose"), 1);
    if (width === 300) expect(callout).toBe(300);
    else expect(callout).toBeLessThan(700);
  }
});

test("C6-02 docs-kit base components render v5 styles, keyboard focus rings, and zero horizontal overflow", verification({
  component: "j3docslayout,j3docsoutline,j3pager,j3apitable,j3dosanddonts,j3callout",
  category: "keyboard",
  states: ["default", "active-section", "tip", "error", "focus-visible", "hover"],
  variants: ["desktop-1440", "narrow-412"],
  note: "Chromium computed colours, J3DocsOutline keyboard Tab/Enter/click navigation, focus ring, plain links with heading-white active and hover text, J3Pager link focus ring, J3ApiTable desktop 3-col grid vs 412 phone card stacking, J3DosAndDonts tone colours, J3Callout tip/error tones, and zero horizontal overflow at both 1440 and 412.",
}), async ({ page }) => {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: viewport.width <= 600 ? 412 : 1440, height: viewport.height });
  const root = await fixture(page);

  // Zero horizontal overflow at current viewport (1440 on desktop project, 412 on narrow project).
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  // J3DocsOutline keyboard focus ring and click navigation.
  const firstOutlineLink = root.locator("#dk-outline a.j3-docs-outline-link").first();
  const thirdOutlineLink = root.locator("#dk-outline a.j3-docs-outline-link").nth(2);
  await page.evaluate(() => {
    const anchor = document.body.insertBefore(document.createElement("span"), document.body.firstChild);
    anchor.tabIndex = -1;
    anchor.focus();
    anchor.remove();
  });
  await page.keyboard.press("Tab");
  await expect(firstOutlineLink).toBeFocused();
  await expect(firstOutlineLink).toHaveCSS("outline-style", "solid");
  await expect(firstOutlineLink).toHaveCSS("outline-color", V5.focus);
  await expect(firstOutlineLink).toHaveCSS("outline-offset", "2px");

  // Plain rail links (A240): rose at rest, heading white when active or hovered, never underlined, filling the row.
  const secondOutlineLink = root.locator("#dk-outline a.j3-docs-outline-link").nth(1);
  await expect(firstOutlineLink).toHaveAttribute("aria-current", "location");
  await expect(firstOutlineLink).toHaveCSS("color", V5.heading);
  await expect(secondOutlineLink).toHaveCSS("color", V5.rose);
  for (const link of [firstOutlineLink, secondOutlineLink]) {
    await expect(link).toHaveCSS("background-image", "none");
    await expect(link).toHaveCSS("text-decoration-line", "none");
    expect(await link.evaluate((el) => el.parentElement.getBoundingClientRect().right - el.getBoundingClientRect().right)).toBe(0);
  }
  if (await page.evaluate(() => matchMedia("(hover: hover)").matches)) {
    await secondOutlineLink.hover();
    await expect(secondOutlineLink).toHaveCSS("color", V5.heading);
    await expect(secondOutlineLink).toHaveCSS("background-image", "none");
  }

  // Enter follows the focused section link.
  await page.keyboard.press("Tab");
  await expect(secondOutlineLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(root.locator("#dk-last-nav")).toHaveText("examples");

  await thirdOutlineLink.click();
  await expect(root.locator("#dk-last-nav")).toHaveText("api");
  await expect(thirdOutlineLink).toHaveAttribute("aria-current", "location");

  // J3DosAndDonts green/danger heading colours.
  await expect(root.locator(".j3-dos-and-donts-do .j3-dos-and-donts-heading")).toHaveCSS("color", V5.green);
  await expect(root.locator(".j3-dos-and-donts-dont .j3-dos-and-donts-heading")).toHaveCSS("color", V5.danger);

  // J3Callout tip/error heading colours.
  await expect(root.locator("#dk-callout-tip .j3-callout-title")).toHaveCSS("color", V5.green);
  await expect(root.locator("#dk-callout-error .j3-callout-title")).toHaveCSS("color", V5.danger);

  // J3ApiTable stacks cleanly on <=600 px viewports and renders 3-col header on desktop.
  const width = page.viewportSize()?.width ?? 1440;
  await expect(root.locator(".j3-api-table-name").first()).toHaveCSS("min-height", "0px");
  if (width <= 600) {
    await expect(root.locator(".j3-api-table-head")).toBeHidden();
    const name = root.locator(".j3-api-table-name").first();
    await expect(name).toHaveCSS("margin-inline-start", "0px");
    await expect(name).toHaveCSS("margin-inline-end", "0px");
    await expect(name).toHaveCSS("white-space", "normal");
    const row = root.locator(".j3-api-table-row").first();
    await expect(row).toHaveCSS("align-items", "baseline");
    for (const cell of await row.locator('[role="cell"]').all()) {
      await expect(cell).toHaveCSS("align-self", "auto");
    }
  } else {
    await expect(root.locator(".j3-api-table-head")).toBeVisible();
  }

  const transparent = await page.evaluate(() => {
    const sample = document.body.appendChild(document.createElement("div"));
    sample.style.backgroundColor = "transparent";
    const color = getComputedStyle(sample).backgroundColor;
    sample.remove();
    return color;
  });
  await expect(root.locator(".j3-pager-link").first()).toHaveCSS("background-color", transparent);
  await expect(root.locator(".j3-dos-and-donts-do")).toHaveCSS("background-color", transparent);
  await expect(root.locator(".j3-dos-and-donts-dont")).toHaveCSS("background-color", transparent);

  // J3Pager sets no line height of its own: the page around it decides, as in v1.38 (A285).
  const pagerLeading = await root.locator("#dk-pager").evaluate((pager) => {
    const link = pager.querySelector("a.j3-pager-link");
    const read = () => getComputedStyle(link).lineHeight;
    pager.parentElement.style.lineHeight = "18px";
    const footer = read();
    pager.parentElement.style.lineHeight = "1.6";
    const article = read();
    pager.parentElement.style.lineHeight = "";
    return { footer, article };
  });
  expect(pagerLeading).toEqual({ footer: "18px", article: "20.8px" });

  // J3Pager focus ring on keyboard Tab.
  const prevLink = root.locator("#dk-pager a.j3-pager-prev");
  await prevLink.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(prevLink).toBeFocused();
  await expect(prevLink).toHaveCSS("outline-color", V5.focus);
  await expect(prevLink).toHaveCSS("color", V5.heading);
});

test("C6-02 docs-kit base hydrates cleanly from SSR markup with zero mismatches", verification({
  component: "j3docslayout,j3docsoutline,j3pager,j3apitable,j3dosanddonts,j3callout",
  category: "rendering",
  states: ["hydrated"],
  variants: ["default"],
  note: "Hydrates all six C6-02 components on top of server-rendered HTML with zero console errors or Vue hydration warnings.",
}), async ({ page }) => {
  const warnings = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") warnings.push(msg.text());
  });
  page.on("pageerror", (err) => warnings.push(String(err)));

  await page.goto("/tests/browser/harness.html");
  const reused = await page.evaluate(async () => {
    const { hydrate } = await import("/tests/browser/docs-kit-ssr.ts");
    return hydrate();
  });
  expect(reused).toBe(true);
  await expect(page.locator('#docs-kit-ssr [data-j3-cmp="J3DocsLayout"]')).toBeVisible();
  await expect(page.locator('#docs-kit-ssr [data-j3-cmp="J3Callout"]')).toBeVisible();
  expect(warnings).toEqual([]);
});

test("J3ApiTable name chips copy on click and keyboard activation with Copied feedback", verification({
  component: "j3apitable",
  category: "keyboard",
  states: ["default", "focus-visible", "copied"],
  variants: ["desktop-1440", "narrow-412"],
  note: "Chromium click and keyboard (Enter and Space) copy on J3ApiTable name chips, verifying clipboard text, focus ring, and Copied top-layer popup.",
}), async ({ context, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const root = await fixture(page);
  const chips = root.locator('#dk-api .j3-api-table-name > code.j3-code--inline[data-copy-chip]');
  await expect(chips).toHaveCount(3);

  const popup = page.locator(".j3-code--copy-result");
  const firstChip = chips.first();
  await firstChip.scrollIntoViewIfNeeded();
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await firstChip.click();
  await expect(popup).toBeVisible();
  await expect(popup).toContainText("Copied");
  await expect(firstChip).toHaveCSS("outline-style", "none");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("reference");

  await page.evaluate(() => window.dispatchEvent(new Event("scroll")));
  await expect(popup).toHaveCount(0);

  const secondChip = chips.nth(1);
  await firstChip.focus();
  await page.keyboard.press("Tab");
  await expect(secondChip).toBeFocused();
  await expect(secondChip).toHaveCSS("outline-style", "solid");
  await expect(secondChip).toHaveCSS("outline-color", V5.focus);
  await expect(secondChip).toHaveCSS("outline-offset", "2px");
  await page.keyboard.press("Enter");
  await expect(popup).toBeVisible();
  await expect(popup).toContainText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("includeStops");

  await page.evaluate(() => window.dispatchEvent(new Event("scroll")));
  await expect(popup).toHaveCount(0);

  const thirdChip = chips.nth(2);
  await page.keyboard.press("Tab");
  await expect(thirdChip).toBeFocused();
  await page.keyboard.press("Space");
  await expect(popup).toBeVisible();
  await expect(popup).toContainText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("@refresh");
});
