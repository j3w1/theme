import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  line: "rgb(72, 43, 43)", dataRule: "rgb(36, 20, 20)", titleLine: "rgb(125, 19, 16)", control: "rgb(200, 26, 26)", hover: "rgb(13, 7, 7)",
  heading: "rgb(244, 238, 238)", rose: "rgb(233, 148, 153)", subtle: "rgb(189, 120, 125)", active: "rgb(229, 57, 53)", gold: "rgb(242, 198, 114)",
};
const COMPONENT = "j3settingspanel";

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/settings-panel.ts").then(() => undefined));
  await expect(page.locator("#drafts > .j3-settings-panel")).toBeVisible();
  return page.locator("#drafts > .j3-settings-panel");
};
const log = async page => JSON.parse(await page.locator("#log").textContent());
const within = async (browser, options, run) => {
  const context = await browser.newContext(options);
  try { await run(await context.newPage()); } finally { await context.close(); }
};
const DESKTOP = { viewport: { width: 1440, height: 900 } };

test("J3SettingsPanel draws v1.38's measured panes, rows, list and simple states on v5 roles", verification({
  component: COMPONENT, category: "rendering", states: ["clean", "dirty", "list", "simple"], variants: ["panes", "simple"],
  note: "Chromium at 1440 px: v1.38's measured computed values for the frame, navigation, current item, row, tag, list tile, control red frame and unsaved bar. No pixel comparison.",
}), async ({ browser }) => within(browser, DESKTOP, async page => {
  const panel = await fixture(page);
  await expect(panel).toHaveCSS("border-top-color", V5.line);
  await expect(panel).toHaveCSS("min-height", "360px");
  const nav = panel.locator(".j3-settings-panel-nav");
  expect((await nav.boundingBox()).width).toBe(196);
  await expect(nav).toHaveCSS("border-right-color", V5.dataRule);
  const current = panel.locator('[aria-current="page"]');
  await expect(current).toHaveCSS("background-color", V5.hover);
  await expect(current).toHaveCSS("color", V5.heading);
  await expect(current).toHaveCSS("font-size", "11.5px");
  await expect(current).toHaveCSS("font-weight", "700");
  await expect(panel.locator(".j3-settings-panel-caption").first()).toHaveCSS("font-size", "10px");
  const title = panel.locator(".j3-settings-panel-title");
  await expect(title).toHaveCSS("font-size", "15px");
  expect(await panel.locator(".j3-settings-panel-pane-head").evaluate(el => getComputedStyle(el, "::after").backgroundColor)).toBe(V5.titleLine);
  const row = panel.locator(".j3-settings-panel-row").nth(2);
  await expect(row).toHaveCSS("padding-left", "36px");
  expect(await row.evaluate(el => {
    const line = getComputedStyle(el, "::before");
    return [line.backgroundColor, line.left, line.height];
  })).toEqual([V5.dataRule, "36px", "1px"]);
  await expect(panel.locator(".j3-settings-panel-tag")).toHaveCSS("font-size", "10.5px");
  await expect(panel.locator(".j3-settings-panel-help").first()).toHaveCSS("line-height", "16px");
  const select = panel.locator(".j3-select-trigger");
  expect((await select.boundingBox()).width).toBe(112);
  await expect(select).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
  // The control's own label is off screen: the row's title is the visible one.
  expect((await panel.locator(".j3-select-label").boundingBox()).width).toBeLessThanOrEqual(1);

  await expect(page.locator("#instant .j3-settings-panel-tile").first()).toHaveCSS("border-top-left-radius", "6px");
  await expect(page.locator("#instant .j3-settings-panel-foot")).toHaveCSS("color", V5.subtle);
  await expect(page.locator("#instant .j3-settings-panel-nav a")).toHaveCount(0);

  for (const [id, height] of [["clean", 81.390625], ["dirty", 122.390625]]) {
    const simple = page.locator(`#${id} > .j3-settings-panel`);
    await expect(simple).toHaveCSS("border-top-color", V5.control);
    expect((await simple.boundingBox()).height, id).toBeCloseTo(height, 1);
  }
  // Options in a row stand 8 px apart in a panel, 16 px elsewhere.
  const options = await page.locator("#options .j3-radio").evaluateAll(els => els.map(el => el.getBoundingClientRect()).map(({ left, right }) => ({ left, right })));
  expect(options).toHaveLength(3);
  expect(options[1].left - options[0].right).toBeCloseTo(8, 1);
  expect(options[2].left - options[1].right).toBeCloseTo(8, 1);
  const bar = page.locator("#dirty .j3-settings-panel-bar");
  await expect(bar).toHaveCSS("border-top-color", V5.line);
  await expect(bar.locator(".j3-settings-panel-dot")).toHaveCSS("background-color", V5.gold);
  await expect(bar.locator(".j3-settings-panel-count")).toHaveCSS("color", V5.rose);
}));

test("J3SettingsPanel lifts items, the footer link and the quiet select on hover", verification({
  component: COMPONENT, category: "appearance", states: ["hover"], variants: ["panes"],
  note: "Chromium with a hovering mouse: computed colours after the 100 ms transition. The pressed footer link is not measured.",
}), async ({ browser }) => within(browser, DESKTOP, async page => {
  const panel = await fixture(page);
  const item = panel.getByRole("button", { name: "Privacy", exact: true });
  await expect(item).toHaveCSS("color", V5.rose);
  await item.hover();
  await expect(item).toHaveCSS("background-color", V5.hover);
  await expect(item).toHaveCSS("color", V5.heading);
  await expect(item.locator(".j3-settings-panel-icon")).toHaveCSS("color", V5.rose);
  const link = panel.locator("a.j3-settings-panel-foot--link");
  await expect(link).toHaveCSS("color", V5.subtle);
  await link.hover();
  await expect(link).toHaveCSS("color", V5.heading);
  const select = panel.locator(".j3-select-trigger");
  await select.hover();
  await expect(select).toHaveCSS("border-top-color", V5.active);
}));

test("J3SettingsPanel edits, resets, saves and guards drafts from the keyboard", verification({
  component: COMPONENT, category: "keyboard", states: ["dirty", "clean", "search-empty"], variants: ["panes"],
  note: "Chromium: Space on a switch, a section change that keeps the bar, search with no match and Escape, Reset and Save changes with focus kept in the panel, the browser's leave prompt while unsaved, and the entry menu. No screen reader claim.",
}), async ({ browser }) => within(browser, DESKTOP, async page => {
  const panel = await fixture(page);
  const count = panel.locator(".j3-settings-panel-count");
  const files = panel.getByRole("switch", { name: "Create and edit files" });
  await expect(count).toBeEmpty();
  await files.focus();
  await page.keyboard.press("Space");
  await expect(count).toHaveText("1 unsaved change");
  await expect(files).toHaveAttribute("aria-checked", "false");
  await expect(panel.getByRole("switch", { name: "Fetch reference rates while exporting" })).toBeDisabled();
  await expect(panel.locator(".j3-settings-panel-row--off")).toHaveCount(2);
  await expect(panel.locator(".j3-settings-panel-row--off").first()).toHaveCSS("opacity", "0.48");

  const dialog = page.waitForEvent("dialog");
  const leaving = page.close({ runBeforeUnload: true });
  const prompt = await dialog;
  expect(prompt.type()).toBe("beforeunload");
  await prompt.dismiss();
  await leaving;

  await panel.getByRole("button", { name: "Privacy", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(panel.getByRole("heading", { name: "Privacy" })).toBeVisible();
  await expect(count).toHaveText("1 unsaved change");

  const search = panel.getByRole("textbox", { name: "Search settings" });
  await search.focus();
  await page.keyboard.type("zzz");
  await expect(panel.locator(".j3-empty-state")).toContainText("No matching settings");
  await expect(count).toHaveText("1 unsaved change");
  await page.keyboard.press("Escape");
  await expect(search).toHaveValue("");
  await page.keyboard.type("wire");
  await expect(panel.locator(".j3-settings-panel-row")).toHaveCount(1);
  await expect(panel.locator("mark")).toHaveText("wire");
  await page.keyboard.press("Escape");

  await panel.getByRole("button", { name: "Reset" }).focus();
  await page.keyboard.press("Enter");
  await expect(count).toBeEmpty();
  await expect(panel).toBeFocused();
  await expect(panel).toHaveCSS("outline-style", "none");
  await expect(panel.locator(".j3-settings-panel-saved")).toHaveCount(0);

  await panel.getByRole("button", { name: "Capabilities" }).click();
  await expect(files).toHaveAttribute("aria-checked", "true");
  await files.click();
  await panel.getByRole("button", { name: "Save changes" }).click();
  await expect(panel.locator(".j3-settings-panel-saved")).toBeVisible();
  await expect(count).toBeEmpty();
  await expect(files).toHaveAttribute("aria-checked", "false");
  await expect(panel.locator(".j3-settings-panel-saved")).toHaveCount(0);

  await page.locator("#instant").getByRole("button", { name: "Actions for Receipt OCR helper" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Configure" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  expect((await log(page)).actions).toMatchObject([{ id: "ext-ocr", action: "Disable" }]);
}));

test("J3SettingsPanel opens a section as its own screen on a phone", verification({
  component: COMPONENT, category: "structure", states: ["navigation", "detail", "searching"], variants: ["phone"],
  note: "Chromium emulating a 412 px touch phone: tap in, Back with focus, search with the field kept above its results. Not a real device.",
}), async ({ browser }) => within(browser, { viewport: { width: 412, height: 900 }, hasTouch: true, isMobile: true }, async page => {
  const panel = await fixture(page);
  const nav = panel.locator(".j3-settings-panel-nav");
  const pane = panel.locator(".j3-settings-panel-pane");
  const back = panel.getByRole("button", { name: "Back" });
  await expect(nav).toBeVisible();
  await expect(pane).toBeHidden();
  const item = panel.getByRole("button", { name: "Capabilities" });
  await expect(item).toHaveCSS("touch-action", "manipulation");
  expect((await item.boundingBox()).height).toBeGreaterThanOrEqual(24);
  await item.tap();
  await expect(nav).toBeHidden();
  await expect(back).toBeFocused();
  const [info, control] = [panel.locator(".j3-settings-panel-info").last(), panel.locator(".j3-settings-panel-control").last()];
  expect((await control.boundingBox()).y).toBeGreaterThan((await info.boundingBox()).y);
  await back.tap();
  await expect(item).toBeFocused();
  await expect(pane).toBeHidden();
  const search = panel.getByRole("textbox", { name: "Search settings" });
  await search.fill("cadence");
  await expect(search).toBeVisible();
  await expect(panel.locator(".j3-empty-state")).toBeVisible();
  await expect(back).toBeHidden();
  await search.fill("wire");
  await expect(panel.locator(".j3-settings-panel-row")).toBeVisible();
}));

test("J3SettingsPanel keeps its states in forced colours and stops its transitions under reduced motion", verification({
  component: COMPONENT, category: "appearance", states: ["current", "dirty", "reduced-motion"], variants: ["panes", "simple"],
  note: "Chromium's emulated forced colours and reduced motion. Not a Windows contrast theme.",
}), async ({ browser }) => within(browser, { ...DESKTOP, forcedColors: "active", reducedMotion: "reduce" }, async page => {
  const panel = await fixture(page);
  const system = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("i"));
    const read = color => { probe.style.color = color; return getComputedStyle(probe).color; };
    const out = { highlight: read("Highlight"), text: read("CanvasText") };
    probe.remove();
    return out;
  });
  const current = panel.locator('[aria-current="page"]');
  await expect(current).toHaveCSS("background-color", system.highlight);
  // base.css sets 0.01 ms on everything under reduced motion; the panel's own rule also drops the transition.
  await expect(current).toHaveCSS("transition-duration", "1e-05s");
  await expect(current).toHaveCSS("transition-property", "none");
  await expect(page.locator("#dirty .j3-settings-panel-dot")).toHaveCSS("background-color", system.text);
const line = (locator, pseudo) => locator.evaluate((el, part) => getComputedStyle(el, part).backgroundColor, pseudo);
  expect(await line(panel.locator(".j3-settings-panel-row").nth(1), "::before"), "row line").toBe(system.text);
  expect(await line(page.locator("#instant .j3-settings-panel-entry").nth(1), "::before"), "entry line").toBe(system.text);
  expect(await line(panel.locator(".j3-settings-panel-pane-head"), "::after"), "title line").toBe(system.text);
}));

test("J3SettingsPanel never overflows sideways and hydrates without warnings", verification({
  component: COMPONENT, category: "reflow", states: ["desktop-1440", "mobile-412", "ssr-hydrate"], variants: ["panes", "simple"],
  note: "Chromium at 1440 px and 412 px in every section, and SSR hydration at 1280 px with no console or page errors or warnings.",
}), async ({ browser }) => {
  for (const width of [1440, 412]) {
    await within(browser, { viewport: { width, height: 900 } }, async page => {
      const panel = await fixture(page);
      const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(await overflow(), `${width} px`).toBeLessThanOrEqual(0);
      for (const name of ["General", "Capabilities", "Extensions"]) {
        await panel.getByRole("button", { name, exact: true }).click();
        expect(await overflow(), `${name} at ${width} px`).toBeLessThanOrEqual(0);
        const inner = await panel.locator(".j3-settings-panel-pane").evaluate(el => el.scrollWidth - el.clientWidth);
        expect(inner, `${name} pane at ${width} px`).toBeLessThanOrEqual(0);
        if (width === 412) await panel.getByRole("button", { name: "Back" }).click();
      }
    });
  }
  await within(browser, { viewport: { width: 1280, height: 800 } }, async page => {
    const errors = [];
    page.on("pageerror", error => errors.push(`pageerror: ${error.message}`));
    page.on("console", message => { if (["error", "warning"].includes(message.type())) errors.push(`${message.type()}: ${message.text()}`); });
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/settings-panel-ssr.ts").then(() => undefined));
    await page.evaluate(() => window.hydrate());
    for (const id of ["ssr-dirty", "ssr-list", "ssr-simple"]) await expect(page.locator(`#${id}`)).toBeVisible();
    expect(errors).toEqual([]);
  });
});
