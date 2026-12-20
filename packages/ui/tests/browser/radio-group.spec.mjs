import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38's final computed values for J3RadioGroup, measured in Chromium (Playwright's bundled build) from
// design/docs-site-v1.38.html at 1440 x 900 with the real fonts: route #j3radiogroup, the usage specimen (Sort order:
// Newest first chosen, Oldest first, Manual order (locked) disabled, with its help) and the States card's "Focus outline
// around the row" and "Error state" specimens, each read at rest, under a real pointer (hover, press and click) and
// under a real Tab and arrow keys. getComputedStyle and getBoundingClientRect relative to the group's own box. The held
// focus copy's ring (.state-render.hold-focus) is page simulation (A15) and was not read; the live ring under Tab was.
// v1.38's group line height (18 px) is the component's own rule, not inherited from the docs prose. Pinned here, so a
// changed token or rule fails.
const V138 = {
  text: "rgb(233, 148, 153)", // v5 text: the group and the row labels
  muted: "rgb(212, 134, 139)", // v5 muted: the legend
  subtle: "rgb(189, 120, 125)", // v5 subtle: the help
  control: "rgb(200, 26, 26)", // v5 control: the mark frame and the dot
  canvas: "rgb(0, 0, 0)", // v5 canvas: the mark fill
  danger: "rgb(240, 113, 120)", // v5 danger: the invalid legend and error line
  active: "rgb(229, 57, 53)", // v5 active: the invalid mark frame
  disabledBorder: "rgb(42, 26, 26)", // v5 disabled border
  focus: "rgb(229, 57, 53)", // v5 focus
  clear: "rgba(0, 0, 0, 0)",
};

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/radio-group.ts").then(() => undefined));
  const root = page.locator("#radios");
  await expect(root.locator("[data-id='usage'] button").first()).toBeVisible();
  // The chosen dot grows in on mount; the resting values are read after it ends.
  await root.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(animation => animation.finished)));
  return root;
};

const group = (root, id) => root.locator(`.j3-radio-group:has(> [data-id='${id}'])`);
const events = page => page.evaluate(() => [...window.radioEvents]);

/** A colour token resolved the way the browser computes a colour. */
const colour = (root, name) => root.evaluate((el, name) => {
  const probe = el.appendChild(document.createElement("i"));
  probe.style.color = `var(${name})`;
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}, name);

/** Each listed part's box relative to the group's own box, with the computed values the tests compare. */
const measure = (component, parts) => component.evaluate((root, parts) => {
  const origin = root.getBoundingClientRect();
  const read = (el, pseudo) => {
    if (!el) return null;
    const style = getComputedStyle(el, pseudo);
    const box = el.getBoundingClientRect();
    return {
      x: box.x - origin.x, y: box.y - origin.y, width: pseudo ? style.width : box.width, height: pseudo ? style.height : box.height,
      display: style.display, direction: style.flexDirection, gap: style.columnGap, align: style.alignItems, padding: style.padding,
      margin: style.margin, minHeight: style.minHeight, color: style.color, opacity: style.opacity, fontSize: style.fontSize,
      lineHeight: style.lineHeight, fontWeight: style.fontWeight, content: style.content,
      border: `${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor}`,
      borders: [style.borderTopColor, style.borderRightColor, style.borderBottomColor, style.borderLeftColor],
      radius: style.borderTopLeftRadius, background: style.backgroundColor, cursor: style.cursor,
      outline: `${style.outlineWidth} ${style.outlineStyle} ${style.outlineColor}`, outlineStyle: style.outlineStyle, outlineOffset: style.outlineOffset,
    };
  };
  return Object.fromEntries(Object.entries(parts).map(([name, selector]) => {
    const [path, pseudo] = selector.split("::");
    return [name, read(path ? root.querySelector(path) : root, pseudo ? `::${pseudo}` : undefined)];
  }));
}, parts);

const PARTS = {
  root: "", legend: "legend", list: "[role=radiogroup]", help: ".j3-radio-group-help",
  row: "button:nth-child(1)", mark: "button:nth-child(1) > .j3-radio-mark", dot: "button:nth-child(1) > .j3-radio-mark::after",
  row2: "button:nth-child(2)", mark2: "button:nth-child(2) > .j3-radio-mark",
  row3: "button:nth-child(3)", mark3: "button:nth-child(3) > .j3-radio-mark",
};

test("J3RadioGroup rest: the v1.38 legend, rows, marks, chosen dot and help", verification({
  component: "j3radiogroup", category: "appearance",
  states: ["rest", "chosen", "unchosen", "disabled-option", "help"], variants: ["vertical", "horizontal"],
  note: "Chromium computed style and layout against the measured v1.38 values (inventory row 15; field.look, field.choices), on the usage specimen's options. Text widths depend on the installed mono face and are not compared. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const m = await measure(group(root, "usage"), PARTS);
  expect(m.root).toMatchObject({ display: "flex", direction: "column", color: V138.text, fontSize: "13px", lineHeight: "18px", fontWeight: "400", padding: "0px", border: `0px none ${V138.text}` });
  expect(m.legend).toMatchObject({ x: 0, y: 0, height: 18, margin: "0px 0px 4px", color: V138.muted, fontSize: "12px", lineHeight: "18px" });
  expect(m.list).toMatchObject({ x: 0, y: 22, height: 72, display: "flex", direction: "column" });
  for (const row of [m.row, m.row2, m.row3]) {
    expect(row).toMatchObject({ x: 0, height: 24, minHeight: "24px", display: "flex", align: "center", gap: "8px", padding: "0px 4px 0px 0px", background: V138.clear, color: V138.text, fontSize: "12px", lineHeight: "18px", outlineStyle: "none" });
  }
  expect([m.row.cursor, m.row2.cursor, m.row.opacity, m.row2.opacity]).toEqual(["pointer", "pointer", "1", "1"]);
  expect([m.row.y, m.row2.y, m.row3.y]).toEqual([22, 46, 70]);
  expect(m.mark).toMatchObject({ x: 0, y: 26, width: 16, height: 16, border: `2px solid ${V138.control}`, radius: "50%", background: V138.canvas });
  expect(m.dot).toMatchObject({ width: "8px", height: "8px", content: '""', radius: "50%", background: V138.control });
  expect(m.mark2).toMatchObject({ x: 0, y: 50, width: 16, height: 16, border: `1px solid ${V138.control}`, radius: "50%", background: V138.canvas });
  expect(m.mark2.borders).toEqual(Array(4).fill(V138.control));
  // The disabled option: 38 %, a disabled-border frame and no fill.
  expect(m.row3).toMatchObject({ opacity: "0.38", cursor: "not-allowed" });
  expect(m.mark3).toMatchObject({ border: `1px solid ${V138.disabledBorder}`, background: V138.clear });
  expect(m.help).toMatchObject({ x: 0, y: 98, height: 16, display: "block", margin: "4px 0px 0px", color: V138.subtle, fontSize: "11px", lineHeight: "16px" });
  // Horizontal: one row of options 16 px apart.
  const row = await measure(group(root, "row"), PARTS);
  expect(row.list).toMatchObject({ direction: "row", gap: "16px", height: 24 });
  expect(row.row2.x).toBe(row.row.width + 16);
  for (const [value, name] of [[V138.text, "--color-v5-text"], [V138.muted, "--color-v5-muted"], [V138.subtle, "--color-v5-subtle"], [V138.control, "--color-v5-control"], [V138.canvas, "--color-v5-canvas"], [V138.disabledBorder, "--color-v5-disabled-border"]]) {
    expect(value).toBe(await colour(root, name));
  }
});

test("J3RadioGroup Error state: the danger legend and line and the active frames", verification({
  component: "j3radiogroup", category: "appearance",
  states: ["invalid"], variants: ["default"],
  note: "Chromium computed style against the measured v1.38 values (inventory row 15, Error state: two options, none chosen). The × is hidden from assistive technology. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const m = await measure(group(root, "error"), PARTS);
  expect(m.legend).toMatchObject({ color: V138.danger, fontSize: "12px", lineHeight: "18px" });
  for (const mark of [m.mark, m.mark2]) {
    expect(mark).toMatchObject({ width: 16, height: 16, border: `1px solid ${V138.active}`, background: V138.canvas });
    expect(mark.borders).toEqual(Array(4).fill(V138.active));
  }
  expect(m.row).toMatchObject({ color: V138.text });
  expect(m.help).toMatchObject({ x: 0, y: 74, height: 16, margin: "4px 0px 0px", color: V138.danger, fontSize: "11px", lineHeight: "16px" });
  await expect(group(root, "error").locator(".j3-radio-group-help")).toHaveText("× Choose when to publish.");
  for (const [value, name] of [[V138.danger, "--color-v5-danger"], [V138.active, "--color-v5-active"]]) expect(value).toBe(await colour(root, name));
});

test("J3RadioGroup hover and press: no change on an enabled row, as v1.38 draws it, and none on a disabled one (A18 B2)", verification({
  component: "j3radiogroup", category: "appearance",
  states: ["hover", "pressed", "disabled-hover"], variants: ["default"],
  note: "Chromium: a real pointer over and held down on an unchosen enabled row and over the disabled row of the usage specimen; the computed values of every part equal the resting ones (v1.38 html:983 and :1016 cancel to no hover change; A18 B2 for disabled). No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const usage = group(root, "usage");
  await page.mouse.move(0, 0);
  const resting = await measure(usage, PARTS);
  await usage.locator("button").nth(1).hover();
  expect(await measure(usage, PARTS)).toEqual(resting);
  await page.mouse.down();
  const pressed = await measure(usage, PARTS);
  await page.mouse.up();
  await page.mouse.move(0, 0);
  expect({ ...pressed, row2: { ...pressed.row2, outline: resting.row2.outline, outlineStyle: "none" } }).toEqual(resting);
  expect(pressed.row2.outlineStyle).toBe("none");
  await usage.locator("button").nth(2).hover({ force: true });
  expect(await measure(usage, PARTS)).toMatchObject({ row3: resting.row3, mark3: resting.mark3 });
});

test("J3RadioGroup focus: the 1 px ring 1 px around the whole chosen row under Tab, never after a mouse press", verification({
  component: "j3radiogroup", category: "keyboard",
  states: ["focus-visible", "mouse-press"], variants: ["default"],
  note: "Chromium: Tab from the button before the group focuses its chosen row, which computes a 1 px solid #e53935 outline at a 1 px offset (v1.38 html:1480, measured under a real Tab); a mouse press on a row chooses it and leaves no ring (v1.38: no :focus-visible after a click). No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  await root.locator("#before").focus();
  await page.keyboard.press("Tab");
  const chosen = group(root, "journey").locator("button").nth(2);
  await expect(chosen).toBeFocused();
  const ring = await measure(group(root, "journey"), { row: "button:nth-child(3)" });
  expect(ring.row).toMatchObject({ outline: `1px solid ${V138.focus}`, outlineOffset: "1px" });
  await page.mouse.click(...await chosen.boundingBox().then(box => [box.x + 4, box.y + 12]));
  await group(root, "focus").locator("button").nth(1).click();
  const clicked = group(root, "focus").locator("button").nth(1);
  await expect(clicked).toBeFocused();
  expect(await clicked.evaluate(el => [el.matches(":focus-visible"), getComputedStyle(el).outlineStyle])).toEqual([false, "none"]);
  expect(await events(page)).toContain("focus:Another option");
});

test("J3RadioGroup keyboard journey: one tab stop, arrows choose and skip the disabled row, Tab leaves", verification({
  component: "j3radiogroup", category: "keyboard",
  states: ["focus-visible", "chosen"], variants: ["default"],
  note: "Chromium, real keys: Tab enters at the chosen row; ArrowDown and ArrowRight choose and focus the next enabled row, skipping the disabled one, wrapping at the end; ArrowUp and ArrowLeft go back; Home and End go to the ends; Tab and Shift+Tab leave the group as one stop. A disabled group is never a stop. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const rows = group(root, "journey").locator("button");
  await root.locator("#before").focus();
  await page.keyboard.press("Tab");
  await expect(rows.nth(2)).toBeFocused();
  expect(await rows.evaluateAll(list => list.map(row => row.tabIndex))).toEqual([-1, -1, 0, -1]);
  await page.keyboard.press("ArrowDown");
  await expect(rows.nth(3)).toBeFocused();
  await expect(rows.nth(3)).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("ArrowRight");
  await expect(rows.nth(0)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(rows.nth(2)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(rows.nth(0)).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(rows.nth(3)).toBeFocused();
  await page.keyboard.press("Home");
  await expect(rows.nth(0)).toBeFocused();
  await page.keyboard.press("End");
  await expect(rows.nth(3)).toBeFocused();
  expect(await events(page)).toEqual(["journey:Manual", "journey:Newest first", "journey:Oldest first", "journey:Newest first", "journey:Manual", "journey:Newest first", "journey:Manual"]);
  await page.keyboard.press("Tab");
  await expect(root.locator("#after")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(rows.nth(3)).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(root.locator("#before")).toBeFocused();
  // A disabled group and one in a disabled fieldset are skipped entirely.
  const disabled = await page.evaluate(() => [...document.querySelectorAll("[data-id='disabled'] button, [data-id='fieldset'] button")].map(row => row.matches(":disabled")));
  expect(disabled).toEqual([true, true, true, true]);
});

test("J3RadioGroup names and states: radiogroup named by its legend or field label, radios with aria-checked, invalid and required", verification({
  component: "j3radiogroup", category: "structure",
  states: ["chosen", "invalid", "required", "disabled"], variants: ["standalone", "in-field"],
  note: "Chromium accessibility tree through Playwright role queries: the radiogroup's accessible name is its legend, or the J3Field's label inside a field, with the field's help as its description; each radio is named by its text and reports checked; the error state sets aria-invalid and the field's required sets aria-required. v1.38 sets no aria-busy or aria-pressed on either. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const sort = root.getByRole("radiogroup", { name: "Sort order" });
  await expect(sort).toHaveAccessibleDescription("Arrow keys move and choose. Tab leaves the group.");
  await expect(sort.getByRole("radio", { name: "Newest first", checked: true })).toHaveCount(1);
  await expect(sort.getByRole("radio", { name: "Oldest first", checked: false })).toHaveCount(1);
  await expect(sort.getByRole("radio", { name: "Manual order (locked)" })).toBeDisabled();
  const error = root.getByRole("radiogroup", { name: "Error state" });
  await expect(error).toHaveAttribute("aria-invalid", "true");
  await expect(error).toHaveAccessibleDescription("Choose when to publish.");
  const field = root.getByRole("radiogroup", { name: "Publish" });
  await expect(field).toHaveAccessibleDescription("Choose one.");
  await expect(field).toHaveAttribute("aria-required", "true");
  await expect(root.locator("[aria-busy], [aria-pressed]")).toHaveCount(0);
  await field.getByRole("radio", { name: "Schedule for later" }).click();
  await expect(field.getByRole("radio", { name: "Schedule for later" })).toHaveAttribute("aria-checked", "true");
});

test("J3RadioGroup row height stays 24 px at text scale 0.8, 1 and 2 for enabled and disabled rows (A68, A69)", verification({
  component: "j3radiogroup", category: "appearance",
  states: ["chosen", "unchosen", "disabled-option", "disabled"], variants: ["text-scale-0.8", "text-scale-1", "text-scale-2"],
  note: "Chromium computed height and bounding-box height at root font-size 12.8 px (0.8x), 16 px (1x) and 32 px (2x), matching v1.38 .j3-rad 24 px single-line rows (html:716, :720, :1463; A68/A69) and wrapped growth of 24 + (lines - 1) * line-height when line-height exceeds 24 px (or max(24, lines * line-height) when at most 24 px). Checks enabled and disabled rows in the usage and disabled specimens. No manual zoom or screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const wide = (page.viewportSize()?.width ?? 1280) >= 1024;
  for (const scale of [0.8, 1, 2]) {
    await page.evaluate(size => { document.documentElement.style.fontSize = `${size}px`; }, 16 * scale);
    const rows = await root.locator("[data-id='usage'] button.j3-radio, [data-id='disabled'] button.j3-radio").evaluateAll(buttons =>
      buttons.map(button => {
        const box = button.getBoundingClientRect();
        const label = button.querySelector(".j3-radio-label");
        const labelBox = label.getBoundingClientRect();
        const lineHeight = parseFloat(getComputedStyle(button).lineHeight);
        return {
          disabled: button.disabled,
          boxHeight: box.height,
          computedHeight: getComputedStyle(button).height,
          lineHeight,
          lines: Math.round(labelBox.height / lineHeight),
          rowCenter: (box.top + box.bottom) / 2,
          labelCenter: (labelBox.top + labelBox.bottom) / 2,
        };
      }),
    );
    expect(rows.length, `row count at scale ${scale}`).toBe(5);
    const singleLine = rows.filter(row => row.lines === 1);
    expect(singleLine.some(row => !row.disabled), `single-line enabled rows at scale ${scale}`).toBe(true);
    expect(singleLine.some(row => row.disabled), `single-line disabled rows at scale ${scale}`).toBe(true);
    if (wide) expect(singleLine.length, `all 5 rows single-line on wide viewport at scale ${scale}`).toBe(5);
    for (const row of rows) {
      if (row.lines === 1) {
        expect(row.boxHeight, `boxHeight at scale ${scale} (disabled=${row.disabled})`).toBe(24);
        expect(row.computedHeight, `computedHeight at scale ${scale} (disabled=${row.disabled})`).toBe("24px");
        expect(Math.abs(row.labelCenter - row.rowCenter), `label centred at scale ${scale} (disabled=${row.disabled})`).toBeLessThanOrEqual(0.5);
      } else {
        const expected = row.lineHeight > 24 ? 24 + (row.lines - 1) * row.lineHeight : Math.max(24, row.lines * row.lineHeight);
        expect(Math.abs(row.boxHeight - expected), `wrapped boxHeight at scale ${scale} (lines=${row.lines})`).toBeLessThanOrEqual(1);
      }
    }
  }
});
