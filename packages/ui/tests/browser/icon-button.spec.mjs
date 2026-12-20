import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38's final computed values for J3IconButton, measured in Chromium on design/docs-site-v1.38.html (#j3iconbutton)
// with a real pointer, Tab and held mouse button or Space, on the page's live specimens (A15): the States card's
// standalone Default, Busy and Disabled buttons (.state-render is layout only), the standalone Toggle example
// (aria-pressed), and the Example's cluster, where every button is in a row (A18 B1). Pinned here so a changed token
// or rule fails.
const C = {
  rose: "rgb(233, 148, 153)", bright: "rgb(255, 162, 167)", heading: "rgb(244, 238, 238)", active: "rgb(229, 57, 53)",
  line: "rgb(72, 43, 43)", canvas: "rgb(0, 0, 0)", hover: "rgb(13, 7, 7)", disabledBorder: "rgb(42, 26, 26)", none: "rgba(0, 0, 0, 0)",
};
const ring = { style: "solid", width: "1px", color: C.active, offset: "2px" };
const look = (color, bg, border, icon, more = {}) => ({ color, bg, border, icon, opacity: "1", ring: null, ...more });
// [button id, how it is driven, the v1.38 look]
const CASES = [
  ["alone", "rest", look(C.rose, C.none, C.none, C.heading)],
  ["alone", "hover", look(C.rose, C.hover, C.none, C.heading)],
  ["alone", "focus", look(C.rose, C.none, C.none, C.heading, { ring })],
  ["alone", "pressed", look(C.rose, C.hover, C.none, C.heading)],
  ["alone", "space", look(C.rose, C.none, C.none, C.heading, { ring })],
  ["alone-busy", "rest", look(C.bright, C.canvas, C.line, null, { arc: C.active, cursor: "progress" })],
  ["alone-busy", "hover", look(C.bright, C.hover, C.line, null, { arc: C.active, cursor: "progress" })],
  ["alone-disabled", "rest", look(C.rose, C.none, C.disabledBorder, C.rose, { opacity: "0.38", cursor: "not-allowed" })],
  ["alone-disabled", "hover", look(C.rose, C.none, C.disabledBorder, C.rose, { opacity: "0.38", cursor: "not-allowed" })],
  ["toggle", "rest", look(C.heading, C.hover, C.none, C.heading)],
  ["toggle", "hover", look(C.rose, C.hover, C.none, C.heading)],
  ["toggle", "focus", look(C.heading, C.hover, C.none, C.heading, { ring })],
  ["toggle", "pressed", look(C.rose, C.hover, C.none, C.heading)],
  ["toggle", "space", look(C.heading, C.hover, C.none, C.heading, { ring })],
  ["row-refresh", "rest", look(C.rose, C.none, C.none, C.rose)],
  ["row-refresh", "hover", look(C.heading, C.hover, C.none, C.heading)],
  ["row-refresh", "focus", look(C.heading, C.none, C.none, C.heading, { ring })],
  ["row-refresh", "pressed", look(C.heading, C.hover, C.none, C.heading)],
  ["row-refresh", "space", look(C.heading, C.none, C.none, C.heading, { ring })],
  ["row-copy", "rest", look(C.rose, C.canvas, C.line, C.rose)],
  ["row-copy", "hover", look(C.heading, C.hover, C.line, C.heading)],
  ["row-copy", "focus", look(C.heading, C.canvas, C.line, C.heading, { ring })],
  ["row-copy", "pressed", look(C.heading, C.hover, C.line, C.heading)],
  ["row-copy", "space", look(C.heading, C.canvas, C.line, C.heading, { ring })],
  ["row-pin", "rest", look(C.rose, C.none, C.none, C.rose)],
  ["row-pin", "hover", look(C.heading, C.hover, C.none, C.heading)],
  ["row-busy", "rest", look(C.rose, C.none, C.none, null, { arc: C.rose, cursor: "progress" })],
  ["row-disabled", "rest", look(C.rose, C.none, C.disabledBorder, C.rose, { opacity: "0.38", cursor: "not-allowed" })],
  ["row-disabled", "hover", look(C.rose, C.none, C.disabledBorder, C.rose, { opacity: "0.38", cursor: "not-allowed" })],
];

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/icon-button.ts").then(() => undefined));
  const root = page.locator("#icon-buttons");
  await expect(root.locator("#alone")).toBeVisible();
  // The row flag is set from a frame after mount (useButtonRow).
  await expect(root.locator("#row-refresh")).toHaveAttribute("data-j3-in-row", "");
  await page.mouse.move(0, 0);
  return root;
};

const clicks = (page, id) => page.evaluate(id => window.iconButtonState.clicks[id] ?? 0, id);
const settled = locator => locator.evaluate(el => Promise.all([el, ...el.children].flatMap(node => node.getAnimations())
  .filter(animation => Number.isFinite(animation.effect?.getComputedTiming().endTime)).map(animation => animation.finished)));

/** Moves the sequential focus starting point to just before the element. */
const focusBefore = (page, locator) => locator.evaluate(el => {
  const anchor = el.parentElement.insertBefore(document.createElement("span"), el);
  anchor.tabIndex = -1;
  anchor.focus();
  anchor.remove();
});

const lookOf = locator => locator.evaluate(el => {
  const s = getComputedStyle(el);
  const icon = el.querySelector(":scope > .j3-icon");
  const arc = el.querySelector(":scope > .j3-button-arc");
  const visible = el.matches(":focus-visible");
  return {
    color: s.color, bg: s.backgroundColor, border: s.borderTopColor,
    icon: icon && getComputedStyle(icon).visibility === "visible" ? getComputedStyle(icon).color : null,
    opacity: s.opacity,
    ring: visible && s.outlineStyle !== "none" ? { style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset } : null,
    ...(arc ? { arc: getComputedStyle(arc).color } : {}),
    ...(s.cursor === "pointer" ? {} : { cursor: s.cursor }),
  };
});

async function drive(page, button, how) {
  if (how === "hover") await button.hover();
  if (how === "pressed") { await button.hover(); await page.mouse.down(); }
  if (how === "focus" || how === "space") { await focusBefore(page, button); await page.keyboard.press("Tab"); }
  if (how === "space") await page.keyboard.down("Space");
  await settled(button);
}

async function release(page, how) {
  if (how === "pressed") await page.mouse.up();
  if (how === "space") await page.keyboard.up("Space");
  await page.mouse.move(0, 0);
  // A press that ends in a click flips a toggle; put both toggles back as v1.38's specimens rest.
  await page.evaluate(() => new Promise(resolve => {
    document.activeElement?.blur();
    Object.assign(window.iconButtonState, { pinned: true, rowPinned: false });
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  }));
}

test("J3IconButton draws every inventory state with v1.38's computed values, standalone, toggled and in a row", verification({
  component: "j3iconbutton", category: "appearance",
  states: ["default", "hover", "focus-visible", "pressed", "busy", "disabled", "toggled"],
  variants: ["tertiary", "secondary", "standalone", "row"],
  note: "Chromium (hover: hover) with real input against v1.38's computed values measured on its j3iconbutton page: label and icon colour, fill, frame, opacity, cursor, the 12 px arc's colour and the focus ring for every specimen at rest, under the pointer, on keyboard focus, held by the mouse and held by Space with the pointer away; a 32 px square with an 18 px icon in its middle. Not Firefox or WebKit; no pixel diff (the parity tool does that).",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const [id, how, expected] of CASES) {
    const button = root.locator(`#${id}`);
    await drive(page, button, how);
    expect(await lookOf(button), `${id} ${how}`).toEqual(expected);
    await release(page, how);
  }
  for (const id of ["alone", "row-copy", "toggle"]) {
    const box = await root.locator(`#${id}`).evaluate(el => {
      const outer = el.getBoundingClientRect();
      const inner = el.querySelector(".j3-icon").getBoundingClientRect();
      return { width: outer.width, height: outer.height, icon: inner.width, left: inner.left - outer.left, top: inner.top - outer.top };
    });
    expect(box, id).toEqual({ width: 32, height: 32, icon: 18, left: 7, top: 7 });
  }
});

// v1.38's busy tertiary icon button in a row takes the row look under the pointer (heading label and arc). J3Button
// leaves busy buttons out of its row look until j3w1/theme#200's review fix; J3IconButton builds on J3Button as it is,
// so this is an expected failure that turns into a pass (and then fails here) when #200 lands.
test("J3IconButton busy in a row takes the row look under the pointer, as v1.38 (depends on #200)", verification({
  component: "j3iconbutton", category: "appearance", states: ["busy", "hover"], variants: ["tertiary", "row"],
  note: "Chromium (hover: hover) with a real pointer: v1.38's busy tertiary icon button in a row turns its label and 12 px arc heading over the v5 hover lift. Expected to fail until J3Button's busy row-look fix (j3w1/theme#200) merges. Not Firefox or WebKit.",
}), async ({ page }) => {
  test.fail(true, "J3Button leaves busy buttons out of its row look until j3w1/theme#200's fix");
  const root = await fixture(page);
  const button = root.locator("#row-busy");
  await drive(page, button, "hover");
  expect(await lookOf(button)).toEqual(look(C.heading, C.hover, C.none, null, { arc: C.heading, cursor: "progress" }));
});

test("J3IconButton keyboard journey: Tab reaches every enabled and busy button in order, skips disabled ones, and Enter, Space and aria-pressed act as v1.38", verification({
  component: "j3iconbutton", category: "keyboard",
  states: ["focus-visible", "pressed", "busy", "disabled", "toggled"], variants: ["tertiary", "secondary", "row"],
  note: "Chromium with real key presses: Tab order from a plain button before the specimens to one after them, Enter activates on press and Space on release, a busy button keeps its tab stop but ignores both, a disabled button is skipped, and Space on a toggle flips aria-pressed. Not Firefox or WebKit; no screen reader.",
}), async ({ page }) => {
  const root = await fixture(page);
  await page.locator("#before").focus();
  const order = [];
  for (let step = 0; step < 10; step += 1) {
    await page.keyboard.press("Tab");
    const id = await page.evaluate(() => document.activeElement?.id);
    order.push(id);
    if (id === "after") break;
  }
  expect(order).toEqual(["alone", "alone-busy", "toggle", "row-refresh", "row-copy", "row-pin", "row-busy", "after"]);

  await root.locator("#alone").focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  expect(await clicks(page, "alone")).toBe(2);
  for (const id of ["alone-busy", "row-busy"]) {
    await root.locator(`#${id}`).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    await expect(root.locator(`#${id}`)).toBeFocused();
    expect(await clicks(page, id), id).toBe(0);
  }
  const pin = root.locator("#row-pin");
  await pin.focus();
  await page.keyboard.press("Space");
  await expect(pin).toHaveAttribute("aria-pressed", "true");
  await expect(pin).toHaveCSS("background-color", C.hover);
  await page.keyboard.press("Enter");
  await expect(pin).toHaveAttribute("aria-pressed", "false");
});

test("J3IconButton exposes its label as the accessible name and its pressed, busy and disabled states", verification({
  component: "j3iconbutton", category: "structure",
  states: ["default", "busy", "disabled", "toggled"], variants: ["tertiary", "secondary"],
  note: "Chromium's accessibility tree through Playwright role queries: role button named by label (aria-label), aria-pressed exposed as pressed, aria-busy and aria-disabled on a busy button, native disabled on a disabled one; the icon is hidden from assistive technology. No screen reader was run.",
}), async ({ page }) => {
  const root = await fixture(page);
  await expect(root.getByRole("button", { name: "Refresh", exact: true })).toHaveCount(4);
  await expect(root.getByRole("button", { name: "Pin window", pressed: true })).toHaveAttribute("id", "toggle");
  await expect(root.getByRole("button", { name: "Pin panel", pressed: false })).toHaveAttribute("id", "row-pin");
  await expect(root.locator("#row-busy")).toHaveAttribute("aria-busy", "true");
  await expect(root.locator("#row-busy")).toHaveAttribute("aria-disabled", "true");
  await expect(root.getByRole("button", { name: "Unavailable" })).toBeDisabled();
  await expect(root.locator("#alone .j3-icon")).toHaveAttribute("aria-hidden", "true");
  for (const id of ["alone", "row-copy", "toggle"]) await expect(root.locator(`#${id}`)).toHaveText("");
});

test("J3IconButton shows no ring after a mouse press, as v1.38", verification({
  component: "j3iconbutton", category: "appearance",
  states: ["pressed", "focus-visible"], variants: ["tertiary", "secondary", "row"],
  note: "Chromium: a real mouse click focuses the button without :focus-visible, so no outline shows, as measured on v1.38's specimens; a following Tab press shows the 1 px ring on the next button. Not Firefox or WebKit.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const id of ["alone", "row-copy", "toggle"]) {
    const button = root.locator(`#${id}`);
    await button.click();
    await expect(button).toBeFocused();
    expect(await button.evaluate(el => el.matches(":focus-visible")), id).toBe(false);
    await expect(button, id).toHaveCSS("outline-style", "none");
    await page.mouse.move(0, 0);
  }
  await root.locator("#row-refresh").click();
  await page.keyboard.press("Tab");
  await expect(root.locator("#row-copy")).toHaveCSS("outline-style", "solid");
});
