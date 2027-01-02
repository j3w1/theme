import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const mountFixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/order-hold-1208.ts").then(() => undefined));
  const root = page.locator("#hold-1208-root");
  await expect(root.locator("#hold-list")).toBeVisible();
  return root;
};

test(
  "J3List holds order during scroll and expands progressively with Show more; J3Tree compacts folders; J3Skeleton latches; J3Button defers spinner; J3HoverCard glides between siblings (#1208)",
  verification({
    component: "j3list",
    category: "behaviour",
    states: ["rest", "loading", "hover", "active"],
    variants: ["holdOrder", "initialLimit", "compactFolders", "latch", "loadingDelay", "sibling-glide"],
    note: "Chromium browser verification for #1208: order-hold during scroll with in-place badge refresh, progressive Show N more cap with polite live announcement, compact a/b/c folders with keyboard arrows, first-load skeleton latch, 200 ms deferred button spinner, and 0 ms sibling hover-card glide. Firefox and WebKit are outside this test.",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 840 });
    const root = await mountFixture(page);

    // 1. Progressive Show more cap on J3List.
    const list = root.locator("#hold-list");
    await expect(list.locator(".j3-list-row")).toHaveCount(3);
    const moreBtn = list.locator("button.j3-list-more");
    await expect(moreBtn).toHaveText("Show 2 more");

    // 2. Order-hold during scroll: row order stays Alpha, Beta, Gamma while Gamma badge updates to 9 in place.
    await page.evaluate(() => {
      const wrap = document.getElementById("hold-scroll-wrap");
      wrap.scrollTop = 10;
      wrap.dispatchEvent(new Event("scroll"));
      window.__hold1208.reorderLive();
    });
    await expect(list.locator(".j3-list-row strong").nth(0)).toHaveText("Alpha");
    await expect(list.locator(".j3-list-row strong").nth(2)).toHaveText("Gamma");
    await expect(list.locator(".j3-list-row").nth(2)).toContainText("9");

    // After scroll idle (> 250 ms), pending order flushes cleanly.
    await expect.poll(() => list.locator(".j3-list-row strong").nth(0).textContent()).toBe("Gamma");

    // Expand remaining items via keyboard Enter on Show more button.
    await moreBtn.focus();
    await page.keyboard.press("Enter");
    await expect(list.locator(".j3-list-row")).toHaveCount(5);
    await expect(list.locator("button.j3-list-more")).toHaveCount(0);
    await expect(list.locator(".j3-list-live")).toHaveText("Showing 5 of 5 items.");

    // 3. Compact folders on J3Tree: single-child chain collapses into one row and opens with ArrowRight.
    const tree = root.locator("#compact-tree");
    const firstTreeRow = tree.locator('[role="treeitem"]').first();
    await expect(firstTreeRow).toHaveText("src/packages/ui");
    await firstTreeRow.focus();
    await page.keyboard.press("ArrowRight");
    await expect(tree.locator('[role="treeitem"]')).toHaveCount(3);
    await expect(tree.locator('[role="treeitem"]').nth(1)).toHaveText("Button.vue");

    // 4. First-load skeleton latch: skeleton shows before first load, latches on refresh.
    const latch = root.locator("#latch-section");
    await expect(latch.locator(".j3-skeleton")).toBeVisible();
    await page.evaluate(() => { window.__hold1208.skeletonLoading.value = false; });
    await expect(latch.locator("#latch-content")).toHaveText("Feed ready");
    await expect(latch.locator(".j3-skeleton")).toHaveCount(0);
    await page.evaluate(() => { window.__hold1208.skeletonLoading.value = true; });
    await expect(latch.locator("#latch-content")).toHaveText("Refreshing…");
    await expect(latch.locator(".j3-skeleton")).toHaveCount(0);

    // 5. Deferred button spinner (200 ms): short load never flashes arc; > 200 ms shows arc.
    const delayBtn = root.locator("#delay-btn");
    await page.evaluate(() => { window.__hold1208.buttonLoading.value = true; });
    await expect(delayBtn).toHaveAttribute("aria-busy", "true");
    await expect(delayBtn.locator("svg.j3-button-arc")).toHaveCount(0);
    await expect(delayBtn.locator("svg.j3-button-arc")).toHaveCount(1, { timeout: 1000 });

    // 6. Sibling hover-card glide: hover First (300 ms), then glide to Second (< 150 ms).
    await page.setViewportSize({ width: 1280, height: 800 });
    await root.locator("#glide-a").hover();
    await expect(page.locator('.j3-hovercard[aria-label="First card"]')).toBeVisible({ timeout: 1000 });
    await root.locator("#glide-b").hover();
    await expect(page.locator('.j3-hovercard[aria-label="Second card"]')).toBeVisible({ timeout: 150 });
  },
);
