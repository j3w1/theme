import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

test("J3VersionSwitch has one border inside J3AppBar and keeps its frame elsewhere", verification({
  component: "j3versionswitch,j3appbar,j3icon",
  category: "appearance",
  states: ["rest"],
  variants: ["in-app-bar", "on-page"],
  note: "Chromium computed borders, padding and height against the v1.38 docs header; also that the steps and layers icons draw their own glyphs.",
}), async ({ page }) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/docs-chrome.ts").then(() => undefined));
  const bar = page.locator("#dc-version-bar");
  const button = bar.locator(".j3-popover-trigger > button.j3-button");
  await expect(button).toBeVisible();
  await expect(bar).toHaveCSS("border-top-width", "0px");
  await expect(bar).toHaveCSS("padding-left", "0px");
  await expect(button).toHaveCSS("border-top-width", "1px");
  await expect(button).toHaveCSS("padding-left", "6px");
  await expect(button).toHaveCSS("color", "rgb(255, 162, 167)");
  await expect(button.locator(".j3-menu-trigger-label")).toHaveCSS("font-size", "11px");
  if (await page.evaluate(() => matchMedia("(pointer: fine)").matches)) {
    expect(await bar.evaluate((el) => el.getBoundingClientRect().height)).toBe(24);
  }

  const onPage = page.locator("#dc-version-page");
  await expect(onPage).toHaveCSS("border-top-width", "1px");
  await expect(onPage).toHaveCSS("padding-left", "6px");

  await expect(page.locator("#dc-steps path")).toHaveAttribute("d", "M4.5 6.75h15 M4.5 12h10.5 M4.5 17.25h15");
  await expect(page.locator("#dc-layers path")).toHaveAttribute("d", "M12 3 3.75 7.5 12 12l8.25-4.5z M3.75 12 12 16.5l8.25-4.5 M3.75 16.5 12 21l8.25-4.5");
});
