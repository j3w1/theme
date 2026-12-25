import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  text: "rgb(233, 148, 153)", // --color-v5-text / --color-v5-rose
  muted: "rgb(212, 134, 139)", // --color-v5-muted
  subtle: "rgb(189, 120, 125)", // --color-v5-subtle
  heading: "rgb(244, 238, 238)", // --color-v5-heading
  hover: "rgb(13, 7, 7)", // --color-v5-hover
  selected: "rgb(20, 8, 8)", // --color-v5-selected
  active: "rgb(229, 57, 53)", // --color-v5-active / --color-v5-focus
  clear: "rgba(0, 0, 0, 0)",
};

const openFixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/disclosure-tree.ts").then(() => undefined));
  const root = page.locator("#disclosure-tree-fixture");
  await expect(root.locator('[data-id="disclosure-closed"] .j3-disclosure-trigger')).toBeVisible();
  return root;
};

test("J3Disclosure matches v1.38 computed cascade across closed, open, hover, focus, disabled, and summary states", verification({
  component: "j3disclosure", category: "appearance",
  states: ["closed", "open", "hover", "focus-visible", "disabled"], variants: ["default", "summary"],
  note: "Chromium computed styles against v1.38 #j3disclosure final cascade (inventory row 17): heading bold 13px trigger, rose rotating chevron, indented rose 11.5px/1.6 body, #140808 hover, 1px solid #e53935 focus ring at -1px inset, 38% disabled opacity, and compact summary variant.",
}), async ({ page }) => {
  const root = await openFixture(page);

  const closedBtn = root.locator('[data-id="disclosure-closed"] .j3-disclosure-trigger');
  const closedChev = root.locator('[data-id="disclosure-closed"] .j3-disclosure-chevron');
  await expect(closedBtn).toHaveCSS("color", V138.heading);
  await expect(closedBtn).toHaveCSS("background-color", V138.clear);
  await expect(closedBtn).toHaveCSS("font-size", "13px");
  await expect(closedBtn).toHaveCSS("font-weight", "700");
  await expect(closedBtn).toHaveCSS("padding", "6px 12px");
  await expect(closedBtn).toHaveCSS("border-top-width", "0px");
  await expect(closedChev).toHaveCSS("color", V138.text);
  await expect(closedChev).toHaveCSS("font-size", "16px");
  await expect(closedChev).toHaveCSS("transform", "none");

  // Hover lifts button to --color-v5-selected (#140808)
  await closedBtn.hover();
  await expect(closedBtn).toHaveCSS("background-color", V138.selected);
  await page.mouse.move(0, 0);

  // Open disclosure: chevron rotates 90deg and stays rose; body is indented 24px left with 11.5px/1.6 rose text
  const openChev = root.locator('[data-id="disclosure-open"] .j3-disclosure-chevron');
  const openBody = root.locator('[data-id="disclosure-open"] .j3-disclosure-body');
  await expect(openChev).toHaveCSS("color", V138.text);
  await expect(openChev).toHaveCSS("transform", "matrix(0, 1, -1, 0, 0, 0)");
  await expect(openBody).toHaveCSS("color", V138.text);
  await expect(openBody).toHaveCSS("padding", "2px 12px 12px 24px");
  await expect(openBody).toHaveCSS("font-size", "11.5px");

  // Disabled (38%): opacity 0.38, cursor not-allowed, no hover fill
  const disabledBtn = root.locator('[data-id="disclosure-disabled"] .j3-disclosure-trigger');
  await expect(disabledBtn).toBeDisabled();
  await expect(disabledBtn).toHaveCSS("opacity", "0.38");
  await expect(disabledBtn).toHaveCSS("cursor", "not-allowed");
  await expect(disabledBtn).toHaveCSS("background-color", V138.clear);
  await disabledBtn.hover({ force: true });
  await expect(disabledBtn).toHaveCSS("background-color", V138.clear);

  // Keyboard focus draws 1px solid #e53935 at -1px inset; mouse click draws no ring
  await page.locator("#before-dt").focus();
  await page.keyboard.press("Tab");
  await expect(closedBtn).toBeFocused();
  await expect(closedBtn).toHaveCSS("outline-style", "solid");
  await expect(closedBtn).toHaveCSS("outline-width", "1px");
  await expect(closedBtn).toHaveCSS("outline-color", V138.active);
  await expect(closedBtn).toHaveCSS("outline-offset", "-1px");

  // Enter and Space toggle the row
  await page.keyboard.press("Enter");
  await expect(closedBtn).toHaveAttribute("aria-expanded", "true");
  await expect(root.locator('[data-id="disclosure-closed"] .j3-disclosure-body')).toBeVisible();
  await page.keyboard.press("Space");
  await expect(closedBtn).toHaveAttribute("aria-expanded", "false");
  await expect(root.locator('[data-id="disclosure-closed"] .j3-disclosure-body')).toBeHidden();

  // Mouse press after blur draws no focus-visible ring
  await page.evaluate(() => document.activeElement?.blur());
  await closedBtn.click();
  await expect(closedBtn).toHaveAttribute("aria-expanded", "true");
  await expect(closedBtn).toHaveCSS("outline-style", "none");

  // Summary variant styling and toggle
  const summaryBtn = root.locator('[data-id="disclosure-summary"] .j3-disclosure-trigger');
  const summaryChev = root.locator('[data-id="disclosure-summary"] .j3-disclosure-chevron');
  await expect(summaryBtn).toHaveCSS("color", V138.text);
  await expect(summaryBtn).toHaveCSS("font-size", "12px");
  await expect(summaryBtn).toHaveCSS("border-top-left-radius", "4px");
  await expect(summaryChev).toHaveCSS("font-size", "14px");
  await summaryBtn.click();
  const summaryBody = root.locator('[data-id="disclosure-summary"] .j3-disclosure-body');
  await expect(summaryBody).toBeVisible();
  await expect(summaryBody).toHaveCSS("color", V138.subtle);
  await expect(summaryBody).toHaveCSS("font-size", "12px");

  // Reduced motion disables chevron transition (transition-property: none; provider base clamps duration to 0.01ms)
  const reducedChev = root.locator('[data-id="reduced-motion"] .j3-disclosure-chevron');
  await expect(reducedChev).toHaveCSS("transition-property", "none");
});

test("J3Tree matches v1.38 computed cascade including red open triangles, selected/hover lift, disabled 38%, and -3px focus ring", verification({
  component: "j3tree", category: "appearance",
  states: ["selected", "hover", "disabled", "focus-visible", "expanded", "collapsed"], variants: ["default", "query"],
  note: "Chromium computed styles against v1.38 #j3tree final cascade (inventory row 18, decision 108): 11.5px/18px tree rows, #0d0707 lift and bold heading on selected, #0d0707 lift and heading on hover, 38% disabled with no hover lift, open branch triangle rotated 90deg in #e53935 active red vs #d4868b muted when closed, 14px level indentation from 8px base, and 1px solid #e53935 focus ring at -3px inset.",
}), async ({ page }) => {
  const root = await openFixture(page);

  const tree = root.locator('[data-id="tree-interactive"] [role="tree"]');
  const rows = tree.locator('[role="treeitem"]');
  await expect(rows).toHaveCount(7);

  // Level 1 open branch: packages (red rotated triangle, decision 108)
  const packagesRow = rows.nth(0);
  const packagesTri = packagesRow.locator(".j3-tree-triangle");
  await expect(packagesRow).toHaveCSS("padding-left", "8px");
  await expect(packagesRow).toHaveCSS("font-size", "11.5px");
  await expect(packagesRow).toHaveCSS("line-height", "18px");
  await expect(packagesRow).toHaveCSS("min-height", "26px");
  await expect(packagesRow).toHaveCSS("color", V138.text);
  await expect(packagesRow).toHaveCSS("background-color", V138.clear);
  await expect(packagesTri).toHaveCSS("background-color", V138.active);
  await expect(packagesTri).toHaveCSS("transform", "matrix(0, 1, -1, 0, 0, 0)");

  // Level 2 open branch: ui (22px left padding)
  const uiRow = rows.nth(1);
  await expect(uiRow).toHaveCSS("padding-left", "22px");

  // Level 3 selected leaf: tokens.css (36px left padding, #0d0707 lift, bold heading)
  const selectedRow = rows.nth(4);
  await expect(selectedRow).toHaveAttribute("aria-selected", "true");
  await expect(selectedRow).toHaveCSS("padding-left", "36px");
  await expect(selectedRow).toHaveCSS("background-color", V138.hover);
  await expect(selectedRow).toHaveCSS("color", V138.heading);
  await expect(selectedRow).toHaveCSS("font-weight", "700");

  // Closed branch: docs (muted unrotated triangle)
  const docsRow = rows.nth(5);
  const docsTri = docsRow.locator(".j3-tree-triangle");
  await expect(docsRow).toHaveAttribute("aria-expanded", "false");
  await expect(docsTri).toHaveCSS("background-color", V138.muted);
  await expect(docsTri).toHaveCSS("transform", "none");

  // Hover on unselected leaf: package.json (#0d0707 lift + heading text)
  const leafRow = rows.nth(6);
  await leafRow.hover();
  await expect(leafRow).toHaveCSS("background-color", V138.hover);
  await expect(leafRow).toHaveCSS("color", V138.heading);
  await page.mouse.move(0, 0);

  // Disabled state specimen (38%, not-allowed, no hover lift)
  const disabledRow = root.locator('[data-id="tree-disabled-state"] [role="treeitem"]');
  await expect(disabledRow).toBeDisabled();
  await expect(disabledRow).toHaveCSS("opacity", "0.38");
  await expect(disabledRow).toHaveCSS("cursor", "not-allowed");
  await expect(disabledRow).toHaveCSS("background-color", V138.clear);
  await expect(disabledRow).toHaveCSS("border-top-width", "0px");
  await disabledRow.hover({ force: true });
  await expect(disabledRow).toHaveCSS("background-color", V138.clear);

  // Selected state specimen
  const selSpecimen = root.locator('[data-id="tree-selected-state"] [role="treeitem"]');
  await expect(selSpecimen).toHaveCSS("background-color", V138.hover);
  await expect(selSpecimen).toHaveCSS("color", V138.heading);
  await expect(selSpecimen).toHaveCSS("font-weight", "700");

  // Keyboard focus draws 1px solid #e53935 at -3px inset
  await root.locator('[data-id="disclosure-summary"] .j3-disclosure-trigger').focus();
  await page.keyboard.press("Tab");
  await expect(packagesRow).toBeFocused();
  await expect(packagesRow).toHaveCSS("outline-style", "solid");
  await expect(packagesRow).toHaveCSS("outline-width", "1px");
  await expect(packagesRow).toHaveCSS("outline-color", V138.active);
  await expect(packagesRow).toHaveCSS("outline-offset", "-3px");
});

test("J3Tree roving focus, arrow/Home/End/Enter/Space keyboard journey, and query highlighting work in Chromium", verification({
  component: "j3tree", category: "keyboard",
  states: ["focus-visible", "expanded", "collapsed", "selected"], variants: ["default", "query"],
  note: "Chromium keyboard journey verifying single tab stop, ArrowDown/Up skipping disabled nodes, ArrowRight expand and enter, ArrowLeft collapse and parent jump, Home/End, Enter/Space selection, and query match highlighting.",
}), async ({ page }) => {
  const root = await openFixture(page);
  const tree = root.locator('[data-id="tree-interactive"] [role="tree"]');
  const rows = tree.locator('[role="treeitem"]');

  await root.locator('[data-id="disclosure-summary"] .j3-disclosure-trigger').focus();
  await page.keyboard.press("Tab");
  await expect(rows.nth(0)).toBeFocused();

  // ArrowDown -> ui -> J3Button.vue -> skips locked.css -> tokens.css
  await page.keyboard.press("ArrowDown");
  await expect(rows.nth(1)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(rows.nth(2)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(rows.nth(4)).toBeFocused();

  // End -> package.json; ArrowUp -> docs (collapsed)
  await page.keyboard.press("End");
  await expect(rows.nth(6)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(rows.nth(5)).toBeFocused();

  // ArrowRight expands docs (triangle turns red); second ArrowRight enters index.md
  await page.keyboard.press("ArrowRight");
  await expect(rows.nth(5)).toHaveAttribute("aria-expanded", "true");
  await expect(rows.nth(5).locator(".j3-tree-triangle")).toHaveCSS("background-color", V138.active);
  await expect(rows).toHaveCount(8);
  await page.keyboard.press("ArrowRight");
  await expect(rows.nth(6)).toBeFocused();
  await expect(rows.nth(6)).toContainText("index.md");

  // Enter selects index.md
  await page.keyboard.press("Enter");
  await expect(rows.nth(6)).toHaveAttribute("aria-selected", "true");
  await expect(rows.nth(6)).toHaveCSS("background-color", V138.hover);

  // ArrowLeft moves back to parent docs; second ArrowLeft collapses docs
  await page.keyboard.press("ArrowLeft");
  await expect(rows.nth(5)).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(rows.nth(5)).toHaveAttribute("aria-expanded", "false");
  await expect(rows).toHaveCount(7);

  // End -> package.json; Space selects it (in addition to Enter tested above)
  await page.keyboard.press("End");
  await expect(rows.nth(6)).toBeFocused();
  await page.keyboard.press("Space");
  await expect(rows.nth(6)).toHaveAttribute("aria-selected", "true");
  await expect(rows.nth(6)).toHaveCSS("background-color", V138.hover);

  // Home returns to packages
  await page.keyboard.press("Home");
  await expect(rows.nth(0)).toBeFocused();

  // Query filtering and bold heading highlight on matched text
  await page.evaluate(() => window.setTreeQuery("tok"));
  await expect(rows).toHaveCount(3);
  const matchedMark = rows.nth(2).locator("mark.j3-tree-mark");
  await expect(matchedMark).toHaveText("tok");
  await expect(matchedMark).toHaveCSS("color", V138.heading);
  await expect(matchedMark).toHaveCSS("font-weight", "700");
  await expect(matchedMark).toHaveCSS("background-color", V138.clear);
});

test("J3Disclosure and J3Tree respect forced-colors mode", verification({
  component: "j3tree", category: "appearance",
  states: ["forced-colors", "focus-visible", "expanded", "selected"], variants: ["default"],
  note: "Chromium forced-colors emulation verifies Highlight focus outlines on J3Disclosure and unselected J3Tree rows, Highlight/HighlightText fill and ink on selected tree rows, HighlightText inset focus outline on selected + focus-visible tree rows, and visible Highlight open branch triangles.",
}), async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  const root = await openFixture(page);

  const system = await root.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("span"));
    probe.style.forcedColorAdjust = "none";
    probe.style.backgroundColor = "Highlight";
    probe.style.color = "HighlightText";
    const style = getComputedStyle(probe);
    const colors = { highlight: style.backgroundColor, highlightText: style.color };
    probe.remove();
    return colors;
  });
  expect(system.highlight).not.toBe(system.highlightText);

  // J3Disclosure keyboard focus ring uses Highlight at -1px inset
  const discBtn = root.locator('[data-id="disclosure-closed"] .j3-disclosure-trigger');
  await page.locator("#before-dt").focus();
  await page.keyboard.press("Tab");
  await expect(discBtn).toBeFocused();
  await expect(discBtn).toHaveCSS("outline-style", "solid");
  await expect(discBtn).toHaveCSS("outline-width", "1px");
  await expect(discBtn).toHaveCSS("outline-offset", "-1px");
  await expect(discBtn).toHaveCSS("outline-color", system.highlight);

  // J3Tree unselected keyboard focus ring uses Highlight at -3px inset, and open triangle uses Highlight
  const treeRows = root.locator('[data-id="tree-interactive"] [role="treeitem"]');
  await root.locator('[data-id="disclosure-summary"] .j3-disclosure-trigger').focus();
  await page.keyboard.press("Tab");
  const packagesRow = treeRows.nth(0);
  await expect(packagesRow).toBeFocused();
  await expect(packagesRow).toHaveCSS("outline-style", "solid");
  await expect(packagesRow).toHaveCSS("outline-width", "1px");
  await expect(packagesRow).toHaveCSS("outline-offset", "-3px");
  await expect(packagesRow).toHaveCSS("outline-color", system.highlight);

  const treeTri = packagesRow.locator(".j3-tree-triangle");
  await expect(treeTri).toBeVisible();
  await expect(treeTri).toHaveCSS("background-color", system.highlight);

  // Selected row (tokens.css) uses Highlight fill and HighlightText ink
  const selectedRow = treeRows.nth(4);
  await expect(selectedRow).toHaveAttribute("aria-selected", "true");
  await expect(selectedRow).toHaveCSS("background-color", system.highlight);
  await expect(selectedRow).toHaveCSS("color", system.highlightText);

  // Navigating to the selected row via keyboard draws HighlightText inset outline so focus stays visible over Highlight fill
  await page.keyboard.press("ArrowDown"); // ui
  await page.keyboard.press("ArrowDown"); // J3Button.vue
  await page.keyboard.press("ArrowDown"); // skips locked.css -> tokens.css (selected)
  await expect(selectedRow).toBeFocused();
  await expect(selectedRow).toHaveCSS("background-color", system.highlight);
  await expect(selectedRow).toHaveCSS("color", system.highlightText);
  await expect(selectedRow).toHaveCSS("outline-style", "solid");
  await expect(selectedRow).toHaveCSS("outline-width", "1px");
  await expect(selectedRow).toHaveCSS("outline-offset", "-3px");
  await expect(selectedRow).toHaveCSS("outline-color", system.highlightText);
});

test("J3Disclosure and J3Tree hydrate live SSR open and closed states with zero warnings", verification({
  component: "j3disclosure", category: "rendering",
  states: ["closed", "open", "expanded", "collapsed"], variants: ["default"],
  note: "Live renderToString + createSSRApp hydration for both J3Disclosure (closed and open) and J3Tree (expanded and collapsed) with zero console warnings or hydration mismatches, followed by real client interaction.",
}), async ({ page }) => {
  const warnings = [];
  const errors = [];
  page.on("console", msg => {
    if (msg.type() === "warning") warnings.push(msg.text());
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", err => errors.push(err.message));

  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/disclosure-tree-ssr.ts").then(() => undefined));

  const host = page.locator("#disclosure-tree-ssr");
  await expect(host.locator("#ssr-disclosure-closed .j3-disclosure-trigger")).toHaveAttribute("aria-expanded", "false");
  await expect(host.locator("#ssr-disclosure-closed .j3-disclosure-body")).toHaveCount(0);
  await expect(host.locator("#ssr-disclosure-open .j3-disclosure-trigger")).toHaveAttribute("aria-expanded", "true");
  await expect(host.locator("#ssr-disclosure-open .j3-disclosure-body")).toHaveText("Open body text");
  await expect(host.locator("#ssr-tree-open [role='treeitem']")).toHaveCount(4);
  await expect(host.locator("#ssr-tree-closed [role='treeitem']")).toHaveCount(2);

  await page.evaluate(() => window.hydrate());
  await expect.poll(() => page.evaluate(() => window.ssrHydrated)).toBe(true);
  expect(warnings).toEqual([]);
  expect(errors).toEqual([]);

  // Post-hydration interactivity on both components
  await host.locator("#ssr-disclosure-closed .j3-disclosure-trigger").click();
  await expect(host.locator("#ssr-disclosure-closed .j3-disclosure-body")).toHaveText("Closed body text");
  await host.locator("#ssr-disclosure-open .j3-disclosure-trigger").click();
  await expect(host.locator("#ssr-disclosure-open .j3-disclosure-body")).toHaveCount(0);

  await host.locator("#ssr-tree-open [role='treeitem']").nth(2).click();
  await expect(host.locator("#ssr-tree-open [role='treeitem']").nth(2)).toHaveAttribute("aria-selected", "true");
  await host.locator("#ssr-tree-closed [role='treeitem']").nth(0).click();
  await expect(host.locator("#ssr-tree-closed [role='treeitem']")).toHaveCount(4);
  await expect(host.locator("#ssr-dt-state")).toHaveText("true|false|final|release");
});
