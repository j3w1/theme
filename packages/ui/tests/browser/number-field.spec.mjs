import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38's final computed values for J3NumberField, measured in Chromium (Playwright's bundled build) from
// design/docs-site-v1.38.html at 1440 x 900, route #j3numberfield: each specimen of the States card (Default, At min,
// Disabled) with getComputedStyle and getBoundingClientRect, scrolled into view. Hover, press and focus are real input
// on the Default specimen (a pointer move over the box and over the + cell, a held mouse button on +, Shift+Tab then
// Tab, a mouse press on the input); the out-of-range state is real typing ("99", Enter); read-only is v1.38's own markup
// for it (input readonly, both steppers disabled). No rule scoped to the docs-page containers reaches the number field's
// parts (A15). Pinned here, so a changed token or rule fails.
const V138 = {
  text: "rgb(233, 148, 153)", // v5 text: the root, the box and the stepper glyphs
  muted: "rgb(212, 134, 139)", // v5 muted: the label
  heading: "rgb(244, 238, 238)", // v5 heading: the value; a pressed stepper
  bright: "rgb(255, 162, 167)", // v5 bright: a stepper with keyboard focus
  edge: "rgb(152, 111, 114)", // v5 edge: the frame at rest
  active: "rgb(229, 57, 53)", // v5 active: the frame on hover, on focus and while invalid
  danger: "rgb(240, 113, 120)", // v5 danger: the range message
  disabledBorder: "rgb(42, 26, 26)", // v5 disabled border: a disabled field's frame
  canvas: "rgb(0, 0, 0)", // v5 canvas: the fill
  hover: "rgb(13, 7, 7)", // v5 hover: a stepper under the pointer
  select: "rgb(66, 15, 12)", // v5 select: a pressed stepper
  none: "rgba(0, 0, 0, 0)",
};

// Under reduced motion the 100 ms colour transitions are off, so each read is the settled value.
const fixture = async page => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/number-field.ts").then(() => undefined));
  const root = page.locator("#number-fields");
  await expect(root.locator(".nf-default input")).toBeVisible();
  return root;
};

const colour = (root, name) => root.evaluate((el, name) => {
  const probe = el.appendChild(document.createElement("i"));
  probe.style.color = `var(${name})`;
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}, name);

/** The computed values the tests compare, for the component's root and its parts. */
const measure = component => component.evaluate(root => {
  const read = el => {
    if (!el) return null;
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    return {
      width: box.width, height: box.height, display: style.display, gap: style.rowGap, align: style.alignItems,
      color: style.color, background: style.backgroundColor, opacity: style.opacity, cursor: style.cursor,
      fontSize: style.fontSize, lineHeight: style.lineHeight, fontWeight: style.fontWeight, numeric: style.fontVariantNumeric, textAlign: style.textAlign,
      padding: [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft].join(" "),
      margin: [style.marginTop, style.marginRight, style.marginBottom, style.marginLeft].join(" "),
      border: `${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor}`,
      borders: [style.borderTopColor, style.borderRightColor, style.borderBottomColor, style.borderLeftColor],
      sideWidths: [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth].join(" "),
      radius: style.borderTopLeftRadius, outline: style.outlineStyle, outlineColor: style.outlineColor, outlineWidth: style.outlineWidth,
      outlineOffset: style.outlineOffset, shadow: style.boxShadow, stroke: el.querySelector?.("path") ? getComputedStyle(el.querySelector("path")).strokeWidth : null,
    };
  };
  const [decrease, increase] = root.querySelectorAll(".j3-number-field-box > button");
  return {
    root: read(root), label: read(root.querySelector(":scope > label")), box: read(root.querySelector(":scope > div")),
    input: read(root.querySelector("input")), decrease: read(decrease), increase: read(increase),
    decreaseGlyph: read(decrease?.firstElementChild), increaseGlyph: read(increase?.firstElementChild),
    decreaseSvg: read(decrease?.querySelector("svg")), increaseSvg: read(increase?.querySelector("svg")),
    error: read(root.querySelector(":scope > [role='alert']")),
    // The value cell's width, 2ch + 16 px in the value's own font, measured beside the field as one length: the
    // browser snaps the whole calc() to layout units, and the font size is the token itself (D-061: 11.499995 px),
    // since a computed font size reads back rounded to 11.5px.
    valueCell: (() => {
      const value = getComputedStyle(root.querySelector("input"));
      const probe = document.createElement("i");
      Object.assign(probe.style, { position: "absolute", width: "calc(2ch + 16px)", fontFamily: value.fontFamily, fontSize: "var(--v5-type-font-ui)", fontWeight: value.fontWeight, fontVariantNumeric: value.fontVariantNumeric });
      root.append(probe);
      const width = probe.getBoundingClientRect().width;
      probe.remove();
      return width;
    })(),
  };
});

const away = page => page.mouse.move(0, 0);
const centre = async locator => {
  const box = await locator.boundingBox();
  return [box.x + box.width / 2, box.y + box.height / 2];
};

test("J3NumberField Default, At min, At max, Disabled and Read-only draw v1.38's field.number at rest", verification({
  component: "j3numberfield", category: "appearance",
  states: ["rest", "at-min", "at-max", "disabled", "readonly"], variants: ["default"],
  note: "Chromium computed style and layout of each inventory state (C1 row 10) against the measured v1.38 values, under reduced motion so colours are read settled. The value cell is as wide as the longest allowed value (2ch) plus 8 px either side; ch comes from the installed mono face, so it is measured in the page rather than pinned. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const [name, value] of Object.entries({ text: "--color-v5-text", muted: "--color-v5-muted", heading: "--color-v5-heading", bright: "--color-v5-bright", edge: "--color-v5-edge", active: "--color-v5-active", danger: "--color-v5-danger", disabledBorder: "--color-v5-disabled-border", canvas: "--color-v5-canvas", hover: "--color-v5-hover", select: "--color-v5-select" })) {
    expect(V138[name], `${name} is ${value}`).toBe(await colour(root, value));
  }
  const rest = await measure(root.locator(".nf-default"));
  const value = rest.valueCell;
  const width = 1 + 24 + value + 24 + 1;
  expect(rest.root).toMatchObject({ width, height: 46, display: "grid", gap: "4px", color: V138.text, fontSize: "11.5px", lineHeight: "18px", padding: "0px 0px 0px 0px", margin: "0px 0px 0px 0px" });
  expect(rest.label).toMatchObject({ width, height: 18, display: "block", color: V138.muted, fontSize: "12px", lineHeight: "18px", fontWeight: "400", margin: "0px 0px 0px 0px" });
  expect(rest.box).toMatchObject({
    width, height: 24, display: "flex", align: "center", padding: "0px 0px 0px 0px", border: `1px solid ${V138.edge}`, radius: "0px",
    background: V138.canvas, color: V138.text, fontSize: "13px", lineHeight: "18px", opacity: "1", outline: "none", shadow: "none",
  });
  expect(new Set(rest.box.borders)).toEqual(new Set([V138.edge]));
  expect(rest.input).toMatchObject({
    width: value, height: 22, padding: "0px 8px 0px 8px", border: `0px none ${V138.heading}`, color: V138.heading, background: V138.none,
    fontSize: "11.5px", lineHeight: "normal", numeric: "tabular-nums", textAlign: "center", cursor: "text", outline: "none",
  });
  for (const side of ["decrease", "increase"]) {
    expect(rest[side], side).toMatchObject({
      width: 24, height: 22, display: "flex", align: "center", padding: "0px 0px 0px 0px", margin: "0px 0px 0px 0px", sideWidths: "0px 0px 0px 0px",
      background: V138.none, color: V138.text, opacity: "1", cursor: "pointer", fontSize: "13px", lineHeight: "22px", outline: "none",
    });
    expect(rest[`${side}Svg`], `${side} glyph`).toMatchObject({ width: 18, height: 18, color: V138.text, stroke: "1.8px" });
    expect(rest[`${side}Glyph`].opacity, `${side} glyph cell`).toBe("1");
  }
  expect(rest.error).toBeNull();

  // At min the − fades to 38 % with its glyph cell at 80 %; at max the + does.
  const min = await measure(root.locator(".nf-min"));
  expect(min.decrease).toMatchObject({ opacity: "0.38", cursor: "not-allowed", background: V138.none, sideWidths: "0px 0px 0px 0px" });
  expect(min.decreaseGlyph.opacity).toBe("0.8");
  expect(min.increase).toMatchObject({ opacity: "1", cursor: "pointer" });
  expect(min.box.border).toBe(`1px solid ${V138.edge}`);
  const max = await measure(root.locator(".nf-max"));
  expect(max.increase).toMatchObject({ opacity: "0.38", cursor: "not-allowed" });
  expect(max.decrease).toMatchObject({ opacity: "1" });

  const disabled = await measure(root.locator(".nf-disabled"));
  expect(disabled.box).toMatchObject({ border: `1px solid ${V138.disabledBorder}`, background: V138.none, opacity: "0.38", cursor: "not-allowed", height: 24 });
  expect(disabled.input).toMatchObject({ cursor: "not-allowed", color: V138.heading });
  for (const side of ["decrease", "increase"]) {
    expect(disabled[side], side).toMatchObject({ opacity: "1", cursor: "not-allowed" });
    expect(disabled[`${side}Glyph`].opacity).toBe("0.8");
  }
  expect(disabled.label).toMatchObject({ color: V138.muted, opacity: "1" });

  const readonly = await measure(root.locator(".nf-readonly"));
  expect(readonly.box).toMatchObject({ border: `1px solid ${V138.edge}`, background: V138.canvas, opacity: "1" });
  expect(readonly.input).toMatchObject({ color: V138.heading, cursor: "text" });
  for (const side of ["decrease", "increase"]) expect(readonly[side], side).toMatchObject({ opacity: "0.38", cursor: "not-allowed" });

  const error = await measure(root.locator(".nf-error"));
  expect(error.box.border).toBe(`1px solid ${V138.active}`);
  expect(error.error).toMatchObject({ height: 18, display: "block", color: V138.danger, fontSize: "11.5px", lineHeight: "18px", margin: "0px 0px 0px 0px" });
});

test("J3NumberField hover, press and focus: the frame turns active red with no outline, a stepper fills, and disabled keeps its look", verification({
  component: "j3numberfield", category: "appearance",
  states: ["hover", "pressed", "focus-visible", "focus", "disabled", "at-min"], variants: ["default"],
  note: "Chromium, real input: a pointer move over the box and over a stepper, a held mouse button on +, Shift+Tab then Tab, and mouse presses on the input and on a stepper. v1.38 turns the frame v5 active on hover and on any focus inside the box (the input, or a stepper a press focused) and draws no outline; a pressed stepper fills with v5 select and turns v5 heading while its glyph stays v5 text; a disabled field and a stepper at its limit change nothing under the pointer (A18 B2). No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const field = root.locator(".nf-default");
  const increase = field.locator("button").nth(1);
  await away(page);
  await page.mouse.move(...await centre(field.locator("input")));
  let state = await measure(field);
  expect(state.box.border).toBe(`1px solid ${V138.active}`);
  expect(state.box.background).toBe(V138.canvas);
  await page.mouse.move(...await centre(increase));
  state = await measure(field);
  expect(state.box.border).toBe(`1px solid ${V138.active}`);
  expect(state.increase.background).toBe(V138.hover);
  expect(state.increaseSvg.color).toBe(V138.text);
  await page.mouse.down();
  state = await measure(field);
  expect(state.increase).toMatchObject({ background: V138.select, color: V138.heading });
  expect(state.increaseSvg.color).toBe(V138.text);
  await page.mouse.up();
  await away(page);
  // The press focused the stepper: the frame stays active (focus inside the box) and the stepper shows no ring.
  await expect(increase).toBeFocused();
  state = await measure(field);
  expect(state.box.border).toBe(`1px solid ${V138.active}`);
  expect([state.box.outline, state.increase.outline]).toEqual(["none", "none"]);
  await increase.blur();
  expect((await measure(field)).box.border).toBe(`1px solid ${V138.edge}`);

  const input = field.locator("input");
  await input.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(input).toBeFocused();
  state = await measure(field);
  expect(state.box.border).toBe(`1px solid ${V138.active}`);
  expect([state.box.outline, state.input.outline]).toEqual(["none", "none"]);
  await input.blur();
  await input.click();
  state = await measure(field);
  expect(state.box.border, "a mouse press shows the same frame").toBe(`1px solid ${V138.active}`);
  expect([state.box.outline, state.input.outline]).toEqual(["none", "none"]);
  await input.blur();
  await away(page);

  const disabled = root.locator(".nf-disabled");
  await page.mouse.move(...await centre(disabled.locator("button").nth(1)));
  state = await measure(disabled);
  expect(state.box).toMatchObject({ border: `1px solid ${V138.disabledBorder}`, background: V138.none, opacity: "0.38" });
  expect(state.increase.background).toBe(V138.none);
  const min = root.locator(".nf-min");
  await page.mouse.move(...await centre(min.locator("button").first()));
  state = await measure(min);
  expect(state.decrease.background, "a stepper at its limit draws no hover fill").toBe(V138.none);
  expect(state.box.border).toBe(`1px solid ${V138.active}`);
});

test("J3NumberField keyboard journey: Tab skips the steppers and disabled fields; arrows, Page keys, Home and End step and clamp; a bad draft keeps its text", verification({
  component: "j3numberfield", category: "keyboard",
  states: ["focus-visible", "disabled", "invalid", "filled"], variants: ["default", "in-field", "fieldset-disabled"],
  note: "Chromium keyboard from a button before the fields to a button after them: only the inputs are tab stops, in source order; the steppers, a disabled field and a field in a disabled J3Fieldset are skipped. Up and Down step one, Shift ten, Page Up and Page Down ten, Home and End go to the limits, each clamped; typing an out-of-range value keeps it, emits nothing, and Enter shows the range message; a valid value is emitted as typed. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const journey = root.locator("#journey");
  await journey.locator("#before").focus();
  const order = [];
  for (let step = 0; step < 3; step += 1) {
    await page.keyboard.press("Tab");
    order.push(await page.evaluate(() => document.activeElement?.closest(".j3-number-field")?.className.split(" ").find(name => name.startsWith("j-")) ?? document.activeElement?.id));
  }
  expect(order).toEqual(["j-workers", "j-retries", "after"]);
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  const workers = journey.locator(".j-workers input");
  await expect(workers).toBeFocused();
  const value = journey.locator("#workers-value");
  for (const [key, expected] of [["ArrowUp", "6"], ["ArrowDown", "5"], ["PageUp", "10"], ["Home", "0"], ["Shift+ArrowUp", "10"], ["ArrowUp", "10"], ["PageDown", "0"], ["End", "10"]]) {
    await page.keyboard.press(key);
    await expect(value, key).toHaveText(expected);
    await expect(workers, key).toHaveValue(expected);
  }
  await page.keyboard.press("Control+A");
  // "9" is valid and emitted as typed (v1.38); "99" is out of range, so it stays local.
  await page.keyboard.type("99");
  await expect(value).toHaveText("9");
  await expect(journey.locator(".j-workers [role='alert']")).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect(journey.locator(".j-workers [role='alert']")).toHaveText("× Enter 0 to 10.");
  await expect(workers).toHaveValue("99");
  await expect(workers).toHaveAttribute("aria-invalid", "true");
  await page.keyboard.press("Control+A");
  await page.keyboard.type("7");
  await expect(value).toHaveText("7");
  await expect(journey.locator(".j-workers [role='alert']")).toHaveCount(0);
  await expect(journey.locator("#validity")).toHaveText("false|true");
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowUp");
  await expect(journey.locator("#retries-value")).toHaveText("55");
  await expect(journey.locator(".j-disabled input")).toBeDisabled();
  await expect(journey.locator(".j-archived input")).toBeDisabled();
});

test("J3NumberField steppers: a click steps once, Shift steps ten, and holding repeats after 400 ms every 80 ms (field.number)", verification({
  component: "j3numberfield", category: "rendering",
  states: ["pressed", "at-max"], variants: ["default"],
  note: "Chromium with Playwright's clock: real mouse clicks on + and −, a Shift click, and a held + button advanced 400 ms then 80 ms at a time until the + reaches max and turns disabled. No manual screen reader claim.",
}), async ({ page }) => {
  await page.clock.install();
  const root = await fixture(page);
  const journey = root.locator("#journey");
  const [decrease, increase] = [journey.locator(".j-workers button").first(), journey.locator(".j-workers button").nth(1)];
  const value = journey.locator("#workers-value");
  await increase.click();
  await expect(value).toHaveText("6");
  await decrease.click();
  await expect(value).toHaveText("5");
  await decrease.click({ modifiers: ["Shift"] });
  await expect(value).toHaveText("0");
  await expect(decrease).toBeDisabled();
  await page.mouse.move(...await centre(increase));
  // Installed clocks still tick in real time; paused, time moves only by runFor.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await page.mouse.down();
  await page.clock.runFor(399);
  await expect(value).toHaveText("0");
  await page.clock.runFor(1);
  await expect(value).toHaveText("1");
  await page.clock.runFor(80 * 3);
  await expect(value).toHaveText("4");
  await page.clock.runFor(80 * 20);
  await expect(value).toHaveText("10");
  await page.mouse.up();
  await expect(value).toHaveText("10");
  await expect(increase).toBeDisabled();
});

test("J3NumberField is a named spinbutton with its range; its steppers are named and disabled at their limit", verification({
  component: "j3numberfield", category: "structure",
  states: ["rest", "at-min", "disabled", "readonly", "invalid"], variants: ["standalone", "in-field"],
  note: "Chromium accessibility tree through Playwright's role, name and description queries: the input is a spinbutton named by its label (inside J3Field, the field's label) with aria-valuemin, aria-valuemax and aria-valuenow; the steppers are buttons named Decrease and Increase with the label, outside the tab order and disabled at their limit; an error describes the input. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const spin = root.locator(".nf-default").getByRole("spinbutton", { name: "Workers" });
  await expect(spin).toHaveAttribute("aria-valuemin", "0");
  await expect(spin).toHaveAttribute("aria-valuemax", "10");
  await expect(spin).toHaveAttribute("aria-valuenow", "5");
  await expect(spin).toHaveAttribute("inputmode", "numeric");
  await expect(root.locator(".nf-default").getByRole("button", { name: "Decrease Workers" })).toHaveAttribute("tabindex", "-1");
  await expect(root.locator(".nf-default").getByRole("button", { name: "Increase Workers" })).toBeEnabled();
  await expect(root.locator(".nf-min").getByRole("button", { name: "Decrease Workers" })).toBeDisabled();
  await expect(root.locator(".nf-readonly").getByRole("spinbutton", { name: "Workers" })).toHaveAttribute("readonly", "");
  await expect(root.locator(".nf-disabled").getByRole("spinbutton", { name: "Workers" })).toBeDisabled();
  await expect(root.locator(".nf-error").getByRole("spinbutton", { name: "Workers" })).toHaveAccessibleDescription("Too many for this plan.");
  const retries = page.getByRole("spinbutton", { name: "Retries" });
  await expect(retries).toHaveAccessibleDescription("Steps of 5.");
  await expect(retries).toHaveJSProperty("required", true);
  await expect(page.getByRole("button", { name: "Increase Retries", exact: true })).toHaveCount(1);
});

test("J3NumberField actions include the ARIA name of their input", verification({
  component: "j3numberfield", category: "structure",
  states: ["filled"], variants: ["aria-label", "aria-labelledby"],
  note: "Chromium accessible names for two standalone fields and their actions. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const [selector, name] of [[".nf-aria", "Workers via ARIA"], [".nf-ref", "Workers by reference"]]) {
    const field = root.locator(selector);
    await expect(field.locator("input")).toHaveAccessibleName(name);
    const actions = field.locator("button");
    await expect(actions.first()).toHaveAccessibleName(`Decrease ${name}`);
    await expect(actions.last()).toHaveAccessibleName(`Increase ${name}`);
  }
});

test("J3NumberField forced colours distinguish keyboard focus", verification({
  component: "j3numberfield", category: "appearance",
  states: ["rest", "focus-visible"], variants: ["forced-colors"],
  note: "Chromium forced colours emulation, comparing the focused border with a system Highlight probe.",
}), async ({ page }) => {
  const root = await fixture(page);
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  const field = root.locator(".nf-default");
  const box = field.locator(".j3-number-field-box");
  const highlight = await box.evaluate(el => {
    const probe = el.appendChild(document.createElement("i"));
    probe.style.border = "1px solid Highlight";
    const color = getComputedStyle(probe).borderTopColor;
    probe.remove();
    return color;
  });
  await expect(box).not.toHaveCSS("border-top-color", highlight);
  await field.locator("input").focus();
  await expect(box).toHaveCSS("border-top-color", highlight);
});

test("J3NumberField wheel takes one focused vertical step and leaves scrolling and zoom alone otherwise", verification({
  component: "j3numberfield", category: "rendering",
  states: ["rest", "focus", "readonly"], variants: ["vertical", "horizontal", "ctrl-wheel"],
  note: "Cancelable WheelEvents in Chromium verify direction, model changes and scroll cancellation. Pinch is represented by Ctrl+wheel.",
}), async ({ page }) => {
  const root = await fixture(page);
  const input = root.locator(".j-workers input");
  const wheel = (target, deltaY, deltaX = 0, ctrlKey = false) => target.evaluate((el, init) => {
    const event = new WheelEvent("wheel", { bubbles: true, cancelable: true, ...init });
    el.dispatchEvent(event);
    return event.defaultPrevented;
  }, { deltaY, deltaX, ctrlKey });
  const model = root.locator("#workers-value");
  expect(await wheel(input, 120)).toBe(false);
  await expect(model).toHaveText("5");
  await input.focus();
  expect(await wheel(input, 0, -120)).toBe(false);
  expect(await wheel(input, -10, 0, true)).toBe(false);
  await expect(model).toHaveText("5");
  expect(await wheel(input, -500)).toBe(true);
  await expect(model).toHaveText("6");
  expect(await wheel(input, 1)).toBe(true);
  await expect(model).toHaveText("5");
  const readonly = root.locator(".nf-readonly input");
  await readonly.focus();
  expect(await wheel(readonly, 1)).toBe(false);
  await expect(readonly).toHaveValue("5");
});

for (const [gesture, deltaX, deltaY, shift, prevented, expected] of [
  ["horizontal drift", 120, 1, false, false, "5"],
  ["Shift+wheel", 0, 120, true, false, "5"],
  ["vertical with drift", 1, -120, false, true, "6"],
]) {
  test(`J3NumberField focused wheel handles ${gesture}`, verification({
    component: "j3numberfield", category: "rendering",
    states: ["focus"], variants: [gesture],
    note: "Trusted Chromium wheel over a focused input. Checks cancellation and the bound value, without physical trackpad hardware.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const input = root.locator(".j-workers input");
    await input.focus();
    await input.hover();
    await root.evaluate(el => {
      el.addEventListener("wheel", event => { el.dataset.prevented = String(event.defaultPrevented); }, { once: true });
    });
    if (shift) await page.keyboard.down("Shift");
    await page.mouse.wheel(deltaX, deltaY);
    if (shift) await page.keyboard.up("Shift");
    await expect(root).toHaveAttribute("data-prevented", /true|false/);
    expect([await root.getAttribute("data-prevented"), await root.locator("#workers-value").textContent()])
      .toEqual([String(prevented), expected]);
  });
}

test("J3NumberField native submission blocks invalid drafts until corrected", verification({
  component: "j3numberfield", category: "keyboard",
  states: ["invalid", "filled"], variants: ["native-form"],
  note: "Chromium implicit and button submission with a named input. Checks native validity and submitted FormData.",
}), async ({ page }) => {
  const root = await fixture(page);
  const form = root.locator("form");
  const input = form.locator("input.j3-number-field-input");
  await input.fill("11");
  await input.press("Enter");
  await expect(input).toHaveValue("11");
  await expect(form.getByRole("alert")).toBeVisible();
  expect(await form.locator("output").textContent()).toBe("");
  expect(await input.evaluate(el => el.validity.customError)).toBe(true);
  await input.fill("7");
  await form.locator("button[type=submit]").click();
  expect(await form.locator("output").textContent()).toBe("");
  await expect(input).toHaveValue("7");
  await input.fill("8");
  expect(await input.evaluate(el => el.checkValidity())).toBe(true);
  await input.press("Enter");
  await expect(form.locator("output")).toHaveText("8");
});

test("J3NumberField updates native validity before a synchronous submit in the validity listener", verification({
  component: "j3numberfield", category: "rendering",
  states: ["invalid", "filled"], variants: ["native-form"],
  note: "Chromium requestSubmit inside onValidity, with the named input's submitted FormData after correction.",
}), async ({ page }) => {
  const root = await fixture(page);
  const form = root.locator("form");
  await form.evaluate(el => { el.dataset.submitOnValidity = ""; });
  const input = form.locator("input.j3-number-field-input");
  await input.fill("11");
  expect(await form.locator("output").textContent()).toBe("");
  await expect(form.getByRole("alert")).toBeVisible();
  await input.fill("8");
  await expect(form.locator("output")).toHaveText("8");
});

test("J3NumberField submits the stepped value when a key corrects an invalid draft", verification({
  component: "j3numberfield", category: "keyboard",
  states: ["invalid", "filled"], variants: ["native-form"],
  note: "Chromium ArrowUp on an invalid draft with requestSubmit inside onValidity; the named input's submitted FormData.",
}), async ({ page }) => {
  const root = await fixture(page);
  const form = root.locator("form");
  await form.evaluate(el => { el.dataset.submitOnValidity = ""; });
  const input = form.locator("input.j3-number-field-input");
  await input.fill("11");
  await expect(form.getByRole("alert")).toBeVisible();
  await input.press("ArrowUp");
  await expect(input).toHaveValue("2");
  await expect(form.locator("output")).toHaveText("2");
});

test("J3NumberField submits the updated model when parent changes max and modelValue in one render", verification({
  component: "j3numberfield", category: "rendering",
  states: ["invalid", "filled"], variants: ["native-form"],
  note: "Chromium requestSubmit inside onValidity when parent widens max (10 to 20) and sets modelValue (2 to 4) in one render over invalid draft 11.",
}), async ({ page }) => {
  const root = await fixture(page);
  const form = root.locator("form");
  const input = form.locator("input.j3-number-field-input");
  await root.locator("#form-bind-model").click();
  await expect(input).toHaveValue("2");
  await form.evaluate(el => { el.dataset.submitOnValidity = ""; });
  await input.fill("11");
  await expect(form.getByRole("alert")).toBeVisible();
  expect(await form.locator("output").textContent()).toBe("");
  await root.locator("#form-widen-and-set").click();
  await expect(input).toHaveValue("4");
  await expect(form.locator("output")).toHaveText("4");
});

test("J3NumberField keeps native validity synchronized across onInput, onUpdate:modelValue, and exposed increment()", verification({
  component: "j3numberfield", category: "rendering",
  states: ["invalid", "filled"], variants: ["native-form"],
  note: "Chromium native requestSubmit inside forwarded onInput, onUpdate:modelValue, and immediately after exposed increment().",
}), async ({ page }) => {
  const root = await fixture(page);
  const form = root.locator("form");
  const input = form.locator("input.j3-number-field-input");
  await root.locator("#form-bind-model").click();
  await expect(input).toHaveValue("2");

  // Forwarded onInput must see invalid customValidity before calling requestSubmit (a8.5).
  await form.evaluate(el => { el.dataset.submitOnInput = ""; });
  await input.fill("11");
  await expect(form.getByRole("alert")).toBeVisible();
  expect(await form.locator("output").textContent()).toBe("");
  await form.evaluate(el => { delete el.dataset.submitOnInput; });

  // Exposed increment() followed synchronously by requestSubmit must submit 3 (a8.3).
  await root.locator("#form-increment-and-submit").click();
  await expect(input).toHaveValue("3");
  await expect(form.locator("output")).toHaveText("3");

  // Typing 11 then 8 with requestSubmit inside onUpdate:modelValue must submit 8 (a8.2).
  await form.evaluate(el => { el.dataset.submitOnModel = ""; });
  await input.fill("11");
  await input.fill("8");
  await expect(form.locator("output")).toHaveText("3|8");
});

test("J3NumberField release below max stops the hold and accepts later Space and click", verification({
  component: "j3numberfield", category: "keyboard",
  states: ["pressed", "focus"], variants: ["hold"],
  note: "Chromium mouse release and keyboard activation with a paused clock. DOM click also exercises non-pointer activation.",
}), async ({ page }) => {
  await page.clock.install();
  const root = await fixture(page);
  const increase = root.locator(".j-workers button").last();
  const value = root.locator("#workers-value");
  await increase.hover();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await page.mouse.down();
  await page.clock.runFor(480);
  await expect(value).toHaveText("7");
  await page.mouse.up();
  expect(await value.textContent()).toBe("7");
  await page.clock.runFor(400);
  expect(await value.textContent()).toBe("7");
  await expect(increase).toBeFocused();
  await page.keyboard.press("Space");
  expect(await value.textContent()).toBe("8");
  await increase.evaluate(el => el.click());
  await expect(value).toHaveText("9");
});

test("J3NumberField sends the plain number and answers a real form reset", verification({
  component: "j3numberfield", category: "rendering",
  states: ["rest", "invalid"], variants: ["form"],
  note: "Chromium FormData and a native reset button: the field shows its value or the app's own answer again and never changes the model, also an unset one and when the app stops the event; a cancelled reset changes nothing, and text typed right after a reset stays.",
}), async ({ page }) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/number-field-reset.ts").then(() => undefined));
  const form = page.locator("#limits");
  const limit = form.getByRole("spinbutton", { name: "Limit" });
  const boxes = form.getByRole("spinbutton", { name: "Boxes" });
  const reset = form.getByRole("button", { name: "Reset" });
  const sent = () => form.evaluate(el => [...new FormData(el).entries()].map(entry => entry.join("=")).join("&"));

  await expect(limit).toHaveValue("1,234");
  expect(await sent()).toBe("limit=1234&boxes=2");
  await limit.fill("-2345");
  await boxes.fill("7");
  await expect(limit).toHaveValue("−2,345");
  expect(await sent()).toBe("limit=-2345&boxes=7");

  // A refused draft goes and every model stays.
  await limit.fill("9999");
  // Leaving the field shows the range message, which moves the button: let it settle before the click.
  await limit.blur();
  await expect(form.getByRole("alert")).toBeVisible();
  await reset.click();
  await expect(limit).toHaveValue("−2,345");
  expect(await limit.evaluate(el => el.validity.customError)).toBe(false);
  await expect(boxes).toHaveValue("7");
  await expect(form.getByRole("alert")).toHaveCount(0);
  expect(await sent()).toBe("limit=-2345&boxes=7");

  // The value the app sets in its own reset handler wins.
  await form.getByRole("button", { name: "Save 2000" }).click();
  await limit.fill("3000");
  await reset.click();
  await expect(limit).toHaveValue("2,000");
  await expect(form.locator("#model")).toHaveText("2000");
  expect(await sent()).toBe("limit=2000&boxes=7");

  // So does an answer that unsets the model.
  await form.getByRole("button", { name: "No limit" }).click();
  await limit.fill("3000");
  await reset.click();
  await expect(limit).toHaveValue("−5,000");
  await expect(form.locator("#model")).toHaveText("unset");

  await form.evaluate(el => { el.dataset.stop = "1"; });
  await boxes.fill("99");
  await boxes.blur();
  await expect(form.getByRole("alert")).toBeVisible();
  await reset.click();
  await expect(boxes).toHaveValue("7");

  // Text typed before the field has answered a reset is newer and stays.
  await boxes.evaluate(el => {
    el.form.reset();
    el.value = "99";
    el.dispatchEvent(new InputEvent("input", { bubbles: true }));
  });
  await page.waitForTimeout(100);
  await expect(boxes).toHaveValue("99");
  await reset.click();
  await expect(boxes).toHaveValue("7");

  await form.evaluate(el => { el.dataset.cancel = "1"; });
  await boxes.fill("8");
  await reset.click();
  await page.waitForTimeout(100);
  await expect(boxes).toHaveValue("8");
  expect(await sent()).toBe("limit=-5000&boxes=8");
});
