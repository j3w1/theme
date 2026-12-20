import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38's final computed values for J3SearchField, measured in Chromium (Playwright's bundled build) from
// design/docs-site-v1.38.html at 1440 x 900, route #j3searchfield: each specimen of the States card (Empty, With query,
// Loading, Disabled) in its 234 px cell, and the usage card's count specimen, with getComputedStyle and
// getBoundingClientRect, scrolled into view. Hover, press and focus are real input (a pointer move over the box and the
// clear x, a held mouse button on the x, Shift+Tab then Tab, a mouse press on the input); read-only and invalid are
// v1.38's own markup for them. No rule scoped to the docs-page containers reaches the search field's parts (A15).
const V138 = {
  text: "rgb(233, 148, 153)", // v5 text: the box, the lens, the busy arc and the clear x
  muted: "rgb(212, 134, 139)", // v5 muted: the placeholder; a read-only query
  heading: "rgb(244, 238, 238)", // v5 heading: the query; the clear x glyph; a pressed x
  subtle: "rgb(189, 120, 125)", // v5 subtle: the result count
  edge: "rgb(152, 111, 114)", // v5 edge: the frame at rest
  active: "rgb(229, 57, 53)", // v5 active: the frame on hover, on any focus inside, and while invalid
  disabledBorder: "rgb(42, 26, 26)", // v5 disabled border
  canvas: "rgb(0, 0, 0)", // v5 canvas: the fill
  hover: "rgb(13, 7, 7)", // v5 hover: the x under the pointer
  select: "rgb(66, 15, 12)", // v5 select: a pressed x
  none: "rgba(0, 0, 0, 0)",
};

const fixture = async page => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/search-field.ts").then(() => undefined));
  const root = page.locator("#search-fields");
  await expect(root.locator(".sf-empty input")).toBeVisible();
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
  const read = (el, pseudo) => {
    if (!el) return null;
    const style = getComputedStyle(el, pseudo);
    const box = el.getBoundingClientRect();
    return {
      width: box.width, height: box.height, x: box.x, display: style.display, gap: style.columnGap, position: style.position,
      color: style.color, background: style.backgroundColor, opacity: style.opacity, cursor: style.cursor,
      fontSize: style.fontSize, lineHeight: style.lineHeight,
      padding: [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft].join(" "),
      margin: [style.marginTop, style.marginRight, style.marginBottom, style.marginLeft].join(" "),
      border: `${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor}`,
      minHeight: style.minHeight, outline: style.outlineStyle, outlineColor: style.outlineColor, outlineWidth: style.outlineWidth,
      outlineOffset: style.outlineOffset, stroke: el.querySelector?.("path") ? getComputedStyle(el.querySelector("path")).strokeWidth : null,
    };
  };
  const box = root.querySelector(".j3-text-field-box");
  return {
    root: read(root), label: read(root.querySelector(":scope > label")), box: read(box), lens: read(box.firstElementChild),
    input: read(root.querySelector("input")), placeholder: read(root.querySelector("input"), "::placeholder"),
    busy: read(root.querySelector(".j3-text-field-busy")), count: read(root.querySelector(".j3-search-field-count")),
    clear: read(root.querySelector("button")), clearSvg: read(root.querySelector("button svg")),
  };
});

const away = page => page.mouse.move(0, 0);
const centre = async locator => {
  const box = await locator.boundingBox();
  return [box.x + box.width / 2, box.y + box.height / 2];
};

test("J3SearchField Empty, With query, Loading, Disabled, Read-only, Invalid and count draw v1.38's search field at rest", verification({
  component: "j3searchfield", category: "appearance",
  states: ["empty", "filled", "loading", "disabled", "readonly", "invalid"], variants: ["default", "count"],
  note: "Chromium computed style and layout of each inventory state (C1 row 11) in a 234 px cell, against the measured v1.38 values, under reduced motion so colours are read settled and the busy arc is still. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const [name, value] of Object.entries({ text: "--color-v5-text", muted: "--color-v5-muted", heading: "--color-v5-heading", subtle: "--color-v5-subtle", edge: "--color-v5-edge", active: "--color-v5-active", disabledBorder: "--color-v5-disabled-border", canvas: "--color-v5-canvas", hover: "--color-v5-hover", select: "--color-v5-select" })) {
    expect(V138[name], `${name} is ${value}`).toBe(await colour(root, value));
  }
  const empty = await measure(root.locator(".sf-empty"));
  expect(empty.root).toMatchObject({ width: 234, height: 34, color: V138.text });
  expect(empty.label).toMatchObject({ position: "absolute", width: 1, height: 1 });
  expect(empty.box).toMatchObject({
    width: 234, height: 34, display: "flex", gap: "8px", padding: "0px 6px 0px 8px", border: `1px solid ${V138.edge}`,
    background: V138.canvas, color: V138.text, fontSize: "13px", lineHeight: "18px", opacity: "1",
  });
  expect(empty.lens).toMatchObject({ width: 18, height: 18, color: V138.text, stroke: "1.8px" });
  expect(empty.lens.x - empty.box.x).toBe(1 + 8);
  expect(empty.input).toMatchObject({ width: 192, padding: "0px 0px 0px 0px", color: V138.heading, cursor: "text" });
  expect(empty.placeholder.color).toBe(V138.muted);
  expect([empty.clear, empty.busy, empty.count]).toEqual([null, null, null]);

  const query = await measure(root.locator(".sf-query"));
  expect(query.box).toMatchObject({ width: 234, height: 34, gap: "0px", padding: "0px 0px 0px 6px", border: `1px solid ${V138.edge}` });
  expect(query.lens.x - query.box.x).toBe(1 + 6);
  expect(query.input).toMatchObject({ width: 176, padding: "0px 8px 0px 8px", color: V138.heading });
  expect(query.clear).toMatchObject({ width: 32, height: 32, color: V138.text, background: V138.none, cursor: "pointer", outline: "none" });
  expect(query.clearSvg).toMatchObject({ width: 18, height: 18, color: V138.heading });

  const loading = await measure(root.locator(".sf-loading"));
  expect(loading.busy).toMatchObject({ width: 12, height: 12, margin: "0px 4px 0px 0px", color: V138.text });
  expect(loading.input.width).toBe(160);

  const disabled = await measure(root.locator(".sf-disabled"));
  expect(disabled.box).toMatchObject({ border: `1px solid ${V138.disabledBorder}`, background: V138.none, opacity: "0.38", cursor: "not-allowed", height: 34 });
  expect(disabled.input.cursor).toBe("not-allowed");
  expect(disabled.clear).toBeNull();

  // v1.38's count box is 20 px: "12" in its loaded mono face plus 2 + 4 px padding. The harness loads no web font, so the
  // digits' own width is measured here and the padding is what is pinned.
  const count = await measure(root.locator(".sf-count"));
  const digits = await root.locator(".sf-count .j3-search-field-count > [aria-hidden='true']").evaluate(el => el.getBoundingClientRect().width);
  expect(count.count).toMatchObject({ width: digits + 6, height: 16, color: V138.subtle, fontSize: "11px", lineHeight: "16px", padding: "0px 4px 0px 2px", margin: "0px 0px 0px 8px" });

  const readonly = await measure(root.locator(".sf-readonly"));
  expect(readonly.input.color).toBe(V138.muted);
  expect(readonly.box.border).toBe(`1px solid ${V138.edge}`);
  expect(readonly.clear).toBeNull();
  const invalid = await measure(root.locator(".sf-invalid"));
  expect(invalid.box.border).toBe(`1px solid ${V138.active}`);
});

test("J3SearchField hover, press and focus: the frame turns active red, the clear x fills and rings only from the keyboard, and disabled keeps its look", verification({
  component: "j3searchfield", category: "appearance",
  states: ["hover", "pressed", "focus-visible", "focus", "disabled", "readonly"], variants: ["default"],
  note: "Chromium, real input: a pointer move over the box and the clear x, a held mouse button on the x, Shift+Tab then Tab onto the input and Tab onto the x, and a mouse press on the input. v1.38 turns the frame v5 active on hover and on any focus inside the box with no outline on the input; the x fills v5 hover under the pointer and v5 select with v5 heading while pressed; with keyboard focus it draws a 1 px v5 active ring inset 1 px, and a mouse press draws none. A disabled field changes nothing under the pointer (A18 B2). No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const field = root.locator(".sf-query");
  const input = field.locator("input");
  const clear = field.locator("button");
  await away(page);
  await page.mouse.move(...await centre(input));
  let state = await measure(field);
  expect(state.box.border).toBe(`1px solid ${V138.active}`);
  await page.mouse.move(...await centre(clear));
  state = await measure(field);
  expect(state.clear.background).toBe(V138.hover);
  expect(state.box.border).toBe(`1px solid ${V138.active}`);
  await page.mouse.down();
  state = await measure(field);
  expect(state.clear).toMatchObject({ background: V138.select, color: V138.heading });
  await page.mouse.up();
  await away(page);

  // A fresh field for focus: the press above cleared the query.
  const other = root.locator(".sf-count");
  const otherInput = other.locator("input");
  await otherInput.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(otherInput).toBeFocused();
  state = await measure(other);
  expect(state.box.border).toBe(`1px solid ${V138.active}`);
  expect(state.input.outline).toBe("none");
  await page.keyboard.press("Tab");
  await expect(other.locator("button")).toBeFocused();
  state = await measure(other);
  expect(state.clear).toMatchObject({ outline: "solid", outlineWidth: "1px", outlineColor: V138.active, outlineOffset: "-1px" });
  expect(state.box.border).toBe(`1px solid ${V138.active}`);
  await other.locator("button").blur();
  await page.mouse.move(...await centre(other.locator("button")));
  await page.mouse.down();
  state = await measure(other);
  expect(state.clear.outline, "a mouse press on the x draws no ring").toBe("none");
  await page.mouse.up();
  await away(page);
  await otherInput.blur();
  await root.locator(".sf-empty input").click();
  state = await measure(root.locator(".sf-empty"));
  expect(state.box.border).toBe(`1px solid ${V138.active}`);
  expect(state.input.outline).toBe("none");
  await root.locator(".sf-empty input").blur();
  await away(page);

  await page.mouse.move(...await centre(root.locator(".sf-disabled input")));
  state = await measure(root.locator(".sf-disabled"));
  expect(state.box).toMatchObject({ border: `1px solid ${V138.disabledBorder}`, background: V138.none, opacity: "0.38" });
  await page.mouse.move(...await centre(root.locator(".sf-readonly input")));
  expect((await measure(root.locator(".sf-readonly"))).box.border).toBe(`1px solid ${V138.active}`);
});

test("J3SearchField keyboard journey: type, Enter searches, Tab reaches the clear x, Escape clears once and then passes on", verification({
  component: "j3searchfield", category: "keyboard",
  states: ["empty", "filled", "focus-visible", "disabled"], variants: ["default", "in-field", "fieldset-disabled"],
  note: "Chromium keyboard from a button before the fields to a button after them: typing sets the query, Enter emits search, Tab reaches the clear x while there is a query and Enter on it empties the query and returns focus to the input, Escape empties a query without reaching the enclosing box and reaches it only once there is nothing to clear; a disabled field and one in a disabled J3Fieldset are skipped. Escape clearing follows issue #226 and v1.38's usage card (Do: wire Esc to clear); v1.38's own component leaves it to the page. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const journey = root.locator("#journey");
  await journey.locator("#before").focus();
  await page.keyboard.press("Tab");
  const input = journey.locator(".j-query input");
  await expect(input).toBeFocused();
  await page.keyboard.type("focus");
  await expect(journey.locator("#query-value")).toHaveText("focus");
  await page.keyboard.press("Enter");
  await expect(journey.locator("#searched")).toHaveText("focus");
  await page.keyboard.press("Tab");
  const clear = journey.locator(".j-query button");
  await expect(clear).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(journey.locator("#query-value")).toHaveText("");
  await expect(input).toBeFocused();
  await page.keyboard.type("ring");
  await page.keyboard.press("Escape");
  await expect(journey.locator("#query-value")).toHaveText("");
  await expect(journey.locator("#escapes")).toHaveText("0");
  await page.keyboard.press("Escape");
  await expect(journey.locator("#escapes")).toHaveText("1");
  const order = [];
  for (let step = 0; step < 3; step += 1) {
    await page.keyboard.press("Tab");
    order.push(await page.evaluate(() => document.activeElement?.closest(".j3-search-field")?.className.split(" ").find(name => name.startsWith("j-")) ?? document.activeElement?.id));
  }
  expect(order).toEqual(["j-filter", "j-filter", "after"]);
  await expect(journey.locator(".j-disabled input")).toBeDisabled();
  await expect(journey.locator(".j-archived input")).toBeDisabled();
});

test("J3SearchField is a named text box; loading is aria-busy with a Checking status; the clear x and the count are named", verification({
  component: "j3searchfield", category: "structure",
  states: ["filled", "loading", "disabled", "invalid"], variants: ["standalone", "in-field", "count"],
  note: "Chromium accessibility tree through Playwright's role, name and description queries: the input is a text box named by its label, which is visually hidden (inside J3Field, the field's label); loading sets aria-busy on the box and updates a separate status named Checking; the clear x is a button named Clear with the label; the count reads as a number of results. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const query = root.locator(".sf-query");
  await expect(query.getByRole("textbox", { name: "Search tokens" })).toHaveValue("red");
  await expect(query.getByRole("textbox", { name: "Search tokens" })).toHaveAttribute("enterkeyhint", "search");
  await expect(query.getByRole("button", { name: "Clear Search tokens" })).toBeVisible();
  const loading = root.locator(".sf-loading");
  await expect(loading.locator(".j3-text-field-box")).toHaveAttribute("aria-busy", "true");
  await expect(loading.getByRole("status", { name: "Checking" })).toBeAttached();
  await expect(root.locator(".sf-query .j3-text-field-box")).not.toHaveAttribute("aria-busy", /.*/);
  await expect(root.locator(".sf-count .j3-search-field-count")).toHaveText("1212 results");
  await expect(root.locator(".sf-count .j3-search-field-count [aria-hidden='true']")).toHaveText("12");
  await expect(root.locator(".sf-disabled").getByRole("textbox", { name: "Search tokens" })).toBeDisabled();
  await expect(root.locator(".sf-invalid").getByRole("textbox", { name: "Search tokens" })).toHaveAccessibleDescription("Too short.");
  const filter = page.getByRole("textbox", { name: "Filter components" });
  await expect(filter).toHaveAccessibleDescription("Name or task.");
  await expect(page.getByRole("button", { name: "Clear Filter components" })).toHaveCount(1);
});

test("J3SearchField actions include the ARIA name of their input", verification({
  component: "j3searchfield", category: "structure",
  states: ["filled"], variants: ["aria-label", "aria-labelledby"],
  note: "Chromium accessible names for two standalone fields and their actions. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const [selector, name] of [[".sf-aria", "Find via ARIA"], [".sf-ref", "Find by reference"]]) {
    const field = root.locator(selector);
    await expect(field.locator("input")).toHaveAccessibleName(name);
    const actions = field.locator("button");
    await expect(actions).toHaveAccessibleName(`Clear ${name}`);
  }
});

test("J3SearchField forced colours distinguish keyboard focus", verification({
  component: "j3searchfield", category: "appearance",
  states: ["rest", "focus-visible"], variants: ["forced-colors"],
  note: "Chromium forced colours emulation, comparing the focused border with a system Highlight probe.",
}), async ({ page }) => {
  const root = await fixture(page);
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  const field = root.locator(".sf-query");
  const box = field.locator(".j3-text-field-box");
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
  await page.keyboard.press("Tab");
  await expect(field.locator("button")).toBeFocused();
  await expect(field.locator("button")).toHaveCSS("outline-color", highlight);
  await expect(box).not.toHaveCSS("border-top-color", highlight);
});

test("J3SearchField Escape on Clear returns to the input before the next Escape reaches the parent", verification({
  component: "j3searchfield", category: "keyboard",
  states: ["filled", "empty", "focus-visible"], variants: ["clear"],
  note: "Chromium Tab and Escape with a parent counting bubbled Escape events. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const input = root.locator(".j-query input");
  await input.fill("ring");
  await page.keyboard.press("Tab");
  await expect(root.locator(".j-query button")).toBeFocused();
  await page.keyboard.press("Escape");
  expect(await root.locator("#escapes").textContent()).toBe("0");
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("");
  await page.keyboard.press("Escape");
  await expect(root.locator("#escapes")).toHaveText("1");
});
