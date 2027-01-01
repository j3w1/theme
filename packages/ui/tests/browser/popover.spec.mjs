import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/popover.ts").then(() => undefined));
  const root = page.locator("#popovers");
  await expect(root.locator("#look button.j3-button")).toBeVisible();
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
const panelOf = (root, id) => root.locator(`#${id} > .j3-popover-panel`);
const triggerOf = (root, id) => root.locator(`#${id} > .j3-popover-trigger button`).first();
const isOpen = locator => locator.evaluate(el => el.matches(":popover-open")).catch(() => false);
const focused = page => page.evaluate(() => document.activeElement?.id || document.activeElement?.className || null);
const view = page => page.evaluate(() => ({ width: document.documentElement.clientWidth, height: document.documentElement.clientHeight }));
// Presses Escape on the focused element, then reports how the panel leaves: its transition while leaving, and
// whether it is still in the page three frames later.
const leave = (panel) => panel.evaluate(async el => {
  document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  await Promise.resolve();
  const style = getComputedStyle(el);
  const leaving = { classes: [...el.classList], property: style.transitionProperty, duration: style.transitionDuration, pointer: style.pointerEvents };
  for (let frame = 0; frame < 3; frame += 1) await new Promise(resolve => requestAnimationFrame(resolve));
  return { ...leaving, connected: el.isConnected };
});
// Controls on the page under the sheet's dim, at the top left, each recording every press, focus, click and value
// change that reaches it.
const underlay = page => page.evaluate(() => {
  const row = document.body.appendChild(document.createElement("div"));
  row.style.cssText = "position: fixed; top: 10px; left: 10px; display: flex; gap: 12px";
  row.innerHTML = '<button type="button" id="under-button">Under</button><input id="under-text" aria-label="Under text" style="width: 80px"><input type="range" id="under-range" aria-label="Under range" min="0" max="100" value="50" style="width: 120px">';
  window.underEvents = [];
  for (const el of row.children) {
    for (const type of ["pointerdown", "touchstart", "mousedown", "focus", "click", "input", "change"]) el.addEventListener(type, () => window.underEvents.push(`${el.id} ${type}`));
  }
  // Where focus goes during a press: the trigger, or anything else by its id or class.
  window.focusMoves = [];
  document.addEventListener("focusin", event => window.focusMoves.push(event.target.closest(".j3-popover-trigger") ? "trigger" : event.target.id || event.target.className), true);
});
// A point a quarter of the way across an element: on a range input that is a value other than its 50.
const pointOn = (page, selector) => page.evaluate(selector => {
  const { left, top, width, height } = document.querySelector(selector).getBoundingClientRect();
  return { x: left + width / 4, y: top + height / 2 };
}, selector);
// A real touch through CDP: down, held for hold ms, then up, as a finger that rests on the glass.
const touch = async (page, { x, y }, hold) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await page.waitForTimeout(hold);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
};
// After a press on the dim the sheet has closed and nothing under it heard anything, even once a late click would
// have arrived.
const nothingUnder = async (page, trigger) => {
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.underEvents)).toEqual([]);
  expect(await page.locator("#under-range").inputValue()).toBe("50");
  await expect(trigger).toBeFocused();
};
// Records every press that reaches an element, with its target's class (window[name]), and the target of every
// pointerdown in the page (window.pressTargets), so a test can tell that a tap landed on the sheet's scrim.
const hear = (locator, name) => locator.evaluate((el, name) => {
  window[name] = [];
  for (const type of ["pointerdown", "touchstart", "mousedown", "click"]) el.addEventListener(type, event => window[name].push(`${type} ${event.composedPath()[0].className}`));
  window.pressTargets = [];
  if (window.pressTargetsHeard) return;
  window.pressTargetsHeard = true;
  document.addEventListener("pointerdown", event => window.pressTargets.push(event.composedPath()[0].className), true);
}, name);
// Two quick taps at one point, 30 ms each with a 40 ms gap: the second lands while the sheet fades out.
const doubleTap = async (page, { x, y }) => {
  const cdp = await page.context().newCDPSession(page);
  for (const gap of [40, 0]) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await page.waitForTimeout(30);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(gap);
  }
  await cdp.detach();
};
// Records the presses, releases and clicks that reach an element (window[name]), by type.
const listen = (locator, name) => locator.evaluate((el, name) => {
  window[name] = [];
  for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "dblclick"]) el.addEventListener(type, () => window[name].push(type));
}, name);
// The timed tests lengthen this popover's leave fade (v5.motion-regular, 140 ms) to 400 ms, so a press timed to begin
// inside the fade does so on a loaded machine too; the touches end once the panel has gone, before a long press.
const slowFade = locator => locator.evaluate(el => el.style.setProperty("--v5-motion-motion-regular", "400ms"));
// Keys and touches on a CDP session the test holds, timed by Node's own clock, so the time between them stays as
// written without a round trip to the test runner.
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
// Escape goes down, and closes the top popover, at once; it comes up only when the test calls the function returned,
// so the time after the close is not spent waiting for the key's release.
const escapeKey = async cdp => {
  const key = type => cdp.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await key("keyDown");
  return () => key("keyUp");
};
// A real touch, held hold ms; with gone, the finger stays down after that until the panel has left the page, so the
// press always outlasts the leave fade, however slow the machine.
const press = async (cdp, { x, y }, hold, gone) => {
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await wait(hold);
  if (gone) await expect(gone).toHaveCount(0);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
};
// How many event listeners the document and the window hold, by type and phase, read through CDP.
const listenersOf = async cdp => {
  const counts = {};
  for (const expression of ["document", "window"]) {
    const { result } = await cdp.send("Runtime.evaluate", { expression });
    const { listeners } = await cdp.send("DOMDebugger.getEventListeners", { objectId: result.objectId });
    for (const { type, useCapture } of listeners) {
      const key = `${expression} ${type}${useCapture ? " capture" : ""}`;
      counts[key] = (counts[key] ?? 0) + 1;
    }
  }
  return counts;
};
/** The update:open values a tracked fixture popover has emitted, in order. */
const emitsOf = (page, id) => page.evaluate(id => window.popoverEmits.filter(([source]) => source === id).map(([, value]) => value), id);
// Settles the 100 ms rise before measuring.
const settle = page => page.waitForTimeout(150);
// A closing panel stays connected and :popover-open while it fades out, so "still open" is read from the
// trigger's state and the absence of the leave class, after the leave would have finished.
const stillOpen = async (page, trigger, panel) => {
  await page.waitForTimeout(400);
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(panel).toHaveCount(1);
  expect(await panel.evaluate(el => el.classList.contains("j3-popover-leave-active"))).toBe(false);
};

test("J3Popover opens as the black, control-framed panel of the overlay look", verification({
  component: "j3popover", category: "appearance",
  states: ["closed-trigger", "open-trigger"], variants: ["default"],
  note: "Chromium computed style against the v5 roles and the overlay look rule; inventory row 12 (Closed trigger, Open trigger) and value census row 15 (padding 8). The width is at most 320 px as ruled for 5.0, where v1.38 allowed 360 px. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const trigger = triggerOf(root, "look");
  const panel = panelOf(root, "look");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toHaveText("Shipment");
  await expect(trigger.locator("svg.j3-popover-chevron")).toHaveCSS("color", await colour(root, "--color-v5-rose"));
  await expect(panel).toHaveCount(0);
  await trigger.click();
  await expect.poll(() => isOpen(panel)).toBe(true);
  await settle(page);
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(trigger).toHaveAttribute("aria-controls", await panel.getAttribute("id"));
  await page.mouse.move(0, 0);
  await expect(trigger.locator("svg.j3-popover-chevron")).toHaveCSS("color", await colour(root, "--color-v5-active"));
  await expect(page.getByRole("group", { name: "Shipment" })).toBeVisible();
  await expect(panel).toHaveCSS("background-color", await colour(root, "--color-v5-canvas"));
  await expect(panel).toHaveCSS("color", await colour(root, "--color-v5-text"));
  for (const side of ["top", "right", "bottom", "left"]) {
    await expect(panel).toHaveCSS(`border-${side}-width`, "1px");
    await expect(panel).toHaveCSS(`border-${side}-style`, "solid");
    await expect(panel).toHaveCSS(`border-${side}-color`, await colour(root, "--color-v5-control"));
  }
  await expect(panel).toHaveCSS("padding", "8px");
  await expect(panel).toHaveCSS("border-radius", "0px");
  await expect(panel).toHaveCSS("box-shadow", "none");
  await expect(panel).toHaveCSS("animation-name", "j3-popover-in");
});

test("J3Popover joins a framed trigger with the control border and opens 2 px clear of a frameless one", verification({
  component: "j3popover", category: "appearance",
  states: ["open-trigger"], variants: ["default", "trigger-slot"],
  note: "Chromium layout: the J3Button trigger has a visible top border, so the panel overlaps it by 1 px and the trigger takes the v5 control border while open; a tertiary J3Button has a transparent border, so its panel opens 2 px below. Both are left-aligned and at least the trigger's width.",
}), async ({ page }) => {
  const root = await fixture(page);
  const control = await colour(root, "--color-v5-control");
  const framed = triggerOf(root, "look");
  const before = await framed.evaluate(el => getComputedStyle(el).borderBottomColor);
  expect(before).not.toBe(control);
  await framed.click();
  const panel = panelOf(root, "look");
  await expect.poll(() => isOpen(panel)).toBe(true);
  await settle(page);
  await expect(framed).toHaveAttribute("data-j3-join", "below");
  for (const side of ["top", "right", "bottom", "left"]) await expect(framed).toHaveCSS(`border-${side}-color`, control);
  const button = await rect(framed);
  const box = await rect(panel);
  expect(box.top).toBe(button.bottom - 1);
  expect(box.left).toBe(button.left);
  expect(box.width).toBeGreaterThanOrEqual(button.width);
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(framed).not.toHaveAttribute("data-j3-join", /.*/);
  await expect(framed).toHaveCSS("border-bottom-color", before);

  const frameless = root.locator("#frameless-trigger");
  await frameless.click();
  const detached = panelOf(root, "frameless");
  await expect.poll(() => isOpen(detached)).toBe(true);
  await settle(page);
  await expect(frameless).toHaveAttribute("aria-expanded", "true");
  await expect(frameless).not.toHaveAttribute("data-j3-join", /.*/);
  const ghost = await rect(frameless);
  const clear = await rect(detached);
  expect(clear.top).toBe(ghost.bottom + 2);
  expect(clear.left).toBe(ghost.left);
  expect(clear.width).toBeGreaterThanOrEqual(ghost.width);
});

test("J3Popover flips above at the bottom edge and shifts inside the right edge", verification({
  component: "j3popover", category: "reflow",
  states: ["open-trigger"], variants: ["default"],
  note: "Chromium layout at the desktop and narrow viewports: a trigger fixed 4 px above the bottom opens above with the 1 px join, and a trigger fixed 4 px from the right edge keeps its 200 px panel 6 px inside the viewport.",
}), async ({ page }) => {
  const root = await fixture(page);
  const size = await view(page);
  const bottom = triggerOf(root, "bottom");
  await bottom.click();
  const up = panelOf(root, "bottom");
  await expect.poll(() => isOpen(up)).toBe(true);
  await settle(page);
  await expect(up).toHaveAttribute("data-side", "above");
  await expect(bottom).toHaveAttribute("data-j3-join", "above");
  const low = await rect(bottom);
  const above = await rect(up);
  expect(above.bottom).toBe(low.top + 1);
  expect(above.top).toBeGreaterThanOrEqual(6);
  await page.keyboard.press("Escape");
  await expect(up).toHaveCount(0);

  const right = triggerOf(root, "right");
  await right.click();
  const shifted = panelOf(root, "right");
  await expect.poll(() => isOpen(shifted)).toBe(true);
  await settle(page);
  const edge = await rect(right);
  const box = await rect(shifted);
  expect(edge.right).toBe(size.width - 4);
  expect(box.right).toBe(size.width - 6);
  expect(box.left).toBeLessThan(edge.left);
  expect(box.width).toBe(200 + 2 * 8 + 2);
});

test("J3Popover moves focus into the panel on opening and back to the trigger on Escape and close", verification({
  component: "j3popover", category: "keyboard",
  states: ["open-trigger"], variants: ["default", "trigger-slot"],
  note: "Chromium keyboard: Enter on the trigger opens it and focuses the first button inside; Escape closes it with focus back on the trigger; the default slot's close does the same. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const trigger = triggerOf(root, "look");
  await trigger.focus();
  await page.keyboard.press("Enter");
  const panel = panelOf(root, "look");
  await expect.poll(() => isOpen(panel)).toBe(true);
  await expect(root.locator("#done")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Enter");
  await expect(root.locator("#done")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(panel).toHaveCount(0);
  await expect(trigger).toBeFocused();

  const frameless = root.locator("#frameless-trigger");
  await frameless.focus();
  await page.keyboard.press("Space");
  await expect(root.locator("#unpaid")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(frameless).toBeFocused();
  await expect(frameless).toHaveAttribute("aria-expanded", "false");
});

test("J3Popover closes on a press outside without moving focus to the trigger", verification({
  component: "j3popover", category: "keyboard",
  states: ["open-trigger", "closed-trigger"], variants: ["default"],
  note: "Chromium pointer: a press on an outside input closes the panel and focus stays on that input; a press on plain page text closes it and focus does not return to the trigger.",
}), async ({ page }) => {
  const root = await fixture(page);
  const trigger = triggerOf(root, "look");
  const panel = panelOf(root, "look");
  await trigger.click();
  await expect(root.locator("#done")).toBeFocused();
  await root.locator("#elsewhere").click();
  await expect(panel).toHaveCount(0);
  await expect(root.locator("#elsewhere")).toBeFocused();
  await trigger.click();
  await expect(root.locator("#done")).toBeFocused();
  const size = await view(page);
  await page.mouse.click(size.width - 10, size.height - 200);
  await expect(panel).toHaveCount(0);
  await expect(trigger).not.toBeFocused();
});

test("A trigger slot's own toggle closes the popover even when another control comes first in the trigger", verification({
  component: "j3popover", category: "keyboard",
  states: ["open-trigger", "closed-trigger"], variants: ["trigger-slot"],
  note: "Chromium pointer: the trigger slot holds a field and then the toggle button. A press anywhere in the trigger is not outside: clicking the field leaves the panel open, and clicking the toggle again closes it, rather than closing on the press and reopening on the click.",
}), async ({ page }) => {
  const root = await fixture(page);
  const toggle = root.locator("#multi-toggle");
  const panel = panelOf(root, "multi");
  await toggle.click();
  await expect.poll(() => isOpen(panel)).toBe(true);
  await root.locator("#multi-query").click();
  await stillOpen(page, toggle, panel);
  await toggle.click();
  await expect(panel).toHaveCount(0);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("A trigger slot with no control anchors the panel to its own text", verification({
  component: "j3popover", category: "structure",
  states: ["open-trigger"], variants: ["trigger-slot"],
  note: "Chromium layout: the trigger slot is a span of words with no button, link or tabindex; the panel opens 2 px under the words and stays open, instead of anchoring to the trigger wrapper's empty box and closing at once.",
}), async ({ page }) => {
  const root = await fixture(page);
  const words = root.locator("#words-trigger");
  const panel = panelOf(root, "words");
  await words.click();
  await expect.poll(() => isOpen(panel)).toBe(true);
  await page.waitForTimeout(400);
  await expect(panel).toHaveCount(1);
  expect(await panel.evaluate(el => el.classList.contains("j3-popover-leave-active"))).toBe(false);
  const text = await rect(words);
  const box = await rect(panel);
  expect(box.top).toBe(text.bottom + 2);
  expect(box.left).toBe(text.left);
});

test("J3Popover closes when its trigger scrolls out of a scrolling box, and follows it while visible", verification({
  component: "j3popover", category: "reflow",
  states: ["open-trigger"], variants: ["default"],
  note: "Chromium scroll inside an overflow: auto box: a 10 px scroll moves the panel with its trigger; scrolling the trigger above the box's visible area closes the panel, rather than leaving it floating over other content.",
}), async ({ page }) => {
  const root = await fixture(page);
  const box = root.locator("#box");
  await box.scrollIntoViewIfNeeded();
  const trigger = triggerOf(root, "boxed");
  const panel = panelOf(root, "boxed");
  await trigger.click();
  await expect.poll(() => isOpen(panel)).toBe(true);
  await settle(page);
  await box.evaluate(el => { el.scrollTop = 10; });
  await page.waitForTimeout(100);
  expect((await rect(panel)).top).toBe((await rect(trigger)).bottom - 1);
  await stillOpen(page, trigger, panel);
  await box.evaluate(el => { el.scrollTop = 80; });
  await expect(panel).toHaveCount(0);
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await page.waitForTimeout(200);
  expect(await emitsOf(page, "boxed")).toEqual([true, false]);
});

test("J3Popover follows a trigger that scrolls inside a shadow root's scroll box", verification({
  component: "j3popover", category: "reflow",
  states: ["open-trigger"], variants: ["default"],
  note: "Chromium: the trigger is slotted into an overflow: auto box inside an open shadow root, whose scroll events stay inside the shadow tree. A 10 px scroll moves the panel with its trigger; scrolling the trigger out of the box closes it, emitting update:open once each way.",
}), async ({ page }) => {
  const root = await fixture(page);
  const host = root.locator("#shadow-box");
  await host.scrollIntoViewIfNeeded();
  const inner = host.locator("#inner");
  const trigger = triggerOf(root, "shadowed");
  const panel = panelOf(root, "shadowed");
  await trigger.click();
  await expect.poll(() => isOpen(panel)).toBe(true);
  await settle(page);
  await inner.evaluate(el => { el.scrollTop = 10; });
  await page.waitForTimeout(100);
  expect((await rect(panel)).top).toBe((await rect(trigger)).bottom - 1);
  await stillOpen(page, trigger, panel);
  await inner.evaluate(el => { el.scrollTop = 80; });
  await expect(panel).toHaveCount(0);
  await page.waitForTimeout(200);
  expect(await emitsOf(page, "shadowed")).toEqual([true, false]);
});

test("J3Popover closes when it turns from a sheet into an anchored panel while its trigger is hidden", verification({
  component: "j3popover", category: "reflow",
  states: ["open-trigger"], variants: ["sheet"],
  note: "Chromium with (pointer: coarse) forced by a matchMedia switch in the fixture: the boxed popover opens as a sheet, its trigger is scrolled out of its box (a sheet ignores that), then the pointer turns fine and a resize asks it to place itself again. The anchored panel closes rather than float beside a hidden trigger, emitting update:open false once. Not a real pointer change.",
}), async ({ page }) => {
  const root = await fixture(page);
  const box = root.locator("#box");
  await box.scrollIntoViewIfNeeded();
  await page.evaluate(() => { window.forceCoarse = true; });
  const trigger = triggerOf(root, "boxed");
  const panel = panelOf(root, "boxed");
  await trigger.click();
  await expect.poll(() => isOpen(panel)).toBe(true);
  await expect(panel).toHaveAttribute("data-sheet", "");
  await box.evaluate(el => { el.scrollTop = 80; });
  await stillOpen(page, trigger, panel);
  await page.evaluate(() => { window.forceCoarse = false; window.dispatchEvent(new Event("resize")); });
  await expect(panel).toHaveCount(0);
  await page.waitForTimeout(200);
  expect(await emitsOf(page, "boxed")).toEqual([true, false]);
});

test("A sheet that turns anchored as its trigger scrolls back into view stays open", verification({
  component: "j3popover", category: "reflow",
  states: ["open-trigger"], variants: ["sheet"],
  note: "Chromium with (pointer: coarse) forced by the fixture's matchMedia switch: the boxed popover opens as a sheet and its trigger is scrolled out of its box; the pointer turns fine with no event, and the first event after it is the scroll that brings the trigger back. The panel turns anchored on a fresh visibility report and stays open beside its trigger. Not a real pointer change.",
}), async ({ page }) => {
  const root = await fixture(page);
  const box = root.locator("#box");
  await box.scrollIntoViewIfNeeded();
  await page.evaluate(() => { window.forceCoarse = true; });
  const trigger = triggerOf(root, "boxed");
  const panel = panelOf(root, "boxed");
  await trigger.click();
  await expect.poll(() => isOpen(panel)).toBe(true);
  await expect(panel).toHaveAttribute("data-sheet", "");
  await box.evaluate(el => { el.scrollTop = 80; });
  await stillOpen(page, trigger, panel);
  await page.evaluate(() => { window.forceCoarse = false; });
  await box.evaluate(el => { el.scrollTop = 0; });
  await stillOpen(page, trigger, panel);
  await expect(panel).not.toHaveAttribute("data-sheet", /.*/);
  expect((await rect(panel)).top).toBe((await rect(trigger)).bottom - 1);
  expect(await emitsOf(page, "boxed")).toEqual([true]);
});

test("J3Popover stays open where an overflow box does not clip its trigger", verification({
  component: "j3popover", category: "reflow",
  states: ["open-trigger"], variants: ["default"],
  note: "Chromium layout, four cases where the trigger lies outside an overflow box's area but is not clipped by it: an absolute element whose containing block is outside a static overflow: hidden box, a scroll box scaled 1.5 times, an overflow: hidden span left inline in running text, and overflow-x: clip with overflow-y visible. The browser's IntersectionObserver decides, so each stays open and emits update:open once each way; a hand-written ancestor walk closed the absolute, scaled and one-axis cases at once.",
}), async ({ page }) => {
  const root = await fixture(page);
  await expect(root.locator("#inline-span")).toHaveCSS("display", "inline");
  for (const id of ["escaped", "scaled", "inline", "axis"]) {
    const trigger = triggerOf(root, id);
    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    await expect.poll(() => isOpen(panelOf(root, id))).toBe(true);
    await stillOpen(page, trigger, panelOf(root, id));
    await page.keyboard.press("Escape");
    await expect(panelOf(root, id)).toHaveCount(0);
    expect(await emitsOf(page, id)).toEqual([true, false]);
  }
});

test("Escape closes a tooltip inside the panel first, then the popover", verification({
  component: "j3popover", category: "keyboard",
  states: ["open-trigger"], variants: ["default"],
  note: "Chromium keyboard: opening focuses the panel's first button, which shows its J3Tooltip; the first Escape hides only the tooltip and the popover stays open; the second closes the popover with focus back on the trigger.",
}), async ({ page }) => {
  const root = await fixture(page);
  const trigger = triggerOf(root, "tipped");
  const panel = panelOf(root, "tipped");
  const tip = root.locator("#tipped .j3-tooltip-tip");
  await trigger.click();
  await expect(root.locator("#tipped-copy")).toBeFocused();
  await expect.poll(() => tip.evaluate(el => el.matches(":popover-open"))).toBe(true);
  await page.keyboard.press("Escape");
  await expect.poll(() => tip.evaluate(el => el.matches(":popover-open"))).toBe(false);
  await stillOpen(page, trigger, panel);
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("J3Popover focuses a link that comes first in the panel", verification({
  component: "j3popover", category: "keyboard",
  states: ["open-trigger"], variants: ["default"],
  note: "Chromium focus on opening: with a link before a button and no field, the link takes focus, as in v1.38.",
}), async ({ page }) => {
  const root = await fixture(page);
  await triggerOf(root, "linked").click();
  await expect(root.locator("#linked-first")).toBeFocused();
});

test("The chevron is rose at rest and when disabled, bright on hover and active while open", verification({
  component: "j3popover", category: "appearance",
  states: ["closed-trigger", "open-trigger"], variants: ["default", "disabled"],
  note: "Chromium computed colour of the default trigger's chevron, matching the v1.38 final cascade: rose at rest, bright under the pointer, active while open whether hovered or not, and rose on a disabled trigger.",
}), async ({ page }) => {
  const root = await fixture(page);
  const trigger = triggerOf(root, "look");
  const chevron = trigger.locator("svg.j3-popover-chevron");
  await expect(chevron).toHaveCSS("color", await colour(root, "--color-v5-rose"));
  await trigger.hover();
  await expect(chevron).toHaveCSS("color", await colour(root, "--color-v5-bright"));
  await trigger.click();
  await expect.poll(() => isOpen(panelOf(root, "look"))).toBe(true);
  await trigger.hover();
  await expect(chevron).toHaveCSS("color", await colour(root, "--color-v5-active"));
  await expect(triggerOf(root, "muted").locator("svg.j3-popover-chevron")).toHaveCSS("color", await colour(root, "--color-v5-rose"));
});

test("Nested J3Popover layers close one at a time, the top one first", verification({
  component: "j3popover", category: "keyboard",
  states: ["open-trigger"], variants: ["nested"],
  note: "Chromium: a popover inside another's panel. Escape closes only the inner one and returns focus to its trigger; a press in the outer panel closes only the inner one; a press outside then closes the outer one.",
}), async ({ page }) => {
  const root = await fixture(page);
  const outer = panelOf(root, "outer");
  await triggerOf(root, "outer").click();
  await expect.poll(() => isOpen(outer)).toBe(true);
  const innerTrigger = root.locator("#inner > .j3-popover-trigger button");
  await innerTrigger.click();
  const inner = root.locator("#inner > .j3-popover-panel");
  await expect.poll(() => isOpen(inner)).toBe(true);
  await expect(root.locator("#inner-action")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(inner).toHaveCount(0);
  await expect.poll(() => isOpen(outer)).toBe(true);
  await expect(innerTrigger).toBeFocused();
  await innerTrigger.click();
  await expect.poll(() => isOpen(inner)).toBe(true);
  await root.locator("#outer-text").click();
  await expect(inner).toHaveCount(0);
  await expect.poll(() => isOpen(outer)).toBe(true);
  await root.locator("#elsewhere").click();
  await expect(outer).toHaveCount(0);
});

test("J3Popover follows its trigger on scroll and closes when the trigger leaves the screen", verification({
  component: "j3popover", category: "reflow",
  states: ["open-trigger"], variants: ["default"],
  note: "Chromium page scroll with the panel open: it keeps the 1 px join while the trigger moves, and closes once the trigger is off screen.",
}), async ({ page }) => {
  const root = await fixture(page);
  const trigger = triggerOf(root, "look");
  const panel = panelOf(root, "look");
  await trigger.click();
  await expect.poll(() => isOpen(panel)).toBe(true);
  await settle(page);
  const start = await rect(panel);
  await page.evaluate(() => window.scrollBy(0, 50));
  await page.waitForTimeout(100);
  const button = await rect(trigger);
  const box = await rect(panel);
  expect(box.top).toBe(start.top - 50);
  expect(box.top).toBe(button.bottom - 1);
  await page.evaluate(() => window.scrollBy(0, 400));
  await expect(panel).toHaveCount(0);
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});

test("J3Popover scrolls long content inside its scroll area, never past the viewport", verification({
  component: "j3popover", category: "reflow",
  states: ["open-trigger"], variants: ["default"],
  note: "Chromium layout at the desktop and narrow viewports: 80 lines of content cap the panel at the room below its trigger, 6 px above the bottom edge, and scroll inside J3ScrollArea, keeping their position while the panel stays open.",
}), async ({ page }) => {
  const root = await fixture(page);
  const size = await view(page);
  const trigger = triggerOf(root, "long");
  const panel = panelOf(root, "long");
  await trigger.click();
  await expect.poll(() => isOpen(panel)).toBe(true);
  await settle(page);
  const box = await rect(panel);
  const button = await rect(trigger);
  expect(box.top).toBe(button.bottom - 1);
  expect(box.bottom).toBe(size.height - 6);
  const viewport = panel.locator(":scope > .j3-scroll-area > .j3-scroll-area-viewport");
  const metrics = await viewport.evaluate(el => ({ scroll: el.scrollHeight, client: el.clientHeight }));
  expect(metrics.scroll).toBeGreaterThan(metrics.client);
  await viewport.evaluate(el => el.scrollBy(0, 300));
  await page.waitForTimeout(100);
  expect(await viewport.evaluate(el => el.scrollTop)).toBe(300);
  expect(await isOpen(panel)).toBe(true);
  expect((await rect(panel)).bottom).toBe(size.height - 6);
});

test("A popover that is no picker stays at most 320 px wide", verification({
  component: "j3popover", category: "reflow",
  states: ["open-trigger"], variants: ["default"],
  note: "Chromium layout: one unbreakable line wider than the limit. Only the pickers' option lists may grow to 360 px (A207).",
}), async ({ page }) => {
  const root = await fixture(page);
  const size = await view(page);
  await root.locator("#words-trigger").click();
  const panel = panelOf(root, "words");
  await expect.poll(() => isOpen(panel)).toBe(true);
  await panel.locator("#words-text").evaluate(el => { el.style.width = "500px"; });
  await settle(page);
  expect((await rect(panel)).width).toBeCloseTo(Math.min(320, size.width - 12), 1);
});

test("A provider's reduced motion drops the rise and the leave fade", verification({
  component: "j3popover", category: "motion",
  states: ["open-trigger"], variants: ["default"],
  note: "Chromium: inside J3Provider motion reduce the j3-popover-in animation is off, the chevron turns without a transition, and the panel leaves at once, without the media query.",
}), async ({ page }) => {
  const root = await fixture(page);
  const panel = panelOf(root, "calm");
  await triggerOf(root, "calm").click();
  await expect.poll(() => isOpen(panel)).toBe(true);
  await expect(panel).toHaveCSS("animation-name", "none");
  await expect(triggerOf(root, "calm").locator("svg.j3-popover-chevron")).toHaveCSS("transition-property", "none");
  // The leave is instant: Vue removes a leaving element with no transition two frames after the leave starts. The
  // page measures from the Escape that closes the panel to the panel's removal, observed as a DOM mutation, so the
  // bound holds from the close however long the frames take. The bound is the regular fade itself, read from its
  // token at run time: a panel held for that fade is removed at its transitionend, never before the fade's duration,
  // so a regular fade left running under reduced motion always fails. A shorter leave than the regular fade is not a
  // regular fade and is not what this test detects (#265).
  const leaving = await panel.evaluate(el => new Promise(resolve => {
    const token = getComputedStyle(document.documentElement).getPropertyValue("--v5-motion-motion-regular").trim();
    const fade = token.endsWith("ms") ? parseFloat(token) : parseFloat(token) * 1000;
    const start = performance.now();
    let state;
    const done = gone => { observer.disconnect(); clearTimeout(cap); resolve({ ...state, gone, fade, elapsed: performance.now() - start }); };
    const observer = new MutationObserver(() => { if (!el.isConnected) done(true); });
    observer.observe(document.body, { childList: true, subtree: true });
    const cap = setTimeout(() => done(el.isConnected === false), 1000);
    document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    void Promise.resolve().then(() => {
      state = { classes: [...el.classList], property: getComputedStyle(el).transitionProperty };
    });
  }));
  expect(leaving.classes).toContain("j3-popover-leave-active");
  expect(leaving.property).toBe("none");
  expect(leaving.gone).toBe(true);
  expect(leaving.fade).toBeGreaterThan(0);
  expect(leaving.elapsed).toBeLessThan(leaving.fade);
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("J3Popover appears and goes at once under reduced motion", verification({
    component: "j3popover", category: "motion",
    states: ["open-trigger", "closed-trigger"], variants: ["default"],
    note: "Chromium with prefers-reduced-motion: reduce emulated; the j3-popover-in animation is off, the chevron turns without a transition, and the panel is removed as soon as it closes.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const panel = panelOf(root, "look");
    await triggerOf(root, "look").click();
    await expect.poll(() => isOpen(panel)).toBe(true);
    await expect(panel).toHaveCSS("animation-name", "none");
    await expect(triggerOf(root, "look").locator("svg.j3-popover-chevron")).toHaveCSS("transition-property", "none");
    const leaving = await leave(panel);
    expect(leaving.classes).toContain("j3-popover-leave-active");
    expect(leaving.property).toBe("none");
    expect(leaving.duration).toBe("0s");
    expect(leaving.connected).toBe(false);
  });

  test("J3Popover rises in and fades out without reduced motion", verification({
    component: "j3popover", category: "motion",
    states: ["open-trigger", "closed-trigger"], variants: ["default"],
    note: "Chromium without reduced motion: the j3-popover-in animation runs over v5.motion-fast, and on closing the panel stays for the j3-popover-leave fade and move over v5.motion-regular before it is removed.",
  }), async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const root = await fixture(page);
    const panel = panelOf(root, "look");
    await triggerOf(root, "look").click();
    await expect.poll(() => isOpen(panel)).toBe(true);
    await expect(panel).toHaveCSS("animation-name", "j3-popover-in");
    await expect(panel).toHaveCSS("animation-duration", "0.1s");
    await expect(triggerOf(root, "look").locator("svg.j3-popover-chevron")).toHaveCSS("transition-property", "transform, color");
    await expect(triggerOf(root, "look").locator("svg.j3-popover-chevron")).toHaveCSS("transition-duration", "0.1s, 0.1s");
    await settle(page);
    const leaving = await leave(panel);
    expect(leaving.classes).toContain("j3-popover-leave-active");
    expect(leaving.property).toBe("opacity, translate");
    expect(leaving.duration).toBe("0.14s, 0.14s");
    expect(leaving.pointer).toBe("none");
    expect(leaving.connected).toBe(true);
    await expect(panel).toHaveCount(0);
  });
});

test.describe("touch", () => {
  test.use({ hasTouch: true, isMobile: true });
  test("J3Popover is a bottom sheet over a dim backdrop on a coarse pointer", verification({
    component: "j3popover", category: "reflow",
    states: ["open-trigger"], variants: ["sheet"],
    note: "Chromium mobile emulation (hasTouch, isMobile) so pointer: coarse matches: a tap opens the panel as a bottom sheet on the viewport's bottom edge with no join and the v5 backdrop role (D-055; black at 65 %, as v1.38 dims dialogs and drawers); the sheet fades without moving, as in v1.38; a 900 px page scroll and a viewport shrunk to 420 px (as an on-screen keyboard that resizes the content does) leave it open, sitting on the new bottom edge; a tap on the backdrop closes it, emitting update:open once each way. Not a real device or keyboard.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const size = await view(page);
    const trigger = triggerOf(root, "look");
    const panel = panelOf(root, "look");
    await trigger.tap();
    await expect.poll(() => isOpen(panel)).toBe(true);
    // At the start of its entrance the sheet is already in place: it only fades.
    expect(await panel.evaluate(el => {
      for (const animation of el.getAnimations()) { animation.pause(); animation.currentTime = 0; }
      return getComputedStyle(el).translate;
    })).toBe("none");
    await panel.evaluate(el => { for (const animation of el.getAnimations()) animation.finish(); });
    await settle(page);
    await expect(panel).toHaveAttribute("data-sheet", "");
    await expect(trigger).not.toHaveAttribute("data-j3-join", /.*/);
    const box = await rect(panel);
    expect(box.bottom).toBe(size.height);
    expect(box.width).toBe(Math.min(size.width, 30.875 * 16));
    expect(box.left).toBe((size.width - box.width) / 2);
    // D-061 / A145: 30.875 rem matches v1.38's 38 rem on a 13 px root, so at 0.8 text scale (12.8 px root) a 412 px
    // viewport caps the sheet at 395.2 px and centres it horizontally.
    await page.evaluate(() => { document.documentElement.style.fontSize = "12.8px"; });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const scaledBox = await rect(panel);
    expect(scaledBox.width).toBeCloseTo(Math.min(size.width, 30.875 * 12.8), 1);
    expect(scaledBox.left).toBeCloseTo((size.width - scaledBox.width) / 2, 1);
    await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const backdrop = await root.evaluate(el => {
      const probe = el.appendChild(document.createElement("i"));
      probe.style.backgroundColor = "var(--color-v5-backdrop)";
      const value = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return value;
    });
    expect(backdrop).not.toBe("rgba(0, 0, 0, 0)");
    expect(await panel.evaluate(el => getComputedStyle(el, "::backdrop").backgroundColor)).toBe(backdrop);
    // The sheet is not anchored: scrolling the page 900 px and an on-screen keyboard shrinking the viewport leave
    // it open.
    await page.evaluate(() => window.scrollBy(0, 900));
    await stillOpen(page, trigger, panel);
    await page.setViewportSize({ width: size.width, height: 420 });
    await stillOpen(page, trigger, panel);
    expect((await rect(panel)).bottom).toBe(420);
    expect(await emitsOf(page, "look")).toEqual([true]);
    await page.touchscreen.tap(10, 10);
    await expect(panel).toHaveCount(0);
    expect(await emitsOf(page, "look")).toEqual([true, false]);
  });

  test("A press on the sheet's dim closes it and reaches nothing underneath, quick or held past the leave fade", verification({
    component: "j3popover", category: "keyboard",
    states: ["open-trigger", "closed-trigger"], variants: ["sheet"],
    note: "Chromium mobile emulation (hasTouch, isMobile) with real CDP touches on the dim over a button, a text input and a range input: a quick tap, a touch held 300 ms (past the 140 ms v5.motion-regular leave fade) and a tap 30 ms into the entrance each close the sheet, emitting update:open false once, and none of the controls gets a pointerdown, touchstart, mousedown, focus, click, input or change; the range keeps its value; focus stays in the sheet through the press and then returns to the trigger. Not a real device.",
  }), async ({ page }) => {
    const root = await fixture(page);
    await underlay(page);
    const trigger = triggerOf(root, "look");
    const panel = panelOf(root, "look");
    const expected = [];
    for (const selector of ["#under-button", "#under-text", "#under-range"]) {
      for (const hold of [0, 300]) {
        await trigger.tap();
        await expect.poll(() => isOpen(panel)).toBe(true);
        await settle(page);
        expected.push(true);
        await page.evaluate(() => { window.focusMoves = []; });
        await touch(page, await pointOn(page, selector), hold);
        await expect(panel).toHaveCount(0);
        expected.push(false);
        expect(await emitsOf(page, "look")).toEqual(expected);
        await nothingUnder(page, trigger);
        // Focus stays in the sheet through the press, then goes straight back to the trigger.
        expect(await page.evaluate(() => window.focusMoves)).toEqual(["trigger"]);
      }
    }
    // During the entrance the dim already takes the press.
    await trigger.tap();
    await expect.poll(() => isOpen(panel)).toBe(true);
    await page.waitForTimeout(30);
    await touch(page, await pointOn(page, "#under-button"), 0);
    await expect(panel).toHaveCount(0);
    expect(await emitsOf(page, "look")).toEqual([...expected, true, false]);
    await nothingUnder(page, trigger);
  });

  test("A press on the sheet's own frame or padding leaves it open", verification({
    component: "j3popover", category: "keyboard",
    states: ["open-trigger"], variants: ["sheet"],
    note: "Chromium mobile emulation (hasTouch, isMobile) with 60 ms CDP touches on the sheet's top frame, its top padding, its bottom padding and its left padding: each lands on the panel, so the sheet stays open and emits nothing more. Not a real device or notched screen.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const trigger = triggerOf(root, "look");
    const panel = panelOf(root, "look");
    await trigger.tap();
    await expect.poll(() => isOpen(panel)).toBe(true);
    await settle(page);
    const box = await rect(panel);
    const middle = box.left + box.width / 2;
    for (const point of [
      { x: middle, y: box.top + 0.5 },
      { x: middle, y: box.top + 4 },
      { x: middle, y: box.bottom - 4 },
      { x: box.left + 4, y: box.top + 4 },
    ]) {
      expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.className, point)).toContain("j3-popover-panel");
      await touch(page, point, 60);
    }
    await stillOpen(page, trigger, panel);
    expect(await emitsOf(page, "look")).toEqual([true]);
  });

  test("A nested sheet's dim closes only that sheet, and the parent's content under it hears nothing", verification({
    component: "j3popover", category: "keyboard",
    states: ["open-trigger"], variants: ["sheet", "nested"],
    note: "Chromium mobile emulation (hasTouch, isMobile): a sheet opened from inside another sheet's panel (DOM-nested). A 60 ms CDP touch on the inner sheet's dim, over the outer sheet's text, closes the inner sheet and returns focus to its trigger; the outer sheet stays open, and neither its text nor its panel (which holds the inner sheet) gets a pointerdown or click. Not a real device.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const outer = panelOf(root, "outer");
    await triggerOf(root, "outer").tap();
    await expect.poll(() => isOpen(outer)).toBe(true);
    await settle(page);
    const innerTrigger = root.locator("#inner > .j3-popover-trigger button");
    await innerTrigger.tap();
    const inner = root.locator("#inner > .j3-popover-panel");
    await expect.poll(() => isOpen(inner)).toBe(true);
    await settle(page);
    const text = root.locator("#outer-text");
    await text.evaluate(el => {
      window.outerTextEvents = [];
      for (const type of ["pointerdown", "click"]) el.addEventListener(type, () => window.outerTextEvents.push(type));
    });
    // The outer panel holds the inner sheet in the DOM, so it would hear the inner dim's press bubble up.
    await outer.evaluate(el => {
      window.outerPanelEvents = [];
      for (const type of ["pointerdown", "touchstart", "click"]) el.addEventListener(type, () => window.outerPanelEvents.push(type));
    });
    await touch(page, await pointOn(page, "#outer-text"), 60);
    await expect(inner).toHaveCount(0);
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.outerTextEvents)).toEqual([]);
    expect(await page.evaluate(() => window.outerPanelEvents)).toEqual([]);
    await expect(innerTrigger).toBeFocused();
    await expect(triggerOf(root, "outer")).toHaveAttribute("aria-expanded", "true");
    expect(await isOpen(outer)).toBe(true);
    expect(await outer.evaluate(el => el.classList.contains("j3-popover-leave-active"))).toBe(false);
  });

  test("A tap on the dim while the sheet fades out after Escape or its own close reaches nothing, and focus stays on the trigger", verification({
    component: "j3popover", category: "keyboard",
    states: ["open-trigger", "closed-trigger"], variants: ["sheet"],
    note: "Chromium mobile emulation (hasTouch, isMobile): the sheet is closed by Escape, then by the Done button in its slot (a CDP tap), and 30 ms later, inside the 140 ms v5.motion-regular leave fade, a 60 ms CDP touch lands on the dim over a button. The touch lands on the fading scrim; no element wrapping the J3Popover gets a pointerdown, touchstart, mousedown or click from it (after Escape it gets nothing at all; after Done it hears only the Done button's own tap), the controls under the dim get nothing and the range keeps its value; update:open false is emitted once per close, and focus goes to the trigger on the close and stays there. Not a real device.",
  }), async ({ page }) => {
    const root = await fixture(page);
    await underlay(page);
    const trigger = triggerOf(root, "look");
    const panel = panelOf(root, "look");
    await hear(root.locator("#look").locator(".."), "wrapperEvents");
    const expected = [];
    for (const how of ["escape", "done"]) {
      await trigger.tap();
      await expect.poll(() => isOpen(panel)).toBe(true);
      await settle(page);
      expected.push(true, false);
      const done = await pointOn(page, "#done");
      const under = await pointOn(page, "#under-button");
      await page.evaluate(() => { window.wrapperEvents = []; window.pressTargets = []; window.focusMoves = []; });
      if (how === "escape") await page.keyboard.press("Escape");
      else await touch(page, done, 0);
      await page.waitForTimeout(30);
      await touch(page, under, 60);
      await expect(panel).toHaveCount(0);
      // The tap lands on the fading scrim (after the Done button's own press, which the wrapper hears).
      expect((await page.evaluate(() => window.pressTargets)).slice(how === "escape" ? 0 : 1)).toEqual(["j3-popover-scrim"]);
      expect(await emitsOf(page, "look")).toEqual(expected);
      await nothingUnder(page, trigger);
      const heard = await page.evaluate(() => window.wrapperEvents);
      expect(heard.filter(entry => entry.endsWith("j3-popover-scrim"))).toEqual([]);
      if (how === "escape") expect(heard).toEqual([]);
      expect(await page.evaluate(() => window.focusMoves)).toEqual(["trigger"]);
    }
  });

  test("A double tap on a sheet's dim closes it once and reaches nothing, and focus stays on the trigger", verification({
    component: "j3popover", category: "keyboard",
    states: ["open-trigger", "closed-trigger"], variants: ["sheet"],
    note: "Chromium mobile emulation (hasTouch, isMobile): two 30 ms CDP touches 40 ms apart on the dim over a button. The first closes the sheet; the second lands on the scrim while the sheet fades out. No element wrapping the J3Popover gets a pointerdown, touchstart, mousedown or click, the button under the dim gets nothing, update:open false is emitted once, and focus goes to the trigger and stays there. Not a real device.",
  }), async ({ page }) => {
    const root = await fixture(page);
    await underlay(page);
    const trigger = triggerOf(root, "look");
    const panel = panelOf(root, "look");
    await trigger.tap();
    await expect.poll(() => isOpen(panel)).toBe(true);
    await settle(page);
    await hear(root.locator("#look").locator(".."), "wrapperEvents");
    await page.evaluate(() => { window.focusMoves = []; });
    await doubleTap(page, await pointOn(page, "#under-button"));
    await expect(panel).toHaveCount(0);
    expect(await page.evaluate(() => window.pressTargets)).toEqual(["j3-popover-scrim", "j3-popover-scrim"]);
    expect(await emitsOf(page, "look")).toEqual([true, false]);
    await nothingUnder(page, trigger);
    expect(await page.evaluate(() => window.wrapperEvents)).toEqual([]);
    expect(await page.evaluate(() => window.focusMoves)).toEqual(["trigger"]);
  });

  test("A double tap on a nested sheet's dim closes only that sheet, and the outer panel hears nothing", verification({
    component: "j3popover", category: "keyboard",
    states: ["open-trigger"], variants: ["sheet", "nested"],
    note: "Chromium mobile emulation (hasTouch, isMobile): a sheet opened from inside another sheet's panel (DOM-nested). Two 30 ms CDP touches 40 ms apart on the inner sheet's dim, over the outer sheet's text: the first closes the inner sheet, the second lands on its scrim while it fades out. The outer panel (which holds the inner sheet) and its text get no pointerdown, touchstart, mousedown or click, the outer sheet stays open, and focus goes to the inner trigger and stays there. Not a real device.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const outer = panelOf(root, "outer");
    await triggerOf(root, "outer").tap();
    await expect.poll(() => isOpen(outer)).toBe(true);
    await settle(page);
    const innerTrigger = root.locator("#inner > .j3-popover-trigger button");
    await innerTrigger.tap();
    const inner = root.locator("#inner > .j3-popover-panel");
    await expect.poll(() => isOpen(inner)).toBe(true);
    await settle(page);
    await hear(root.locator("#outer-text"), "outerTextEvents");
    await hear(outer, "outerPanelEvents");
    await page.evaluate(() => {
      window.focusMoves = [];
      const innerTrigger = document.querySelector("#inner > .j3-popover-trigger button");
      document.addEventListener("focusin", event => window.focusMoves.push(event.target === innerTrigger ? "inner trigger" : event.target.id || event.target.className), true);
    });
    await doubleTap(page, await pointOn(page, "#outer-text"));
    await expect(inner).toHaveCount(0);
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.pressTargets)).toEqual(["j3-popover-scrim", "j3-popover-scrim"]);
    expect(await page.evaluate(() => window.outerTextEvents)).toEqual([]);
    expect(await page.evaluate(() => window.outerPanelEvents)).toEqual([]);
    await expect(innerTrigger).toBeFocused();
    expect(await page.evaluate(() => window.focusMoves)).toEqual(["inner trigger"]);
    await expect(triggerOf(root, "outer")).toHaveAttribute("aria-expanded", "true");
    expect(await isOpen(outer)).toBe(true);
    expect(await outer.evaluate(el => el.classList.contains("j3-popover-leave-active"))).toBe(false);
  });

  test("A press that starts on the dim while the sheet fades out and ends after it has gone reaches nothing under it", verification({
    component: "j3popover", category: "keyboard",
    states: ["open-trigger", "closed-trigger"], variants: ["sheet"],
    note: "Chromium mobile emulation (hasTouch, isMobile) with real CDP touches on the dim over another J3Popover's trigger, timed so the press begins on the fading scrim and ends after the panel and its scrim have left the page at the end of the leave fade (v5.motion-regular, lengthened to 400 ms on this popover so the timing holds under load): a 120 ms touch 100 ms after Escape; the same after the Done button in the slot (a CDP tap); and a double tap of a 30 ms touch, a 90 ms gap and a 100 ms touch. Each last touch stays down past its time until the panel has gone, so it outlasts the fade on a slow machine too, and it must begin on the scrim. The press lands on the scrim; the other trigger gets no pointerdown, pointerup, mousedown, mouseup, click or dblclick and its popover stays closed, the row holding both hears nothing after Escape, update:open false is emitted once per close, and focus ends on the sheet's trigger. Not a real device.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const trigger = triggerOf(root, "look");
    const panel = panelOf(root, "look");
    const other = root.locator("#frameless-trigger");
    await hear(root.locator("#look").locator(".."), "rowEvents");
    await listen(other, "otherEvents");
    await slowFade(root.locator("#look"));
    const expected = [];
    for (const how of ["escape", "done", "double"]) {
      await trigger.tap();
      await expect.poll(() => isOpen(panel)).toBe(true);
      await settle(page);
      expected.push(true, false);
      const done = await pointOn(page, "#done");
      const under = await pointOn(page, "#frameless-trigger");
      const cdp = await page.context().newCDPSession(page);
      await page.evaluate(() => { window.rowEvents = []; window.otherEvents = []; window.pressTargets = []; });
      const up = how === "escape" ? await escapeKey(cdp) : null;
      if (how === "done") await press(cdp, done, 0);
      else if (how === "double") await press(cdp, under, 30);
      await wait(how === "double" ? 90 : 100);
      await press(cdp, under, how === "double" ? 100 : 120, panel);
      await up?.();
      await cdp.detach();
      await expect(panel).toHaveCount(0);
      await page.waitForTimeout(400);
      // The last press began on the fading scrim (after the Done button's own press, or the first tap of the two).
      expect((await page.evaluate(() => window.pressTargets)).slice(-1), how).toEqual(["j3-popover-scrim"]);
      expect(await page.evaluate(() => window.otherEvents), how).toEqual([]);
      await expect(other).toHaveAttribute("aria-expanded", "false");
      await expect(panelOf(root, "frameless")).toHaveCount(0);
      if (how === "escape") expect(await page.evaluate(() => window.rowEvents)).toEqual([]);
      expect(await emitsOf(page, "look")).toEqual(expected);
      await expect(trigger).toBeFocused();
    }
  });

  test("A press on a nested sheet's fading dim that ends after it has gone gives the outer sheet's content no click", verification({
    component: "j3popover", category: "keyboard",
    states: ["open-trigger"], variants: ["sheet", "nested"],
    note: "Chromium mobile emulation (hasTouch, isMobile): a sheet opened from inside another sheet's panel (DOM-nested). Real CDP touches on the inner sheet's dim over the outer sheet's text, timed so the press begins on the inner sheet's fading scrim (its leave fade lengthened to 400 ms so the timing holds under load) and ends after it has left the page: a 120 ms touch 100 ms after Escape, and a double tap of a 30 ms touch, a 90 ms gap and a 100 ms touch, each last touch staying down past its time until the inner panel has gone and beginning on its scrim. The outer text gets no pointerdown, pointerup, mousedown, mouseup, click or dblclick; nor does the outer panel (which holds the inner sheet), except the pointerup of a double tap's first tap, which ends on the open scrim and goes on to its ancestors as before; the outer sheet stays open, and focus ends on the inner trigger. Not a real device.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const outer = panelOf(root, "outer");
    await triggerOf(root, "outer").tap();
    await expect.poll(() => isOpen(outer)).toBe(true);
    await settle(page);
    const innerTrigger = root.locator("#inner > .j3-popover-trigger button");
    const inner = root.locator("#inner > .j3-popover-panel");
    // Only for window.pressTargets, the target of every pointerdown in the page.
    await hear(outer, "outerHeard");
    await listen(root.locator("#outer-text"), "outerTextEvents");
    await listen(outer, "outerPanelEvents");
    await slowFade(root.locator("#inner:has(> .j3-popover-trigger)"));
    for (const how of ["escape", "double"]) {
      await innerTrigger.tap();
      await expect.poll(() => isOpen(inner)).toBe(true);
      await settle(page);
      const point = await pointOn(page, "#outer-text");
      const cdp = await page.context().newCDPSession(page);
      await page.evaluate(() => { window.outerTextEvents = []; window.outerPanelEvents = []; window.pressTargets = []; });
      const up = how === "escape" ? await escapeKey(cdp) : await press(cdp, point, 30);
      await wait(how === "double" ? 90 : 100);
      await press(cdp, point, how === "double" ? 100 : 120, inner);
      await up?.();
      await cdp.detach();
      await expect(inner).toHaveCount(0);
      await page.waitForTimeout(400);
      expect((await page.evaluate(() => window.pressTargets)).slice(-1), how).toEqual(["j3-popover-scrim"]);
      expect(await page.evaluate(() => window.outerTextEvents), how).toEqual([]);
      // The first tap of the two ends on the open scrim, whose pointerup goes on to its ancestors as before.
      expect(await page.evaluate(() => window.outerPanelEvents), how).toEqual(how === "double" ? ["pointerup"] : []);
      await expect(innerTrigger).toBeFocused();
      await expect(triggerOf(root, "outer")).toHaveAttribute("aria-expanded", "true");
      expect(await isOpen(outer)).toBe(true);
      expect(await outer.evaluate(el => el.classList.contains("j3-popover-leave-active"))).toBe(false);
    }
  });

  test("A separate tap right after a press that outlasted the fading dim works, and no listener is left behind", verification({
    component: "j3popover", category: "keyboard",
    states: ["open-trigger", "closed-trigger"], variants: ["sheet"],
    note: "Chromium mobile emulation (hasTouch, isMobile) with real CDP touches: 100 ms after Escape a 120 ms touch on the fading dim over another J3Popover's trigger, kept down until the panel has gone, outlasts the leave fade (lengthened to 400 ms on this popover) and reaches nothing; a 30 ms tap on that trigger straight after gets its pointerdown, pointerup and click and opens its popover (Chrome also pairs it with the stopped press as a double tap and gives it a dblclick, which belongs to the page, as that tap began there). The document's and the window's event listeners, read through CDP DOMDebugger.getEventListeners, are the same before the sheet opened and after both popovers have closed. Not a real device.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const trigger = triggerOf(root, "look");
    const panel = panelOf(root, "look");
    const other = root.locator("#frameless-trigger");
    await listen(other, "otherEvents");
    await hear(root.locator("#look"), "lookEvents");
    await slowFade(root.locator("#look"));
    const cdp = await page.context().newCDPSession(page);
    const before = await listenersOf(cdp);
    await trigger.tap();
    await expect.poll(() => isOpen(panel)).toBe(true);
    await settle(page);
    const under = await pointOn(page, "#frameless-trigger");
    await page.evaluate(() => { window.otherEvents = []; window.pressTargets = []; });
    const up = await escapeKey(cdp);
    await wait(100);
    await press(cdp, under, 120, panel);
    await up();
    await press(cdp, under, 30);
    // The first press began on the fading scrim, the second on the trigger.
    expect(await page.evaluate(() => window.pressTargets)).toEqual(["j3-popover-scrim", await other.locator(":scope > .j3-button-label").getAttribute("class")]);
    await expect(other).toHaveAttribute("aria-expanded", "true");
    await expect.poll(() => isOpen(panelOf(root, "frameless"))).toBe(true);
    const heard = await page.evaluate(() => window.otherEvents);
    expect(heard.filter(type => type.startsWith("pointer"))).toEqual(["pointerdown", "pointerup"]);
    expect(heard.filter(type => type === "click")).toEqual(["click"]);
    await page.keyboard.press("Escape");
    await expect(panelOf(root, "frameless")).toHaveCount(0);
    await page.waitForTimeout(400);
    expect(await listenersOf(cdp)).toEqual(before);
    await cdp.detach();
  });

  test("A second finger that lands as a press on the gone dim lifts does not let that press's click through", verification({
    component: "j3popover", category: "keyboard",
    states: ["open-trigger", "closed-trigger"], variants: ["sheet"],
    note: "Chromium mobile emulation (hasTouch, isMobile) with real CDP touches: 100 ms after Escape a touch goes down on the fading dim over another J3Popover's trigger and stays down until the panel has gone (the leave fade lengthened to 400 ms on this popover). It lifts in the same CDP batch as a second finger's touch on the input beside it, so the second finger's pointerdown comes before the first finger's click (with the guard that ended on any later press, 19 of 20 runs let the click through). The trigger under the first finger gets no pointerdown, pointerup, mousedown, mouseup, click or dblclick and its popover stays closed; the second finger's own touch reaches the input. Not a real device.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const trigger = triggerOf(root, "look");
    const panel = panelOf(root, "look");
    const other = root.locator("#frameless-trigger");
    await listen(other, "otherEvents");
    await listen(root.locator("#elsewhere"), "elsewhereEvents");
    // Only for window.pressTargets, the target of every pointerdown in the page.
    await hear(root.locator("#look"), "lookEvents");
    await slowFade(root.locator("#look"));
    await trigger.tap();
    await expect.poll(() => isOpen(panel)).toBe(true);
    await settle(page);
    const under = await pointOn(page, "#frameless-trigger");
    const beside = await pointOn(page, "#elsewhere");
    const cdp = await page.context().newCDPSession(page);
    await page.evaluate(() => { window.otherEvents = []; window.elsewhereEvents = []; window.pressTargets = []; });
    const up = await escapeKey(cdp);
    await wait(100);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ ...under, id: 0 }] });
    await expect(panel).toHaveCount(0);
    await Promise.all([
      cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }),
      cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ ...beside, id: 1 }] }),
    ]);
    await wait(30);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await up();
    await cdp.detach();
    await page.waitForTimeout(400);
    // The first press began on the fading scrim, the second on the input.
    expect(await page.evaluate(() => window.pressTargets)).toEqual(["j3-popover-scrim", await root.locator("#elsewhere").evaluate(el => el.className)]);
    expect(await page.evaluate(() => window.otherEvents)).toEqual([]);
    await expect(other).toHaveAttribute("aria-expanded", "false");
    await expect(panelOf(root, "frameless")).toHaveCount(0);
    expect(await page.evaluate(() => window.elsewhereEvents)).toContain("pointerdown");
  });

  test("A mouse double-click elsewhere while a finger rests on the gone dim keeps its dblclick", verification({
    component: "j3popover", category: "keyboard",
    states: ["closed-trigger"], variants: ["sheet"],
    note: "Chromium mobile emulation (hasTouch, isMobile): 100 ms after Escape a CDP touch goes down on the fading dim and stays down after the panel has gone (the leave fade lengthened to 400 ms on this popover); meanwhile the mouse double-clicks the input elsewhere on the page, which gets its pointerdown, click and dblclick as without the sheet. Then the finger lifts and its own pointerup and click reach nothing. Not a real device.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const trigger = triggerOf(root, "look");
    const panel = panelOf(root, "look");
    const other = root.locator("#frameless-trigger");
    await listen(other, "otherEvents");
    await listen(root.locator("#elsewhere"), "elsewhereEvents");
    // Only for window.pressTargets, the target of every pointerdown in the page.
    await hear(root.locator("#look"), "lookEvents");
    await slowFade(root.locator("#look"));
    await trigger.tap();
    await expect.poll(() => isOpen(panel)).toBe(true);
    await settle(page);
    const under = await pointOn(page, "#frameless-trigger");
    const beside = await pointOn(page, "#elsewhere");
    const cdp = await page.context().newCDPSession(page);
    await page.evaluate(() => { window.otherEvents = []; window.elsewhereEvents = []; window.pressTargets = []; });
    const up = await escapeKey(cdp);
    await wait(100);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ ...under, id: 0 }] });
    await expect(panel).toHaveCount(0);
    await page.mouse.dblclick(beside.x, beside.y);
    await page.waitForTimeout(100);
    const heard = await page.evaluate(() => window.elsewhereEvents);
    expect(heard.filter(type => type === "click")).toEqual(["click", "click"]);
    expect(heard.filter(type => type === "dblclick")).toEqual(["dblclick"]);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await up();
    await cdp.detach();
    await page.waitForTimeout(400);
    expect((await page.evaluate(() => window.pressTargets))[0]).toEqual("j3-popover-scrim");
    expect(await page.evaluate(() => window.otherEvents)).toEqual([]);
    await expect(other).toHaveAttribute("aria-expanded", "false");
  });

  test("A mouse double-click that ends in the frame a held finger lifts keeps its dblclick", verification({
    component: "j3popover", category: "keyboard",
    states: ["closed-trigger"], variants: ["sheet"],
    note: "Chromium mobile emulation (hasTouch, isMobile): 100 ms after Escape a CDP touch goes down on the fading dim and stays down after the panel has gone (the leave fade lengthened to 400 ms on this popover). The mouse clicks the input elsewhere, then the finger lifts; once the finger's stopped click starts on the main thread (signalled through a CDP Runtime binding while the page does 60 ms of busy work on that click, as a busy page would), the mouse's second press and release are queued so that second click lands strictly after the finger's GestureTap finishes and before the guard's release task. The input gets its two clicks and its dblclick; the trigger under the finger gets nothing. Not a real device.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const trigger = triggerOf(root, "look");
    const panel = panelOf(root, "look");
    const other = root.locator("#frameless-trigger");
    await listen(other, "otherEvents");
    await listen(root.locator("#elsewhere"), "elsewhereEvents");
    // Only for window.pressTargets, the target of every pointerdown in the page.
    await hear(root.locator("#look"), "lookEvents");
    await slowFade(root.locator("#look"));
    await trigger.tap();
    await expect.poll(() => isOpen(panel)).toBe(true);
    await settle(page);
    const under = await pointOn(page, "#frameless-trigger");
    const beside = await pointOn(page, "#elsewhere");
    const cdp = await page.context().newCDPSession(page);
    const mouse = (type, clickCount) => cdp.send("Input.dispatchMouseEvent", { type, ...beside, button: "left", buttons: type === "mousePressed" ? 1 : 0, clickCount });
    await page.evaluate(() => { window.otherEvents = []; window.elsewhereEvents = []; window.pressTargets = []; });
    await cdp.send("Runtime.enable");
    await cdp.send("Runtime.addBinding", { name: "__j3TouchClick" });
    const touchClick = new Promise(resolve => {
      const onBinding = ({ name }) => {
        if (name !== "__j3TouchClick") return;
        cdp.off("Runtime.bindingCalled", onBinding);
        resolve();
      };
      cdp.on("Runtime.bindingCalled", onBinding);
    });
    // A busy page: signal Node as soon as the finger's click starts, then do 60 ms of work so the mouse's second click
    // queues behind this GestureTap and lands after it finishes and before the guard's release task.
    await page.evaluate(() => window.addEventListener("click", event => {
      if (!event.isTrusted || event.pointerType !== "touch") return;
      window.__j3TouchClick("");
      for (const start = performance.now(); performance.now() - start < 60;);
    }, true));
    const up = await escapeKey(cdp);
    await wait(100);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ ...under, id: 0 }] });
    await expect(panel).toHaveCount(0);
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...beside, button: "none", buttons: 0 });
    await mouse("mousePressed", 1);
    await mouse("mouseReleased", 1);
    // Wait until the finger's click is running on the main thread before sending the mouse's second click, so
    // Chromium's GestureTap cannot interleave between mousePressed and mouseReleased and clobber click_element_.
    const lift = cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await touchClick;
    await Promise.all([lift, mouse("mousePressed", 2), mouse("mouseReleased", 2)]);
    await up();
    await cdp.detach();
    await page.waitForTimeout(400);
    const heard = await page.evaluate(() => window.elsewhereEvents);
    expect(heard.filter(type => type === "click")).toEqual(["click", "click"]);
    expect(heard.filter(type => type === "dblclick")).toEqual(["dblclick"]);
    expect((await page.evaluate(() => window.pressTargets))[0]).toEqual("j3-popover-scrim");
    expect(await page.evaluate(() => window.otherEvents)).toEqual([]);
    await expect(other).toHaveAttribute("aria-expanded", "false");
  });

  test("On a coarse pointer the sheet's own close and a tap on its dim return focus to a checkbox anchor", verification({
    component: "j3popover", category: "keyboard",
    states: ["open-trigger", "closed-trigger"], variants: ["sheet", "trigger-slot"],
    note: "Chromium mobile emulation (hasTouch, isMobile): a trigger slot whose first control is a checkbox, opened by its toggle button. Tapping the Done button in the slot, and a 60 ms CDP touch on the dim, each close the sheet and return focus to the checkbox, the anchor, without checking it. Not a real device or screen reader.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const box = root.locator("#checked-box");
    const panel = panelOf(root, "checked");
    for (const how of ["done", "dim"]) {
      await root.locator("#checked-toggle").tap();
      await expect.poll(() => isOpen(panel)).toBe(true);
      await settle(page);
      await expect(root.locator("#checked-done")).toBeFocused();
      if (how === "done") await root.locator("#checked-done").tap();
      else await touch(page, { x: 10, y: 10 }, 60);
      await expect(panel).toHaveCount(0);
      await page.waitForTimeout(400);
      await expect(box).toBeFocused();
      await expect(box).not.toBeChecked();
    }
  });

  test("A modal dialog opened above the sheet takes its own presses", verification({
    component: "j3popover", category: "keyboard",
    states: ["open-trigger"], variants: ["sheet"],
    note: "Chromium mobile emulation (hasTouch, isMobile): with the sheet open, a modal dialog is shown above it (as a confirm service renders one outside the sheet). A 60 ms CDP touch on the dialog's button gives that button its pointerdown and its click. Not a real device.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const panel = panelOf(root, "look");
    await triggerOf(root, "look").tap();
    await expect.poll(() => isOpen(panel)).toBe(true);
    await settle(page);
    await page.evaluate(() => {
      const dialog = document.body.appendChild(document.createElement("dialog"));
      dialog.innerHTML = '<button type="button" id="dialog-ok">OK</button>';
      window.dialogEvents = [];
      for (const type of ["pointerdown", "click"]) dialog.firstChild.addEventListener(type, () => window.dialogEvents.push(type));
      dialog.showModal();
    });
    await touch(page, await pointOn(page, "#dialog-ok"), 60);
    await expect.poll(() => page.evaluate(() => window.dialogEvents)).toEqual(["pointerdown", "click"]);
  });
});

test.describe("touch under reduced motion", () => {
  test.use({ hasTouch: true, isMobile: true, reducedMotion: "reduce" });
  test("Under reduced motion a 60 ms tap on the sheet's dim closes it and reaches nothing underneath", verification({
    component: "j3popover", category: "motion",
    states: ["open-trigger", "closed-trigger"], variants: ["sheet"],
    note: "Chromium mobile emulation (hasTouch, isMobile) with prefers-reduced-motion: reduce, where the sheet goes at once: a 60 ms CDP touch on the dim over a button, a text input and a range input closes the sheet, emitting update:open false once, and none of the controls gets a pointerdown, touchstart, mousedown, focus, click, input or change; the range keeps its value; focus returns to the trigger. Not a real device.",
  }), async ({ page }) => {
    const root = await fixture(page);
    await underlay(page);
    const trigger = triggerOf(root, "look");
    const panel = panelOf(root, "look");
    const expected = [];
    for (const selector of ["#under-button", "#under-text", "#under-range"]) {
      await trigger.tap();
      await expect.poll(() => isOpen(panel)).toBe(true);
      expected.push(true);
      await touch(page, await pointOn(page, selector), 60);
      await expect(panel).toHaveCount(0);
      expected.push(false);
      expect(await emitsOf(page, "look")).toEqual(expected);
      await nothingUnder(page, trigger);
    }
  });
});

for (const touchscreen of [false, true]) {
  test.describe(touchscreen ? "docs specimen, touch" : "docs specimen, mouse", () => {
    test.use(touchscreen ? { hasTouch: true, isMobile: true, viewport: { width: 412, height: 915 } } : { viewport: { width: 1280, height: 800 } });
    test("An open panel is drawn in place in the docs' specimen mode", verification({
      component: "j3popover", category: "rendering",
      states: ["open-trigger", "closed-trigger"], variants: [touchscreen ? "phone-412" : "desktop-1280"],
      note: "Chromium: J3Popover, J3Menu, J3Select, J3Multiselect, J3DatePicker and J3TimePicker inside j3-specimen, from the server HTML and after hydration. Each panel is in the page flow directly under its trigger, inside its box; J3DatePicker's field keeps its row and value, with the calendar as wide as the field, and beside a time its open list is under its own trigger, clear of the label and the calendar; framed triggers share the panel's border colour; the chosen option of a long list is in view; there is no sheet filter on touch; nothing is in the top layer, focus stays where it was, and a popover that is not open stays closed.",
    }), async ({ page }) => {
      const problems = [];
      page.on("pageerror", error => problems.push(error.message));
      page.on("console", message => { if (/hydration|mismatch/i.test(message.text())) problems.push(message.text()); });
      await page.goto("/tests/browser/harness.html");
      await page.evaluate(() => import("/tests/browser/popover-specimen.ts").then(() => undefined));
      await page.locator("#before").focus();
      const measure = () => page.evaluate(() => ({
        top: document.querySelectorAll(":popover-open, dialog[open]").length,
        focus: document.activeElement?.id,
        closed: document.querySelectorAll("#in-closed .j3-popover-panel").length,
        boxes: [...document.querySelectorAll("#popover-specimen [id^=in-]:not(#in-closed)")].map(el => {
          const panel = el.querySelector(".j3-popover-panel");
          const trigger = el.querySelector(".j3-popover-trigger > *");
          if (!panel || !trigger) return { id: el.id, missing: true };
          const [box, p, t] = [el, panel, trigger].map(node => node.getBoundingClientRect());
          return {
            id: el.id, position: getComputedStyle(panel).position, drawn: p.width > 0 && p.height > 0,
            under: Math.abs(p.top - t.bottom) <= 1.5 && p.left < t.right && p.right > t.left,
            inside: p.bottom <= box.bottom + 0.5 && p.right <= box.right + 0.5 && p.left >= box.left - 0.5,
          };
        }),
      }));
      const expected = {
        top: 0, focus: "before", closed: 0,
        boxes: ["in-popover", "in-menu", "in-select", "in-multiselect", "in-date", "in-window", "in-time"]
          .map(id => ({ id, position: "relative", drawn: true, under: true, inside: true })),
      };
      expect(await measure()).toEqual(expected);
      await page.evaluate(() => window.hydrateSpecimen());
      await settle(page);
      expect(await measure()).toEqual(expected);
      const details = await page.evaluate(() => {
        const rect = selector => document.querySelector(selector).getBoundingClientRect();
        const field = rect("#in-date .j3-text-field-box");
        const calendar = rect("#in-date .j3-popover-panel");
        const input = rect("#in-date .j3-text-field-input");
        const inView = (list, option) => {
          const row = document.querySelector(option);
          const view = row.closest(".j3-scroll-area-viewport").getBoundingClientRect();
          const box = row.getBoundingClientRect();
          return document.querySelector(list).contains(row) && box.top >= view.top - 1 && box.bottom <= view.bottom + 1;
        };
        const joined = id => {
          const button = getComputedStyle(document.querySelector(`${id} .j3-popover-trigger button`)).borderTopColor;
          return button === getComputedStyle(document.querySelector(`${id} .j3-popover-panel`)).borderBottomColor;
        };
        return {
          fieldRow: Math.round(calendar.top - field.top), calendarWidth: Math.abs(calendar.width - field.width) <= 1,
          calendarLeft: Math.abs(calendar.left - field.left) <= 1, value: input.width > 100 && input.bottom <= calendar.top,
          selected: inView("#in-select", '#in-select [role="option"][aria-selected="true"]'),
          time: inView("#in-time", '#in-time [role="option"][aria-selected="true"]'),
          window: (() => {
            const time = "#in-window .j3-date-picker > .j3-time-picker";
            const label = rect(`${time} > .j3-time-picker-label`);
            const trigger = rect(`${time} .j3-popover-trigger > *`);
            const list = rect(`${time} .j3-popover-panel`);
            const days = rect("#in-window .j3-text-field .j3-popover-panel");
            return {
              label: label.bottom <= trigger.top + 1, list: Math.abs(list.top - trigger.bottom) <= 1.5,
              clear: list.left >= days.right || label.top >= days.bottom,
              inside: list.bottom <= rect("#in-window").bottom + 0.5,
            };
          })(),
          joined: ["#in-popover", "#in-menu"].map(joined),
          filters: document.querySelectorAll(":is(#in-menu, #in-select, #in-multiselect) .j3-popover-panel input:not([type=checkbox])").length,
        };
      });
      expect(details).toEqual({ fieldRow: touchscreen ? 25 : 23, calendarWidth: true, calendarLeft: true, value: true, selected: true, time: true, window: { label: true, list: true, clear: true, inside: true }, joined: [true, true], filters: 0 });
      expect(problems).toEqual([]);
    });
  });
}

test("A panel drawn in place stays inside a narrow column with 200 % text", verification({
  component: "j3popover", category: "rendering",
  states: ["open-trigger"], variants: ["specimen-360-text-200"],
  note: "Chromium: J3Popover with a long sentence, J3Menu and J3Select inside j3-specimen at 360 px with a 32 px root. The server HTML only; the sentence wraps instead of widening the panel.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  await page.evaluate(() => import("/tests/browser/popover-specimen.ts").then(() => undefined));
  const room = await page.evaluate(() => ["wide-popover", "in-popover", "in-menu", "in-select"].map(id => {
    const box = document.getElementById(id);
    const panel = box.querySelector(".j3-popover-panel").getBoundingClientRect();
    return { id, inside: panel.width > 0 && panel.right <= box.getBoundingClientRect().right + 0.5 };
  }));
  expect(room).toEqual(["wide-popover", "in-popover", "in-menu", "in-select"].map(id => ({ id, inside: true })));
});
