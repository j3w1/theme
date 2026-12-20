import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  transparent: "rgba(0, 0, 0, 0)",
  hover: "rgb(13, 7, 7)",
  disabledBorder: "rgb(42, 26, 26)",
  line: "rgb(72, 43, 43)",
  muted: "rgb(212, 134, 139)",
  text: "rgb(233, 148, 153)",
  bright: "rgb(255, 162, 167)",
  heading: "rgb(244, 238, 238)",
  focus: "rgb(229, 57, 53)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/lists.ts").then(() => undefined));
  const root = page.locator("#lists");
  await expect(root.locator("#list-sortable")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) =>
  locator.evaluate((el, properties) => {
    const style = getComputedStyle(el);
    return Object.fromEntries(properties.map((name) => [name, style.getPropertyValue(name)]));
  }, properties);

test(
  "J3List matches v1.38 computed styles for rest, clickable hover lift, current/selected, and A31 disabled (never lifts on hover)",
  verification({
    component: "j3list",
    category: "appearance",
    states: ["default", "hover", "active", "disabled"],
    variants: ["sortable", "empty"],
    note: "Chromium computed styles for J3List rows inside #list-sortable against v1.38 final cascade (A15), D-061 text sizes, and A31 disabled no-hover-lift rule.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const props = ["background-color", "color", "font-size", "line-height", "min-height", "padding-top", "padding-left", "border-bottom-width", "opacity", "cursor"];

    // Active row (default): hover fill, heading text, bold 12/18 strong, rose small, bright leading icon
    const activeRow = root.locator("#list-item-default");
    expect(await styleOf(activeRow, props)).toEqual({
      "background-color": V138.hover,
      color: V138.heading,
      "font-size": "12px",
      "line-height": "18px",
      "min-height": "26px",
      "padding-top": "4px",
      "padding-left": "8px",
      "border-bottom-width": "0px",
      opacity: "1",
      cursor: "auto",
    });
    await expect(activeRow.locator(".j3-row-content > strong")).toHaveCSS("color", V138.heading);
    await expect(activeRow.locator(".j3-row-content > strong")).toHaveCSS("font-weight", "700");
    await expect(activeRow.locator(".j3-row-content > small")).toHaveCSS("color", V138.text);
    await expect(activeRow.locator(":scope > .j3-icon")).toHaveCSS("color", V138.bright);

    // Rest row with meta (extended): transparent at rest, lifts to color.v5.hover on pointer hover
    const restRow = root.locator("#list-item-extended");
    await expect(restRow).toHaveCSS("background-color", V138.transparent);
    await expect(restRow.locator(".j3-row-content > strong")).toHaveCSS("color", V138.heading);
    await expect(restRow.locator(".j3-row-content > small")).toHaveCSS("color", V138.muted);

    await restRow.locator(".j3-row-action").hover();
    await expect(restRow).toHaveCSS("background-color", V138.hover);

    // Title-only row (high-contrast): strong:only-child rests rose (v1.38 line 3005)
    const onlyRow = root.locator("#list-item-high-contrast");
    await expect(onlyRow.locator(".j3-row-content > strong")).toHaveCSS("color", V138.text);

    // Disabled row (print): 38% opacity, 1px disabled-border, cursor not-allowed, hit-testable, NEVER lifts on hover (A31, a2.11)
    const disabledRow = root.locator("#list-item-print");
    expect(await styleOf(disabledRow, ["background-color", "opacity", "cursor", "border-top-width", "border-top-color"])).toEqual({
      "background-color": V138.transparent,
      opacity: "0.38",
      cursor: "not-allowed",
      "border-top-width": "1px",
      "border-top-color": V138.disabledBorder,
    });
    const box = await disabledRow.boundingBox();
    const listDisabledHit = await page.evaluate(({ x, y }) => {
      const el = document.elementFromPoint(x, y);
      return { id: el?.id ?? null, cursor: el ? getComputedStyle(el).cursor : null };
    }, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
    expect(listDisabledHit).toEqual({ id: "list-item-print", cursor: "not-allowed" });
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect(disabledRow).toHaveCSS("background-color", V138.transparent);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(root.locator("#lists-event")).toHaveText("none");

    // Empty list delegates directly to J3EmptyState (a2.9)
    await expect(root.locator('#list-empty [data-j3-cmp="J3EmptyState"] .j3-empty-state-title')).toHaveText("No profiles yet");
  },
);

test(
  "J3List supports keyboard ArrowUp/ArrowDown reorder on grip and preserves focus ring",
  verification({
    component: "j3list",
    category: "keyboard",
    states: ["focus-visible", "reordered"],
    variants: ["sortable"],
    note: "Keyboard reorder via ArrowDown/ArrowUp on .j3-sort-grip in Chromium; checks order update, bounds clamping, and 1px solid v5 focus ring.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const grips = root.locator("#list-sortable .j3-sort-grip");
    await expect(root.locator("#lists-order")).toHaveText("default,extended,high-contrast,print");

    // Tab to first grip
    await grips.first().focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(grips.first()).toBeFocused();
    expect(await styleOf(grips.first(), ["outline-style", "outline-width", "outline-color", "outline-offset"])).toEqual({
      "outline-style": "solid",
      "outline-width": "1px",
      "outline-color": V138.focus,
      "outline-offset": "2px",
    });

    // ArrowUp at top is a no-op
    await page.keyboard.press("ArrowUp");
    await expect(root.locator("#lists-order")).toHaveText("default,extended,high-contrast,print");

    // ArrowDown moves default from 0 to 1 and keeps focus on Move default without manual refocus (a2.6)
    await page.keyboard.press("ArrowDown");
    await expect(root.locator("#lists-order")).toHaveText("extended,default,high-contrast,print");
    await expect(root.locator("#lists-event")).toHaveText("reorder:0->1");
    await expect(grips.nth(1)).toBeFocused();
    await expect(grips.nth(1)).toHaveAttribute("aria-label", "Move default");

    // ArrowUp moves it back to 0 without manual refocus
    await page.keyboard.press("ArrowUp");
    await expect(root.locator("#lists-order")).toHaveText("default,extended,high-contrast,print");
    await expect(grips.first()).toBeFocused();
    await expect(grips.first()).toHaveAttribute("aria-label", "Move default");

    // Index-keyed string array ['Alpha', 'Beta'] also preserves focus on 'Move Alpha' (a2.6)
    const strGrips = root.locator("#list-strings .j3-sort-grip");
    await strGrips.first().focus();
    await expect(strGrips.first()).toHaveAttribute("aria-label", "Move Alpha");
    await page.keyboard.press("ArrowDown");
    await expect(strGrips.nth(1)).toBeFocused();
    await expect(strGrips.nth(1)).toHaveAttribute("aria-label", "Move Alpha");
  },
);

test(
  "J3ListRow and J3ActivityRow match v1.38 computed styles, hover lift, A31 disabled guard, focus ring, and safe href handling",
  verification({
    component: "j3listrow",
    category: "appearance",
    states: ["default", "hover", "focus-visible", "unread", "disabled", "active+disabled"],
    variants: ["J3ListRow", "J3ActivityRow", "href-safe", "href-refused", "forced-colors"],
    note: "Chromium verification of standalone J3ListRow and J3ActivityRow computed styles, clickable hover lift, A31 disabled no-hover-lift, disabled slotted controls, forced-colors active vs active+disabled contrast, keyboard focus ring, and F01 URL safety.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    // Standalone J3ListRow rest & hover
    const row = root.locator("#row-interactive");
    expect(await styleOf(row, ["background-color", "padding-top", "padding-left", "border-bottom-width", "border-bottom-color", "font-size", "line-height"])).toEqual({
      "background-color": V138.transparent,
      "padding-top": "5px",
      "padding-left": "10px",
      "border-bottom-width": "1px",
      "border-bottom-color": V138.line,
      "font-size": "11.5px",
      "line-height": "17.25px",
    });
    await expect(row.locator(".j3-row-content > strong")).toHaveCSS("color", V138.heading);
    await expect(row.locator(".j3-row-content > small")).toHaveCSS("color", V138.muted);

    await row.locator(".j3-row-action").hover();
    await expect(row).toHaveCSS("background-color", V138.hover);

    // Keyboard focus on .j3-row-action draws 1px solid v5 focus red at 2px offset
    await page.keyboard.press("Tab");
    await row.locator(".j3-row-action").focus();
    expect(await styleOf(row.locator(".j3-row-action"), ["outline-style", "outline-width", "outline-color", "outline-offset"])).toEqual({
      "outline-style": "solid",
      "outline-width": "1px",
      "outline-color": V138.focus,
      "outline-offset": "2px",
    });

    // Standalone active (selected) J3ListRow matches v1.38 cascade + aria-current (a2.3, a2.12)
    const standaloneActive = root.locator("#row-active-standalone");
    expect(await styleOf(standaloneActive, ["background-color", "color", "font-weight"])).toEqual({
      "background-color": V138.hover,
      color: V138.heading,
      "font-weight": "700",
    });
    await expect(standaloneActive.locator(".j3-row-content > small")).toHaveCSS("color", V138.text);
    await expect(standaloneActive.locator(":scope > .j3-icon")).toHaveCSS("color", V138.bright);
    await expect(standaloneActive.locator(".j3-row-action")).toHaveAttribute("aria-current", "true");

    // Disabled standalone J3ListRow is hit-testable with cursor not-allowed and NEVER lifts or emits (A31, a2.11)
    const disabledRow = root.locator("#row-disabled");
    await expect(disabledRow).toHaveCSS("opacity", "0.38");
    await expect(disabledRow).toHaveCSS("cursor", "not-allowed");
    await expect(disabledRow).toHaveCSS("border-top-color", V138.disabledBorder);
    await disabledRow.scrollIntoViewIfNeeded();
    const dBox = await disabledRow.boundingBox();
    const rowDisabledHit = await page.evaluate(({ x, y }) => {
      const el = document.elementFromPoint(x, y);
      return { id: el?.id ?? null, cursor: el ? getComputedStyle(el).cursor : null };
    }, { x: dBox.x + dBox.width / 2, y: dBox.y + dBox.height / 2 });
    expect(rowDisabledHit).toEqual({ id: "row-disabled", cursor: "not-allowed" });
    await page.mouse.move(dBox.x + dBox.width / 2, dBox.y + dBox.height / 2);
    await expect(disabledRow).toHaveCSS("background-color", V138.transparent);
    await page.mouse.click(dBox.x + dBox.width / 2, dBox.y + dBox.height / 2);
    await expect(root.locator("#lists-event")).not.toHaveText("disabled-activated");

    // Nested <label> for leading checkbox and <select> stay above .j3-row-action without triggering row activate/select (a2.14, a4.12)
    await root.locator("#row-lead-label").click();
    await expect(root.locator("#row-lead-check")).toBeChecked();
    await expect(root.locator("#lists-event")).toHaveText("none");
    await root.locator("#row-trailing-select").scrollIntoViewIfNeeded();
    const selBox = await root.locator("#row-trailing-select").boundingBox();
    const selHitId = await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.id ?? null,
      { x: selBox.x + selBox.width / 2, y: selBox.y + selBox.height / 2 },
    );
    expect(selHitId, "trailing select must hit-test above .j3-row-action overlay").toBe("row-trailing-select");
    await root.locator("#row-trailing-select").selectOption("urgent");
    await expect(root.locator("#lists-event")).toHaveText("select:urgent");

    // Disabled row keeps static text exposed while slotted leading/trailing controls are unreachable via Tab/focus (a4.5, a5.2)
    await expect(root.locator("#row-disabled-controls .j3-row-content")).not.toHaveAttribute("inert", "");
    const disabledControlsBlocked = await page.evaluate(() => {
      const cb = document.getElementById("row-disabled-lead-check");
      const sel = document.getElementById("row-disabled-trailing-select");
      cb?.focus();
      const cbFocused = document.activeElement === cb;
      sel?.focus();
      const selFocused = document.activeElement === sel;
      return {
        cbTabIndex: cb?.getAttribute("tabindex"),
        selTabIndex: sel?.getAttribute("tabindex"),
        cbFocused,
        selFocused,
      };
    });
    expect(disabledControlsBlocked).toEqual({
      cbTabIndex: "-1",
      selTabIndex: "-1",
      cbFocused: false,
      selFocused: false,
    });

    // Forced-colors: enabled active row opts into Highlight/HighlightText; active+disabled follows system palette (a4.6, a5.4)
    await page.emulateMedia({ forcedColors: "active" });
    const fcProbe = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.cssText = "forced-color-adjust:none;background-color:Highlight;color:HighlightText;position:absolute;visibility:hidden";
      document.body.appendChild(probe);
      const probeCs = getComputedStyle(probe);
      const highlightBg = probeCs.backgroundColor;
      const highlightText = probeCs.color;
      probe.remove();
      const normalStrong = document.querySelector("#row-interactive .j3-row-content > strong");
      return { highlightBg, highlightText, normalStrongColor: getComputedStyle(normalStrong).color };
    });
    const activeEnabled = root.locator("#row-active-standalone");
    const activeTitleOnly = root.locator("#row-active-title-only");
    const activeDisabled = root.locator("#row-active-disabled");
    await expect(activeEnabled).toHaveCSS("forced-color-adjust", "none");
    await expect(activeEnabled).toHaveCSS("background-color", fcProbe.highlightBg);
    await expect(activeEnabled).toHaveCSS("color", fcProbe.highlightText);
    await expect(activeEnabled.locator(".j3-row-content > strong")).toHaveCSS("color", fcProbe.highlightText);
    await expect(activeTitleOnly).toHaveCSS("forced-color-adjust", "none");
    await expect(activeTitleOnly).toHaveCSS("background-color", fcProbe.highlightBg);
    await expect(activeTitleOnly.locator(".j3-row-content > strong")).toHaveCSS("color", fcProbe.highlightText);
    await expect(activeDisabled).toHaveCSS("forced-color-adjust", "auto");
    await expect(activeDisabled).not.toHaveCSS("background-color", fcProbe.highlightBg);
    await expect(activeDisabled.locator(".j3-row-content > strong")).toHaveCSS("color", fcProbe.normalStrongColor);
    // Sortable drop target over a disabled row keeps system HighlightText foreground (a6.5)
    const sortTargetRow = root.locator("#list-sortable .j3-sort-row").last();
    await sortTargetRow.evaluate((el) => el.classList.add("j3-sort-row--target"));
    await expect(sortTargetRow).toHaveCSS("background-color", fcProbe.highlightBg);
    await expect(sortTargetRow.locator(".j3-row-content > strong")).toHaveCSS("color", fcProbe.highlightText);
    await sortTargetRow.evaluate((el) => el.classList.remove("j3-sort-row--target"));
    await page.emulateMedia({ forcedColors: "none" });

    // Safe vs refused href
    const safeLink = root.locator("#row-link-safe a.j3-row-action");
    await expect(safeLink).toHaveAttribute("href", "https://example.com/theme");
    await expect(safeLink).toHaveAttribute("target", "_blank");
    await expect(safeLink).toHaveAttribute("rel", "noopener noreferrer");
    await expect(root.locator("#row-link-refused a")).toHaveCount(0);
    await expect(root.locator("#row-link-refused .j3-row-action")).toHaveCount(0);
    await expect(root.locator("#row-link-disabled a.j3-row-action")).not.toHaveAttribute("href");

    // Nested action button stays clickable above .j3-row-action overlay
    await root.locator("#row-action-btn").click();
    await expect(root.locator("#lists-event")).toHaveText("nested-action");

    // J3ActivityRow rest, unread, hover, disabled (A31)
    const activity = root.locator("#activity-failed");
    expect(await styleOf(activity, ["background-color", "padding-top", "padding-left", "border-bottom-width", "border-bottom-color", "font-size", "line-height"])).toEqual({
      "background-color": V138.transparent,
      "padding-top": "5px",
      "padding-left": "10px",
      "border-bottom-width": "1px",
      "border-bottom-color": V138.line,
      "font-size": "11.5px",
      "line-height": "17.25px",
    });
    await expect(activity.locator(".j3-row-content > strong")).toHaveCSS("color", V138.bright);
    await expect(activity.locator(".j3-row-content > small")).toHaveCSS("color", V138.text);
    await root.locator("#activity-retry").click();
    await expect(root.locator("#lists-event")).toHaveText("activity-retry");

    const activityUnread = root.locator("#activity-unread");
    await expect(activityUnread.locator(".j3-row-content > strong")).toHaveCSS("color", V138.heading);
    await expect(activityUnread.locator(".j3-row-content > strong")).toHaveCSS("font-weight", "700");
    await activityUnread.locator(".j3-row-action").hover();
    await expect(activityUnread).toHaveCSS("background-color", V138.hover);

    const activityDisabled = root.locator("#activity-disabled");
    await expect(activityDisabled).toHaveCSS("opacity", "0.38");
    await expect(activityDisabled).toHaveCSS("cursor", "not-allowed");
    await activityDisabled.scrollIntoViewIfNeeded();
    const adBox = await activityDisabled.boundingBox();
    const activityDisabledHit = await page.evaluate(({ x, y }) => {
      const el = document.elementFromPoint(x, y);
      return { id: el?.id ?? null, cursor: el ? getComputedStyle(el).cursor : null };
    }, { x: adBox.x + adBox.width / 2, y: adBox.y + adBox.height / 2 });
    expect(activityDisabledHit).toEqual({ id: "activity-disabled", cursor: "not-allowed" });
    await page.mouse.move(adBox.x + adBox.width / 2, adBox.y + adBox.height / 2);
    await expect(activityDisabled).toHaveCSS("background-color", V138.transparent);
    await page.mouse.click(adBox.x + adBox.width / 2, adBox.y + adBox.height / 2);
    await expect(root.locator("#lists-event")).not.toHaveText("activity-disabled-activate");
  },
);

test(
  "J3List, J3ListRow, and J3ActivityRow hydrate SSR output with zero console errors or warnings and zero horizontal overflow at 1440 px and 412 px",
  verification({
    component: "j3list",
    category: "reflow",
    states: ["default", "hydrated"],
    variants: ["1440px", "412px"],
    note: "Chromium SSR/hydration check and responsive layout overflow check at 1440 px and 412 px.",
  }),
  async ({ page }) => {
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error" || msg.type() === "warning") errors.push(msg.text());
    });

    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/lists-ssr.ts").then(() => undefined));
    await expect(page.locator("#ssr-list")).toBeVisible();
    await page.evaluate(() => window.hydrate());
    await expect.poll(() => page.evaluate(() => window.ssrHydrated)).toBe(true);
    await page.locator("#ssr-list-row .j3-row-action").click();
    await expect(page.locator("#ssr-list-row")).toHaveClass(/j3-list-row--active/);
    expect(errors).toEqual([]);

    // Zero horizontal overflow at 1440 px, 412 px, and 412 px at 200% text scale with long unbroken titles/meta/trailing values (a2.15)
    for (const width of [1440, 412]) {
      await page.setViewportSize({ width, height: 900 });
      await fixture(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(0);
    }

    // 412 px at 200% text scale: long unbroken titles, meta, and trailing values wrap cleanly with zero overflow or clipping
    await page.setViewportSize({ width: 412, height: 900 });
    await fixture(page);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "32px";
    });
    const scaled = await page.evaluate(() => {
      const docOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      const rows = ["#row-long-wrap", "#activity-long-wrap"].map((sel) => {
        const el = document.querySelector(sel);
        const strong = el.querySelector(".j3-row-content > strong");
        const end = el.querySelector(".j3-end");
        const rRect = el.getBoundingClientRect();
        const sRect = strong.getBoundingClientRect();
        const eRect = end.getBoundingClientRect();
        return {
          sel,
          rowOverflow: el.scrollWidth - el.clientWidth,
          strongClipped: strong.scrollWidth > strong.clientWidth + 1,
          strongWraps: sRect.height > parseFloat(getComputedStyle(strong).lineHeight) * 1.5,
          endWithinRow: eRect.right <= rRect.right + 1,
        };
      });
      return { docOverflow, rows };
    });
    expect(scaled.docOverflow, "horizontal overflow at 412px 200% text scale").toBeLessThanOrEqual(0);
    for (const r of scaled.rows) {
      expect(r.rowOverflow, `${r.sel} overflow at 200%`).toBeLessThanOrEqual(0);
      expect(r.strongClipped, `${r.sel} strong must wrap rather than clip`).toBe(false);
      expect(r.strongWraps, `${r.sel} strong must wrap across multiple lines`).toBe(true);
      expect(r.endWithinRow, `${r.sel} trailing end must stay inside row`).toBe(true);
    }
  },
);
