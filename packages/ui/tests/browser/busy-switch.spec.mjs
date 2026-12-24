import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";
import { accessible, expectBusyStatus } from "./busy-status.mjs";

const AREA = ".j3-live-status";

const fixture = async page => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/busy-switch.ts").then(() => undefined));
  await expect(page.locator("#mail")).toBeVisible();
};
const setBusy = (page, id, value) => page.evaluate(([id, value]) => window.setBusy(id, value), [id, value]);
/** Lets a text that should not come arrive: more than the two frames it would wait. */
const frames = page => page.evaluate(async () => {
  for (let step = 0; step < 5; step += 1) await new Promise(resolve => requestAnimationFrame(resolve));
});

test("J3Switch's busy word goes to its app's one lasting polite status, alone and in a J3Field (#236)", verification({
  component: "j3switch", category: "structure",
  states: ["on", "busy"], variants: ["alone", "in-field"],
  note: "Chromium's own accessibility tree through CDP, before, during and after loading, twice: the same status element, polite and never ignored, holds nothing, then Saving with the switch's own label, then nothing. The button stays the switch's only element and no box moves. No manual screen reader claim.",
}), async ({ page }) => {
  await fixture(page);
  for (const [id, selector, word] of [["mail", "#mail", "Saving: Mail"], ["field", ".field-switch", "Saving"]]) {
    let on = false;
    await expectBusyStatus(page, {
      selector: `body > ${AREA}`, word, boxes: [selector, "#chat", ".in-field"],
      toggle: () => setBusy(page, id, on = !on),
    });
    expect(await page.locator(selector).evaluate(el => [el.tagName, [...el.children].map(part => part.className)]))
      .toEqual(["BUTTON", id === "mail" ? ["j3-switch-track", "j3-switch-label"] : ["j3-switch-track"]]);
  }
});

test("two J3Switches saving at once: the first to end leaves the other's word (#236)", verification({
  component: "j3switch", category: "structure",
  states: ["busy"], variants: ["two-at-once"],
  note: "Chromium DOM text of the shared status: it names the switch that started last, keeps that word when the other ends, and is empty once that one ends too.",
}), async ({ page }) => {
  await fixture(page);
  const area = page.locator(AREA);
  await setBusy(page, "mail", true);
  await expect(area).toHaveText("Saving: Mail");
  await setBusy(page, "chat", true);
  await expect(area).toHaveText("Saving: Chat");
  await setBusy(page, "mail", false);
  await frames(page);
  await expect(area).toHaveText("Saving: Chat");
  await setBusy(page, "chat", false);
  await expect(area).toHaveText("");
});

test("a J3Switch in an open modal speaks inside that dialog, through the same status (#236)", verification({
  component: "j3switch", category: "structure",
  states: ["busy"], variants: ["modal"],
  note: "Chromium's accessibility tree with a native modal dialog open: the shared status moves into the dialog, where it is not inert, holds the word, empties, and is still the element from before. It returns to the page when the dialog closes.",
}), async ({ page }) => {
  await fixture(page);
  const first = await page.locator(`body > ${AREA}`).elementHandle();
  await page.locator("#dialog").evaluate(dialog => dialog.showModal());
  await setBusy(page, "inside", true);
  const inside = page.locator(`#dialog > ${AREA}`);
  await expect(inside).toHaveText("Saving: Inside");
  expect(await accessible(page, `#dialog > ${AREA}`)).toEqual({ role: "status", ignored: false, live: "polite", text: "Saving: Inside" });
  await setBusy(page, "inside", false);
  await expect(inside).toHaveText("");
  expect(await inside.evaluate((el, same) => el === same, first)).toBe(true);
  await page.locator("#dialog").evaluate(dialog => dialog.close());
  await expect(page.locator(`body > ${AREA}`)).toHaveCount(1);
  await expect(page.locator(AREA)).toHaveCount(1);
});

test("a hidden J3Switch says nothing while it loads (#236)", verification({
  component: "j3switch", category: "structure",
  states: ["busy"], variants: ["hidden", "closed-panel"],
  note: "Chromium DOM text of the shared status while a switch under display none and one in a closed popover load; the popover's switch speaks once the panel is open.",
}), async ({ page }) => {
  await fixture(page);
  for (const id of ["hidden", "panelled"]) {
    await setBusy(page, id, true);
    await frames(page);
    await expect(page.locator(AREA)).toHaveText("");
    await setBusy(page, id, false);
  }
  await page.locator("#panel").evaluate(panel => panel.showPopover());
  await setBusy(page, "panelled", true);
  await expect(page.locator(AREA)).toHaveText("Saving: Panelled");
});

test("a J3Switch that mounts loading draws the status first and fills it later (#236)", verification({
  component: "j3switch", category: "structure",
  states: ["busy"], variants: ["loading-at-mount"],
  note: "Chromium DOM text of a second app's status: empty when the switch has mounted and still empty in the next frame, then the word.",
}), async ({ page }) => {
  await fixture(page);
  expect(await page.evaluate(() => window.mountSecondApp())).toEqual(["", ""]);
  await expect(page.locator(AREA).last()).toHaveText("Saving: Backup");
});
