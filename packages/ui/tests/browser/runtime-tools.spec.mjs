import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38 final cascade values on approved v5 roles at 1440 px.
const V138 = {
  canvas: "rgb(0, 0, 0)",
  hover: "rgb(13, 7, 7)",
  track: "rgb(36, 20, 20)",
  line: "rgb(72, 43, 43)",
  subtle: "rgb(189, 120, 125)",
  muted: "rgb(212, 134, 139)",
  text: "rgb(233, 148, 153)",
  heading: "rgb(244, 238, 238)",
  terminalText: "rgb(246, 193, 195)",
  green: "rgb(130, 217, 160)",
  gold: "rgb(242, 198, 114)",
  danger: "rgb(240, 113, 120)",
  sky: "rgb(130, 180, 255)",
  focus: "rgb(229, 57, 53)",
  syntaxProperty: "rgb(255, 162, 167)",
  syntaxString: "rgb(126, 227, 168)",
  syntaxNumber: "rgb(242, 198, 114)",
  syntaxBracket: "rgb(247, 63, 53)",
  syntaxOperator: "rgb(212, 134, 139)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/runtime-tools.ts").then(() => undefined));
  const root = page.locator("#runtime-tools");
  await expect(root.locator("#log-following")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) =>
  locator.evaluate((el, props) => {
    const style = getComputedStyle(el);
    return Object.fromEntries(props.map((name) => [name, style.getPropertyValue(name)]));
  }, properties);

test("J3LogViewer matches v1.38 styles, filters lines, toggles Follow tail and preserves scroll position", verification({
  component: "j3logviewer",
  category: "appearance",
  states: ["following-tail", "paused", "filtered"],
  variants: ["default"],
  note: "Chromium computed styles for J3LogViewer toolbar and 26 px tabular-nums virtualized lines, live filtering with J3SearchField, Follow tail switch toggle preserving reading position, and severity badge colours.",
}), async ({ page }) => {
  const root = await fixture(page);
  const log = root.locator("#log-following");

  expect(await styleOf(log, [
    "background-color", "border-top-width", "border-top-color", "border-radius", "color",
  ])).toEqual({
    "background-color": V138.canvas,
    "border-top-width": "1px",
    "border-top-color": V138.line,
    "border-radius": "0px",
    color: V138.text,
  });

  const bar = log.locator(".j3-log-viewer-bar");
  expect(await styleOf(bar, ["padding-top", "padding-left", "border-bottom-width", "border-bottom-color"])).toEqual({
    "padding-top": "4px",
    "padding-left": "8px",
    "border-bottom-width": "1px",
    "border-bottom-color": V138.line,
  });

  const firstLine = root.locator("#log-paused .j3-log-viewer-line").first();
  expect(await styleOf(firstLine, ["height", "color", "font-variant-numeric"])).toEqual({
    height: "26px",
    color: V138.terminalText,
    "font-variant-numeric": "tabular-nums",
  });
  await expect(root.locator("#log-paused .j3-log-viewer-level--info").first()).toHaveCSS("color", V138.sky);
  await expect(root.locator("#log-paused .j3-log-viewer-level--ok").first()).toHaveCSS("color", V138.green);
  await expect(root.locator("#log-paused .j3-log-viewer-level--warning").first()).toHaveCSS("color", V138.gold);
  await expect(root.locator("#log-paused .j3-log-viewer-level--error").first()).toHaveCSS("color", V138.danger);

  // Following tail scrolls to bottom; turning Follow tail off preserves reading position.
  const viewport = log.locator(".j3-scroll-area-viewport");
  await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);

  const followSwitch = log.locator('button.j3-switch[role="switch"]');
  await expect(followSwitch).toHaveAttribute("aria-checked", "true");
  await followSwitch.click();
  await expect(followSwitch).toHaveAttribute("aria-checked", "false");

  const mid = 260;
  await viewport.evaluate((el, y) => { el.scrollTop = y; }, mid);
  await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBe(mid);

  // Filtering reduces visible count and highlights matches.
  const search = log.locator('.j3-search-field input[type="text"]');
  await search.fill("Missing metadata");
  await expect(log.locator('.j3-search-field-count span[aria-hidden="true"]')).toHaveText("10");
  await expect(log.locator(".j3-log-viewer-line").first().locator(".j3-log-viewer-text mark.j3-match")).toHaveText(["Missing", "metadata"]);
});

test("J3JsonViewer matches v1.38 syntax roles and supports keyboard tree navigation and selection", verification({
  component: "j3jsonviewer",
  category: "keyboard",
  states: ["expanded-branch", "collapsed-object", "selected", "focus-visible"],
  variants: ["default"],
  note: "Chromium computed styles for J3JsonViewer syntax roles (property, string, number, bracket, operator, sky keyword), roving tabindex tree navigation (ArrowDown/Right/Left/Home/End, Enter), and Copy path on select.",
}), async ({ page }) => {
  const root = await fixture(page);
  const viewer = root.locator("#json-expanded");

  expect(await styleOf(viewer, [
    "background-color", "border-top-width", "border-top-color", "padding-top", "padding-left", "font-size", "line-height",
  ])).toEqual({
    "background-color": V138.canvas,
    "border-top-width": "1px",
    "border-top-color": V138.line,
    "padding-top": "8px",
    "padding-left": "12px",
    "font-size": "12px",
    "line-height": "19px",
  });

  await expect(viewer.locator(".j3-json-key").first()).toHaveCSS("color", V138.syntaxProperty);
  await expect(viewer.locator(".j3-json-colon").first()).toHaveCSS("color", V138.syntaxOperator);
  await expect(viewer.locator(".j3-json-brace").first()).toHaveCSS("color", V138.syntaxBracket);
  await expect(viewer.locator(".j3-json-value--string").first()).toHaveCSS("color", V138.syntaxString);
  await expect(viewer.locator(".j3-json-value--number").first()).toHaveCSS("color", V138.syntaxNumber);
  await expect(viewer.locator(".j3-json-value--keyword").first()).toHaveCSS("color", V138.sky);

  // Collapsed object in #json-collapsed expands on ArrowRight and collapses on ArrowLeft.
  const collapsedViewer = root.locator("#json-collapsed");
  const rootItem = collapsedViewer.locator('[data-j3-json-path="$"]');
  await rootItem.focus();
  await page.keyboard.press("ArrowDown");
  const configItem = collapsedViewer.locator('[data-j3-json-path=\'$["config"]\']');
  await expect(configItem).toBeFocused();
  await expect(configItem).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("ArrowRight");
  await expect(configItem).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("ArrowRight");
  await expect(collapsedViewer.locator('[data-j3-json-path=\'$["config"]["count"]\']')).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(configItem).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(configItem).toHaveAttribute("aria-expanded", "false");

  // Selecting a property emits select and shows Copy path on the picked row.
  const fileRow = viewer.locator('[data-j3-json-path=\'$["file"]\']');
  await fileRow.click();
  await expect(fileRow).toHaveCSS("background-color", V138.hover);
  await expect(fileRow.locator(".j3-json-actions")).toContainText("Copy path");
  await expect(root.locator("#json-selected-out")).toHaveText('$["file"]="draft"');
});

test("J3Diagnostics matches v1.38 row colours, focus-visible heading shift, selection and Clean status", verification({
  component: "j3diagnostics",
  category: "appearance",
  states: ["error-row", "warning-row", "clean", "focus-visible"],
  variants: ["default"],
  note: "Chromium computed styles for J3Diagnostics Error, Warning, Info and Clean (0 problems) states, rose message turning heading on keyboard focus-visible, subtle tabular file:line location, and row selection.",
}), async ({ page }) => {
  const root = await fixture(page);
  const diag = root.locator("#diag-populated");

  expect(await styleOf(diag, ["background-color", "border-top-width", "border-top-color"])).toEqual({
    "background-color": "rgba(0, 0, 0, 0)",
    "border-top-width": "1px",
    "border-top-color": V138.line,
  });
  await expect(diag.locator(".j3-diagnostics-summary")).toHaveText("1 error · 1 warning");
  await expect(diag.locator(".j3-diagnostics-rows")).toHaveCSS("background-color", V138.canvas);
  await expect(diag.locator(".j3-diagnostics-rows")).toHaveCSS("border-top-color", V138.track);

  const errorRow = diag.locator(".j3-diagnostics-row--error");
  const warningRow = diag.locator(".j3-diagnostics-row--warning");
  const infoRow = diag.locator(".j3-diagnostics-row--info");

  await expect(errorRow.locator(".j3-diagnostics-glyph")).toHaveCSS("color", V138.danger);
  await expect(warningRow.locator(".j3-diagnostics-glyph")).toHaveCSS("color", V138.gold);
  await expect(warningRow.locator(".j3-diagnostics-msg > b")).toHaveCSS("color", V138.gold);
  await expect(infoRow.locator(".j3-diagnostics-glyph")).toHaveCSS("color", V138.sky);
  await expect(errorRow.locator(".j3-diagnostics-msg")).toHaveCSS("color", V138.text);
  await expect(errorRow.locator(".j3-diagnostics-file")).toHaveCSS("color", V138.subtle);
  await expect(errorRow.locator(".j3-diagnostics-file")).toHaveCSS("font-variant-numeric", "tabular-nums");

  // Keyboard focus turns the diagnostic message to heading colour and draws the -1 px focus ring;
  // Enter activates the native button (separate from its role="listitem" wrapper).
  await expect(diag.locator('.j3-diagnostics-rows > [role="listitem"]')).toHaveCount(3);
  await expect(errorRow).not.toHaveAttribute("role", "listitem");
  await expect(errorRow).toContainText("error Missing label");
  await errorRow.focus();
  await page.keyboard.press("Tab");
  await expect(warningRow).toBeFocused();
  await expect(warningRow).toHaveCSS("outline-color", V138.focus);
  await expect(warningRow).toHaveCSS("outline-offset", "-1px");
  await expect(warningRow.locator(".j3-diagnostics-msg")).toHaveCSS("color", V138.heading);

  await page.keyboard.press("Enter");
  await expect(root.locator("#diag-selected-out")).toHaveText("Theme.vue:8");

  // Clean state announces 0 problems with money-in check glyph.
  const clean = root.locator("#diag-clean .j3-diagnostics-clean");
  await expect(clean).toHaveAttribute("role", "status");
  await expect(clean).toHaveText("✓0 problems");
  await expect(clean.locator(".j3-diagnostics-glyph--ok")).toHaveCSS("color", V138.green);
});

test("J3LogViewer hydrates from SSR without warnings and has zero horizontal overflow at 1440 and 412", verification({
  component: "j3logviewer",
  category: "reflow",
  states: ["hydrated", "desktop-1440", "mobile-412"],
  variants: ["1440", "412"],
  note: "Chromium SSR hydration for J3LogViewer without console errors/warnings plus zero horizontal overflow at 1440 px and 412 px.",
}), async ({ page }) => {
  const issues = [];
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") issues.push(msg.text());
  });

  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/runtime-tools-ssr.ts").then(() => undefined));
  await page.evaluate(() => window.hydrate());
  expect(issues).toEqual([]);
  await expect(page.locator("#ssr-log-viewer .j3-log-viewer-line")).toHaveCount(3);

  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    await fixture(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `J3LogViewer overflow at ${width}px`).toBeLessThanOrEqual(0);
  }
});

test("J3JsonViewer hydrates from SSR and contains long keys/strings without page overflow at 1440 and 412", verification({
  component: "j3jsonviewer",
  category: "reflow",
  states: ["hydrated", "desktop-1440", "mobile-412", "long-literal"],
  variants: ["1440", "412"],
  note: "Chromium SSR hydration for J3JsonViewer plus zero page overflow at 1440 px and 412 px even with unbroken long keys/strings and Copy path open.",
}), async ({ page }) => {
  const issues = [];
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") issues.push(msg.text());
  });

  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/runtime-tools-ssr.ts").then(() => undefined));
  await page.evaluate(() => window.hydrate());
  expect(issues).toEqual([]);
  await expect(page.locator("#ssr-json-viewer .j3-json-all")).toContainText("Copy $");

  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    const root = await fixture(page);
    await root.locator("#json-long [data-j3-json-path]").nth(1).click();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `J3JsonViewer overflow at ${width}px`).toBeLessThanOrEqual(0);
    const viewerBox = await root.locator("#json-long").boundingBox();
    expect(viewerBox.width).toBeLessThanOrEqual(width);
  }
});

test("J3Diagnostics hydrates from SSR and reflows long file:line:column paths without squeezing message or overflowing at 412", verification({
  component: "j3diagnostics",
  category: "reflow",
  states: ["hydrated", "desktop-1440", "mobile-412", "long-path"],
  variants: ["1440", "412"],
  note: "Chromium SSR hydration for J3Diagnostics plus zero horizontal overflow and visible message width alongside a long file:line:column path at 1440 px and 412 px.",
}), async ({ page }) => {
  const issues = [];
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") issues.push(msg.text());
  });

  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/runtime-tools-ssr.ts").then(() => undefined));
  await page.evaluate(() => window.hydrate());
  expect(issues).toEqual([]);
  await expect(page.locator("#ssr-diag-list .j3-diagnostics-row")).toHaveCount(2);
  await expect(page.locator('#ssr-diag-clean .j3-diagnostics-clean[role="status"]')).toContainText("0 problems");

  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    const root = await fixture(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `J3Diagnostics overflow at ${width}px`).toBeLessThanOrEqual(0);
    const msgBox = await root.locator("#diag-long .j3-diagnostics-msg").boundingBox();
    expect(msgBox.width).toBeGreaterThanOrEqual(60);
    const rowBox = await root.locator("#diag-long .j3-diagnostics-row").boundingBox();
    expect(rowBox.width).toBeLessThanOrEqual(width);
  }
});
