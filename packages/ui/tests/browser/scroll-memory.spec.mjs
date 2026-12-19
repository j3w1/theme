import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const load = async page => {
  await page.evaluate(() => import("/tests/browser/scroll-memory.ts").then(() => undefined));
  return page.locator("#memory-cases");
};
const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  return load(page);
};
const reload = async page => {
  await page.reload();
  return load(page);
};
const view = (root, id) => root.locator(`#${id} > .j3-scroll-area-viewport`);
const top = (root, id) => view(root, id).evaluate(el => el.scrollTop);
const scroll = (root, id, to) => view(root, id).evaluate((el, to) => (el.scrollTop = to), to);
const stored = (page, key) => page.evaluate(key => history.state?.["j3:scroll:" + key]?.top, key);
const set = (page, name, value) => page.evaluate(([name, value]) => (window.memoryCases[name].value = value), [name, value]);

test("a changed scrollKey shows and keeps the position of its new key, also after reload", verification({
  component: "j3scrollarea", category: "structure",
  states: ["restore", "key-change"], variants: ["default"],
  note: "Chromium, real component: scrollKey doc-1 scrolled to 100, changed to doc-2 (nothing stored, so it shows 0), scrolled to 250 and reloaded; then changed back to doc-1.",
}), async ({ page }) => {
  let root = await fixture(page);
  await scroll(root, "keyed", 100);
  await expect.poll(() => stored(page, "doc-1#0")).toBe(100);
  await set(page, "doc", "doc-2");
  await expect.poll(() => top(root, "keyed")).toBe(0);
  await scroll(root, "keyed", 250);
  await expect.poll(() => stored(page, "doc-2#0")).toBe(250);
  expect(await stored(page, "doc-1#0")).toBe(100);
  root = await reload(page);
  await expect.poll(() => top(root, "keyed")).toBe(250);
  await set(page, "doc", "doc-1");
  await expect.poll(() => top(root, "keyed")).toBe(100);
});

test("an area that stays mounted across a push shows the same position on Back and Forward", verification({
  component: "j3scrollarea", category: "structure",
  states: ["restore", "traversal"], variants: ["default"],
  note: "Chromium Navigation API: the Nav area at 300 stays mounted across history.pushState without writing in the new entry; Back, then Forward into that entry.",
}), async ({ page }) => {
  const root = await fixture(page);
  await scroll(root, "nav", 300);
  await expect.poll(() => stored(page, "Nav#0")).toBe(300);
  await page.evaluate(() => history.pushState({}, "", "#next"));
  await scroll(root, "nav", 300);
  await page.evaluate(() => history.back());
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("");
  await expect.poll(() => top(root, "nav")).toBe(300);
  await page.evaluate(() => history.forward());
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("#next");
  await page.waitForTimeout(300);
  expect(await top(root, "nav")).toBe(300);
});

test("an area kept alive shows its position again when it is reactivated", verification({
  component: "j3scrollarea", category: "structure",
  states: ["restore", "keep-alive"], variants: ["default"],
  note: "Chromium, real component under KeepAlive: scrolled to 300, deactivated and reactivated.",
}), async ({ page }) => {
  const root = await fixture(page);
  await scroll(root, "kept", 300);
  await expect.poll(() => stored(page, "Kept#0")).toBe(300);
  await set(page, "kept", false);
  await expect(view(root, "kept")).toHaveCount(0);
  await set(page, "kept", true);
  await expect.poll(() => top(root, "kept")).toBe(300);
  expect(await stored(page, "Kept#0")).toBe(300);
});

test("after a keyed reorder each area keeps its own position, also after reload", verification({
  component: "j3scrollarea", category: "structure",
  states: ["restore", "same-label", "reorder"], variants: ["default"],
  note: "Chromium, real component: two Listed areas x at 100 and y at 200 are reordered by key (Chromium resets the scroll of the element it re-inserts); nobody scrolls after the move, then the page reloads with the new order and each restores what it showed.",
}), async ({ page }) => {
  let root = await fixture(page);
  await scroll(root, "x", 100);
  await scroll(root, "y", 200);
  await expect.poll(() => Promise.all([stored(page, "Listed#0"), stored(page, "Listed#1")])).toEqual([100, 200]);
  await set(page, "order", ["y", "x"]);
  await expect(root.locator("#ordered > :first-child")).toHaveId("y");
  // Chromium resets the scroll of an element that the move re-inserts; what each shows is what it keeps.
  await page.waitForTimeout(200);
  const shown = [await top(root, "x"), await top(root, "y")];
  expect(shown[0]).toBe(100);
  root = await reload(page);
  await expect(root.locator("#ordered > :first-child")).toHaveId("y");
  await expect.poll(() => Promise.all([top(root, "x"), top(root, "y")])).toEqual(shown);
});

test("switching between same-label tabs never shows the other tab's position", verification({
  component: "j3scrollarea", category: "structure",
  states: ["restore", "same-label", "tabs"], variants: ["default"],
  note: "Chromium, real component: v-if and v-else areas both labelled Tab; tab one scrolled to 300, then tab two is shown in its place.",
}), async ({ page }) => {
  const root = await fixture(page);
  await scroll(root, "tab-one", 300);
  await expect.poll(() => stored(page, "Tab#0")).toBe(300);
  await set(page, "tab", "two");
  await expect(view(root, "tab-two")).toHaveCount(1);
  await page.waitForTimeout(200);
  expect(await top(root, "tab-two")).toBe(0);
});
