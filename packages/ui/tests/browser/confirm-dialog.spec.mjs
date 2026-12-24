import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  heading: "rgb(244, 238, 238)",
  bright: "rgb(255, 162, 167)",
  dangerFill: "rgb(158, 29, 26)",
  dangerFillBorder: "rgb(255, 111, 97)",
  dangerFillHover: "rgb(183, 36, 32)",
  primary: "rgb(125, 19, 16)",
  focus: "rgb(229, 57, 53)",
  backdrop: "rgba(0, 0, 0, 0.65)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/confirm-dialog.ts").then(() => undefined));
  const root = page.locator("#confirm-dialog-fixture");
  await expect(root.locator("#open-standard")).toBeVisible();
  return root;
};

const partsOf = (dialog) => ({
  cancel: dialog.locator("footer > button").first(),
  confirm: dialog.locator("footer > button").last(),
  close: dialog.locator("button.j3-dialog-close"),
});

const ringOf = (locator) => locator.evaluate((el) => {
  const s = getComputedStyle(el);
  return `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor} ${s.outlineOffset}`;
});

const open = async (page, root, id) => {
  await root.locator(`#open-${id}`).click();
  const dialog = page.locator(`dialog#live-${id}[open]`);
  await expect(dialog).toBeVisible();
  return dialog;
};

test("J3ConfirmDialog draws v1.38's three states: primary confirm, filled danger confirm and its busy arc", verification({
  component: "j3confirmdialog",
  category: "appearance",
  states: ["standard", "danger", "busy", "hover"],
  variants: ["inline-specimen"],
  note: "Chromium inline specimens at 300 px: button order, the primary fill, the filled danger fill, border and label from v5 roles, the danger hover fill (never while busy), the 12 px busy arc in heading ink and the busy button's unchanged width.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);
  const [standard, danger, busy] = ["standard", "danger", "busy"].map((id) => partsOf(root.locator(`#specimen-${id}`)));

  await expect(standard.cancel).toHaveText("Cancel");
  await expect(standard.confirm).toHaveText("Publish");
  await expect(standard.confirm).toHaveCSS("background-color", V5.primary);

  await expect(danger.confirm).toHaveText("Delete");
  for (const { confirm } of [danger, busy]) {
    await expect(confirm).toHaveCSS("background-color", V5.dangerFill);
    await expect(confirm).toHaveCSS("border-top-color", V5.dangerFillBorder);
    await expect(confirm).toHaveCSS("color", V5.heading);
  }
  const arc = busy.confirm.locator("svg.j3-button-arc");
  await expect(arc).toHaveCSS("color", V5.heading);
  await expect(arc).toHaveCSS("width", "12px");
  expect((await busy.confirm.boundingBox()).width).toBe((await danger.confirm.boundingBox()).width);

  await danger.confirm.hover();
  await expect(danger.confirm).toHaveCSS("background-color", V5.dangerFillHover);
  await expect(danger.confirm).toHaveCSS("border-top-color", V5.bright);
  await expect(danger.confirm).toHaveCSS("color", V5.heading);
  await busy.confirm.hover();
  // Let any colour transition finish: a wrong hover fill would only show after it.
  await busy.confirm.evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)));
  await expect(busy.confirm).toHaveCSS("background-color", V5.dangerFill);
  await expect(busy.confirm).toHaveCSS("border-top-color", V5.dangerFillBorder);
});

test("J3ConfirmDialog's Cancel looks disabled and does nothing while busy, keeps its focus ring, and works again afterwards (#715)", verification({
  component: "j3confirmdialog",
  category: "keyboard",
  states: ["danger", "busy", "focus-visible"],
  variants: ["live-modal"],
  note: "Chromium live modal: while the action runs Cancel is aria-disabled with the disabled opacity, frame and cursor; focused by a real Shift+Tab its ring is 1 px solid focus red at 2 px on a button at opacity 1 whose label is at 0.38; Enter, Space and a mouse press neither close nor cancel. Once the action ends Cancel has its look back and cancels.",
}), async ({ page }) => {
  const root = await fixture(page);
  const dialog = await open(page, root, "danger");
  const { cancel, confirm } = partsOf(dialog);
  const look = (locator) => locator.evaluate((el) => {
    const s = getComputedStyle(el);
    return { opacity: s.opacity, border: s.borderTopColor, color: s.color, fill: s.backgroundColor, cursor: s.cursor };
  });
  await confirm.focus();
  await page.mouse.move(0, 0);
  const before = await look(cancel);
  await confirm.click();
  await expect(confirm).toHaveAttribute("aria-busy", "true");
  await expect(cancel).toHaveAttribute("aria-disabled", "true");
  await expect(cancel).toHaveCSS("opacity", "0.38");
  await expect(cancel).toHaveCSS("border-top-color", "rgb(42, 26, 26)");
  await expect(cancel).toHaveCSS("cursor", "not-allowed");

  await page.keyboard.press("Shift+Tab");
  await expect(cancel).toBeFocused();
  await expect(cancel).toHaveCSS("opacity", "1");
  await expect(cancel.locator(".j3-button-label")).toHaveCSS("opacity", "0.38");
  expect(await ringOf(cancel)).toBe(`1px solid ${V5.focus} 2px`);
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  // Playwright waits for an aria-disabled button to become enabled, so this presses the mouse on it.
  const box = await cancel.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(dialog).toBeVisible();
  await expect(root.locator("#log-danger")).toHaveText("confirm");

  await page.evaluate(() => window.__finish_danger(false));
  await expect(cancel).not.toHaveAttribute("aria-disabled", "true");
  await confirm.focus();
  await page.mouse.move(0, 0);
  await expect.poll(() => look(cancel)).toEqual(before);
  await cancel.click();
  await expect(dialog).toBeHidden();
  await expect(root.locator("#log-danger")).toHaveText("confirm cancel open:false");
});

test("J3ConfirmDialog focuses the safe action, traps Tab, returns focus and leaves completion to the parent", verification({
  component: "j3confirmdialog",
  category: "keyboard",
  states: ["standard", "danger", "busy", "focus-visible"],
  variants: ["live-modal"],
  note: "Chromium live modal with real keys: initial focus on Cancel, the Tab and Shift+Tab cycle, focus rings, Escape, backdrop and Close without a cancel event, Cancel with one, confirm completed by the parent, and a running action that no key or press can dismiss, cancel or confirm twice.",
}), async ({ page }) => {
  const root = await fixture(page);
  const log = (id) => root.locator(`#log-${id}`);

  let dialog = await open(page, root, "standard");
  await expect(dialog).toHaveAttribute("role", "dialog");
  await expect(dialog).toHaveAttribute("aria-modal", "true");
  await expect(dialog).toHaveAccessibleName("Publish v5.0.0?");
  expect(await dialog.evaluate((el) => getComputedStyle(el, "::backdrop").backgroundColor)).toBe(V5.backdrop);
  let { cancel, confirm, close } = partsOf(dialog);
  await expect(cancel).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(confirm).toBeFocused();
  expect(await ringOf(confirm)).toBe(`1px solid ${V5.focus} 1px`);
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(cancel).toBeFocused();
  expect(await ringOf(cancel)).toBe(`1px solid ${V5.focus} 2px`);
  await page.keyboard.press("Shift+Tab");
  await expect(close).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(root.locator("#open-standard")).toBeFocused();
  await open(page, root, "standard");
  await page.mouse.click(4, 4);
  await expect(dialog).toBeHidden();
  await open(page, root, "standard");
  await close.click();
  await expect(dialog).toBeHidden();
  await expect(log("standard")).toHaveText("open:false open:false open:false");
  await open(page, root, "standard");
  await page.keyboard.press("Enter");
  await expect(dialog).toBeHidden();
  await open(page, root, "standard");
  await confirm.click();
  await expect(dialog).toBeHidden();
  await expect(log("standard")).toHaveText("open:false open:false open:false cancel open:false confirm");

  // The danger confirm starts work: until the parent ends it, nothing closes, cancels or confirms again.
  dialog = await open(page, root, "danger");
  ({ cancel, confirm, close } = partsOf(dialog));
  await page.keyboard.press("Tab");
  expect(await ringOf(confirm)).toBe(`1px solid ${V5.focus} 2px`);
  await confirm.dblclick();
  await expect(confirm).toHaveAttribute("aria-busy", "true");
  await expect(confirm).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  await page.keyboard.press("Escape");
  await page.mouse.click(4, 4);
  await close.click();
  // Playwright waits for an aria-disabled button to become enabled, so this presses the mouse on it.
  const box = await cancel.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(cancel).toBeFocused();
  await expect(dialog).toBeVisible();
  await expect(log("danger")).toHaveText("confirm");
  await expect(dialog.getByRole("status")).toHaveText("Working");

  await page.evaluate(() => window.__finish_danger(false));
  await expect(confirm).not.toHaveAttribute("aria-busy", "true");
  await confirm.click();
  await page.evaluate(() => window.__finish_danger(true));
  await expect(dialog).toBeHidden();
  await expect(root.locator("#open-danger")).toBeFocused();
  await expect(log("danger")).toHaveText("confirm confirm");
});

test("J3ConfirmDialog stays compact on a phone, with both actions inside the frame at twice the text size", verification({
  component: "j3confirmdialog",
  category: "reflow",
  states: ["danger", "busy"],
  variants: ["phone-412-touch", "phone-320-touch", "text-scale-2"],
  note: "Chromium touch contexts at 412 and 320 px with a 16 px and a 32 px root: the dialog keeps J3Dialog's phone layout without going full screen, fits the viewport, and keeps the title and both footer buttons inside its frame.",
}), async ({ browser }) => {
  for (const width of [412, 320]) {
    const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width, height: 740 } });
    try {
      const page = await context.newPage();
      const root = await fixture(page);
      for (const [id, scale] of [["danger", 1], ["busy", 2]]) {
        await page.evaluate((value) => { document.documentElement.style.fontSize = `${value * 100}%`; }, scale);
        const dialog = await open(page, root, id);
        const frame = await dialog.boundingBox();
        expect(frame.x).toBeGreaterThanOrEqual(0);
        expect(frame.x + frame.width).toBeLessThanOrEqual(width);
        expect(frame.height).toBeLessThan(740 * 0.6);
        const { cancel, confirm } = partsOf(dialog);
        for (const part of [cancel, confirm, dialog.locator("h3")]) {
          const box = await part.boundingBox();
          expect(box.x).toBeGreaterThanOrEqual(frame.x);
          expect(box.x + box.width).toBeLessThanOrEqual(frame.x + frame.width);
          expect(box.y + box.height).toBeLessThanOrEqual(frame.y + frame.height);
        }
        await page.evaluate((name) => window[`__finish_${name}`](true), id);
        await expect(dialog).toBeHidden();
      }
    } finally {
      await context.close();
    }
  }
});

test("J3ConfirmDialog keeps a long message, stacked buttons and Close usable at 412 px and twice the text size", verification({
  component: "j3confirmdialog",
  category: "reflow",
  states: ["danger", "long-message"],
  variants: ["live-modal", "narrow-412", "phone-412-touch", "text-scale-2"],
  note: "Chromium live modal at 412 px with a 32 px root, with a mouse and with touch: title, Close and both stacked buttons stay inside the frame with no label cut off sideways, the stacked footer keeps its space above and below (A262), the long body scrolls to its end, and Close closes the dialog.",
}), async ({ browser }) => {
  for (const touch of [false, true]) {
    const context = await browser.newContext({ hasTouch: touch, isMobile: touch, viewport: { width: 412, height: 740 } });
    try {
      const page = await context.newPage();
      const root = await fixture(page);
      await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
      const dialog = await open(page, root, "long");
      await dialog.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished)));
      const read = () => dialog.evaluate((el) => {
        const box = (node) => { const { left, top, right, bottom } = node.getBoundingClientRect(); return { left, top, right, bottom }; };
        const [cancel, confirm] = el.querySelectorAll("footer > button");
        const viewport = el.querySelector(".j3-dialog-body > .j3-scroll-area-viewport");
        const texts = [el.querySelector("h3"), ...el.querySelectorAll("footer .j3-button-label")];
        return {
          frame: box(el), footer: box(el.querySelector("footer")), cancel: box(cancel), confirm: box(confirm), viewport: box(viewport),
          parts: [el.querySelector("h3"), el.querySelector("button.j3-dialog-close"), cancel, confirm].map(box),
          clipped: texts.filter((node) => node.scrollWidth > node.clientWidth + 1).map((node) => node.textContent),
          overflow: viewport.scrollHeight - viewport.clientHeight,
          left: viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop,
        };
      });
      const start = await read();
      const label = touch ? "touch" : "mouse";
      expect(start.frame.left, label).toBeGreaterThanOrEqual(0);
      expect(start.frame.right, label).toBeLessThanOrEqual(412);
      expect(start.frame.top, label).toBeGreaterThanOrEqual(0);
      expect(start.frame.bottom, label).toBeLessThanOrEqual(740);
      for (const part of start.parts) {
        expect(part.left, label).toBeGreaterThanOrEqual(start.frame.left);
        expect(part.right, label).toBeLessThanOrEqual(start.frame.right);
        expect(part.top, label).toBeGreaterThanOrEqual(start.frame.top);
        expect(part.bottom, label).toBeLessThanOrEqual(start.frame.bottom);
      }
      expect(start.clipped, label).toEqual([]);
      expect(start.confirm.top - start.cancel.bottom, `${label}: the buttons stack`).toBeCloseTo(8, 1);
      // The phone layout keeps its own 4 px footer padding.
      const space = touch ? 4 : 8;
      expect(start.cancel.top - start.footer.top, label).toBeCloseTo(space, 1);
      expect(start.footer.bottom - start.confirm.bottom, label).toBeCloseTo(space, 1);

      expect(start.overflow, `${label}: the long body scrolls`).toBeGreaterThan(100);
      await dialog.locator(".j3-dialog-body > .j3-scroll-area-viewport").evaluate((el) => { el.scrollTop = el.scrollHeight; });
      const end = await read();
      expect(end.left, label).toBeLessThanOrEqual(1);
      expect(end.viewport.bottom, label).toBeLessThanOrEqual(end.footer.top + 0.5);
      expect(end.footer, label).toEqual(start.footer);
      await partsOf(dialog).close.click();
      await expect(dialog).toBeHidden();
    } finally {
      await context.close();
    }
  }
});

test("J3ConfirmDialog stays readable in forced colours, busy arc included", verification({
  component: "j3confirmdialog",
  category: "appearance",
  states: ["danger", "busy", "focus-visible"],
  variants: ["forced-colors-light", "forced-colors-dark"],
  note: "Chromium forced-colors: active in light and dark: the danger confirm's fill, border and label are system colours, its focus outline is Highlight, and the busy arc is ButtonText.",
}), async ({ page }) => {
  for (const colorScheme of ["light", "dark"]) {
    await page.emulateMedia({ forcedColors: "active", colorScheme });
    const root = await fixture(page);
    const system = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement("div"));
      const read = (name) => { probe.style.cssText = `forced-color-adjust: none; color: ${name}`; return getComputedStyle(probe).color; };
      const colors = Object.fromEntries(["ButtonText", "ButtonFace", "Highlight"].map((name) => [name, read(name)]));
      probe.remove();
      return colors;
    });
    expect(system.ButtonText).not.toBe(system.ButtonFace);
    const paint = (locator) => locator.evaluate((el) => {
      const s = getComputedStyle(el);
      return { color: s.color, background: s.backgroundColor, border: s.borderTopColor };
    });
    expect(await paint(partsOf(root.locator("#specimen-danger")).confirm)).toEqual({ color: system.ButtonText, background: system.ButtonFace, border: system.ButtonText });
    const arc = partsOf(root.locator("#specimen-busy")).confirm.locator("svg.j3-button-arc");
    await expect(arc).toHaveCSS("color", system.ButtonText);

    const dialog = await open(page, root, "danger");
    await page.keyboard.press("Tab");
    const { confirm } = partsOf(dialog);
    await expect(confirm).toBeFocused();
    expect(await ringOf(confirm)).toBe(`1px solid ${system.Highlight} 2px`);
  }
});

test("J3ConfirmDialog server-renders every state and hydrates it without a mismatch", verification({
  component: "j3confirmdialog",
  category: "rendering",
  states: ["standard", "danger", "busy", "closed", "open"],
  variants: ["ssr-hydration"],
  note: "renderToString and hydration in Chromium: each state as a specimen and closed, and one live open dialog that becomes modal with focus on the safe action, with no Vue warning or page error.",
}), async ({ page }) => {
  const problems = [];
  page.on("console", (message) => { if (["warning", "error"].includes(message.type())) problems.push(message.text()); });
  page.on("pageerror", (error) => problems.push(error.message));
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/confirm-dialog-ssr.ts").then(() => undefined));
  const [specimens, closed, live] = await page.evaluate(() => window.ssrHtml);
  expect(specimens.match(/<section[^>]*data-j3-cmp="J3ConfirmDialog"/g)).toHaveLength(3);
  expect(closed.match(/<dialog/g)).toHaveLength(3);
  expect(closed).not.toContain("Removes the draft permanently.");
  expect(live).toContain("Removes the draft permanently.");
  await page.evaluate(() => window.hydrate());
  await expect(page.locator("#ssr-specimen-busy footer > button").last()).toHaveAttribute("aria-busy", "true");
  const dialog = page.locator("dialog#ssr-open[open]");
  await expect(dialog).toBeVisible();
  await expect(partsOf(dialog).cancel).toBeFocused();
  expect(problems).toEqual([]);
});
