import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  canvas: "rgb(0, 0, 0)",
  hover: "rgb(13, 7, 7)",
  control: "rgb(200, 26, 26)",
  active: "rgb(229, 57, 53)",
  line: "rgb(72, 43, 43)",
  edge: "rgb(152, 111, 114)",
  text: "rgb(233, 148, 153)",
  heading: "rgb(244, 238, 238)",
  bright: "rgb(255, 162, 167)",
  muted: "rgb(189, 120, 125)",
  subtle: "rgb(166, 106, 110)",
  backdrop: "rgba(0, 0, 0, 0.65)",
  titleLine: "rgb(125, 19, 16)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/command-palette.ts").then(() => undefined));
  const root = page.locator("#command-palette-fixture");
  await expect(root.locator("#open-palette")).toBeVisible();
  return root;
};

test("J3CommandPalette modal lifecycle, keyboard navigation, filtering, highlight, clear and focus rings match v1.38", verification({
  component: "j3commandpalette", category: "keyboard",
  states: ["open", "active-match", "empty-results", "focus-visible"],
  variants: ["desktop-modal", "inline-specimen"],
  note: "Chromium live modal open/close, showModal(), color.v5.backdrop, filtering, match highlight, ArrowUp/ArrowDown wrap, Enter select, Escape & Close focus return, Tab trap, and focus rings (Close button 2 px, Clear button -1 px, input box active border, J3ScrollArea viewport -3 px).",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);

  // Inline specimens render both inventory states on approved v5 roles.
  const specActive = root.locator("#specimen-active");
  await expect(specActive).toBeVisible();
  await expect(specActive).toHaveCSS("background-color", V138.canvas);
  await expect(specActive).toHaveCSS("border-top-color", V138.line);
  expect(Math.round((await specActive.locator(".j3-command-palette-input-box").boundingBox()).height)).toBe(24);
  await expect(specActive.locator("[role='option']")).toHaveCSS("background-color", V138.hover);
  await expect(specActive.locator("[role='option']")).toHaveCSS("color", V138.heading);
  await expect(specActive.locator(".j3-command-palette-scroll")).toHaveCSS("border-bottom-color", V138.control);

  const specEmpty = root.locator("#specimen-empty");
  await expect(specEmpty.locator("p[role='status']")).toHaveText("No matches. Try a shorter search.");

  // selectable={false} makes composed results non-selectable under the default provider (a2.5).
  const specNonSelectable = root.locator("#specimen-nonselectable");
  await expect(specNonSelectable.locator("[role='option']")).toHaveCSS("user-select", "none");
  await expect(specNonSelectable.locator("input[role='combobox']")).toHaveCSS("user-select", "text");

  // Open live modal via trigger button.
  const trigger = root.locator("#open-palette");
  await trigger.focus();
  await trigger.click();

  const dialog = page.locator("dialog#live-palette[open]");
  await expect(dialog).toBeVisible();
  // Live dialog stays inside its J3Provider ancestor (no Teleport to body).
  expect(await dialog.evaluate((el) => Boolean(el.closest(".j3-provider")))).toBe(true);
  await expect(dialog).toHaveCSS("border-top-color", V138.control);
  await expect(dialog).toHaveCSS("background-color", V138.canvas);

  // Backdrop uses color.v5.backdrop (rgba(0, 0, 0, 0.65)).
  const backdropBg = await dialog.evaluate((el) => getComputedStyle(el, "::backdrop").backgroundColor);
  expect(backdropBg).toBe(V138.backdrop);

  // The first group label stands 16 px below the top, each later one 4 px below the row before it (html:4992, 1749).
  const groupLabels = dialog.locator(".j3-command-palette-group");
  await expect(groupLabels).toHaveCount(3);
  expect(await groupLabels.evaluateAll((els) => els.map((el) => getComputedStyle(el).marginTop))).toEqual(["16px", "4px", "4px"]);

  // Header divider line uses color.v5.title-line (#7d1310).
  const headerAfterBg = await dialog.locator(".j3-command-palette-header").evaluate(
    (el) => getComputedStyle(el, "::after").backgroundColor,
  );
  expect(headerAfterBg).toBe(V138.titleLine);

  // Input is auto-focused on open, input-box shows active red border, input itself has no outline.
  const input = dialog.locator("input[role='combobox']");
  await expect(input).toBeFocused();
  await expect(dialog.locator(".j3-command-palette-input-box")).toHaveCSS("border-top-color", V138.active);
  await expect(input).toHaveCSS("outline-style", "none");

  // Selected and unselected options share identical padding/gap so labels never shift sideways (D-104).
  const activeLabelBox = await dialog.locator("[role='option'][aria-selected='true'] .j3-command-palette-label").boundingBox();
  const inactiveLabelBox = await dialog.locator("[role='option'][aria-selected='false'] .j3-command-palette-label").first().boundingBox();
  expect(activeLabelBox.x).toBe(inactiveLabelBox.x);

  // Type to filter, check highlight and Clear button focus ring (-1 px) and Close button focus ring (2 px).
  await page.keyboard.type("colour");
  await expect(dialog.locator("[role='option']")).toHaveCount(1);
  const mark = dialog.locator("mark.j3-match").first();
  await expect(mark).toHaveText("Colour");
  await expect(mark).toHaveCSS("color", V138.heading);
  await expect(mark).toHaveCSS("font-weight", "700");

  // Tab from input -> Clear button (-1 px ring) -> Close button (2 px ring) -> wraps back to input (Tab trap).
  await page.keyboard.press("Tab");
  const clearBtn = dialog.locator(".j3-command-palette-clear");
  await expect(clearBtn).toBeFocused();
  const clearRing = await clearBtn.evaluate((el) => {
    const s = getComputedStyle(el);
    return { fv: el.matches(":focus-visible"), style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset };
  });
  expect(clearRing).toEqual({ fv: true, style: "solid", width: "1px", color: V138.active, offset: "-1px" });

  await page.keyboard.press("Tab");
  const closeBtn = dialog.locator(".j3-command-palette-close");
  await expect(closeBtn).toBeFocused();
  const closeRing = await closeBtn.evaluate((el) => {
    const s = getComputedStyle(el);
    return { fv: el.matches(":focus-visible"), style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset };
  });
  expect(closeRing).toEqual({ fv: true, style: "solid", width: "1px", color: V138.active, offset: "2px" });

  // Tab from last control wraps back to first focusable inside dialog.
  await page.keyboard.press("Tab");
  const wrapped = await dialog.evaluate((el) => el.contains(document.activeElement));
  expect(wrapped).toBe(true);

  // Clear restores all 22 items and refocuses input; scrolling viewport has -3 px ring on keyboard focus.
  await clearBtn.click();
  await expect(input).toBeFocused();
  await expect(dialog.locator("[role='option']")).toHaveCount(22);

  // Verify scrolling viewport ring (-3 px) when tabbed to.
  const scrollVp = dialog.locator(".j3-command-palette-scroll > .j3-scroll-area-viewport");
  await expect(scrollVp).toHaveAttribute("tabindex", "0");
  await page.keyboard.press("Tab");
  await expect(scrollVp).toBeFocused();
  const scrollRing = await scrollVp.evaluate((el) => {
    const s = getComputedStyle(el);
    return { fv: el.matches(":focus-visible"), style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset };
  });
  expect(scrollRing).toEqual({ fv: true, style: "solid", width: "1px", color: V138.active, offset: "-3px" });

  // Return to input, verify real ArrowUp/ArrowDown wrapping (a2.10), scroll below fold then filter to verify
  // query reset scrolls row 0 back into view (a2.6), then select with Enter and close.
  await input.focus();
  const options = dialog.locator("[role='option']");
  await expect(options.nth(0)).toHaveAttribute("aria-selected", "true");
  // ArrowUp from index 0 wraps to last option (index 21).
  await page.keyboard.press("ArrowUp");
  await expect(options.nth(21)).toHaveAttribute("aria-selected", "true");
  // Wait for scrollIntoView to move the results viewport below the fold.
  const scrolledBelowFold = await scrollVp.evaluate((el) => el.scrollTop > 0);
  expect(scrolledBelowFold).toBe(true);

  // Typing a query that leaves a long list (18 items) resets active to 0 and scrolls row 0 back into view (a2.6).
  await page.keyboard.type("Command");
  await expect(options).toHaveCount(18);
  await expect(options.nth(0)).toHaveAttribute("aria-selected", "true");
  // Home/End stay native query caret editing and leave the active result unchanged (a5.4).
  await page.keyboard.press("Home");
  expect(await input.evaluate((el) => el.selectionStart)).toBe(0);
  await expect(options.nth(0)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("End");
  expect(await input.evaluate((el) => el.selectionStart)).toBe("Command".length);
  await expect(options.nth(0)).toHaveAttribute("aria-selected", "true");
  const row0Visible = await dialog.evaluate((el) => {
    const vp = el.querySelector(".j3-command-palette-scroll > .j3-scroll-area-viewport").getBoundingClientRect();
    const row0 = el.querySelector("[role='option']").getBoundingClientRect();
    return row0.top >= vp.top - 1 && row0.bottom <= vp.bottom + 1;
  });
  expect(row0Visible).toBe(true);

  // Clear query back to 22 items, wrap ArrowUp -> last (21) -> ArrowDown -> first (0), then ArrowDown -> index 1.
  await clearBtn.click();
  await expect(options).toHaveCount(22);
  await page.keyboard.press("ArrowUp");
  await expect(options.nth(21)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowDown");
  await expect(options.nth(0)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowDown");
  await expect(options.nth(1)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => window.selected)).toEqual(["Colour roles"]);

  // Reopen, Escape closes and returns focus to trigger.
  await trigger.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();

  // Reopen, backdrop click closes.
  await trigger.click();
  await expect(dialog).toBeVisible();
  await page.mouse.click(10, 10);
  await expect(dialog).toBeHidden();

  // J3Provider motion='reduce' and locale/lang inherit natively on the open live modal (a2.4).
  await root.locator("#open-reduced-palette").click();
  const reducedDialog = page.locator("dialog#reduced-palette[open]");
  await expect(reducedDialog).toBeVisible();
  await expect(reducedDialog).toHaveCSS("animation-name", "none");
  const inheritedLang = await reducedDialog.evaluate((el) => ({
    inProvider: Boolean(el.closest("#reduced-provider.j3-provider")),
    lang: el.closest("[lang]")?.getAttribute("lang"),
    motion: el.closest(".j3-provider")?.getAttribute("data-j3-motion"),
  }));
  expect(inheritedLang).toEqual({ inProvider: true, lang: "es-ES", motion: "reduce" });
  await page.keyboard.press("Escape");
  await expect(reducedDialog).toBeHidden();
});

test("J3CommandPalette preserves Highlight and HighlightText under forced-colors with filtered custom row icons", verification({
  component: "j3commandpalette", category: "appearance",
  states: ["open", "active-match", "focus-visible"],
  variants: ["forced-colors-active"],
  note: "Chromium forced-colors: active: focused combobox border uses Highlight, active option uses Highlight background and HighlightText foreground across custom icon, label, details and match mark, and Clear focus outline uses Highlight.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ forcedColors: "active" });
  const root = await fixture(page);
  await root.locator("#open-palette").click();

  const dialog = page.locator("dialog#live-palette[open]");
  await expect(dialog).toBeVisible();
  await page.keyboard.type("tokens");
  await expect(dialog.locator("[role='option']")).toHaveCount(3);

  const systemColors = await page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.cssText = "forced-color-adjust: none; background: Highlight; color: HighlightText; border: 1px solid Highlight;";
    document.body.appendChild(probe);
    const s = getComputedStyle(probe);
    const result = { highlight: s.backgroundColor, highlightText: s.color };
    probe.remove();
    return result;
  });

  // Focused combobox input-box border uses Highlight.
  await expect(dialog.locator(".j3-command-palette-input-box")).toHaveCSS("border-top-color", systemColors.highlight);

  // Active option row uses Highlight background and HighlightText foreground across custom icon, label, details, and mark.
  const activeOption = dialog.locator("[role='option'][aria-selected='true']");
  await expect(activeOption).toHaveCSS("background-color", systemColors.highlight);
  await expect(activeOption).toHaveCSS("color", systemColors.highlightText);
  await expect(activeOption.locator(".j3-command-palette-tick")).toHaveCSS("color", systemColors.highlightText);
  await expect(activeOption.locator(".j3-command-palette-tick svg")).toBeVisible();
  await expect(activeOption.locator(".j3-command-palette-label")).toHaveCSS("color", systemColors.highlightText);
  await expect(activeOption.locator(".j3-command-palette-details")).toHaveCSS("color", systemColors.highlightText);
  await expect(activeOption.locator("mark.j3-match").nth(0)).toHaveCSS("color", systemColors.highlightText);
  await expect(activeOption.locator("mark.j3-match").nth(1)).toHaveCSS("color", systemColors.highlightText);

  // Clear button focus-visible outline uses Highlight.
  await page.keyboard.press("Tab");
  const clearBtn = dialog.locator(".j3-command-palette-clear");
  await expect(clearBtn).toBeFocused();
  await expect(clearBtn).toHaveCSS("outline-color", systemColors.highlight);

  // Clearing restores the full overflowing list; Tab to the results scroll viewport and verify Highlight outline (a5.2).
  await clearBtn.click();
  const scrollVp = dialog.locator(".j3-command-palette-scroll > .j3-scroll-area-viewport");
  await expect(scrollVp).toHaveAttribute("tabindex", "0");
  await page.keyboard.press("Tab");
  await expect(scrollVp).toBeFocused();
  await expect(scrollVp).toHaveCSS("outline-color", systemColors.highlight);
});

test("J3CommandPalette exposes the conditional body scroll viewport tab stop and ring at constrained desktop height (a5.1)", verification({
  component: "j3commandpalette", category: "keyboard",
  states: ["open", "focus-visible"], variants: ["constrained-height"],
  note: "Chromium 1280x300 constrained desktop viewport: outer .j3-command-palette-body scroll viewport becomes tabindex=0, sits in Tab order before the search input, and draws J3ScrollArea's 1px solid -3px focus ring.",
}), async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 300 },
    colorScheme: "dark",
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  try {
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/command-palette.ts").then(() => undefined));
    await page.locator("#open-palette").click();

    const dialog = page.locator("dialog#live-palette[open]");
    await expect(dialog).toBeVisible();
    const bodyVp = dialog.locator(".j3-command-palette-body > .j3-scroll-area-viewport");
    const closeBtn = dialog.locator(".j3-command-palette-close");
    await expect(bodyVp).toHaveAttribute("tabindex", "0");

    // Shift+Tab from the focused search input lands on the outer body scroll viewport with J3ScrollArea's -3px ring.
    await page.keyboard.press("Shift+Tab");
    await expect(bodyVp).toBeFocused();
    await expect(bodyVp).toHaveCSS("outline-style", "solid");
    await expect(bodyVp).toHaveCSS("outline-width", "1px");
    await expect(bodyVp).toHaveCSS("outline-color", V138.active);
    await expect(bodyVp).toHaveCSS("outline-offset", "-3px");
    expect(await bodyVp.evaluate((el) => el.matches(":focus-visible"))).toBe(true);

    // One more Shift+Tab lands on the Close button.
    await page.keyboard.press("Shift+Tab");
    await expect(closeBtn).toBeFocused();
  } finally {
    await context.close();
  }
});

test("J3CommandPalette takes the full screen on coarse-pointer phones and preserves docs search groups", verification({
  component: "j3commandpalette", category: "reflow",
  states: ["open"], variants: ["phone-412-touch", "search-docs"],
  note: "Chromium 412x915 touch/mobile context: open dialog fills 100vw x viewport height with 0 border, sticky footer, scrollable results beneath query, and section grouping when title is Search docs.",
}), async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 412, height: 915 },
    hasTouch: true,
    isMobile: true,
    colorScheme: "dark",
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  try {
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/command-palette.ts").then(() => undefined));
    await page.locator("#open-palette").click();

    const dialog = page.locator("dialog#live-palette[open]");
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box).toEqual({ x: 0, y: 0, width: 412, height: 915 });
    await expect(dialog).toHaveCSS("border-top-width", "0px");
    await expect(dialog.locator(".j3-command-palette-footer")).toHaveCSS("position", "sticky");

    await page.locator("dialog#live-palette .j3-command-palette-close").click();
    await expect(dialog).toBeHidden();

    // Verify phone Search docs grouping.
    await page.locator("#open-docs-palette").click();
    const docsDlg = page.locator("dialog#docs-palette[open]");
    await expect(docsDlg).toBeVisible();
    await docsDlg.locator("input[role='combobox']").fill("token");
    const labels = await docsDlg.locator("[role='option']").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
    expect(labels).toEqual(["Token guide", "Badge token", "Alert box"]);
  } finally {
    await context.close();
  }
});

test("J3CommandPalette hydrates server-rendered markup without mismatches or console errors", verification({
  component: "j3commandpalette", category: "rendering",
  states: ["open", "active-match", "empty-results"], variants: ["ssr-hydration", "live-modal-open", "live-modal-closed"],
  note: "Chromium real @vue/server-renderer renderToString + createSSRApp hydration check for inline specimens AND public live modals (open=false and open=true without j3-specimen), asserting zero hydration warnings or errors and a single dialog per host.",
}), async ({ page }) => {
  const issues = [];
  page.on("console", (msg) => {
    if (msg.type() === "warning" || msg.type() === "error") issues.push(msg.text());
  });
  page.on("pageerror", (err) => issues.push(String(err)));

  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/command-palette-ssr.ts").then(() => undefined));
  const before = await page.evaluate(() => ({
    specimen: window.ssrHtml,
    liveClosed: window.liveClosedHtml,
    liveOpen: window.liveOpenHtml,
  }));
  expect(before.specimen).toContain("Open tokens");
  expect(before.specimen).toContain("No matches. Try a shorter search.");
  expect(before.liveClosed).toContain("<dialog");
  expect(before.liveOpen).toContain("<dialog");
  expect(before.liveOpen).toContain("Open tokens");

  // Hydrate inline specimens.
  await page.evaluate(() => window.hydrate());
  expect(await page.evaluate(() => window.ssrHydrated)).toBe(true);
  await expect(page.locator("#ssr-cp-active [role='option']")).toHaveCount(1);
  await expect(page.locator("#ssr-cp-empty p[role='status']")).toHaveText("No matches. Try a shorter search.");

  // Hydrate public live modal (open=false, without j3-specimen).
  await page.evaluate(() => window.hydrateLiveClosed());
  expect(await page.evaluate(() => window.liveClosedHydrated)).toBe(true);
  await expect(page.locator("#command-palette-ssr-live-closed dialog#ssr-live-closed")).toHaveCount(1);
  await expect(page.locator("dialog#ssr-live-closed")).toHaveCount(1);
  await expect(page.locator("dialog#ssr-live-closed")).toBeHidden();

  // Hydrate public live modal (open=true, without j3-specimen).
  await page.evaluate(() => window.hydrateLiveOpen());
  expect(await page.evaluate(() => window.liveOpenHydrated)).toBe(true);
  await expect(page.locator("#command-palette-ssr-live-open dialog#ssr-live-open[open]")).toHaveCount(1);
  await expect(page.locator("dialog#ssr-live-open")).toHaveCount(1);
  await expect(page.locator("dialog#ssr-live-open [role='option']")).toHaveCount(1);

  expect(issues).toEqual([]);
});

test("J3CommandPalette holds the page still while open and survives a text drag that ends outside", verification({
  component: "j3commandpalette", category: "reflow",
  states: ["open"], variants: ["desktop-modal", "tall-page"],
  note: "Chromium mouse wheel over the backdrop and the header on a tall page (scroll.behaviour): the page does not move while the palette is open and scrolls again after it closes. A mouse drag that selects the query and ends on the backdrop keeps the palette open; a press on the backdrop closes it.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fixture(page);
  await page.evaluate(() => {
    const tall = document.body.appendChild(document.createElement("div"));
    tall.style.height = "3000px";
  });
  const scrollY = () => page.evaluate(() => window.scrollY);
  const turnWheel = async (x, y) => {
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, 200);
    // Long enough for a scroll to show and for the next turn to be a new gesture: Chromium keeps one on its scroller.
    await page.waitForTimeout(700);
  };

  await turnWheel(10, 10);
  await expect.poll(scrollY).toBeGreaterThan(0);
  const before = await scrollY();

  await page.evaluate(() => window.setOpen(true));
  const dialog = page.locator("dialog#live-palette[open]");
  const input = dialog.locator("input[role='combobox']");
  await expect(input).toBeFocused();
  await turnWheel(10, 10);
  expect(await scrollY()).toBe(before);
  const header = await dialog.locator(".j3-command-palette-header").boundingBox();
  await turnWheel(header.x + header.width / 2, header.y + header.height / 2);
  expect(await scrollY()).toBe(before);

  // Select the query with the mouse and let go over the backdrop.
  await page.keyboard.type("command");
  const box = await input.boundingBox();
  await page.mouse.move(box.x + box.width - 4, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(10, 10, { steps: 8 });
  await page.mouse.up();
  expect(await input.evaluate((el) => el.selectionEnd - el.selectionStart)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.openState)).toBe(true);
  await expect(dialog).toBeVisible();
  await expect(input).toHaveValue("command");

  await page.mouse.click(10, 10);
  await expect(page.locator("dialog#live-palette")).toBeHidden();
  expect(await scrollY()).toBe(before);
  await turnWheel(10, 10);
  await expect.poll(scrollY).toBeGreaterThan(before);
});
