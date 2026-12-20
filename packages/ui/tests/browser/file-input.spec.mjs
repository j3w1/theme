import { on } from "node:events";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

async function fixture(page) {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/file-input.ts").then(() => undefined));
  return page.locator("#files");
}
const transfer = (page, name) => page.evaluateHandle(name => {
  const data = new DataTransfer();
  data.items.add(new File(["sample"], name));
  return data;
}, name);

// Chromium, v1.38 #j3fileinput at 1440 × 960. A15: the live components moved into a plain block
// outside .state-render. Real hover and dragover, then getComputedStyle after transitions settle.
test("the idle, dragging and disabled cards match the v1.38 cascade", verification({
  component: "j3fileinput", category: "appearance", states: ["idle", "drag-over", "disabled", "hover"],
  variants: ["default"], note: "Chromium computed styles and file drag events. No OS drag source.",
}), async ({ page }) => {
  const root = await fixture(page);
  const card = root.locator(".j3-file-input-drop").first();
  const icon = card.locator(".j3-file-input-icon");
  await expect(card).toHaveCSS("border", "1px solid rgb(72, 43, 43)");
  await expect(card).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await expect(card).toHaveCSS("padding", "12px");
  await expect(card).toHaveCSS("gap", "12px");
  await expect(card).toHaveCSS("height", "94px");
  await expect(icon).toHaveCSS("width", "32px");
  await expect(icon).toHaveCSS("color", "rgb(233, 148, 153)");
  await expect(icon.locator("path")).toHaveCSS("stroke-width", "1.5px");
  await expect(card.locator("strong")).toHaveCSS("color", "rgb(244, 238, 238)");
  await expect(card.locator("strong")).toHaveCSS("font-size", "13px");
  await expect(card.locator("strong")).toHaveCSS("line-height", "16px");
  await expect(card.locator("small")).toHaveCSS("font-size", "11px");
  await expect(card.locator("small")).toHaveCSS("line-height", "16px");
  await expect(card.locator("small")).toHaveText("PNG SVG JSON · 10 MB max");
  await expect(card.locator("button")).toHaveCSS("height", "24px");
  await card.hover();
  await expect(card).toHaveCSS("border-color", "rgb(106, 28, 26)");
  await page.mouse.move(0, 0);
  await expect(card).toHaveCSS("border-color", "rgb(72, 43, 43)");
  const dataTransfer = await transfer(page, "art.png");
  await card.dispatchEvent("dragover", { dataTransfer });
  await expect(card.locator("strong")).toHaveText("Drop to upload");
  await expect(card).toHaveCSS("border-color", "rgb(106, 28, 26)");
  await expect(card).toHaveCSS("box-shadow", "none");
  await expect(icon).toHaveCSS("color", "rgb(229, 57, 53)");
  await expect(icon).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, -2)");
  await card.dispatchEvent("dragleave");
  await expect(card.locator("strong")).toHaveText("Drop a file or browse");
  const locked = root.locator(".j3-file-input").nth(1);
  await locked.locator("button").hover();
  await locked.dispatchEvent("dragover", { dataTransfer });
  await expect(locked).toHaveCSS("opacity", "0.38");
  await expect(locked.locator("strong")).toHaveText("Uploads disabled");
  await expect(locked.locator(".j3-file-input-drop")).toHaveCSS("border-color", "rgb(72, 43, 43)");
  await expect(locked.locator("button")).toHaveCSS("color", "rgb(255, 162, 167)");
  await expect(locked.locator("button")).toHaveCSS("border-color", "rgb(42, 26, 26)");
});

test("Tab reaches one native chooser, Enter and Space open it, disabled is skipped and mouse leaves no ring", verification({
  component: "j3fileinput", category: "keyboard", states: ["idle", "focus-visible", "disabled", "invalid"],
  variants: ["standalone", "compact", "field"], note: "Chromium chooser events and accessibility tree. No manual screen reader pass.",
}), async ({ page }) => {
  // Keep Chromium's chooser interception active across both keys and the click. Re-subscribing
  // between successive activations can race the next key while the browser is busy.
  const choices = on(page, "filechooser");
  const root = await fixture(page);
  const input = root.getByLabel("Artwork"), browse = root.locator("button").filter({ hasText: "Browse" }).first();
  await root.locator("#before").focus();
  await page.keyboard.press("Tab");
  await expect(input).toBeFocused();
  await expect(input).toHaveAccessibleName("Artwork");
  await expect(input).toHaveCSS("opacity", "0");
  await expect(browse).toHaveCSS("outline", "1px solid rgb(229, 57, 53)");
  await expect(browse).toHaveCSS("outline-offset", "2px");
  for (const key of ["Enter", "Space"]) {
    await page.keyboard.press(key);
    const [chooser] = (await choices.next()).value;
    expect(await chooser.element().getAttribute("name")).toBe("art");
    await chooser.setFiles([]);
  }
  await page.keyboard.press("Tab");
  const report = root.getByLabel("Report");
  await expect(report).toBeFocused();
  await expect(report).toHaveAccessibleName("Report");
  await expect(report).toHaveAccessibleDescription("Attach a report");
  await expect(report).toHaveAttribute("required", "");
  await expect(report).toHaveAttribute("aria-invalid", "true");
  await expect(root.getByLabel("Locked")).toBeDisabled();
  for (const attr of ["aria-checked", "aria-pressed", "aria-busy"]) expect(await report.getAttribute(attr)).toBeNull();
  await page.keyboard.press("Tab");
  await expect(root.locator("#after")).toBeFocused();
  await browse.click();
  const [chooser] = (await choices.next()).value;
  await choices.return();
  await chooser.setFiles({ name: "art.png", mimeType: "image/png", buffer: Buffer.from("sample") });
  await expect(browse).toHaveCSS("outline-style", "none");
  await expect(root.getByRole("listitem")).toContainText("art.png");
});

test("a drop joins a native pick, keeps required file data and announces progress, rejection and removal", verification({
  component: "j3fileinput", category: "structure", states: ["chosen", "uploading", "complete", "rejected"],
  variants: ["multiple"], note: "Chromium FileList, DataTransfer and rendered roles. No network upload.",
}), async ({ page }) => {
  const root = await fixture(page);
  const input = root.getByLabel("Notes"), area = root.locator(".j3-file-input-drop").last();
  await input.setInputFiles({ name: "first.txt", mimeType: "text/plain", buffer: Buffer.from("sample") });
  await area.dispatchEvent("drop", { dataTransfer: await transfer(page, "next.txt") });
  await expect(root.getByRole("listitem")).toHaveCount(2);
  expect(await input.evaluate(el => Array.from(el.files, f => f.name))).toEqual(["first.txt", "next.txt"]);
  await expect(root.getByRole("progressbar", { name: "first.txt" })).toHaveAttribute("aria-valuenow", "30");
  await expect(root.getByRole("progressbar")).toHaveCSS("height", "3px");
  await expect(root.locator('[aria-label="Uploaded"]')).toHaveText("✓");
  await area.dispatchEvent("drop", { dataTransfer: await transfer(page, "extra.txt") });
  await expect(root.getByRole("alert").filter({ hasText: "extra.txt" })).toContainText("2 files");
  await root.getByRole("button", { name: "Remove first.txt" }).click();
  expect(await input.evaluate(el => Array.from(el.files, f => f.name))).toEqual(["next.txt"]);
});
