import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38's final computed values for J3Checkbox, measured in Chromium (Playwright's bundled build) from
// design/docs-site-v1.38.html at 1440 x 900 with the real fonts: route #j3checkbox, the usage specimens (unchecked and
// checked "Wrap long lines"), the example group's mixed parent and the States card's Disabled off, Disabled on and
// "Accept release checklist" specimens, each read at rest, under a real pointer (hover, press and click) and under a
// real Tab, then each specimen moved out of the docs containers into a plain block at the end of the body (A15) to
// read the line height its own context gives. getComputedStyle and getBoundingClientRect relative to the component's
// own box. Pinned here, so a changed token or rule fails.
const V138 = {
  text: "rgb(233, 148, 153)", // v5 text: the label
  control: "rgb(200, 26, 26)", // v5 control: the box frame
  canvas: "rgb(0, 0, 0)", // v5 canvas: the empty box
  primary: "rgb(125, 19, 16)", // v5 primary: the checked and mixed box
  bright: "rgb(255, 162, 167)", // v5 bright: the tick and bar
  danger: "rgb(240, 113, 120)", // v5 danger: the invalid label and the error line
  active: "rgb(229, 57, 53)", // v5 active: the invalid frame
  track: "rgb(36, 20, 20)", // v5 track: the invalid fill
  halo: "rgba(229, 57, 53, 0.25) 0px 0px 0px 2px", // v5 active at 25 %, html:1473
  pulse: "rgba(247, 63, 53, 0.4) 0px 0px 0px 4px", // v5 accent at 40 % at the pulse's middle, html:5841
  disabledBorder: "rgb(42, 26, 26)", // v5 disabled border
  focus: "rgb(229, 57, 53)", // v5 focus
  clear: "rgba(0, 0, 0, 0)",
};

/** A shadow's colour in the rgba() form v1.38's literal computes to. The kit mixes the role with transparent
 * (color-mix), which Chromium serialises as color(srgb r g b / a): the same colour, written in channel fractions. */
const rgba = shadow => shadow.replace(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+) \/ ([\d.]+)\)/, (_, r, g, b, a) =>
  `rgba(${[r, g, b].map(channel => Math.round(Number(channel) * 255)).join(", ")}, ${Number(a)})`);

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/checkbox.ts").then(() => undefined));
  const root = page.locator("#checkboxes");
  await expect(at(root, "rest").locator("button")).toBeVisible();
  // The tick grows in and the invalid halo pulses once on mount; the resting values are read after both end.
  await root.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(animation => animation.finished)));
  return root;
};

// The component's root by the data-id it was given: every attribute but class and style lands on the checkbox button.
const at = (root, id) => root.locator(`.j3-checkbox:has(> [data-id='${id}'])`);
const events = page => page.evaluate(() => [...window.checkboxEvents]);

/** A colour token resolved the way the browser computes a colour. */
const colour = (root, name) => root.evaluate((el, name) => {
  const probe = el.appendChild(document.createElement("i"));
  probe.style.color = `var(${name})`;
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}, name);

/** Each listed part's box relative to the component's own box, with the computed values the tests compare. */
const measure = (component, parts) => component.evaluate((root, parts) => {
  const origin = root.getBoundingClientRect();
  const read = el => {
    if (!el) return null;
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    return {
      x: box.x - origin.x, y: box.y - origin.y, width: box.width, height: box.height,
      display: style.display, gap: style.columnGap, align: style.alignItems, padding: style.padding, minHeight: style.minHeight,
      color: style.color, opacity: style.opacity, fontSize: style.fontSize, lineHeight: style.lineHeight, fontWeight: style.fontWeight,
      border: `${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor}`,
      borders: [style.borderTopColor, style.borderRightColor, style.borderBottomColor, style.borderLeftColor],
      background: style.backgroundColor, shadow: style.boxShadow, cursor: style.cursor,
      outline: `${style.outlineWidth} ${style.outlineStyle} ${style.outlineColor}`, outlineStyle: style.outlineStyle, outlineOffset: style.outlineOffset,
      animation: style.animationName, duration: style.animationDuration,
    };
  };
  return Object.fromEntries(Object.entries(parts).map(([name, selector]) => [name, read(selector ? root.querySelector(selector) : root)]));
}, parts);

const PARTS = { root: "", control: "button", box: ".j3-checkbox-box", mark: ".j3-checkbox-box > svg", label: ".j3-checkbox-label", error: ".j3-checkbox-error" };

test("J3Checkbox rest, checked and mixed: the v1.38 row, box and mark", verification({
  component: "j3checkbox", category: "appearance",
  states: ["rest", "checked", "mixed"], variants: ["default"],
  note: "Chromium computed style and layout against the measured v1.38 values (inventory row 14; field.look, field.choices). Text widths depend on the installed mono face and are not compared. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const rest = await measure(at(root, "rest"), PARTS);
  expect(rest.root).toMatchObject({ display: "grid", height: 24, color: V138.text, fontSize: "11.5px", lineHeight: "18px", fontWeight: "400" });
  expect(rest.control).toMatchObject({ x: 0, y: 0, height: 24, minHeight: "24px", display: "flex", align: "center", gap: "8px", padding: "0px 4px 0px 0px", border: `0px none ${V138.text}`, background: V138.clear, color: V138.text, opacity: "1", fontSize: "12px", lineHeight: "18px", cursor: "pointer" });
  expect(rest.box).toMatchObject({ x: 0, y: 4, width: 16, height: 16, border: `1px solid ${V138.control}`, background: V138.canvas, color: V138.bright, shadow: "none" });
  expect(rest.box.borders).toEqual(Array(4).fill(V138.control));
  expect(rest.mark).toBeNull();
  expect(rest.label).toMatchObject({ x: 24, fontSize: "12px", color: V138.text });
  expect(rest.error).toBeNull();
  for (const id of ["on", "mixed"]) {
    const on = await measure(at(root, id), PARTS);
    expect(on.box).toMatchObject({ x: 0, y: 4, width: 16, height: 16, border: `1px solid ${V138.control}`, background: V138.primary, color: V138.bright });
    expect(on.mark).toMatchObject({ x: 1, y: 5, width: 14, height: 14, display: "block", animation: "j3-checkbox-mark", duration: "0.1s" });
  }
  const paths = await root.locator("[data-id='on'] path, [data-id='mixed'] path").evaluateAll(list => list.map(path => [path.getAttribute("d"), getComputedStyle(path).stroke, getComputedStyle(path).strokeWidth]));
  expect(paths).toEqual([["M3 8.4L6.3 11.7L13 4.3", V138.bright, "2px"], ["M3 8H13", V138.bright, "2px"]]);
  for (const [value, name] of [[V138.text, "--color-v5-text"], [V138.control, "--color-v5-control"], [V138.canvas, "--color-v5-canvas"], [V138.primary, "--color-v5-primary"], [V138.bright, "--color-v5-bright"]]) {
    expect(value).toBe(await colour(root, name));
  }
});

test("J3Checkbox Disabled off and on (38%): the faded row, the disabled frame and no fill, unchanged under the pointer", verification({
  component: "j3checkbox", category: "appearance",
  states: ["disabled-off", "disabled-on", "disabled-hover"], variants: ["default"],
  note: "Chromium computed style against the measured v1.38 values (inventory row 14, Disabled off and Disabled on; A18 B2: no hover change when disabled), read at rest and under a real pointer. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const id of ["disabled-off", "disabled-on"]) {
    await page.mouse.move(0, 0);
    const resting = await measure(at(root, id), PARTS);
    expect(resting.control).toMatchObject({ opacity: "0.38", cursor: "not-allowed", color: V138.text, background: V138.clear });
    expect(resting.box).toMatchObject({ border: `1px solid ${V138.disabledBorder}`, background: V138.clear });
    expect(resting.box.borders).toEqual(Array(4).fill(V138.disabledBorder));
    await at(root, id).locator("button").hover({ force: true });
    expect(await measure(at(root, id), PARTS)).toEqual(resting);
  }
  expect((await measure(at(root, "disabled-on"), PARTS)).mark).toMatchObject({ width: 14, height: 14 });
  expect(V138.disabledBorder).toBe(await colour(root, "--color-v5-disabled-border"));
  await expect(at(root, "disabled-on").locator("button")).toBeDisabled();
});

test("J3Checkbox invalid: the danger label, the active frame on the track fill, the halo, its pulse and the error line", verification({
  component: "j3checkbox", category: "appearance",
  states: ["invalid", "submit-pulse"], variants: ["default", "reduced-motion"],
  note: "Chromium computed style against the measured v1.38 values (inventory row 14, Accept release checklist; field.choices). The submit pulse (v1.38 @keyframes validate, html:5840-5841) is read through the Web Animations API at its middle; under a provider with motion reduce it does not run. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const m = await measure(at(root, "invalid"), PARTS);
  expect(m.control).toMatchObject({ height: 24, color: V138.danger });
  expect(m.label).toMatchObject({ color: V138.danger });
  expect(m.box).toMatchObject({ border: `1px solid ${V138.active}`, background: V138.track, animation: "j3-checkbox-halo", duration: "0.24s" });
  expect(rgba(m.box.shadow)).toBe(V138.halo);
  expect(m.error).toMatchObject({ x: 0, y: 28, height: 18, display: "block", color: V138.danger, fontSize: "11.5px", lineHeight: "18px", fontWeight: "400" });
  expect(m.root).toMatchObject({ height: 46 });
  for (const [value, name] of [[V138.danger, "--color-v5-danger"], [V138.active, "--color-v5-active"], [V138.track, "--color-v5-track"]]) {
    expect(value).toBe(await colour(root, name));
  }
  // The pulse, replayed on the same element as a new invalid state starts it: 240 ms ease-out, out to the 4 px accent
  // halo at its middle and back. Its 50 % keyframe is resolved on a probe, because the running value is interpolated
  // in Oklab and serialised so.
  const pulse = await at(root, "invalid").locator(".j3-checkbox-box").evaluate(el => {
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation = "";
    const [running] = el.getAnimations();
    running.pause();
    running.currentTime = 120;
    const middle = getComputedStyle(el).boxShadow;
    const frames = running.effect.getKeyframes().map(frame => [frame.offset, frame.boxShadow]);
    const probe = el.appendChild(document.createElement("i"));
    probe.style.boxShadow = frames.find(([offset]) => offset === 0.5)[1];
    const keyframe = getComputedStyle(probe).boxShadow;
    probe.remove();
    running.finish();
    return { name: running.animationName, duration: running.effect.getTiming().duration, easing: getComputedStyle(el).animationTimingFunction, offsets: frames.map(([offset]) => offset), middle, keyframe };
  });
  expect(pulse).toMatchObject({ name: "j3-checkbox-halo", duration: 240, easing: "ease-out", offsets: [0, 0.5, 1] });
  expect(rgba(pulse.keyframe)).toBe(V138.pulse);
  expect(pulse.middle).toMatch(/ 0px 0px 0px 4px$/);
  const reduced = await measure(at(root, "reduced"), PARTS);
  expect(reduced.box).toMatchObject({ animation: "none" });
  expect(rgba(reduced.box.shadow)).toBe(V138.halo);
  expect(await at(root, "reduced").locator(".j3-checkbox-box").evaluate(el => el.getAnimations().length)).toBe(0);
});

test("J3Checkbox focus: the 1 px ring 1 px around the row under Tab, none after a mouse press", verification({
  component: "j3checkbox", category: "keyboard",
  states: ["focus", "pressed"], variants: ["default"],
  note: "Chromium: real Tab focus against v1.38's Focus around row (html:1006, outline-offset 1px, measured on the usage specimen under Tab), and a real mouse press, after which v1.38 shows no ring (:focus-visible false). Hover and press change nothing else, as in v1.38. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const button = at(root, "journey-a").locator("button");
  await root.locator("#before").focus();
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  const focused = await measure(at(root, "journey-a"), { control: "button" });
  expect(focused.control).toMatchObject({ outline: `1px solid ${V138.focus}`, outlineOffset: "1px" });
  expect(V138.focus).toBe(await colour(root, "--color-v5-focus"));
  const rest = await measure(at(root, "rest"), PARTS);
  const target = at(root, "rest").locator("button");
  await target.hover();
  expect(await measure(at(root, "rest"), PARTS)).toEqual(rest);
  await page.mouse.down();
  const pressed = await measure(at(root, "rest"), PARTS);
  expect(pressed.control.outlineStyle).toBe("none");
  expect(pressed.box).toEqual(rest.box);
  await page.mouse.up();
  await expect(target).toBeFocused();
  expect((await measure(at(root, "rest"), { control: "button" })).control.outlineStyle).toBe("none");
  expect(await target.evaluate(el => el.matches(":focus-visible"))).toBe(false);
});

test("J3Checkbox keyboard journey: Tab skips the disabled box, Space and Enter toggle, readonly ignores them", verification({
  component: "j3checkbox", category: "keyboard",
  states: ["rest", "checked", "disabled-off", "readonly"], variants: ["default"],
  note: "Chromium keyboard: Tab and Shift+Tab from a button before the boxes to one after; Space and Enter on each box, recording update:modelValue. A mouse press toggles too. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const active = () => page.evaluate(() => document.activeElement?.closest("[data-id]")?.getAttribute("data-id") ?? document.activeElement?.id ?? "");
  await root.locator("#journey #before").focus();
  const forward = [];
  for (let step = 0; step < 4; step += 1) { await page.keyboard.press("Tab"); forward.push(await active()); }
  expect(forward).toEqual(["journey-a", "journey-b", "journey-c", "after"]);
  const backward = [];
  for (let step = 0; step < 4; step += 1) { await page.keyboard.press("Shift+Tab"); backward.push(await active()); }
  expect(backward).toEqual(["journey-c", "journey-b", "journey-a", "before"]);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(at(root, "journey-a").locator("button")).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("Enter");
  await expect(at(root, "journey-a").locator("button")).toHaveAttribute("aria-checked", "false");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await page.keyboard.press("Enter");
  await expect(at(root, "journey-b").locator("button")).toHaveAttribute("aria-checked", "false");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(at(root, "journey-c").locator("button")).toHaveAttribute("aria-checked", "false");
  await at(root, "rest").locator("button").click();
  await at(root, "disabled-off").locator("button").click({ force: true });
  await at(root, "readonly").locator("button").click();
  expect(await events(page)).toEqual(["journey-a:true", "journey-a:false", "journey-c:false", "rest:true"]);
});

test("J3Checkbox name and state: role checkbox, aria-checked true, false or mixed, the error and J3Field wiring", verification({
  component: "j3checkbox", category: "structure",
  states: ["rest", "checked", "mixed", "invalid", "disabled-off", "readonly"], variants: ["default", "in-field", "in-fieldset"],
  note: "Chromium accessibility tree through Playwright's role queries, accessible name and description: the × is hidden, so the description is the message alone. Inside a J3Field the box takes the field's id, label, description, invalid and required state; inside a disabled J3Fieldset it is disabled. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  await expect(root.getByRole("checkbox", { name: "Wrap long lines", checked: false })).toHaveCount(1);
  await expect(root.getByRole("checkbox", { name: "Wrap long lines", checked: true })).toHaveCount(1);
  await expect(at(root, "mixed").locator("button")).toHaveAttribute("aria-checked", "mixed");
  await expect(at(root, "rest").locator("button")).toHaveAttribute("aria-checked", "false");
  const invalid = at(root, "invalid").locator("button");
  await expect(invalid).toHaveAccessibleName("Accept release checklist");
  await expect(invalid).toHaveAccessibleDescription("Confirm the checklist before publishing.");
  await expect(invalid).toHaveAttribute("aria-invalid", "true");
  await expect(at(root, "invalid").getByRole("alert")).toHaveText("× Confirm the checklist before publishing.");
  await expect(at(root, "rest").locator("button")).not.toHaveAttribute("aria-invalid", /./);
  await expect(at(root, "disabled-off").locator("button")).toBeDisabled();
  await expect(at(root, "readonly").locator("button")).toHaveAttribute("aria-readonly", "true");
  const own = at(root, "field-own").locator("button");
  const ownId = await own.getAttribute("id");
  await expect(root.locator(`#field-own-wrap label[for='${ownId}']`)).toHaveCount(1);
  await expect(own).toHaveAccessibleName("Terms I accept");
  await expect(own).toHaveAccessibleDescription("Required before publishing.");
  await expect(own).toHaveAttribute("aria-required", "true");
  const bare = at(root, "field-bare").locator("button");
  await expect(bare).toHaveAccessibleName("Notify the team");
  await expect(bare).toHaveAccessibleDescription("Pick one.");
  await expect(bare).toHaveAttribute("aria-invalid", "true");
  await root.locator("#field-bare-wrap label").click();
  await expect(bare).toBeFocused();
  await expect(at(root, "fieldset").locator("button")).toBeDisabled();
  await expect(page.getByRole("group", { name: "Locked" }).getByRole("checkbox", { name: "Deploy docs" })).toBeDisabled();
});

/** A CSS system colour resolved the way the browser computes a colour. */
const system = (root, name) => root.evaluate((el, name) => {
  const probe = el.appendChild(document.createElement("i"));
  probe.style.color = name;
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}, name);

/** The element's node in Chromium's own accessibility tree (CDP), by a CSS selector. */
const axNode = async (page, selector) => {
  const cdp = await page.context().newCDPSession(page);
  const { root } = await cdp.send("DOM.getDocument", { depth: 0 });
  const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
  const { nodes } = await cdp.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false });
  await cdp.detach();
  const [node] = nodes;
  return { role: node.role?.value, name: node.name?.value, ignored: node.ignored };
};

/** The invalid box's animations and its halo over several frames: a halo that stands still reads the same each time. */
const stillness = box => box.evaluate(async el => {
  const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve(getComputedStyle(el).boxShadow)));
  const shadows = [];
  for (let step = 0; step < 6; step += 1) shadows.push(await frame());
  return { animations: el.getAnimations().length, name: getComputedStyle(el).animationName, shadows: new Set(shadows).size };
});

test("J3Checkbox invalid under the system reduced-motion setting: the halo stands still, with the default provider and with none", verification({
  component: "j3checkbox", category: "motion",
  states: ["invalid"], variants: ["reduced-motion", "no-provider"],
  note: "Chromium with Playwright's emulated prefers-reduced-motion: reduce (review R1 and A6): the invalid box inside the default J3Provider and one mounted with no provider carry no halo animation (animation-name none, getAnimations empty) and the same 2 px halo over six frames, read straight after mount. No manual screen reader claim.",
}), async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/checkbox.ts").then(() => undefined));
  const root = page.locator("#checkboxes");
  for (const box of [at(root, "invalid").locator(".j3-checkbox-box"), at(page.locator("#bare-checkboxes"), "bare-invalid").locator(".j3-checkbox-box")]) {
    expect(await stillness(box)).toEqual({ animations: 0, name: "none", shadows: 1 });
    expect(rgba(await box.evaluate(el => getComputedStyle(el).boxShadow))).toBe(V138.halo);
  }
});

test("J3Checkbox under forced colours: the box frame, the tick and the mixed bar stay visible, disabled too", verification({
  component: "j3checkbox", category: "appearance",
  states: ["rest", "checked", "mixed", "disabled-off", "disabled-on"], variants: ["forced-colors"],
  note: "Chromium with Playwright's emulated forced-colors: active (review R2): the box frame differs from the box fill, and the tick and the mixed bar differ from it, so on, off and mixed stay apart; disabled boxes keep a visible frame. No manual Windows high-contrast pass.",
}), async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  const root = await fixture(page);
  const canvas = await system(root, "Canvas");
  for (const id of ["rest", "on", "mixed", "disabled-off", "disabled-on"]) {
    const m = await measure(at(root, id), PARTS);
    expect(m.box.borders.every(border => border !== m.box.background && border !== canvas), id).toBe(true);
    if (id !== "rest" && id !== "disabled-off") {
      const stroke = await at(root, id).locator("path").evaluate(path => getComputedStyle(path).stroke);
      expect(stroke, id).not.toBe(m.box.background);
    }
  }
  expect((await measure(at(root, "rest"), PARTS)).mark).toBeNull();
});

test("J3Checkbox with no label is named by an aria-label or aria-labelledby attribute on the checkbox itself", verification({
  component: "j3checkbox", category: "structure",
  states: ["rest"], variants: ["aria-label", "aria-labelledby"],
  note: "Chromium's own accessibility tree through CDP (review A4): the attributes reach the checkbox button, not the wrapping div, so the checkbox is named; class and style stay on the root. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  expect(await axNode(page, "#named [aria-label='Select row 1']")).toMatchObject({ role: "checkbox", name: "Select row 1", ignored: false });
  expect(await axNode(page, "#named [aria-labelledby='row-2-name']")).toMatchObject({ role: "checkbox", name: "Select row 2", ignored: false });
  await expect(root.locator("#named .j3-checkbox[aria-label], #named .j3-checkbox[aria-labelledby], #named .j3-checkbox[data-id]")).toHaveCount(0);
  await expect(root.getByRole("checkbox", { name: "Select row 1" })).toHaveAttribute("data-id", "aria-label");
  await expect(at(root, "aria-label")).toHaveClass(/\brow-box\b/);
  await expect(at(root, "aria-label")).toHaveAttribute("style", "margin: 2px;");
});

test("J3Checkbox's row grows with a wrapped label and never touches the next row (A247)", verification({
  component: "j3checkbox", category: "reflow",
  states: ["rest"], variants: ["wrapped-label", "200% text"],
  note: "Chromium layout of three rows directly under each other in a 180 px column, at 100% and 200% root text. A one-line row stays 24 px, a wrapped row holds every line, and nothing sticks out of the column, not even a word longer than its line at 200%.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const scale of ["100%", "200%"]) {
    await page.evaluate(size => { document.documentElement.style.fontSize = size; }, scale);
    const rows = await root.locator("#rows button").evaluateAll(controls => controls.map(control => {
      const label = control.querySelector(".j3-checkbox-label");
      const box = control.getBoundingClientRect();
      const text = label.getBoundingClientRect();
      const style = getComputedStyle(label);
      const lineHeight = parseFloat(style.lineHeight);
      const halfLeading = (lineHeight - parseFloat(style.fontSize)) / 2;
      return {
        height: box.height, lineHeight, lines: Math.round(text.height / lineHeight),
        offCentre: Math.abs((text.top + text.bottom - box.top - box.bottom) / 2),
        textTop: text.top + halfLeading, textBottom: text.bottom - halfLeading,
        fits: Math.max(box.right, text.right) <= control.closest("#rows").getBoundingClientRect().right + 0.5 && label.scrollWidth <= label.clientWidth + 1,
      };
    }));
    expect(rows).toHaveLength(3);
    expect(rows[0], scale).toMatchObject({ lines: 1, height: 24 });
    expect(rows[2], scale).toMatchObject({ lines: 1, height: 24 });
    expect(rows[1].lines, scale).toBeGreaterThan(1);
    for (const row of rows) {
      const expected = Math.max(24, row.lines * row.lineHeight - Math.max(0, row.lineHeight - 24));
      expect(Math.abs(row.height - expected), scale).toBeLessThanOrEqual(0.5);
      expect(row.offCentre, scale).toBeLessThanOrEqual(0.5);
      expect(row.fits, scale).toBe(true);
    }
    for (let i = 0; i < rows.length - 1; i++) expect(rows[i].textBottom, scale).toBeLessThanOrEqual(rows[i + 1].textTop + 0.5);
  }
});
