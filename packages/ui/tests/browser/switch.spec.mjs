import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38's final computed values for J3Switch, measured in Chromium (Playwright's bundled build) from
// design/docs-site-v1.38.html at 1440 x 900 with the real fonts: route #j3switch, the States card's On (Enabled), Off
// (Paused), Disabled (38%) (Locked) and Busy (Syncing) specimens, each read at rest, the Off specimen also under a real
// pointer (hover, press and click) and a real Tab, the Busy one also under reduced motion, then each moved out of the
// docs containers into a plain block at the end of the body (A15) to read the line height its own context gives.
// getComputedStyle and getBoundingClientRect relative to the component's own box. Pinned here, so a changed token or
// rule fails.
const V138 = {
  text: "rgb(233, 148, 153)", // v5 text: the label and the off thumb
  control: "rgb(200, 26, 26)", // v5 control: the track frame
  canvas: "rgb(0, 0, 0)", // v5 canvas: the off track
  primary: "rgb(125, 19, 16)", // v5 primary: the on track
  bright: "rgb(255, 162, 167)", // v5 bright: the on thumb
  heading: "rgb(244, 238, 238)", // v5 heading: the busy ring's turning top
  focus: "rgb(229, 57, 53)", // v5 focus
  clear: "rgba(0, 0, 0, 0)",
  ease: "cubic-bezier(0.2, 0, 0, 1)", // v5 motion ease
};
// v5 busy-ring (D-085): the three quiet sides of the busy ring (html:1041).
const BUSY_RING = "rgb(42, 20, 20)";

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/switch.ts").then(() => undefined));
  const root = page.locator("#switches");
  await expect(root.locator("[data-id='on']")).toBeVisible();
  return root;
};

const at = (root, id) => root.locator(`[data-id='${id}']`);
const events = page => page.evaluate(() => [...window.switchEvents]);

/** A colour token resolved the way the browser computes a colour. */
const colour = (root, name) => root.evaluate((el, name) => {
  const probe = el.appendChild(document.createElement("i"));
  probe.style.color = `var(${name})`;
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}, name);

/** Each listed part's position relative to the component's own box and its untransformed size, with the compared values. */
const measure = (component, parts) => component.evaluate((root, parts) => {
  const origin = root.getBoundingClientRect();
  const read = el => {
    if (!el) return null;
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    return {
      x: box.x - origin.x, y: box.y - origin.y, width: el.offsetWidth, height: el.offsetHeight,
      display: style.display, gap: style.columnGap, align: style.alignItems, justify: style.justifyContent, padding: style.padding,
      minHeight: style.minHeight, color: style.color, opacity: style.opacity, fontSize: style.fontSize, lineHeight: style.lineHeight,
      fontWeight: style.fontWeight, whiteSpace: style.whiteSpace, radius: style.borderTopLeftRadius,
      border: `${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor}`,
      borders: [style.borderTopColor, style.borderRightColor, style.borderBottomColor, style.borderLeftColor],
      background: style.backgroundColor, cursor: style.cursor, translate: style.translate, transition: style.transition,
      outline: `${style.outlineWidth} ${style.outlineStyle} ${style.outlineColor}`, outlineStyle: style.outlineStyle, outlineOffset: style.outlineOffset,
      animation: style.animationName, duration: style.animationDuration, timing: style.animationTimingFunction, iterations: style.animationIterationCount,
    };
  };
  return Object.fromEntries(Object.entries(parts).map(([name, selector]) => [name, read(selector ? root.querySelector(selector) : root)]));
}, parts);

const PARTS = { root: "", track: ".j3-switch-track", thumb: ".j3-switch-thumb", label: ".j3-switch-label" };
const TRACK_MOTION = `background-color 0.14s ${V138.ease}, border-color 0.14s ${V138.ease}`;
const THUMB_MOTION = `translate 0.14s ${V138.ease}, background-color 0.14s ${V138.ease}`;

test("J3Switch On and Off: the v1.38 row, pill and thumb, no On or Off word", verification({
  component: "j3switch", category: "appearance",
  states: ["on", "off"], variants: ["default"],
  note: "Chromium computed style and layout against the measured v1.38 values (inventory row 16, On and Off; field.choices: a pill, no On/Off text). Text widths depend on the installed mono face and are not compared. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const off = await measure(at(root, "off"), PARTS);
  expect(off.root).toMatchObject({ display: "flex", align: "center", justify: "start", gap: "8px", padding: "0px 2px", height: 24, minHeight: "24px", border: `0px none ${V138.text}`, background: V138.clear, color: V138.text, opacity: "1", fontSize: "11.5px", lineHeight: "18px", fontWeight: "400", whiteSpace: "normal", cursor: "pointer" });
  expect(off.track).toMatchObject({ x: 2, y: 4, width: 30, height: 16, display: "flex", align: "center", padding: "2px", border: `1px solid ${V138.control}`, radius: "999px", background: V138.canvas, transition: TRACK_MOTION, fontSize: "12px" });
  expect(off.track.borders).toEqual(Array(4).fill(V138.control));
  expect(off.thumb).toMatchObject({ x: 5, y: 7, width: 10, height: 10, radius: "50%", background: V138.text, translate: "none", transition: THUMB_MOTION, animation: "none" });
  expect(off.label).toMatchObject({ x: 40, y: 3, height: 18, fontSize: "11.5px", lineHeight: "18px", color: V138.text });
  await at(root, "on").evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(animation => animation.finished)));
  const on = await measure(at(root, "on"), PARTS);
  expect(on.track).toMatchObject({ x: 2, y: 4, width: 30, height: 16, border: `1px solid ${V138.control}`, background: V138.primary });
  expect(on.thumb).toMatchObject({ x: 19, y: 7, width: 10, height: 10, background: V138.bright, translate: "14px" });
  await expect(at(root, "on")).toHaveText("Enabled");
  await expect(at(root, "off")).toHaveText("Paused");
  for (const [value, name] of [[V138.text, "--color-v5-text"], [V138.control, "--color-v5-control"], [V138.canvas, "--color-v5-canvas"], [V138.primary, "--color-v5-primary"], [V138.bright, "--color-v5-bright"]]) {
    expect(value).toBe(await colour(root, name));
  }
});

test("J3Switch Disabled (38%) and Busy: the faded row unchanged under the pointer, and the turning ring that stands still under reduced motion", verification({
  component: "j3switch", category: "appearance",
  states: ["disabled", "disabled-hover", "busy"], variants: ["default", "reduced-motion"],
  note: "Chromium computed style against the measured v1.38 values (inventory row 16, Disabled (38%) and Busy; A18 B2: no hover change when disabled). The busy ring's quiet sides are v5 busy-ring (D-085). Under a provider with motion reduce the ring does not turn, as v1.38 under prefers-reduced-motion. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  await page.mouse.move(0, 0);
  const disabled = await measure(at(root, "disabled"), PARTS);
  expect(disabled.root).toMatchObject({ opacity: "0.38", cursor: "not-allowed", background: V138.clear, padding: "0px 2px", border: `0px none ${V138.text}` });
  expect(disabled.track).toMatchObject({ border: `1px solid ${V138.control}`, background: V138.primary });
  expect(disabled.thumb).toMatchObject({ background: V138.bright, translate: "14px" });
  await at(root, "disabled").hover({ force: true });
  expect(await measure(at(root, "disabled"), PARTS)).toEqual(disabled);
  const busy = await measure(at(root, "busy"), PARTS);
  expect(busy.root).toMatchObject({ opacity: "1", cursor: "pointer" });
  expect(busy.track).toMatchObject({ background: V138.primary });
  expect(busy.thumb).toMatchObject({ width: 10, height: 10, background: V138.clear, translate: "14px", animation: "j3-switch-turn", duration: "0.65s", timing: "linear", iterations: "infinite" });
  expect(busy.thumb.borders).toEqual([V138.heading, BUSY_RING, BUSY_RING, BUSY_RING]);
  expect(BUSY_RING).toBe(await colour(root, "--color-v5-busy-ring"));
  expect(V138.heading).toBe(await colour(root, "--color-v5-heading"));
  const reduced = await measure(at(root, "reduced"), PARTS);
  expect(reduced.thumb).toMatchObject({ animation: "none", background: V138.clear, translate: "14px" });
  expect(reduced.thumb.borders).toEqual([V138.heading, BUSY_RING, BUSY_RING, BUSY_RING]);
});

test("J3Switch focus: the 1 px ring 2 px outside under Tab, none after a mouse press; hover and press change nothing", verification({
  component: "j3switch", category: "keyboard",
  states: ["focus", "hover", "pressed"], variants: ["default"],
  note: "Chromium: real Tab focus against v1.38's measured ring on the Off specimen (html:3453, outline-offset 2px !important), and a real mouse press, after which v1.38 shows no ring (:focus-visible false). v1.38's hover and press change nothing measured. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  await root.locator("#journey #before").focus();
  await page.keyboard.press("Tab");
  await expect(at(root, "journey-a")).toBeFocused();
  const focused = await measure(at(root, "journey-a"), { root: "" });
  expect(focused.root).toMatchObject({ outline: `1px solid ${V138.focus}`, outlineOffset: "2px" });
  expect(V138.focus).toBe(await colour(root, "--color-v5-focus"));
  const rest = await measure(at(root, "off"), PARTS);
  await at(root, "off").hover();
  expect(await measure(at(root, "off"), PARTS)).toEqual(rest);
  await page.mouse.down();
  expect(await measure(at(root, "off"), PARTS)).toEqual(rest);
  await page.mouse.up();
  await expect(at(root, "off")).toBeFocused();
  expect(await at(root, "off").evaluate(el => el.matches(":focus-visible"))).toBe(false);
  expect((await measure(at(root, "off"), { root: "" })).root.outlineStyle).toBe("none");
});

test("J3Switch keyboard journey: Tab skips the disabled switch, Space and Enter toggle, busy ignores presses", verification({
  component: "j3switch", category: "keyboard",
  states: ["on", "off", "disabled", "busy"], variants: ["default"],
  note: "Chromium keyboard: Tab and Shift+Tab from a button before the switches to one after; Space and Enter on each, recording update:modelValue; a mouse press toggles too, a busy or disabled one does not. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const active = () => page.evaluate(() => document.activeElement?.getAttribute("data-id") ?? document.activeElement?.id ?? "");
  await root.locator("#journey #before").focus();
  const forward = [];
  for (let step = 0; step < 3; step += 1) { await page.keyboard.press("Tab"); forward.push(await active()); }
  expect(forward).toEqual(["journey-a", "journey-b", "after"]);
  const backward = [];
  for (let step = 0; step < 3; step += 1) { await page.keyboard.press("Shift+Tab"); backward.push(await active()); }
  expect(backward).toEqual(["journey-b", "journey-a", "before"]);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(at(root, "journey-a")).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("Enter");
  await expect(at(root, "journey-a")).toHaveAttribute("aria-checked", "false");
  await at(root, "off").click();
  await at(root, "busy").click();
  await at(root, "busy").press("Space");
  await at(root, "disabled").click({ force: true });
  expect(await events(page)).toEqual(["journey-a:true", "journey-a:false", "off:true"]);
});

test("J3Switch name and state: role switch, aria-checked, aria-busy and J3Field wiring", verification({
  component: "j3switch", category: "structure",
  states: ["on", "off", "disabled", "busy"], variants: ["default", "in-field", "in-fieldset"],
  note: "Chromium accessibility tree through Playwright's role queries, accessible name and description. Inside a J3Field the switch takes the field's id, label and help; inside a disabled J3Fieldset it is disabled. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  await expect(root.getByRole("switch", { name: "Enabled", checked: true })).toHaveCount(1);
  await expect(root.getByRole("switch", { name: "Paused", checked: false })).toHaveCount(1);
  await expect(at(root, "off")).toHaveAttribute("aria-checked", "false");
  await expect(at(root, "busy")).toHaveAttribute("aria-busy", "true");
  await expect(at(root, "on")).not.toHaveAttribute("aria-busy", /./);
  await expect(at(root, "disabled")).toHaveAccessibleName("Locked");
  await expect(at(root, "disabled")).toBeDisabled();
  const field = at(root, "field");
  const id = await field.getAttribute("id");
  await expect(root.locator(`#field-wrap label[for='${id}']`)).toHaveCount(1);
  await expect(field).toHaveAccessibleName("Auto-save");
  await expect(field).toHaveAccessibleDescription("Saves every change.");
  await root.locator("#field-wrap label").click();
  await expect(field).toBeFocused();
  await expect(field).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("group", { name: "Locked" }).getByRole("switch", { name: "Strict dark-only check" })).toBeDisabled();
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
  const property = name => node.properties?.find(entry => entry.name === name)?.value.value;
  return { role: node.role?.value, name: node.name?.value, ignored: node.ignored, live: property("live"), busy: Boolean(property("busy")) };
};

/** The busy thumb's animations and its transform over several frames: a ring that stands still reads the same each time. */
const stillness = thumb => thumb.evaluate(async el => {
  const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve(getComputedStyle(el).transform)));
  const transforms = [];
  for (let step = 0; step < 6; step += 1) transforms.push(await frame());
  return { animations: el.getAnimations().length, name: getComputedStyle(el).animationName, transforms: [...new Set(transforms)] };
});

test("J3Switch busy under the system reduced-motion setting: the ring stands still, with the default provider and with none", verification({
  component: "j3switch", category: "motion",
  states: ["busy"], variants: ["reduced-motion", "no-provider"],
  note: "Chromium with Playwright's emulated prefers-reduced-motion: reduce (review R1 and A6): the busy thumb inside the default J3Provider and one mounted with no provider have no animation (getAnimations) and the same transform over six frames. No manual screen reader claim.",
}), async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const root = await fixture(page);
  for (const thumb of [at(root, "busy").locator(".j3-switch-thumb"), page.locator("#bare-switches [data-id='bare-busy'] .j3-switch-thumb")]) {
    expect(await stillness(thumb)).toEqual({ animations: 0, name: "none", transforms: ["none"] });
  }
});

test("J3Switch toggled under the system reduced-motion setting: the thumb and track change at once, with the default provider and with none", verification({
  component: "j3switch", category: "motion",
  states: ["off", "on"], variants: ["reduced-motion", "no-provider"],
  note: "Chromium with Playwright's emulated prefers-reduced-motion (review a10.1): the longest computed transition of the row, track and thumb is at most 0.01 ms under reduce, and a click puts the thumb at its end on the next frame, inside the default J3Provider and with no provider; the same standalone switch tweens for 140 ms without the setting. No manual screen reader claim.",
}), async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const root = await fixture(page);
  const longest = toggle => toggle.evaluate(el => Math.max(...[el, ...el.querySelectorAll(".j3-switch-track, .j3-switch-thumb")]
    .flatMap(part => getComputedStyle(part).transitionDuration.split(",").map(value => Number.parseFloat(value) * 1000))));
  const bare = page.locator("#bare-switches [data-id='bare-off']");
  expect(await longest(bare)).toBe(140);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const toggle of [at(root, "off"), bare]) {
    expect(await longest(toggle)).toBeLessThanOrEqual(0.01);
    expect(await toggle.evaluate(async el => {
      el.click();
      for (let frame = 0; frame < 2; frame += 1) await new Promise(resolve => requestAnimationFrame(resolve));
      return { checked: el.getAttribute("aria-checked"), translate: getComputedStyle(el.querySelector(".j3-switch-thumb")).translate };
    })).toEqual({ checked: "true", translate: "14px" });
  }
});

test("J3Switch under forced colours: on and off differ in the thumb's place and in system colours, busy and disabled stay visible", verification({
  component: "j3switch", category: "appearance",
  states: ["on", "off", "disabled", "busy"], variants: ["forced-colors"],
  note: "Chromium with Playwright's emulated forced-colors: active (review R2): the thumb and the on track use system colours only, so the thumb never sinks into its track; on and off differ in the thumb's place and colours; a disabled switch draws in GrayText at full strength and a busy ring keeps a visible side. No manual Windows high-contrast pass.",
}), async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  const root = await fixture(page);
  await root.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).filter(animation => animation.effect.getTiming().iterations !== Infinity).map(animation => animation.finished)));
  const [canvas, canvasText, highlight, highlightText, grayText] = await Promise.all(["Canvas", "CanvasText", "Highlight", "HighlightText", "GrayText"].map(name => system(root, name)));
  const off = await measure(at(root, "off"), PARTS);
  const on = await measure(at(root, "on"), PARTS);
  expect(on.thumb.x - off.thumb.x).toBe(14);
  expect(off.track).toMatchObject({ background: canvas, border: `1px solid ${canvasText}` });
  expect(off.thumb).toMatchObject({ background: canvasText });
  expect(on.track).toMatchObject({ background: highlight, border: `1px solid ${highlight}` });
  expect(on.thumb).toMatchObject({ background: highlightText });
  expect(on.track.background).not.toBe(off.track.background);
  expect(on.thumb.background).not.toBe(off.thumb.background);
  for (const id of ["disabled", "journey-off"]) {
    const disabled = await measure(at(root, id), PARTS);
    expect(disabled.root.opacity).toBe("1");
    expect(disabled.track.border).toBe(`1px solid ${grayText}`);
    expect(disabled.thumb.background).not.toBe(disabled.track.background);
  }
  const disabledOn = await measure(at(root, "disabled"), PARTS);
  expect(disabledOn.track.background).toBe(grayText);
  expect(disabledOn.thumb.background).toBe(canvas);
  const busy = await measure(at(root, "busy"), PARTS);
  expect(busy.thumb.borders.slice(1)).toEqual(Array(3).fill(highlightText));
  expect(busy.thumb.borders[1]).not.toBe(busy.track.background);
});

test("J3Switch loading is aria-busy on the one switch button and keeps its name; it adds no element (#219 review a4 F1)", verification({
  component: "j3switch", category: "structure",
  states: ["busy", "on"], variants: ["default"],
  note: "Chromium's own accessibility tree through CDP: a loading switch is a switch named by its label with busy true, and the button is the component's only element, so v-show and refs reach it. The spoken busy word is in busy-switch.spec.mjs (#236). No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const busy = at(root, "busy");
  // #states mounts four switches (on, off, disabled, busy): one element each.
  await expect(root.locator("#states > *")).toHaveCount(4);
  expect(await axNode(page, "[data-id='busy']")).toMatchObject({ role: "switch", name: "Syncing", busy: true });
  await page.evaluate(() => window.setSwitchLoading("busy", false));
  await expect(busy).not.toHaveAttribute("aria-busy", /./);
  expect(await axNode(page, "[data-id='busy']")).toMatchObject({ role: "switch", name: "Syncing", busy: false });
});

test("J3Switch's label wraps where it does not fit and never touches the next row (A247, A250)", verification({
  component: "j3switch", category: "reflow",
  states: ["off"], variants: ["wrapped-label", "200% text"],
  note: "Chromium layout of three rows directly under each other in a 180 px column, at 100% and 200% root text. A one-line row stays 24 px, a wrapped row holds every line, and nothing sticks out of the column, not even a word longer than its line at 200%.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const scale of ["100%", "200%"]) {
    await page.evaluate(size => { document.documentElement.style.fontSize = size; }, scale);
    const rows = await root.locator("#rows > button").evaluateAll(controls => controls.map(control => {
      const label = control.querySelector(".j3-switch-label");
      const box = control.getBoundingClientRect();
      const text = label.getBoundingClientRect();
      const style = getComputedStyle(label);
      const lineHeight = parseFloat(style.lineHeight);
      const halfLeading = (lineHeight - parseFloat(style.fontSize)) / 2;
      return {
        height: box.height, lineHeight, lines: Math.round(text.height / lineHeight),
        offCentre: Math.abs((text.top + text.bottom - box.top - box.bottom) / 2),
        textTop: text.top + halfLeading, textBottom: text.bottom - halfLeading,
        track: control.querySelector(".j3-switch-track").getBoundingClientRect().width,
        fits: Math.max(box.right, text.right) <= control.parentElement.getBoundingClientRect().right + 0.5 && label.scrollWidth <= label.clientWidth + 1,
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
      expect(row, scale).toMatchObject({ track: 30, fits: true });
    }
    for (let i = 0; i < rows.length - 1; i++) expect(rows[i].textBottom, scale).toBeLessThanOrEqual(rows[i + 1].textTop + 0.5);
  }
});
