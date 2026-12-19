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
  await expect.poll(() => stored(page, "doc-1")).toBe(100);
  await set(page, "doc", "doc-2");
  await expect.poll(() => top(root, "keyed")).toBe(0);
  await scroll(root, "keyed", 250);
  await expect.poll(() => stored(page, "doc-2")).toBe(250);
  expect(await stored(page, "doc-1")).toBe(100);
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
  await expect.poll(() => stored(page, "nav")).toBe(300);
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
  await expect.poll(() => stored(page, "kept")).toBe(300);
  await set(page, "kept", false);
  await expect(view(root, "kept")).toHaveCount(0);
  await set(page, "kept", true);
  await expect.poll(() => top(root, "kept")).toBe(300);
  expect(await stored(page, "kept")).toBe(300);
});

test("a keyed reorder keeps each area's stored position, also for the area the browser resets on the move", verification({
  component: "j3scrollarea", category: "structure",
  states: ["restore", "reorder"], variants: ["default"],
  note: "Chromium, real component: Listed areas with scrollKeys x at 100 and y at 200 are reordered by key; Chromium resets the re-inserted y to 0 and nothing scrolls after the move; the stored positions stay [100, 200] and a reload restores them (a2 F4).",
}), async ({ page }) => {
  let root = await fixture(page);
  await scroll(root, "x", 100);
  await scroll(root, "y", 200);
  await page.waitForTimeout(300);
  await set(page, "order", ["y", "x"]);
  await expect(root.locator("#ordered > :first-child")).toHaveId("y");
  await page.waitForTimeout(300);
  root = await reload(page);
  await expect(root.locator("#ordered > :first-child")).toHaveId("y");
  await expect.poll(() => Promise.all([top(root, "x"), top(root, "y")])).toEqual([100, 200]);
});

test("switching between tabs with their own scrollKey shows each tab's own position", verification({
  component: "j3scrollarea", category: "structure",
  states: ["restore", "tabs"], variants: ["default"],
  note: "Chromium, real component: v-if and v-else areas labelled Tab with scrollKeys tab-one and tab-two; tab one at 300, tab two shown (0), then tab one again (300).",
}), async ({ page }) => {
  const root = await fixture(page);
  await scroll(root, "tab-one", 300);
  await expect.poll(() => stored(page, "tab-one")).toBe(300);
  await set(page, "tab", "two");
  await expect(view(root, "tab-two")).toHaveCount(1);
  await page.waitForTimeout(200);
  expect(await top(root, "tab-two")).toBe(0);
  await set(page, "tab", "one");
  await expect.poll(() => top(root, "tab-one")).toBe(300);
});

const ids = ["early", "a", "b"];
const tops = async (root, prefix) => Promise.all(ids.map(async id => (await view(root, `${prefix}-${id}`).count()) ? top(root, `${prefix}-${id}`) : null));

test("after a same-label area was shown before others, a reload restores only keyed areas, each its own", verification({
  component: "j3scrollarea", category: "structure",
  states: ["restore", "same-label", "late-mount", "reload"], variants: ["default"],
  note: "Chromium, real component (a2 F1): areas a at 300 and b at 120, then an early area that is not kept across reload is shown before them and scrolled to 50; after reload, labelled-only areas show 0 (they do not remember) and keyed areas restore their own positions.",
}), async ({ page }) => {
  let root = await fixture(page);
  for (const prefix of ["code", "key"]) {
    await scroll(root, `${prefix}-a`, 300);
    await scroll(root, `${prefix}-b`, 120);
  }
  await set(page, "early", true);
  await expect(view(root, "code-early")).toHaveCount(1);
  for (const prefix of ["code", "key"]) await scroll(root, `${prefix}-early`, 50);
  await page.waitForTimeout(300);
  root = await reload(page);
  await page.waitForTimeout(300);
  expect(await tops(root, "code")).toEqual([null, 0, 0]);
  await expect.poll(() => tops(root, "key")).toEqual([null, 300, 120]);
});

test("after a push and a same-label area shown before others, Back restores only keyed areas, each its own", verification({
  component: "j3scrollarea", category: "structure",
  states: ["restore", "same-label", "late-mount", "traversal"], variants: ["default"],
  note: "Chromium, real component (a2 F2): areas a at 300 and b at 120 in the first entry, then history.pushState, an early area shown before them, and Back; labelled-only areas show what they showed or 0, never another area's position, and keyed areas show their own.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const prefix of ["code", "key"]) {
    await scroll(root, `${prefix}-a`, 300);
    await scroll(root, `${prefix}-b`, 120);
  }
  await page.waitForTimeout(300);
  await page.evaluate(() => history.pushState({}, "", "#later"));
  await set(page, "early", true);
  await expect(view(root, "code-early")).toHaveCount(1);
  await page.evaluate(() => history.back());
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("");
  await page.waitForTimeout(300);
  const labelled = await tops(root, "code");
  expect(labelled[0]).toBe(0);
  expect([0, 300]).toContain(labelled[1]);
  expect([0, 120]).toContain(labelled[2]);
  await expect.poll(() => tops(root, "key")).toEqual([0, 300, 120]);
});

test("with an app that renders the next view before it pushes, Back shows the first view's position", verification({
  component: "j3scrollarea", category: "structure",
  states: ["restore", "traversal"], variants: ["default"],
  note: "Chromium Navigation API, real component (a2 F3): view one (scrollKey doc-view) at 300; the app renders view two with the same key, then pushState; Back and the app renders view one again, which shows 300.",
}), async ({ page }) => {
  const root = await fixture(page);
  await scroll(root, "view-one", 300);
  await page.waitForTimeout(300);
  await set(page, "view", "two");
  await expect(view(root, "view-two")).toHaveCount(1);
  await page.evaluate(() => history.pushState({}, "", "#view-two"));
  await page.evaluate(() => history.back());
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("");
  await set(page, "view", "one");
  await expect(view(root, "view-one")).toHaveCount(1);
  await expect.poll(() => top(root, "view-one")).toBe(300);
});
