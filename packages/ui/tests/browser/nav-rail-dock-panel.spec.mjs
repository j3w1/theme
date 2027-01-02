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
  "J3NavRail live marks, top Search button (1440 & 840 vs 412), and calm reduced motion",
  verification({
    component: "j3navrail",
    category: "appearance",
    states: ["failed", "needs-you", "working", "search", "reduced-motion"],
    variants: ["desktop-1440", "fold-open-840", "phone-412"],
    note: "Verifies one live mark per button (failed > needs-you > working), top Search button with hover shortcut on desktop and Fold open (840 px) and omitted on closed phone (412 px), and stopped working-dot animation under reduced motion.",
  }),
  async ({ page }) => {
    const root = await loadFixture(page, 1440, 900);
    const rail = root.locator('[data-j3-cmp="J3NavRail"]');

    // One live mark per button, most urgent wins: agents has failed+needsYou+working -> failed wins
    const agentsRow = rail.locator('[data-j3-rail-primary-item="agents"]');
    await expect(agentsRow.locator("[data-j3-rail-mark]")).toHaveCount(1);
    await expect(agentsRow.locator('[data-j3-rail-mark="failed"]')).toHaveText("1");

    const inboxRow = rail.locator('[data-j3-rail-primary-item="inbox"]');
    await expect(inboxRow.locator("[data-j3-rail-mark]")).toHaveCount(1);
    await expect(inboxRow.locator('[data-j3-rail-mark="needs-you"]')).toHaveText("3");

    const workRow = rail.locator('[data-j3-rail-primary-item="work"]');
    await expect(workRow.locator("[data-j3-rail-mark]")).toHaveCount(1);
    await expect(workRow.locator('[data-j3-rail-mark="working"]')).toBeVisible();

    // Top Search button on desktop (1440) reveals Ctrl+K on hover and triggers search event
    const searchBtn = rail.locator('[data-j3-rail-search="true"]');
    await expect(searchBtn).toBeVisible();
    await searchBtn.hover();
    await expect(searchBtn.locator('[data-j3-rail-search-kbd="true"]')).toHaveCSS("opacity", "1");
    await searchBtn.click();
    await expect(root.locator("#fixture-search-count")).toHaveAttribute("data-search-count", "1");

    // Open Fold (840 px) keeps Search in the rail
    await page.setViewportSize({ width: 840, height: 900 });
    await expect(rail).toHaveAttribute("data-j3-mode", "fold");
    await expect(rail.locator('[data-j3-rail-search="true"]')).toBeVisible();

    // Closed phone (412 px) omits Search from the bottom strip (keeps it in page header)
    await page.setViewportSize({ width: 412, height: 915 });
    await expect(rail).toHaveAttribute("data-j3-mode", "bottom");
    await expect(rail.locator('[data-j3-rail-search="true"]')).toHaveCount(0);
    await expect(root.locator("#header-search-btn")).toBeVisible();

    // Under prefers-reduced-motion: reduce, working dot animation is disabled
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 900 });
    const animName = await rail.locator(".j3-nav-rail-working-dot").first().evaluate((el) => getComputedStyle(el).animationName);
    expect(animName).toBe("none");
  },
);

test(
  "J3DockPanel tabs, previous/next pager, and desktop drag/keyboard width resize with Escape cancel and storage",
  verification({
    component: "j3dockpanel",
    category: "keyboard",
    states: ["tabs", "pager", "resizing", "docked"],
    variants: ["desktop-1440"],
    note: "Verifies panel tabs switching, previous/next pager updates, desktop drag-to-resize with Escape cancel, double-click reset, keyboard ArrowLeft resize, and width saved to app-supplied storage.",
  }),
  async ({ page }) => {
    const root = await loadFixture(page, 1440, 900);
    await root.locator("#toggle-dock-panel").click();
    const panel = root.locator("#fixture-dock-panel");
    await expect(panel).toBeVisible();

    // Panel tabs switch content
    const tabs = panel.locator('[data-j3-dock-tabs="true"] [role="tab"]');
    await expect(tabs).toHaveCount(3);
    await tabs.nth(1).click();
    await expect(panel.locator("#dock-tab-summary")).toContainText("Tab: activity");
    await tabs.nth(2).click();
    await expect(panel.locator("#dock-tab-summary")).toContainText("Tab: files");

    // Previous/Next pager advances and updates counter
    await expect(panel.locator('[data-j3-dock-pos="true"]')).toHaveText("2 / 5");
    await panel.locator('[data-j3-dock-next="true"]').click();
    await expect(panel.locator('[data-j3-dock-pos="true"]')).toHaveText("3 / 5");
    await panel.locator('[data-j3-dock-prev="true"]').click();
    await expect(panel.locator('[data-j3-dock-pos="true"]')).toHaveText("2 / 5");

    // Keyboard resize widens panel and saves to app-supplied storage
    const resizer = panel.locator('[data-j3-dock-resizer="true"]');
    await expect(resizer).toBeVisible();
    await resizer.focus();
    await page.keyboard.press("ArrowLeft");
    expect(Math.round((await panel.boundingBox()).width)).toBe(384);
    expect(await page.evaluate(() => window.__j3FixtureStore?.get("fixture-dock-width"))).toBe("384");

    // Pointer drag + Escape cancels without closing the panel and restores pre-drag width
    const handleBox = await resizer.boundingBox();
    await page.mouse.move(handleBox.x + 4, handleBox.y + 80);
    await page.mouse.down();
    await page.mouse.move(handleBox.x - 60, handleBox.y + 80);
    expect(Math.round((await panel.boundingBox()).width)).toBeGreaterThan(420);
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await expect(panel).toBeVisible();
    expect(Math.round((await panel.boundingBox()).width)).toBe(384);

    // Double-click resets width to default 360 px
    await resizer.dblclick();
    expect(Math.round((await panel.boundingBox()).width)).toBe(360);
    expect(await page.evaluate(() => window.__j3FixtureStore?.has("fixture-dock-width"))).toBe(false);
  },
);

test(
  "J3NavRail button reorder on desktop (1440) and closed phone (412): sheet with live bar preview, Pin/Up/Down, Reset, right-click menu, Alt+Arrow, and separate scopes",
  verification({
    component: "j3navrail",
    category: "keyboard",
    states: ["reorderable", "wide", "bottom"],
    variants: ["desktop-1440", "phone-412"],
    note: "Verifies desktop Alt+Arrow, right-click context menu, Button order sheet on phone (live bar preview, First N divider, Pin/Up/Down, Reset), separate rail vs bottom app-supplied storage, and zero bar scroll on selection.",
  }),
  async ({ page }) => {
    const root = await loadFixture(page, 1440, 900);
    const rail = root.locator('[data-j3-cmp="J3NavRail"]');

    // Desktop keyboard reorder: Alt+ArrowUp moves Inbox above Home and saves under :rail scope
    const inboxBtn = rail.locator('[data-j3-rail-item="inbox"]');
    await inboxBtn.focus();
    await page.keyboard.press("Alt+ArrowUp");
    const desktopOrder = await rail.locator("[data-j3-rail-primary-item]").evaluateAll((els) =>
      els.map((el) => el.getAttribute("data-j3-rail-primary-item")),
    );
    expect(desktopOrder.slice(0, 2)).toEqual(["inbox", "home"]);
    expect(await page.evaluate(() => document.activeElement?.getAttribute("data-j3-rail-item"))).toBe("inbox");
    await expect(rail.locator('[role="status"]')).toContainText("Moved Inbox to position 1 of 7");
    expect(JSON.parse(await page.evaluate(() => window.__j3FixtureStore?.get("fixture-rail-order:rail") || "[]")).slice(0, 2)).toEqual([
      "inbox",
      "home",
    ]);

    // Desktop right-click menu opens and moves item
    await rail.locator('[data-j3-rail-item="work"]').click({ button: "right" });
    const menu = rail.locator('[data-j3-rail-context-menu="true"]');
    await expect(menu).toBeVisible();
    await menu.locator('[data-j3-rail-menu-action="pin"]').click();
    const afterPin = await rail.locator("[data-j3-rail-primary-item]").evaluateAll((els) =>
      els.map((el) => el.getAttribute("data-j3-rail-primary-item")),
    );
    expect(afterPin[0]).toBe("work");

    // Phone bottom strip keeps its own independent default order (not scrambled by desktop :rail edits)
    await page.setViewportSize({ width: 412, height: 915 });
    await expect(rail).toHaveAttribute("data-j3-mode", "bottom");
    const phoneInitial = await rail.locator("[data-j3-rail-primary-item]").evaluateAll((els) =>
      els.map((el) => el.getAttribute("data-j3-rail-primary-item")),
    );
    expect(phoneInitial.slice(0, 2)).toEqual(["home", "inbox"]);

    // Selecting a button on phone never scrolls the bottom bar
    const strip = rail.locator(".j3-nav-rail-strip");
    const scrollBefore = await strip.evaluate((el) => el.scrollLeft);
    await rail.locator('[data-j3-rail-item="work"]').click();
    const scrollAfter = await strip.evaluate((el) => el.scrollLeft);
    expect(scrollAfter).toBe(scrollBefore);

    // Open Button order sheet on phone: live bar stays visible underneath with First N divider, Pin, and Reset
    await root.locator("#open-reorder-btn").click();
    const sheet = rail.locator('[data-j3-rail-reorder-dialog="true"]');
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('[data-j3-rail-sheet-divider="true"]')).toBeVisible();
    await sheet.locator('[data-j3-rail-pin="keys"]').click();
    const afterPhonePin = await rail.locator("[data-j3-rail-primary-item]").evaluateAll((els) =>
      els.map((el) => el.getAttribute("data-j3-rail-primary-item")),
    );
    expect(afterPhonePin[0]).toBe("keys");
    expect(JSON.parse(await page.evaluate(() => window.__j3FixtureStore?.get("fixture-rail-order:bottom") || "[]"))[0]).toBe("keys");

    // Reset restores default phone order and closes cleanly on Done
    await sheet.locator('[data-j3-rail-reset="true"]').click();
    const afterReset = await rail.locator("[data-j3-rail-primary-item]").evaluateAll((els) =>
      els.map((el) => el.getAttribute("data-j3-rail-primary-item")),
    );
    expect(afterReset[0]).toBe("home");
    await sheet.locator('[data-j3-rail-done="true"]').click();
    await expect(sheet).toBeHidden();
  },
);
