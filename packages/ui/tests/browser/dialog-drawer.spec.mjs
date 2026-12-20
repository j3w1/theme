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
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/dialog-drawer.ts").then(() => undefined));
  const root = page.locator("#dialog-drawer-fixture");
  await expect(root.locator("#open-standard")).toBeVisible();
  return root;
};

test("J3Dialog covers Standard and Submitting states, focus trap, focus return, Escape/backdrop/persistent, scroll lock, and v5 tokens", verification({
  component: "j3dialog",
  category: "keyboard",
  states: ["standard", "submitting", "open", "persistent", "focus-visible"],
  variants: ["desktop-modal", "inline-specimen"],
  note: "Chromium live modal lifecycle: role=dialog, aria-modal, aria-labelledby, D-055 color.v5.backdrop, D-058 title line, Tab/Shift+Tab focus trap, focus return to opener, Escape and backdrop dismissal (and persistent block), #190 dim press target isolation, scroll lock without horizontal shift, Submitting busy button width preservation and close block, and scroll-aware footer divider.",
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
  await expect(busySpec.locator("footer button.j3-button--primary")).toHaveAttribute("aria-busy", "true");

  // Measure page content left/width before open to verify zero horizontal layout shift on scroll lock.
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
  const duringRect = await root.locator("#open-standard").boundingBox();
  expect(Math.abs(duringRect.x - beforeRect.x)).toBeLessThanOrEqual(0.5);

  // Focus trap cycles Close -> Cancel -> Publish -> Close.
  await expect(dialog.locator("#std-cancel")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.locator("#std-confirm")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.locator("button.j3-dialog-close")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.locator("#std-confirm")).toBeFocused();

  // Escape closes and returns focus to opener, releasing scroll lock.
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");

  // Backdrop click closes and does NOT leak through to #behind-target (#190 lesson).
  await trigger.click();
  await expect(dialog).toBeVisible();
  await page.mouse.click(20, 20);
  await expect(dialog).toBeHidden();
  await expect(root.locator("#behind-target")).toHaveText("Behind:0");

  // Persistent dialog blocks Escape and backdrop click.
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

test("J3Drawer covers right and left full-height drawers on desktop and bottom sheet / left slide-in on 412 px phone", verification({
  component: "j3drawer",
  category: "layout",
  states: ["right-side", "left-side", "phone-bottom-sheet", "phone-left-nav"],
  variants: ["desktop-1440", "phone-412"],
  note: "Chromium desktop 1440x900 full-height 320 px right and left drawers with D-055 backdrop and v5 control frame; phone 412x915 right drawer becomes a full-width bottom sheet anchored at the bottom while left drawer stays a full-height slide-in side panel.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);

  // Desktop right drawer: 320 px wide, full 900 px height, docked at right edge.
  await root.locator("#open-right-drawer").click();
  const rightDrawer = page.locator("dialog#live-drawer-right[open]");
  await expect(rightDrawer).toBeVisible();
  const rBox = await rightDrawer.boundingBox();
  expect(Math.round(rBox.width)).toBe(320);
  expect(Math.round(rBox.height)).toBe(900);
  expect(Math.round(rBox.x + rBox.width)).toBe(1440);
  expect(await rightDrawer.evaluate((el) => getComputedStyle(el, "::backdrop").backgroundColor)).toBe(V138.backdrop);
  await page.keyboard.press("Escape");
  await expect(rightDrawer).toBeHidden();

  // Desktop left drawer: 320 px wide, full 900 px height, docked at left edge.
  await root.locator("#open-left-drawer").click();
  const leftDrawer = page.locator("dialog#live-drawer-left[open]");
  await expect(leftDrawer).toBeVisible();
  const lBox = await leftDrawer.boundingBox();
  expect(Math.round(lBox.width)).toBe(320);
  expect(Math.round(lBox.height)).toBe(900);
  expect(Math.round(lBox.x)).toBe(0);
  await page.keyboard.press("Escape");
  await expect(leftDrawer).toBeHidden();

  // Phone 412x915: right drawer becomes a full-width bottom sheet anchored at the bottom edge.
  await page.setViewportSize({ width: 412, height: 915 });
  await root.locator("#open-right-drawer").click();
  await expect(rightDrawer).toBeVisible();
  const sheetBox = await rightDrawer.boundingBox();
  expect(Math.round(sheetBox.width)).toBe(412);
  expect(Math.round(sheetBox.x)).toBe(0);
  expect(Math.round(sheetBox.y + sheetBox.height)).toBe(915);
  expect(sheetBox.height).toBeLessThan(915);
  // Tapping the dim above the bottom sheet closes it without clicking #behind-target (#190).
  await page.mouse.click(20, 20);
  await expect(rightDrawer).toBeHidden();
  await expect(root.locator("#behind-target")).toHaveText("Behind:0");

  // Phone 412x915: left drawer stays a full-height slide-in side panel (Browse docs pattern).
  await root.locator("#open-left-drawer").click();
  await expect(leftDrawer).toBeVisible();
  const navBox = await leftDrawer.boundingBox();
  expect(Math.round(navBox.x)).toBe(0);
  expect(Math.round(navBox.height)).toBe(915);
  expect(Math.round(navBox.width)).toBe(320);
  await page.keyboard.press("Escape");
  await expect(leftDrawer).toBeHidden();
});

test("J3Dialog and J3Drawer hydrate cleanly from SSR without console errors or hydration warnings", verification({
  component: "j3dialog",
  category: "ssr",
  states: ["specimen", "closed", "open"],
  variants: ["ssr-hydration"],
  note: "Chromium SSR renderToString + client hydration of specimen, live-closed, and live-open J3Dialog and J3Drawer instances with zero Vue hydration warnings or runtime errors.",
}), async ({ page }) => {
  const warnings = [];
  const errors = [];
  page.on("console", (msg) => {
    if (msg.type() === "warning" || msg.type() === "error") warnings.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(err.message));

  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/dialog-drawer-ssr.ts").then(() => undefined));

  const ssr = await page.evaluate(() => ({
    specimen: Boolean(window.ssrHtml),
    closed: Boolean(window.liveClosedHtml),
    open: Boolean(window.liveOpenHtml),
  }));
  expect(ssr).toEqual({ specimen: true, closed: true, open: true });

  await page.evaluate(() => {
    window.hydrate();
    window.hydrateLiveClosed();
    window.hydrateLiveOpen();
  });
  await expect(page.locator("#ssr-dialog-standard")).toBeVisible();
  await expect(page.locator("#ssr-drawer-right")).toBeVisible();
  await expect(page.locator("#ssr-drawer-left")).toBeVisible();
  expect(errors).toEqual([]);
  expect(warnings.filter((w) => /hydration|mismatch/i.test(w))).toEqual([]);
});
