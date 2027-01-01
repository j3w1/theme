import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  canvas: "rgb(0, 0, 0)",
  hover: "rgb(13, 7, 7)",
  toolFrame: "rgb(31, 18, 18)",
  track: "rgb(36, 20, 20)",
  line: "rgb(72, 43, 43)",
  select: "rgb(66, 15, 12)",
  edge: "rgb(152, 111, 114)",
  subtle: "rgb(148, 139, 139)",
  muted: "rgb(166, 157, 157)",
  text: "rgb(196, 187, 187)",
  rose: "rgb(233, 148, 153)",
  bright: "rgb(255, 162, 167)",
  heading: "rgb(244, 238, 238)",
  active: "rgb(229, 57, 53)",
  danger: "rgb(240, 113, 120)",
  gold: "rgb(242, 198, 114)",
  sky: "rgb(130, 180, 255)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/code-editor.ts").then(() => undefined));
  const root = page.locator("#code-editor-fixture");
  await expect(root.locator("#ce-editable")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) =>
  locator.evaluate((el, properties) => {
    const style = getComputedStyle(el);
    return Object.fromEntries(properties.map((name) => [name, style.getPropertyValue(name)]));
  }, properties);

test("J3CodeEditor matches v1.38 computed styles for Editable, Read-only, active line, markers, indent guides and focus frame", verification({
  component: "j3codeeditor",
  category: "appearance",
  states: ["editable", "readonly", "disabled", "focus"],
  variants: ["unwrapped", "wrapped", "markers"],
  note: "Chromium computed styles for J3CodeEditor inventory states (C6 row 12): 12/20 px D-061 mono rows, active-line lift, gutter marks, wavy/dotted underlines, Read-only lock tag, no resize grip, and active-red focus frame without outline.",
}), async ({ page }) => {
  const root = await fixture(page);
  const editable = root.locator("#ce-editable");
  const view = editable.locator(".j3-code-editor-view");

  expect(await styleOf(view, [
    "background-color", "border-top-width", "border-top-color", "border-radius",
  ])).toEqual({
    "background-color": V138.canvas,
    "border-top-width": "1px",
    "border-top-color": V138.edge,
    "border-radius": "0px",
  });

  const viewport = view.locator(".j3-scroll-area-viewport");
  expect(await styleOf(viewport, ["height", "resize"])).toEqual({
    height: "128px",
    resize: "none",
  });

  const textarea = editable.locator("textarea.j3-code-editor-input");
  expect(await styleOf(textarea, [
    "font-size", "line-height", "padding-left", "padding-right", "resize", "caret-color",
  ])).toEqual({
    "font-size": "12px",
    "line-height": "20px",
    "padding-left": "48px",
    "padding-right": "16px",
    resize: "none",
    "caret-color": V138.bright,
  });

  // Active line lift, marker gutter colours, underline styles and indent guide colour.
  await expect(editable.locator(".j3-code-editor-row--active")).toHaveCSS("background-color", V138.hover);
  await expect(editable.locator(".j3-code-editor-line-num--warning .j3-code-editor-gutter-mark")).toHaveCSS("color", V138.gold);
  await expect(editable.locator(".j3-code-editor-line-num--error .j3-code-editor-gutter-mark")).toHaveCSS("color", V138.danger);
  await expect(editable.locator(".j3-code-editor-line-num--info .j3-code-editor-gutter-mark")).toHaveCSS("color", V138.sky);
  await expect(editable.locator(".j3-code-editor-row--error .j3-code-editor-code-text")).toHaveCSS("text-decoration-style", "wavy");
  await expect(editable.locator(".j3-code-editor-row--warning .j3-code-editor-code-text")).toHaveCSS("text-decoration-style", "wavy");
  await expect(editable.locator(".j3-code-editor-row--info .j3-code-editor-code-text")).toHaveCSS("text-decoration-style", "dotted");
  await expect(editable.locator(".j3-code-editor-indent").first()).toHaveCSS("color", V138.line);

  // Scale 0.8 (Analyst A80): painted rows stay at least 20 px and textarea line-height aligns the caret to 20 px (no vertical drift),
  // including wrapped multi-line rows where painted overlay and textarea share 20 px visual line boxes (a3.4).
  await page.evaluate(() => { document.documentElement.style.fontSize = "80%"; });
  expect(await styleOf(textarea, ["line-height"])).toEqual({ "line-height": "20px" });
  expect(await styleOf(editable.locator(".j3-code-editor-row").first(), ["min-height", "height"])).toEqual({
    "min-height": "20px",
    height: "20px",
  });
  const wrapped = root.locator("#ce-wrapped");
  const wrappedPaint = wrapped.locator(".j3-code-editor-paint");
  const wrappedInput = wrapped.locator("textarea.j3-code-editor-input");
  expect(await styleOf(wrappedPaint, ["line-height"])).toEqual({ "line-height": "20px" });
  expect(await styleOf(wrappedInput, ["line-height"])).toEqual({ "line-height": "20px" });
  const wrappedHeights = await wrapped.evaluate((el) => {
    const prevWidth = el.style.width;
    el.style.width = "240px";
    try {
      const paintRow = el.querySelector(".j3-code-editor-row").getBoundingClientRect().height;
      const ta = el.querySelector("textarea.j3-code-editor-input");
      return { paintRow: Math.round(paintRow), taLineHeight: getComputedStyle(ta).lineHeight };
    } finally {
      el.style.width = prevWidth;
    }
  });
  expect(wrappedHeights.paintRow).toBeGreaterThanOrEqual(40);
  expect(wrappedHeights.paintRow % 20).toBe(0);
  expect(wrappedHeights.taLineHeight).toBe("20px");
  await page.evaluate(() => { document.documentElement.style.fontSize = ""; });

  // Focusing the textarea turns the editor frame active red with no outline.
  await textarea.scrollIntoViewIfNeeded();
  await textarea.focus();
  await expect(view).toHaveCSS("border-top-color", V138.active);
  await expect(textarea).toHaveCSS("outline-style", "none");

  // Read-only state keeps canvas background and shows muted Read-only badge.
  const readonly = root.locator("#ce-readonly");
  await expect(readonly.locator(".j3-code-editor-readonly")).toContainText("Read-only");
  await expect(readonly.locator(".j3-code-editor-readonly")).toHaveCSS("color", V138.muted);
  await expect(readonly.locator(".j3-code-editor-view")).toHaveCSS("background-color", V138.canvas);

  // Disabled state fades editor view to 0.38 opacity.
  await expect(root.locator("#ce-disabled .j3-code-editor-view")).toHaveCSS("opacity", "0.38");
});

test("J3EditorSearch matches v1.38 computed styles for Matches found, Replace open and Zero matches", verification({
  component: "j3editorsearch",
  category: "appearance",
  states: ["matches-found", "zero-matches", "replace-open"],
  variants: ["find-only", "find-and-replace"],
  note: "Chromium computed styles for J3EditorSearch inventory states (C6 row 13): canvas fill, 3 px padding with flush 32 x 30 px inline-end close cell (RTL-safe), D-062 pressed mode fill and v5 text unpressed ink, subtle count vs bold danger No results, and active-red zero-match field frame.",
}), async ({ page }) => {
  const root = await fixture(page);
  const found = root.locator("#es-found");

  expect(await styleOf(found, [
    "background-color", "padding-top", "padding-left", "padding-right", "border-top-width", "border-top-color", "border-radius",
  ])).toEqual({
    "background-color": V138.canvas,
    "padding-top": "3px",
    "padding-left": "3px",
    "padding-right": "31px",
    "border-top-width": "1px",
    "border-top-color": V138.toolFrame,
    "border-radius": "0px",
  });

  // Pressed mode button uses D-062 select fill and bold heading ink; unpressed uses v5 text ink (v1.38 html:3087).
  // Non-icon-only search buttons inherit v1.38 button line-height (1.384615rem * 0.8125 = 18 px at 1x, 23.4 px at 1.3x).
  const aa = found.locator('button[aria-label="Match case"]');
  const ab = found.locator('button[aria-label="Whole words"]');
  const prevMatch = found.locator('button[aria-label="Previous match"]');
  expect(await styleOf(aa, ["background-color", "color", "font-weight", "line-height"])).toEqual({
    "background-color": V138.select,
    color: V138.heading,
    "font-weight": "700",
    "line-height": "18px",
  });
  await expect(ab).toHaveCSS("color", V138.rose);
  await expect(ab).toHaveCSS("line-height", "18px");
  await expect(prevMatch).toHaveCSS("line-height", "18px");

  const count = found.locator(".j3-editor-search-count");
  await expect(count).toHaveText("3 of 12");
  await expect(count).toHaveCSS("color", V138.subtle);
  await expect(count).toHaveCSS("font-size", "11px");

  const close = found.locator(".j3-editor-search-close");
  expect(await styleOf(close, ["position", "top", "right", "width", "height"])).toEqual({
    position: "absolute",
    top: "0px",
    right: "0px",
    width: "32px",
    height: "30px",
  });

  // In RTL, logical inset-inline-end places the close button on the left without overlapping the disclosure toggle on the right.
  const rtlOverlap = await found.evaluate((el) => {
    const prev = el.getAttribute("dir");
    el.setAttribute("dir", "rtl");
    const toggle = el.querySelector(".j3-editor-search-toggle").getBoundingClientRect();
    const closeRect = el.querySelector(".j3-editor-search-close").getBoundingClientRect();
    if (prev == null) el.removeAttribute("dir");
    else el.setAttribute("dir", prev);
    return {
      closeLeftOfToggle: closeRect.right <= toggle.left,
      closeWidth: Math.round(closeRect.width),
    };
  });
  expect(rtlOverlap).toEqual({ closeLeftOfToggle: true, closeWidth: 32 });

  // Zero matches state shows bold danger "No results", active-red border on the Find box at rest,
  // and a distinct focus-visible ring when tabbed into (a3.5).
  const zero = root.locator("#es-zero");
  const zeroCount = zero.locator(".j3-editor-search-count");
  await expect(zeroCount).toHaveText("No results");
  await expect(zeroCount).toHaveCSS("color", V138.danger);
  await expect(zeroCount).toHaveCSS("font-weight", "700");
  const zeroBox = zero.locator(".j3-text-field-box").first();
  await expect(zeroBox).toHaveCSS("border-top-color", V138.active);
  await expect(zeroBox).toHaveCSS("outline-style", "none");
  const zeroToggle = zero.locator("button.j3-editor-search-toggle");
  await zeroToggle.scrollIntoViewIfNeeded();
  await zeroToggle.focus();
  await page.keyboard.press("Tab");
  await expect(zero.locator("input").first()).toBeFocused();
  expect(await styleOf(zeroBox, ["outline-style", "outline-width", "outline-color", "outline-offset"])).toEqual({
    "outline-style": "solid",
    "outline-width": "1px",
    "outline-color": V138.active,
    "outline-offset": "2px",
  });
  await page.evaluate(() => (document.activeElement)?.blur?.());
  await expect(zeroBox).toHaveCSS("outline-style", "none");
});

test("J3CodeEditor and J3EditorSearch support keyboard save, find toggle, Enter/Shift+Enter navigation and Escape dismissal", verification({
  component: "j3codeeditor",
  category: "keyboard",
  states: ["find-open", "find-closed", "saved"],
  variants: ["j3codeeditor", "j3editorsearch"],
  note: "Chromium keyboard journeys: Ctrl+S emits save, Find button opens and focuses J3EditorSearch, Enter/Shift+Enter jump matches in textarea, and Escape closes the search bar.",
}), async ({ page }) => {
  const root = await fixture(page);
  const editable = root.locator("#ce-editable");
  const textarea = editable.locator("textarea.j3-code-editor-input");

  // Ctrl+S emits save.
  await textarea.scrollIntoViewIfNeeded();
  await textarea.click();
  await page.keyboard.press("Control+s");
  await expect(root.locator("#ce-save-status")).toHaveText(/^1:\d+$/);

  // Open inline search, type query, jump with Enter and close with Escape.
  const findBtn = editable.locator("button.j3-code-editor-find-btn");
  await findBtn.scrollIntoViewIfNeeded();
  await findBtn.click();
  const search = editable.locator('[data-j3-cmp="J3EditorSearch"]');
  await expect(search).toBeVisible();
  const searchInput = search.locator("input").first();
  await expect(searchInput).toBeFocused();
  await searchInput.fill("lo");
  await expect(search.locator(".j3-editor-search-count")).toHaveText("1 of 3");
  await page.keyboard.press("Enter");
  await expect(search.locator(".j3-editor-search-count")).toHaveText("2 of 3");
  await expect(searchInput).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(search.locator(".j3-editor-search-count")).toHaveText("3 of 3");
  await expect(searchInput).toBeFocused();

  // Shift+Enter inside Find jumps to the previous match (3 of 3 -> 2 of 3, keeping Find focused; a3.8/a4.7/a5.7).
  await page.keyboard.press("Shift+Enter");
  await expect(search.locator(".j3-editor-search-count")).toHaveText("2 of 3");
  await expect(searchInput).toBeFocused();

  // Escape inside Find closes inline search and restores focus to the textarea.
  await page.keyboard.press("Escape");
  await expect(search).toHaveCount(0);
  await expect(textarea).toBeFocused();

  // a7.4: Typing a query selects the first match immediately and reveals offscreen hits inside J3ScrollArea
  // while keeping focus in the Find input.
  const tall = root.locator("#ce-tall");
  await tall.locator("button.j3-code-editor-find-btn").scrollIntoViewIfNeeded();
  await tall.locator("button.j3-code-editor-find-btn").click();
  const tallSearch = tall.locator('[data-j3-cmp="J3EditorSearch"]');
  const tallInput = tallSearch.locator("input").first();
  const tallTa = tall.locator("textarea.j3-code-editor-input");
  const tallViewport = tall.locator(".j3-scroll-area-viewport");

  await tallInput.fill("needleBottom");
  await expect(tallSearch.locator(".j3-editor-search-count")).toHaveText("1 of 1");
  await expect(tallInput).toBeFocused();
  const revealFirst = await tall.evaluate((el) => {
    const ta = el.querySelector("textarea.j3-code-editor-input");
    const vp = el.querySelector(".j3-scroll-area-viewport");
    const row = el.querySelectorAll(".j3-code-editor-row")[25];
    const vpRect = vp.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    return {
      selected: ta.value.slice(ta.selectionStart, ta.selectionEnd),
      scrollTop: vp.scrollTop,
      rowVisible: rowRect.top >= vpRect.top - 1 && rowRect.bottom <= vpRect.bottom + 1,
    };
  });
  expect(revealFirst.selected).toBe("needleBottom");
  expect(revealFirst.scrollTop).toBeGreaterThan(0);
  expect(revealFirst.rowVisible).toBe(true);

  // Stepping from top match (line 2) to bottom match (line 26) and back scrolls the viewport both ways.
  await tallInput.fill("needle");
  await expect(tallSearch.locator(".j3-editor-search-count")).toHaveText("1 of 4");
  const atTop = await tallViewport.evaluate((vp) => vp.scrollTop);
  expect(atTop).toBeLessThanOrEqual(40);
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(tallSearch.locator(".j3-editor-search-count")).toHaveText("3 of 4");
  await expect(tallInput).toBeFocused();
  const atBottom = await tall.evaluate((el) => {
    const ta = el.querySelector("textarea.j3-code-editor-input");
    const vp = el.querySelector(".j3-scroll-area-viewport");
    const row = el.querySelectorAll(".j3-code-editor-row")[25];
    const vpRect = vp.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    return {
      selected: ta.value.slice(ta.selectionStart, ta.selectionEnd),
      scrollTop: vp.scrollTop,
      rowVisible: rowRect.top >= vpRect.top - 1 && rowRect.bottom <= vpRect.bottom + 1,
    };
  });
  expect(atBottom.selected).toBe("needle");
  expect(atBottom.scrollTop).toBeGreaterThan(200);
  expect(atBottom.rowVisible).toBe(true);
  await expect(tallTa).not.toBeFocused();
  await page.keyboard.press("Escape");
  await expect(tallSearch).toHaveCount(0);

  // a8.2: Wrapped logical row taller than the viewport reveals matches near both end and start via measured Range geometry.
  const measureRangeInViewport = async (editorLocator, targetText, rowIndex = 0) =>
    editorLocator.evaluate((el, { needle, idxRow }) => {
      const vp = el.querySelector(".j3-scroll-area-viewport");
      const rows = el.querySelectorAll(".j3-code-editor-row");
      const row = rows[idxRow];
      const code = row.querySelector(".j3-code-editor-code-text");
      const vpRect = vp.getBoundingClientRect();
      const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
      let full = "";
      const nodes = [];
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        nodes.push({ node: n, start: full.length, end: full.length + n.data.length });
        full += n.data;
      }
      const idx = full.indexOf(needle);
      const end = idx + needle.length;
      const startRec = nodes.find((r) => idx >= r.start && idx < r.end);
      const endRec = nodes.find((r) => end > r.start && end <= r.end);
      const range = document.createRange();
      range.setStart(startRec.node, idx - startRec.start);
      range.setEnd(endRec.node, end - endRec.start);
      const rect = range.getClientRects()[0] ?? range.getBoundingClientRect();
      const rowHeight = row.getBoundingClientRect().height;
      return {
        rowTallerThanViewport: rowHeight > vp.clientHeight,
        scrollTop: vp.scrollTop,
        scrollLeft: vp.scrollLeft,
        verticallyVisible: rect.top >= vpRect.top - 1 && rect.bottom <= vpRect.bottom + 1,
        horizontallyVisible: rect.left >= vpRect.left - 1 && rect.right <= vpRect.right + 1,
      };
    }, { needle: targetText, idxRow: rowIndex });

  const tallWrap = root.locator("#ce-tall-wrap");
  await tallWrap.locator("button.j3-code-editor-find-btn").scrollIntoViewIfNeeded();
  await tallWrap.locator("button.j3-code-editor-find-btn").click();
  const wrapSearch = tallWrap.locator('[data-j3-cmp="J3EditorSearch"]');
  const wrapInput = wrapSearch.locator("input").first();
  // First search near the start of wrapped line 2 (which is taller than the viewport): must keep wrapStartHit visible.
  await wrapInput.fill("wrapStartHit");
  await expect(wrapSearch.locator(".j3-editor-search-count")).toHaveText("1 of 1");
  const wrapStartFirst = await measureRangeInViewport(tallWrap, "wrapStartHit", 1);
  expect(wrapStartFirst.rowTallerThanViewport).toBe(true);
  expect(wrapStartFirst.verticallyVisible).toBe(true);
  // Jump to end of the same tall wrapped row: must scroll down to reveal wrapEndHit.
  await wrapInput.fill("wrapEndHit");
  await expect(wrapSearch.locator(".j3-editor-search-count")).toHaveText("1 of 1");
  const wrapEnd = await measureRangeInViewport(tallWrap, "wrapEndHit", 1);
  expect(wrapEnd.scrollTop).toBeGreaterThan(0);
  expect(wrapEnd.verticallyVisible).toBe(true);
  // Jump back to start of the same tall wrapped row: start hit must be visible again.
  await wrapInput.fill("wrapStartHit");
  await expect(wrapSearch.locator(".j3-editor-search-count")).toHaveText("1 of 1");
  const wrapStart = await measureRangeInViewport(tallWrap, "wrapStartHit", 1);
  expect(wrapStart.verticallyVisible).toBe(true);
  await page.keyboard.press("Escape");
  await expect(wrapSearch).toHaveCount(0);

  // a8.2: Unwrapped horizontal hit with tabs, wide CJK glyphs, and 130% scaled text reveals horizontally via measured Range geometry.
  await page.evaluate(() => { document.documentElement.style.fontSize = "130%"; });
  try {
    const wideHoriz = root.locator("#ce-wide-horiz");
    await wideHoriz.locator("button.j3-code-editor-find-btn").scrollIntoViewIfNeeded();
    await wideHoriz.locator("button.j3-code-editor-find-btn").click();
    const horizSearch = wideHoriz.locator('[data-j3-cmp="J3EditorSearch"]');
    const horizInput = horizSearch.locator("input").first();
    await horizInput.fill("horizNeedle");
    await expect(horizSearch.locator(".j3-editor-search-count")).toHaveText("1 of 1");
    await expect(horizInput).toBeFocused();
    const horizHit = await measureRangeInViewport(wideHoriz, "horizNeedle", 0);
    expect(horizHit.scrollLeft).toBeGreaterThan(0);
    expect(horizHit.horizontallyVisible).toBe(true);
    await horizInput.fill("startHit");
    await expect(horizSearch.locator(".j3-editor-search-count")).toHaveText("1 of 1");
    const horizStart = await measureRangeInViewport(wideHoriz, "startHit", 0);
    expect(horizStart.horizontallyVisible).toBe(true);
    // a9.2: Near-viewport-width match with scroll room to the right must not be clipped by excess 16 px padding.
    const narrowFit = await wideHoriz.evaluate(async (el) => {
      const prevWidth = el.style.width;
      const vp = el.querySelector(".j3-scroll-area-viewport");
      const row = el.querySelector(".j3-code-editor-row");
      const code = row.querySelector(".j3-code-editor-code-text");
      // Measure "horizNeedle" width first, then set viewport just 6 px wider so 16 px padding would clip its start.
      const measureHit = () => {
        const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
        let full = "";
        const nodes = [];
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          nodes.push({ node: n, start: full.length, end: full.length + n.data.length });
          full += n.data;
        }
        const idx = full.indexOf("horizNeedle");
        const end = idx + "horizNeedle".length;
        const sRec = nodes.find((r) => idx >= r.start && idx < r.end);
        const eRec = nodes.find((r) => end > r.start && end <= r.end);
        const rng = document.createRange();
        rng.setStart(sRec.node, idx - sRec.start);
        rng.setEnd(eRec.node, end - eRec.start);
        return rng.getBoundingClientRect();
      };
      const baseW = Math.ceil(measureHit().width);
      el.style.width = `${baseW + 8}px`;
      vp.scrollLeft = 0;
      const input = el.querySelector('[data-j3-cmp="J3EditorSearch"] input');
      const setVal = (v) => {
        input.value = v;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      };
      setVal("horizNeedle");
      await new Promise((r) => setTimeout(r, 30));
      const vpRect = vp.getBoundingClientRect();
      const hitRect = measureHit();
      const out = {
        fitsViewport: hitRect.width <= vpRect.width,
        fullyVisible: hitRect.left >= vpRect.left - 1 && hitRect.right <= vpRect.right + 1,
      };
      el.style.width = prevWidth;
      return out;
    });
    expect(narrowFit.fitsViewport).toBe(true);
    expect(narrowFit.fullyVisible).toBe(true);

    // a9.2: Cross-span match (crossing two highlighted <span> tokens on the same visual line) must reveal its full range.
    const crossSpan = await wideHoriz.evaluate(async (el) => {
      const vp = el.querySelector(".j3-scroll-area-viewport");
      const code = el.querySelector(".j3-code-editor-code-text");
      const origHtml = code.innerHTML;
      // Split "horizNeedle" across two highlighted token spans ("horiz" + "Needle") while keeping text identical.
      const text = code.textContent || "";
      const splitAt = text.indexOf("horizNeedle") + 5;
      code.textContent = "";
      const s1 = document.createElement("span");
      s1.style.color = "var(--color-v5-syntax-keyword)";
      s1.textContent = text.slice(0, splitAt);
      const s2 = document.createElement("span");
      s2.style.color = "var(--color-v5-syntax-plain)";
      s2.textContent = text.slice(splitAt);
      code.append(s1, s2);
      // Scroll so the first span ("horiz") is inside the right edge while the second span ("Needle") is clipped offscreen.
      const rng1 = document.createRange();
      rng1.setStart(s1.firstChild, s1.textContent.length - 5);
      rng1.setEnd(s1.firstChild, s1.textContent.length);
      const r1 = rng1.getBoundingClientRect();
      const vpRect0 = vp.getBoundingClientRect();
      vp.scrollLeft += r1.right - vpRect0.right + 2;
      const input = el.querySelector('[data-j3-cmp="J3EditorSearch"] input');
      const setVal = (v) => {
        input.value = v;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      };
      setVal("startHit");
      await new Promise((r) => setTimeout(r, 20));
      vp.scrollLeft += rng1.getBoundingClientRect().right - vp.getBoundingClientRect().right + 2;
      setVal("horizNeedle");
      await new Promise((r) => setTimeout(r, 30));
      const rngFull = document.createRange();
      rngFull.setStart(s1.firstChild, s1.textContent.length - 5);
      rngFull.setEnd(s2.firstChild, 6);
      const fullRect = rngFull.getBoundingClientRect();
      const vpRect = vp.getBoundingClientRect();
      const visible = fullRect.left >= vpRect.left - 1 && fullRect.right <= vpRect.right + 1;
      code.innerHTML = origHtml;
      return { visible };
    });
    expect(crossSpan.visible).toBe(true);

    // a9.3: Inherited dir="rtl" ancestor must still reveal long unwrapped hits at the far end (negative scrollLeft in RTL).
    const rtlHit = await wideHoriz.evaluate(async (el) => {
      const prevDir = el.getAttribute("dir");
      el.setAttribute("dir", "rtl");
      const vp = el.querySelector(".j3-scroll-area-viewport");
      const code = el.querySelector(".j3-code-editor-code-text");
      vp.scrollLeft = 0;
      const input = el.querySelector('[data-j3-cmp="J3EditorSearch"] input');
      const setVal = (v) => {
        input.value = v;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      };
      setVal("startHit");
      await new Promise((r) => setTimeout(r, 20));
      setVal("horizNeedle");
      await new Promise((r) => setTimeout(r, 30));
      const vpRect = vp.getBoundingClientRect();
      const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
      let full = "";
      const nodes = [];
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        nodes.push({ node: n, start: full.length, end: full.length + n.data.length });
        full += n.data;
      }
      const idx = full.indexOf("horizNeedle");
      const end = idx + "horizNeedle".length;
      const sRec = nodes.find((r) => idx >= r.start && idx < r.end);
      const eRec = nodes.find((r) => end > r.start && end <= r.end);
      const rng = document.createRange();
      rng.setStart(sRec.node, idx - sRec.start);
      rng.setEnd(eRec.node, end - eRec.start);
      const hitRect = rng.getBoundingClientRect();
      const visible = hitRect.left >= vpRect.left - 1 && hitRect.right <= vpRect.right + 1;
      if (prevDir == null) el.removeAttribute("dir");
      else el.setAttribute("dir", prevDir);
      return { visible };
    });
    expect(rtlHit.visible).toBe(true);

    // a10.3: Equal-width hit (width === viewport width, offset 8 px right) and indent-spanning hit (starts inside
    // leading indentation and extends into painted code) must scroll cleanly without clipping the right edge.
    const a10Scroll = await wideHoriz.evaluate(async (el) => {
      const prevWidth = el.style.width;
      const prevMaxWidth = el.style.maxWidth;
      const vp = el.querySelector(".j3-scroll-area-viewport");
      const code = el.querySelector(".j3-code-editor-code-text");
      const origHtml = code.innerHTML;
      const input = el.querySelector('[data-j3-cmp="J3EditorSearch"] input');
      const setVal = (v) => {
        input.value = v;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      };
      const measureNeedle = (needle) => {
        const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
        let full = "";
        const nodes = [];
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          nodes.push({ node: n, start: full.length, end: full.length + n.data.length });
          full += n.data;
        }
        const idx = full.indexOf(needle);
        const end = idx + needle.length;
        const sRec = nodes.find((r) => idx >= r.start && idx < r.end);
        const eRec = nodes.find((r) => end > r.start && end <= r.end);
        const rng = document.createRange();
        rng.setStart(sRec.node, idx - sRec.start);
        rng.setEnd(eRec.node, end - eRec.start);
        return rng.getBoundingClientRect();
      };
      // Part 1: Set viewport width to the exact float width of "horizNeedle" (hitRect.width === vpRect.width)
      // and place the hit 8 px past left edge -> must scroll so right edge is not clipped.
      const prevVpWidth = vp.style.width;
      const prevVpMinWidth = vp.style.minWidth;
      const prevVpMaxWidth = vp.style.maxWidth;
      const needleRect0 = measureNeedle("horizNeedle");
      const exactW = `${needleRect0.width}px`;
      vp.style.width = exactW;
      vp.style.minWidth = exactW;
      vp.style.maxWidth = exactW;
      setVal("startHit");
      await new Promise((r) => setTimeout(r, 20));
      const nrBefore = measureNeedle("horizNeedle");
      const vpBefore = vp.getBoundingClientRect();
      vp.scrollLeft += nrBefore.left - vpBefore.left - 8;
      setVal("horizNeedle");
      await new Promise((r) => setTimeout(r, 30));
      const vpAfterEq = vp.getBoundingClientRect();
      const nrAfterEq = measureNeedle("horizNeedle");
      const equalWidthVisible = nrAfterEq.left >= vpAfterEq.left - 1 && nrAfterEq.right <= vpAfterEq.right + 1;
      const widthsMatched = Math.abs(nrAfterEq.width - vpAfterEq.width) < 0.05;

      // a11.1: Column-0 equal-width match ("startHit") approached from the right (clipped on the left at x=-8)
      // must NOT reset scrollLeft to 0 (which would push it to x=48 behind the gutter and clip its right edge).
      const startRect0 = measureNeedle("startHit");
      const exactStartW = `${startRect0.width}px`;
      vp.style.width = exactStartW;
      vp.style.minWidth = exactStartW;
      vp.style.maxWidth = exactStartW;
      setVal("horizNeedle");
      await new Promise((r) => setTimeout(r, 20));
      const srBefore = measureNeedle("startHit");
      const vpBeforeCol0 = vp.getBoundingClientRect();
      vp.scrollLeft += srBefore.left - vpBeforeCol0.left + 8;
      setVal("startHit");
      await new Promise((r) => setTimeout(r, 30));
      const vpAfterCol0 = vp.getBoundingClientRect();
      const srAfterCol0 = measureNeedle("startHit");
      const col0EqualWidthVisible = srAfterCol0.left >= vpAfterCol0.left - 1 && srAfterCol0.right <= vpAfterCol0.right + 1;
      const col0WidthsMatched = Math.abs(srAfterCol0.width - vpAfterCol0.width) < 0.05;

      vp.style.width = prevVpWidth;
      vp.style.minWidth = prevVpMinWidth;
      vp.style.maxWidth = prevVpMaxWidth;
      el.style.width = prevWidth;
      el.style.maxWidth = prevMaxWidth;
      code.innerHTML = origHtml;
      return { equalWidthVisible, widthsMatched, col0EqualWidthVisible, col0WidthsMatched };
    });
    expect(a10Scroll.widthsMatched).toBe(true);
    expect(a10Scroll.equalWidthVisible).toBe(true);
    expect(a10Scroll.col0WidthsMatched).toBe(true);
    expect(a10Scroll.col0EqualWidthVisible).toBe(true);

    // a10.3 Part 2: Match starting inside leading indentation on an indented editable row and extending into code
    // must union the indent rect with same-line painted code fragments so the full match is revealed.
    const indentSpanScroll = await editable.evaluate(async (el) => {
      const prevWidth = el.style.width;
      const prevMaxWidth = el.style.maxWidth;
      const vp = el.querySelector(".j3-scroll-area-viewport");
      const rows = el.querySelectorAll(".j3-code-editor-row");
      const row = rows[1]; // line 2: "  const val = Math.min(hi, Math.max(lo, n))"
      const indentEl = row.querySelector(".j3-code-editor-indent");
      const codeEl = row.querySelector(".j3-code-editor-code-text");
      const needle = "  const val = Math.min";
      const codePart = "const val = Math.min";
      const walker = document.createTreeWalker(codeEl, NodeFilter.SHOW_TEXT);
      let textNode = null;
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.parentElement?.classList.contains("j3-code-editor-indent") && n.data.includes("const")) {
          textNode = n;
          break;
        }
      }
      const rng = document.createRange();
      rng.setStart(textNode, 0);
      rng.setEnd(textNode, codePart.length);
      const codeRect0 = rng.getBoundingClientRect();
      const indentRect0 = indentEl.getBoundingClientRect();
      const fullWidth = codeRect0.right - indentRect0.left;
      const prevVpWidth = vp.style.width;
      const prevVpMinWidth = vp.style.minWidth;
      const prevVpMaxWidth = vp.style.maxWidth;
      // Set viewport just 12 px wider than the match so gutter (48 px) pushes the match's right end offscreen at scrollLeft=0.
      const targetVpW = `${Math.ceil(fullWidth) + 12}px`;
      vp.style.width = targetVpW;
      vp.style.minWidth = targetVpW;
      vp.style.maxWidth = targetVpW;
      const findButton = el.querySelector("button.j3-code-editor-find-btn");
      findButton.click();
      await new Promise((r) => setTimeout(r, 30));
      vp.scrollLeft = 0;
      const input = el.querySelector('[data-j3-cmp="J3EditorSearch"] input');
      input.value = needle;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise((r) => setTimeout(r, 40));
      const countText = el.querySelector(".j3-editor-search-count")?.textContent?.trim();
      const vpRect = vp.getBoundingClientRect();
      const indentAfter = indentEl.getBoundingClientRect();
      const codeAfter = rng.getBoundingClientRect();
      const fullyVisible = indentAfter.left >= vpRect.left - 1 && codeAfter.right <= vpRect.right + 1;
      const scrolled = vp.scrollLeft > 0;
      el.querySelector("button.j3-editor-search-close")?.click();
      vp.style.width = prevVpWidth;
      vp.style.minWidth = prevVpMinWidth;
      vp.style.maxWidth = prevVpMaxWidth;
      el.style.width = prevWidth;
      el.style.maxWidth = prevMaxWidth;
      return { countText, fullyVisible, scrolled };
    });
    expect(indentSpanScroll.countText).toBe("1 of 1");
    expect(indentSpanScroll.scrolled).toBe(true);
    expect(indentSpanScroll.fullyVisible).toBe(true);

    // a8.1, a9.4, a10.4 & a11.3: Real Chromium same-origin Web Worker regex mode matches native non-u regexes and
    // interrupts catastrophic regexes via the 50 ms deadline (verified by observing terminate with no prior message/error
    // and elapsed time >= 40 ms BEFORE entering the recovery query).
    await page.evaluate(() => {
      window.__j3DeadlineTerminations = [];
      if (!window.__j3OrigWorker) {
        const OrigWorker = window.Worker;
        window.__j3OrigWorker = OrigWorker;
        window.Worker = function TrackedWorker(url, opts) {
          const w = new OrigWorker(url, opts);
          const startedAt = performance.now();
          let settledByEvent = false;
          w.addEventListener("message", (event) => { if (!event.data?.started) settledByEvent = true; });
          w.addEventListener("error", () => { settledByEvent = true; });
          const origTerm = w.terminate.bind(w);
          w.terminate = () => {
            if (!settledByEvent) {
              window.__j3DeadlineTerminations.push(performance.now() - startedAt);
            }
            return origTerm();
          };
          return w;
        };
        window.Worker.prototype = OrigWorker.prototype;
      }
    });
    try {
      await horizSearch.locator('button[aria-label="Regular expression"]').click();
      await horizInput.fill("日+");
      await expect(horizSearch.locator(".j3-editor-search-count")).toHaveText("1 of 1");
      await horizSearch.locator("button.j3-editor-search-toggle").click();
      const beforeDeadlines = await page.evaluate(() => window.__j3DeadlineTerminations.length);
      await horizInput.fill("((?:漢|.)+)+!$");
      // Observe real deadline termination (no message/error event, elapsed >= 40 ms) BEFORE entering recovery query.
      await expect.poll(() =>
        page.evaluate((prev) => window.__j3DeadlineTerminations.slice(prev).some((ms) => ms >= 40), beforeDeadlines),
      ).toBe(true);
      await expect(horizSearch.locator(".j3-editor-search-count")).toHaveText("Search limit reached");
      await expect(horizSearch.locator("button.j3-editor-search-replace-all")).toBeDisabled();
      // Subsequent ordinary regex recovers cleanly after termination.
      await horizInput.fill("日+");
      await expect(horizSearch.locator(".j3-editor-search-count")).toHaveText("1 of 1");
      await page.keyboard.press("Escape");
      await expect(horizSearch).toHaveCount(0);
    } finally {
      await page.evaluate(() => {
        if (window.__j3OrigWorker) {
          window.Worker = window.__j3OrigWorker;
          delete window.__j3OrigWorker;
        }
      });
    }
  } finally {
    await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
  }
});

test("J3CodeEditor and J3EditorSearch hydrate from SSR cleanly and have zero horizontal overflow at 1440 and 412", verification({
  component: "j3editorsearch",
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
  await page.evaluate(() => import("/tests/browser/code-editor-ssr.ts").then(() => undefined));
  await page.evaluate(() => window.hydrate());
  expect(issues).toEqual([]);

  await expect(page.locator("#ssr-ce-editable .j3-code-editor-row--error")).toBeVisible();
  await expect(page.locator("#ssr-ce-readonly .j3-code-editor-readonly")).toContainText("Read-only");
  await expect(page.locator("#ssr-es-found .j3-editor-search-count")).toHaveText("3 of 12");
  await expect(page.locator("#ssr-es-zero .j3-editor-search-count")).toHaveText("No results");

  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    await fixture(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `overflow at ${width}px`).toBeLessThanOrEqual(0);
  }
});
