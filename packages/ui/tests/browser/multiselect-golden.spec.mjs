import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

async function fixture(page) {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(async () => {
    const { render } = await import("/tests/browser/multiselect.ts");
    render(true);
    await document.fonts.ready;
  });
}

test.use({
  viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1.5, reducedMotion: "reduce",
  launchOptions: { args: ["--force-device-scale-factor=1.5", "--font-render-hinting=none"] },
});
test("open Topics chooser keeps trigger and popup widths, row heights, selected rows and empty filter", verification({
  component: "j3multiselect", category: "appearance", states: ["open", "selected", "unchecked"],
  variants: ["searchable"], note: "Chromium at 1440 × 1000 and DPR 1.5; geometry and selection checks only (no image comparison).",
}), async ({ page }) => {
  await fixture(page);
  await page.locator("#topics svg").click();
  await page.mouse.move(1, 1);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(220);
  const trigger = await page.locator("#topics").boundingBox();
  const popup = await page.locator(".j3-popover-panel").boundingBox();
  const rows = await page.getByRole("option").evaluateAll(nodes =>
    nodes.map(node => [node.getBoundingClientRect().height, node.getAttribute("aria-selected")]));
  await expect(page.getByPlaceholder("Filter topics")).toHaveValue("");
  expect(Math.abs(trigger.width - 211)).toBeLessThanOrEqual(1);
  expect(Math.abs(popup.width - 260)).toBeLessThanOrEqual(1);
  expect(rows).toEqual([[24, "true"], [24, "true"], [24, "false"], [24, "false"]]);
});
