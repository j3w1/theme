import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const mountListFixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/list.ts").then(() => undefined));
  const root = page.locator("#list-root");
  await expect(root.locator("#list-sortable")).toBeVisible();
  return root;
};

test(
  "J3List matches v1.38 computed styles for rest, hover lift, active, A31 disabled, scroll gutter padding, empty state, and unclipped grip",
  verification({
    component: "j3list",
    category: "appearance",
    states: ["rest", "hover", "active", "disabled", "empty"],
    variants: ["sortable", "scroll-area", "sparse"],
    note: "Chromium computed styles for J3List rows against v1.38 final cascade (A15), D-061 text sizes, A31 disabled no-hover-lift rule, scroll-gutter 12 px end padding, J3EmptyState delegation, sparse array hole skipping, and unclipped ↕ grip label. Firefox and WebKit are outside this test.",
  }),
  async ({ page }) => {
    const root = await mountListFixture(page);
    const list = root.locator("#list-sortable");
    const rows = list.locator(".j3-list-row");
    await expect(rows).toHaveCount(4);

    // Active row (default): hover fill #0d0707, heading ink, 26 px min-height, 4/8 px padding, 12/18 px D-061 font.
    const activeStyle = await rows.nth(0).evaluate((el) => {
      const s = getComputedStyle(el);
      const title = getComputedStyle(el.querySelector(".j3-row-content > strong"));
      return {
        bg: s.backgroundColor,
        minHeight: s.minHeight,
        padding: `${s.paddingTop} ${s.paddingRight} ${s.paddingBottom} ${s.paddingLeft}`,
        borderTopWidth: s.borderTopWidth,
        borderBottomWidth: s.borderBottomWidth,
        titleSize: parseFloat(title.fontSize),
        titleLineHeight: parseFloat(title.lineHeight),
        titleWeight: title.fontWeight,
      };
    });
    expect(activeStyle.bg).toBe("rgb(13, 7, 7)");
    expect(activeStyle.minHeight).toBe("26px");
    expect(activeStyle.padding).toBe("4px 8px 4px 8px");
    expect(activeStyle.borderTopWidth).toBe("0px");
    expect(activeStyle.borderBottomWidth).toBe("0px");
    expect(activeStyle.titleSize).toBeCloseTo(12, 1);
    expect(activeStyle.titleLineHeight).toBeCloseTo(18, 1);
    expect(activeStyle.titleWeight).toBe("700");

    // Clickable hover on second row ("extended"): brightens text to heading white with no background tint (D-105).
    const secondRow = rows.nth(1);
    expect(await secondRow.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
    await secondRow.locator(".j3-row-action").hover();
    await expect
      .poll(() => secondRow.evaluate((el) => getComputedStyle(el).color))
      .toBe("rgb(244, 238, 238)");
    expect(await secondRow.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgba(0, 0, 0, 0)");

    // Disabled row ("print"): A31 0.38 opacity, 1 px disabled border, not-allowed cursor, never lifts on hover.
    const disabledRow = rows.nth(3);
    const disabledBox = await disabledRow.boundingBox();
    await page.mouse.move(disabledBox.x + disabledBox.width / 2, disabledBox.y + disabledBox.height / 2);
    const disabledStyle = await disabledRow.evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        opacity: parseFloat(s.opacity),
        bg: s.backgroundColor,
        borderWidth: s.borderTopWidth,
        cursor: s.cursor,
        ariaDisabled: el.getAttribute("aria-disabled"),
      };
    });
    expect(disabledStyle.opacity).toBeCloseTo(0.38, 2);
    expect(disabledStyle.bg).toBe("rgba(0, 0, 0, 0)");
    expect(disabledStyle.borderWidth).toBe("1px");
    expect(disabledStyle.cursor).toBe("not-allowed");
    expect(disabledStyle.ariaDisabled).toBe("true");

    // Sortable grip ↕ is never clipped to ellipsis by J3Button padding.
    const gripFit = await list.locator(".j3-sort-grip > .j3-button-label").first().evaluate((el) => ({
      text: el.textContent,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    }));
    expect(gripFit.text).toBe("↕");
    expect(gripFit.scrollWidth).toBeLessThanOrEqual(gripFit.clientWidth);

    // ScrollArea with gutter adds 12 px padding-inline-end to rows inside J3List.
    const scrollRowEndPad = await root
      .locator("#list-in-scroll .j3-list-row")
      .first()
      .evaluate((el) => getComputedStyle(el).paddingInlineEnd);
    expect(scrollRowEndPad).toBe("12px");

    // Empty state delegates to J3EmptyState.
    await expect(root.locator('#list-empty [data-j3-cmp="J3EmptyState"]')).toContainText("No profiles yet");

    // Sparse array skips holes cleanly.
    await expect(root.locator("#list-sparse .j3-list-row")).toHaveCount(2);
    await expect(root.locator("#list-sparse")).toContainText("Sparse surviving entry");
  },
);

test(
  "J3List supports direct ArrowUp/ArrowDown and Space/Enter grab/move/drop/Escape cancel with polite live-region announcements and focus preservation",
  verification({
    component: "j3list",
    category: "keyboard",
    states: ["focus-visible", "grabbed", "reordered", "cancelled"],
    variants: ["sortable", "in-place-mutation", "bounded-scroll"],
    note: "Chromium keyboard verification on #list-sortable, #list-strings, and #list-bounded-reject: direct ArrowDown/ArrowUp moves and preserves grip focus (including in-place splice mutation on string arrays), Space/Enter grabs and drops with target highlight and polite aria-live announcements, Escape cancels without reordering, and both Escape and rejected drops scroll an offscreen origin grip back into a bounded scroll container. Firefox and WebKit are outside this test.",
  }),
  async ({ page }) => {
    const root = await mountListFixture(page);
    const list = root.locator("#list-sortable");
    const live = list.locator(".j3-list-live");
    const firstGrip = list.locator(".j3-sort-grip").first();

    // Direct ArrowDown moves "default" from index 0 to index 1 and keeps focus on its grip.
    await firstGrip.focus();
    await page.keyboard.press("ArrowDown");
    await expect(list.locator(".j3-list-row .j3-row-content > strong").nth(0)).toHaveText("extended");
    await expect(list.locator(".j3-list-row .j3-row-content > strong").nth(1)).toHaveText("default");
    await expect(list.locator(".j3-sort-grip").nth(1)).toBeFocused();
    await expect(live).toContainText("Moved default to position 2 of 4.");

    // Space grab -> ArrowDown -> Escape cancel leaves order unchanged and clears target highlight.
    await page.keyboard.press("Space");
    await expect(list.locator(".j3-sort-row").nth(1)).toHaveClass(/j3-sort-row--target/);
    await expect(live).toContainText("Grabbed default");
    await page.keyboard.press("ArrowDown");
    await expect(list.locator(".j3-sort-row").nth(2)).toHaveClass(/j3-sort-row--target/);
    await page.keyboard.press("Escape");
    await expect(list.locator(".j3-sort-row--target")).toHaveCount(0);
    await expect(list.locator(".j3-list-row .j3-row-content > strong").nth(1)).toHaveText("default");
    await expect(live).toContainText("Cancelled moving default.");

    // Enter grab -> ArrowUp -> Enter drop moves "default" back to index 0 and focuses grip 0.
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowUp");
    await expect(list.locator(".j3-sort-row").nth(0)).toHaveClass(/j3-sort-row--target/);
    await page.keyboard.press("Enter");
    await expect(list.locator(".j3-list-row .j3-row-content > strong").nth(0)).toHaveText("default");
    await expect(list.locator(".j3-sort-grip").nth(0)).toBeFocused();
    await expect(live).toContainText("Dropped default at position 1 of 4.");

    // In-place splice mutation on string array (#list-strings) preserves focus on moved grip.
    const strings = root.locator("#list-strings");
    await strings.locator(".j3-sort-grip").nth(0).focus();
    await page.keyboard.press("ArrowDown");
    await expect(strings.locator(".j3-list-row .j3-row-content > strong").nth(0)).toHaveText("Beta");
    await expect(strings.locator(".j3-list-row .j3-row-content > strong").nth(1)).toHaveText("Alpha");
    await expect(strings.locator(".j3-sort-grip").nth(1)).toBeFocused();

    // Bounded scroll container: Escape and rejected drop both reveal an offscreen still-focused origin grip.
    const boundedBox = root.locator("#list-bounded-scroll");
    const boundedList = root.locator("#list-bounded-reject");
    const boundedGrip0 = boundedList.locator(".j3-sort-grip").nth(0);
    const gripVisibleInContainer = () =>
      boundedBox.evaluate((container) => {
        const grip = container.querySelector(".j3-sort-grip");
        const c = container.getBoundingClientRect();
        const g = grip.getBoundingClientRect();
        return {
          scrollTop: container.scrollTop,
          visible: g.top >= c.top - 1 && g.bottom <= c.bottom + 1,
          offscreenAbove: g.bottom <= c.top + 1,
        };
      });

    await boundedGrip0.focus();
    await page.keyboard.press("Space");
    for (let step = 0; step < 6; step += 1) {
      await page.keyboard.press("ArrowDown");
    }
    const scrolledAway = await gripVisibleInContainer();
    expect(scrolledAway.scrollTop).toBeGreaterThan(0);
    expect(scrolledAway.offscreenAbove).toBe(true);

    await page.keyboard.press("Escape");
    await expect(boundedGrip0).toBeFocused();
    await expect.poll(() => gripVisibleInContainer().then((s) => s.visible)).toBe(true);

    await page.keyboard.press("Space");
    for (let step = 0; step < 6; step += 1) {
      await page.keyboard.press("ArrowDown");
    }
    expect((await gripVisibleInContainer()).offscreenAbove).toBe(true);

    await page.keyboard.press("Space");
    await expect(boundedGrip0).toBeFocused();
    await expect.poll(() => gripVisibleInContainer().then((s) => s.visible)).toBe(true);
  },
);

test(
  "J3List supports pointer drag reorder, drop-target highlighting, Escape cancellation, and latched mid-drag mutation cancellation",
  verification({
    component: "j3list",
    category: "enhancements",
    states: ["dragging", "reordered", "cancelled"],
    variants: ["sortable"],
    note: "Chromium pointer drag verification on #list-drag: dragging grip 0 over row 2 highlights .j3-sort-row--target and reorders on pointerup; pressing Escape cancels without emitting; mutating items mid-drag cancels cleanly and prevents commit on pointerup. Firefox and WebKit are outside this test.",
  }),
  async ({ page }) => {
    const root = await mountListFixture(page);
    const list = root.locator("#list-drag");
    const grip0 = list.locator(".j3-sort-grip").nth(0);
    const row2 = list.locator(".j3-sort-row").nth(2);

    const g0Box = await grip0.boundingBox();
    const r2Box = await row2.boundingBox();

    // Pointer drag row 0 -> row 2.
    await page.mouse.move(g0Box.x + g0Box.width / 2, g0Box.y + g0Box.height / 2);
    await page.mouse.down();
    await page.mouse.move(r2Box.x + r2Box.width / 2, r2Box.y + r2Box.height / 2, { steps: 4 });
    await expect(list.locator(".j3-sort-row").nth(2)).toHaveClass(/j3-sort-row--target/);
    await page.mouse.up();

    await expect(list.locator(".j3-sort-row--target")).toHaveCount(0);
    await expect(list.locator(".j3-list-row .j3-row-content > strong")).toHaveText(["Second", "Third", "First"]);

    // Mid-drag Escape cancels without reordering.
    const g0Box2 = await list.locator(".j3-sort-grip").nth(0).boundingBox();
    const r2Box2 = await list.locator(".j3-sort-row").nth(2).boundingBox();
    await page.mouse.move(g0Box2.x + g0Box2.width / 2, g0Box2.y + g0Box2.height / 2);
    await page.mouse.down();
    await page.mouse.move(r2Box2.x + r2Box2.width / 2, r2Box2.y + r2Box2.height / 2, { steps: 3 });
    await expect(list.locator(".j3-sort-row").nth(2)).toHaveClass(/j3-sort-row--target/);
    await page.keyboard.press("Escape");
    await expect(list.locator(".j3-sort-row--target")).toHaveCount(0);
    await page.mouse.up();
    await expect(list.locator(".j3-list-row .j3-row-content > strong")).toHaveText(["Second", "Third", "First"]);

    // External mid-drag mutation cancels drag cleanly and releases capture before pointerup.
    await page.mouse.move(g0Box2.x + g0Box2.width / 2, g0Box2.y + g0Box2.height / 2);
    await page.mouse.down();
    await page.mouse.move(r2Box2.x + r2Box2.width / 2, r2Box2.y + r2Box2.height / 2, { steps: 3 });
    await expect(list.locator(".j3-sort-row").nth(2)).toHaveClass(/j3-sort-row--target/);
    await page.evaluate(() => window.__listFixture.mutateDragItems());
    await expect(list.locator(".j3-sort-row--target")).toHaveCount(0);
    await page.mouse.up();
    await expect(list.locator(".j3-list-row .j3-row-content > strong")).toHaveText([
      "External",
      "First",
      "Second",
      "Third",
    ]);
  },
);

test(
  "J3List reflows long labels cleanly at 412 px and 200% text scale with zero horizontal overflow, and stays legible under forced-colors",
  verification({
    component: "j3list",
    category: "reflow",
    states: ["rest", "grabbed", "focus-visible"],
    variants: ["narrow-412px", "text-scale-200", "forced-colors"],
    note: "Chromium 412 px viewport at 200 % root text scale (32 px html font-size) verifies zero horizontal overflow on unbroken long labels and unclipped ↕ grip; emulated forced-colors verifies distinct Highlight/HighlightText drop target, ButtonBorder grip, and HighlightText focus ring inside drop target. Firefox and WebKit are outside this test.",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 900 });
    const root = await mountListFixture(page);

    // 200 % text scale on narrow 412 px viewport: zero horizontal overflow on document and list.
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "32px";
    });
    const overflow = await page.evaluate(() => {
      const list = document.getElementById("list-long");
      const grip = list?.querySelector(".j3-sort-grip");
      const gripLabel = grip?.querySelector(".j3-button-label");
      return {
        docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        listOverflow: list ? list.scrollWidth - list.clientWidth : -1,
        gripScrollW: gripLabel?.scrollWidth ?? -1,
        gripClientW: gripLabel?.clientWidth ?? -1,
        gripRectW: grip?.getBoundingClientRect().width ?? -1,
        gripPadL: grip ? getComputedStyle(grip).paddingLeft : "",
      };
    });
    expect(overflow.docOverflow).toBeLessThanOrEqual(0);
    expect(overflow.listOverflow).toBeLessThanOrEqual(0);
    expect(overflow.gripScrollW, JSON.stringify(overflow)).toBeLessThanOrEqual(overflow.gripClientW);

    // Forced-colors legibility check on grip, drop target, and focus ring.
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "";
    });
    await page.emulateMedia({ forcedColors: "active" });
    const list = root.locator("#list-sortable");
    const grip0 = list.locator(".j3-sort-grip").nth(0);
    await grip0.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Space");
    await expect(list.locator(".j3-sort-row").nth(0)).toHaveClass(/j3-sort-row--target/);

    const fc = await list.locator(".j3-sort-row").nth(0).evaluate((row) => {
      const rowStyle = getComputedStyle(row);
      const gripEl = row.querySelector(".j3-sort-grip");
      const gripStyle = getComputedStyle(gripEl);
      const titleEl = row.querySelector(".j3-row-content > strong");
      const titleStyle = getComputedStyle(titleEl);
      return {
        rowBg: rowStyle.backgroundColor,
        rowColor: rowStyle.color,
        gripColor: gripStyle.color,
        gripBorder: gripStyle.borderTopColor,
        gripOutlineStyle: gripStyle.outlineStyle,
        gripOutlineColor: gripStyle.outlineColor,
        titleColor: titleStyle.color,
      };
    });
    expect(fc.rowBg).not.toBe("rgba(0, 0, 0, 0)");
    expect(fc.rowBg).not.toBe(fc.rowColor);
    expect(fc.gripColor).toBe(fc.rowColor);
    expect(fc.titleColor).toBe(fc.rowColor);
    expect(fc.gripOutlineStyle).toBe("solid");
    expect(fc.gripOutlineColor).toBe(fc.rowColor);
  },
);

test(
  "J3List hydrates SSR output with zero console errors or warnings",
  verification({
    component: "j3list",
    category: "rendering",
    states: ["ssr", "hydrated"],
    variants: ["sortable"],
    note: "Chromium SSR render and client hydration check for J3List in list-ssr.ts with zero console errors or hydration warnings. Firefox and WebKit are outside this test.",
  }),
  async ({ page }) => {
    const errors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error" || msg.type() === "warning") errors.push(`${msg.type()}: ${msg.text()}`);
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/list-ssr.ts").then(() => undefined));
    const ssrHtml = await page.evaluate(() => window.ssrHtml);
    expect(ssrHtml).toContain('data-j3-cmp="J3List"');
    expect(ssrHtml).toContain("j3-sort-grip");

    await page.evaluate(() => window.hydrate());
    await expect(page.locator("#ssr-list .j3-sort-grip")).toHaveCount(2);

    // Interactive after hydration.
    await page.locator("#ssr-list .j3-sort-grip").nth(0).focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.locator("#ssr-list .j3-list-row .j3-row-content > strong").nth(0)).toHaveText("extended");
    expect(errors).toEqual([]);
  },
);
