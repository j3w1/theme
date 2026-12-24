import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

for (const component of ["j3documentviewer", "j3imageviewer", "j3sheetviewer", "j3textviewer"]) {
  for (const key of ["Tab", "Shift+Tab"]) {
    test(`${key} goes round in ${component}'s full screen inside a dialog`, verification({
      component,
      category: "keyboard",
      states: ["fullscreen"],
      variants: ["dialog"],
      note: "Chromium: the viewer is the last thing in the dialog; the focus passes its last control and comes back, and never reaches the dialog behind.",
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
      for (let press = 0; press < 80 && rounds < 2; press += 1) {
        await page.keyboard.press(key);
        const where = await viewer.evaluate(el => {
          const active = document.activeElement;
          return { inside: el.contains(active), exit: active?.textContent?.trim() === "Exit" };
        });
        expect(where.inside).toBe(true);
        if (where.exit) rounds += 1;
      }
      expect(rounds).toBe(2);
      await page.keyboard.press("Escape");
      await expect(screen).toBeVisible();
      await expect(page.getByRole("dialog", { name: "Attachment" })).toBeVisible();
    });
  }
}
