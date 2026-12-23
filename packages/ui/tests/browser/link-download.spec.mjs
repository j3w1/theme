import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const NAMES = { named: "report.html", empty: "harness.html", blank: "report.html", routed: "report.html", "routed-blank": "harness.html" };

test("J3Link downloads a same-origin file once, without the router, a new tab or a new-tab note", verification({
  component: "j3link", category: "keyboard",
  states: ["default"], variants: ["download named", "download empty", "target _blank", "routed", "external", "disabled"],
  note: "Real Chromium downloads from the test server, four by mouse and one with Enter. Accessible names and descriptions are Chromium's; no manual screen reader claim.",
}), async ({ page, context }) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/link-download.ts").then(() => undefined));
  const root = page.locator("#downloads");
  await expect(root.locator("#named")).toBeVisible();
  const url = page.url();
  const downloads = [];
  page.on("download", download => downloads.push(download));

  for (const [id, name] of Object.entries(NAMES)) {
    const link = root.locator(`#${id}`);
    await expect(link).toHaveAccessibleName(/^(Named|Empty|Blank|Routed|Routed blank)$/);
    await expect(link).toHaveAccessibleDescription(id === "blank" ? "HTML, 1 KB" : "");
    const started = page.waitForEvent("download");
    // The keyboard follows the last one, a pointer the others.
    if (id === "routed-blank") {
      await link.focus();
      await page.keyboard.press("Enter");
    } else await link.click();
    const download = await started;
    expect(download.suggestedFilename()).toBe(name);
    expect(await download.failure()).toBeNull();
  }

  await root.locator("#off").click({ force: true });
  // A second download of any click would have started by the time a later page task has run.
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 250)));
  expect(downloads).toHaveLength(Object.keys(NAMES).length);
  expect(await page.evaluate(() => ({ ...window.downloadState }))).toEqual({ pushes: 0, clicks: Object.keys(NAMES).length });
  expect(page.url()).toBe(url);
  expect(context.pages()).toHaveLength(1);
});
