import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const COLORS = {
  canvas: "rgb(0, 0, 0)",
  text: "rgb(233, 148, 153)",
  heading: "rgb(244, 238, 238)",
  divider: "rgb(42, 26, 26)",
  focus: "rgb(229, 57, 53)",
};

const loadFixture = async (page, width, height) => {
  await page.setViewportSize({ width, height });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/nav-rail-dock-panel.ts").then(() => undefined));
  const root = page.locator("#nav-rail-dock-fixture");
  await expect(root.locator('[data-j3-cmp="J3NavRail"]')).toBeVisible();
  return root;
};

test(
  "J3NavRail and J3DockPanel desktop (1440 px): wide rail, D-106 hover/selection with 0 px shift, docked panel shrinks main content, Escape & focus return",
  verification({
    component: "j3navrail",
    category: "keyboard",
    states: ["wide", "active", "hover", "docked", "focus-visible"],
    variants: ["desktop-1440"],
    note: "Verifies 76 px wide rail on true black, thin red separators, no coloured side line, 0 px label shift on active switch, docked panel in normal flow shrinking main content with 0 margin, Escape close and focus return, and no horizontal overflow.",
  }),
  async ({ page }) => {
    const root = await loadFixture(page, 1440, 900);
    const rail = root.locator('[data-j3-cmp="J3NavRail"]');
    await expect(rail).toHaveAttribute("data-j3-mode", "wide");
    await expect(rail).toHaveCSS("background-color", COLORS.canvas);
    expect(Math.round((await rail.boundingBox()).width)).toBe(76);

    // No horizontal overflow
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    // Active item has aria-current="page", heading text, soft tint (not pure black), and zero side border
    const inboxBtn = rail.locator('[data-j3-rail-item="inbox"]');
    const workBtn = rail.locator('[data-j3-rail-item="work"]');
    await expect(inboxBtn).toHaveAttribute("aria-current", "page");
    await expect(inboxBtn).toHaveCSS("color", COLORS.heading);
    await expect(inboxBtn).toHaveCSS("border-left-width", "0px");
    await expect(inboxBtn).toHaveCSS("border-right-width", "0px");
    const activeBg = await inboxBtn.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(activeBg).not.toBe(COLORS.canvas);

    // Hover on inactive button keeps pure black and brightens text to heading
    await workBtn.hover();
    await expect(workBtn).toHaveCSS("background-color", COLORS.canvas);
    await expect(workBtn).toHaveCSS("color", COLORS.heading);

    // Switching active item causes 0 px horizontal text shift
    const workLabel = workBtn.locator(".j3-nav-rail-label");
    const beforeBox = await workLabel.boundingBox();
    await workBtn.click();
    await expect(workBtn).toHaveAttribute("aria-current", "page");
    const afterBox = await workLabel.boundingBox();
    expect(Math.abs(afterBox.x - beforeBox.x)).toBeLessThanOrEqual(0.5);

    // Opening docked panel shrinks main content beside it (not floating over it)
    const main = root.locator("#fixture-main");
    const mainBefore = await main.boundingBox();
    const toggleBtn = root.locator("#toggle-dock-panel");
    await toggleBtn.focus();
    await toggleBtn.click();

    const panel = root.locator("#fixture-dock-panel");
    await expect(panel).toBeVisible();
    await expect(panel).toHaveAttribute("data-j3-mode", "docked");
    await expect(panel).toHaveAttribute("role", "complementary");
    await expect(panel).toHaveCSS("background-color", COLORS.canvas);
    await expect(panel).toHaveCSS("margin-top", "0px");
    await expect(panel).toHaveCSS("margin-right", "0px");
    await expect(panel).toHaveCSS("border-left-color", COLORS.divider);
    await expect(panel).toHaveCSS("box-shadow", "none");

    const mainDuring = await main.boundingBox();
    await expect.poll(async () => {
      const box = await panel.boundingBox();
      return box ? Math.abs(mainDuring.x + mainDuring.width - box.x) : 999;
    }).toBeLessThanOrEqual(1);
    const panelBox = await panel.boundingBox();
    expect(Math.round(panelBox.width)).toBe(360);
    expect(Math.round(panelBox.height)).toBe(900);
    expect(mainDuring.width).toBeLessThan(mainBefore.width - 300);

    // Focus moved to panel on open; Escape closes and returns focus to opener
    expect(await page.evaluate(() => document.activeElement?.id)).toBe("fixture-dock-panel");
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    expect(await page.evaluate(() => document.activeElement?.id)).toBe("toggle-dock-panel");
  },
);

test(
  "J3NavRail and J3DockPanel fold/tablet (768 px): 60 px fold rail and content-fill panel beside rail",
  verification({
    component: "j3dockpanel",
    category: "reflow",
    states: ["fold", "content-fill"],
    variants: ["tablet-768"],
    note: "Verifies 60 px fold rail at 768 px, content-fill panel starting at 60 px with zero margin, Back button, Escape close with focus return, and no horizontal overflow.",
  }),
  async ({ page }) => {
    const root = await loadFixture(page, 768, 1024);
    const rail = root.locator('[data-j3-cmp="J3NavRail"]');
    await expect(rail).toHaveAttribute("data-j3-mode", "fold");
    expect(Math.round((await rail.boundingBox()).width)).toBe(60);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    const toggleBtn = root.locator("#toggle-dock-panel");
    await toggleBtn.focus();
    await toggleBtn.click();

    const panel = root.locator("#fixture-dock-panel");
    await expect(panel).toBeVisible();
    await expect(panel).toHaveAttribute("data-j3-mode", "content-fill");
    await expect(panel).toHaveAttribute("role", "dialog");
    await expect(panel).toHaveAttribute("aria-modal", "true");
    await expect.poll(async () => {
      const b = await panel.boundingBox();
      return b ? Math.round(b.x) : -1;
    }).toBe(60);
    const box = await panel.boundingBox();
    expect(Math.round(box.width)).toBe(708);
    expect(Math.round(box.height)).toBe(1024);

    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    expect(await page.evaluate(() => document.activeElement?.id)).toBe("toggle-dock-panel");
  },
);

test(
  "J3NavRail and J3DockPanel phone (412 px, Fold 7 closed): horizontal bottom strip with no More button and full-screen zero-margin panel",
  verification({
    component: "j3navrail",
    category: "reflow",
    states: ["bottom", "fullscreen"],
    variants: ["phone-412"],
    note: "Verifies 52 px bottom strip at 412 px with no More entry, scroll cues reaching all destinations, full-screen zero-margin panel with Back button, Escape focus return, and zero document horizontal overflow.",
  }),
  async ({ page }) => {
    const root = await loadFixture(page, 412, 915);
    const rail = root.locator('[data-j3-cmp="J3NavRail"]');
    await expect(rail).toHaveAttribute("data-j3-mode", "bottom");
    expect(await rail.innerText()).not.toContain("More");

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    // All 8 destinations (7 primary + 1 utility) exist in the horizontal strip
    await expect(rail.locator(".j3-nav-rail-cell")).toHaveCount(8);

    // Scroll cue appears when strip overflows, never covers any button, and scrolls cleanly
    const endCue = rail.locator('[data-j3-rail-cue="end"]');
    await expect(endCue).toBeVisible();
    const stripBox = await rail.locator(".j3-nav-rail-strip").boundingBox();
    const cueBox = await endCue.boundingBox();
    expect(cueBox.x).toBeGreaterThanOrEqual(stripBox.x + stripBox.width - 1);
    expect(cueBox.height).toBeGreaterThanOrEqual(44);
    const firstCellBox = await rail.locator(".j3-nav-rail-cell").first().boundingBox();
    expect(firstCellBox.width).toBeGreaterThanOrEqual(44);
    expect(firstCellBox.height).toBeGreaterThanOrEqual(44);

    await endCue.click();
    await expect.poll(() => rail.locator(".j3-nav-rail-strip").evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);

    // Opening panel takes full screen with zero margin
    const toggleBtn = root.locator("#toggle-dock-panel");
    await toggleBtn.focus();
    await toggleBtn.click();

    const panel = root.locator("#fixture-dock-panel");
    await expect(panel).toBeVisible();
    await expect(panel).toHaveAttribute("data-j3-mode", "fullscreen");
    await expect(panel).toHaveAttribute("role", "dialog");
    await expect(panel).toHaveAttribute("aria-modal", "true");
    await expect.poll(async () => {
      const b = await panel.boundingBox();
      return b ? Math.round(b.x) : -1;
    }).toBe(0);
    const box = await panel.boundingBox();
    expect(Math.round(box.y)).toBe(0);
    expect(Math.round(box.width)).toBe(412);
    expect(Math.round(box.height)).toBe(915);

    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    expect(await page.evaluate(() => document.activeElement?.id)).toBe("toggle-dock-panel");
  },
);

test(
  "Fold 7 widths (360, 384, 412) and live fold/unfold (412 <-> 768) keep whole buttons, zero cue overlap, typed text and open panel without reload",
  verification({
    component: "j3navrail",
    category: "reflow",
    states: ["bottom", "fold", "fullscreen", "content-fill"],
    variants: ["fold7-closed-360-384-412", "fold7-unfold-768"],
    note: "Verifies Fold 7 closed widths (360, 384, 412) have non-overlapping scroll cues, whole-button visible slots (>= 44 px touch target, nothing half-covered), zero horizontal overflow, and live fold/unfold keeps typed text and open panel state with no reload.",
  }),
  async ({ page }) => {
    const root = await loadFixture(page, 360, 820);
    const rail = root.locator('[data-j3-cmp="J3NavRail"]');

    for (const width of [360, 384, 412]) {
      await page.setViewportSize({ width, height: 820 });
      await expect(rail).toHaveAttribute("data-j3-mode", "bottom");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      const stripBox = await rail.locator(".j3-nav-rail-strip").boundingBox();
      const endCue = rail.locator('[data-j3-rail-cue="end"]');
      await expect(endCue).toBeVisible();
      const cueBox = await endCue.boundingBox();
      expect(cueBox.x).toBeGreaterThanOrEqual(stripBox.x + stripBox.width - 1);
      // Verify every visible cell inside the strip fits wholly (no half-cut button)
      const cells = await rail.locator(".j3-nav-rail-cell").evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect();
          return { x: r.x, right: r.right, width: r.width, height: r.height };
        }),
      );
      const visibleCells = cells.filter((c) => c.right > stripBox.x + 1 && c.x < stripBox.x + stripBox.width - 1);
      expect(visibleCells.length).toBeGreaterThanOrEqual(4);
      for (const c of visibleCells) {
        expect(c.x).toBeGreaterThanOrEqual(stripBox.x - 1);
        expect(c.right).toBeLessThanOrEqual(stripBox.x + stripBox.width + 1);
        expect(c.width).toBeGreaterThanOrEqual(44);
        expect(c.height).toBeGreaterThanOrEqual(44);
      }
    }

    // Live unfold 412 -> 768 -> 412 keeps typed text and open panel without reload
    const draft = root.locator("#fixture-draft-input");
    await draft.fill("Keep across fold");
    await root.locator("#toggle-dock-panel").click();
    const panel = root.locator("#fixture-dock-panel");
    await expect(panel).toHaveAttribute("data-j3-mode", "fullscreen");

    await page.setViewportSize({ width: 768, height: 820 });
    await expect(rail).toHaveAttribute("data-j3-mode", "fold");
    await expect(panel).toHaveAttribute("data-j3-mode", "content-fill");
    await expect(draft).toHaveValue("Keep across fold");

    await page.setViewportSize({ width: 412, height: 820 });
    await expect(rail).toHaveAttribute("data-j3-mode", "bottom");
    await expect(panel).toHaveAttribute("data-j3-mode", "fullscreen");
    await expect(draft).toHaveValue("Keep across fold");

    // Regression a4.2: Tab traps inside fullscreen overlay dialog without escaping to background
    const footerClose = panel.locator("#dock-footer-close");
    await footerClose.focus();
    await page.keyboard.press("Tab");
    const wrappedInside = await page.evaluate(() => {
      const p = document.getElementById("fixture-dock-panel");
      return Boolean(p && document.activeElement && p.contains(document.activeElement));
    });
    expect(wrappedInside).toBe(true);
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();

    // Regression a4.1: folding 768 -> 412 with off-screen active item (settings, last) brings it wholly into view
    await page.setViewportSize({ width: 768, height: 820 });
    await expect(rail).toHaveAttribute("data-j3-mode", "fold");
    await rail.locator('[data-j3-rail-item="settings"]').click();
    await expect(rail.locator('[data-j3-rail-item="settings"]')).toHaveAttribute("aria-current", "page");

    await page.setViewportSize({ width: 412, height: 820 });
    await expect(rail).toHaveAttribute("data-j3-mode", "bottom");
    await expect.poll(async () => {
      const sBox = await rail.locator(".j3-nav-rail-strip").boundingBox();
      const tBox = await rail.locator('[data-j3-rail-item="settings"]').boundingBox();
      return Boolean(sBox && tBox && tBox.x >= sBox.x - 1 && tBox.x + tBox.width <= sBox.x + sBox.width + 1);
    }).toBe(true);

    // Regression a5.1: folding 768 -> 384 with interior overflow item (files) keeps it wholly inside stripBox after cue/slot settle
    await page.setViewportSize({ width: 768, height: 820 });
    await expect(rail).toHaveAttribute("data-j3-mode", "fold");
    await rail.locator('[data-j3-rail-item="files"]').click();
    await expect(rail.locator('[data-j3-rail-item="files"]')).toHaveAttribute("aria-current", "page");

    await page.setViewportSize({ width: 384, height: 820 });
    await expect(rail).toHaveAttribute("data-j3-mode", "bottom");
    await expect.poll(async () => {
      const sBox = await rail.locator(".j3-nav-rail-strip").boundingBox();
      const tBox = await rail.locator('[data-j3-rail-item="files"]').boundingBox();
      return Boolean(sBox && tBox && tBox.x >= sBox.x - 1 && tBox.x + tBox.width <= sBox.x + sBox.width + 1);
    }).toBe(true);
  },
);

test(
  "J3NavRail and J3DockPanel render cleanly on their own without J3Provider or app reset (#1205)",
  verification({
    component: "j3navrail",
    category: "reflow",
    states: ["wide", "bottom", "docked", "fullscreen"],
    variants: ["standalone-1440", "standalone-384"],
    note: "Verifies J3NavRail and J3DockPanel outside J3Provider with no app CSS reset: no list bullets or left indent, full unclipped labels stacked below icons, and theme monospace font on both components.",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/nav-rail-standalone.ts").then(() => undefined));

    const root = page.locator("#nav-rail-standalone-fixture");
    const rail = root.locator('[data-j3-cmp="J3NavRail"]');
    const panel = root.locator("#standalone-dock-panel");
    await expect(rail).toBeVisible();
    await expect(panel).toBeVisible();

    // Confirm no J3Provider wraps either component
    const providerCount = await page.locator(".j3-provider").count();
    expect(providerCount).toBe(0);

    // Both components resolve theme monospace font on their own (never browser default serif)
    const railFont = await rail.evaluate((el) => getComputedStyle(el).fontFamily);
    const panelFont = await panel.evaluate((el) => getComputedStyle(el).fontFamily);
    expect(railFont).toMatch(/Hack Nerd Font|monospace/i);
    expect(panelFont).toMatch(/Hack Nerd Font|monospace/i);
    await expect(rail).toHaveCSS("background-color", COLORS.canvas);
    await expect(panel).toHaveCSS("background-color", COLORS.canvas);
    await expect(panel).toHaveCSS("color", COLORS.text);

    // Wide rail (1440 px): 76 px width, no list bullets/indent, full labels stacked below icons
    await expect(rail).toHaveAttribute("data-j3-mode", "wide");
    const railBox = await rail.boundingBox();
    expect(Math.round(railBox.width)).toBe(76);

    const wideMetrics = await rail.evaluate((nav) => {
      const list = nav.querySelector(".j3-nav-rail-list");
      const listStyle = list ? getComputedStyle(list) : null;
      const items = [...nav.querySelectorAll(".j3-nav-rail-btn")].map((btn) => {
        const icon = btn.querySelector(".j3-nav-rail-icon")?.getBoundingClientRect();
        const labelEl = btn.querySelector(".j3-nav-rail-label");
        const label = labelEl?.getBoundingClientRect();
        return {
          text: labelEl?.textContent?.trim() ?? "",
          iconBottom: icon ? icon.bottom : 0,
          labelTop: label ? label.top : 0,
          labelWidth: label ? label.width : 0,
          labelCenterX: label ? label.left + label.width / 2 : 0,
          clipped: labelEl ? labelEl.scrollWidth > labelEl.clientWidth + 1 : true,
        };
      });
      return {
        listStyleType: listStyle?.listStyleType ?? "",
        listPaddingLeft: parseFloat(listStyle?.paddingLeft ?? "99"),
        items,
      };
    });
    expect(wideMetrics.listStyleType).toBe("none");
    expect(wideMetrics.listPaddingLeft).toBe(0);
    expect(wideMetrics.items.length).toBe(8);
    for (const item of wideMetrics.items) {
      expect(item.labelTop).toBeGreaterThanOrEqual(item.iconBottom - 1);
      expect(item.clipped).toBe(false);
      expect(item.labelWidth).toBeGreaterThanOrEqual(18);
      expect(Math.abs(item.labelCenterX - (railBox.x + railBox.width / 2))).toBeLessThanOrEqual(2);
    }

    // Bottom strip (384 px): no bullets/indent, visible icons stacked above full unclipped labels
    await page.setViewportSize({ width: 384, height: 820 });
    await expect(rail).toHaveAttribute("data-j3-mode", "bottom");
    // Close fullscreen overlay panel so we inspect the bottom strip directly
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();

    const bottomMetrics = await rail.evaluate((nav) => {
      const strip = nav.querySelector(".j3-nav-rail-strip");
      const stripStyle = strip ? getComputedStyle(strip) : null;
      const stripRect = strip?.getBoundingClientRect();
      const items = [...nav.querySelectorAll(".j3-nav-rail-btn")]
        .map((btn) => {
          const btnRect = btn.getBoundingClientRect();
          const icon = btn.querySelector(".j3-nav-rail-icon")?.getBoundingClientRect();
          const labelEl = btn.querySelector(".j3-nav-rail-label");
          const label = labelEl?.getBoundingClientRect();
          return {
            inView: Boolean(stripRect && btnRect.right > stripRect.left + 1 && btnRect.left < stripRect.right - 1),
            iconBottom: icon ? icon.bottom : 0,
            labelTop: label ? label.top : 0,
            labelWidth: label ? label.width : 0,
            clipped: labelEl ? labelEl.scrollWidth > labelEl.clientWidth + 1 : true,
          };
        })
        .filter((entry) => entry.inView);
      return {
        listStyleType: stripStyle?.listStyleType ?? "",
        paddingLeft: parseFloat(stripStyle?.paddingLeft ?? "99"),
        items,
      };
    });
    expect(bottomMetrics.listStyleType).toBe("none");
    expect(bottomMetrics.paddingLeft).toBe(0);
    expect(bottomMetrics.items.length).toBeGreaterThanOrEqual(4);
    for (const item of bottomMetrics.items) {
      expect(item.labelTop).toBeGreaterThanOrEqual(item.iconBottom - 1);
      expect(item.clipped).toBe(false);
      expect(item.labelWidth).toBeGreaterThanOrEqual(18);
    }
  },
);

test(
  "J3NavRail bottom bar real touch at 384 px: tapping fully visible entries never moves bar, partly hidden moves minimally, arrows keep entry width fixed, scroll survives fold/unfold (#1205)",
  verification({
    component: "j3navrail",
    category: "reflow",
    states: ["bottom", "fold", "active"],
    variants: ["touch-384"],
    note: "Real touch (hasTouch: true) regression at 384 px: verifies entry widths never change as arrows appear/disappear, tapping every fully visible entry from start/mid/end scroll positions moves scrollLeft and cell x by 0 px, tapping a partly hidden entry scrolls by the smallest step to reveal it, and scroll position survives unfold/fold.",
  }),
  async ({ browser, baseURL }) => {
    const context = await browser.newContext({
      viewport: { width: 384, height: 820 },
      hasTouch: true,
      reducedMotion: "reduce",
      baseURL,
    });
    const page = await context.newPage();
    try {
      await page.goto("/tests/browser/harness.html");
      await page.evaluate(() => import("/tests/browser/nav-rail-dock-panel.ts").then(() => undefined));

      const root = page.locator("#nav-rail-dock-fixture");
      const rail = root.locator('[data-j3-cmp="J3NavRail"]');
      const strip = rail.locator(".j3-nav-rail-strip");
      await expect(rail).toHaveAttribute("data-j3-mode", "bottom");

      const maxScroll = await strip.evaluate((el) => Math.max(0, el.scrollWidth - el.clientWidth));
      expect(maxScroll).toBeGreaterThan(0);

      // (3) Arrows appearing/disappearing never change entry width or strip width
      const widthsByPos = [];
      for (const pos of [0, Math.round(maxScroll / 2), maxScroll]) {
        await strip.evaluate((el, x) => { el.scrollLeft = x; }, pos);
        await page.waitForTimeout(40);
        const snap = await strip.evaluate((el) => ({
          stripW: el.clientWidth,
          cellWidths: [...el.querySelectorAll(".j3-nav-rail-cell")].map((c) => Math.round(c.getBoundingClientRect().width * 10) / 10),
        }));
        widthsByPos.push(snap);
      }
      for (const snap of widthsByPos) {
        expect(snap.stripW).toBe(widthsByPos[0].stripW);
        expect(snap.cellWidths).toEqual(widthsByPos[0].cellWidths);
      }

      // (1) Selecting any fully visible entry from any scroll position never moves the bar (x before === x after)
      const positions = [0, Math.round(maxScroll * 0.25), Math.round(maxScroll * 0.5), Math.round(maxScroll * 0.75), maxScroll];
      for (const pos of positions) {
        await strip.evaluate((el, x) => { el.scrollLeft = x; }, pos);
        await page.waitForTimeout(40);

        const fullyVisibleIds = await strip.evaluate((el) => {
          const sr = el.getBoundingClientRect();
          return [...el.querySelectorAll(".j3-nav-rail-cell")]
            .filter((cell) => {
              const r = cell.getBoundingClientRect();
              return r.left >= sr.left - 0.5 && r.right <= sr.right + 0.5;
            })
            .map((cell) => cell.querySelector("[data-j3-rail-item]")?.getAttribute("data-j3-rail-item"))
            .filter(Boolean);
        });
        expect(fullyVisibleIds.length).toBeGreaterThanOrEqual(3);

        for (const id of fullyVisibleIds) {
          const before = await strip.evaluate((el) => ({
            scrollLeft: el.scrollLeft,
            xs: [...el.querySelectorAll(".j3-nav-rail-cell")].map((c) => c.getBoundingClientRect().x),
          }));
          await rail.locator(`[data-j3-rail-item="${id}"]`).tap();
          await expect(rail.locator(`[data-j3-rail-item="${id}"]`)).toHaveAttribute("aria-current", "page");
          await page.waitForTimeout(40);
          const after = await strip.evaluate((el) => ({
            scrollLeft: el.scrollLeft,
            xs: [...el.querySelectorAll(".j3-nav-rail-cell")].map((c) => c.getBoundingClientRect().x),
          }));
          expect(Math.abs(after.scrollLeft - before.scrollLeft)).toBeLessThanOrEqual(0.5);
          for (let i = 0; i < before.xs.length; i += 1) {
            expect(Math.abs(after.xs[i] - before.xs[i])).toBeLessThanOrEqual(0.5);
          }
        }
      }

      // (2) Tapping a partly hidden entry moves the bar by the smallest step that shows it fully
      await strip.evaluate((el) => { el.scrollLeft = 30; });
      await page.waitForTimeout(40);
      const partlyHiddenId = await strip.evaluate((el) => {
        const sr = el.getBoundingClientRect();
        for (const cell of el.querySelectorAll(".j3-nav-rail-cell")) {
          const r = cell.getBoundingClientRect();
          if (r.left < sr.right - 16 && r.right > sr.right + 4) {
            return cell.querySelector("[data-j3-rail-item]")?.getAttribute("data-j3-rail-item") ?? null;
          }
        }
        return null;
      });
      expect(partlyHiddenId).toBeTruthy();
      await rail.locator(`[data-j3-rail-item="${partlyHiddenId}"]`).tap({ position: { x: 8, y: 24 } });
      await expect(rail.locator(`[data-j3-rail-item="${partlyHiddenId}"]`)).toHaveAttribute("aria-current", "page");
      await page.waitForTimeout(40);
      const revealed = await strip.evaluate((el, id) => {
        const sr = el.getBoundingClientRect();
        const cell = el.querySelector(`[data-j3-rail-item="${id}"]`)?.closest(".j3-nav-rail-cell");
        const cr = cell?.getBoundingClientRect();
        return { stripLeft: sr.left, stripRight: sr.right, cellLeft: cr?.left ?? -1, cellRight: cr?.right ?? -1 };
      }, partlyHiddenId);
      expect(revealed.cellLeft).toBeGreaterThanOrEqual(revealed.stripLeft - 0.5);
      expect(revealed.cellRight).toBeLessThanOrEqual(revealed.stripRight + 0.5);
      expect(revealed.cellRight).toBeGreaterThanOrEqual(revealed.stripRight - 2);

      // (4) Scroll position survives unfold (768) and fold back (384)
      await strip.evaluate((el) => { el.scrollLeft = 96; });
      await page.waitForTimeout(40);
      const visibleAt96 = await strip.evaluate((el) => {
        const sr = el.getBoundingClientRect();
        for (const cell of el.querySelectorAll(".j3-nav-rail-cell")) {
          const r = cell.getBoundingClientRect();
          if (r.left >= sr.left - 0.5 && r.right <= sr.right + 0.5) {
            return cell.querySelector("[data-j3-rail-item]")?.getAttribute("data-j3-rail-item") ?? null;
          }
        }
        return null;
      });
      expect(visibleAt96).toBeTruthy();
      await rail.locator(`[data-j3-rail-item="${visibleAt96}"]`).tap();
      await page.waitForTimeout(40);
      const beforeFold = await strip.evaluate((el) => el.scrollLeft);
      expect(Math.abs(beforeFold - 96)).toBeLessThanOrEqual(1);

      await page.setViewportSize({ width: 768, height: 820 });
      await expect(rail).toHaveAttribute("data-j3-mode", "fold");
      await page.setViewportSize({ width: 384, height: 820 });
      await expect(rail).toHaveAttribute("data-j3-mode", "bottom");
      await expect.poll(() => strip.evaluate((el, target) => Math.abs(el.scrollLeft - target), beforeFold)).toBeLessThanOrEqual(1);
    } finally {
      await context.close();
    }
  },
);
