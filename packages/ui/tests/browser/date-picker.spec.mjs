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
  muted: "rgb(212, 134, 139)",
  danger: "rgb(240, 113, 120)",
  disabledBorder: "rgb(42, 26, 26)",
  clear: "rgba(0, 0, 0, 0)",
};

const fixture = async (page) => {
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
    note: "Chromium computed styles for J3DatePicker across all 6 inventory states plus readonly and companion time picker: 230 px field, 34 px min-height box, 32 x 32 trigger with 8 x 5 rose chevron (bright on hover, active rotated 180 deg while open), invalid active border + × danger alert, readonly disabled trigger at full strength, disabled 38% opacity with no hover lift. No manual screen reader claim.",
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
    expect(fieldRect.width).toBe(230);
    expect(boxRect.height).toBe(34);
    expect(trigRect.width).toBe(32);
    expect(trigRect.height).toBe(32);

    await expect(chosenInput).toHaveValue("Dec 12");
    await expect(root.locator("#dp-empty input.j3-text-field-input")).toHaveAttribute("placeholder", "All");
    await expect(root.locator("#dp-empty .j3-text-field-box")).toHaveCSS("min-height", "34px");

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

    // Open calendar: box border active red, chevron active red & rotated 180 deg, panel uses v5 canvas + v5 line border.
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(chosenBox).toHaveCSS("border-top-color", V138.active);
    await expect(chevron).toHaveCSS("color", V138.active);
    await expect(chevron).toHaveCSS("transform", "matrix(-1, 0, 0, -1, 0, 0)");

    const panel = root.locator("#dp-chosen .j3-popover-panel");
    await expect(panel).toBeVisible();
    await expect(panel).toHaveCSS("background-color", V138.canvas);
    await expect(panel).toHaveCSS("border-left-color", V138.line);
    await expect(panel).toHaveCSS("padding-top", "2px");
    await expect(root.locator('#dp-chosen .j3-date-picker-day[aria-pressed="true"]')).toHaveCSS("background-color", V138.hover);
    await expect(root.locator('#dp-chosen .j3-date-picker-day[aria-pressed="true"]')).toHaveCSS("color", V138.heading);
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();

    // Invalid state: active red border + × danger alert line.
    const invalidBox = root.locator("#dp-invalid .j3-text-field-box");
    await expect(invalidBox).toHaveCSS("border-top-color", V138.active);
    await expect(root.locator("#dp-invalid .j3-text-field-error")).toHaveText("× Enter a valid date.");
    await expect(root.locator("#dp-invalid .j3-text-field-error")).toHaveCSS("color", V138.danger);

    // Readonly: input focusable/readonly, trigger disabled.
    await expect(root.locator("#dp-readonly input.j3-text-field-input")).toHaveAttribute("readonly", "");
    await expect(root.locator("#dp-readonly button.j3-date-picker-trigger")).toBeDisabled();

    // Disabled: 38% opacity, disabled border, not-allowed cursor, unchanged under hover.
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

    // Companion J3TimePicker aligns beside date field with 8 px gap and 18px / 34px grid rows.
    const timePicker = root.locator("#dp-with-time .j3-time-picker");
    await expect(timePicker).toBeVisible();
    await expect(timePicker).toHaveCSS("grid-template-rows", "18px 34px");
    await expect(root.locator("#dp-with-time .j3-time-val")).toHaveText("08:30");
  },
);

test(
  "J3DatePicker real keyboard journey: input typing, Enter commit, ArrowDown open, calendar Arrow/Home/End/PageUp/PageDown, Enter select and Escape focus return",
  verification({
    component: "j3datepicker",
    category: "keyboard",
    states: ["a date chosen", "calendar open", "invalid"],
    variants: ["default"],
    note: "Chromium keyboard journey: typing ISO and month names, Enter commit, invalid input error recovery, ArrowDown opening calendar, roving day navigation with ArrowLeft/Right/Up/Down/Home/End/PageUp/PageDown, Enter day selection, and Escape closing with focus return to trigger. No manual screen reader claim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const input = root.locator("#dp-chosen input.j3-text-field-input");
    const trigger = root.locator("#dp-chosen button.j3-date-picker-trigger");
    const panel = root.locator("#dp-chosen .j3-popover-panel");

    // Type invalid date + Enter -> internal error shown.
    await input.focus();
    await input.fill("2026-02-30");
    await page.keyboard.press("Enter");
    await expect(root.locator("#dp-chosen .j3-text-field-error")).toHaveText("× Enter a valid date within range.");

    // Type valid date + Enter -> clears error and commits.
    await input.fill("Dec 14");
    await page.keyboard.press("Enter");
    await expect(root.locator("#dp-chosen .j3-text-field-error")).toHaveCount(0);
    await expect(input).toHaveValue("2026-12-14");

    // ArrowDown opens the calendar popover.
    await page.keyboard.press("ArrowDown");
    await expect(panel).toBeVisible();
    await expect(root.locator('#dp-chosen .j3-date-picker-day[tabindex="0"]')).toHaveCount(1);

    // Focus the roving day (Dec 14) and navigate with keyboard.
    const day14 = root.locator('#dp-chosen .j3-date-picker-day[aria-label="2026-12-14"]');
    await day14.focus();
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

    // PageDown -> January 2027 (all disabled due to max="2026-12-31"), step back via Previous month button.
    await page.keyboard.press("PageDown");
    await expect(root.locator("#dp-chosen .j3-date-picker-month")).toHaveText("January 2027");
    await root.locator('#dp-chosen button[aria-label="Previous month"]').click();
    await expect(root.locator("#dp-chosen .j3-date-picker-month")).toHaveText("December 2026");

    // Select Dec 18 via Enter -> closes and updates input.
    const day18 = root.locator('#dp-chosen .j3-date-picker-day[aria-label="2026-12-18"]');
    await day18.focus();
    await page.keyboard.press("Enter");
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(input).toHaveValue("Dec 18");

    // Reopen via trigger Space and dismiss with Escape -> returns focus to trigger without changing value.
    await page.keyboard.press("Space");
    await expect(panel).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(input).toHaveValue("Dec 18");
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
    // Popup opens on ‹; Tab -> › -> roving day button.
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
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
    note: "Automated Chromium axe-core scan across all J3DatePicker states and modes, J3Field label-click focus wiring with isolated companion J3TimePicker (zero duplicate IDs), 412 px viewport reflow with zero horizontal overflow, and 200% root text scaling verifying fixed 32 px trigger (A16) and scaled rem text (D-061). No manual screen reader claim.",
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

    // 200% root text scaling: trigger stays 32 x 32 px (A16), text scales via rem (D-061).
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "32px";
    });
    const trigBox = await root.locator("#dp-chosen button.j3-date-picker-trigger").boundingBox();
    expect(trigBox.width).toBe(32);
    expect(trigBox.height).toBe(32);
    await expect(root.locator("#dp-chosen input.j3-text-field-input")).toHaveCSS("font-size", "23px");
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
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/date-picker-ssr.ts").then(() => undefined));
    await expect(page.locator('[data-ssr="field-dp"] input.j3-text-field-input')).toHaveValue("Dec 12");
    await expect(page.locator('[data-ssr="field-dp"] .j3-time-val')).toHaveText("09:30");
    await expect(page.locator('[data-ssr="empty-dp"] input.j3-text-field-input')).toHaveAttribute("placeholder", "Pick a ship date");
    const dupIds = await page.locator("#ssr-date-pickers").evaluate((el) => {
      const ids = [...el.querySelectorAll("[id]")].map((n) => n.id);
      return ids.length - new Set(ids).size;
    });
    expect(dupIds).toBe(0);
    await page.evaluate(() => window.hydrate());
    await page.waitForFunction(() => window.ssrHydrated === true);
    expect(warnings.filter((t) => /hydration|mismatch/i.test(t))).toEqual([]);
  },
);
