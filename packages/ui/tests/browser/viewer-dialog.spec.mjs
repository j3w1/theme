import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

for (const component of ["j3documentviewer", "j3imageviewer", "j3sheetviewer", "j3textviewer"]) {
  for (const key of ["Tab", "Shift+Tab"]) {
    test(`${key} goes round in ${component}'s full screen inside a dialog`, verification({
      component,
      category: "keyboard",
      states: ["fullscreen"],
      variants: ["dialog"],
      note: "Chromium: the viewer is the last thing in the dialog; the focus passes the end of the viewer and comes back, and never reaches the dialog behind.",
    }), async ({ page }) => {
      await page.goto("/tests/browser/harness.html");
      await page.evaluate(() => import("/tests/browser/viewer-dialog.ts").then(() => undefined));
      await page.evaluate(name => window.openViewer(name), component);
      const viewer = page.locator("#viewer");
      const screen = viewer.getByRole("button", { name: "Full screen", exact: true });
      await screen.click();
      const exit = viewer.getByRole("button", { name: "Exit", exact: true });
      await expect(exit).toHaveAttribute("aria-pressed", "true");
      await expect(viewer).toBeFocused();
      // The Exit button comes by twice: in between, the focus has passed the end of the viewer.
      let rounds = 0;
      let onExit = false;
      for (let press = 0; press < 80 && rounds < 2; press += 1) {
        await page.keyboard.press(key);
        const where = await viewer.evaluate(el => {
          const active = document.activeElement;
          return { inside: el.contains(active), exit: active?.textContent?.trim() === "Exit" };
        });
        expect(where.inside).toBe(true);
        if (where.exit && !onExit) rounds += 1;
        onExit = where.exit;
      }
      expect(rounds).toBe(2);
      await page.keyboard.press("Escape");
      await expect(screen).toBeVisible();
      await expect(page.getByRole("dialog", { name: "Attachment" })).toBeVisible();
    });
  }
}

test("Tab moves through the cells of a long sheet in full screen inside a dialog", verification({
  component: "j3sheetviewer",
  category: "keyboard",
  states: ["fullscreen"],
  variants: ["dialog"],
  note: "Chromium: one sheet that scrolls, so its scroll area is the last tab stop of viewer and dialog. Tab goes to the next cell and the focus stays there.",
}), async ({ page }) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/viewer-dialog.ts").then(() => undefined));
  await page.evaluate(() => window.openViewer("longsheet"));
  const viewer = page.locator("#viewer");
  await viewer.getByRole("button", { name: "Full screen", exact: true }).click();
  await expect(viewer).toBeFocused();
  const grid = viewer.locator(".j3-scroll-area-viewport");
  await expect(grid).toHaveAttribute("tabindex", "0");
  await grid.focus();
  const cell = viewer.locator('[aria-selected="true"]');
  const before = await cell.first().textContent();
  await page.keyboard.press("Tab");
  await expect(cell.first()).not.toHaveText(before);
  await expect(grid).toBeFocused();
});
