import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

for (const component of ["j3radiogroup", "j3segmented"]) {
  const segmented = component === "j3segmented";
  const scope = (category, states, variants, note) => verification({ component, category, states, variants, note });
  const fixture = async page => {
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(async segmented => (await import("/tests/browser/choices.ts")).mountChoices(segmented), segmented);
    return page.locator('[data-id="field"]');
  };

  test(`${component} standalone names and field precedence`, scope("structure", ["named"], ["standalone", "in-field"],
    "Chromium accessible names from ARIA and the enclosing field."), async ({ page }) => {
    const field = await fixture(page);
    await expect(field).toHaveAccessibleName("Urgency");
    await expect.soft(page.locator('[data-id="reference"]')).toHaveAccessibleName("Delivery");
    await expect(page.locator('[data-id="direct"]')).toHaveAccessibleName("Schedule");
  });

  test(`${component} field label focuses the roving choice without selecting`, scope("keyboard", ["chosen"], ["in-field"],
    "Click the field label and inspect DOM focus and emitted events."), async ({ page }) => {
    const field = await fixture(page);
    await page.locator(".j3-field-label").click();
    await expect(field.getByRole("radio", { name: "Two" })).toBeFocused();
    expect(await page.evaluate(() => window.choices.events)).toEqual([]);
  });

  test(`${component} exposes group disabling`, scope("structure", ["disabled"], ["in-field", "fieldset"],
    "Inspect group ARIA and native button disabling."), async ({ page }) => {
    const field = await fixture(page);
    await page.evaluate(() => { window.choices.disabled = true; });
    for (const group of [field, page.locator('[data-id="locked"]')]) {
      await expect(group).toHaveAttribute("aria-disabled", "true");
      await expect(group.locator("button:enabled, button[tabindex='0']")).toHaveCount(0);
    }
  });

  test(`${component} removing focus prefers the selection then the first enabled choice`, scope("keyboard", ["chosen", "removed"], ["in-field"],
    "Replace the item list twice while focused. No selection events should fire."), async ({ page }) => {
    const field = await fixture(page);
    await field.getByRole("radio", { name: "Three" }).focus();
    await page.evaluate(() => window.choices.items.pop());
    await expect(field.getByRole("radio", { name: "Two" })).toBeFocused();
    await page.evaluate(() => window.choices.items.pop());
    await expect(field.getByRole("radio", { name: "One" })).toBeFocused();
    await expect(field.locator('[aria-checked="true"]')).toHaveCount(0);
    expect(await page.evaluate(() => window.choices.events)).toEqual([]);
  });

  test(`${component} an external model update keeps one stop until Tab leaves`, scope("keyboard", ["focused", "chosen"], ["in-field"],
    "Real Tab and Shift+Tab across a model update in Chromium."), async ({ page }) => {
    const field = await fixture(page);
    await page.locator("#before").focus();
    await page.keyboard.press("Tab");
    await page.evaluate(() => { window.choices.modelValue = "Three"; });
    await expect(field.getByRole("radio", { name: "Two" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator("#after")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(field.getByRole("radio", { name: "Three" })).toBeFocused();
    expect(await page.evaluate(() => window.choices.events)).toEqual([]);
  });

  test(`${component} forced colours preserve selection and keyboard outlines`, scope("appearance", ["chosen", "focus-visible"], ["forced-colors"],
    "Chromium dark forced colours, system palette and computed outline after Tab."), async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active", colorScheme: "dark", reducedMotion: "reduce" });
    const field = await fixture(page);
    await page.locator("#before").focus();
    await page.keyboard.press("Tab");
    const chosen = field.locator('[aria-checked="true"]');
    await expect(chosen).toBeFocused();
    if (segmented) await expect(field.locator(".j3-segmented-thumb")).toBeVisible();
    const paint = await chosen.evaluate((button, segmented) => {
      const probe = document.body.appendChild(document.createElement("span"));
      probe.style.forcedColorAdjust = "none";
      probe.style.color = "Highlight";
      probe.style.backgroundColor = "HighlightText";
      const highlight = getComputedStyle(probe).color;
      const text = getComputedStyle(probe).backgroundColor;
      probe.remove();
      const mark = button.querySelector(".j3-radio-mark");
      const fill = segmented ? getComputedStyle(button.parentElement.querySelector(".j3-segmented-thumb")) : getComputedStyle(mark, "::after");
      const style = getComputedStyle(button);
      return { highlight, text, fill: fill.backgroundColor, ink: style.color,
        canvas: getComputedStyle(mark ?? button.parentElement).backgroundColor,
        ring: [style.outlineStyle, style.outlineWidth, style.outlineOffset, style.outlineColor] };
    }, segmented);
    expect(paint.ring).toEqual(["solid", "1px", segmented ? "-1px" : "1px", paint.highlight]);
    expect(paint.fill).toBe(paint.highlight);
    expect(paint.fill).not.toBe(paint.canvas);
    if (segmented) expect(paint.ink).toBe(paint.text);
  });

  test(`${component} long labels stay within their rows`, scope("reflow", ["wrapped"], ["long-label"],
    "Measure a long word in a 120 px segment or Spanish radio labels at 320 px and 200% text."), async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await fixture(page);
    const group = page.locator('[data-id="long"]');
    if (segmented) await expect(group).toHaveClass(/j3-segmented--wrapped/);
    else await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    const rows = await group.locator("button").evaluateAll(buttons => buttons.map(button => {
      const range = document.createRange();
      range.selectNodeContents(button.querySelector(".j3-segmented-text") ?? button);
      const text = range.getBoundingClientRect();
      const box = button.getBoundingClientRect();
      return { fits: text.top >= box.top && text.bottom <= box.bottom && text.left >= box.left && text.right <= box.right,
        height: box.height };
    }));
    expect(rows.every(row => row.fits)).toBe(true);
    expect(rows[segmented ? 0 : 1].height).toBeGreaterThan(24);
    expect(await group.evaluate(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth)).toBe(true);
  });
}

test("J3Segmented invalid field uses the active frame", verification({
  component: "j3segmented", category: "appearance", states: ["invalid"], variants: ["in-field"],
  note: "Compare Chromium's computed frame with the active token and check the error association.",
}), async ({ page }) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(async () => (await import("/tests/browser/choices.ts")).mountChoices(true));
  const field = page.locator('[data-id="field"]');
  await expect(field).toHaveAccessibleDescription("Pick an urgency");
  await expect(field).toHaveAttribute("aria-invalid", "true");
  const active = await field.evaluate(el => {
    const probe = el.appendChild(document.createElement("span"));
    probe.style.color = "var(--color-v5-active)";
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  });
  await expect(field).toHaveCSS("border-color", active);
});
