import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";
import { decodePng } from "../../../../scripts/tooling/parity-lib.mjs";
import { compare } from "../golden/multiselect.mjs";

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
test("matches the pinned open Topics chooser", verification({
  component: "j3multiselect", category: "appearance", states: ["open", "selected", "unchecked"],
  variants: ["searchable"], note: "Chromium at 1440 × 1000 and DPR 1.5, golden v3 only.",
}), async ({ page }, info) => {
  const bytes = readFileSync(new URL("../../../../docs/assets/readme/golden-01-multiselect-v3.png", import.meta.url));
  expect(createHash("sha256").update(bytes).digest("hex")).toBe("626ce74fbb4ce25b9e238e1eab947cfc2e2bf7ce06258666a246001014895d7b");
  const reference = decodePng(bytes);
  expect([reference.width, reference.height]).toEqual([488, 366]);
  const broken = { ...reference, data: Buffer.from(reference.data) };
  broken.data[(100 * reference.width + 45) * 4] ^= 1;
  expect(compare(reference, broken).solidMismatch).toBe(1);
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
  const clip = { x: trigger.x - 30, y: Math.floor(trigger.y) - 55, width: 325, height: 244 };
  const screen = await page.screenshot({ clip, path: info.outputPath("multiselect.png") });
  const result = compare(reference, decodePng(screen));
  console.log(JSON.stringify({ trigger, popup, rows, ...result }));
  expect(Math.abs(trigger.width - 211)).toBeLessThanOrEqual(1);
  expect(Math.abs(popup.width - 260)).toBeLessThanOrEqual(1);
  expect(rows).toEqual([[24, "true"], [24, "true"], [24, "false"], [24, "false"]]);
  expect(result.faults).toEqual([]);
  expect(result.solidMismatch).toBe(0);
});
