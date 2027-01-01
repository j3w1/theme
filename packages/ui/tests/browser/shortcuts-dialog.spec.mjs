import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// Values read from the pinned v1.38 page's rules (docs-site-v1.38.html:1777-1780, 1754 and 1483).
const V138 = {
  text: "rgb(233, 148, 153)", canvas: "rgb(0, 0, 0)", line: "rgb(72, 43, 43)", control: "rgb(200, 26, 26)", active: "rgb(229, 57, 53)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/shortcuts-dialog.ts").then(() => undefined));
  await expect(page.locator("#open-short")).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
};

/** Each row's box, text style, and where its label and keys sit inside the scrolling body. */
const rowsOf = (dialog) => dialog.locator(".j3-shortcuts-dialog-row").evaluateAll((rows) => rows.map((row) => {
  const box = row.getBoundingClientRect();
  const label = row.querySelector(".j3-shortcuts-dialog-label").getBoundingClientRect();
  const keys = [...row.querySelectorAll("kbd")].map((key) => key.getBoundingClientRect());
  const style = getComputedStyle(row);
  return {
    top: box.top, bottom: box.bottom, height: box.height, left: box.left, right: box.right,
    font: `${style.fontSize} / ${style.lineHeight}`, color: style.color,
    labelLeft: label.left, labelRight: label.right, labelBottom: label.bottom,
    keysLeft: Math.min(...keys.map((key) => key.left)), keysRight: Math.max(...keys.map((key) => key.right)),
    keysBottom: Math.max(...keys.map((key) => key.bottom)),
    keyGaps: keys.slice(1).map((key, index) => key.left - keys[index].right),
  };
}));

const ringOf = (locator) => locator.evaluate((el) => {
  const s = getComputedStyle(el);
  return { visible: el.matches(":focus-visible"), style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset };
});

test("J3ShortcutsDialog draws v1.38's rows in both inventory states", verification({
  component: "j3shortcutsdialog", category: "rendering",
  states: ["grouped-rows", "filtered-match"], variants: ["inline-specimen"],
  note: "Chromium at 1440x900: each state's title, its 24 px rows 2 px apart at 12 / 18 px v5 text, labels at the start, J3Kbd keys 4 px apart ending at the row's end and at least 16 px from the label, inside a 300 px v5 line frame on v5 canvas.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fixture(page);
  for (const [id, title, labels, keys] of [
    ["#specimen-grouped", "Shortcuts", ["Search", "Save", "Dismiss"], ["/", "Ctrl", "S", "Esc"]],
    ["#specimen-filtered", "Shortcuts · “save”", ["Save"], ["Ctrl", "S"]],
  ]) {
    const dialog = page.locator(id);
    await expect(dialog.locator("h3")).toHaveText(title);
    await expect(dialog.locator(".j3-shortcuts-dialog-label")).toHaveText(labels);
    await expect(dialog.locator("kbd")).toHaveText(keys);
    await expect(dialog).toHaveCSS("background-color", V138.canvas);
    await expect(dialog).toHaveCSS("border-top-color", V138.line);
    expect((await dialog.boundingBox()).width).toBe(300);
    const rows = await rowsOf(dialog);
    for (const [index, row] of rows.entries()) {
      expect(row.height, `${id} row ${index}`).toBe(24);
      expect(row.font).toBe("12px / 18px");
      expect(row.color).toBe(V138.text);
      expect(row.labelLeft).toBeCloseTo(row.left, 1);
      expect(row.keysRight).toBeCloseTo(row.right, 1);
      expect(row.keysLeft - row.labelRight).toBeGreaterThanOrEqual(15.9);
      for (const gap of row.keyGaps) expect(gap).toBeCloseTo(4, 1);
      if (index) expect(row.top - rows[index - 1].bottom).toBeCloseTo(2, 1);
    }
  }
});

test("J3ShortcutsDialog opens as a modal, keeps Tab inside, and Escape returns to the opener", verification({
  component: "j3shortcutsdialog", category: "keyboard",
  states: ["open", "focus-visible"], variants: ["desktop-modal"],
  note: "Chromium at 1440x900: the live dialog in the top layer with v1.38's v5 control frame and 400 px width, focus on Close, Tab through the scrolling rows and back to Close with J3Button's 2 px and J3ScrollArea's -3 px ring, and Escape closing it with focus back on the opener.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fixture(page);
  const opener = page.locator("#open-long");
  await opener.focus();
  await page.keyboard.press("Enter");
  const dialog = page.locator("dialog#live-long[open]");
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleName("Keyboard shortcuts");
  await expect(dialog).toHaveCSS("border-top-color", V138.control);
  await expect.poll(async () => (await dialog.boundingBox()).width).toBe(400);
  const close = dialog.locator("button.j3-dialog-close");
  const viewport = dialog.locator(".j3-dialog-body > .j3-scroll-area-viewport");
  await expect(viewport).toHaveAttribute("tabindex", "0");
  await expect(close).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(viewport).toBeFocused();
  expect(await ringOf(viewport)).toEqual({ visible: true, style: "solid", width: "1px", color: V138.active, offset: "-3px" });
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  expect(await ringOf(close)).toEqual({ visible: true, style: "solid", width: "1px", color: V138.active, offset: "2px" });
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test("J3ShortcutsDialog keeps long labels and many keys inside the frame on a phone and at 200 % text", verification({
  component: "j3shortcutsdialog", category: "reflow",
  states: ["open"], variants: ["desktop-1440", "phone-412-touch", "text-scale-100", "text-scale-200"],
  note: "Chromium at 1440x900 and 412x915 touch, at 100 % and 200 % root font size: a sentence label, an unbroken 96-character label, a row of eight keys and 43 rows. Every label and key stays inside its row without touching, rows never overlap, nothing overflows sideways, and the rows scroll inside the dialog while the dialog stays on screen.",
}), async ({ browser }, testInfo) => {
  for (const [name, options] of [
    ["desktop", { viewport: { width: 1440, height: 900 } }],
    ["phone", { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true }],
  ]) {
    const context = await browser.newContext({ baseURL: testInfo.project.use.baseURL, colorScheme: "dark", reducedMotion: "reduce", ...options });
    const page = await context.newPage();
    try {
      await fixture(page);
      for (const scale of [1, 2]) {
        const label = `${name} at ${scale * 100} %`;
        await page.evaluate((size) => { document.documentElement.style.fontSize = size; }, `${scale * 16}px`);
        await page.locator("#open-long").click();
        const dialog = page.locator("dialog#live-long[open]");
        await expect(dialog).toBeVisible();
        const rows = await rowsOf(dialog);
        expect(rows).toHaveLength(43);
        for (const [index, row] of rows.entries()) {
          const at = `${label}, row ${index}`;
          expect(row.labelLeft, at).toBeGreaterThanOrEqual(row.left - 0.5);
          expect(row.keysRight, at).toBeLessThanOrEqual(row.right + 0.5);
          expect(row.keysLeft - row.labelRight, at).toBeGreaterThanOrEqual(8);
          expect(Math.max(row.labelBottom, row.keysBottom), at).toBeLessThanOrEqual(row.bottom + 0.5);
          if (index) expect(row.top, at).toBeGreaterThanOrEqual(rows[index - 1].bottom);
        }
        const sizes = await dialog.evaluate((el) => {
          const viewport = el.querySelector(".j3-dialog-body > .j3-scroll-area-viewport");
          const box = el.getBoundingClientRect();
          return {
            sideways: Math.max(el.scrollWidth - el.clientWidth, viewport.scrollWidth - viewport.clientWidth),
            scrolls: viewport.scrollHeight > viewport.clientHeight,
            onScreen: box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight,
          };
        });
        expect(sizes, label).toEqual({ sideways: 0, scrolls: true, onScreen: true });
        await dialog.locator("button.j3-dialog-close").click();
        await expect(dialog).toBeHidden();
      }
    } finally {
      await context.close();
    }
  }
});

test("J3ShortcutsDialog hydrates both states from server markup without a warning", verification({
  component: "j3shortcutsdialog", category: "rendering",
  states: ["grouped-rows", "filtered-match"], variants: ["ssr-hydration"],
  note: "Chromium: @vue/server-renderer output for both states, then createSSRApp hydration with no console warning or error.",
}), async ({ page }) => {
  const issues = [];
  page.on("console", (message) => { if (["warning", "error"].includes(message.type())) issues.push(message.text()); });
  page.on("pageerror", (error) => issues.push(String(error)));
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/shortcuts-dialog-ssr.ts").then(() => undefined));
  const html = await page.evaluate(() => window.ssrHtml);
  expect(html).toContain("Shortcuts · “save”");
  expect(html).toContain("Dismiss");
  await page.evaluate(() => window.hydrate());
  expect(await page.evaluate(() => window.ssrHydrated)).toBe(true);
  await expect(page.locator("#ssr-grouped .j3-shortcuts-dialog-row")).toHaveCount(3);
  await expect(page.locator("#ssr-filtered .j3-shortcuts-dialog-row")).toHaveCount(1);
  expect(issues).toEqual([]);
});
