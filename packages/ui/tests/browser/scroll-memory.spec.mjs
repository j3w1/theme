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

const slotTops = (root, count) => Promise.all(Array.from({ length: count }, (_, i) => top(root, "slot" + i)));
// The fixture's twin areas warn on load by design; list tests look only at their own keys.
const scrollKeyWarnings = (page, keys) => page.evaluate(keys => window.warnings.filter(text =>
  text.includes("scrollKey") && (!keys || keys.some(key => text.includes(`scrollKey "${key}"`)))), keys);
const watchWarnings = page => page.addInitScript(() => {
  window.warnings = [];
  const original = console.warn;
  console.warn = (...args) => {
    window.warnings.push(String(args[0]));
    original(...args);
  };
});

test("when a list rendered by index drops its first item, each area shows and keeps its new key's position", verification({
  component: "j3scrollarea", category: "structure",
  states: ["restore", "key-change", "list"], variants: ["default"],
  note: "Chromium, real component: index-keyed areas with scrollKeys a, b and c at 100, 200 and 300; removing a moves b and c to the first two areas in one update; they show 200 and 300 with no warning, store later scrolls under b and c, and restore them after reload.",
}), async ({ page }) => {
  await watchWarnings(page);
  let root = await fixture(page);
  for (const [i, to] of [[0, 100], [1, 200], [2, 300]]) await scroll(root, "slot" + i, to);
  await expect.poll(() => Promise.all(["a", "b", "c"].map(key => stored(page, key)))).toEqual([100, 200, 300]);
  await set(page, "slots", ["b", "c"]);
  await expect(view(root, "slot2")).toHaveCount(0);
  await expect.poll(() => slotTops(root, 2)).toEqual([200, 300]);
  await scroll(root, "slot0", 222);
  await scroll(root, "slot1", 333);
  await expect.poll(() => Promise.all(["b", "c"].map(key => stored(page, key)))).toEqual([222, 333]);
  expect(await scrollKeyWarnings(page, ["a", "b", "c"])).toEqual([]);
  root = await reload(page);
  await expect.poll(() => slotTops(root, 2)).toEqual([222, 333]);
});

test("when a list rendered by index swaps two keys, each area shows and keeps its new key's position", verification({
  component: "j3scrollarea", category: "structure",
  states: ["restore", "key-change", "list"], variants: ["default"],
  note: "Chromium, real component: index-keyed areas with scrollKeys a and b at 100 and 200 swap keys in one update; they show 200 and 100 with no warning and store later scrolls under their new keys.",
}), async ({ page }) => {
  await watchWarnings(page);
  const root = await fixture(page);
  await set(page, "slots", ["a", "b"]);
  await scroll(root, "slot0", 100);
  await scroll(root, "slot1", 200);
  await expect.poll(() => Promise.all(["a", "b"].map(key => stored(page, key)))).toEqual([100, 200]);
  await set(page, "slots", ["b", "a"]);
  await expect.poll(() => slotTops(root, 2)).toEqual([200, 100]);
  await scroll(root, "slot0", 250);
  await expect.poll(() => stored(page, "b")).toBe(250);
  expect(await stored(page, "a")).toBe(100);
  expect(await scrollKeyWarnings(page, ["a", "b"])).toEqual([]);
});

test("a duplicate scrollKey warns, and the later area takes the key once the first unmounts", verification({
  component: "j3scrollarea", category: "structure",
  states: ["restore", "duplicate"], variants: ["default"],
  note: "Chromium, real component in a development build: two areas with scrollKey twin; one warning; the later area stores nothing until the first is removed, then shows the stored position and stores its own scrolls.",
}), async ({ page }) => {
  await watchWarnings(page);
  const root = await fixture(page);
  await expect.poll(() => scrollKeyWarnings(page, ["twin"])).toHaveLength(1);
  await scroll(root, "twin-first", 120);
  await expect.poll(() => stored(page, "twin")).toBe(120);
  await scroll(root, "twin-later", 60);
  await page.waitForTimeout(300);
  expect(await stored(page, "twin")).toBe(120);
  await set(page, "twin", false);
  await expect.poll(() => top(root, "twin-later")).toBe(120);
  await scroll(root, "twin-later", 80);
  await expect.poll(() => stored(page, "twin")).toBe(80);
});

test("a pane too short for its saved position keeps it, and shows it when the content grows back", verification({
  component: "j3scrollarea", category: "structure",
  states: ["restore", "short", "traversal"], variants: ["default"],
  note: "Chromium, real layout, history and wheel (#582, A196): an area saved at 500 is cut to 40 px of scroll; Back, Forward and a wait past the 1.5 s of retries keep 500, which shows when the rows return; after a wheel in the short area its own position stays instead. J3Panel and J3SidebarNav share the memory; their journeys are unit tests.",
}), async ({ page }) => {
  const root = await fixture(page);
  const short = on => page.evaluate(value => {
    document.getElementById("short-rows")?.remove();
    if (value) document.head.append(Object.assign(document.createElement("style"), { id: "short-rows", textContent: "#nav .j3-scroll-area-viewport > * { max-height: 240px; overflow: hidden }" }));
  }, on);
  await scroll(root, "nav", 500);
  await expect.poll(() => page.evaluate(() => history.state?.["j3:scroll:nav"]?.top)).toBe(500);
  await short(true);
  await expect.poll(() => top(root, "nav")).toBe(40);
  await page.evaluate(() => history.pushState({}, "", "#next"));
  await page.goBack();
  await page.waitForTimeout(1700);
  expect(await top(root, "nav")).toBe(40);
  expect(await page.evaluate(() => history.state?.["j3:scroll:nav"]?.top)).toBe(500);
  await short(false);
  await expect.poll(() => top(root, "nav")).toBe(500);
  // The reader's own scroll replaces it.
  await short(true);
  await expect.poll(() => top(root, "nav")).toBe(40);
  await root.locator("#nav").hover();
  await page.mouse.wheel(0, -20);
  await expect.poll(() => top(root, "nav")).toBe(20);
  await short(false);
  await page.waitForTimeout(200);
  expect(await top(root, "nav")).toBe(20);
});
