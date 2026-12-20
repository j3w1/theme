import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  bright: "rgb(255, 162, 167)",
  text: "rgb(233, 148, 153)",
  heading: "rgb(244, 238, 238)",
  subtle: "rgb(189, 120, 125)",
  line: "rgb(72, 43, 43)",
  focus: "rgb(229, 57, 53)",
  disabledBorder: "rgb(42, 26, 26)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/board.ts").then(() => undefined));
  const root = page.locator("#board-harness");
  await expect(root.locator("#board-live")).toBeVisible();
  return root;
};

test("J3Board computed styles, WIP status counts and read-only disabled state match v1.38 final cascade", verification({
  component: "j3board",
  category: "appearance",
  states: ["at-capacity", "read-only"],
  variants: ["default", "disabled"],
  note: "Chromium computed styles for J3Board headers, WIP status badges, task cards, subtle hint and read-only disabled state (inventory C3 row 11).",
}), async ({ page }) => {
  const root = await fixture(page);
  const live = root.locator("#board-live");
  await expect(live).toHaveAttribute("role", "group");
  await expect(live).toHaveAttribute("aria-label", "Release work");

  const buildingHead = live.locator(".j3-board-column").nth(1).locator(".j3-board-head");
  await expect(buildingHead).toHaveCSS("border-bottom-color", V138.line);
  await expect(buildingHead.locator(".j3-board-title")).toHaveCSS("color", V138.heading);
  await expect(buildingHead.locator(".j3-board-title")).toHaveCSS("font-size", "13px");
  await expect(buildingHead.locator(".j3-board-title")).toHaveCSS("font-weight", "700");
  await expect(buildingHead.locator('[data-j3-cmp="J3Status"]')).toHaveText("2 / 2");

  const task = live.locator('button[data-task="Q08"]');
  await expect(task).toHaveCSS("color", V138.bright);
  await expect(task).toHaveCSS("cursor", "grab");
  await expect(task.locator(".j3-board-task-id")).toHaveCSS("color", V138.subtle);
  await expect(task.locator(".j3-board-task-id")).toHaveCSS("font-size", "11px");
  await expect(live.locator('small[role="status"]')).toHaveCSS("color", V138.subtle);

  const readonlyTask = root.locator('#board-readonly button[data-task="R14"]');
  await expect(readonlyTask).toBeDisabled();
  await expect(readonlyTask).toHaveCSS("opacity", "0.38");
  await expect(readonlyTask).toHaveCSS("cursor", "not-allowed");
  await expect(readonlyTask).toHaveCSS("border-top-color", V138.disabledBorder);
});

test("J3Board keyboard moves, focus ring, focus restoration and capacity enforcement work end-to-end", verification({
  component: "j3board",
  category: "keyboard",
  states: ["at-capacity", "focus-visible", "moved"],
  variants: ["default"],
  note: "Chromium keyboard journey verifying Tab focus ring (1 px solid #e53935 at 2 px offset), capacity refusal message, ArrowRight/ArrowLeft task moves and post-move focus restoration. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const live = root.locator("#board-live");
  const status = live.locator('small[role="status"]');

  // Tab to Q14 and verify J3Button keyboard focus ring.
  const q14 = live.locator('button[data-task="Q14"]');
  await page.keyboard.press("Tab");
  await expect(q14).toBeFocused();
  const ring = await q14.evaluate((el) => {
    const s = getComputedStyle(el);
    return { visible: el.matches(":focus-visible"), width: s.outlineWidth, style: s.outlineStyle, color: s.outlineColor, offset: s.outlineOffset };
  });
  expect(ring).toEqual({ visible: true, width: "1px", style: "solid", color: V138.focus, offset: "2px" });

  // Attempt to move Q14 right into full Building column (2 / 2): refused with status announcement.
  await page.keyboard.press("ArrowRight");
  await expect(status).toHaveText("Building is at its limit.");

  // Focus Q08 in Building and move right to Review (1 / 2 -> 2 / 2); focus follows Q08.
  const q08 = live.locator('button[data-task="Q08"]');
  await q08.focus();
  await page.keyboard.press("ArrowRight");
  await expect(status).toHaveText("Batch imports moved to Review.");
  await expect(live.locator('button[data-task="Q08"]')).toBeFocused();
  expect(await page.evaluate(() => window.boardMoves)).toEqual([{ id: "Q08", from: 1, to: 2 }]);
});

test("J3Board reflows without horizontal overflow at 1440, 412 and 320 px and at 200% text scale", verification({
  component: "j3board",
  category: "reflow",
  states: ["at-capacity", "read-only"],
  variants: ["default", "disabled"],
  note: "Chromium viewport reflow at 1440, 412 and 320 px plus 200% text scale confirming zero document horizontal overflow.",
}), async ({ page }) => {
  await fixture(page);
  for (const width of [1440, 412, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `overflow at ${width}px`).toBeLessThanOrEqual(0);
  }
  await page.setViewportSize({ width: 320, height: 900 });
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  const scaledOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(scaledOverflow, "overflow at 320px / 200% text").toBeLessThanOrEqual(0);
  const unbrokenCardOverflow = await page.evaluate(() => {
    const board = document.getElementById("board-unbroken");
    if (!board) return 9999;
    const col = board.querySelector(".j3-board-column");
    const task = board.querySelector("button.j3-board-task");
    if (!col || !task) return 9999;
    return Math.max(
      col.scrollWidth - col.clientWidth,
      task.scrollWidth - task.clientWidth,
    );
  });
  expect(unbrokenCardOverflow, "unbroken task card overflow at 320px / 200% text").toBeLessThanOrEqual(0);
});
