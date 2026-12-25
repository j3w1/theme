import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38's final computed values for J3Field and J3Fieldset, measured in Chromium (Playwright's bundled build) from
// design/docs-site-v1.38.html at 1440 x 900: the routes #j3field and #j3fieldset, each state's component moved out of
// the docs page's .state-render container into a plain block at the end of the body (A15), then getComputedStyle and
// getBoundingClientRect relative to the component's own box. Pinned here, so a changed token or rule fails.
const V138 = {
  text: "rgb(233, 148, 153)", // v5 text
  muted: "rgb(212, 134, 139)", // v5 muted: the label, the help and the counter
  active: "rgb(229, 57, 53)", // v5 active: the required *
  danger: "rgb(240, 113, 120)", // v5 danger: the error and a counter above max
  heading: "rgb(244, 238, 238)", // v5 heading: the legend
  line: "rgb(72, 43, 43)", // v5 line: the fieldset frame
  disabledBorder: "rgb(42, 26, 26)", // v5 disabled border: a disabled fieldset's frame
  canvas: "rgb(0, 0, 0)", // v5 canvas: the fieldset's fill
};

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/field.ts").then(() => undefined));
  const root = page.locator("#fields");
  await expect(root.locator("#field-help input")).toBeVisible();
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

/** Each listed part's box relative to the component's own box, with the computed values the tests compare. */
const measure = (component, parts) => component.evaluate((root, parts) => {
  const origin = root.getBoundingClientRect();
  const read = el => {
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    return {
      x: box.x - origin.x, y: box.y - origin.y, width: box.width, height: box.height, right: box.right - origin.x,
      color: style.color, opacity: style.opacity, fontSize: style.fontSize, lineHeight: style.lineHeight,
      fontWeight: style.fontWeight, fontFamily: style.fontFamily, numeric: style.fontVariantNumeric, display: style.display,
      gap: style.rowGap, columnGap: style.columnGap, align: style.alignItems, justify: style.justifyContent,
      padding: style.padding, border: `${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor}`,
      borders: [style.borderTopColor, style.borderRightColor, style.borderBottomColor, style.borderLeftColor],
      background: style.backgroundColor, maxWidth: style.maxWidth, margin: style.margin,
    };
  };
  return Object.fromEntries(Object.entries(parts).map(([name, selector]) => [name, read(selector ? root.querySelector(selector) : root)]));
}, parts);

/** A custom property's computed value as the browser resolves it on a font-family declaration. */
const fontFamily = (root, name) => root.evaluate((el, name) => {
  const probe = el.appendChild(document.createElement("i"));
  probe.style.fontFamily = `var(${name})`;
  const value = getComputedStyle(probe).fontFamily;
  probe.remove();
  return value;
}, name);

const FIELD_PARTS = { root: "", head: ".j3-field-head", label: ".j3-field-label", control: "input" };

test("J3Field With help: the v1.38 label row, control and help line", verification({
  component: "j3field", category: "appearance",
  states: ["with-help"], variants: ["default"],
  note: "Chromium computed style and layout against the measured v1.38 values (inventory row 26, With help; field.look). Text widths depend on the installed mono face and are not compared. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const field = root.locator("#field-help");
  const m = await measure(field, { ...FIELD_PARTS, help: ".j3-field-hint" });
  expect(m.root).toMatchObject({ display: "grid", gap: "4px", maxWidth: "240px", width: 240, height: 66, color: V138.text, fontSize: "13px", lineHeight: "18px", fontWeight: "400" });
  expect(m.root.fontFamily).toBe(await fontFamily(root, "--v5-type-mono"));
  expect(m.head).toMatchObject({ display: "flex", align: "baseline", justify: "space-between", columnGap: "8px", y: 0, width: 240, height: 18 });
  expect(m.label).toMatchObject({ y: 0, height: 18, color: V138.muted, opacity: "1", fontSize: "13px", lineHeight: "18px", fontWeight: "400" });
  expect(m.control).toMatchObject({ x: 0, y: 22, width: 240, height: 24 });
  expect(m.help).toMatchObject({ x: 0, y: 50, width: 240, height: 16, display: "block", color: V138.muted, opacity: "1", fontSize: "11px", lineHeight: "16px", fontWeight: "400", margin: "0px" });
  // The pinned values are the v5 roles, not literals of their own.
  expect(V138.text).toBe(await colour(root, "--color-v5-text"));
  expect(V138.muted).toBe(await colour(root, "--color-v5-muted"));
  await expect(field.locator(".j3-field-error")).toHaveCount(0);
});

test("J3Field Invalid: the danger error replaces the help, the label keeps its colour", verification({
  component: "j3field", category: "appearance",
  states: ["invalid"], variants: ["default"],
  note: "Chromium computed style and layout against the measured v1.38 values (inventory row 26, Invalid; field.look: border colour plus the message below, never a fill). The control's red border belongs to the control (J3TextField, a later C1 row) and is not measured here. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const field = root.locator("#field-invalid");
  const m = await measure(field, { ...FIELD_PARTS, error: ".j3-field-error" });
  expect(m.root).toMatchObject({ width: 240, height: 68, background: "rgba(0, 0, 0, 0)" });
  expect(m.label).toMatchObject({ y: 0, height: 18, color: V138.muted });
  expect(m.control).toMatchObject({ y: 22, height: 24 });
  expect(m.error).toMatchObject({ x: 0, y: 50, width: 240, height: 18, display: "block", color: V138.danger, opacity: "1", fontSize: "13px", lineHeight: "18px", fontWeight: "400", margin: "0px", background: "rgba(0, 0, 0, 0)" });
  expect(V138.danger).toBe(await colour(root, "--color-v5-danger"));
  await expect(field.locator(".j3-field-error")).toHaveText("× No spaces allowed.");
  await expect(field.locator(".j3-field-hint")).toHaveCount(0);
});

test("J3Field Disabled (38%): the control is disabled and fades itself; the label and help keep their look", verification({
  component: "j3field", category: "appearance",
  states: ["disabled"], variants: ["default"],
  note: "Chromium computed style against the measured v1.38 values (inventory row 26, Disabled (38%)): v1.38 fades only the control's box to 38 %, the label and help stay at opacity 1 in v5 muted. The 38 % fade is the control's own look (a later C1 row), so this checks that the field disables the control and fades nothing of its own. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const field = root.locator("#field-disabled");
  await expect(field.locator("input")).toBeDisabled();
  const m = await measure(field, { ...FIELD_PARTS, help: ".j3-field-hint" });
  expect(m.root).toMatchObject({ opacity: "1", width: 240, height: 66 });
  expect(m.label).toMatchObject({ color: V138.muted, opacity: "1" });
  expect(m.help).toMatchObject({ y: 50, height: 16, color: V138.muted, opacity: "1" });
});

test("J3Field label row: the red required * and the counter at the right, danger red above max", verification({
  component: "j3field", category: "appearance",
  states: ["with-help", "required", "counter", "counter-over"], variants: ["default"],
  note: "Chromium computed style against the measured v1.38 values from the J3Field usage example (Task slug, required, 16 / 40) and the .j3-counter.over rule. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const usage = await measure(root.locator("#field-usage"), { root: "", required: ".j3-field-required", counter: ".j3-field-counter" });
  expect(usage.required).toMatchObject({ color: V138.active, fontSize: "13px" });
  expect(V138.active).toBe(await colour(root, "--color-v5-active"));
  expect(usage.counter).toMatchObject({ right: 240, color: V138.muted, fontSize: "11px", lineHeight: "16px", numeric: "tabular-nums", height: 16 });
  await expect(root.locator("#field-usage .j3-field-counter")).toHaveText("16 / 40");
  const over = await measure(root.locator("#field-over"), { counter: ".j3-field-counter" });
  expect(over.counter).toMatchObject({ right: 240, color: V138.danger });
});

test("J3Fieldset Enabled and Disabled (38%): the line frame, the legend in the border, the disabled border and faded legend", verification({
  component: "j3fieldset", category: "appearance",
  states: ["enabled", "disabled"], variants: ["default"],
  note: "Chromium computed style and layout against the measured v1.38 values (inventory row 27, Enabled and Disabled (38%)), each fieldset holding one 24 px row as v1.38's state does. The row's own disabled look belongs to its control. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const parts = { root: "", legend: "legend", row: ".row" };
  const enabled = await measure(root.locator("#fieldset-enabled"), parts);
  expect(enabled.root).toMatchObject({ display: "grid", gap: "12px", padding: "12px 14px", border: `1px solid ${V138.line}`, background: V138.canvas, color: V138.text, fontSize: "13px", lineHeight: "18px", height: 67, margin: "0px" });
  expect(enabled.root.borders).toEqual(Array(4).fill(V138.line));
  expect(enabled.legend).toMatchObject({ x: 15, y: 0, height: 18, padding: "0px 4px", color: V138.heading, opacity: "1", fontSize: "12px", fontWeight: "700", lineHeight: "18px" });
  expect(enabled.row).toMatchObject({ x: 15, y: 30, height: 24 });
  expect(V138.line).toBe(await colour(root, "--color-v5-line"));
  expect(V138.heading).toBe(await colour(root, "--color-v5-heading"));
  expect(V138.canvas).toBe(await colour(root, "--color-v5-canvas"));
  const disabled = await measure(root.locator("#fieldset-disabled"), parts);
  expect(disabled.root.borders).toEqual(Array(4).fill(V138.disabledBorder));
  expect(disabled.root).toMatchObject({ opacity: "1", height: 67, background: V138.canvas });
  expect(disabled.legend).toMatchObject({ x: 15, y: 0, color: V138.heading, opacity: "0.38" });
  expect(V138.disabledBorder).toBe(await colour(root, "--color-v5-disabled-border"));
  await expect(root.locator("#fieldset-disabled")).toHaveAttribute("disabled", "");
});

test("A fieldset of fields: Tab reaches each enabled control in order and skips a disabled field and a disabled fieldset", verification({
  component: "j3field", category: "keyboard",
  states: ["with-help", "invalid", "disabled"], variants: ["in-fieldset", "fieldset-disabled"],
  note: "Chromium keyboard: Tab and Shift+Tab from a button before the fieldsets to a button after them; a press on a label focuses its control. J3Field and J3Fieldset add no tab stop of their own (focus table: none), so no focus ring of theirs is measured. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const active = () => page.evaluate(() => document.activeElement?.closest("[id^='journey-'], [id^='archived-']")?.id ?? document.activeElement?.id ?? "");
  await root.locator("#before").focus();
  const forward = [];
  for (let step = 0; step < 3; step += 1) {
    await page.keyboard.press("Tab");
    forward.push(await active());
  }
  expect(forward).toEqual(["journey-tag", "journey-notes", "after"]);
  const backward = [];
  for (let step = 0; step < 3; step += 1) {
    await page.keyboard.press("Shift+Tab");
    backward.push(await active());
  }
  expect(backward).toEqual(["journey-notes", "journey-tag", "before"]);
  await expect(root.locator("#archived input")).toHaveCount(2);
  for (const input of await root.locator("#archived input").all()) await expect(input).toBeDisabled();
  await expect(root.locator("#journey-branch input")).toBeDisabled();
  await root.locator("#journey-notes label").click();
  await expect(root.locator("#journey-notes input")).toBeFocused();
});

test("The control inside J3Field takes its name from the label and its description from the help or the error", verification({
  component: "j3field", category: "structure",
  states: ["with-help", "invalid", "disabled", "required"], variants: ["in-fieldset"],
  note: "Chromium accessibility tree through Playwright's accessible name and description: the * and the × are hidden, so the name is the label alone and the description the message alone; the fieldset is a group named by its legend. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const help = root.locator("#field-help input");
  await expect(help).toHaveAccessibleName("Branch");
  await expect(help).toHaveAccessibleDescription("Protected default.");
  await expect(help).not.toHaveAttribute("aria-invalid", /./);
  const invalid = root.locator("#field-invalid input");
  await expect(invalid).toHaveAccessibleName("Branch");
  await expect(invalid).toHaveAccessibleDescription("No spaces allowed.");
  await expect(invalid).toHaveAttribute("aria-invalid", "true");
  await expect(root.locator("#field-invalid [role='alert']")).toHaveText("× No spaces allowed.");
  const required = root.locator("#field-usage input");
  await expect(required).toHaveAccessibleName("Task slug");
  await expect(required).toHaveAccessibleDescription("Used in worktree paths and branch names.");
  await expect(required).toHaveJSProperty("required", true);
  const disabled = root.locator("#field-disabled input");
  await expect(disabled).toHaveAccessibleName("Branch");
  await expect(disabled).toHaveAccessibleDescription("Locked by policy.");
  await expect(page.getByRole("group", { name: "Release target" })).toHaveAttribute("id", "release");
  await expect(page.getByRole("group", { name: "Release target" }).getByRole("textbox", { name: "Tag" })).toHaveAccessibleDescription("Pushed with the release.");
});

test("One control owns a field through every swap: its name, its description and the label's click (#224)", verification({
  component: "j3field", category: "structure",
  states: ["with-help"], variants: ["swap", "keep-alive", "two-controls"],
  note: "Chromium accessibility tree and real clicks on the field label: a text field and a textarea swap in both source orders and inside KeepAlive, and beside a second control that has its own label. No manual screen reader claim.",
}), async ({ page }) => {
  await fixture(page);
  await page.evaluate(async () => { window.swap = (await import("/tests/browser/field.ts")).mountSwaps(); });
  const swaps = page.locator("#swaps");
  // The label's click, the name and the description all reach the owner.
  const owns = async (id, control) => {
    const field = swaps.locator(`#${id}`);
    const owner = field.locator(control);
    await expect(owner, id).toHaveAccessibleName(`Summary ${id}`);
    await expect(owner, id).toHaveAccessibleDescription("One line.");
    await field.locator(".j3-field-label").click();
    await expect(owner, id).toBeFocused();
  };
  for (const [step, multi] of [false, true, false, true].entries()) {
    await page.evaluate(next => window.swap(next), multi);
    for (const id of ["new-first", "new-last", "kept"]) await owns(id, multi ? "textarea" : "input");
    // The textarea never leaves, so it keeps the field it took over when the first control left.
    await owns("pair", step === 0 ? "input" : "textarea");
    if (multi) continue;
    const beside = swaps.locator("#pair").locator(step === 0 ? "textarea" : "input");
    await expect(beside).toHaveAccessibleName(step === 0 ? "Details" : "Line");
    await expect(beside).toHaveAccessibleDescription("");
  }
});
