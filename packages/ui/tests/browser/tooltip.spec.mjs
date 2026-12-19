import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/tooltip.ts").then(() => undefined));
  const root = page.locator("#tooltips");
  await expect(root.locator("#reload")).toBeVisible();
  return root;
};

/** A colour token resolved the way the browser computes a colour. */
const colour = (root, name) => root.evaluate((el, name) => {
  const probe = el.appendChild(document.createElement("i"));
  probe.style.color = `var(${name})`;
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}, name);

const rect = locator => locator.evaluate(el => {
  const { left, top, right, bottom, width, height } = el.getBoundingClientRect();
  return { left, top, right, bottom, width, height };
});
const tipOf = (root, id) => root.locator(`#${id} [role=tooltip]`);
const isOpen = locator => locator.evaluate(el => el.matches(":popover-open"));

test("J3Tooltip shows on keyboard focus as the black, control-framed overlay 8 px above its trigger", verification({
  component: "j3tooltip", category: "appearance",
  states: ["visible"], variants: ["default"],
  note: "Chromium computed style and layout against the v5 roles and the overlay look rule; inventory row 11 (Visible). The surface is the v5 canvas as ruled for 5.0, where the v1.38 state label names #0d0707. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const tip = tipOf(root, "tip-reload");
  expect(await isOpen(tip)).toBe(false);
  await root.locator("#reload").focus();
  await expect.poll(() => isOpen(tip)).toBe(true);
  await page.waitForTimeout(150);
  await expect(tip).toHaveText("Reload keeps the current layout");
  await expect(tip).toHaveCSS("background-color", await colour(root, "--color-v5-canvas"));
  await expect(tip).toHaveCSS("color", await colour(root, "--color-v5-heading"));
  for (const side of ["top", "right", "bottom", "left"]) {
    await expect(tip).toHaveCSS(`border-${side}-width`, "1px");
    await expect(tip).toHaveCSS(`border-${side}-style`, "solid");
    await expect(tip).toHaveCSS(`border-${side}-color`, await colour(root, "--color-v5-control"));
  }
  await expect(tip).toHaveCSS("padding", "4px 8px");
  await expect(tip).toHaveCSS("font-size", "12px");
  await expect(tip).toHaveCSS("line-height", "16px");
  await expect(tip).toHaveCSS("box-shadow", "none");
  await expect(tip).toHaveCSS("border-radius", "0px");
  await expect(tip).toHaveCSS("pointer-events", "none");
  const trigger = await rect(root.locator("#reload"));
  const box = await rect(tip);
  expect(box.height).toBe(26);
  expect(trigger.top - box.bottom).toBeGreaterThanOrEqual(8);
  expect(trigger.top - box.bottom).toBeLessThan(9);
  expect(Math.abs((box.left + box.right) / 2 - (trigger.left + trigger.right) / 2)).toBeLessThanOrEqual(1);
});

test("J3Tooltip with a shortcut shows the key cap after its text and describes the trigger with both", verification({
  component: "j3tooltip", category: "structure",
  states: ["with-shortcut"], variants: ["shortcut"],
  note: "Chromium DOM, computed style and accessible description; inventory row 11 (With shortcut). The key is the quiet J3Kbd. v1.38 drew this state as a static mock; 5.0 makes it the shortcut prop. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const trigger = root.locator("#search");
  const tip = tipOf(root, "tip-search");
  await trigger.focus();
  await expect.poll(() => isOpen(tip)).toBe(true);
  const key = tip.locator("kbd.j3-kbd");
  await expect(key).toHaveText("/");
  await expect(key).not.toHaveClass(/j3-kbd--lit/);
  await expect(tip).toHaveText("Search /");
  await expect(trigger).toHaveAccessibleDescription("Search /");
  const id = await tip.getAttribute("id");
  await expect(trigger).toHaveAttribute("aria-describedby", id);
  const keyBox = await rect(key);
  const box = await rect(tip);
  expect(keyBox.right).toBeLessThanOrEqual(box.right - 8);
  await page.keyboard.press("Tab");
  await expect.poll(() => isOpen(tip)).toBe(false);
  await expect(trigger).not.toHaveAttribute("aria-describedby", /.+/);
});

test("J3Tooltip waits 500 ms on hover, hides when the pointer leaves and on Escape, and open holds a changed hint", verification({
  component: "j3tooltip", category: "keyboard",
  states: ["visible"], variants: ["default"],
  note: "Chromium mouse hover timing, Escape and the open prop holding a changed hint (Copied). The 500 ms wait is measured against the page clock, not exactly. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const tip = tipOf(root, "tip-reload");
  await root.locator("#reload").hover();
  await page.waitForTimeout(300);
  expect(await isOpen(tip)).toBe(false);
  await expect.poll(() => isOpen(tip), { timeout: 2000 }).toBe(true);
  await page.mouse.move(0, 0);
  await expect.poll(() => isOpen(tip)).toBe(false);
  await root.locator("#reload").focus();
  await expect.poll(() => isOpen(tip)).toBe(true);
  await page.keyboard.press("Escape");
  await expect.poll(() => isOpen(tip)).toBe(false);

  const copy = tipOf(root, "tip-copy");
  await root.locator("#copy").click();
  await expect.poll(() => isOpen(copy)).toBe(true);
  await expect(copy).toHaveText("Copied");
  await page.mouse.move(0, 0);
  await root.locator("#reload").focus();
  await page.waitForTimeout(100);
  expect(await isOpen(copy)).toBe(true);
  await page.evaluate(() => { window.tooltipCopied.value = false; });
  await expect.poll(() => isOpen(copy)).toBe(false);
});

test("Escape dismisses a hover-shown J3Tooltip while focus is elsewhere, and text arriving while open shows it", verification({
  component: "j3tooltip", category: "keyboard",
  states: ["visible"], variants: ["default"],
  note: "Chromium: the pointer rests on a trigger while focus stays on the page body, then Escape (WCAG 1.4.13 dismissible); and a tip held open whose text starts empty shows once its text arrives. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const tip = tipOf(root, "tip-reload");
  await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
  await root.locator("#reload").hover();
  await expect.poll(() => isOpen(tip), { timeout: 2000 }).toBe(true);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  await page.keyboard.press("Escape");
  await expect.poll(() => isOpen(tip)).toBe(false);
  await expect(root.locator("#reload")).not.toHaveAttribute("aria-describedby", /.+/);

  const late = tipOf(root, "tip-late");
  expect(await isOpen(late)).toBe(false);
  await page.evaluate(() => { window.tooltipLate.value = "Saved"; });
  await expect.poll(() => isOpen(late)).toBe(true);
  await expect(late).toHaveText("Saved");
});

test("J3Tooltip keeps its place when the viewport resizes, and a provider's reduced motion drops the rise", verification({
  component: "j3tooltip", category: "motion",
  states: ["visible"], variants: ["default"],
  note: "Chromium: the viewport narrows by 40 px while a tip is shown, and J3Provider motion reduce turns the j3-tooltip-in animation off without the media query.",
}), async ({ page }) => {
  const root = await fixture(page);
  const tip = tipOf(root, "tip-reload");
  await root.locator("#reload").focus();
  await expect.poll(() => isOpen(tip)).toBe(true);
  const size = page.viewportSize();
  await page.setViewportSize({ width: size.width - 40, height: size.height });
  await page.waitForTimeout(200);
  const trigger = await rect(root.locator("#reload"));
  const box = await rect(tip);
  expect(trigger.top - box.bottom).toBeGreaterThanOrEqual(8);
  expect(trigger.top - box.bottom).toBeLessThan(9);
  expect(box.left).toBeGreaterThanOrEqual(8);
  expect(box.right).toBeLessThanOrEqual(size.width - 40 - 8);

  const calm = tipOf(root, "tip-calm");
  await root.locator("#calm").focus();
  await expect.poll(() => isOpen(calm)).toBe(true);
  await expect(calm).toHaveCSS("animation-name", "none");
});

test("J3Tooltip flips below at the top edge, stays 8 px inside the viewport, wraps at 320 px and escapes a clipping card", verification({
  component: "j3tooltip", category: "reflow",
  states: ["visible"], variants: ["default"],
  note: "Chromium layout at the desktop and narrow viewports: flip below, the 8 px viewport margin, the 320 px maximum less the margins, and the top layer over an overflow-hidden card.",
}), async ({ page }) => {
  const root = await fixture(page);
  const view = await page.evaluate(() => ({ width: document.documentElement.clientWidth, height: document.documentElement.clientHeight }));

  const corner = tipOf(root, "tip-corner");
  await root.locator("#corner").focus();
  await expect.poll(() => isOpen(corner)).toBe(true);
  await page.waitForTimeout(150);
  const button = await rect(root.locator("#corner"));
  const below = await rect(corner);
  expect(below.top - button.bottom).toBeGreaterThanOrEqual(8);
  expect(below.left).toBeGreaterThanOrEqual(8);

  const long = tipOf(root, "tip-long");
  await root.locator("#long").scrollIntoViewIfNeeded();
  await root.locator("#long").focus();
  await expect.poll(() => isOpen(long)).toBe(true);
  await page.waitForTimeout(150);
  const wide = await rect(long);
  expect(wide.width).toBe(Math.min(320, view.width - 16));
  expect(wide.height).toBeGreaterThan(26);
  expect(wide.left).toBeGreaterThanOrEqual(8);
  expect(wide.right).toBeLessThanOrEqual(view.width - 8);

  const clipped = tipOf(root, "tip-clipped");
  await root.locator("#clipped").scrollIntoViewIfNeeded();
  await root.locator("#clipped").focus();
  await expect.poll(() => isOpen(clipped)).toBe(true);
  await page.waitForTimeout(150);
  const card = await rect(root.locator("#card"));
  const shown = await rect(clipped);
  // Its top edge is outside the card, and the frame still draws there: the top layer is not clipped.
  expect(shown.top).toBeLessThan(card.top - 4);
  const control = (await colour(root, "--color-v5-control")).match(/\d+/g).slice(0, 3).map(Number);
  const x = Math.round((shown.left + shown.right) / 2);
  const shot = await page.screenshot({ clip: { x, y: Math.floor(shown.top), width: 1, height: 1 }, animations: "disabled" });
  const drawn = await page.evaluate(async shot => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${shot}`)).blob());
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  }, shot.toString("base64"));
  expect(drawn).toEqual(control);
  // It never takes the pointer.
  const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest("[role=tooltip]") ?? null, { x: shown.left + 4, y: shown.top + 4 });
  expect(hit).toBeNull();
});

test("J3Tooltip follows its trigger on scroll and hides when the trigger leaves the screen", verification({
  component: "j3tooltip", category: "reflow",
  states: ["visible"], variants: ["default"],
  note: "Chromium page scroll with the tooltip shown: it keeps its 8 px gap while the trigger moves and hides once the trigger is off screen.",
}), async ({ page }) => {
  const root = await fixture(page);
  const tip = tipOf(root, "tip-reload");
  await root.locator("#reload").focus();
  await expect.poll(() => isOpen(tip)).toBe(true);
  await page.mouse.wheel(0, 120);
  await page.waitForTimeout(200);
  const trigger = await rect(root.locator("#reload"));
  const box = await rect(tip);
  expect(trigger.top - box.bottom).toBeGreaterThanOrEqual(8);
  expect(trigger.top - box.bottom).toBeLessThan(9);
  await page.evaluate(() => window.scrollBy(0, 2000));
  await expect.poll(() => isOpen(tip)).toBe(false);
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("J3Tooltip appears without its rise under reduced motion", verification({
    component: "j3tooltip", category: "motion",
    states: ["visible"], variants: ["default"],
    note: "Chromium with prefers-reduced-motion: reduce emulated; the j3-tooltip-in animation is off.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const tip = tipOf(root, "tip-reload");
    await root.locator("#reload").focus();
    await expect.poll(() => isOpen(tip)).toBe(true);
    await expect(tip).toHaveCSS("animation-name", "none");
  });
  test("J3Tooltip rises into place as it fades in without reduced motion", verification({
    component: "j3tooltip", category: "motion",
    states: ["visible"], variants: ["default"],
    note: "Chromium without reduced motion: the j3-tooltip-in animation runs over v5.motion-fast.",
  }), async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const root = await fixture(page);
    const tip = tipOf(root, "tip-reload");
    await root.locator("#reload").focus();
    await expect.poll(() => isOpen(tip)).toBe(true);
    await expect(tip).toHaveCSS("animation-name", "j3-tooltip-in");
    await expect(tip).toHaveCSS("animation-duration", "0.1s");
  });
});

test.describe("touch", () => {
  test.use({ hasTouch: true, isMobile: true });
  test("J3Tooltip shows on a tap and clears a 44 px touch target", verification({
    component: "j3tooltip", category: "enhancements",
    states: ["visible"], variants: ["default"],
    note: "Chromium mobile emulation (hasTouch, isMobile) so pointer: coarse matches; a tap shows it and the gap grows by half the shortfall from a 44 px target. Not a real device.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const tip = tipOf(root, "tip-reload");
    await root.locator("#reload").tap();
    await expect.poll(() => isOpen(tip)).toBe(true);
    await page.waitForTimeout(150);
    const trigger = await rect(root.locator("#reload"));
    const box = await rect(tip);
    const extra = Math.max(0, (44 - trigger.height) / 2);
    expect(trigger.top - box.bottom).toBeGreaterThanOrEqual(8 + extra - 1);
    expect(trigger.top - box.bottom).toBeLessThan(8 + extra + 1);
  });
  test("J3Tooltip on plain words shows on a tap and hides on a tap outside", verification({
    component: "j3tooltip", category: "enhancements",
    states: ["visible"], variants: ["default"],
    note: "Chromium mobile emulation (hasTouch, isMobile): the trigger is plain text, so nothing takes focus and only the tap handler can show it; a tap elsewhere hides it. Not a real device.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const tip = tipOf(root, "tip-plain");
    await root.locator("#plain").tap();
    await expect.poll(() => isOpen(tip)).toBe(true);
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
    const words = await rect(root.locator("#plain"));
    await page.touchscreen.tap(Math.max(4, words.left - 60), words.top + 200);
    await expect.poll(() => isOpen(tip)).toBe(false);
  });
});
