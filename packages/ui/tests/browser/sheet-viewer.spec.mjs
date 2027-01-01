import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  canvas: "rgb(0, 0, 0)",
  raised: "rgb(0, 0, 0)",
  strip: "rgb(13, 7, 7)",
  dataRule: "rgb(36, 20, 20)",
  select: "rgb(66, 15, 12)",
  heading: "rgb(244, 238, 238)",
  active: "rgb(229, 57, 53)",
};
const component = "j3sheetviewer";

const open = async (page, file = "sheet-viewer") => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(path => import(path).then(() => undefined), `/tests/browser/${file}.ts`);
};
const sheet = async (page, id = "sheet-main") => {
  await open(page);
  const root = page.locator(`#${id}`);
  await root.scrollIntoViewIfNeeded();
  return {
    root,
    view: root.locator(".j3-sheet-viewer-scroll > .j3-scroll-area-viewport"),
    cell: (r, c) => root.locator(`tr[data-row="${r}"] td`).nth(c),
    head: c => root.locator("thead th").nth(c),
    ref: root.locator(".j3-chip"),
    summary: root.locator(".j3-sheet-viewer-summary"),
  };
};
const drag = async (page, from, to, steps = 4) => {
  const [a, b] = [await from.boundingBox(), await to.boundingBox()];
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps });
};

test("J3SheetViewer draws the v5 frame, frozen cells, hover, selection and focus ring", verification({
  component, category: "appearance",
  states: ["multi-sheet-workbook", "hover", "selected", "focus-visible", "loading", "error", "empty"], variants: ["desktop", "narrow"],
  note: "Chromium computed styles of the bar, heading, frozen column, selected and active cells, Full screen hover and pressed fill, and focus ring; geometry of the frozen parts while scrolled; centred error and empty states. No pixel comparison.",
}), async ({ page }) => {
  const { root, view, cell, head } = await sheet(page);
  const own = page.viewportSize();
  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `overflow at ${width} px`).toBeLessThanOrEqual(0);
  }
  await page.setViewportSize(own);
  await root.scrollIntoViewIfNeeded();
  await expect(root.locator(".j3-sheet-viewer-bar")).toHaveCSS("background-color", V5.raised);
  await expect(root.locator(".j3-sheet-viewer-bar")).toHaveCSS("border-bottom-color", V5.dataRule);
  await expect(root.locator(".j3-sheet-viewer-scroll")).toHaveCSS("height", "240px");
  await expect(head(2)).toHaveCSS("background-color", V5.canvas);
  await expect(cell(1, 0)).toHaveCSS("background-color", V5.raised);
  await expect(cell(1, 3)).toHaveCSS("text-align", "right");
  // A474: numbers take the text colour like the other cells, not the light heading colour.
  const ink = await cell(1, 1).evaluate(el => getComputedStyle(el).color);
  expect(ink).not.toBe(V5.heading);
  await expect(cell(1, 3)).toHaveCSS("color", ink);
  await expect(cell(1, 1)).toHaveCSS("text-align", "left");
  await expect(cell(0, 0)).toHaveCSS("background-color", V5.select);
  await expect(cell(0, 0)).toHaveCSS("outline-color", V5.active);

  // The heading, row numbers and first column hold their place while the sheet scrolls both ways.
  const corner = await head(0).boundingBox();
  const first = await head(1).boundingBox();
  await view.evaluate(el => { el.scrollTop = 60; el.scrollLeft = 90; });
  expect(await head(0).boundingBox()).toEqual(corner);
  expect(await head(1).boundingBox()).toEqual(first);
  await view.evaluate(el => { el.scrollTop = 0; el.scrollLeft = 0; });

  const full = root.locator(".j3-sheet-viewer-full");
  await full.hover();
  await expect(full).toHaveCSS("background-color", V5.strip);
  await full.click();
  await page.mouse.move(0, 0);
  await expect(full).toHaveCSS("background-color", V5.select);
  await page.keyboard.press("Escape");

  await page.locator("#before").focus();
  await page.keyboard.press("Tab");
  await expect(root).toBeFocused();
  await expect(root).toHaveCSS("outline", `1px solid ${V5.active}`);
  await expect(root).toHaveCSS("outline-offset", "2px");
  // A press on the unfocused viewer focuses it without a ring.
  await page.evaluate(() => document.activeElement?.blur());
  await cell(1, 0).click();
  await expect(root).toBeFocused();
  await expect(root).toHaveCSS("outline-style", "none");

  for (const [id, inner] of [["sheet-error", ".j3-error-state-title"], ["sheet-empty", ".j3-empty-state"]]) {
    const [outer, box] = [await page.locator(`#${id}`).boundingBox(), await page.locator(`#${id} ${inner}`).boundingBox()];
    expect(Math.abs(outer.x + outer.width / 2 - box.x - box.width / 2), `${id} centred`).toBeLessThanOrEqual(1);
  }
  await page.locator("#sheet-error button").click();
  await expect(page.locator("#sheet-retried")).toHaveText("1");
  await expect(page.locator("#sheet-loading .j3-skeleton")).toBeVisible();
});

test("J3SheetViewer never widens the page when the window gets narrower, even before its bars are measured again", verification({
  component, category: "reflow",
  states: ["multi-sheet-workbook"], variants: ["desktop"],
  note: "Chromium page width at 412 px right after 1440 px, with every ResizeObserver callback held back, so the sideways bars still have their old length. No claim about what is painted.",
}), async ({ page }) => {
  await page.addInitScript(() => {
    const Native = window.ResizeObserver;
    window.ResizeObserver = class extends Native {
      constructor(callback) { super((...args) => { if (!window.holdResize) callback(...args); }); }
    };
  });
  await sheet(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.evaluate(() => { window.holdResize = true; });
  await page.setViewportSize({ width: 412, height: 900 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), "overflow at 412 px").toBeLessThanOrEqual(0);
  // The old length is still there, or this test would show nothing.
  const ends = await page.locator(".j3-sheet-viewer-scroll > .j3-scroll-area-gutter--across > .j3-scroll-area-thumb")
    .evaluateAll(thumbs => thumbs.map(thumb => thumb.getBoundingClientRect().right));
  expect(Math.max(...ends)).toBeGreaterThan(412);
});

test("J3SheetViewer selects by mouse and keyboard, copies tab-separated text and fills the screen", verification({
  component, category: "keyboard",
  states: ["range", "additive-range", "column", "all", "copy", "full-screen"], variants: ["mouse", "keyboard"],
  note: "Chromium mouse drag, Shift and Ctrl presses, heading press, Escape during a drag, spreadsheet keys, clipboard text, F and Escape for full screen, and Tab out of the grid. Screen readers are not covered.",
}), async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const { root, cell, head, ref, summary } = await sheet(page);
  await drag(page, cell(0, 0), cell(2, 1));
  await page.mouse.up();
  await expect(root.locator('td[aria-selected="true"]')).toHaveCount(6);
  await expect(ref).toHaveText("B3");
  await expect(page.locator("#sheet-selected")).toHaveText('Container Goods|B3|Shelf bracket steel pair|[{"top":0,"bottom":2,"left":0,"right":1}]');
  await page.keyboard.press("Control+c");
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe("NP-101\tCeramic mug set 350 ml\nNP-102\tDisplay tray matte black\nNP-104\tShelf bracket steel pair");

  // Escape during a drag puts the earlier selection back.
  await drag(page, cell(1, 0), cell(1, 1));
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(root.locator('td[aria-selected="true"]')).toHaveCount(6);

  await cell(3, 0).click({ modifiers: ["Control"] });
  await expect(root.locator('td[aria-selected="true"]')).toHaveCount(7);
  await head(4).click();
  await expect(root.locator('td[aria-selected="true"]')).toHaveCount(7);
  await expect(ref).toHaveText("D7");
  await page.keyboard.press("Control+Home");
  await expect(ref).toHaveText("A1");
  await page.keyboard.press("Control+End");
  await expect(ref).toHaveText("G7");
  await expect(cell(6, 6)).toBeInViewport();
  await page.keyboard.press("Control+a");
  await expect(summary).toContainText("Count 49");

  await page.keyboard.press("f");
  const size = page.viewportSize();
  await expect.poll(() => root.boundingBox()).toEqual({ x: 0, y: 0, width: size.width, height: size.height });
  await page.keyboard.press("Escape");
  await expect(root).not.toHaveClass(/--full/);
  await expect(summary).toContainText("Count 49");

  await root.focus();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Tab");
  await expect(root.getByRole("button", { name: "Copy selection" })).toBeFocused();

  await root.getByRole("tab", { name: "FX Splits" }).click();
  await expect(ref).toHaveText("A1");
  await expect(root.locator("tbody tr")).toHaveCount(3);
});

test("J3SheetViewer opens its shortcuts sheet in the page and in full screen", verification({
  component, category: "keyboard",
  states: ["shortcuts", "full-screen"], variants: ["default"],
  note: "Chromium: the ? button and key open the sheet, ? and Escape close it and focus returns; the grid stays still behind it; in full screen Escape closes only the sheet first. At both sizes and at 200 % text the sheet stays inside the page.",
}), async ({ page }) => {
  const { root, ref } = await sheet(page);
  const dialog = page.getByRole("dialog", { name: "Keyboard shortcuts" });
  const help = root.getByRole("button", { name: "Keyboard shortcuts" });
  await help.focus();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".j3-shortcuts-dialog-row")).toHaveCount(7);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Control+a");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(help).toBeFocused();
  await expect(ref).toHaveText("A1");
  await expect(root.locator('td[aria-selected="true"]')).toHaveCount(1);

  await root.focus();
  await page.keyboard.press("f");
  await page.keyboard.press("?");
  await expect(dialog).toBeVisible();
  // The sheet draws above the full-screen viewer and keeps Tab inside itself.
  expect(await dialog.evaluate((el) => {
    const box = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
  })).toBe(true);
  for (let step = 0; step < 3; step += 1) {
    await page.keyboard.press("Tab");
    expect(await dialog.evaluate(el => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(root).toHaveClass(/--full/);
  await expect(root).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(root).not.toHaveClass(/--full/);

  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  await root.focus();
  await page.keyboard.press("?");
  await expect(dialog).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  const box = await dialog.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width);
  await page.keyboard.press("?");
  await expect(dialog).toBeHidden();
});

test("J3SheetViewer keeps a 10,000-row sheet light while scrolling and dragging past its edge", verification({
  component, category: "rendering",
  states: ["long-sheet", "drag-scroll"], variants: ["10000-rows"],
  note: "Chromium counts drawn rows, checks a row's position after a long scroll and key jump, that a drag held below the edge scrolls and selects, and that the frozen heading stays. Speed is measured by hand, not asserted.",
}), async ({ page }) => {
  const { root, view, cell, ref } = await sheet(page, "sheet-long");
  await cell(0, 0).click();
  await page.keyboard.press("Control+End");
  await expect(ref).toHaveText("F10000");
  await expect(cell(9999, 5)).toBeInViewport();
  expect(await root.locator("tr[data-row]").count()).toBeLessThan(60);
  await page.keyboard.press("Control+Home");
  await expect(cell(0, 0)).toBeInViewport();
  await view.evaluate(el => { el.scrollTop = el.scrollHeight / 2; });
  await expect(cell(5000, 0)).toBeAttached();

  await view.evaluate(el => { el.scrollTop = 0; });
  await expect(cell(1, 1)).toBeVisible();
  const box = await view.boundingBox();
  const start = await cell(1, 1).boundingBox();
  await page.mouse.move(start.x + 20, start.y + 10);
  await page.mouse.down();
  await page.mouse.move(start.x + 20, box.y + box.height + 30, { steps: 3 });
  await expect.poll(() => view.evaluate(el => el.scrollTop)).toBeGreaterThan(400);
  await page.mouse.up();
  const end = Number((await ref.textContent()).slice(1));
  expect(end).toBeGreaterThan(15);
  await expect(cell(end - 1, 1)).toHaveAttribute("aria-selected", "true");
});

test("J3SheetViewer lines up the frozen columns of a long sheet and keeps its column widths while scrolling", verification({
  component, category: "rendering",
  states: ["long-sheet", "scrolled"], variants: ["10000-rows", "text-scale-2", "forced-colors"],
  note: "Chromium boxes of the row numbers, the first column and its heading at text sizes 1 and 2, column widths before and after a far row with a long value is drawn, and the heading separator's fill in forced colours.",
}), async ({ page }) => {
  const { root, view, cell, head } = await sheet(page, "sheet-long");
  const box = async target => { const b = await target.boundingBox(); return [b.x, b.x + b.width]; };
  for (const scale of ["100%", "200%"]) {
    await page.evaluate(size => { document.documentElement.style.fontSize = size; }, scale);
    await view.evaluate(el => { el.scrollTop = 0; el.scrollLeft = 0; });
    await expect(cell(1, 0)).toBeVisible();
    const widths = () => root.locator("thead th").evaluateAll(all => all.map(el => el.getBoundingClientRect().width));
    const before = await widths();
    // Sideways, the first column sticks at its own offset: no slit beside the row numbers, no step under its heading.
    await view.evaluate(el => { el.scrollLeft = 200; });
    const [number, first, heading] = [await box(root.locator('tr[data-row="1"] th')), await box(cell(1, 0)), await box(head(1))];
    expect(Math.abs(first[0] - number[1]), `gap at ${scale}`).toBeLessThan(0.1);
    expect(Math.abs(first[0] - heading[0]), `step at ${scale}`).toBeLessThan(0.1);
    await view.evaluate(el => { el.scrollTop = (6000 / 10000) * (el.scrollHeight - el.clientHeight); });
    await expect(cell(6000, 1)).toBeAttached();
    expect(await widths(), `widths at ${scale}`).toEqual(before);
  }
  await page.emulateMedia({ forcedColors: "active" });
  const separator = await head(2).evaluate(el => { const s = getComputedStyle(el, "::before"); return [s.width, s.backgroundColor, s.backgroundImage.startsWith("linear-gradient")]; });
  expect(separator).toEqual(["3px", "rgba(0, 0, 0, 0)", true]);
});

test("J3SheetViewer keeps the column widths of a long sheet for text past the limit and mixed columns, by mouse and by touch", verification({
  component, category: "rendering",
  states: ["long-sheet", "scrolled"], variants: ["10000-rows", "mixed-columns", "fine-pointer", "coarse-pointer", "text-scale-2"],
  note: "Chromium heading widths at text sizes 1 and 2 with a mouse and with touch emulation at 412 px. A 10,000-row sheet: the same at the top, where a 63-character description is drawn, and at the last, longest row reference. A 1,000-row sheet: the same where a number column draws a blank and where one draws a text cell.",
}), async ({ browser }) => {
  for (const [pointer, options] of [["mouse", {}], ["touch", { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true }]]) {
    const context = await browser.newContext(options);
    const page = await context.newPage();
    try {
      for (const [id, last, far] of [
        ["sheet-long", 9999, { "long text": 8000, "last reference": 9999 }],
        ["sheet-mixed", 999, { "blank in a number column": 400, "text in a number column": 700 }],
      ]) {
        const { root, view, cell } = await sheet(page, id);
        expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(pointer === "touch");
        for (const scale of ["100%", "200%"]) {
          await page.evaluate(size => { document.documentElement.style.fontSize = size; }, scale);
          const widths = async row => {
            await view.evaluate((el, part) => { el.scrollTop = part * (el.scrollHeight - el.clientHeight); }, row / last);
            await expect(cell(row, 1)).toBeAttached();
            return root.locator("thead th").evaluateAll(all => all.map(el => el.getBoundingClientRect().width));
          };
          const top = await widths(0);
          // Soft, so one run shows each pointer and text size.
          for (const [what, row] of Object.entries(far)) {
            expect.soft(await widths(row), `${what}, ${pointer} at ${scale}`).toEqual(top);
          }
        }
      }
    } finally {
      await context.close();
    }
  }
});

test("J3SheetViewer works by touch: a drag scrolls, a long press shows handles that extend", verification({
  component, category: "rendering",
  states: ["tap", "scroll", "long-press", "handles"], variants: ["coarse-pointer"],
  note: "Chromium touch emulation at 412 px through the DevTools protocol: a finger drag scrolls without selecting, a 420 ms press shows two 44 px handles, and dragging the end handle widens the selection. No physical phone.",
}), async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  try {
    const { root, view, cell, ref } = await sheet(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const client = await context.newCDPSession(page);
    const touch = (type, x, y) => client.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    const middle = async target => { const b = await target.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };

    await cell(1, 0).tap();
    await expect(ref).toHaveText("A2");
    const [sx, sy] = await middle(cell(4, 1));
    await touch("touchStart", sx, sy);
    for (let i = 1; i <= 8; i++) await touch("touchMove", sx - i * 15, sy);
    await touch("touchEnd");
    await expect.poll(() => view.evaluate(el => el.scrollLeft)).toBeGreaterThan(20);
    await expect(root.locator(".j3-sheet-viewer-handle")).toHaveCount(0);
    await view.evaluate(el => { el.scrollLeft = 0; });

    const [x, y] = await middle(cell(1, 0));
    await touch("touchStart", x, y);
    const handles = root.locator(".j3-sheet-viewer-handle");
    await expect(handles).toHaveCount(2);
    await touch("touchEnd");
    await expect(handles).toHaveCount(2);
    const box = await handles.last().boundingBox();
    expect([box.width, box.height]).toEqual([44, 44]);
    const [hx, hy] = await middle(handles.last());
    const [tx, ty] = await middle(cell(3, 0));
    await touch("touchStart", hx, hy);
    await touch("touchMove", (hx + tx) / 2, (hy + ty) / 2);
    await touch("touchMove", tx, ty);
    await touch("touchEnd");
    await expect(ref).toHaveText("A4");
    await expect(root.locator('td[aria-selected="true"]')).toHaveCount(3);
  } finally {
    await context.close();
  }
});

test("J3SheetViewer keeps selection and focus visible in forced colours and passes axe", verification({
  component, category: "axe",
  states: ["forced-colors", "selected", "active", "focus-visible", "reduced-motion"], variants: ["desktop"],
  note: "Chromium forced-colours emulation: the selected fill, the active cell's outline and the root ring are drawn; axe finds no violation in the fixture. The component adds no motion of its own.",
}), async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  const { root, cell } = await sheet(page);
  await page.locator("#before").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+ArrowDown");
  await expect(root).toHaveCSS("outline-style", "solid");
  await expect(root).toHaveCSS("outline-width", "1px");
  const fills = await cell(0, 0).evaluate((el, other) => [getComputedStyle(el).backgroundColor, getComputedStyle(other).backgroundColor], await cell(3, 0).elementHandle());
  expect(fills[0]).not.toBe(fills[1]);
  await expect(cell(1, 0)).toHaveCSS("outline-style", "solid");
  await expect(cell(1, 0)).toHaveCSS("outline-width", "2px");
  await page.emulateMedia({ forcedColors: "none" });
  const { violations } = await new AxeBuilder({ page }).include("#sheet-viewer-fixture").analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes[0].html.slice(0, 160)])).toEqual([]);
});

test("J3SheetViewer renders on the server and hydrates without warnings", verification({
  component, category: "rendering",
  states: ["ssr", "hydrate"], variants: ["workbook", "long-sheet", "loading", "error", "empty"],
  note: "Vue server renderer in Chromium: the grid is in the server markup, hydration logs no error or warning, and keys work after it.",
}), async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (["error", "warning"].includes(message.type())) errors.push(message.text()); });
  await open(page, "sheet-viewer-ssr");
  expect(await page.evaluate(() => window.ssrHtml)).toContain('role="grid"');
  await page.evaluate(() => window.hydrate());
  await page.locator("#ssr-sheet").focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("#ssr-sheet .j3-chip")).toHaveText("A2");
  expect(errors).toEqual([]);
});
