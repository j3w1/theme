import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

for (const component of ["j3menu", "j3select", "j3multiselect"]) {
  for (const touch of [false, true]) {
    test.describe(component + (touch ? " sheet" : " desktop popup"), () => {
      test.use({ hasTouch: touch, viewport: { width: touch ? 412 : 1280, height: 800 } });
      test("A145 filters explicit searches and coarse lists of five or more", verification({
        component, category: "keyboard", states: touch ? ["open", "filtered", "selected"] : ["open", "closed"],
        variants: [touch ? "sheet" : "desktop"],
        note: "Live Chromium popovers with emulated pointer type. No physical keyboard or device claim.",
      }), async ({ page }) => {
        await page.goto("/tests/browser/harness.html");
        await page.evaluate(async name => (await import("/tests/browser/sheet-filter.ts")).render(name), component);
        const panel = page.locator(".j3-popover-panel:popover-open");
        const input = panel.getByRole("textbox", { name: "Filter options" });
        for (const id of ["four", "explicit", "five"]) {
          const trigger = page.locator("#" + id).getByRole("button").first();
          if (touch) await trigger.tap();
          else await trigger.click();
          await expect(panel).toBeVisible();
          if (id === "explicit" || (touch && id === "five")) {
            await expect(input).toBeVisible();
            if (touch) {
              await expect(input).not.toBeFocused();
              await expect(panel).toHaveAttribute("data-sheet", "");
              const bar = panel.locator(".j3-menu-search, .j3-select-search");
              await expect(bar).toHaveCSS("padding-top", "4px");
              await expect(bar.locator(".j3-text-field-box")).toHaveCSS("height", "34px");
              await expect(bar).toHaveCSS("padding-bottom", "4px");
              await expect(bar).toHaveCSS("height", "42px");
              await expect(panel).toHaveCSS("width", "412px");
            }
          } else {
            await expect(panel.getByRole("textbox")).toHaveCount(0);
          }
          if (component === "j3menu") {
            if (!touch && id === "explicit") await expect(input).toBeFocused();
            else await expect(panel.getByRole("menuitem").first()).toBeFocused();
            await page.keyboard.press("Escape");
            await expect(panel).toBeHidden();
            await trigger.press("ArrowUp");
            await expect(panel.getByRole("menuitem").last()).toBeFocused();
            await page.keyboard.press("ArrowDown");
            await expect(panel.getByRole("menuitem").first()).toBeFocused();
            await page.keyboard.press("Escape");
            await expect(panel).toBeHidden();
            await trigger.press("ArrowDown");
            await expect(panel.getByRole("menuitem").first()).toBeFocused();
          }
          if (touch && id === "five") {
            await page.evaluate(() => { document.documentElement.style.fontSize = "12.8px"; });
            await expect.poll(async () => (await panel.boundingBox())?.width).toBeCloseTo(30.875 * 12.8, 1);
            await input.fill("Ju");
            await input.press("ArrowDown");
            const row = panel.getByRole(component === "j3menu" ? "menuitem" : "option").first();
            await expect(row).toBeFocused();
            await expect(row).toHaveText("June");
            await input.press("Enter");
            await expect(page.locator("#picked")).toHaveText("June");
          } else {
            await page.keyboard.press("Escape");
            await expect(panel).toBeHidden();
          }
        }
      });
    });
  }
}
