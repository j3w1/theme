import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/amount-paste.ts").then(() => undefined));
  await expect(page.locator("#paste-converter input")).toBeVisible();
};
const amounts = (page) => page.evaluate(() => window.getPasted());

test("J3AmountField reads a pasted German amount and refuses one with two readings", verification({
  component: "j3amountfield",
  category: "keyboard",
  states: ["editable", "invalid"],
  variants: ["pasteLocale de-DE", "clipboard paste"],
  note: "Chromium, real clipboard and Ctrl+V: 1.234,56 € becomes 1,234.56; 1,234 is refused, keeps the text and amount, and shows an example in the stated format.",
}), async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await fixture(page);
  const input = page.locator("#paste-amount input").first();
  const paste = async (text) => {
    await page.evaluate((value) => navigator.clipboard.writeText(value), text);
    await input.focus();
    await page.keyboard.press("ControlOrMeta+V");
  };
  await paste("1.234,56 €");
  await expect(input).toHaveValue("1,234.56");
  expect((await amounts(page))[0]).toBe(1234.56);
  await paste("1,234");
  await expect(page.locator("#paste-amount").getByRole("alert")).toContainText("Use digits like 1.234,56");
  await expect(input).toHaveValue("1,234.56");
  expect((await amounts(page))[0]).toBe(1234.56);
});

test("J3FxConverter reads a dropped German amount and refuses one with two readings", verification({
  component: "j3fxconverter",
  category: "rendering",
  states: ["default", "invalid"],
  variants: ["pasteLocale de-DE", "text drop"],
  note: "Chromium drop events with a text DataTransfer: 1.234,56 becomes 1,234.56; 1,234 is refused, keeps the text and amount, shows an example in the stated format where the result stood, and disables the convert button.",
}), async ({ page }) => {
  await fixture(page);
  const converter = page.locator("#paste-converter");
  const input = converter.locator("input.j3-fxc-amt-input");
  const drop = async (text) => {
    const dataTransfer = await page.evaluateHandle((value) => {
      const data = new DataTransfer();
      data.setData("text/plain", value);
      return data;
    }, text);
    await input.dispatchEvent("drop", { dataTransfer });
  };
  await drop("1.234,56");
  await expect(input).toHaveValue("1,234.56");
  expect((await amounts(page))[1]).toBe(1234.56);
  await expect(converter.locator(".j3-fxc-submit")).toBeEnabled();
  await drop("1,234");
  await expect(converter.locator(".j3-fxc-unavailable")).toHaveText("Use digits like 1.234,56");
  await expect(input).toHaveValue("1,234.56");
  await expect(converter.locator(".j3-fxc-submit")).toBeDisabled();
  expect((await amounts(page))[1]).toBe(1234.56);
});
