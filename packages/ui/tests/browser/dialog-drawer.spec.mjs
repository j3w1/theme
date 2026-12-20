import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  canvas: "rgb(0, 0, 0)",
  control: "rgb(200, 26, 26)",
  active: "rgb(229, 57, 53)",
  line: "rgb(72, 43, 43)",
  text: "rgb(233, 148, 153)",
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
  const rBox = await rightDrawer.boundingBox();
  expect(Math.round(rBox.width)).toBe(320);
  expect(Math.round(rBox.height)).toBe(900);
  expect(Math.round(rBox.x + rBox.width)).toBe(1440);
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
  const lBox = await leftDrawer.boundingBox();
  expect(Math.round(lBox.width)).toBe(320);
  expect(Math.round(lBox.height)).toBe(900);
  expect(Math.round(lBox.x)).toBe(0);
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
  const sheetBox = await rightDrawer.boundingBox();
  expect(Math.round(sheetBox.width)).toBe(412);
  expect(Math.round(sheetBox.x)).toBe(0);
  expect(Math.round(sheetBox.y + sheetBox.height)).toBe(915);
  expect(sheetBox.height).toBeLessThan(915);
  // Tapping the dim above the bottom sheet closes it without clicking #behind-target (#190) and returns focus.
  await page.mouse.click(20, 20);
  await expect(rightDrawer).toBeHidden();
  await expect(root.locator("#behind-target")).toHaveText("Behind:0");
  await expect(rightTrigger).toBeFocused();

  // Phone 412x915: left drawer stays a full-height slide-in side panel (Browse docs pattern).
  await leftTrigger.focus();
  await leftTrigger.click();
  await expect(leftDrawer).toBeVisible();
  const navBox = await leftDrawer.boundingBox();
  expect(Math.round(navBox.x)).toBe(0);
  expect(Math.round(navBox.height)).toBe(915);
  expect(Math.round(navBox.width)).toBe(320);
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
      return {
        animationName: self.animationName,
        transitionDuration: self.transitionDuration,
        backdropAnimationName: backdrop.animationName,
        backdropTransitionDuration: backdrop.transitionDuration,
        footerRuleTransitionDuration: footerRule ? footerRule.transitionDuration : "0s",
        runningAnimations: el.getAnimations().length,
      };
    });

  // OS prefers-reduced-motion: reduce.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await root.locator("#open-standard").click();
  const dialog = page.locator("dialog#live-dialog-standard[open]");
  await expect(dialog).toBeVisible();
  expect(await readMotion(dialog)).toEqual({
    animationName: "none",
    transitionDuration: "0s",
    backdropAnimationName: "none",
    backdropTransitionDuration: "0s",
    footerRuleTransitionDuration: "0s",
    runningAnimations: 0,
  });
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await root.locator("#open-right-drawer").click();
  const rightDrawer = page.locator("dialog#live-drawer-right[open]");
  await expect(rightDrawer).toBeVisible();
  expect(await readMotion(rightDrawer)).toEqual({
    animationName: "none",
    transitionDuration: "0s",
    backdropAnimationName: "none",
    backdropTransitionDuration: "0s",
    footerRuleTransitionDuration: "0s",
    runningAnimations: 0,
  });
  await page.keyboard.press("Escape");
  await expect(rightDrawer).toBeHidden();

  await root.locator("#open-left-drawer").click();
  const leftDrawer = page.locator("dialog#live-drawer-left[open]");
  await expect(leftDrawer).toBeVisible();
  expect(await readMotion(leftDrawer)).toEqual({
    animationName: "none",
    transitionDuration: "0s",
    backdropAnimationName: "none",
    backdropTransitionDuration: "0s",
    footerRuleTransitionDuration: "0s",
    runningAnimations: 0,
  });
  await page.keyboard.press("Escape");
  await expect(leftDrawer).toBeHidden();

  // J3Provider motion="reduce" with OS reducedMotion: no-preference.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await root.locator("#open-reduced-dialog").click();
  const reducedDialog = page.locator("dialog#live-dialog-reduced[open]");
  await expect(reducedDialog).toBeVisible();
  expect(await readMotion(reducedDialog)).toEqual({
    animationName: "none",
    transitionDuration: "0s",
    backdropAnimationName: "none",
    backdropTransitionDuration: "0s",
    footerRuleTransitionDuration: "0s",
    runningAnimations: 0,
  });
  await page.keyboard.press("Escape");
  await expect(reducedDialog).toBeHidden();

  await root.locator("#open-reduced-drawer").click();
  const reducedDrawer = page.locator("dialog#live-drawer-reduced[open]");
  await expect(reducedDrawer).toBeVisible();
  expect(await readMotion(reducedDrawer)).toEqual({
    animationName: "none",
    transitionDuration: "0s",
    backdropAnimationName: "none",
    backdropTransitionDuration: "0s",
    footerRuleTransitionDuration: "0s",
    runningAnimations: 0,
  });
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
  const sheetBox = await phoneSheet.boundingBox();
  expect(Math.round(sheetBox.width)).toBe(412);
  expect(Math.round(sheetBox.y + sheetBox.height)).toBe(915);
  expect(sheetBox.height).toBeLessThan(915);

  expect(errors).toEqual([]);
  expect(warnings.filter((w) => /hydration|mismatch/i.test(w))).toEqual([]);
});

test("J3Dialog and J3Drawer keep close buttons inside the frame, clip nothing horizontally, and scroll overflowing bodies at high text scales (A87.2 / WCAG 1.4.4)", verification({
  component: "j3dialog",
  category: "reflow",
  states: ["submitting", "right-side", "left-side", "open"],
  variants: ["text-scale-130", "text-scale-200", "desktop-1440", "phone-412"],
  note: "Chromium high text scale proof for ruling A87.2 (WCAG 1.4.4): at 130 % and 200 % root font size on 1440x900 and 412x915 viewports (and at the 300 px dialog / 120 px drawer specimen widths), J3Dialog and J3Drawer keep root/content/header/footer unclipped horizontally, keep the header close button inside the frame and hit-test reachable, and scroll overflowing dialog and drawer bodies.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);

  const assertFrameAndClose = async (locator, label) => {
    await locator.scrollIntoViewIfNeeded();
    const metrics = await locator.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const content = el.querySelector(".j3-dialog-content");
      const header = el.querySelector(".j3-dialog-header");
      const close = el.querySelector("button.j3-dialog-close");
      const closeBox = close.getBoundingClientRect();
      const hit = document.elementFromPoint(closeBox.left + closeBox.width / 2, closeBox.top + closeBox.height / 2);
      return {
        rootOverflowX: el.scrollWidth - el.clientWidth,
        contentOverflowX: content.scrollWidth - content.clientWidth,
        headerOverflowX: header.scrollWidth - header.clientWidth,
        closeInside:
          closeBox.left >= box.left - 0.5 &&
          closeBox.right <= box.right + 0.5 &&
          closeBox.top >= box.top - 0.5 &&
          closeBox.bottom <= box.bottom + 0.5,
        closeReachable: Boolean(hit && (hit === close || close.contains(hit))),
      };
    });
    expect(metrics.rootOverflowX, `${label}: root horizontal overflow`).toBeLessThanOrEqual(1);
    expect(metrics.contentOverflowX, `${label}: content horizontal overflow`).toBeLessThanOrEqual(1);
    expect(metrics.headerOverflowX, `${label}: header horizontal overflow`).toBeLessThanOrEqual(1);
    expect(metrics.closeInside, `${label}: close button inside frame`).toBe(true);
    expect(metrics.closeReachable, `${label}: close button hit-test reachable`).toBe(true);
  };

  for (const scalePct of [130, 200]) {
    await page.evaluate((pct) => {
      document.documentElement.style.fontSize = `${pct}%`;
    }, scalePct);

    // Constrained inline specimens matching v1.38 parity widths (300 px dialog, 120 px drawers).
    await page.evaluate(() => {
      document.getElementById("specimen-dialog-busy").style.width = "300px";
      document.getElementById("specimen-drawer-right").style.width = "120px";
      document.getElementById("specimen-drawer-left").style.width = "120px";
    });
    await assertFrameAndClose(root.locator("#specimen-dialog-busy"), `specimen-dialog-busy @ ${scalePct}%`);
    await assertFrameAndClose(root.locator("#specimen-drawer-right"), `specimen-drawer-right @ ${scalePct}%`);
    await assertFrameAndClose(root.locator("#specimen-drawer-left"), `specimen-drawer-left @ ${scalePct}%`);

    // Live overflowing J3Dialog: frame intact, close reachable and clickable, body scrolls.
    await root.locator("#open-long").click();
    const longDlg = page.locator("dialog#live-dialog-long[open]");
    await expect(longDlg).toBeVisible();
    await assertFrameAndClose(longDlg, `live-dialog-long @ ${scalePct}%`);
    const dlgVp = longDlg.locator(".j3-dialog-body > .j3-scroll-area-viewport");
    await expect(dlgVp).toHaveAttribute("tabindex", "0");
    const dlgScroll = await dlgVp.evaluate((vp) => {
      vp.scrollTop = 120;
      return {
        canScroll: vp.scrollHeight > vp.clientHeight,
        scrollTop: vp.scrollTop,
      };
    });
    expect(dlgScroll.canScroll, `live-dialog-long body scrolls @ ${scalePct}%`).toBe(true);
    expect(dlgScroll.scrollTop, `live-dialog-long scrollTop advances @ ${scalePct}%`).toBeGreaterThan(0);
    await longDlg.locator("button.j3-dialog-close").click();
    await expect(longDlg).toBeHidden();

    // Live overflowing J3Drawer (left): frame intact, close reachable and clickable, body scrolls.
    await root.locator("#open-left-drawer").click();
    const leftDrawer = page.locator("dialog#live-drawer-left[open]");
    await expect(leftDrawer).toBeVisible();
    await assertFrameAndClose(leftDrawer, `live-drawer-left @ ${scalePct}%`);
    const drawerVp = leftDrawer.locator(".j3-dialog-body > .j3-scroll-area-viewport");
    await expect(drawerVp).toHaveAttribute("tabindex", "0");
    const drawerScroll = await drawerVp.evaluate((vp) => {
      vp.scrollTop = 120;
      return {
        canScroll: vp.scrollHeight > vp.clientHeight,
        scrollTop: vp.scrollTop,
      };
    });
    expect(drawerScroll.canScroll, `live-drawer-left body scrolls @ ${scalePct}%`).toBe(true);
    expect(drawerScroll.scrollTop, `live-drawer-left scrollTop advances @ ${scalePct}%`).toBeGreaterThan(0);
    await leftDrawer.locator("button.j3-dialog-close").click();
    await expect(leftDrawer).toBeHidden();
  }

  // Phone 412x915 at 200 % text scale: right drawer bottom sheet keeps close inside frame and reachable.
  await page.setViewportSize({ width: 412, height: 915 });
  await root.locator("#open-right-drawer").click();
  const phoneSheet = page.locator("dialog#live-drawer-right[open]");
  await expect(phoneSheet).toBeVisible();
  await assertFrameAndClose(phoneSheet, "live-drawer-right phone sheet @ 200%");
  await phoneSheet.locator("button.j3-dialog-close").click();
  await expect(phoneSheet).toBeHidden();

  await page.evaluate(() => {
    document.documentElement.style.fontSize = "";
  });
});
