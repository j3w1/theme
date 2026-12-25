import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38 final cascade values measured in Chromium on docs-site-v1.38.html at 1440 px.
const V138 = {
  canvas: "rgb(0, 0, 0)",
  track: "rgb(36, 20, 20)",
  line: "rgb(72, 43, 43)",
  muted: "rgb(212, 134, 139)",
  text: "rgb(233, 148, 153)",
  bright: "rgb(255, 162, 167)",
  heading: "rgb(244, 238, 238)",
  green: "rgb(130, 217, 160)",
  gold: "rgb(242, 198, 114)",
  danger: "rgb(240, 113, 120)",
  sky: "rgb(130, 180, 255)",
  accent: "rgb(247, 63, 53)",
  active: "rgb(229, 57, 53)",
  focus: "rgb(229, 57, 53)",
  select: "rgb(66, 15, 12)",
  diffAdd: "rgb(15, 42, 23)",
  diffRemove: "rgb(58, 17, 16)",
  diffChange: "rgb(42, 34, 16)",
  syntaxString: "rgb(126, 227, 168)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/diff-terminal.ts").then(() => undefined));
  const root = page.locator("#diff-terminal");
  await expect(root.locator("#diff-added")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) =>
  locator.evaluate((el, properties) => {
    const style = getComputedStyle(el);
    return Object.fromEntries(properties.map((name) => [name, style.getPropertyValue(name)]));
  }, properties);

test("J3DiffView matches v1.38 computed styles for Added, Removed, Changed, Context and Split modes", verification({
  component: "j3diffview",
  category: "appearance",
  states: ["added", "removed", "changed", "context", "split"],
  variants: ["unified", "split", "word-mark"],
  note: "Chromium computed styles for J3DiffView unified states (inventory C6 row 14) and split Before/After layout against v1.38 final cascade (A15) and D-061 text sizes; D-066/D-067/D-068 custom-property bindings verified when tokens are defined.",
}), async ({ page }) => {
  const root = await fixture(page);

  expect(await styleOf(root.locator("#diff-added"), [
    "background-color", "border-top-width", "border-top-color", "border-radius",
    "padding-top", "padding-left", "font-size", "line-height", "color",
  ])).toEqual({
    "background-color": V138.canvas,
    "border-top-width": "1px",
    "border-top-color": V138.track,
    "border-radius": "0px",
    "padding-top": "0px",
    "padding-left": "0px",
    "font-size": "12px",
    "line-height": "19px",
    color: V138.text,
  });

  const addRow = root.locator("#diff-added .j3-diff-line");
  expect(await styleOf(addRow, [
    "background-color", "color", "font-size", "line-height",
    "padding-left", "padding-right", "column-gap", "font-variant-numeric",
  ])).toEqual({
    "background-color": V138.diffAdd,
    color: V138.green,
    "font-size": "12px",
    "line-height": "20px",
    "padding-left": "8px",
    "padding-right": "8px",
    "column-gap": "8px",
    "font-variant-numeric": "tabular-nums",
  });
  await expect(addRow.locator(".j3-diff-marker")).toHaveText("+");
  await expect(addRow.locator(".j3-diff-marker")).toHaveCSS("font-weight", "700");

  expect(await styleOf(addRow.locator(".j3-diff-num"), [
    "color", "font-size", "line-height", "border-right-width", "border-right-color", "padding-right", "text-align",
  ])).toEqual({
    color: V138.muted,
    "font-size": "11px",
    "line-height": "20px",
    "border-right-width": "1px",
    "border-right-color": V138.line,
    "padding-right": "4px",
    "text-align": "right",
  });

  const removeRow = root.locator("#diff-removed .j3-diff-line");
  await expect(removeRow).toHaveCSS("background-color", V138.diffRemove);
  await expect(removeRow.locator(".j3-diff-marker")).toHaveText("−");

  const changeRow = root.locator("#diff-changed .j3-diff-line");
  await expect(changeRow).toHaveCSS("background-color", V138.diffChange);
  await expect(changeRow).toHaveCSS("color", V138.bright);
  await expect(changeRow.locator(".j3-diff-marker")).toHaveText("~");

  const contextRow = root.locator("#diff-context .j3-diff-line");
  await expect(contextRow).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(contextRow).toHaveCSS("color", V138.text);

  // Split mode: two columns at 1440 px with 12 px gap, headings in v5 heading bold, word marks styled via D-067/D-068.
  await page.setViewportSize({ width: 1440, height: 900 });
  const split = root.locator("#diff-split");
  await expect(split).toHaveCSS("column-gap", "12px");
  await expect(split).toHaveCSS("row-gap", "12px");
  const splitCols = await split.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  expect(splitCols).toBe(2);
  await expect(split.locator(".j3-diff-side-label").first()).toHaveCSS("color", V138.heading);
  await expect(split.locator(".j3-diff-side-label").first()).toHaveCSS("font-weight", "700");

  const addMark = split.locator(".j3-diff-word--add").first();
  const removeMark = split.locator(".j3-diff-word--remove").first();
  await expect(addMark).toHaveCSS("color", V138.heading);
  await expect(addMark).toHaveCSS("padding-left", "2px");
  await expect(addMark).toHaveCSS("border-radius", "2px");
  await expect(removeMark).toHaveCSS("color", V138.heading);

  // Verify D-066, D-067 and D-068 custom-property bindings resolve when the token values are present.
  await root.evaluate((el) => {
    const style = getComputedStyle(el);
    if (!style.getPropertyValue("--color-v5-diff-remove-text").trim()) {
      el.style.setProperty("--color-v5-diff-remove-text", "rgb(255, 157, 153)");
      el.style.setProperty("--color-v5-diff-word-add", "rgb(31, 90, 50)");
      el.style.setProperty("--color-v5-diff-word-remove", "rgb(122, 31, 28)");
    }
  });
  await expect(removeRow).toHaveCSS("color", "rgb(255, 157, 153)");
  await expect(addMark).toHaveCSS("background-color", "rgb(31, 90, 50)");
  await expect(removeMark).toHaveCSS("background-color", "rgb(122, 31, 28)");

  // Split mode collapses to 1 column at <= 540 px.
  await page.setViewportSize({ width: 412, height: 900 });
  const narrowCols = await split.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  expect(narrowCols).toBe(1);
});

test("J3Terminal matches v1.38 computed styles for Running, Exit 0, Exit 1, ANSI tones, level column, cursor and reduced motion", verification({
  component: "j3terminal",
  category: "appearance",
  states: ["running", "exit-0", "exit-1", "reduced-motion"],
  variants: ["ansi-tones", "progress", "level-column", "cursor"],
  note: "Chromium computed styles for J3Terminal inventory states (C6 row 15), every ANSI/session tone, 7 ch level column, block cursor, 3 px indeterminate running bar, and reduced motion (both provider motion=reduce and prefers-reduced-motion).",
}), async ({ page }) => {
  const root = await fixture(page);

  const exit0 = root.locator("#term-exit-0");
  expect(await styleOf(exit0, [
    "background-color", "border-top-width", "border-top-color", "border-radius",
    "padding-top", "padding-right", "padding-bottom", "padding-left",
    "font-size", "line-height", "max-height",
  ])).toEqual({
    "background-color": V138.canvas,
    "border-top-width": "1px",
    "border-top-color": V138.track,
    "border-radius": "0px",
    "padding-top": "10px",
    "padding-right": "12px",
    "padding-bottom": "10px",
    "padding-left": "12px",
    "font-size": "12px",
    "line-height": "18px",
    "max-height": "240px",
  });
  await expect(exit0.locator(".j3-scroll-area-content")).toHaveCSS("padding-right", "12px");
  await expect(exit0.locator(".j3-terminal-t-ok")).toHaveCSS("color", V138.green);
  await expect(root.locator("#term-exit-1 .j3-terminal-t-error")).toHaveCSS("color", V138.danger);

  // Running state: 3 px indeterminate progressbar inside bottom edge.
  const runBar = root.locator("#term-running .j3-terminal-run");
  await expect(runBar).toHaveAttribute("role", "progressbar");
  await expect(runBar).toHaveAttribute("aria-label", "Running checks");
  expect(await styleOf(runBar, ["height", "bottom", "left", "right", "background-color", "pointer-events"])).toEqual({
    height: "3px",
    bottom: "1px",
    left: "1px",
    right: "1px",
    "background-color": V138.track,
    "pointer-events": "none",
  });
  const runSegment = runBar.locator("i");
  await expect(runSegment).toHaveCSS("background-color", V138.active);
  await expect(runSegment).toHaveCSS("animation-name", "j3-terminal-run");

  // Reduced motion via J3Provider motion="reduce": static full-width bar at 0.6 opacity.
  const reducedSeg = root.locator("#term-running-reduced .j3-terminal-run > i");
  expect(await styleOf(reducedSeg, ["animation-name", "left", "opacity"])).toEqual({
    "animation-name": "none",
    left: "0px",
    opacity: "0.6",
  });
  const reducedWidths = await root.locator("#term-running-reduced .j3-terminal-run").evaluate((el) => ({
    track: el.getBoundingClientRect().width,
    bar: el.querySelector("i").getBoundingClientRect().width,
  }));
  expect(reducedWidths.bar).toBeCloseTo(reducedWidths.track, 1);

  // Reduced motion via prefers-reduced-motion media query on #term-running.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(runSegment).toHaveCSS("animation-name", "none");
  await expect(runSegment).toHaveCSS("opacity", "0.6");
  await page.emulateMedia({ reducedMotion: "no-preference" });

  // ANSI / session tones, progress bar, 7 ch level column, and block cursor.
  const session = root.locator("#term-session");
  await expect(session.locator(".j3-terminal-t-user").first()).toHaveCSS("color", V138.text);
  await expect(session.locator(".j3-terminal-t-path").first()).toHaveCSS("color", V138.heading);
  await expect(session.locator(".j3-terminal-t-branch").first()).toHaveCSS("color", V138.muted);
  await expect(session.locator(".j3-terminal-t-sigil").first()).toHaveCSS("color", V138.accent);
  await expect(session.locator(".j3-terminal-t-cmd").first()).toHaveCSS("color", V138.heading);
  await expect(session.locator(".j3-terminal-t-str").first()).toHaveCSS("color", V138.syntaxString);
  await expect(session.locator(".j3-terminal-t-num").first()).toHaveCSS("color", V138.gold);
  await expect(session.locator(".j3-terminal-t-link").first()).toHaveCSS("color", V138.sky);
  await expect(session.locator(".j3-terminal-t-link").first()).toHaveCSS("text-decoration-line", "underline");
  await expect(session.locator(".j3-terminal-t-italic").first()).toHaveCSS("font-style", "italic");
  await expect(session.locator(".j3-terminal-t-underline").first()).toHaveCSS("text-decoration-line", "underline");
  await expect(session.locator(".j3-terminal-t-strikethrough").first()).toHaveCSS("text-decoration-line", "line-through");
  expect(await styleOf(session.locator(".j3-terminal-t-inverse").first(), ["background-color", "color", "padding-left"])).toEqual({
    "background-color": V138.text,
    color: V138.canvas,
    "padding-left": "2px",
  });
  expect(await styleOf(session.locator(".j3-terminal-t-select").first(), ["background-color", "color"])).toEqual({
    "background-color": V138.select,
    color: V138.heading,
  });

  expect(await styleOf(session.locator(".j3-terminal-bar"), ["width", "height", "background-color", "border-radius"])).toEqual({
    width: "120px",
    height: "6px",
    "background-color": V138.track,
    "border-radius": "3px",
  });
  await expect(session.locator(".j3-terminal-bar > i")).toHaveCSS("background-color", V138.accent);

  expect(await styleOf(session.locator(".j3-terminal-cursor"), ["width", "height", "background-color"])).toEqual({
    width: "8px",
    height: "15px",
    "background-color": V138.bright,
  });

  const levelOk = session.locator(".j3-terminal-level--ok");
  await expect(levelOk).toHaveCSS("color", V138.green);
  await expect(levelOk).toHaveCSS("margin-inline-end", "8px");
  await expect(session.locator(".j3-terminal-level--warning")).toHaveCSS("color", V138.gold);
  await expect(session.locator(".j3-terminal-level--error")).toHaveCSS("color", V138.danger);
  await expect(session.locator(".j3-terminal-level--info")).toHaveCSS("color", V138.sky);
});

test("J3DiffView and J3Terminal delegate keyboard scrolling and -3 px focus ring to J3ScrollArea", verification({
  component: "j3diffview",
  category: "keyboard",
  states: ["focus-visible", "scrolled"],
  variants: ["j3diffview", "j3terminal"],
  note: "Chromium keyboard focus ring (-3 px inside viewport on Tab only, none on click) and ArrowDown/PageDown/Home native scrolling on both J3DiffView and J3Terminal.",
}), async ({ page }) => {
  const root = await fixture(page);

  for (const id of ["#diff-scroll", "#term-session"]) {
    const viewport = root.locator(`${id} .j3-scroll-area-viewport`);
    await expect(viewport).toHaveAttribute("tabindex", "0");

    // Keyboard focus via Tab shows 1 px solid focus-red ring 3 px inside viewport.
    await viewport.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    expect(await styleOf(viewport, ["outline-style", "outline-width", "outline-color", "outline-offset"])).toEqual({
      "outline-style": "solid",
      "outline-width": "1px",
      "outline-color": V138.focus,
      "outline-offset": "-3px",
    });

    const before = await viewport.evaluate((el) => el.scrollTop);
    await page.keyboard.press("PageDown");
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(before);
    await page.keyboard.press("Home");
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBe(0);

    // Mouse click produces no keyboard focus ring.
    await page.evaluate(() => document.activeElement?.blur());
    await viewport.click({ position: { x: 12, y: 12 } });
    await expect(viewport).toHaveCSS("outline-style", "none");
  }
});

test("J3DiffView and J3Terminal hydrate from SSR without warnings and have zero horizontal overflow at 1440 and 412", verification({
  component: "j3terminal",
  category: "reflow",
  states: ["hydrated"],
  variants: ["1440", "412"],
  note: "Chromium SSR hydration without console errors/warnings plus zero horizontal overflow at 1440 px and 412 px.",
}), async ({ page }) => {
  const issues = [];
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") issues.push(msg.text());
  });

  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/diff-terminal-ssr.ts").then(() => undefined));
  await page.evaluate(() => window.hydrate());
  expect(issues).toEqual([]);

  await expect(page.locator("#ssr-diff-unified .j3-diff-word--remove")).toHaveText("6px");
  await expect(page.locator("#ssr-diff-split .j3-diff-side")).toHaveCount(2);
  await expect(page.locator('#ssr-term-running .j3-terminal-run[role="progressbar"]')).toHaveAttribute("aria-label", "Running checks");
  await expect(page.locator("#ssr-term-exit .j3-terminal-cursor")).toBeVisible();

  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    await fixture(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `overflow at ${width}px`).toBeLessThanOrEqual(0);
  }
});
