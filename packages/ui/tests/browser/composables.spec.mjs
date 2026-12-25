import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/composables.ts").then(() => undefined));
  await expect(page.locator("#ask")).toBeVisible();
};

test("useConfirm asks through J3ConfirmDialog, answers once and returns focus, while page shortcuts pause", verification({
  component: "j3confirmdialog", category: "keyboard",
  states: ["danger"], variants: ["use-confirm", "use-hotkeys"],
  note: "Chromium: the safe button has the first focus, Escape answers false, the danger button true, focus returns to the opener, and a useHotkeys shortcut of the page neither runs nor opens its list under the modal dialog.",
}), async ({ page }) => {
  await fixture(page);
  const dialog = page.locator("#confirm");
  await page.locator("#ask").focus();
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Control+s");
  await page.keyboard.press("?");
  await expect(page.locator("#saves")).toHaveText("0");
  await expect(page.locator("#shortcuts")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(page.locator("#answers")).toHaveText("false");
  await expect(page.locator("#ask")).toBeFocused();
  await page.keyboard.press("Enter");
  await dialog.getByRole("button", { name: "Delete draft" }).click();
  await expect(page.locator("#answers")).toHaveText("false true");
  await expect(page.locator("#ask")).toBeFocused();
});

test("useHotkeys runs a shortcut of a component drawn by a dialog only while that dialog is open", verification({
  component: "j3dialog", category: "keyboard",
  states: ["open"], variants: ["use-hotkeys"],
  note: "Chromium: with the dialog closed Ctrl+S saves the page; open, it runs the dialog's own shortcut and the page's pauses.",
}), async ({ page }) => {
  await fixture(page);
  await page.keyboard.press("Control+s");
  await expect(page.locator("#saves")).toHaveText("1");
  await expect(page.locator("#edits")).toHaveText("0");
  await page.locator("#edit").click();
  await expect(page.locator("#editor")).toBeVisible();
  await page.keyboard.press("Control+s");
  await expect(page.locator("#edits")).toHaveText("1");
  await expect(page.locator("#saves")).toHaveText("1");
});

test("useHotkeys runs a shortcut, and ? opens J3ShortcutsDialog with the registered keys", verification({
  component: "j3shortcutsdialog", category: "keyboard",
  states: ["grouped-rows"], variants: ["use-hotkeys"],
  note: "Chromium: Ctrl+S runs the app's action, ? opens the dialog listing it, and the shortcut pauses while that dialog is open.",
}), async ({ page }) => {
  await fixture(page);
  await page.keyboard.press("Control+s");
  await expect(page.locator("#saves")).toHaveText("1");
  await page.keyboard.press("?");
  await expect(page.locator("#shortcuts .j3-shortcuts-dialog-label")).toHaveText(["Save", "Save edit"]);
  await expect(page.locator("#shortcuts kbd")).toHaveText(["Ctrl", "S", "Ctrl", "S"]);
  await page.keyboard.press("Control+s");
  await expect(page.locator("#saves")).toHaveText("1");
  await page.keyboard.press("Escape");
  await expect(page.locator("#shortcuts")).toBeHidden();
});

test("v-j3-tooltip shows the hint above its own element and takes no room in a flex row", verification({
  component: "j3tooltip", category: "appearance",
  states: ["visible"], variants: ["directive"],
  note: "Chromium: the hint sits 8 px above the focused button and describes it, the row's 8 px gap to the next button is unchanged, and a hint inside J3ButtonGroup keeps the group's divider.",
}), async ({ page }) => {
  await fixture(page);
  const tip = page.getByRole("tooltip", { includeHidden: true }).filter({ hasText: "Cannot be undone" });
  const box = (locator) => locator.evaluate((el) => { const { left, right, top, bottom } = el.getBoundingClientRect(); return { left, right, top, bottom }; });
  const [ask, copy] = [await box(page.locator("#ask")), await box(page.locator("#copy"))];
  expect(copy.left - ask.right).toBeCloseTo(8, 1);
  // A hint on one button of a group keeps the divider the next button draws.
  expect(await page.locator("#group .j3-button").nth(1).evaluate((el) => getComputedStyle(el, "::before").content)).not.toBe("none");
  await page.locator("#ask").focus();
  await expect(tip).toBeVisible();
  await expect(page.locator("#ask")).toHaveAttribute("aria-describedby", await tip.getAttribute("id"));
  await page.waitForTimeout(150);
  const hint = await box(tip);
  expect(ask.top - hint.bottom).toBeGreaterThanOrEqual(8);
  expect(ask.top - hint.bottom).toBeLessThan(9);
  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();
});

test("useClipboard reports a refused copy and selects the fallback text; useTokens reads the stylesheet", verification({
  component: "j3copybutton", category: "enhancements",
  states: ["error"], variants: ["use-clipboard", "use-tokens"],
  note: "Chromium with the clipboard write replaced by a rejection: state is error and the fallback text is the selection. The token read equals the page's custom property.",
}), async ({ page }) => {
  await fixture(page);
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error("denied")); });
  await page.locator("#copy").click();
  await expect(page.locator("#state")).toHaveText("error");
  expect(await page.evaluate(() => getSelection().toString())).toBe("sha256:1f");
  const value = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-v5-active").trim());
  expect(value).not.toBe("");
  await expect(page.locator("#token")).toHaveText(value);
});
