import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

test(
  "a closed shadow popup in a same-origin frame accepts an inside press",
  verification({
    component: "popover",
    category: "enhancements",
    states: ["open", "closed"],
    variants: ["default"],
    note: "Chromium pointer dismissal in the anchored overlay primitive, with Vue in the parent and a same-origin frame. Excludes cross-origin frames and manual accessibility checks.",
  }),
  async ({ page }) => {
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/overlay-frame.ts").then(() => undefined));
    const result = page.locator("#result");
    const frame = page.frameLocator("iframe");
    await expect(result).toHaveText("open 0");
    await frame.locator("#host").click();
    await expect(result).toHaveText("open 1");
    await frame.getByRole("button", { name: "Trigger" }).click();
    await expect(result).toHaveText("open 1");
    await frame.getByRole("button", { name: "Outside" }).click();
    await expect(result).toHaveText("closed");
  },
);
