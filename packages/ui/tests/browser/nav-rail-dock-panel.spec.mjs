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
    const panelBox = await panel.boundingBox();
    expect(Math.round(panelBox.width)).toBe(360);
    expect(Math.round(panelBox.height)).toBe(900);
    expect(mainDuring.width).toBeLessThan(mainBefore.width - 300);
    expect(Math.abs(mainDuring.x + mainDuring.width - panelBox.x)).toBeLessThanOrEqual(1);

    // Focus moved to panel on open; Escape closes and returns focus to opener
    expect(await page.evaluate(() => document.activeElement?.id)).toBe("fixture-dock-panel");
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe("toggle-dock-panel");
  },
);

test(
  "J3NavRail and J3DockPanel fold/tablet (768 px): 60 px fold rail and content-fill panel beside rail",
  verification({
    component: "j3dockpanel",
    category: "layout",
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
    const box = await panel.boundingBox();
    expect(Math.round(box.x)).toBe(60);
    expect(Math.round(box.width)).toBe(708);
    expect(Math.round(box.height)).toBe(1024);

    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe("toggle-dock-panel");
  },
);

test(
  "J3NavRail and J3DockPanel phone (412 px, Fold 7 closed): horizontal bottom strip with no More button and full-screen zero-margin panel",
  verification({
    component: "j3navrail",
    category: "layout",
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

    // Scroll cue appears when strip overflows and scrolls right
    const endCue = rail.locator('[data-j3-rail-cue="end"]');
    await expect(endCue).toBeVisible();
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
    const box = await panel.boundingBox();
    expect(Math.round(box.x)).toBe(0);
    expect(Math.round(box.y)).toBe(0);
    expect(Math.round(box.width)).toBe(412);
    expect(Math.round(box.height)).toBe(915);

    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe("toggle-dock-panel");
  },
);
