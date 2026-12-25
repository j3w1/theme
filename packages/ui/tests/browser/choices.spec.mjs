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

  test(`${component} reordering keeps the focused key`, scope("keyboard", ["focused", "chosen"], ["in-field"],
    "Move a focused, unselected button to the end of the reactive list in Chromium."), async ({ page }) => {
    const field = await fixture(page);
    const one = field.getByRole("radio", { name: "One" });
    await one.focus();
    await page.evaluate(() => {
      const { items } = window.choices;
      items.push(...items.splice(1, 1));
    });
    await expect(field.getByRole("radio").last()).toHaveAccessibleName("One");
    await expect(one).toBeFocused();
    await expect(field.locator('[tabindex="0"]')).toHaveAccessibleName("One");
    await expect(field.locator('[aria-checked="true"]')).toHaveAccessibleName("Two");
    expect(await page.evaluate(() => window.choices.events)).toEqual([]);
  });

  test(`${component} changing a focused value in place restores the selected stop`, scope("keyboard", ["focused", "chosen"], ["in-field"],
    "Change the reactive object's key without replacing the list or its label."), async ({ page }) => {
    const field = await fixture(page);
    await page.evaluate(() => { window.choices.items[3] = { label: "Three", value: 3 }; });
    await field.getByRole("radio", { name: "Three" }).focus();
    await page.evaluate(() => { window.choices.items[3].value = 4; });
    await expect(field.getByRole("radio", { name: "Two" })).toBeFocused();
    await expect(field.locator('[tabindex="0"]')).toHaveAccessibleName("Two");
    expect(await page.evaluate(() => window.choices.events)).toEqual([]);
  });

  test(`${component} removal respects external focus after nextTick`, scope("keyboard", ["focused", "removed"], ["in-field"],
    "The parent moves focus to a sibling button after Vue patches the choices."), async ({ page }) => {
    const field = await fixture(page);
    await field.getByRole("radio", { name: "Three" }).focus();
    await page.evaluate(() => window.removeAndFocusBefore());
    await expect(page.locator("#before")).toBeFocused();
    await expect(field.locator('[tabindex="0"]')).toHaveAccessibleName("Two");
    expect(await page.evaluate(() => window.choices.events)).toEqual([]);
  });

  test(`${component} reordering respects a deliberate move to another choice after nextTick`, scope("keyboard", ["focused", "chosen"], ["in-field"],
    "The parent moves the focused choice to the end, then focuses a different choice after Vue patches (#225 review a6)."), async ({ page }) => {
    const field = await fixture(page);
    await field.getByRole("radio", { name: "One" }).focus();
    await page.evaluate(() => window.reorderAndFocus("field", "Three"));
    await expect(field.getByRole("radio", { name: "Three" })).toBeFocused();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await expect(field.getByRole("radio", { name: "Three" })).toBeFocused();
    await expect(field.locator('[tabindex="0"]')).toHaveAccessibleName("Three");
    await expect(field.locator('[aria-checked="true"]')).toHaveAccessibleName("Two");
    expect(await page.evaluate(() => window.choices.events)).toEqual([]);
  });

  test(`${component} reordering respects a deliberately focused document body after nextTick`, scope("keyboard", ["focused", "chosen"], ["in-field"],
    "The parent moves the focused choice to the end, then focuses the body (tabindex -1) after Vue patches (#225 review a7)."), async ({ page }) => {
    const field = await fixture(page);
    await field.getByRole("radio", { name: "One" }).focus();
    await page.evaluate(() => window.reorderAndFocusBody());
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    expect(await page.evaluate(() => document.activeElement === document.body && document.body.matches(":focus"))).toBe(true);
    await expect(field.locator('[aria-checked="true"]')).toHaveAccessibleName("Two");
    expect(await page.evaluate(() => window.choices.events)).toEqual([]);
  });

  test(`${component} reordering survives the page removing its body before recovery`, scope("keyboard", ["focused", "chosen"], ["in-field"],
    "The parent moves the focused choice to the end, then removes document.body after Vue patches (#225 review a8)."), async ({ page }) => {
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const field = await fixture(page);
    await field.getByRole("radio", { name: "One" }).focus();
    expect(await page.evaluate(() => window.reorderAndRemoveBody())).toBe(true);
    expect(errors).toEqual([]);
    await expect(field.locator('[aria-checked="true"]')).toHaveAccessibleName("Two");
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
      probe.style.borderColor = "Canvas";
      const canvas = getComputedStyle(probe).borderTopColor;
      const highlight = getComputedStyle(probe).color;
      const text = getComputedStyle(probe).backgroundColor;
      probe.remove();
      const mark = button.querySelector(".j3-radio-mark");
      const fill = segmented ? getComputedStyle(button.parentElement.querySelector(".j3-segmented-thumb")) : getComputedStyle(mark, "::after");
      const style = getComputedStyle(button);
      return { highlight, text, fill: fill.backgroundColor, ink: style.color, gap: fill.border, systemCanvas: canvas,
        canvas: getComputedStyle(mark ?? button.parentElement).backgroundColor,
        ring: [style.outlineStyle, style.outlineWidth, style.outlineOffset, style.outlineColor] };
    }, segmented);
    expect(paint.ring).toEqual(["solid", "1px", segmented ? "-1px" : "1px", paint.highlight]);
    expect(paint.fill).toBe(paint.highlight);
    expect(paint.fill).not.toBe(paint.canvas);
    if (segmented) {
      expect(paint.ink).toBe(paint.text);
      expect(paint.gap).toBe(`2px solid ${paint.systemCanvas}`);
    }
  });

  test(`${component} long labels stay within their rows`, scope("reflow", ["wrapped"], ["long-label"],
    "Measure a long word in a 120 px segment or Spanish radio labels at 320 px and 200% text."), async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await fixture(page);
    const group = page.locator('[data-id="long"]');
    if (segmented) {
      await expect(group).toHaveClass(/j3-segmented--wrapped/);
      const rows = await group.locator("button").evaluateAll(buttons => buttons.map(button => {
        const range = document.createRange();
        range.selectNodeContents(button.querySelector(".j3-segmented-text") ?? button);
        const text = range.getBoundingClientRect();
        const box = button.getBoundingClientRect();
        return { fits: text.top >= box.top && text.bottom <= box.bottom && text.left >= box.left && text.right <= box.right,
          height: box.height };
      }));
      expect(rows.every(row => row.fits)).toBe(true);
      expect(rows[0].height).toBeGreaterThan(24);
    } else {
      // A68/A69 (approved Rule 8 update): single-line radio rows stay 24 px with the label centred at 200% text;
      // wrapped long labels at 320 px grow to 24 + (lines - 1) * line-height so no row's lines overlap the next row.
      await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
      const rows = await group.locator("button").evaluateAll(buttons => buttons.map(button => {
        const label = button.querySelector(".j3-radio-label");
        const box = button.getBoundingClientRect();
        const labelBox = label.getBoundingClientRect();
        const style = getComputedStyle(button);
        const lineHeight = parseFloat(style.lineHeight);
        const fontSize = parseFloat(style.fontSize);
        const range = document.createRange();
        range.selectNodeContents(label);
        const text = range.getBoundingClientRect();
        const lines = Math.round(labelBox.height / lineHeight);
        const halfLeading = (lineHeight - fontSize) / 2;
        return {
          height: box.height,
          lineHeight,
          lines,
          rowCenter: (box.top + box.bottom) / 2,
          labelCenter: (labelBox.top + labelBox.bottom) / 2,
          horizontalFits: text.left >= box.left && text.right <= box.right,
          firstLineTop: labelBox.top + halfLeading,
          lastLineBottom: labelBox.bottom - halfLeading,
        };
      }));
      expect(rows.every(row => row.horizontalFits)).toBe(true);
      expect(rows[0].lines).toBe(1);
      expect(rows[0].height).toBe(24);
      expect(Math.abs(rows[0].labelCenter - rows[0].rowCenter)).toBeLessThanOrEqual(0.5);
      expect(rows[1].lines).toBeGreaterThan(1);
      for (const row of rows) {
        const expected = 24 + (row.lines - 1) * row.lineHeight;
        expect(Math.abs(row.height - expected)).toBeLessThanOrEqual(1);
      }
      for (let i = 0; i < rows.length - 1; i++) {
        expect(rows[i].lastLineBottom).toBeLessThanOrEqual(rows[i + 1].firstLineTop + 0.5);
      }
    }
    expect(await group.evaluate(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth)).toBe(true);
  });
}

for (const hasTouch of [false, true]) {
  test.describe(hasTouch ? "touch rail" : "desktop track", () => {
    test.use({ hasTouch, viewport: { width: 320, height: 740 } });
    test("J3Segmented contains short and long labels at 200% text", verification({
      component: "j3segmented", category: "reflow", states: ["chosen"], variants: [hasTouch ? "coarse-pointer" : "desktop"],
      note: "Chromium at 320 px. Check text, buttons, frame and the overflowing touch viewport after doubling the root font size.",
    }), async ({ page }) => {
      await page.goto("/tests/browser/harness.html");
      await page.evaluate(async () => {
        document.documentElement.style.fontSize = "200%";
        (await import("/tests/browser/choices.ts")).mountChoices(true);
        window.choices.items = ["Yes", "No"];
        window.choices.modelValue = "Yes";
      });
      for (const id of ["direct", "long"]) {
        const group = page.locator(`[data-id="${id}"]`);
        if (hasTouch) {
          const viewport = page.locator(`.j3-scroll-area-viewport:has([data-id="${id}"])`);
          await viewport.evaluate(el => { el.parentElement.style.width = "80px"; });
          expect(await viewport.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
        }
        const wrapped = !hasTouch && id === "long";
        if (wrapped) await expect(group).toHaveClass(/j3-segmented--wrapped/);
        else await expect(group).not.toHaveClass(/j3-segmented--wrapped/);
        if (wrapped) {
          const bounds = await group.evaluate(el => {
            const frame = el.getBoundingClientRect();
            const viewport = el.closest(".j3-scroll-area-viewport")?.getBoundingClientRect();
            return [...el.querySelectorAll("button")].map(button => {
              const box = button.getBoundingClientRect();
              const range = document.createRange();
              range.selectNodeContents(button.querySelector(".j3-segmented-text"));
              const text = range.getBoundingClientRect();
              return {
                lineFits: box.height >= parseFloat(getComputedStyle(button).lineHeight),
                textFits: text.top >= box.top && text.bottom <= box.bottom,
                buttonFits: box.top >= frame.top && box.bottom <= frame.bottom,
                frameFits: !viewport || (frame.top >= viewport.top && frame.bottom <= viewport.bottom),
              };
            });
          });
          expect.soft(bounds, id).toEqual(Array.from({ length: 3 },
            () => ({ lineFits: true, textFits: true, buttonFits: true, frameFits: true })));
        } else {
          // A69(2): unwrapped J3Segmented stays a fixed 24 px root with 22 px nowrap options at 200 % text.
          const bounds = await group.evaluate(el => {
            const frame = el.getBoundingClientRect();
            const viewport = el.closest(".j3-scroll-area-viewport")?.getBoundingClientRect();
            return [...el.querySelectorAll("button")].map(button => {
              const box = button.getBoundingClientRect();
              const labelBox = button.querySelector(".j3-segmented-label").getBoundingClientRect();
              const boxCenter = (box.top + box.bottom) / 2;
              const labelCenter = (labelBox.top + labelBox.bottom) / 2;
              return {
                frameHeight: frame.height,
                buttonHeight: box.height,
                whiteSpace: getComputedStyle(button).whiteSpace,
                labelCentred: Math.abs(labelCenter - boxCenter) <= 0.5,
                buttonFits: box.top >= frame.top && box.bottom <= frame.bottom,
                frameFits: !viewport || (frame.top >= viewport.top && frame.bottom <= viewport.bottom),
              };
            });
          });
          expect.soft(bounds, id).toEqual(Array.from({ length: id === "long" ? 3 : 2 },
            () => ({ frameHeight: 24, buttonHeight: 22, whiteSpace: "nowrap", labelCentred: true, buttonFits: true, frameFits: true })));
        }
      }
    });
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
