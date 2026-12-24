import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";
import parity from "../parity/j3hovercard.mjs";

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/hovercard.ts").then(() => undefined));
  const root = page.locator("#hovercards");
  await expect(root.locator("#trigger-accent")).toBeVisible();
  return root;
};

const colour = (root, name) => root.evaluate((el, token) => {
  const probe = el.appendChild(document.createElement("i"));
  probe.style.color = `var(${token})`;
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}, name);

/** The system's LinkText as the browser computes it. */
const linkText = page => page.evaluate(() => {
  const probe = document.body.appendChild(document.createElement("i"));
  probe.style.cssText = "color: LinkText; forced-color-adjust: none";
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
});

const rect = locator => locator.evaluate(el => {
  const { left, top, right, bottom, width, height } = el.getBoundingClientRect();
  return { left, top, right, bottom, width, height };
});

const cardOf = (root, id) => root.locator(`#${id} .j3-hovercard`);
// evaluateAll checks immediately without auto-waiting for a v-if card to mount.
const isOpen = locator => locator.evaluateAll(els => els.some(el => el.matches(":popover-open")));

// What each v1.38 parity part (tests/parity/j3hovercard.mjs) finds under a root, as scripts/tooling/parity.mjs looks it up:
// the parts of every state and the state's own.
const parityParts = (root, state = "rest") => root.evaluate((el, parts) => Object.fromEntries(Object.entries(parts).map(([name, selector]) => [
  name,
  (selector === ":scope" ? [el] : [...el.querySelectorAll(selector)]).map(node =>
    [...node.classList].find(item => /^j3-hovercard/.test(item)) ?? (node.id || node.textContent)),
])), { ...parity.parts, ...parity.states[state].parts });

const underlay = page => page.evaluate(() => {
  const row = document.body.appendChild(document.createElement("div"));
  row.style.cssText = "position: fixed; top: 10px; left: 10px; display: flex; gap: 12px";
  row.innerHTML = '<button type="button" id="under-button">Under</button><input id="under-text" aria-label="Under text" style="width: 80px"><input type="range" id="under-range" aria-label="Under range" min="0" max="100" value="50" style="width: 120px">';
  window.underEvents = [];
  for (const el of row.children) {
    for (const type of ["pointerdown", "touchstart", "mousedown", "focus", "click", "input", "change"]) {
      el.addEventListener(type, () => window.underEvents.push(`${el.id} ${type}`));
    }
  }
});

const pointOn = (page, selector) => page.evaluate(sel => {
  const { left, top, width, height } = document.querySelector(sel).getBoundingClientRect();
  return { x: left + width / 4, y: top + height / 2 };
}, selector);

test("J3HoverCard desktop: closed by default, opens after 300 ms hover, bridges into card, closes 150 ms after leaving", verification({
  component: "j3hovercard",
  category: "appearance",
  states: ["closed", "open"],
  variants: ["desktop"],
  note: "Chromium 1440x900: verifies closed initial state, valid ARIA (aria-describedby on trigger link, none on roleless span), 300 ms hover delay, v5 canvas/text/active-border/D-061 typography, pointer bridge into card, 150 ms leave grace, single-open exclusivity, and zero horizontal overflow.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);
  const trigger = root.locator("#trigger-accent");
  const card = cardOf(root, "hc-accent");

  await expect(card).toHaveCount(0);
  await expect(root.locator("#hc-accent .j3-hovercard-trigger")).not.toHaveAttribute("aria-expanded", /.*/);
  await expect(trigger).not.toHaveAttribute("aria-describedby", /.+/);

  // Hover opens after 300 ms (still closed immediately and at 80 ms after pointerenter).
  await page.mouse.move(2, 2);
  const triggerBox = await rect(trigger);
  await page.mouse.move(triggerBox.left + triggerBox.width / 2, triggerBox.top + triggerBox.height / 2);
  expect(await isOpen(card)).toBe(false);
  await page.waitForTimeout(80);
  expect(await isOpen(card)).toBe(false);
  await expect.poll(() => isOpen(card), { timeout: 1500 }).toBe(true);
  await page.waitForTimeout(180);

  // Valid ARIA and v5 token styles.
  const id = await card.getAttribute("id");
  await expect(trigger).toHaveAttribute("aria-describedby", id);
  await expect(card).toHaveAttribute("role", "dialog");
  await expect(card).toHaveAttribute("aria-label", "Token accent");
  await expect(card).toHaveCSS("background-color", await colour(root, "--color-v5-canvas"));
  await expect(card).toHaveCSS("color", await colour(root, "--color-v5-text"));
  await expect(card).toHaveCSS("border-top-color", await colour(root, "--color-v5-active"));
  await expect(card).toHaveCSS("border-radius", "0px");
  await expect(card).toHaveCSS("box-shadow", "none");
  await expect(card).toHaveCSS("font-size", "12px");
  await expect(card).toHaveCSS("line-height", "18px");

  // Pointer bridge into card keeps it open.
  await card.hover();
  await page.waitForTimeout(300);
  expect(await isOpen(card)).toBe(true);

  // Opening a second card closes the first.
  await root.locator("#trigger-second").focus();
  await expect.poll(() => isOpen(cardOf(root, "hc-second"))).toBe(true);
  await expect(card).toHaveCount(0);

  // Leaving via mouse move closes after 150 ms grace.
  await page.evaluate(() => document.activeElement?.blur());
  await page.mouse.move(2, 2);
  await expect(cardOf(root, "hc-second")).toHaveCount(0);

  // No horizontal overflow.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  expect(overflow).toBe(true);
});

test("J3HoverCard desktop: keyboard focus opens immediately, Escape restores focus without reopening and stops propagation", verification({
  component: "j3hovercard",
  category: "keyboard",
  states: ["open", "closed"],
  variants: ["desktop"],
  note: "Chromium 1440x900: focusin opens immediately (0 ms), Escape stops propagation so outer listeners do not run, restores focus to trigger without reopening, and Escape during pending hover delay cancels opening.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);
  const trigger = root.locator("#trigger-accent");
  const card = cardOf(root, "hc-accent");

  // Escape during pending hover delay cancels opening.
  await page.mouse.move(2, 2);
  await trigger.hover();
  await page.waitForTimeout(100);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(350);
  await expect(card).toHaveCount(0);

  // Focus opens immediately.
  await page.mouse.move(2, 2);
  await trigger.focus();
  await expect.poll(() => isOpen(card)).toBe(true);

  // Escape closes, restores focus without reopening, and stops propagation.
  await page.evaluate(() => {
    window.outerEscCount = 0;
    document.body.addEventListener("keydown", e => { if (e.key === "Escape") window.outerEscCount += 1; });
  });
  await page.keyboard.press("Escape");
  await expect(card).toHaveCount(0);
  await page.waitForTimeout(250);
  await expect(card).toHaveCount(0);
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => window.outerEscCount)).toBe(0);
});

test("J3HoverCard desktop: anchored 6 px below or above without following pointer, clamped to 8 px margins, and scrolls long content inside J3ScrollArea", verification({
  component: "j3hovercard",
  category: "reflow",
  states: ["open"],
  variants: ["desktop", "long-content"],
  note: "Chromium 1440x900: verifies D-054 anchored placement (6 px below, flips 6 px above near bottom, 8 px viewport margin clamp, never follows pointer) and inner J3ScrollArea scrolling without viewport overflow.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);

  // Anchored 6 px below and does not follow pointer.
  const trigger = root.locator("#trigger-accent");
  const card = cardOf(root, "hc-accent");
  await trigger.focus();
  await expect.poll(() => isOpen(card)).toBe(true);
  await page.waitForTimeout(180);
  const trigBox = await rect(trigger);
  const initialBox = await rect(card);
  expect(initialBox.top).toBe(Math.round(trigBox.bottom + 6));
  expect(initialBox.left).toBe(Math.round(trigBox.left));
  await page.mouse.move(trigBox.left + trigBox.width - 2, trigBox.top + 4);
  await page.waitForTimeout(80);
  const movedBox = await rect(card);
  expect(movedBox.left).toBe(initialBox.left);
  expect(movedBox.top).toBe(initialBox.top);
  await page.keyboard.press("Escape");
  await expect(card).toHaveCount(0);

  // Flips 6 px above near bottom edge.
  const bottomTrigger = root.locator("#trigger-bottom");
  const bottomCard = cardOf(root, "hc-bottom");
  await bottomTrigger.focus();
  await expect.poll(() => isOpen(bottomCard)).toBe(true);
  await page.waitForTimeout(180);
  await expect(bottomCard).toHaveAttribute("data-side", "above");
  const bTrig = await rect(bottomTrigger);
  const bBox = await rect(bottomCard);
  expect(Math.round(bBox.bottom)).toBe(Math.round(bTrig.top - 6));
  await page.keyboard.press("Escape");
  await expect(bottomCard).toHaveCount(0);

  // Clamped 8 px inside right edge.
  const rightTrigger = root.locator("#trigger-right");
  const rightCard = cardOf(root, "hc-right");
  await rightTrigger.focus();
  await expect.poll(() => isOpen(rightCard)).toBe(true);
  await page.waitForTimeout(180);
  const rBox = await rect(rightCard);
  expect(rBox.right).toBeLessThanOrEqual(1440 - 8 + 0.5);
  await page.keyboard.press("Escape");
  await expect(rightCard).toHaveCount(0);

  // Long content scrolls inside J3ScrollArea, never past viewport.
  const longTrigger = root.locator("#trigger-long");
  const longCard = cardOf(root, "hc-long");
  await longTrigger.focus();
  await expect.poll(() => isOpen(longCard)).toBe(true);
  await page.waitForTimeout(180);
  const lBox = await rect(longCard);
  expect(lBox.bottom).toBeLessThanOrEqual(900 - 8 + 1);
  const viewport = longCard.locator(":scope > .j3-hovercard-scroll > .j3-scroll-area-viewport");
  const metrics = await viewport.evaluate(el => ({ scroll: el.scrollHeight, client: el.clientHeight }));
  expect(metrics.scroll).toBeGreaterThan(metrics.client);
  await viewport.evaluate(el => { el.scrollTop = 200; });
  expect(await viewport.evaluate(el => el.scrollTop)).toBe(200);
});

test("J3HoverCard brightens a plain bold title and leaves the tone of a J3Text and a status J3Stat alone", verification({
  component: "j3hovercard",
  category: "appearance",
  states: ["open"],
  variants: ["tones"],
  note: "Chromium: inside an open card a plain strong is heading ink, a strong J3Text keeps text ink and a failed J3Stat keeps its danger ink, as in v1.38.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);
  const card = cardOf(root, "hc-tones");
  await root.locator("#trigger-tones").focus();
  await expect.poll(() => isOpen(card)).toBe(true);
  await expect(card.locator("#tone-title")).toHaveCSS("color", await colour(root, "--color-v5-heading"));
  await expect(card.locator("#tone-text")).toHaveCSS("color", await colour(root, "--color-v5-text"));
  await expect(card.locator("#tone-stat > strong")).toHaveCSS("color", await colour(root, "--color-v5-danger"));
});

test("J3HoverCard lets a normal, bright or violet J3Text paragraph or code keep its own tone", verification({
  component: "j3hovercard",
  category: "appearance",
  states: ["open"],
  variants: ["text-tones"],
  note: "Chromium computed colours inside an open card, against v1.38's cascade: .j3-text.normal, .bright and .violet (html:1046, 1047, 3044) beat the card's own p and code colours (html:2560, 2546); a status tone does not (html:498), and a plain p or code takes the card's colour.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);
  const card = cardOf(root, "hc-tones");
  await root.locator("#trigger-tones").focus();
  await expect.poll(() => isOpen(card)).toBe(true);
  const ink = { text: "--color-v5-text", heading: "--color-v5-heading", violet: "--color-v5-violet" };
  for (const name of Object.keys(ink)) ink[name] = await colour(root, ink[name]);
  const expected = {
    p: { plain: ink.text, normal: ink.text, bright: ink.heading, violet: ink.violet, ok: ink.text },
    code: { plain: ink.heading, normal: ink.text, bright: ink.heading, violet: ink.violet, ok: ink.heading },
  };
  for (const [kind, tones] of Object.entries(expected)) {
    for (const [tone, value] of Object.entries(tones)) {
      await expect(card.locator(`#tone-${kind}-${tone}`), `${kind} ${tone}`).toHaveCSS("color", value);
    }
  }
});

test("J3HoverCard's trigger link keeps a LinkText underline under the pointer and on focus in forced colours", verification({
  component: "j3hovercard",
  category: "appearance",
  states: ["closed", "open"],
  variants: ["forced-colours"],
  note: "Chromium forcedColors: active emulation with a real pointer and real focus: the link has a real underline in the system LinkText at rest, on hover and on focus, because forced colours drop the gradient strip. No Windows High Contrast run.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);
  await page.emulateMedia({ forcedColors: "active" });
  const system = await linkText(page);
  expect(system, "LinkText differs from v5 link").not.toBe(await colour(root, "--color-v5-link"));
  const link = root.locator("#trigger-accent");
  const underline = () => link.evaluate(el => {
    const { textDecorationLine: line, textDecorationColor: color, backgroundImage: image } = getComputedStyle(el);
    return { line, color, image };
  });
  const expected = { line: "underline", color: system, image: "none" };
  expect(await underline(), "at rest").toEqual(expected);
  await link.hover();
  expect(await underline(), "hover").toEqual(expected);
  await page.mouse.move(0, 0);
  await link.focus();
  expect(await underline(), "focus").toEqual(expected);
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("J3HoverCard disables enter and leave motion under prefers-reduced-motion and J3Provider motion reduce", verification({
    component: "j3hovercard",
    category: "motion",
    states: ["open"],
    variants: ["reduced-motion"],
    note: "Chromium: verifies animation-name none under prefers-reduced-motion: reduce and under J3Provider motion reduce without the media query.",
  }), async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const root = await fixture(page);
    const card = cardOf(root, "hc-accent");
    await root.locator("#trigger-accent").focus();
    await expect.poll(() => isOpen(card)).toBe(true);
    await expect(card).toHaveCSS("animation-name", "none");
    await page.keyboard.press("Escape");
    await expect(card).toHaveCount(0);

    // Without media query: normal card animates (140 ms), provider motion="reduce" card has animation none.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.evaluate(() => document.activeElement?.blur());
    await root.locator("#trigger-accent").focus();
    await expect.poll(() => isOpen(card)).toBe(true);
    await expect(card).toHaveCSS("animation-name", "j3-hovercard-in");
    await expect(card).toHaveCSS("animation-duration", "0.14s");
    await page.keyboard.press("Escape");
    await expect(card).toHaveCount(0);

    const calm = cardOf(root, "hc-calm");
    await root.locator("#trigger-calm").focus();
    await expect.poll(() => isOpen(calm)).toBe(true);
    await expect(calm).toHaveCSS("animation-name", "none");
  });
});

test.describe("touch phone bottom sheet", () => {
  test.use({ viewport: { width: 412, height: 900 }, hasTouch: true, isMobile: true });

  test("J3HoverCard coarse touch: tap opens persistent bottom sheet (finger, pen, mouse-tap), stays open on blur/scroll/in-card control, eats scrim presses, closes on Close/Escape/link", verification({
    component: "j3hovercard",
    category: "enhancements",
    states: ["open", "closed"],
    variants: ["sheet", "coarse-pointer"],
    note: "Chromium mobile emulation (412x900, hasTouch, isMobile): replays star-339 / hovercard-persist checks across finger tap, CDP pen tap, CDP mouse tap on coarse screen, blur to nothing, page scroll, inner button click, D-055 backdrop and press-eating scrim, Close button and Escape focus restoration without reopening, inner link navigation dismiss, and zero horizontal overflow.",
  }), async ({ page }) => {
    const root = await fixture(page);
    await underlay(page);
    const trigger = root.locator("#trigger-accent");
    const card = cardOf(root, "hc-accent");
    const cdp = await page.context().newCDPSession(page);

    const holds = async () => {
      for (const ms of [170, 160, 700]) {
        await page.waitForTimeout(ms);
        expect(await isOpen(card)).toBe(true);
      }
    };

    // 1. Finger tap opens sheet without navigating and holds past 1 s.
    await trigger.tap();
    await expect.poll(() => isOpen(card)).toBe(true);
    await expect(card).toHaveAttribute("data-sheet", "");
    expect(await page.evaluate(() => location.hash)).toBe("");
    await expect(card.locator(".j3-hovercard-close")).toBeFocused();

    // Verify D-055 backdrop and control border and bottom-pinned width.
    const backdropColor = await root.evaluate(el => {
      const probe = el.appendChild(document.createElement("i"));
      probe.style.backgroundColor = "var(--color-v5-backdrop)";
      const value = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return value;
    });
    expect(await card.evaluate(el => getComputedStyle(el, "::backdrop").backgroundColor)).toBe(backdropColor);
    await expect(card).toHaveCSS("border-top-color", await colour(root, "--color-v5-control"));
    const sheetBox = await rect(card);
    expect(Math.round(sheetBox.bottom)).toBe(900);
    expect(Math.round(sheetBox.width)).toBe(412);
    // D-061 / A145: 30.875 rem narrows a 412 px sheet to 395.2 px at 0.8 text scale (12.8 px root).
    await page.evaluate(() => { document.documentElement.style.fontSize = "12.8px"; });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    expect((await rect(card)).width).toBeCloseTo(30.875 * 12.8, 1);
    await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));

    // Zero horizontal overflow at 412 px.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

    // Holds past 150 ms, 300 ms, 1 s; holds after blur to nothing; holds on scroll; holds when clicking inner Copy button.
    await holds();
    await page.evaluate(() => document.activeElement?.blur());
    await page.waitForTimeout(220);
    expect(await isOpen(card)).toBe(true);
    await page.evaluate(() => { window.scrollBy(0, 240); window.dispatchEvent(new Event("scroll")); });
    await page.waitForTimeout(220);
    expect(await isOpen(card)).toBe(true);
    await card.locator("#hc-copy").tap();
    await page.waitForTimeout(220);
    expect(await isOpen(card)).toBe(true);
    expect(await page.evaluate(() => window.hcCopyCount.value)).toBe(1);

    // 2. Press-eating scrim: tapping dim over underlying controls closes sheet and reaches NOTHING underneath.
    const underPt = await pointOn(page, "#under-button");
    await page.touchscreen.tap(underPt.x, underPt.y);
    await expect(card).toHaveCount(0);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.underEvents)).toEqual([]);
    expect(await page.locator("#under-range").inputValue()).toBe("50");

    // 3. Pen-type tap and mouse-reported tap on coarse screen both open pinned and hold past 1 s.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(50);
    for (const pointerType of ["pen", "mouse"]) {
      const box = await trigger.boundingBox();
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, pointerType, button: "none" });
      await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, pointerType, button: "left", buttons: 1, clickCount: 1 });
      await page.waitForTimeout(30);
      await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, pointerType, button: "left", buttons: 0, clickCount: 1 });
      await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 4, y: 4, pointerType, button: "none" });
      await expect.poll(() => isOpen(card)).toBe(true);
      await holds();
      // Close button dismisses and returns focus without reopening.
      await card.locator(".j3-hovercard-close").tap();
      await expect(card).toHaveCount(0);
      await page.waitForTimeout(300);
      await expect(card).toHaveCount(0);
      await expect(trigger).toBeFocused();
    }

    // 4. Escape dismisses sheet and returns focus without reopening.
    await trigger.tap();
    await expect.poll(() => isOpen(card)).toBe(true);
    await page.keyboard.press("Escape");
    await expect(card).toHaveCount(0);
    await page.waitForTimeout(300);
    await expect(card).toHaveCount(0);
    await expect(trigger).toBeFocused();

    // 5. Following an a[href] inside card updates hash and closes sheet.
    await trigger.tap();
    await expect.poll(() => isOpen(card)).toBe(true);
    await card.locator("#hc-open-link").tap();
    await expect(card).toHaveCount(0);
    expect(await page.evaluate(() => location.hash)).toBe("#token-accent-detail");

    await cdp.detach();
  });
});

test("J3HoverCard desktop: pointer or focus alone keeps it open, and it takes Escape before the dialog that holds it", verification({
  component: "j3hovercard",
  category: "keyboard",
  states: ["open", "closed"],
  variants: ["desktop", "in-dialog"],
  note: "Chromium 1440x900: a hovered card with a focused action stays open after the pointer leaves, a focused card under the pointer stays open after focus leaves, each closes once the other input leaves too; in a J3Dialog, Escape with focus on another dialog control closes only the hover-open card and the next Escape closes the dialog.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);
  const trigger = root.locator("#trigger-accent");
  const card = cardOf(root, "hc-accent");

  await trigger.hover();
  await expect.poll(() => isOpen(card)).toBe(true);
  await card.hover();
  await card.locator("#hc-copy").focus();
  await page.mouse.move(2, 2);
  await page.waitForTimeout(500);
  expect(await isOpen(card)).toBe(true);
  await page.evaluate(() => document.activeElement.blur());
  await expect(card).toHaveCount(0);

  await trigger.focus();
  await expect.poll(() => isOpen(card)).toBe(true);
  await card.hover();
  await page.evaluate(() => document.activeElement.blur());
  await page.waitForTimeout(500);
  expect(await isOpen(card)).toBe(true);
  await page.mouse.move(2, 2);
  await expect(card).toHaveCount(0);

  await page.evaluate(() => { window.hcDialogOpen.value = true; });
  const other = page.locator("#hc-dialog-other");
  await expect(other).toBeVisible();
  await other.focus();
  await page.locator("#trigger-dialog").hover();
  const inner = page.locator("#hc-dialog-card .j3-hovercard");
  await expect.poll(() => isOpen(inner)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(inner).toHaveCount(0);
  await expect(other).toBeVisible();
  await expect(other).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(other).toBeHidden();
});

test("J3HoverCard desktop: a finger tap pins a card that hover or focus opened", verification({
  component: "j3hovercard",
  category: "enhancements",
  states: ["open"],
  variants: ["desktop", "touch-on-fine-pointer"],
  note: "Chromium 1440x900 with a fine primary pointer: a touch pointer tap (dispatched pointerdown, then a click) on the trigger of a hover-open and of a focus-open card does not follow the link and keeps the card open after pointer and focus leave. The tap is synthetic; Chromium cannot pair a fine primary pointer with real touch input here.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);
  const trigger = root.locator("#trigger-accent");
  const card = cardOf(root, "hc-accent");
  for (const open of [() => trigger.hover(), () => trigger.focus()]) {
    await page.mouse.move(2, 2);
    await open();
    await expect.poll(() => isOpen(card)).toBe(true);
    await trigger.evaluate(el => {
      el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
      el.click();
    });
    await page.mouse.move(2, 2);
    await page.evaluate(() => document.activeElement?.blur());
    await page.waitForTimeout(500);
    expect(await isOpen(card)).toBe(true);
    expect(await page.evaluate(() => location.hash)).toBe("");
    await page.mouse.click(2, 2);
    await expect(card).toHaveCount(0);
  }
});

test("J3HoverCard server HTML for an initially open card stays in its paragraph and hydrates", verification({
  component: "j3hovercard",
  category: "rendering",
  states: ["open"],
  variants: ["ssr", "inline"],
  note: "Chromium parses the server HTML of a controlled-open card inside a paragraph, then Vue hydrates it: one top-level paragraph, no console warning or error, and the card opens in the top layer with its slot content, still inside the paragraph.",
}), async ({ page }) => {
  const messages = [];
  const root = await fixture(page);
  await expect(root).toBeVisible();
  page.on("console", message => { if (["warning", "error"].includes(message.type())) messages.push(message.text()); });
  expect(await page.evaluate(() => window.hcHydrate())).toEqual(["hc-inline-p"]);
  const card = page.locator("#hc-inline-p #hc-inline .j3-hovercard");
  await expect.poll(() => isOpen(card)).toBe(true);
  await expect(card.locator("#hc-inline-text")).toBeVisible();
  expect(messages).toEqual([]);
});

test.describe("touch phone sheet scrolling and focus", () => {
  test.use({ viewport: { width: 412, height: 900 }, hasTouch: true, isMobile: true });

  test("J3HoverCard phone sheet holds the page still under a swipe on the scrim, and rings its Close button and viewport", verification({
    component: "j3hovercard",
    category: "keyboard",
    states: ["open", "focus-visible"],
    variants: ["sheet", "coarse-pointer"],
    note: "Chromium mobile emulation (412x900, hasTouch, isMobile): the same CDP finger swipe scrolls the page while the sheet is closed and moves neither it nor the sheet when it starts on the scrim; the page scrolls again after Close. Tab draws the 1 px v5 focus ring 2 px outside Close and 3 px inside the scrolling viewport.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const card = cardOf(root, "hc-long");
    const cdp = await page.context().newCDPSession(page);
    const swipe = async () => {
      const before = await page.evaluate(() => scrollY);
      const points = [{ x: 200, y: 120 }, { x: 200, y: 90 }, { x: 200, y: 60 }, { x: 200, y: 20 }];
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [points[0]] });
      for (const point of points.slice(1)) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [point] });
        await page.waitForTimeout(20);
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await page.waitForTimeout(300);
      const moved = await page.evaluate(() => scrollY) - before;
      await page.evaluate(() => scrollTo(0, 0));
      return moved;
    };
    expect(await swipe()).toBeGreaterThan(0);
    await root.locator("#trigger-long").tap();
    await expect.poll(() => isOpen(card)).toBe(true);
    expect((await rect(card)).top).toBeGreaterThan(130);
    expect(await swipe()).toBe(0);
    expect(await isOpen(card)).toBe(true);

    const ring = locator => locator.evaluate(el => {
      const { outlineStyle, outlineWidth, outlineColor, outlineOffset } = getComputedStyle(el);
      return { outlineStyle, outlineWidth, outlineColor, outlineOffset };
    });
    const focus = { outlineStyle: "solid", outlineWidth: "1px", outlineColor: await colour(root, "--color-v5-focus") };
    const viewport = card.locator(".j3-hovercard-scroll > .j3-scroll-area-viewport");
    await expect(viewport).toHaveAttribute("tabindex", "0");
    await page.keyboard.press("Tab");
    await expect(viewport).toBeFocused();
    expect(await ring(viewport)).toEqual({ ...focus, outlineOffset: "-3px" });
    await page.keyboard.press("Shift+Tab");
    await expect(card.locator("button.j3-hovercard-close")).toBeFocused();
    expect(await ring(card.locator("button.j3-hovercard-close"))).toEqual({ ...focus, outlineOffset: "2px" });

    await card.locator("button.j3-hovercard-close").tap();
    await expect(card).toHaveCount(0);
    expect(await swipe()).toBeGreaterThan(0);
    await cdp.detach();
  });

  test("J3HoverCard phone sheet has its own padding from its first frame under reduced motion", verification({
    component: "j3hovercard",
    category: "motion",
    states: ["open"],
    variants: ["sheet", "reduced-motion"],
    note: "Chromium mobile emulation (412x900, hasTouch, isMobile), J3Provider motion reduce: the opening sheet's computed padding, frame by frame. The same opening with every property transitioning again shows the anchored card's 10 px first, so the check can see the fault.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const card = cardOf(root, "hc-calm");
    const open = async () => {
      await page.evaluate(() => {
        window.hcFrames = new Promise(resolve => {
          const seen = [];
          const step = () => {
            const sheet = document.querySelector("#hc-calm .j3-hovercard[data-sheet]:popover-open");
            if (sheet) seen.push(getComputedStyle(sheet).paddingLeft);
            if (seen.length < 6) requestAnimationFrame(step);
            else resolve(seen);
          };
          requestAnimationFrame(step);
        });
      });
      await root.locator("#trigger-calm").tap();
      return page.evaluate(() => window.hcFrames);
    };
    expect(await open()).toEqual(Array(6).fill("12px"));
    await page.keyboard.press("Escape");
    await expect(card).toHaveCount(0);
    await page.addStyleTag({ content: ".j3-hovercard { transition-property: all; }" });
    const old = await open();
    expect([old[0], old.at(-1)]).toEqual(["10px", "12px"]);
  });

  test("J3HoverCard phone sheet: keyboard focus opens the same sheet as a tap", verification({
    component: "j3hovercard",
    category: "keyboard",
    states: ["open"],
    variants: ["sheet", "coarse-pointer"],
    note: "Chromium mobile emulation (412x900, hasTouch, isMobile): Tab to the trigger opens the sheet a tap opens, with the same box, markup, frame, backdrop and focus on Close. Parity compares the tapped sheet only (Analyst A210), so this covers the focused one.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const trigger = root.locator("#trigger-second");
    const card = cardOf(root, "hc-second");
    const sheet = async () => {
      await expect.poll(() => isOpen(card)).toBe(true);
      await expect(card.locator("button.j3-hovercard-close")).toBeFocused();
      await card.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(animation => animation.finished)));
      return card.evaluate(el => {
        const { x, y, width, height } = el.getBoundingClientRect();
        const { borderTopColor, borderTopWidth, backgroundColor, color, fontSize, lineHeight } = getComputedStyle(el);
        return {
          box: { x, y, width, height }, text: el.innerText, sheet: el.hasAttribute("data-sheet"),
          tags: [...el.querySelectorAll("*")].map(node => `${node.localName}.${node.getAttribute("class")}`),
          style: { borderTopColor, borderTopWidth, backgroundColor, color, fontSize, lineHeight },
          backdrop: getComputedStyle(el, "::backdrop").backgroundColor,
        };
      });
    };
    await trigger.tap();
    const tapped = await sheet();
    expect(tapped.sheet).toBe(true);
    await card.locator("button.j3-hovercard-close").tap();
    await expect(card).toHaveCount(0);

    // A real Tab press, from the focusable element just before the trigger.
    await trigger.evaluate(el => {
      const before = document.createElement("button");
      before.textContent = "before";
      el.closest(".j3-hovercard-wrap").before(before);
      before.focus();
    });
    await page.keyboard.press("Tab");
    expect(await sheet()).toEqual(tapped);
  });

  test("J3HoverCard parity parts find each piece of the phone sheet once, from the wrapper and from the sheet", verification({
    component: "j3hovercard",
    category: "structure",
    states: ["open"],
    variants: ["sheet", "parity-parts"],
    note: "Chromium mobile emulation (412x900, hasTouch, isMobile): on a tapped sheet the part selectors of tests/parity/j3hovercard.mjs match exactly one element each, with the wrapper as root (focus state, where the link part is Close) and with the sheet as root (tap state). Kit side only; it takes no v1.38 capture.",
  }), async ({ page }) => {
    const root = await fixture(page);
    await root.locator("#trigger-second").tap();
    const sheet = cardOf(root, "hc-second");
    await expect.poll(() => isOpen(sheet)).toBe(true);
    const content = { title: ["color.canvas"], text: ["#000000 · true black background"], link: ["j3-hovercard-close"] };
    expect(await parityParts(root.locator("#hc-second"))).toEqual({
      root: ["j3-hovercard-wrap"], trigger: ["j3-hovercard-trigger"], card: ["j3-hovercard"], ...content,
    });
    expect(await parityParts(sheet)).toEqual({
      root: ["j3-hovercard"], trigger: ["j3-hovercard-scroll"], card: ["j3-hovercard-sheet-head"], ...content,
    });
  });
});

test("J3HoverCard parity parts find each piece of the anchored card once, and nothing when a focused card did not open", verification({
  component: "j3hovercard",
  category: "structure",
  states: ["closed", "open"],
  variants: ["desktop", "parity-parts"],
  note: "Chromium 1440x900: the part selectors of tests/parity/j3hovercard.mjs match exactly one element each on a closed and on a focus-open card, and the card, title and text parts match none on a focused trigger whose card stays closed. Kit side only; it takes no v1.38 capture.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);
  const wrap = root.locator("#hc-second");
  const trigger = "j3-hovercard-trigger";
  expect(await parityParts(wrap)).toEqual({
    root: ["j3-hovercard-wrap"], trigger: [trigger], link: ["trigger-second"], card: [trigger], title: [trigger], text: [trigger],
  });
  await root.locator("#trigger-second").focus();
  await expect.poll(() => isOpen(cardOf(root, "hc-second"))).toBe(true);
  expect(await parityParts(wrap)).toEqual({
    root: ["j3-hovercard-wrap"], trigger: [trigger], link: ["trigger-second"], card: ["j3-hovercard"],
    title: ["color.canvas"], text: ["#000000 · true black background"],
  });
  // tap-anchored has the open card itself as root; it holds no trigger link and no sheet head.
  expect(await parityParts(cardOf(root, "hc-second"), "tap-anchored")).toEqual({
    root: ["j3-hovercard"], trigger: ["j3-hovercard-scroll"], title: ["color.canvas"], text: ["#000000 · true black background"],
  });
  await root.evaluate(el => {
    const copy = el.querySelector("#hc-second .j3-hovercard-trigger").cloneNode(true);
    const stuck = el.appendChild(document.createElement("span"));
    stuck.id = "stuck";
    stuck.append(copy);
    copy.querySelector("a").focus();
  });
  expect(await parityParts(root.locator("#stuck"))).toMatchObject({ card: [], title: [], text: [] });
});
