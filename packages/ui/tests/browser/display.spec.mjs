import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/display.ts").then(() => undefined));
  return page.locator("#display");
};

/** A colour token resolved the way the browser computes a colour. */
const colour = (root, name, alpha) => root.evaluate((el, [name, alpha]) => {
  const probe = el.appendChild(document.createElement("i"));
  probe.style.color = alpha == null ? `var(${name})` : `color-mix(in srgb, var(${name}) ${alpha}%, transparent)`;
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}, [name, alpha]);

const css = (locator, property) => locator.evaluate((el, property) => getComputedStyle(el).getPropertyValue(property), property);
const box = locator => locator.evaluate(el => {
  const { width, height } = el.getBoundingClientRect();
  return { width, height };
});

test("J3Kbd at rest is one minimal black key: 20 px tall, 3 px corners, line frame, 11 px legend", verification({
  component: "j3kbd", category: "appearance",
  states: ["rest"], variants: ["quiet"],
  note: "Chromium computed style against the v5 roles; inventory row 6 (rest, black face). No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const key = root.locator("#kbd");
  await expect(key).toHaveCSS("background-color", await colour(root, "--color-v5-canvas"));
  await expect(key).toHaveCSS("border-top-color", await colour(root, "--color-v5-line"));
  await expect(key).toHaveCSS("border-top-width", "1px");
  await expect(key).toHaveCSS("border-bottom-width", "1px");
  await expect(key).toHaveCSS("color", await colour(root, "--color-v5-text"));
  await expect(key).toHaveCSS("border-top-left-radius", "3px");
  await expect(key).toHaveCSS("font-size", "11px");
  await expect(key).toHaveCSS("line-height", "16px");
  await expect(key).toHaveCSS("font-weight", "400");
  await expect(key).toHaveCSS("text-shadow", "none");
  await expect(key).toHaveCSS("box-shadow", "none");
  await expect(key).toHaveCSS("transform", "none");
  expect((await box(key)).height).toBe(20);
  expect((await box(key)).width).toBeGreaterThanOrEqual(20);
  await expect(key).toHaveCSS("user-select", "none");
  await expect(key).not.toHaveAttribute("tabindex");
});

test("J3Kbd pressed lights the legend red with a glow and a 2 px glare, and sinks 1 px", verification({
  component: "j3kbd", category: "appearance",
  states: ["pressed"], variants: ["quiet", "lit"],
  note: "Chromium computed style for the pressed prop and for a real mouse press; inventory row 6 (pressed, 1 px sink). The legend uses the D-053 keycap role; the lit key's bottom edge is the v5 canvas (D-090).",
}), async ({ page }) => {
  const root = await fixture(page);
  const pressed = root.locator("#kbd-pressed");
  await expect(pressed).toHaveCSS("color", await colour(root, "--color-v5-key-legend-pressed"));
  await expect(pressed).toHaveCSS("border-top-color", await colour(root, "--color-v5-control"));
  await expect(pressed).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 1)");
  expect(await css(pressed, "text-shadow")).toContain("4px");
  expect(await css(pressed, "box-shadow")).toMatch(/0px 0px 2px 1px$/);
  // A real press looks the same as the pressed prop.
  const key = root.locator("#kbd");
  const at = await key.boundingBox();
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  await expect(key).toHaveCSS("color", await colour(root, "--color-v5-key-legend-pressed"));
  await expect(key).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 1)");
  await page.mouse.up();
  await expect(key).toHaveCSS("transform", "none");
  // The lit showcase key is v1.38's whole (A308): ember 700 legend, 2 px canvas edge below, five shadows; pressed it turns the keyword colour.
  const lit = root.locator("#kbd-lit");
  await expect(lit).toHaveCSS("color", await colour(root, "--color-v5-ember"));
  await expect(lit).toHaveCSS("background-color", await colour(root, "--color-v5-cap"));
  await expect(lit).toHaveCSS("border-bottom-width", "2px");
  await expect(lit).toHaveCSS("background-color", "rgb(5, 3, 3)");
  await expect(lit).toHaveCSS("border-bottom-color", await colour(root, "--color-v5-canvas"));
  await expect(lit).toHaveCSS("font-weight", "700");
  await expect(lit).toHaveCSS("padding-left", "6px");
  await expect(lit).toHaveCSS("padding-right", "6px");
  await expect(lit).toHaveCSS("height", "20px");
  const shadows = (await css(lit, "box-shadow")).split(/,(?![^(]*\))/).map(part => part.replace(/(?:rgba?|color)\([^)]*\)/, "").trim());
  expect(shadows).toEqual(["0px 0px 6px 0px inset", "0px 1px 0px 0px inset", "0px -1px 0px 0px inset", "0px 2px 7px -1px", "0px 1px 0px 0px"]);
  await expect(lit).toHaveCSS("border-top-color", await colour(root, "--color-v5-accent", 60));
  await expect(lit).toHaveCSS("font-size", "12px");
  await expect(lit).toHaveCSS("line-height", "18px");
  const litPressed = root.locator("#kbd-lit-pressed");
  await expect(litPressed).toHaveCSS("color", await colour(root, "--color-v5-keyword"));
  await expect(litPressed).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 1)");
});

test("under reduced motion a pressed J3Kbd changes colour only, and a live J3Status stops pulsing", verification({
  component: "j3kbd", category: "motion",
  states: ["pressed", "reduced-motion"], variants: ["quiet", "provider-reduce", "media-reduce"],
  note: "Chromium: J3Provider motion reduce, then prefers-reduced-motion emulated for the whole page; the pressed key keeps its red legend with no glow, glare or sink, and the live status dot has no animation.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const [key, status] of [["#kbd-still", "#status-still"]]) {
    await expect(root.locator(key)).toHaveCSS("color", await colour(root, "--color-v5-key-legend-pressed"));
    await expect(root.locator(key)).toHaveCSS("transform", "none");
    await expect(root.locator(key)).toHaveCSS("text-shadow", "none");
    await expect(root.locator(key)).toHaveCSS("box-shadow", "none");
    await expect(root.locator(status + " > .j3-status-presence")).toHaveCSS("animation-name", "none");
  }
  await expect(root.locator("#kbd-lit-still")).toHaveCSS("transform", "none");
  await expect(root.locator("#status-live > .j3-status-presence")).toHaveCSS("animation-name", "j3-status-live");
  // Working indicator animates by default and stands still under provider reduce and media reduce (D-109).
  await expect(root.locator("#status-tinted .j3-status-dot").first()).toHaveCSS("animation-name", "j3-status-working");
  await expect(root.locator("#status-working-still .j3-status-dot").first()).toHaveCSS("animation-name", "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(root.locator("#kbd-pressed")).toHaveCSS("transform", "none");
  await expect(root.locator("#kbd-pressed")).toHaveCSS("box-shadow", "none");
  await expect(root.locator("#kbd-pressed")).toHaveCSS("text-shadow", "none");
  await expect(root.locator("#kbd-pressed")).toHaveCSS("color", await colour(root, "--color-v5-key-legend-pressed"));
  await expect(root.locator("#kbd-lit-pressed")).toHaveCSS("transform", "none");
  await expect(root.locator("#status-live > .j3-status-presence")).toHaveCSS("animation-name", "none");
  await expect(root.locator("#status-tinted .j3-status-dot").first()).toHaveCSS("animation-name", "none");
});

test("J3Match marks two words across accents and case, and shows plain text for no match or an empty query", verification({
  component: "j3match", category: "rendering",
  states: ["two-words", "no-match", "empty-query"], variants: ["default"],
  note: "Chromium: the three inventory row 7 cases; marks are bold in the heading colour with no fill.",
}), async ({ page }) => {
  const root = await fixture(page);
  const two = root.locator("#match-two");
  await expect(two).toHaveText("Café delivery · Lima");
  await expect(two.locator("mark")).toHaveText(["Café", "Lim"]);
  const mark = two.locator("mark").first();
  await expect(mark).toHaveCSS("color", await colour(root, "--color-v5-heading"));
  await expect(mark).toHaveCSS("font-weight", "700");
  await expect(mark).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  for (const id of ["#match-none", "#match-empty"]) {
    await expect(root.locator(id)).toHaveText("Café delivery · Lima");
    await expect(root.locator(id + " mark")).toHaveCount(0);
  }
});

test("J3Status inline, tinted, boxed, solid and small chips keep their size, tone and glyph", verification({
  component: "j3status", category: "appearance",
  states: ["inline", "tinted", "boxed", "solid", "sm"], variants: ["plain", "tinted", "boxed", "solid"],
  note: "Chromium computed style against the v5 status roles; inventory row 9 (inline, boxed). 16 px tall (14 px small), 11.5 px text, 12 % tint, one glyph, never wrapped.",
}), async ({ page }) => {
  const root = await fixture(page);
  const inline = root.locator("#status-inline");
  await expect(inline).toHaveCSS("color", await colour(root, "--color-v5-status-ok"));
  await expect(inline).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(inline).toHaveCSS("padding-left", "0px");
  await expect(inline).toHaveText("OK");
  const tinted = root.locator("#status-tinted");
  await expect(tinted).toHaveCSS("color", await colour(root, "--color-v5-gold"));
  await expect(tinted).toHaveCSS("background-color", await colour(root, "--color-v5-gold", 12));
  await expect(tinted).toHaveCSS("font-size", "11.5px");
  await expect(tinted).toHaveCSS("border-top-left-radius", "2px");
  expect((await box(tinted)).height).toBe(16);
  const boxed = root.locator("#status-boxed");
  await expect(boxed).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  expect(await css(boxed, "box-shadow")).toBe(`${await colour(root, "--color-v5-status-danger")} 0px 0px 0px 1px inset`);
  const solid = root.locator("#status-solid");
  await expect(solid).toHaveCSS("background-color", await colour(root, "--color-v5-orange-solid"));
  await expect(solid).toHaveCSS("color", await colour(root, "--color-v5-status-attention"));
  await expect(solid.locator("b")).toHaveText("3");
  // D-109: working (gold), needs-you (orange), review (heading white), queued (muted rose), ok (green), failed (red) stay distinct in colour, shape and word.
  const needsYou = root.locator("#status-needs-you");
  await expect(needsYou).toHaveCSS("color", await colour(root, "--color-v5-status-attention"));
  await expect(needsYou).toHaveText("Needs you");
  const review = root.locator("#status-review");
  await expect(review).toHaveCSS("color", await colour(root, "--color-v5-heading"));
  await expect(review).toHaveText("Review");
  const merged = root.locator("#status-merged");
  await expect(merged).toHaveCSS("color", await colour(root, "--color-v5-status-merged"));
  await expect(merged).toHaveText("Merged");
  const mergedSolid = root.locator("#status-merged-solid");
  await expect(mergedSolid).toHaveCSS("background-color", await colour(root, "--color-v5-merged-solid"));
  await expect(mergedSolid).toHaveCSS("color", await colour(root, "--color-v5-status-merged"));
  const queued = root.locator("#status-queued");
  await expect(queued).toHaveCSS("color", await colour(root, "--color-v5-muted"));
  await expect(queued).toHaveText("Queued");
  const queuedSolid = root.locator("#status-queued-solid");
  await expect(queuedSolid).toHaveCSS("background-color", await colour(root, "--color-v5-select"));
  await expect(queuedSolid).toHaveCSS("color", await colour(root, "--color-v5-muted"));
  const distinctColours = new Set(await Promise.all([
    css(tinted, "color"),
    css(needsYou, "color"),
    css(review, "color"),
    css(merged, "color"),
    css(queued, "color"),
    css(inline, "color"),
    css(boxed, "color"),
  ]));
  expect(distinctColours.size).toBe(7);
  // The count reads as its number, with no prohibited name on the <b>.
  const read = await solid.ariaSnapshot();
  expect(read).toMatch(/ 3"?$/m);
  expect(read).not.toContain("item");
  await expect(solid.locator("b")).not.toHaveAttribute("aria-label");
  const small = root.locator("#status-sm");
  expect((await box(small)).height).toBe(14);
  await expect(small).toHaveCSS("font-size", "11px");
  expect(await box(small.locator("svg"))).toEqual({ width: 8, height: 8 });
  expect(await box(tinted.locator("svg"))).toEqual({ width: 9, height: 9 });
  await expect(tinted.locator("svg")).toHaveCSS("aspect-ratio", "auto");
  await expect(small.locator("svg")).toHaveCSS("aspect-ratio", "auto");
  // The glyph follows the root text size (D-061/A34: v1.38 root rem * 0.8125).
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  expect(await box(tinted.locator("svg"))).toEqual({ width: 18, height: 18 });
  await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
  // Never truncated or wrapped, even in a narrow container.
  const narrow = root.locator("#status-narrow");
  await expect(narrow).toHaveText("Waiting");
  expect((await box(narrow)).height).toBe(16);
  expect(await narrow.evaluate(el => el.scrollWidth <= el.clientWidth + 0.5)).toBe(true);
  for (const id of ["#status-inline", "#status-tinted", "#status-boxed", "#status-solid", "#status-sm"]) {
    await expect(root.locator(id + " > :is(svg, i)")).toHaveCount(1);
  }
});

test("J3Status presence shows one 8 px dot told apart by shape, and live pulses that same dot", verification({
  component: "j3status", category: "appearance",
  states: ["presence", "live"], variants: ["tinted"],
  note: "Chromium: online filled, away half, busy bar, offline hollow ring; live animates the one presence dot over v5.motion-progress-slide and adds nothing. Inventory row 9 (live pulse).",
}), async ({ page }) => {
  const root = await fixture(page);
  const dot = label => root.locator(`#presence-${label} > .j3-status-presence`);
  for (const label of ["online", "away", "busy", "offline"]) {
    expect(await box(dot(label))).toEqual({ width: 8, height: 8 });
    await expect(root.locator(`#presence-${label} > :is(svg, i)`)).toHaveCount(1);
  }
  await expect(dot("online")).toHaveCSS("background-color", await colour(root, "--color-v5-status-ok"));
  expect(await css(dot("away"), "background-image")).toContain("linear-gradient");
  await expect(dot("busy")).toHaveCSS("background-color", await colour(root, "--color-v5-status-danger"));
  expect(await dot("busy").evaluate(el => getComputedStyle(el, "::before").backgroundColor)).toBe(await colour(root, "--color-v5-canvas"));
  await expect(dot("offline")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(dot("offline")).toHaveCSS("border-top-width", "1px");
  const live = root.locator("#status-live");
  await expect(live.locator("> :is(svg, i)")).toHaveCount(1);
  await expect(live.locator("> .j3-status-presence")).toHaveCSS("animation-name", "j3-status-live");
  await expect(live.locator("> .j3-status-presence")).toHaveCSS("animation-duration", "1.1s");
  await expect(live).toHaveText("online");
});

test("the display parts follow content selection and add no role or tab stop", verification({
  component: "j3status", category: "structure",
  states: ["content", "chrome"], variants: ["default"],
  note: "Chromium computed user-select and attributes: J3Match and J3Status are content, J3Kbd is chrome; none adds a role or tabindex, and glyphs are hidden from assistive technology.",
}), async ({ page }) => {
  const root = await fixture(page);
  await expect(root.locator("#match-two")).toHaveCSS("user-select", "text");
  await expect(root.locator("#status-tinted")).toHaveCSS("user-select", "text");
  await expect(root.locator("#kbd")).toHaveCSS("user-select", "none");
  for (const id of ["#kbd", "#match-two", "#status-tinted", "#status-live"]) {
    await expect(root.locator(id)).not.toHaveAttribute("role");
    await expect(root.locator(id)).not.toHaveAttribute("tabindex");
  }
  await expect(root.locator("#status-tinted svg")).toHaveAttribute("aria-hidden", "true");
  await expect(root.locator("#status-live .j3-status-presence")).toHaveAttribute("aria-hidden", "true");
});
