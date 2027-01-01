import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  canvas: "rgb(0, 0, 0)",
  control: "rgb(200, 26, 26)",
  active: "rgb(229, 57, 53)",
  line: "rgb(72, 43, 43)",
  text: "rgb(233, 148, 153)",
  rose: "rgb(233, 148, 153)",
  heading: "rgb(244, 238, 238)",
  backdrop: "rgba(0, 0, 0, 0.65)",
  titleLine: "rgb(125, 19, 16)",
  transparent: "rgba(0, 0, 0, 0)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/dialog-drawer.ts").then(() => undefined));
  const root = page.locator("#dialog-drawer-fixture");
  await expect(root.locator("#open-standard")).toBeVisible();
  return root;
};

const ringOf = (locator) =>
  locator.evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      fv: el.matches(":focus-visible"),
      style: s.outlineStyle,
      width: s.outlineWidth,
      color: s.outlineColor,
      offset: s.outlineOffset,
    };
  });

const readSystemColors = (page) =>
  page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.cssText =
      "forced-color-adjust: none; background: Highlight; color: CanvasText; border: 1px solid CanvasText;";
    document.body.appendChild(probe);
    const s = getComputedStyle(probe);
    const result = { highlight: s.backgroundColor, canvasText: s.color };
    probe.remove();
    return result;
  });

test("J3Dialog covers Standard and Submitting states, focus trap, focus return, A14 focus rings, Escape/backdrop/persistent, scroll lock, and v5 tokens", verification({
  component: "j3dialog",
  category: "keyboard",
  states: ["standard", "submitting", "open", "persistent", "focus-visible"],
  variants: ["desktop-modal", "inline-specimen"],
  note: "Chromium live modal lifecycle: role=dialog, aria-modal, aria-labelledby, D-055 color.v5.backdrop, D-058 title line, Tab/Shift+Tab focus trap, focus return to opener, A14 keyboard focus rings on Close (2 px), Cancel (2 px) and primary Publish (1 px, transparent border) with no ring on pointer click, Escape and backdrop dismissal (and persistent guard + drag-from-inside isolation), #190 dim press isolation, scroll lock without horizontal layout shift, Submitting busy action width preservation and close block, and scroll-aware footer divider.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);

  // Inline specimens cover both inventory states on approved v5 roles.
  const stdSpec = root.locator("#specimen-dialog-standard");
  await expect(stdSpec).toBeVisible();
  await expect(stdSpec).toHaveCSS("background-color", V138.canvas);
  await expect(stdSpec).toHaveCSS("border-top-color", V138.line);
  expect(Math.round((await stdSpec.boundingBox()).width)).toBe(400);

  const busySpec = root.locator("#specimen-dialog-busy");
  await expect(busySpec).toBeVisible();
  await expect(busySpec.locator("footer button.j3-button--primary")).toHaveAttribute("aria-busy", "true");

  // Measure page content left and width before open to verify zero horizontal layout shift on scroll lock.
  const triggerBar = root.locator("#trigger-bar");
  const beforeBar = await triggerBar.boundingBox();
  const beforeRect = await root.locator("#open-standard").boundingBox();

  const trigger = root.locator("#open-standard");
  await trigger.focus();
  await trigger.click();

  const dialog = page.locator("dialog#live-dialog-standard[open]");
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("role", "dialog");
  await expect(dialog).toHaveAttribute("aria-modal", "true");
  const labelledBy = await dialog.getAttribute("aria-labelledby");
  expect(labelledBy).toBeTruthy();
  await expect(dialog.locator("h3")).toHaveAttribute("id", labelledBy);
  await expect(dialog).toHaveCSS("background-color", V138.canvas);
  await expect(dialog).toHaveCSS("border-top-color", V138.control);
  expect(await dialog.evaluate((el) => getComputedStyle(el, "::backdrop").backgroundColor)).toBe(V138.backdrop);
  expect(await dialog.locator(".j3-dialog-header").evaluate((el) => getComputedStyle(el, "::after").backgroundColor)).toBe(V138.titleLine);

  // Scroll lock active with no horizontal layout shift.
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe("hidden");
  const duringBar = await triggerBar.boundingBox();
  const duringRect = await root.locator("#open-standard").boundingBox();
  expect(Math.abs(duringRect.x - beforeRect.x)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(duringBar.width - beforeBar.width)).toBeLessThanOrEqual(0.5);

  // Focus trap cycles Cancel -> Publish -> Close -> Cancel, with A14 focus rings on every action.
  const cancelBtn = dialog.locator("#std-cancel");
  const confirmBtn = dialog.locator("#std-confirm");
  const closeBtn = dialog.locator("button.j3-dialog-close");

  await expect(cancelBtn).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(confirmBtn).toBeFocused();
  expect(await ringOf(confirmBtn)).toEqual({ fv: true, style: "solid", width: "1px", color: V138.active, offset: "1px" });
  await expect(confirmBtn).toHaveCSS("border-top-color", V138.transparent);

  await page.keyboard.press("Tab");
  await expect(closeBtn).toBeFocused();
  expect(await ringOf(closeBtn)).toEqual({ fv: true, style: "solid", width: "1px", color: V138.active, offset: "2px" });

  await page.keyboard.press("Tab");
  await expect(cancelBtn).toBeFocused();
  expect(await ringOf(cancelBtn)).toEqual({ fv: true, style: "solid", width: "1px", color: V138.active, offset: "2px" });

  await page.keyboard.press("Shift+Tab");
  await expect(closeBtn).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(confirmBtn).toBeFocused();

  // Escape closes and returns focus to opener, releasing scroll lock cleanly.
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");
  const afterBar = await triggerBar.boundingBox();
  expect(Math.abs(afterBar.width - beforeBar.width)).toBeLessThanOrEqual(0.5);

  // Drag starting inside dialog and releasing on backdrop must NOT dismiss.
  await trigger.click();
  await expect(dialog).toBeVisible();
  const dlgBox = await dialog.boundingBox();
  await page.mouse.move(dlgBox.x + dlgBox.width / 2, dlgBox.y + dlgBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(20, 20);
  await page.mouse.up();
  await expect(dialog).toBeVisible();

  // Backdrop click closes and does NOT leak through to #behind-target (#190 lesson).
  await page.mouse.click(20, 20);
  await expect(dialog).toBeHidden();
  await expect(root.locator("#behind-target")).toHaveText("Behind:0");

  // Persistent dialog blocks Escape and backdrop click, closes via explicit button.
  await root.locator("#open-persistent").click();
  const persistDlg = page.locator("dialog#live-dialog-persistent[open]");
  await expect(persistDlg).toBeVisible();
  await page.keyboard.press("Escape");
  await page.mouse.click(20, 20);
  await expect(persistDlg).toBeVisible();
  await persistDlg.locator("#persist-close").click();
  await expect(persistDlg).toBeHidden();

  // Submitting (busy): busy action preserves width and blocks Escape, backdrop, and Close.
  await root.locator("#open-busy").click();
  const busyDlg = page.locator("dialog#live-dialog-busy[open]");
  await expect(busyDlg).toBeVisible();
  const busyBtn = busyDlg.locator("#busy-publish");
  const busyWidth = (await busyBtn.boundingBox()).width;
  await page.keyboard.press("Escape");
  await page.mouse.click(20, 20);
  await busyDlg.locator("button.j3-dialog-close").click();
  await expect(busyDlg).toBeVisible();
  const pointerCloseRing = await ringOf(busyDlg.locator("button.j3-dialog-close"));
  expect(pointerCloseRing.fv).toBe(false);
  expect(pointerCloseRing.style).toBe("none");
  await page.evaluate(() => window.__setBusySubmitting(false));
  const idleWidth = (await busyBtn.boundingBox()).width;
  expect(Math.abs(busyWidth - idleWidth)).toBeLessThanOrEqual(0.5);
  await page.keyboard.press("Escape");
  await expect(busyDlg).toBeHidden();

  // Long dialog reveals scroll-aware footer divider while underflow exists, and hides at bottom.
  await root.locator("#open-long").click();
  const longDlg = page.locator("dialog#live-dialog-long[open]");
  await expect(longDlg).toBeVisible();
  await expect.poll(() => longDlg.locator(".j3-dialog-footer").evaluate((el) => getComputedStyle(el, "::before").opacity)).toBe("1");
  await longDlg.locator(".j3-dialog-body > .j3-scroll-area-viewport").evaluate((vp) => { vp.scrollTop = vp.scrollHeight; });
  await expect.poll(() => longDlg.locator(".j3-dialog-footer").evaluate((el) => getComputedStyle(el, "::before").opacity)).toBe("0");
  await page.keyboard.press("Escape");
  await expect(longDlg).toBeHidden();
});

test("J3Drawer covers right and left full-height sides on desktop, phone bottom sheet, persistent guard, focus trap/return, and A14 focus rings", verification({
  component: "j3drawer",
  category: "reflow",
  states: ["right-side", "left-side", "phone-bottom-sheet", "phone-left-nav", "persistent", "focus-visible"],
  variants: ["desktop-1440", "phone-412"],
  note: "Chromium desktop 1440x900 full-height 320 px right and left drawers with D-055 backdrop, v5 control frame, Tab focus trap, A14 focus rings on Close (2 px), Reset (2 px) and Apply (1 px), focus return to opener, and persistent guard; phone 412x915 right drawer becomes a full-width bottom sheet anchored at the bottom while left drawer stays a full-height slide-in side panel.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);

  // Inline specimens cover right and left inventory states.
  await expect(root.locator("#specimen-drawer-right")).toBeVisible();
  await expect(root.locator("#specimen-drawer-left")).toBeVisible();

  // Desktop right drawer: 320 px wide, full 900 px height, docked at right edge, with A14 rings and focus return.
  const rightTrigger = root.locator("#open-right-drawer");
  await rightTrigger.focus();
  await rightTrigger.click();
  const rightDrawer = page.locator("dialog#live-drawer-right[open]");
  await expect(rightDrawer).toBeVisible();
  await expect.poll(async () => {
    const b = await rightDrawer.boundingBox();
    return b ? { width: Math.round(b.width), height: Math.round(b.height), right: Math.round(b.x + b.width) } : null;
  }).toEqual({ width: 320, height: 900, right: 1440 });
  await expect(rightDrawer).toHaveCSS("border-top-color", V138.control);
  expect(await rightDrawer.evaluate((el) => getComputedStyle(el, "::backdrop").backgroundColor)).toBe(V138.backdrop);

  const resetBtn = rightDrawer.locator("#drawer-right-reset");
  const applyBtn = rightDrawer.locator("#drawer-right-apply");
  const drawerCloseBtn = rightDrawer.locator("button.j3-dialog-close");
  await expect(resetBtn).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(applyBtn).toBeFocused();
  expect(await ringOf(applyBtn)).toEqual({ fv: true, style: "solid", width: "1px", color: V138.active, offset: "1px" });
  await page.keyboard.press("Tab");
  await expect(drawerCloseBtn).toBeFocused();
  expect(await ringOf(drawerCloseBtn)).toEqual({ fv: true, style: "solid", width: "1px", color: V138.active, offset: "2px" });
  await page.keyboard.press("Tab");
  await expect(resetBtn).toBeFocused();
  expect(await ringOf(resetBtn)).toEqual({ fv: true, style: "solid", width: "1px", color: V138.active, offset: "2px" });

  await page.keyboard.press("Escape");
  await expect(rightDrawer).toBeHidden();
  await expect(rightTrigger).toBeFocused();

  // Desktop left drawer: 320 px wide, full 900 px height, docked at left edge, focus returns on Escape.
  const leftTrigger = root.locator("#open-left-drawer");
  await leftTrigger.focus();
  await leftTrigger.click();
  const leftDrawer = page.locator("dialog#live-drawer-left[open]");
  await expect(leftDrawer).toBeVisible();
  // Advisory 11 (A15): generic live start drawer carries v1.38 html:2194 --line frame.
  await expect(leftDrawer).toHaveCSS("border-top-color", V138.line);
  await expect.poll(async () => {
    const b = await leftDrawer.boundingBox();
    return b ? { width: Math.round(b.width), height: Math.round(b.height), x: Math.round(b.x) } : null;
  }).toEqual({ width: 320, height: 900, x: 0 });
  await page.keyboard.press("Escape");
  await expect(leftDrawer).toBeHidden();
  await expect(leftTrigger).toBeFocused();

  // Persistent drawer blocks Escape and backdrop dismissal.
  await root.locator("#open-persistent-drawer").click();
  const persistDrawer = page.locator("dialog#live-drawer-persistent[open]");
  await expect(persistDrawer).toBeVisible();
  await page.keyboard.press("Escape");
  await page.mouse.click(20, 20);
  await expect(persistDrawer).toBeVisible();
  await persistDrawer.locator("#drawer-persist-close").click();
  await expect(persistDrawer).toBeHidden();

  // Phone 412x915: right drawer becomes a full-width bottom sheet anchored at the bottom edge.
  await page.setViewportSize({ width: 412, height: 915 });
  await rightTrigger.focus();
  await rightTrigger.click();
  await expect(rightDrawer).toBeVisible();
  await expect.poll(async () => {
    const b = await rightDrawer.boundingBox();
    return b ? { width: Math.round(b.width), x: Math.round(b.x), bottom: Math.round(b.y + b.height), shorter: b.height < 915 } : null;
  }).toEqual({ width: 412, x: 0, bottom: 915, shorter: true });
  // Tapping the dim above the bottom sheet closes it without clicking #behind-target (#190) and returns focus.
  await page.mouse.click(20, 20);
  await expect(rightDrawer).toBeHidden();
  await expect(root.locator("#behind-target")).toHaveText("Behind:0");
  await expect(rightTrigger).toBeFocused();

  // Phone 412x915: left drawer stays a full-height slide-in side panel (Browse docs pattern).
  await leftTrigger.focus();
  await leftTrigger.click();
  await expect(leftDrawer).toBeVisible();
  await expect.poll(async () => {
    const b = await leftDrawer.boundingBox();
    return b ? { x: Math.round(b.x), height: Math.round(b.height), width: Math.round(b.width) } : null;
  }).toEqual({ x: 0, height: 915, width: 320 });
  await page.keyboard.press("Escape");
  await expect(leftDrawer).toBeHidden();
  await expect(leftTrigger).toBeFocused();
});

test("J3Dialog and J3Drawer preserve CanvasText frames and Highlight focus outlines (style, width, offset, colour) under forced-colors: active", verification({
  component: "j3dialog",
  category: "appearance",
  states: ["open", "focus-visible", "forced-colors"],
  variants: ["forced-colors-active", "dialog", "drawer"],
  note: "Chromium forced-colors: active on live J3Dialog and J3Drawer: asserts 1 px solid CanvasText modal border, CanvasText header::after title rule, and keyboard focus outline style (solid), width (1 px), offset (2 px on close/secondary/tertiary, 1 px on primary) and colour (Highlight) on close buttons and footer actions.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ forcedColors: "active" });
  const root = await fixture(page);
  const sys = await readSystemColors(page);

  // J3Dialog under forced-colors: active.
  await root.locator("#open-standard").click();
  const dialog = page.locator("dialog#live-dialog-standard[open]");
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS("border-top-style", "solid");
  await expect(dialog).toHaveCSS("border-top-width", "1px");
  await expect(dialog).toHaveCSS("border-top-color", sys.canvasText);
  expect(await dialog.locator(".j3-dialog-header").evaluate((el) => getComputedStyle(el, "::after").backgroundColor)).toBe(sys.canvasText);

  await page.keyboard.press("Tab");
  const confirmBtn = dialog.locator("#std-confirm");
  await expect(confirmBtn).toBeFocused();
  expect(await ringOf(confirmBtn)).toEqual({ fv: true, style: "solid", width: "1px", color: sys.highlight, offset: "1px" });

  await page.keyboard.press("Tab");
  const closeBtn = dialog.locator("button.j3-dialog-close");
  await expect(closeBtn).toBeFocused();
  expect(await ringOf(closeBtn)).toEqual({ fv: true, style: "solid", width: "1px", color: sys.highlight, offset: "2px" });

  await page.keyboard.press("Tab");
  const cancelBtn = dialog.locator("#std-cancel");
  await expect(cancelBtn).toBeFocused();
  expect(await ringOf(cancelBtn)).toEqual({ fv: true, style: "solid", width: "1px", color: sys.highlight, offset: "2px" });

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  // J3Drawer under forced-colors: active.
  await root.locator("#open-right-drawer").click();
  const drawer = page.locator("dialog#live-drawer-right[open]");
  await expect(drawer).toBeVisible();
  await expect(drawer).toHaveCSS("border-top-style", "solid");
  await expect(drawer).toHaveCSS("border-top-width", "1px");
  await expect(drawer).toHaveCSS("border-top-color", sys.canvasText);
  expect(await drawer.locator(".j3-dialog-header").evaluate((el) => getComputedStyle(el, "::after").backgroundColor)).toBe(sys.canvasText);

  await page.keyboard.press("Tab");
  const applyBtn = drawer.locator("#drawer-right-apply");
  await expect(applyBtn).toBeFocused();
  expect(await ringOf(applyBtn)).toEqual({ fv: true, style: "solid", width: "1px", color: sys.highlight, offset: "1px" });

  await page.keyboard.press("Tab");
  const drawerCloseBtn = drawer.locator("button.j3-dialog-close");
  await expect(drawerCloseBtn).toBeFocused();
  expect(await ringOf(drawerCloseBtn)).toEqual({ fv: true, style: "solid", width: "1px", color: sys.highlight, offset: "2px" });

  await page.keyboard.press("Tab");
  const resetBtn = drawer.locator("#drawer-right-reset");
  await expect(resetBtn).toBeFocused();
  expect(await ringOf(resetBtn)).toEqual({ fv: true, style: "solid", width: "1px", color: sys.highlight, offset: "2px" });

  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
});

test("J3Dialog and J3Drawer disable modal, backdrop and footer divider motion under prefers-reduced-motion and J3Provider motion='reduce'", verification({
  component: "j3dialog",
  category: "motion",
  states: ["open", "reduced-motion"],
  variants: ["os-reduce", "provider-reduce", "dialog", "drawer"],
  note: "Chromium reduced-motion check on live J3Dialog and J3Drawer under both OS prefers-reduced-motion: reduce and J3Provider motion='reduce': asserts animation-name none, zero transition duration on modal, ::backdrop, and footer::before, and zero running element animations.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);

  const readMotion = (locator) =>
    locator.evaluate((el) => {
      const self = getComputedStyle(el);
      const backdrop = getComputedStyle(el, "::backdrop");
      const footer = el.querySelector(".j3-dialog-footer");
      const footerRule = footer ? getComputedStyle(footer, "::before") : null;
      const isInstant = (dur) =>
        dur.split(",").every((d) => Number.parseFloat(d.trim()) <= 0.001);
      return {
        animationName: self.animationName,
        transitionInstant: isInstant(self.transitionDuration),
        backdropAnimationName: backdrop.animationName,
        backdropTransitionInstant: isInstant(backdrop.transitionDuration),
        footerRuleTransitionInstant: footerRule ? isInstant(footerRule.transitionDuration) : true,
        runningAnimations: el.getAnimations().length,
      };
    });

  const EXPECTED_REDUCED = {
    animationName: "none",
    transitionInstant: true,
    backdropAnimationName: "none",
    backdropTransitionInstant: true,
    footerRuleTransitionInstant: true,
    runningAnimations: 0,
  };

  // OS prefers-reduced-motion: reduce.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await root.locator("#open-standard").click();
  const dialog = page.locator("dialog#live-dialog-standard[open]");
  await expect(dialog).toBeVisible();
  expect(await readMotion(dialog)).toEqual(EXPECTED_REDUCED);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await root.locator("#open-right-drawer").click();
  const rightDrawer = page.locator("dialog#live-drawer-right[open]");
  await expect(rightDrawer).toBeVisible();
  expect(await readMotion(rightDrawer)).toEqual(EXPECTED_REDUCED);
  await page.keyboard.press("Escape");
  await expect(rightDrawer).toBeHidden();

  await root.locator("#open-left-drawer").click();
  const leftDrawer = page.locator("dialog#live-drawer-left[open]");
  await expect(leftDrawer).toBeVisible();
  // Advisory 11 (A15): generic live start drawer carries v1.38 html:2194 --line frame.
  await expect(leftDrawer).toHaveCSS("border-top-color", V138.line);
  expect(await readMotion(leftDrawer)).toEqual(EXPECTED_REDUCED);
  await page.keyboard.press("Escape");
  await expect(leftDrawer).toBeHidden();

  // J3Provider motion="reduce" with OS reducedMotion: no-preference.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await root.locator("#open-reduced-dialog").click();
  const reducedDialog = page.locator("dialog#live-dialog-reduced[open]");
  await expect(reducedDialog).toBeVisible();
  expect(await readMotion(reducedDialog)).toEqual(EXPECTED_REDUCED);
  await page.keyboard.press("Escape");
  await expect(reducedDialog).toBeHidden();

  await root.locator("#open-reduced-drawer").click();
  const reducedDrawer = page.locator("dialog#live-drawer-reduced[open]");
  await expect(reducedDrawer).toBeVisible();
  expect(await readMotion(reducedDrawer)).toEqual(EXPECTED_REDUCED);
  await page.keyboard.press("Escape");
  await expect(reducedDrawer).toBeHidden();
});

test("J3Dialog and J3Drawer hydrate cleanly from SSR for every state (standard, submitting, right, left, phone bottom sheet) without mismatch warnings", verification({
  component: "j3dialog",
  category: "rendering",
  states: ["standard", "submitting", "right-side", "left-side", "phone-bottom-sheet", "closed", "open"],
  variants: ["ssr-hydration", "desktop-1440", "phone-412"],
  note: "Chromium SSR renderToString + client hydration of specimen, live-closed, live-open (J3Dialog standard & submitting; J3Drawer right & left), and phone 412x915 bottom sheet with zero Vue hydration/mismatch warnings or runtime errors.",
}), async ({ page }) => {
  const warnings = [];
  const errors = [];
  page.on("console", (msg) => {
    if (msg.type() === "warning" || msg.type() === "error") warnings.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(err.message));

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/dialog-drawer-ssr.ts").then(() => undefined));

  const ssr = await page.evaluate(() => ({
    specimen: Boolean(window.ssrHtml),
    closed: Boolean(window.liveClosedHtml),
    open: Boolean(window.liveOpenHtml),
    phoneSheet: Boolean(window.phoneSheetHtml),
  }));
  expect(ssr).toEqual({ specimen: true, closed: true, open: true, phoneSheet: true });

  await page.evaluate(() => {
    window.hydrate();
    window.hydrateLiveClosed();
    window.hydrateLiveOpen();
  });
  await expect(page.locator("#ssr-dialog-standard")).toBeVisible();
  await expect(page.locator("#ssr-dialog-submitting")).toBeVisible();
  await expect(page.locator("#ssr-dialog-submitting footer button.j3-button--primary")).toHaveAttribute("aria-busy", "true");
  await expect(page.locator("#ssr-drawer-right")).toBeVisible();
  await expect(page.locator("#ssr-drawer-left")).toBeVisible();

  // Close the live-open desktop modals before hydrating the phone bottom sheet at 412x915.
  await page.evaluate(() => {
    for (const dlg of document.querySelectorAll("#dialog-drawer-ssr-live-open dialog[open]")) {
      dlg.close();
    }
  });
  await page.setViewportSize({ width: 412, height: 915 });
  await page.evaluate(() => {
    window.hydratePhoneSheet();
  });
  const phoneSheet = page.locator("dialog#ssr-phone-bottom-sheet[open]");
  await expect(phoneSheet).toBeVisible();
  await expect.poll(async () => {
    const b = await phoneSheet.boundingBox();
    return b ? { width: Math.round(b.width), bottom: Math.round(b.y + b.height), shorter: b.height < 915 } : null;
  }).toEqual({ width: 412, bottom: 915, shorter: true });

  expect(errors).toEqual([]);
  expect(warnings.filter((w) => /hydration|mismatch/i.test(w))).toEqual([]);
});

test("J3Dialog and J3Drawer keep titles unclipped, footer buttons and close inside the frame, and scroll overflowing bodies at high text scales on 1440 DPR 2 and real narrow touch viewports (A87.2 / WCAG 1.4.4)", verification({
  component: "j3dialog",
  category: "reflow",
  states: ["submitting", "right-side", "left-side", "open", "phone-bottom-sheet"],
  variants: ["text-scale-130", "text-scale-200", "desktop-1440-dpr2", "phone-412-touch-dpr2"],
  note: "Chromium high text scale proof for ruling A87.2 (WCAG 1.4.4): at 130 % and 200 % root font size in a 1440x900 DPR 2 desktop context and a real 412x915 DPR 2 mobile/touch context (hasTouch, isMobile), J3Dialog and J3Drawer wrap titles without clipping (scrollWidth <= clientWidth and scrollHeight <= clientHeight), keep footer buttons and the Close button inside the frame and hit-test reachable, scroll overflowing dialog and drawer bodies in both live and constrained 120 px parity specimen states, and lift the phone bottom sheet above a shrunken visual viewport.",
}), async ({ browser }, testInfo) => {
  const baseURL = testInfo.project.use.baseURL;

  const assertContainment = async (locator, label) => {
    await locator.scrollIntoViewIfNeeded();
    const metrics = await locator.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const content = el.querySelector(".j3-dialog-content");
      const header = el.querySelector(".j3-dialog-header");
      const headerBox = header.getBoundingClientRect();
      const title = el.querySelector(".j3-dialog-title");
      const titleBox = title.getBoundingClientRect();
      const close = el.querySelector("button.j3-dialog-close");
      const closeBox = close.getBoundingClientRect();
      const hit = document.elementFromPoint(closeBox.left + closeBox.width / 2, closeBox.top + closeBox.height / 2);
      const footer = el.querySelector(".j3-dialog-footer");
      const footerBox = footer ? footer.getBoundingClientRect() : null;
      const footerButtons = footer
        ? [...footer.querySelectorAll("button")].map((btn) => {
            const b = btn.getBoundingClientRect();
            return {
              text: btn.textContent?.trim() ?? "",
              overflowX: btn.scrollWidth - btn.clientWidth,
              inside:
                b.left >= box.left - 0.5 &&
                b.right <= box.right + 0.5 &&
                b.top >= box.top - 0.5 &&
                b.bottom <= box.bottom + 0.5,
            };
          })
        : [];
      return {
        rootOverflowX: el.scrollWidth - el.clientWidth,
        contentOverflowX: content.scrollWidth - content.clientWidth,
        headerOverflowX: header.scrollWidth - header.clientWidth,
        titleOverflowX: title.scrollWidth - title.clientWidth,
        titleOverflowY: title.scrollHeight - title.clientHeight,
        titleInsideHeader:
          titleBox.left >= headerBox.left - 0.5 &&
          titleBox.right <= headerBox.right + 0.5 &&
          titleBox.top >= headerBox.top - 0.5 &&
          titleBox.bottom <= headerBox.bottom + 0.5,
        titleInsideFrame:
          titleBox.left >= box.left - 0.5 &&
          titleBox.right <= box.right + 0.5 &&
          titleBox.top >= box.top - 0.5 &&
          titleBox.bottom <= box.bottom + 0.5,
        closeInside:
          closeBox.left >= box.left - 0.5 &&
          closeBox.right <= box.right + 0.5 &&
          closeBox.top >= box.top - 0.5 &&
          closeBox.bottom <= box.bottom + 0.5,
        closeReachable: Boolean(hit && (hit === close || close.contains(hit))),
        footerOverflowX: footer ? footer.scrollWidth - footer.clientWidth : 0,
        footerInsideFrame: footerBox
          ? footerBox.left >= box.left - 0.5 &&
            footerBox.right <= box.right + 0.5 &&
            footerBox.top >= box.top - 0.5 &&
            footerBox.bottom <= box.bottom + 0.5
          : true,
        footerButtons,
      };
    });
    expect(metrics.rootOverflowX, `${label}: root horizontal overflow`).toBeLessThanOrEqual(1);
    expect(metrics.contentOverflowX, `${label}: content horizontal overflow`).toBeLessThanOrEqual(1);
    expect(metrics.headerOverflowX, `${label}: header horizontal overflow`).toBeLessThanOrEqual(1);
    expect(metrics.titleOverflowX, `${label}: title horizontal clipping`).toBeLessThanOrEqual(1);
    expect(metrics.titleOverflowY, `${label}: title vertical clipping`).toBeLessThanOrEqual(1);
    expect(metrics.titleInsideHeader, `${label}: title inside header`).toBe(true);
    expect(metrics.titleInsideFrame, `${label}: title inside frame`).toBe(true);
    expect(metrics.closeInside, `${label}: close button inside frame`).toBe(true);
    expect(metrics.closeReachable, `${label}: close button hit-test reachable`).toBe(true);
    expect(metrics.footerOverflowX, `${label}: footer horizontal overflow`).toBeLessThanOrEqual(1);
    expect(metrics.footerInsideFrame, `${label}: footer inside frame`).toBe(true);
    for (const btn of metrics.footerButtons) {
      expect(btn.inside, `${label}: footer button "${btn.text}" inside frame`).toBe(true);
      expect(btn.overflowX, `${label}: footer button "${btn.text}" unclipped`).toBeLessThanOrEqual(1);
    }
  };

  const assertBodyScrolls = async (locator, label) => {
    const vp = locator.locator(".j3-dialog-body > .j3-scroll-area-viewport");
    await expect(vp, `${label}: viewport focusable when overflowing`).toHaveAttribute("tabindex", "0");
    const scrolled = await vp.evaluate((el) => {
      el.scrollTop = 120;
      return { canScroll: el.scrollHeight > el.clientHeight, scrollTop: el.scrollTop };
    });
    expect(scrolled.canScroll, `${label}: body overflows vertically`).toBe(true);
    expect(scrolled.scrollTop, `${label}: body scrollTop advances`).toBeGreaterThan(0);
  };

  // 1. Desktop 1440x900 DPR 2 at 130 % and 200 % text scales.
  const desktopCtx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    baseURL,
  });
  try {
    const page = await desktopCtx.newPage();
    const root = await fixture(page);

    for (const scalePct of [130, 200]) {
      await page.evaluate((pct) => {
        document.documentElement.style.fontSize = `${pct}%`;
      }, scalePct);

      // Constrained inline specimens matching v1.38 parity widths (300 px dialog, 120 px Right/Left drawers).
      await page.evaluate(() => {
        document.getElementById("specimen-dialog-busy").style.width = "300px";
        document.getElementById("specimen-drawer-right").style.width = "120px";
        document.getElementById("specimen-drawer-left").style.width = "120px";
      });
      await assertContainment(root.locator("#specimen-dialog-busy"), `specimen-dialog-busy 1440/dpr2 @ ${scalePct}%`);
      await assertContainment(root.locator("#specimen-drawer-right"), `specimen-drawer-right 1440/dpr2 @ ${scalePct}%`);
      await assertContainment(root.locator("#specimen-drawer-left"), `specimen-drawer-left 1440/dpr2 @ ${scalePct}%`);

      // Parity-width (120 px) Right and Left drawer specimens with overflowing body scroll cleanly.
      await assertContainment(root.locator("#specimen-drawer-right-scroll"), `specimen-drawer-right-scroll 1440/dpr2 @ ${scalePct}%`);
      await assertBodyScrolls(root.locator("#specimen-drawer-right-scroll"), `specimen-drawer-right-scroll 1440/dpr2 @ ${scalePct}%`);
      await assertContainment(root.locator("#specimen-drawer-left-scroll"), `specimen-drawer-left-scroll 1440/dpr2 @ ${scalePct}%`);
      await assertBodyScrolls(root.locator("#specimen-drawer-left-scroll"), `specimen-drawer-left-scroll 1440/dpr2 @ ${scalePct}%`);

      // Live overflowing J3Dialog: title, footer buttons, close button, and body scroll.
      await root.locator("#open-long").click();
      const longDlg = page.locator("dialog#live-dialog-long[open]");
      await expect(longDlg).toBeVisible();
      await assertContainment(longDlg, `live-dialog-long 1440/dpr2 @ ${scalePct}%`);
      await assertBodyScrolls(longDlg, `live-dialog-long 1440/dpr2 @ ${scalePct}%`);
      await longDlg.locator("button.j3-dialog-close").click();
      await expect(longDlg).toBeHidden();

      // Live busy J3Dialog: title and Cancel + Publish footer buttons inside frame.
      await root.locator("#open-busy").click();
      const busyDlg = page.locator("dialog#live-dialog-busy[open]");
      await expect(busyDlg).toBeVisible();
      await assertContainment(busyDlg, `live-dialog-busy 1440/dpr2 @ ${scalePct}%`);
      await page.evaluate(() => window.__setBusySubmitting(false));
      await busyDlg.locator("button.j3-dialog-close").click();
      await expect(busyDlg).toBeHidden();

      // Live overflowing J3Drawer (left).
      await root.locator("#open-left-drawer").click();
      const leftDrawer = page.locator("dialog#live-drawer-left[open]");
      await expect(leftDrawer).toBeVisible();
      await assertContainment(leftDrawer, `live-drawer-left 1440/dpr2 @ ${scalePct}%`);
      await assertBodyScrolls(leftDrawer, `live-drawer-left 1440/dpr2 @ ${scalePct}%`);
      await leftDrawer.locator("button.j3-dialog-close").click();
      await expect(leftDrawer).toBeHidden();

      // Live overflowing J3Drawer (right) with Reset + Apply footer.
      await root.locator("#open-right-drawer-long").click();
      const rightDrawer = page.locator("dialog#live-drawer-right-long[open]");
      await expect(rightDrawer).toBeVisible();
      await assertContainment(rightDrawer, `live-drawer-right-long 1440/dpr2 @ ${scalePct}%`);
      await assertBodyScrolls(rightDrawer, `live-drawer-right-long 1440/dpr2 @ ${scalePct}%`);
      await rightDrawer.locator("button.j3-dialog-close").click();
      await expect(rightDrawer).toBeHidden();
    }
  } finally {
    await desktopCtx.close();
  }

  // 2. Real narrow mobile/touch viewport (412x915, DPR 2, hasTouch + isMobile -> pointer: coarse) at 200 % text scale.
  const phoneCtx = await browser.newContext({
    viewport: { width: 412, height: 915 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
    baseURL,
  });
  try {
    const page = await phoneCtx.newPage();
    const root = await fixture(page);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });

    // Phone right drawer bottom sheet: title unclipped, Reset + Apply footer buttons inside frame, body scrolls.
    await root.locator("#open-right-drawer-long").click();
    const phoneSheet = page.locator("dialog#live-drawer-right-long[open]");
    await expect(phoneSheet).toBeVisible();
    await assertContainment(phoneSheet, "live-drawer-right-long phone-touch @ 200%");
    await assertBodyScrolls(phoneSheet, "live-drawer-right-long phone-touch @ 200%");

    // Advisory 12: when visualViewport shrinks (on-screen keyboard), --_j3-view-bottom lifts the sheet above the keyboard.
    await phoneSheet.evaluate((el) => {
      el.style.setProperty("--_j3-view-height", "550px");
      el.style.setProperty("--_j3-view-bottom", "365px");
    });
    const liftedBox = await phoneSheet.boundingBox();
    expect(Math.round(liftedBox.y + liftedBox.height), "phone sheet anchored above visual viewport bottom").toBeLessThanOrEqual(551);
    await phoneSheet.locator("button.j3-dialog-close").click();
    await expect(phoneSheet).toBeHidden();

    // Phone left drawer at 200 %.
    await root.locator("#open-left-drawer").click();
    const phoneLeft = page.locator("dialog#live-drawer-left[open]");
    await expect(phoneLeft).toBeVisible();
    await assertContainment(phoneLeft, "live-drawer-left phone-touch @ 200%");
    await assertBodyScrolls(phoneLeft, "live-drawer-left phone-touch @ 200%");
    await phoneLeft.locator("button.j3-dialog-close").click();
    await expect(phoneLeft).toBeHidden();

    // Phone live overflowing dialog at 200 %.
    await root.locator("#open-long").click();
    const phoneDialog = page.locator("dialog#live-dialog-long[open]");
    await expect(phoneDialog).toBeVisible();
    await assertContainment(phoneDialog, "live-dialog-long phone-touch @ 200%");
    await assertBodyScrolls(phoneDialog, "live-dialog-long phone-touch @ 200%");
    await phoneDialog.locator("button.j3-dialog-close").click();
    await expect(phoneDialog).toBeHidden();
  } finally {
    await phoneCtx.close();
  }
});

test("J3Dialog satisfies a5 findings 2-5 in Chromium: nonempty fallback name, live status outside aria-busy subtree, busy <form method=dialog> guard, and !important scroll-lock restore", verification({
  component: "j3dialog",
  category: "keyboard",
  states: ["open", "submitting", "closed"],
  variants: ["desktop-1440", "titleless", "form-dialog", "important-scroll-lock"],
  note: "Chromium real-DOM proof for review a5 findings 2-5: bare <J3Dialog open> exposes nonempty aria-label='Dialog', busy=true sets aria-busy='true' on .j3-dialog-content while keeping role=status aria-live=polite inside <dialog> and outside any aria-busy ancestor, clicking an enabled J3Button type=submit in <form method=dialog> is blocked while busy and closes natively when idle while parent-driven completion still works, and opening/closing over html { overflow: clip !important } + inline overflow: auto !important restores computed overflow='auto' with priority='important'.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);

  // Finding 2: bare <J3Dialog open> always exposes a nonempty accessible name.
  await root.locator("#open-bare-dialog").click();
  const bareDlg = page.locator("dialog#live-dialog-bare[open]");
  await expect(bareDlg).toBeVisible();
  await expect(bareDlg).toHaveAttribute("aria-label", "Dialog");
  expect(await bareDlg.getAttribute("aria-labelledby")).toBeNull();
  await page.keyboard.press("Escape");
  await expect(bareDlg).toBeHidden();

  // Finding 3 + Finding 4: busy <form method="dialog"> submit blocked, status outside aria-busy subtree, idle submit closes natively.
  await root.locator("#open-busy-form-dialog").click();
  const busyFormDlg = page.locator("dialog#live-dialog-busy-form[open]");
  await expect(busyFormDlg).toBeVisible();

  const busyStructure = await busyFormDlg.evaluate((el) => {
    const content = el.querySelector(".j3-dialog-content");
    const status = el.querySelector('[role="status"]');
    return {
      dialogBusy: el.getAttribute("aria-busy"),
      contentBusy: content?.getAttribute("aria-busy") ?? null,
      statusInsideDialog: Boolean(status && el.contains(status)),
      statusBusyAncestor: Boolean(status?.closest('[aria-busy="true"]')),
      statusLive: status?.getAttribute("aria-live") ?? null,
      statusText: status?.textContent?.trim() ?? "",
    };
  });
  expect(busyStructure).toEqual({
    dialogBusy: null,
    contentBusy: "true",
    statusInsideDialog: true,
    statusBusyAncestor: false,
    statusLive: "polite",
    statusText: "Working",
  });

  // Clicking enabled submit button in <form method="dialog"> while busy must NOT dismiss the dialog or unlock scroll.
  await busyFormDlg.locator("#live-method-dialog-submit").click();
  await expect(busyFormDlg).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe("hidden");

  // Parent-driven completion while busy still closes cleanly and unlocks scroll.
  await page.evaluate(() => window.__closeBusyFormFromParent());
  await expect(busyFormDlg).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");

  // Re-open, clear busy, and verify native <form method="dialog"> submit closes and syncs model cleanly.
  await root.locator("#open-busy-form-dialog").click();
  await expect(busyFormDlg).toBeVisible();
  await page.evaluate(() => window.__setBusyFormActive(false));
  await busyFormDlg.locator("#live-method-dialog-submit").click();
  await expect(busyFormDlg).toBeHidden();
  // HTML spec queues the native `close` event as a task after removing [open] synchronously.
  await expect.poll(() => page.evaluate(() => document.documentElement.style.overflow)).toBe("");
  expect(await page.evaluate(() => window.__isBusyFormOpen?.())).toBe(false);

  // Finding 5: scroll lock preserves inline !important priority over html { overflow: clip !important }.
  await page.evaluate(() => {
    const s = document.createElement("style");
    s.id = "a5-important-overflow-rule";
    s.textContent = "html { overflow: clip !important; }";
    document.head.appendChild(s);
    document.documentElement.style.setProperty("overflow", "auto", "important");
  });
  expect(await page.evaluate(() => ({
    computed: getComputedStyle(document.documentElement).overflow,
    priority: document.documentElement.style.getPropertyPriority("overflow"),
  }))).toEqual({ computed: "auto", priority: "important" });

  await root.locator("#open-standard").click();
  const stdDlg = page.locator("dialog#live-dialog-standard[open]");
  await expect(stdDlg).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe("hidden");

  await page.keyboard.press("Escape");
  await expect(stdDlg).toBeHidden();
  expect(await page.evaluate(() => ({
    computed: getComputedStyle(document.documentElement).overflow,
    value: document.documentElement.style.getPropertyValue("overflow"),
    priority: document.documentElement.style.getPropertyPriority("overflow"),
  }))).toEqual({ computed: "auto", value: "auto", priority: "important" });

  await page.evaluate(() => {
    document.getElementById("a5-important-overflow-rule")?.remove();
    document.documentElement.style.removeProperty("overflow");
  });
});

test("J3Dialog and J3Drawer satisfy a7 findings 4-8 in Chromium: form-scoped radios, top-layer nested Escape, programmatic form.submit() busy guard, stylesheet !important scroll lock, and unresolved aria-labelledby fallback", verification({
  component: "j3dialog",
  category: "keyboard",
  states: ["open", "submitting", "closed"],
  variants: ["desktop-1440", "radio-groups", "nested-modal", "form-dialog", "important-scroll-lock", "delayed-labelledby"],
  note: "Chromium real-DOM proof for review a7 findings 4-8: forward Tab moves from a checked radio inside a form to a same-name unchecked radio outside the form, Escape closes the natively topmost modal when an outer J3Dialog mounts around an already-open J3Drawer, calling form.submit() on a busy <form method=dialog> keeps the dialog open and scroll locked while idle form.submit() closes natively, stylesheet html/body { overflow: auto !important } is overridden while open and restored on close, and an unresolved aria-labelledby falls back to label='Settings' until the target heading mounts.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);

  // Finding 4: radio groups with different form owners stay distinct tab stops.
  await root.locator("#open-a7-radios").click();
  const radioDlg = page.locator("dialog#live-dialog-a7-radios[open]");
  await expect(radioDlg).toBeVisible();
  const r1 = radioDlg.locator("#live-a7-r1-checked");
  const rNoForm = radioDlg.locator("#live-a7-r-noform");
  const rClose = radioDlg.locator("button.j3-dialog-close");
  await r1.focus();
  await page.keyboard.press("Tab");
  await expect(rNoForm).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(rClose).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(radioDlg).toBeHidden();

  // Finding 5: outer J3Dialog opening around already-open J3Drawer puts outer natively on top; Escape closes outer.
  await root.locator("#open-a7-nested").click();
  const outerDlg = page.locator("dialog#live-dialog-a7-nested[open]");
  await expect(outerDlg).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(outerDlg).toBeHidden();

  // Finding 6: programmatic HTMLFormElement.submit() on busy <form method="dialog"> keeps dialog open & scroll locked.
  await root.locator("#open-busy-form-dialog").click();
  const busyFormDlg = page.locator("dialog#live-dialog-busy-form[open]");
  await expect(busyFormDlg).toBeVisible();
  await busyFormDlg.locator("#live-method-dialog-programmatic-submit").click();
  await expect(busyFormDlg).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe("hidden");
  expect(await page.evaluate(() => window.__isBusyFormOpen?.())).toBe(true);
  await page.evaluate(() => window.__setBusyFormActive(false));
  await busyFormDlg.locator("#live-method-dialog-programmatic-submit").click();
  await expect(busyFormDlg).toBeHidden();
  await expect.poll(() => page.evaluate(() => document.documentElement.style.overflow)).toBe("");

  // Finding 7: stylesheet-only !important overflow is overridden on open and restored on close.
  await page.evaluate(() => {
    const s = document.createElement("style");
    s.id = "a7-important-overflow-rule";
    s.textContent = "html, body { overflow: auto !important; }";
    document.head.appendChild(s);
  });
  expect(await page.evaluate(() => ({
    html: getComputedStyle(document.documentElement).overflow,
    body: getComputedStyle(document.body).overflow,
  }))).toEqual({ html: "auto", body: "auto" });
  await root.locator("#open-standard").click();
  const stdDlg = page.locator("dialog#live-dialog-standard[open]");
  await expect(stdDlg).toBeVisible();
  expect(await page.evaluate(() => ({
    html: getComputedStyle(document.documentElement).overflow,
    body: getComputedStyle(document.body).overflow,
  }))).toEqual({ html: "hidden", body: "hidden" });
  await page.keyboard.press("Escape");
  await expect(stdDlg).toBeHidden();
  expect(await page.evaluate(() => ({
    html: getComputedStyle(document.documentElement).overflow,
    body: getComputedStyle(document.body).overflow,
  }))).toEqual({ html: "auto", body: "auto" });
  await page.evaluate(() => { document.getElementById("a7-important-overflow-rule")?.remove(); });

  // Finding 8: unresolved aria-labelledby falls back to label='Settings', then binds when target renders asynchronously.
  await root.locator("#open-a7-labelledby").click();
  const lblDlg = page.locator("dialog#live-dialog-a7-labelledby[open]");
  await expect(lblDlg).toBeVisible();
  await expect(lblDlg).toHaveAttribute("aria-label", "Settings");
  expect(await lblDlg.getAttribute("aria-labelledby")).toBeNull();
  await page.evaluate(() => {
    const h2 = document.createElement("h2");
    h2.id = "live-a7-async-heading";
    h2.textContent = "Async workspace settings";
    document.body.appendChild(h2);
  });
  await expect(lblDlg).toHaveAttribute("aria-labelledby", "live-a7-async-heading");
  expect(await lblDlg.getAttribute("aria-label")).toBeNull();
  await page.evaluate(() => { document.getElementById("live-a7-async-heading")?.remove(); });
  await expect(lblDlg).toHaveAttribute("aria-label", "Settings");
  expect(await lblDlg.getAttribute("aria-labelledby")).toBeNull();
  await page.keyboard.press("Escape");
  await expect(lblDlg).toBeHidden();
});

test("J3Dialog and J3Drawer close and footer buttons take v1.38's tones through J3Button's hooks at rest, hover, pressed, focus and disabled (#450)", verification({
  component: "j3dialog",
  category: "appearance",
  states: ["default", "hover", "active", "focus-visible", "disabled"],
  variants: ["j3dialog", "j3drawer", "standalone-j3button"],
  note: "Chromium computed values against v1.38 html:1310, 1314 and 1315 on forced pseudo-states: frameless bright Close, bright Cancel in its row, canvas-filled danger; a standalone J3Button keeps its own look and the close button keeps its frame under forced colours.",
}), async ({ page }) => {
  await fixture(page);
  await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument");
  const look = async (selector, forcedPseudoClasses = []) => {
    const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
    await cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses });
    const values = await page.locator(selector).evaluate((el) => {
      const s = getComputedStyle(el);
      return [s.color, s.backgroundColor, `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`];
    });
    await cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: [] });
    return values;
  };
  const bright = "rgb(255, 162, 167)";
  const hover = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.color = "var(--color-v5-hover)";
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  });
  const focus = ["focus", "focus-visible"];

  for (const id of ["#tone-dialog", "#tone-drawer"]) {
    const close = `${id} .j3-dialog-close`;
    await expect(page.locator(`${id} .tone-cancel`)).toHaveAttribute("data-j3-in-row", "");
    for (const states of [[], ["active"], focus]) {
      expect(await look(close, states), `${close} ${states}`).toEqual([bright, V138.transparent, `0px none ${bright}`]);
    }
    expect(await look(close, ["hover"])).toEqual([V138.text, hover, `0px none ${V138.text}`]);

    const cancel = `${id} .tone-cancel`;
    const line = `1px solid ${V138.line}`;
    for (const states of [[], ["active"]]) expect(await look(cancel, states), `${cancel} ${states}`).toEqual([bright, V138.canvas, line]);
    expect(await look(cancel, ["hover"])).toEqual([V138.heading, hover, line]);
    expect(await look(cancel, focus)).toEqual([V138.heading, V138.canvas, line]);

    const danger = `${id} .tone-delete`;
    const label = (await look(danger))[0];
    const active = `1px solid ${V138.active}`;
    for (const states of [[], ["active"], focus]) expect(await look(danger, states), `${danger} ${states}`).toEqual([label, V138.canvas, active]);
    expect(await look(danger, ["hover"])).toEqual([label, hover, active]);
    expect((await look(`${id} .tone-off`))[1]).toBe(V138.transparent);
  }

  expect((await look("#tone-alone .tone-delete"))[1]).toBe(V138.transparent);
  expect((await look("#tone-alone .tone-delete", ["hover"]))[0]).toBe(V138.heading);
  expect(await look("#tone-alone .tone-close")).toEqual([V138.rose, V138.transparent, `1px solid ${V138.transparent}`]);

  await page.emulateMedia({ forcedColors: "active" });
  await expect(page.locator("#tone-dialog .j3-dialog-close")).toHaveCSS("border-top-width", "1px");
  await expect(page.locator("#tone-dialog .j3-dialog-close")).toHaveCSS("border-top-style", "solid");
});

test("J3Dialog and J3Drawer keep Tab and Shift+Tab in a loop that includes tab stops inside open shadow roots (#466)", verification({
  component: "j3dialog",
  category: "keyboard",
  states: ["open", "focus"],
  variants: ["J3Dialog", "J3Drawer", "shadow root first", "shadow root last", "nested shadow root", "slotted button", "tabindex in a shadow root", "tabindex=-1 host", "form field named children"],
  note: "Chromium: open shadow roots are added as the first and last tab stops of a live dialog and drawer. One full Tab loop and one full Shift+Tab loop visit every stop in the browser's own order (a positive tabindex counts only within its shadow root, a slotted button sits at its slot, a tabindex=-1 host hides its content) and never leave the modal. Closed shadow roots are out of scope.",
}), async ({ page }) => {
  const root = await fixture(page);
  const focused = () => page.evaluate(() => {
    let el = document.activeElement;
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
    return el?.matches(".j3-dialog-close") ? "close" : el?.id || el?.tagName;
  });
  const walk = async (key, count) => {
    const seen = [];
    for (let i = 0; i < count; i += 1) {
      await page.keyboard.press(key);
      seen.push(await focused());
    }
    return seen;
  };

  for (const [opener, id, footer] of [
    ["#open-standard", "live-dialog-standard", ["std-cancel", "std-confirm"]],
    ["#open-right-drawer", "live-drawer-right", ["drawer-right-reset", "drawer-right-apply"]],
  ]) {
    await root.locator(opener).click();
    const surface = page.locator(`dialog#${id}[open]`);
    await expect(surface.locator(`#${footer[0]}`)).toBeFocused();
    await surface.evaluate((dialog) => {
      const host = (html, light = "") => {
        const el = document.createElement("div");
        el.innerHTML = light;
        el.attachShadow({ mode: "open" }).innerHTML = html;
        return el;
      };
      dialog.prepend(host('<button id="shadow-first">First</button>'));
      const last = host(
        '<button id="shadow-a">A</button><slot></slot><div id="nest"></div><button id="shadow-early" tabindex="1">Early</button><span id="shadow-plain" tabindex="-1">Plain</span>',
        '<button id="slotted">Slotted</button>',
      );
      last.shadowRoot.querySelector("#nest").attachShadow({ mode: "open" }).innerHTML = '<button id="nested">Nested</button>';
      const skipped = host('<button id="skipped">Skipped</button>');
      skipped.tabIndex = -1;
      // A field may be named like a DOM property, which it then replaces on its form.
      const form = document.createElement("form");
      form.innerHTML = '<input id="named" name="children"><button id="after-named" type="button">After</button>';
      dialog.append(form, last, skipped);
    });

    const loop = ["shadow-first", "close", ...footer, "named", "after-named", "shadow-early", "shadow-a", "slotted", "nested"];
    const from = loop.indexOf(footer[0]);
    const forward = [...loop.slice(from + 1), ...loop.slice(0, from + 1)];
    expect(await walk("Tab", loop.length), `${id} Tab`).toEqual(forward);
    expect(await walk("Shift+Tab", loop.length), `${id} Shift+Tab`).toEqual([...forward.slice(0, -1).reverse(), footer[0]]);

    // Focus on a shadow element that is no tab stop, with none after it, wraps to the first stop.
    await surface.locator("#shadow-plain").focus();
    expect(await walk("Tab", 1), `${id} Tab from a non-stop`).toEqual(["shadow-first"]);

    await page.keyboard.press("Escape");
    await expect(surface).toBeHidden();
  }
});

for (const [component, id] of [["j3dialog", "dialog"], ["j3drawer", "drawer"], ["j3commandpalette", "palette"]]) {
  test(`A closed inline ${id} specimen draws nothing`, verification({
    component, category: "structure",
    states: ["closed"], variants: ["inline-specimen"],
    note: "Chromium: the docs' inline specimen keeps its element while closed, without the empty bordered frame.",
  }), async ({ page }) => {
    const root = await fixture(page);
    await expect(root.locator(`#specimen-${id}-closed`)).toBeAttached();
    await expect(root.locator(`#specimen-${id}-closed`)).toBeHidden();
  });
}
