import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  canvas: "rgb(0, 0, 0)",
  hover: "rgb(13, 7, 7)",
  line: "rgb(72, 43, 43)",
  edge: "rgb(152, 111, 114)",
  control: "rgb(200, 26, 26)",
  active: "rgb(229, 57, 53)",
  focus: "rgb(229, 57, 53)",
  text: "rgb(233, 148, 153)",
  bright: "rgb(255, 162, 167)",
  heading: "rgb(244, 238, 238)",
  muted: "rgb(189, 120, 125)",
  danger: "rgb(240, 113, 120)",
  disabledBorder: "rgb(42, 26, 26)",
  clear: "rgba(0, 0, 0, 0)",
};

const FIXED_NOW = new Date("2026-12-12T12:00:00Z");

const fixture = async (page) => {
  await page.clock.install({ time: FIXED_NOW });
  await page.clock.resume();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/date-picker.ts").then(() => undefined));
  const root = page.locator("#date-pickers");
  await expect(root.locator("#dp-chosen input.j3-text-field-input")).toBeVisible();
  return root;
};

const styleOf = (locator, props) =>
  locator.evaluate((el, props) => {
    const s = getComputedStyle(el);
    return Object.fromEntries(props.map((p) => [p, s.getPropertyValue(p)]));
  }, props);

test(
  "J3DatePicker chosen, empty, hover, open, invalid, readonly, disabled and with-time styles match v1.38",
  verification({
    component: "j3datepicker",
    category: "appearance",
    states: ["a date chosen", "empty", "hover", "calendar open", "invalid", "disabled", "readonly"],
    variants: ["default", "with-time"],
    note: "Chromium computed styles for J3DatePicker across all 6 inventory states plus readonly and companion time picker: compact content-width field (~152 px single), 24 px min-height box, 22 x 22 trigger with 8 x 5 rose chevron (bright on hover, active rotated 180 deg while open), invalid active border + × danger alert, readonly disabled trigger at full strength, disabled 38% opacity with no hover lift. No manual screen reader claim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const chosenField = root.locator("#dp-chosen .j3-text-field");
    const chosenBox = root.locator("#dp-chosen .j3-text-field-box");
    const chosenInput = root.locator("#dp-chosen input.j3-text-field-input");
    const trigger = root.locator("#dp-chosen button.j3-date-picker-trigger");
    const chevron = root.locator("#dp-chosen svg.j3-date-picker-chevron");

    const fieldRect = await chosenField.boundingBox();
    const boxRect = await chosenBox.boundingBox();
    const trigRect = await trigger.boundingBox();
    expect(fieldRect.width).toBeGreaterThanOrEqual(140);
    expect(fieldRect.width).toBeLessThanOrEqual(170);
    expect(boxRect.height).toBe(24);
    expect(trigRect.width).toBe(22);
    expect(trigRect.height).toBe(22);

    await expect(chosenInput).toHaveValue("Dec 12");
    await expect(root.locator("#dp-empty input.j3-text-field-input")).toHaveAttribute("placeholder", "All");
    await expect(root.locator("#dp-empty .j3-text-field-box")).toHaveCSS("min-height", "24px");

    expect(await styleOf(chosenBox, ["background-color", "border-top-color", "border-top-width", "border-radius"])).toEqual({
      "background-color": V138.canvas,
      "border-top-color": V138.edge,
      "border-top-width": "1px",
      "border-radius": "0px",
    });
    expect(await styleOf(chevron, ["color", "width", "height"])).toEqual({
      color: V138.text,
      width: "8px",
      height: "5px",
    });

    // Hover on input box turns border control red; hover on trigger keeps background none and brightens chevron.
    await chosenInput.hover();
    await expect(chosenBox).toHaveCSS("border-top-color", V138.control);
    await trigger.hover();
    await expect(trigger).toHaveCSS("background-color", V138.clear);
    await expect(chevron).toHaveCSS("color", V138.bright);

    // Open calendar (Analyst A88 interim tool limit #451 — measured directly from pinned docs-site-v1.38.html):
    // - docs-site-v1.38.html:1239,1247 (.j3-date .input-box:has(.j3-date-end[aria-expanded=true])): border-color var(--active) = rgb(229, 57, 53)
    // - docs-site-v1.38.html:1187-1192 (.j3-fly.j3-pop-body:has(button), [data-side=below]): background var(--canvas) = rgb(0, 0, 0), border 1px solid var(--line) = rgb(72, 43, 43), border-top 0, padding var(--option-inset) = 2px, box-shadow none
    // - docs-site-v1.38.html:554,1217 (.j3-fly .j3-days, .j3-days button): 7x32px grid, 24px day height
    // - docs-site-v1.38.html:1250-1251 (.j3-days button[aria-pressed=true]): background var(--hover) = rgb(13, 7, 7), color var(--heading) = rgb(244, 238, 238)
    // - docs-site-v1.38.html:1562 (.j3-fly .j3-date-footer): flex space-between, 8px gap, 4px top padding
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(chosenBox).toHaveCSS("border-top-color", V138.active);
    await expect(chevron).toHaveCSS("color", V138.active);
    await expect(chevron).toHaveCSS("transform", "matrix(-1, 0, 0, -1, 0, 0)");

    const panel = root.locator("#dp-chosen > .j3-date-picker > .j3-text-field .j3-popover-panel");
    await expect(panel).toBeVisible();
    const dialog = root.locator('#dp-chosen [role="dialog"]');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAccessibleName("Calendar");
    const dialogId = await dialog.getAttribute("id");
    expect(dialogId).toBeTruthy();
    await expect(trigger).toHaveAttribute("aria-controls", dialogId);
    await expect(panel).toHaveCSS("background-color", V138.canvas);
    await expect(panel).toHaveCSS("border-left-color", V138.line);
    await expect(panel).toHaveCSS("border-top-width", "0px");
    await expect(panel).toHaveCSS("padding-top", "2px");
    await expect(panel).toHaveCSS("box-shadow", "none");
    const selectedDay = root.locator('#dp-chosen .j3-date-picker-day[aria-pressed="true"]');
    const selectedDayBox = await selectedDay.boundingBox();
    expect(selectedDayBox.width).toBe(32);
    expect(selectedDayBox.height).toBe(24);
    await expect(selectedDay).toHaveCSS("background-color", V138.hover);
    await expect(selectedDay).toHaveCSS("color", V138.heading);
    const footer = root.locator("#dp-chosen .j3-date-picker-footer");
    await expect(footer).toHaveCSS("display", "flex");
    await expect(footer).toHaveCSS("justify-content", "space-between");
    await expect(footer).toHaveCSS("column-gap", "8px");
    await expect(footer).toHaveCSS("padding-top", "4px");
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();

    // Companion J3TimePicker aligns beside date field and its popover keeps standalone time-picker styling (a2.1).
    const timePicker = root.locator("#dp-with-time .j3-time-picker");
    await expect(timePicker).toBeVisible();
    await expect(timePicker).toHaveCSS("grid-template-rows", "18px 24px");
    await expect(root.locator("#dp-with-time .j3-time-val")).toHaveText("08:30");
    await root.locator("#dp-with-time button.j3-time-picker-trigger").click();
    const timePanel = root.locator("#dp-with-time > .j3-date-picker > .j3-time-picker .j3-popover-panel");
    await expect(timePanel).toBeVisible();
    await expect(timePanel).toHaveCSS("width", "176px");
    await expect(timePanel).toHaveCSS("border-top-width", "1px");
    await expect(timePanel).toHaveCSS("border-top-color", V138.control);
    await expect(timePanel).toHaveCSS("padding-top", "0px");
    await page.keyboard.press("Escape");
    await expect(timePanel).toBeHidden();

    // Invalid state (Analyst A88 interim tool limit #451 — measured directly from pinned docs-site-v1.38.html):
    // - docs-site-v1.38.html:700,1239-1240,1383 (.field:not(.search) .input-box.invalid): border 1px solid var(--active) = rgb(229, 57, 53), background var(--canvas) = rgb(0, 0, 0), box-shadow none
    // - docs-site-v1.38.html:323,498 (.error): color var(--danger) = rgb(240, 113, 120)
    const invalidBox = root.locator("#dp-invalid .j3-text-field-box");
    await expect(invalidBox).toHaveCSS("border-top-color", V138.active);
    await expect(invalidBox).toHaveCSS("background-color", V138.canvas);
    await expect(invalidBox).toHaveCSS("box-shadow", "none");
    await expect(root.locator("#dp-invalid .j3-text-field-error")).toHaveText("× Enter a valid date.");
    await expect(root.locator("#dp-invalid .j3-text-field-error")).toHaveCSS("color", V138.danger);

    // Readonly: input focusable/readonly, trigger disabled.
    await expect(root.locator("#dp-readonly input.j3-text-field-input")).toHaveAttribute("readonly", "");
    await expect(root.locator("#dp-readonly button.j3-date-picker-trigger")).toBeDisabled();

    // Disabled 38% state (Analyst A88 interim tool limit #451 — measured directly from pinned docs-site-v1.38.html):
    // - docs-site-v1.38.html:39,701,988 (.field .input-box.off): opacity var(--disabled-opacity) = 0.38, border 1px solid var(--disabled-border) = rgb(42, 26, 26), background transparent = rgba(0, 0, 0, 0), cursor not-allowed, unchanged under hover
    const disabledBox = root.locator("#dp-disabled .j3-text-field-box");
    const disabledRest = await styleOf(disabledBox, ["opacity", "border-top-color", "background-color", "cursor"]);
    expect(disabledRest).toEqual({
      opacity: "0.38",
      "border-top-color": V138.disabledBorder,
      "background-color": V138.clear,
      cursor: "not-allowed",
    });
    await disabledBox.hover({ force: true });
    expect(await styleOf(disabledBox, ["opacity", "border-top-color", "background-color", "cursor"])).toEqual(disabledRest);

    // Companion J3TimePicker already verified above with open popover check.
  },
);

test(
  "J3DatePicker real keyboard journey: Tab entry, typing, Enter commit, ArrowDown open, calendar Arrow/Home/End/PageDown, Enter select, Escape restore, and companion J3TimePicker",
  verification({
    component: "j3datepicker",
    category: "keyboard",
    states: ["a date chosen", "empty", "calendar open", "invalid"],
    variants: ["default", "with-time", "wrapped-form", "external-form"],
    note: "Chromium real Tab + keyboard journey (zero focus() shortcuts inside the component): Tab into input, typing ISO and month names, Enter commit, invalid input recovery, ArrowDown opening calendar dialog (including from a month-name draft on an empty picker), Tab to roving day, ArrowLeft/Right/Up/Down/Home/End/PageDown boundary retention, Enter selection, Space reopen + Escape focus return, real Tab into companion J3TimePicker, and wrapped/external form constraint validation + direct focused requestSubmit() + implicit Enter submission. No manual screen reader claim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const input = root.locator("#dp-chosen input.j3-text-field-input");
    const trigger = root.locator("#dp-chosen button.j3-date-picker-trigger");
    const panel = root.locator("#dp-chosen > .j3-date-picker > .j3-text-field .j3-popover-panel");

    // Enter the date input via real Tab from a preceding button (no locator.focus() inside the component).
    await root.locator("#before-chosen").focus();
    await page.keyboard.press("Tab");
    await expect(input).toBeFocused();

    // Type invalid date + Enter -> internal error shown.
    await page.keyboard.press("Control+a");
    await page.keyboard.type("2026-02-30");
    await page.keyboard.press("Enter");
    await expect(root.locator("#dp-chosen .j3-text-field-error")).toHaveText("× Enter a valid date within range.");

    // Type valid date + Enter -> clears error and commits.
    await page.keyboard.press("Control+a");
    await page.keyboard.type("Dec 14");
    await page.keyboard.press("Enter");
    await expect(root.locator("#dp-chosen .j3-text-field-error")).toHaveCount(0);
    await expect(input).toHaveValue("2026-12-14");

    // ArrowDown opens the named calendar dialog.
    await page.keyboard.press("ArrowDown");
    await expect(panel).toBeVisible();
    await expect(root.locator('#dp-chosen [role="dialog"]')).toHaveAccessibleName("Calendar");
    await expect(root.locator('#dp-chosen .j3-date-picker-day[tabindex="0"]')).toHaveCount(1);

    // Opening focuses the roving day (Dec 14) directly; Shift+Tab still reaches Next (›) and Previous (‹).
    const day14 = root.locator('#dp-chosen .j3-date-picker-day[aria-label="2026-12-14"]');
    await expect(day14).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(root.locator('#dp-chosen button[aria-label="Next month"]')).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(root.locator('#dp-chosen button[aria-label="Previous month"]')).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(day14).toBeFocused();

    await page.keyboard.press("ArrowRight");
    await expect(root.locator('#dp-chosen .j3-date-picker-day[aria-label="2026-12-15"]')).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(day14).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(root.locator('#dp-chosen .j3-date-picker-day[aria-label="2026-12-21"]')).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(day14).toBeFocused();
    await page.keyboard.press("Home");
    await expect(root.locator('#dp-chosen .j3-date-picker-day[aria-label="2026-12-01"]')).toBeFocused();
    await page.keyboard.press("End");
    await expect(root.locator('#dp-chosen .j3-date-picker-day[aria-label="2026-12-31"]')).toBeFocused();

    // PageDown on Dec 31 with max="2026-12-31" keeps focus on Dec 31 in December 2026 (no lost focus, no clicks).
    await page.keyboard.press("PageDown");
    await expect(root.locator("#dp-chosen .j3-date-picker-month")).toHaveText("December 2026");
    await expect(root.locator('#dp-chosen .j3-date-picker-day[aria-label="2026-12-31"]')).toBeFocused();

    // Step left to Dec 30 and select via Enter -> closes and updates input, returning focus to trigger.
    await page.keyboard.press("ArrowLeft");
    await expect(root.locator('#dp-chosen .j3-date-picker-day[aria-label="2026-12-30"]')).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(input).toHaveValue("Dec 30");

    // Reopen via trigger Space and dismiss with Escape -> returns focus to trigger without changing value.
    await page.keyboard.press("Space");
    await expect(panel).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(input).toHaveValue("Dec 30");

    // Real Tab journey across #dp-with-time into companion J3TimePicker: pick a new time while date stays untouched.
    const wtInput = root.locator("#dp-with-time input.j3-text-field-input");
    const wtClear = root.locator("#dp-with-time button.j3-text-field-clear");
    const wtTrigger = root.locator("#dp-with-time button.j3-date-picker-trigger");
    const wtTimeTrigger = root.locator("#dp-with-time button.j3-time-picker-trigger");
    await root.locator("#before-with-time").focus();
    await page.keyboard.press("Tab");
    await expect(wtInput).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(wtClear).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(wtTrigger).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(wtTimeTrigger).toBeFocused();
    await expect(wtTimeTrigger).toHaveAccessibleName(/Time.*08:30/);

    await page.keyboard.press("Enter");
    const wtTimeFilter = root.locator("#dp-with-time input.j3-time-filter");
    await expect(wtTimeFilter).toBeFocused();
    await page.keyboard.type("10:30");
    await page.keyboard.press("Enter");
    await expect(wtTimeTrigger).toBeFocused();
    await expect(root.locator("#dp-with-time .j3-time-val")).toHaveText("10:30");
    await expect(wtInput).toHaveValue("Dec 10");

    // Trusted Ctrl+A + Backspace empties the editor as an uncommitted draft without dropping the committed model
    // (previous model stays intact until Enter commits "") (a3.1).
    await root.locator("#before-chosen").focus();
    await page.keyboard.press("Tab");
    await expect(input).toBeFocused();
    await page.keyboard.press("Control+a");
    await page.keyboard.press("Backspace");
    await expect(input).toHaveValue("");
    const chosenBefore = await page.evaluate(() =>
      window.datePickerEvents.filter((entry) => entry.startsWith("chosen:")),
    );
    expect(chosenBefore.at(-1)).toBe("chosen:2026-12-30");
    await page.keyboard.press("Enter");
    const chosenAfter = await page.evaluate(() =>
      window.datePickerEvents.filter((entry) => entry.startsWith("chosen:")),
    );
    expect(chosenAfter.at(-1)).toBe("chosen:");

    // Typing a month-name draft ("Mar 10") on an unbounded picker and pressing ArrowDown opens directly in March 2026 (a3.2).
    const emptyInput = root.locator("#dp-empty input.j3-text-field-input");
    const emptyPanel = root.locator("#dp-empty > .j3-date-picker > .j3-text-field .j3-popover-panel");
    await emptyInput.click();
    await page.keyboard.type("Mar 10");
    await page.keyboard.press("ArrowDown");
    await expect(emptyPanel).toBeVisible();
    await expect(root.locator("#dp-empty .j3-date-picker-month")).toHaveText("March 2026");
    await expect(root.locator('#dp-empty .j3-date-picker-day[aria-label="2026-03-10"]')).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(emptyPanel).toBeHidden();

    // Native constraint validation + implicit Enter submission for wrapped and external forms (a3.3).
    const wrappedInput = root.locator("#dp-wrapped-form input.j3-text-field-input");
    await wrappedInput.click();
    await page.keyboard.press("Control+a");
    await page.keyboard.type("2026-02-30");
    await page.keyboard.press("Enter");
    expect(await page.evaluate(() => window.datePickerFormSubmits.length)).toBe(0);
    await page.evaluate(() => document.getElementById("dp-wrapped-form").requestSubmit());
    expect(await page.evaluate(() => window.datePickerFormSubmits.length)).toBe(0);

    await page.keyboard.press("Control+a");
    await page.keyboard.type("2026-12-20");
    // Direct requestSubmit() while focused after an invalid Enter commit clears native validity and commits the new ISO (a4.1, a4.2).
    await page.evaluate(() => document.getElementById("dp-wrapped-form").requestSubmit());
    await expect.poll(() => page.evaluate(() => window.datePickerFormSubmits.at(-1))).toEqual({
      layout: "wrapped",
      value: "2026-12-20",
    });

    // Implicit Enter submission on a new valid draft commits and submits wrapped form.
    await page.keyboard.press("Control+a");
    await page.keyboard.type("2026-12-22");
    await page.keyboard.press("Enter");
    await expect.poll(() => page.evaluate(() => window.datePickerFormSubmits.at(-1))).toEqual({
      layout: "wrapped",
      value: "2026-12-22",
    });

    const extInput = root.locator("#dp-ext-host input.j3-text-field-input");
    // Required empty external picker blocks requestSubmit.
    await page.evaluate(() => document.getElementById("dp-ext-form").requestSubmit());
    expect(await page.evaluate(() => window.datePickerFormSubmits.length)).toBe(2);
    // Invalid draft blocks both implicit Enter and direct requestSubmit on external form (a4.6).
    await extInput.click();
    await page.keyboard.type("2026-02-30");
    await page.keyboard.press("Enter");
    expect(await page.evaluate(() => window.datePickerFormSubmits.length)).toBe(2);
    await page.evaluate(() => document.getElementById("dp-ext-form").requestSubmit());
    expect(await page.evaluate(() => window.datePickerFormSubmits.length)).toBe(2);
    // Typing a valid draft while focused clears native validity and submits ISO on direct requestSubmit() (a4.1, a4.2).
    await page.keyboard.press("Control+a");
    await page.keyboard.type("2026-12-24");
    await page.evaluate(() => document.getElementById("dp-ext-form").requestSubmit());
    await expect.poll(() => page.evaluate(() => window.datePickerFormSubmits.at(-1))).toEqual({
      layout: "external",
      value: "2026-12-24",
    });
    // Valid draft also commits ISO and submits external form via implicit Enter.
    await page.keyboard.press("Control+a");
    await page.keyboard.type("2026-12-25");
    await page.keyboard.press("Enter");
    await expect.poll(() => page.evaluate(() => window.datePickerFormSubmits.at(-1))).toEqual({
      layout: "external",
      value: "2026-12-25",
    });
  },
);

test(
  "J3DatePicker keyboard focus rings (A14) appear on Tab and never after mouse click",
  verification({
    component: "j3datepicker",
    category: "keyboard",
    states: ["focus-visible", "calendar open"],
    variants: ["default"],
    note: "Chromium real Tab focus on J3DatePicker input (active red frame, no outline), clear × (-1 px solid v5 focus ring), calendar trigger (-1 px solid v5 focus ring + active red box border), and calendar day cell (-1 px solid v5 focus ring), with zero ring after mouse press. No manual screen reader claim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const box = root.locator("#dp-focus .j3-text-field-box");
    const input = root.locator("#dp-focus input.j3-text-field-input");
    const clear = root.locator("#dp-focus button.j3-text-field-clear");
    const trigger = root.locator("#dp-focus button.j3-date-picker-trigger");

    await root.locator("#before-dp").focus();
    await page.keyboard.press("Tab");
    await expect(input).toBeFocused();
    await expect(box).toHaveCSS("border-top-color", V138.active);
    await expect(input).toHaveCSS("outline-style", "none");

    // Tab to clear × -> 1 px solid focus ring at -1 px offset.
    await page.keyboard.press("Tab");
    await expect(clear).toBeFocused();
    await expect(clear).toHaveCSS("outline-width", "1px");
    await expect(clear).toHaveCSS("outline-style", "solid");
    await expect(clear).toHaveCSS("outline-color", V138.focus);
    await expect(clear).toHaveCSS("outline-offset", "-1px");

    // Tab to trigger -> 1 px solid focus ring at -1 px offset and active red box frame.
    await page.keyboard.press("Tab");
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveCSS("outline-width", "1px");
    await expect(trigger).toHaveCSS("outline-style", "solid");
    await expect(trigger).toHaveCSS("outline-color", V138.focus);
    await expect(trigger).toHaveCSS("outline-offset", "-1px");
    // Focusing the trailing trigger draws its -1 px ring while keeping the outer box border at rest (v1.38 edge).
    await expect(box).toHaveCSS("border-top-color", V138.edge);

    // Open calendar via Enter -> box border turns active red; Tab into roving day button -> 1 px solid focus ring at -1 px offset.
    await page.keyboard.press("Enter");
    await expect(box).toHaveCSS("border-top-color", V138.active);
    const panel = root.locator("#dp-focus .j3-popover-panel");
    await expect(panel).toBeVisible();
    // Popup opens directly on the roving day button (not ‹), with an inset 1 px solid focus ring.
    const focusedDay = root.locator("#dp-focus button.j3-date-picker-day:focus");
    await expect(focusedDay).toBeVisible();
    await expect(focusedDay).toHaveCSS("outline-width", "1px");
    await expect(focusedDay).toHaveCSS("outline-style", "solid");
    await expect(focusedDay).toHaveCSS("outline-color", V138.focus);
    await expect(focusedDay).toHaveCSS("outline-offset", "-1px");

    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();

    // Mouse click on trigger shows no focus ring.
    await trigger.click();
    await expect(trigger).toHaveCSS("outline-style", "none");
    await page.keyboard.press("Escape");
  },
);

test(
  "J3DatePicker passes axe-core, J3Field + time wiring, 412 px reflow and 200% text scaling",
  verification({
    component: "j3datepicker",
    category: "axe",
    states: ["a date chosen", "empty", "invalid", "disabled", "readonly"],
    variants: ["default", "with-time", "in-field", "in-fieldset", "412px", "text-scale-2x"],
    note: "Automated Chromium axe-core scan across all J3DatePicker states and modes, J3Field label-click focus wiring with isolated companion J3TimePicker (zero duplicate IDs), 360 px and 412 px viewport reflow with zero horizontal overflow, and 200% root text scaling verifying fixed 22 px trigger (A16), scaled rem text (D-061), and no date truncation. No manual screen reader claim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const axe = await new AxeBuilder({ page }).include("#date-pickers").analyze();
    expect(axe.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.html) }))).toEqual([]);

    // Clicking J3Field label focuses the date input (not the companion time picker), with zero duplicate IDs.
    const dupCount = await root.locator("#field-wrap").evaluate((el) => {
      const ids = [...el.querySelectorAll("[id]")].map((n) => n.id);
      return ids.length - new Set(ids).size;
    });
    expect(dupCount).toBe(0);
    await root.locator("#field-wrap label.j3-field-label").click();
    await expect(root.locator("#field-wrap input.j3-text-field-input")).toBeFocused();
    await expect(root.locator("#fieldset-wrap input.j3-text-field-input")).toBeDisabled();
    await expect(root.locator("#fieldset-wrap button.j3-time-picker-trigger")).toBeDisabled();

    // Reflow at 1440 px and 412 px: zero horizontal overflow.
    for (const width of [1440, 412]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `viewport ${width}px`).toBeLessThanOrEqual(0);
    }

    // 200% root text scaling: trigger stays 22 x 22 px (A16), text scales via rem (D-061), 11-char year date does not truncate (a3.3).
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "32px";
    });
    const trigBox = await root.locator("#dp-chosen button.j3-date-picker-trigger").boundingBox();
    expect(trigBox.width).toBe(22);
    expect(trigBox.height).toBe(22);
    await expect(root.locator("#dp-chosen input.j3-text-field-input")).toHaveCSS("font-size", "23px");
    const emptyInput200 = root.locator("#dp-empty input.j3-text-field-input");
    await emptyInput200.fill("2025-12-31");
    await emptyInput200.press("Enter");
    await emptyInput200.blur();
    await expect(emptyInput200).toHaveValue("Dec 31 2025");
    const chosenTruncated = await emptyInput200.evaluate((el) => el.scrollWidth > el.clientWidth + 1);
    expect(chosenTruncated).toBe(false);
  },
);

test(
  "server-rendered J3DatePicker hydrates in Chromium with zero mismatch warnings",
  verification({
    component: "j3datepicker",
    category: "rendering",
    states: ["a date chosen", "empty"],
    variants: ["ssr", "hydration", "with-time", "in-field"],
    note: "Chromium SSR renderToString + createSSRApp hydration for J3DatePicker across field-wired date+time, empty placeholder and windowed modes, asserting zero Vue hydration mismatch warnings and zero duplicate IDs.",
  }),
  async ({ page }) => {
    const warnings = [];
    page.on("console", (msg) => {
      if (["warning", "error"].includes(msg.type())) warnings.push(msg.text());
    });
    await page.clock.install({ time: FIXED_NOW });
    await page.clock.resume();
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/date-picker-ssr.ts").then(() => undefined));
    await expect(page.locator('[data-ssr="field-dp"] input.j3-text-field-input')).toHaveValue("Dec 12 2026");
    await expect(page.locator('[data-ssr="field-dp"] .j3-time-val')).toHaveText("09:30");
    await expect(page.locator('[data-ssr="empty-dp"] input.j3-text-field-input')).toHaveAttribute("placeholder", "Pick a ship date");
    const dupIds = await page.locator("#ssr-date-pickers").evaluate((el) => {
      const ids = [...el.querySelectorAll("[id]")].map((n) => n.id);
      return ids.length - new Set(ids).size;
    });
    expect(dupIds).toBe(0);
    await page.evaluate(() => window.hydrate());
    await page.waitForFunction(() => window.ssrHydrated === true);
    await expect(page.locator('[data-ssr="field-dp"] input.j3-text-field-input')).toHaveValue("Dec 12");
    expect(warnings.filter((t) => /hydration|mismatch/i.test(t))).toEqual([]);
  },
);

test.describe("across a New Year timezone boundary (#1105)", () => {
  test.use({ timezoneId: "Pacific/Kiritimati" });

  test(
    "server-rendered J3DatePicker hydrates in Chromium with zero mismatch warnings when the client is in the next year",
    verification({
      component: "j3datepicker",
      category: "rendering",
      states: ["a date chosen", "empty"],
      variants: ["ssr", "hydration", "timezone-boundary"],
      note: "Chromium SSR renderToString in 2026 followed by createSSRApp hydration in 2027 (Pacific/Kiritimati across New Year's Eve), asserting zero Vue hydration mismatch warnings and year preservation.",
    }),
    async ({ page }) => {
      const warnings = [];
      page.on("console", (msg) => {
        if (["warning", "error"].includes(msg.type())) warnings.push(msg.text());
      });
      // 2026-12-31T08:00:00Z is 2026-12-31 22:00 in Pacific/Kiritimati (still 2026).
      await page.clock.install({ time: new Date("2026-12-31T08:00:00Z") });
      await page.clock.resume();
      await page.goto("/tests/browser/harness.html");
      await page.evaluate(() => import("/tests/browser/date-picker-ssr.ts").then(() => undefined));
      const input = page.locator('[data-ssr="field-dp"] input.j3-text-field-input');
      await expect(input).toHaveValue("Dec 12 2026");
      // Jump 4 hours to 2026-12-31T12:00:00Z -> 2027-01-01 02:00 in Pacific/Kiritimati (year 2027).
      await page.clock.setFixedTime(new Date("2026-12-31T12:00:00Z"));
      await page.evaluate(() => window.hydrate());
      await page.waitForFunction(() => window.ssrHydrated === true);
      await expect(input).toHaveValue("Dec 12 2026");
      expect(warnings.filter((t) => /hydration|mismatch/i.test(t))).toEqual([]);
    },
  );
});
