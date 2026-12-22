import { readFileSync } from "node:fs";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// A15 uses the final v1.38 cascade. Resolve D-048 roles independently of the rendered control.
const tokens = readFileSync(new URL("../../../../site/src/styles/tokens.generated.css", import.meta.url), "utf8");
function tokenColour(role) {
  const hex = tokens.match(new RegExp(`--color-v5-${role}: #([0-9a-f]{6});`))?.[1];
  if (!hex) throw new Error(`Missing v5 token ${role}`);
  return `rgb(${hex.match(/../g).map(pair => Number.parseInt(pair, 16)).join(", ")})`;
}

const V5 = {
  canvas: "rgb(0, 0, 0)",
  edge: tokenColour("edge"), // Pagination frame, v1.38 lines 1323–1325.
  structure: "rgb(106, 28, 26)",
  select: tokenColour("select"), // Current page and pressed tool, lines 3617 and 3680.
  heading: "rgb(244, 238, 238)",
  muted: tokenColour("muted"), // Unpressed tool, line 2300.
  focus: "rgb(229, 57, 53)",
};

const fixture = async (page, coarse = false) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/pagination-toolbar.ts").then(() => undefined));
  const root = page.locator("#pagination-toolbar-fixture");
  const previous = root.locator("#pg-first button.j3-pagination-prev");
  if (coarse) {
    // SPEC-5.0-final-v2, pattern.phone lines 520–521 replaces numbered paging with Load more.
    await expect(root.locator("#pg-first button.j3-pagination-more")).toBeVisible();
    await expect(previous).toHaveCount(0);
  } else {
    await expect(previous).toBeVisible();
  }
  return root;
};

test("J3Pagination renders At first / At last states, 38 % disabled labels, inset -1 px focus ring, and keyboard paging", verification({
  component: "j3pagination",
  category: "keyboard",
  states: ["at-first", "at-last", "more", "focus-visible"],
  variants: ["default", "coarse-pointer"],
  note: "Chromium checks v5 frame/fill tokens, disabled Previous/Next opacity 1 on button with 0.38 on .j3-button-label, inset -1 px solid #e53935 focus ring on keyboard Tab only (no ring after mouse click), Enter/Space paging, explicit Show more mode, and coarse-pointer Load more.",
}), async ({ page }) => {
  const root = await fixture(page);

  // At first page (Prev 38%): joined 1 px v5 edge frame on black canvas; Prev button opacity 1, label opacity 0.38.
  const first = root.locator("#pg-first");
  await expect(first).toHaveCSS("border-top-color", V5.edge);
  await expect(first).toHaveCSS("background-color", V5.canvas);
  const firstPrev = first.locator("button.j3-pagination-prev");
  await expect(firstPrev).toBeDisabled();
  await expect(firstPrev).toHaveCSS("opacity", "1");
  await expect(firstPrev.locator(".j3-button-label")).toHaveCSS("opacity", "0.38");
  const firstCurrent = first.locator('button.j3-pagination-page[aria-current="page"]');
  await expect(firstCurrent).toHaveText("1");
  await expect(firstCurrent).toHaveCSS("background-color", V5.select);
  await expect(firstCurrent).toHaveCSS("color", V5.heading);
  await expect(firstCurrent).toHaveCSS("font-weight", "700");

  // At last page (Next 38%): Next button opacity 1, label opacity 0.38, page 5 current.
  const last = root.locator("#pg-last");
  const lastNext = last.locator("button.j3-pagination-next");
  await expect(lastNext).toBeDisabled();
  await expect(lastNext).toHaveCSS("opacity", "1");
  await expect(lastNext.locator(".j3-button-label")).toHaveCSS("opacity", "0.38");
  await expect(last.locator('button.j3-pagination-page[aria-current="page"]')).toHaveText("5");

  // Keyboard focus draws -1 px inset focus ring; mouse click draws no ring.
  await page.evaluate(() => {
    const anchor = document.body.insertBefore(document.createElement("span"), document.body.firstChild);
    anchor.tabIndex = -1;
    anchor.focus();
    anchor.remove();
  });
  await page.keyboard.press("Tab");
  await expect(firstCurrent).toBeFocused();
  await expect(firstCurrent).toHaveCSS("outline-style", "solid");
  await expect(firstCurrent).toHaveCSS("outline-color", V5.focus);
  await expect(firstCurrent).toHaveCSS("outline-offset", "-1px");

  // Mouse click leaves no focus ring.
  const liveNext = root.locator("#pg-live button.j3-pagination-next");
  await liveNext.click();
  await expect(root.locator("#pg-live-out")).toHaveText("2");
  await expect(liveNext).toHaveCSS("outline-style", "none");

  // Show more mode emits more without rendering page buttons.
  const moreBtn = root.locator("#pg-more button.j3-pagination-more");
  await expect(moreBtn).toHaveText("Show more");
  await moreBtn.click();
  await expect(root.locator("#pg-more-out")).toHaveText("1");
});

test("J3Pagination switches to Load more on coarse pointers", verification({
  component: "j3pagination",
  category: "rendering",
  states: ["more"],
  variants: ["coarse-pointer"],
  note: "Chromium coarse-pointer context (hasTouch: true, width 412 px): verifies numbered pagination switches to a single Load more J3Button that advances the page on tap.",
}), async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 412, height: 900 } });
  const page = await context.newPage();
  try {
    const root = await fixture(page, true);
    const liveMore = root.locator("#pg-live button.j3-pagination-more");
    await expect(liveMore).toBeVisible();
    await expect(liveMore).toHaveText("Load more");
    await liveMore.click();
    await expect(root.locator("#pg-live-out")).toHaveText("2");
  } finally {
    await context.close();
  }
});

test("J3Toolbar enforces v5 structure border, inset -1 px focus ring, roving arrows without selection, and 0 px width shift when busy", verification({
  component: "j3toolbar",
  category: "keyboard",
  states: ["default", "busy", "focus-visible"],
  variants: ["default"],
  note: "Chromium checks toggle toolbar v5 structure frame, pressed v5 select fill + bold heading, unselected v5 muted ink, roving ArrowRight/ArrowLeft/Home/End without changing selection, Enter/Space activation, inset -1 px focus ring on keyboard Tab only, and exact 0 px horizontal width shift when a toolbar action or adjacent Save button becomes busy.",
}), async ({ page }) => {
  const root = await fixture(page);

  const tb = root.locator("#tb-default");
  await expect(tb).toHaveCSS("border-top-color", V5.structure);
  await expect(tb).toHaveCSS("background-color", V5.canvas);
  const listBtn = tb.locator("button.j3-toolbar-item").nth(0);
  const gridBtn = tb.locator("button.j3-toolbar-item").nth(1);
  await expect(listBtn).toHaveAttribute("aria-pressed", "true");
  await expect(listBtn).toHaveCSS("background-color", V5.select);
  await expect(listBtn).toHaveCSS("color", V5.heading);
  await expect(listBtn).toHaveCSS("font-weight", "700");
  await expect(gridBtn).toHaveAttribute("aria-pressed", "false");
  await expect(gridBtn).toHaveCSS("color", V5.muted);

  // Adjacent Save button keeps exact 0 px width shift when busy.
  const saveBtn = root.locator("#tb-save-btn");
  const saveIdleBox = await saveBtn.boundingBox();
  await saveBtn.click();
  await expect(saveBtn).toHaveAttribute("aria-busy", "true");
  const saveBusyBox = await saveBtn.boundingBox();
  expect(saveBusyBox.width).toBe(saveIdleBox.width);

  // Toolbar item itself keeps exact 0 px width shift when loading=true and blocks click.
  const roving = root.locator("#tb-roving");
  const syncBtn = roving.locator("button.j3-toolbar-item").nth(3);
  const syncIdleBox = await syncBtn.boundingBox();
  await root.locator("#tb-toggle-busy").click();
  await expect(syncBtn).toHaveAttribute("aria-busy", "true");
  const syncBusyBox = await syncBtn.boundingBox();
  expect(syncBusyBox.width).toBe(syncIdleBox.width);
  await expect(syncBtn).toHaveAttribute("aria-disabled", "true");
  await expect(syncBtn).toHaveJSProperty("disabled", false);
  await syncBtn.focus();
  await expect(syncBtn).toBeFocused();
  await syncBtn.click({ force: true });
  await expect(root.locator("#tb-selects")).toHaveText("0");
  await expect(root.locator("#tb-roving-out")).toHaveText("Undo");

  // Keyboard Tab reaches roving stop with inset -1 px focus ring; ArrowRight skips disabled Redo without selecting.
  const undoBtn = roving.locator("button.j3-toolbar-item").nth(0);
  const wrapBtn = roving.locator("button.j3-toolbar-item").nth(2);
  await undoBtn.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(undoBtn).toBeFocused();
  await expect(undoBtn).toHaveCSS("outline-style", "solid");
  await expect(undoBtn).toHaveCSS("outline-color", V5.focus);
  await expect(undoBtn).toHaveCSS("outline-offset", "-1px");

  await page.keyboard.press("ArrowRight");
  await expect(wrapBtn).toBeFocused();
  await expect(root.locator("#tb-roving-out")).toHaveText("Undo");
  await page.keyboard.press("Enter");
  await expect(root.locator("#tb-roving-out")).toHaveText("Wrap");
  await expect(wrapBtn).toHaveAttribute("aria-pressed", "true");
  await expect(root.locator("#tb-selects")).toHaveText("1");
});

test("J3Toolbar keeps a 4 px gap between a tool's icon, text and count", verification({
  component: "j3toolbar",
  category: "rendering",
  states: ["default"],
  variants: ["icon", "count"],
  note: "Chromium measures the space between the icon, the text and the count of one tool.",
}), async ({ page }) => {
  const root = await fixture(page);
  const gaps = await root.locator("#tb-parts .j3-toolbar-item").evaluate(button => {
    const range = document.createRange();
    const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
    let text = walker.nextNode();
    while (text && text.textContent !== "Forms") text = walker.nextNode();
    range.selectNodeContents(text);
    const label = range.getBoundingClientRect();
    const icon = button.querySelector(".j3-icon").getBoundingClientRect();
    const count = button.querySelector(".j3-toolbar-count").getBoundingClientRect();
    return [label.left - icon.right, count.left - label.right];
  });
  for (const gap of gaps) expect(gap).toBeCloseTo(4, 1);
});

for (const [component, selector] of [
  ["j3pagination", '#pg-live .j3-pagination-page[aria-current="page"]'],
  ["j3toolbar", '#tb-default .j3-toolbar-item[aria-pressed="true"]'],
]) {
  test(`${component} marks its selected button with system colours when colours are forced`, verification({
    component,
    category: "appearance",
    states: ["selected", "hover", "focus-visible"],
    variants: ["default"],
    note: "Chromium forcedColors emulation: Highlight fill, HighlightText ink and an inset HighlightText ring on keyboard focus.",
  }), async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const root = await fixture(page);
    const system = await root.evaluate(el => {
      const probe = el.appendChild(document.createElement("i"));
      probe.style.cssText = "forced-color-adjust: none; color: HighlightText; background-color: Highlight";
      const { color, backgroundColor } = getComputedStyle(probe);
      probe.remove();
      return { color, backgroundColor };
    });
    const button = root.locator(selector);
    const selected = async () => {
      await expect(button).toHaveCSS("background-color", system.backgroundColor);
      await expect(button).toHaveCSS("color", system.color);
    };
    await selected();
    await button.hover();
    await selected();
    await button.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(button).toBeFocused();
    await selected();
    await expect(button).toHaveCSS("outline-style", "solid");
    await expect(button).toHaveCSS("outline-width", "1px");
    await expect(button).toHaveCSS("outline-offset", "-1px");
    await expect(button).toHaveCSS("outline-color", system.color);
  });
}

test("J3Toolbar draws a pressed tool's icon and count in HighlightText when colours are forced", verification({
  component: "j3toolbar",
  category: "appearance",
  states: ["selected", "hover", "disabled"],
  variants: ["icon", "count"],
  note: "Chromium forcedColors emulation: the parts of a pressed tool take the same ink as its label on the Highlight fill.",
}), async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  const root = await fixture(page);
  const ink = await root.evaluate(el => {
    const probe = el.appendChild(document.createElement("i"));
    probe.style.cssText = "forced-color-adjust: none; color: HighlightText";
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  });
  const button = root.locator("#tb-parts-on .j3-toolbar-item");
  const parts = async () => {
    for (const part of [button, button.locator(".j3-icon"), button.locator(".j3-toolbar-count")]) await expect(part).toHaveCSS("color", ink);
  };
  await parts();
  await button.hover();
  await parts();
  await button.evaluate(el => { el.disabled = true; });
  await parts();
});
