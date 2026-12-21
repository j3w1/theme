import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  line: "rgb(72, 43, 43)",
  canvas: "rgb(0, 0, 0)",
  rose: "rgb(233, 148, 153)",
  heading: "rgb(244, 238, 238)",
  focus: "rgb(229, 57, 53)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/example-frame.ts").then(() => undefined));
  const root = page.locator("#example-frame-fixture");
  await expect(root.locator("#ef-collapsed")).toBeVisible();
  return root;
};

test("J3ExampleFrame matches v5 token styles, keyboard toggle, and focus rings", verification({
  component: "j3exampleframe",
  category: "keyboard",
  states: ["collapsed", "expanded", "focus-visible", "hover", "reduced-motion"],
  variants: ["default", "custom-source", "no-playground"],
  note: "Chromium computed styles, div-stage 12 px padding vs bare-span fallback, keyboard Enter/Space toggle with aria-expanded and toggle event, 1 px solid v5 focus ring at 2 px offset on both toggle button and Playground link (never on mouse click), and reduced-motion suppression on arrow hover.",
}), async ({ page }) => {
  const root = await fixture(page);

  const collapsed = root.locator("#ef-collapsed");
  await expect(collapsed).toHaveCSS("background-color", V5.canvas);
  await expect(collapsed).toHaveCSS("border-top-width", "1px");
  await expect(collapsed).toHaveCSS("border-top-color", V5.line);
  await expect(collapsed).toHaveCSS("padding-top", "0px");

  // Block div stage child gets 12 px padding (v1.38 docs-i6.css:63).
  await expect(collapsed.locator("> .ef-stage-div")).toHaveCSS("padding-top", "12px");

  const bar = collapsed.locator("> .j3-example-frame-bar");
  await expect(bar).toHaveCSS("border-top-width", "1px");
  await expect(bar).toHaveCSS("border-top-color", V5.line);
  await expect(bar).toHaveCSS("padding-left", "12px");
  await expect(bar).toHaveCSS("padding-right", "12px");
  await expect(bar).toHaveCSS("user-select", "none");

  const toggle = bar.locator("button.j3-example-frame-toggle");
  const toggleLabel = toggle.locator("> .j3-button-label");
  const toggleText = toggleLabel.locator("> .j3-example-frame-toggle-label");
  const toggleIcon = toggleLabel.locator("> [data-j3-cmp='J3Icon']");
  const link = bar.locator("a.j3-example-frame-link");
  await expect(toggle).toHaveText("Show code");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toHaveCSS("color", V5.rose);
  await expect(toggleLabel).toHaveCSS("gap", "2.875px");
  await expect(toggleLabel).toHaveCSS("color", V5.rose);
  await expect(toggleText).toHaveCSS("color", V5.rose);
  await expect(toggleIcon).toHaveCSS("color", V5.rose);
  await expect(link).toHaveAttribute("href", "#playground-j3status");
  await expect(link).toHaveCSS("color", V5.rose);
  await expect(link).toHaveCSS("font-size", "11px");
  await expect(link).toHaveCSS("line-height", "24px");

  const codePanel = collapsed.locator("> .j3-example-frame-code");
  await expect(codePanel).toBeHidden();

  // Keyboard focus via Tab shows 1 px solid v5 focus red ring at 2 px offset on both toggle and link.
  await page.evaluate(() => {
    const anchor = document.body.insertBefore(document.createElement("span"), document.body.firstChild);
    anchor.tabIndex = -1;
    anchor.focus();
    anchor.remove();
  });
  await page.keyboard.press("Tab");
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveCSS("outline-style", "solid");
  await expect(toggle).toHaveCSS("outline-width", "1px");
  await expect(toggle).toHaveCSS("outline-color", V5.focus);
  await expect(toggle).toHaveCSS("outline-offset", "2px");
  await expect(toggle).toHaveCSS("color", V5.heading);
  await expect(toggleLabel).toHaveCSS("color", V5.heading);
  await expect(toggleText).toHaveCSS("color", V5.heading);
  await expect(toggleIcon).toHaveCSS("color", V5.heading);

  // Enter toggles open; Tab continues to Playground link and then into the expanded J3Code controls.
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveText("Hide code");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(codePanel).toBeVisible();
  await expect(root.locator("#toggle-log")).toHaveText("[true]");

  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  await expect(link).toHaveCSS("outline-style", "solid");
  await expect(link).toHaveCSS("outline-width", "1px");
  await expect(link).toHaveCSS("outline-color", V5.focus);
  await expect(link).toHaveCSS("outline-offset", "2px");
  await expect(link).toHaveCSS("color", V5.heading);

  await page.keyboard.press("Tab");
  const firstCodeControl = codePanel.locator(".j3-code-bar button").first();
  await expect(firstCodeControl).toBeFocused();

  // Shift+Tab back to toggle and close with Space.
  await page.keyboard.press("Shift+Tab");
  await expect(link).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(toggle).toBeFocused();

  await page.keyboard.press("Space");
  await expect(toggle).toHaveText("Show code");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(codePanel).toBeHidden();
  await expect(root.locator("#toggle-log")).toHaveText("[true,false]");

  // Mouse click leaves no focus ring.
  await page.evaluate(() => (document.activeElement)?.blur?.());
  await toggle.click();
  await expect(toggle).toHaveCSS("outline-style", "none");
  await expect(codePanel).toBeVisible();

  // Reactive expanded prop syncs visibility (false -> true -> false).
  await page.evaluate(() => (window).setExternalExpanded(true));
  await expect(codePanel).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await page.evaluate(() => (window).setExternalExpanded(false));
  await expect(codePanel).toBeHidden();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");

  // Expanded bare-span fallback frame shows J3Code directly and keeps rose label/icon at rest with 0.25em (2.875 px) link-icon gap, turning heading on hover (#471).
  const expanded = root.locator("#ef-expanded");
  await expect(expanded.locator("> .j3-example-frame-code")).toBeVisible();
  await expect(expanded.locator("> .j3-example-frame-code > div[data-j3-cmp='J3Code']")).toBeVisible();
  const expandedToggle = expanded.locator("> .j3-example-frame-bar > button.j3-example-frame-toggle");
  const expandedLabel = expandedToggle.locator("> .j3-button-label");
  const expandedText = expandedLabel.locator("> .j3-example-frame-toggle-label");
  const expandedIcon = expandedLabel.locator("> [data-j3-cmp='J3Icon']");
  await expect(expandedLabel).toHaveCSS("gap", "2.875px");
  await expect(expandedLabel).toHaveCSS("color", V5.rose);
  await expect(expandedText).toHaveCSS("color", V5.rose);
  await expect(expandedIcon).toHaveCSS("color", V5.rose);
  await expandedToggle.hover();
  await expect(expandedLabel).toHaveCSS("color", V5.heading);
  await expect(expandedText).toHaveCSS("color", V5.heading);
  await expect(expandedIcon).toHaveCSS("color", V5.heading);

  // Custom source override and absent playground link.
  const custom = root.locator("#ef-custom-source");
  await expect(custom.locator("a.j3-example-frame-link")).toHaveCount(0);
  await expect(custom.locator("#ef-source-override")).toBeVisible();

  // Reduced motion disables arrow hover translation.
  const reducedArrow = root.locator("#ef-reduced .j3-example-frame-arrow");
  await root.locator("#ef-reduced a.j3-example-frame-link").hover();
  await expect(reducedArrow).toHaveCSS("transform", "none");
});

test("J3ExampleFrame has zero horizontal overflow at 1440 px and 412 px, grows bar cleanly at 200% text zoom, and hydrates SSR cleanly", verification({
  component: "j3exampleframe",
  category: "reflow",
  states: ["desktop-1440", "mobile-412", "zoom-200", "ssr-hydrate"],
  variants: ["collapsed", "expanded"],
  note: "Chromium viewport reflow at 1440 px and 412 px (including 200% text zoom confirming bar grows so Playground link never overlaps the source panel) plus real Vue SSR renderToString + client hydration with zero warnings or errors.",
}), async ({ page }) => {
  await fixture(page);
  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `horizontal overflow at ${width} px`).toBeLessThanOrEqual(0);
  }

  // 200% text zoom reflow (a3.1): bar grows with wrapped contents so link never overlaps the expanded source panel.
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "32px";
  });
  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    const expanded = page.locator("#example-frame-fixture #ef-expanded");
    const linkBox = await expanded.locator("a.j3-example-frame-link").boundingBox();
    const panelBox = await expanded.locator("> .j3-example-frame-code").boundingBox();
    expect(linkBox, `link box at ${width}px 200% zoom`).not.toBeNull();
    expect(panelBox, `panel box at ${width}px 200% zoom`).not.toBeNull();
    expect(linkBox.y + linkBox.height, `link must stay above source panel at ${width}px 200% zoom`).toBeLessThanOrEqual(panelBox.y + 1);
  }
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "";
  });

  const warnings = [];
  page.on("console", (msg) => {
    if (msg.type() === "warning" || msg.type() === "error") warnings.push(msg.text());
  });
  page.on("pageerror", (err) => warnings.push(err.message));

  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/example-frame-ssr.ts").then(() => undefined));
  await expect(page.locator("#ssr-ef-collapsed")).toBeVisible();
  await expect(page.locator("#ssr-ef-collapsed > .j3-example-frame-code")).toBeHidden();
  await expect(page.locator("#ssr-ef-expanded > .j3-example-frame-code")).toBeVisible();
  const ssrCollapsedId = await page.locator("#ssr-ef-collapsed > .j3-example-frame-code").getAttribute("id");
  const ssrExpandedId = await page.locator("#ssr-ef-expanded > .j3-example-frame-code").getAttribute("id");
  expect(ssrCollapsedId).toBeTruthy();
  expect(ssrExpandedId).toBeTruthy();
  expect(ssrCollapsedId).not.toBe(ssrExpandedId);
  await expect(page.locator("#ssr-ef-collapsed button.j3-example-frame-toggle")).toHaveAttribute("aria-controls", ssrCollapsedId);
  await expect(page.locator("#ssr-ef-expanded button.j3-example-frame-toggle")).toHaveAttribute("aria-controls", ssrExpandedId);
  await page.evaluate(() => (window).hydrate());
  expect(await page.evaluate(() => (window).ssrHydrated)).toBe(true);
  await expect(page.locator("#ssr-ef-collapsed > .j3-example-frame-code")).toHaveAttribute("id", ssrCollapsedId);
  await expect(page.locator("#ssr-ef-expanded > .j3-example-frame-code")).toHaveAttribute("id", ssrExpandedId);
  await expect(page.locator("#ssr-ef-collapsed button.j3-example-frame-toggle")).toHaveAttribute("aria-controls", ssrCollapsedId);
  await expect(page.locator("#ssr-ef-expanded button.j3-example-frame-toggle")).toHaveAttribute("aria-controls", ssrExpandedId);
  await page.locator("#ssr-ef-collapsed button.j3-example-frame-toggle").click();
  await expect(page.locator("#ssr-ef-collapsed > .j3-example-frame-code")).toBeVisible();
  expect(warnings).toEqual([]);
});
