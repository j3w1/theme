import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// The visual settings (scripts/ci/visual.mjs): a fixed clock, en-US, Asia/Shanghai. 2026-01-01 00:00 UTC is 08:00 on a
// Thursday in Shanghai, the clock the v1.38 values below were measured at.
const CLOCK = Date.UTC(2026, 0, 1);
test.use({ locale: "en-US", timezoneId: "Asia/Shanghai" });

// v1.38's final cascade (A15), measured in Chromium on the pinned docs-site-v1.38.html (sha256 84219155…) at 1440 px
// with the visual settings, outside the docs containers, in the page's 13 / 18 px body.
const V138 = {
  rose: "rgb(233, 148, 153)",
  heading: "rgb(244, 238, 238)",
  bright: "rgb(255, 162, 167)",
  violet: "rgb(217, 166, 255)",
  green: "rgb(130, 217, 160)",
  gold: "rgb(242, 198, 114)",
  danger: "rgb(240, 113, 120)",
  sky: "rgb(130, 180, 255)",
  muted: "rgb(212, 134, 139)",
  rule: "rgb(158, 35, 31)",
  focus: "rgb(229, 57, 53)",
  control: "rgb(200, 26, 26)",
  black: "rgb(0, 0, 0)",
};

const fixture = async (page, { install = false, zones = false } = {}) => {
  if (install) await page.clock.install({ time: CLOCK });
  else await page.clock.setFixedTime(CLOCK);
  await page.goto("/tests/browser/harness.html");
  if (zones) await page.evaluate(() => { window.textZones = true; });
  // Counts the intervals the page keeps running, so the spec can see a timer stop.
  await page.evaluate(() => {
    const live = new Set();
    const set = window.setInterval.bind(window);
    const clear = window.clearInterval.bind(window);
    window.liveIntervals = live;
    window.setInterval = (...args) => { const id = set(...args); live.add(id); return id; };
    window.clearInterval = id => { live.delete(id); clear(id); };
    window.baseIntervals = live.size;
  });
  await page.evaluate(() => import("/tests/browser/text.ts").then(() => undefined));
  const root = page.locator("#text");
  await expect(root.locator("#kind-span")).toBeVisible();
  return root;
};

/** A colour token resolved the way the browser computes a colour. */
const colour = (root, name) => root.evaluate((el, name) => {
  const probe = el.appendChild(document.createElement("i"));
  probe.style.color = `var(${name})`;
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}, name);

const styleOf = (locator, properties) => locator.evaluate((el, properties) => {
  const style = getComputedStyle(el);
  return Object.fromEntries(properties.map(name => [name, style.getPropertyValue(name)]));
}, properties);
const box = locator => locator.evaluate(el => {
  const { left, top, right, bottom, width, height } = el.getBoundingClientRect();
  return { left, top, right, bottom, width, height };
});

test("J3Text draws each kind at its v1.38 size, weight and margin on the approved type roles", verification({
  component: "j3text", category: "appearance",
  states: ["default"], variants: ["span", "h1", "h2", "h3", "h4", "p", "strong", "small", "code", "pre", "em"],
  note: "Chromium computed style for every kind against the v1.38 final cascade measured by hand (A15, pin block included; docs containers excluded) and the v5 type roles; inventory C2 row 6 (default, layout only). Text-scale and pixel parity with v1.38 run in the parity tool (packages/ui/tests/parity/j3text.mjs, j3relativetime.mjs). No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const properties = ["font-size", "line-height", "font-weight", "font-style", "margin-top", "margin-bottom", "margin-left", "color", "white-space"];
  const expected = {
    span: ["13px", "18px", "400", "normal", V138.rose],
    h1: ["22px", "28.6px", "700", "normal", V138.heading],
    h2: ["18px", "23.4px", "700", "normal", V138.heading],
    h3: ["15px", "19.5px", "700", "normal", V138.heading],
    h4: ["13px", "16.9px", "700", "normal", V138.heading],
    p: ["13px", "18px", "400", "normal", V138.rose],
    strong: ["13px", "18px", "700", "normal", V138.rose],
    small: ["11px", "16px", "400", "normal", V138.rose],
    code: ["13px", "18px", "400", "normal", V138.rose],
    pre: ["13px", "18px", "400", "normal", V138.rose],
    em: ["13px", "18px", "400", "italic", V138.rose],
  };
  for (const [kind, [size, line, weight, style, ink]] of Object.entries(expected)) {
    const text = root.locator(`#kind-${kind}`);
    expect(await text.evaluate(el => el.tagName.toLowerCase())).toBe(kind);
    expect(await styleOf(text, properties), kind).toEqual({
      "font-size": size, "line-height": line, "font-weight": weight, "font-style": style,
      "margin-top": "0px", "margin-bottom": "0px", "margin-left": "0px", color: ink,
      "white-space": kind === "pre" ? "pre" : "normal",
    });
  }
  // The values are the approved roles, not literals: each size equals its role resolved to pixels (the roles are rem
  // since D-056, so their text is not the computed value).
  for (const [kind, token] of [["h1", "--v5-type-font-h1"], ["h2", "--v5-type-font-h2"], ["h3", "--v5-type-font-h3"], ["h4", "--v5-type-font-h4"], ["small", "--v5-type-font-caption"]]) {
    expect(await root.locator(`#kind-${kind}`).evaluate((el, token) => {
      const probe = el.parentElement.appendChild(document.createElement("span"));
      probe.style.fontSize = `var(${token})`;
      const role = getComputedStyle(probe).fontSize;
      probe.remove();
      return getComputedStyle(el).fontSize === role && role.endsWith("px");
    }, token), kind).toBe(true);
  }
  expect(await colour(root, "--color-v5-text")).toBe(V138.rose);
  expect(await colour(root, "--color-v5-heading")).toBe(V138.heading);
  // code and pre use the mono face; the other kinds keep the provider's.
  const family = await root.locator("#kind-code").evaluate(el => getComputedStyle(el).fontFamily);
  expect(family).toBe(await root.locator("#kind-code").evaluate(el => getComputedStyle(el).getPropertyValue("--v5-type-mono").trim()));
  expect(family).toMatch(/^"Hack Nerd Font", "Hack Nerd Font Mono", "J3 CJK".*monospace$/);
  expect(await root.locator("#kind-pre").evaluate(el => getComputedStyle(el).fontFamily)).toBe(family);
  // Block kinds are 18 px tall in the 13 / 18 px body, as in v1.38.
  for (const kind of ["p", "pre"]) expect((await box(root.locator(`#kind-${kind}`))).height).toBe(18);
  expect((await box(root.locator("#kind-h1"))).height).toBeCloseTo(28.6, 0);
});

test("J3Provider gives its content v1.38's 13 / 18 px body text, so J3Text inherits the 18 px line height", verification({
  component: "j3text", category: "appearance",
  states: ["rest"], variants: ["span", "provider"],
  note: "Chromium computed style with no block between the provider and the text: v1.38's body is 13 px on 18 px (1.384615rem on its 13 px root, kept as calc(1.384615rem * 0.8125) under A25). The provider sets it at zero specificity, so a component that sets its own line height keeps it.",
}), async ({ page }) => {
  await fixture(page);
  const provider = page.locator("#bare-provider");
  await expect(provider).toHaveCSS("font-size", "13px");
  await expect(provider).toHaveCSS("line-height", "18px");
  await expect(page.locator("#bare-text")).toHaveCSS("line-height", "18px");
});

test("J3Text tones colour any kind with the v1.38 inks; a status state takes its tone", verification({
  component: "j3text", category: "appearance",
  states: ["default"], variants: ["normal", "bright", "violet", "ok", "warn", "danger", "info", "quiet", "failed", "waiting"],
  note: "Chromium computed colour on a span and an h2 for every tone against the v1.38 final cascade and the approved v5 colour roles; inventory C2 row 6. A normal heading is the heading ink and bold; other tones keep the heading weight.",
}), async ({ page }) => {
  const root = await fixture(page);
  const inks = {
    normal: [V138.rose, "--color-v5-text"], bright: [V138.bright, "--color-v5-bright"], violet: [V138.violet, "--color-v5-violet"],
    ok: [V138.green, "--color-v5-green"], warn: [V138.gold, "--color-v5-gold"], danger: [V138.danger, "--color-v5-danger"],
    info: [V138.sky, "--color-v5-sky"], quiet: [V138.muted, "--color-v5-muted"], failed: [V138.danger, "--color-v5-danger"],
    waiting: [V138.gold, "--color-v5-gold"],
  };
  for (const [tone, [ink, token]] of Object.entries(inks)) {
    expect(await colour(root, token), token).toBe(ink);
    await expect(root.locator(`#tone-${tone}`)).toHaveCSS("color", ink);
    await expect(root.locator(`#tone-h2-${tone}`)).toHaveCSS("color", tone === "normal" ? V138.heading : ink);
    await expect(root.locator(`#tone-h2-${tone}`)).toHaveCSS("font-weight", "700");
  }
  await expect(root.locator("#tone-failed")).toHaveClass(/j3-text--danger/);
  await expect(root.locator("#slot")).toHaveText("slot text");
  await expect(root.locator("#slot")).toHaveCSS("color", V138.violet);
  await expect(root.locator("#number")).toHaveText("−1,280.5");
});

test("J3Text truncate keeps one line and ends it with an ellipsis in a narrow cell", verification({
  component: "j3text", category: "reflow",
  states: ["default"], variants: ["truncate"],
  note: "Chromium computed style and overflow in a 120 px grid cell; v1.38 .j3-ellipsis (nowrap, hidden, ellipsis, min-width 0).",
}), async ({ page }) => {
  const root = await fixture(page);
  const text = root.locator("#truncate");
  expect(await styleOf(text, ["white-space", "overflow-x", "text-overflow", "min-width"])).toEqual({
    "white-space": "nowrap", "overflow-x": "hidden", "text-overflow": "ellipsis", "min-width": "0px",
  });
  expect((await box(text)).width).toBe(120);
  expect((await box(text)).height).toBe(18);
  expect(await text.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
});

test("J3RelativeTime Relative (recent): v1.38's labels in a time element with the exact instant and its look", verification({
  component: "j3relativetime", category: "appearance",
  states: ["relative"], variants: ["minutes", "hours", "date", "unknown"],
  note: "Chromium at a fixed page clock (2026-01-01 00:00 UTC, en-US, Asia/Shanghai) with v1.38's usage times (now − 3 min, − 4 hr, − 40 days); computed style against the v1.38 final cascade (pin block html:800 included) and the v5 roles; inventory C2 row 8 (Relative (recent)).",
}), async ({ page }) => {
  const root = await fixture(page);
  const times = root.locator("#times time");
  await expect(times).toHaveText(["3 min ago", "4 hr ago", "Nov 22", "59 min ago"]);
  expect(await times.evaluateAll(els => els.map(el => el.getAttribute("datetime"))))
    .toEqual(["2025-12-31T23:57:00.000Z", "2025-12-31T20:00:00.000Z", "2025-11-22T00:00:00.000Z", "2025-12-31T23:00:10.000Z"]);
  const time = root.locator("#time-min time");
  await expect(time).toHaveAttribute("tabindex", "0");
  expect(await styleOf(time, ["display", "color", "font-size", "line-height", "font-weight", "font-variant-numeric", "padding-top", "padding-left",
    "border-top-width", "border-bottom-width", "border-bottom-style", "border-bottom-color", "outline-style", "user-select"])).toEqual({
    display: "block", color: V138.rose, "font-size": "12px", "line-height": "18px", "font-weight": "400", "font-variant-numeric": "tabular-nums",
    "padding-top": "0px", "padding-left": "0px", "border-top-width": "0px", "border-bottom-width": "1px", "border-bottom-style": "solid",
    "border-bottom-color": V138.rule, "outline-style": "none", "user-select": "text",
  });
  expect(await colour(root, "--color-v5-time-rule")).toBe(V138.rule);
  expect((await box(time)).height).toBe(19);
  // The wrapper is the tooltip's root, vertically centred, as v1.38's .j3-tip-wrap.
  await expect(root.locator("#time-min")).toHaveCSS("vertical-align", "middle");
  // A time that names no instant.
  await expect(root.locator("#time-unknown")).toHaveText("Unknown time");
  await expect(root.locator("#time-unknown")).not.toHaveAttribute("tabindex");
});

test("J3RelativeTime Tooltip (short local time): focus shows the weekday and time and draws the 2 px ring", verification({
  component: "j3relativetime", category: "keyboard",
  states: ["tooltip", "focus-visible"], variants: ["minutes"],
  note: "Chromium keyboard Tab and a mouse press at a fixed page clock; the tooltip is the C0 J3Tooltip (A10) and its text, ring and placement match v1.38 measured on the pinned page (Thu 07:57, 1 px solid #e53935 2 px out, tip 8 px above); inventory C2 row 8 (Tooltip (short local time)). No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const time = root.locator("#time-min time");
  const tip = root.locator("#time-min [role=tooltip]");
  await expect(tip).toHaveText("Thu 07:57");
  expect(await tip.evaluate(el => el.matches(":popover-open"))).toBe(false);
  await time.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(time).toBeFocused();
  await expect.poll(() => tip.evaluate(el => el.matches(":popover-open"))).toBe(true);
  expect(await time.evaluate(el => el.matches(":focus-visible"))).toBe(true);
  expect(await styleOf(time, ["outline-style", "outline-width", "outline-color", "outline-offset"])).toEqual({
    "outline-style": "solid", "outline-width": "1px", "outline-color": V138.focus, "outline-offset": "2px",
  });
  expect(await colour(root, "--color-v5-focus")).toBe(V138.focus);
  expect(await time.getAttribute("aria-describedby")).toBe(await tip.getAttribute("id"));
  expect(await styleOf(tip, ["color", "background-color", "border-top-width", "border-top-style", "border-top-color", "padding-top", "padding-left", "font-size", "line-height"])).toEqual({
    color: V138.heading, "background-color": V138.black, "border-top-width": "1px", "border-top-style": "solid", "border-top-color": V138.control,
    "padding-top": "4px", "padding-left": "8px", "font-size": "12px", "line-height": "16px",
  });
  // The tip slides in (j3-tooltip-in); its resting place is read once the animation has finished.
  await tip.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
  const anchor = await box(time);
  const shown = await box(tip);
  expect(shown.height).toBe(26);
  expect(anchor.top - shown.bottom).toBeGreaterThanOrEqual(8);
  expect(anchor.top - shown.bottom).toBeLessThan(9);
  // Escape hides it; a mouse press focuses the time without the ring.
  await page.keyboard.press("Escape");
  await expect.poll(() => tip.evaluate(el => el.matches(":popover-open"))).toBe(false);
  await page.mouse.click(0, 0);
  const at = await box(root.locator("#time-hr time"));
  await page.mouse.click(at.left + at.width / 2, at.top + at.height / 2);
  await expect(root.locator("#time-hr time")).toBeFocused();
  await expect(root.locator("#time-hr time")).toHaveCSS("outline-style", "none");
});

test("J3RelativeTime refreshes on its 30 s timer and stops the timer when it unmounts", verification({
  component: "j3relativetime", category: "rendering",
  states: ["relative"], variants: ["refresh", "unmount"],
  note: "Chromium with Playwright's installed page clock: 30 s of page time moves 59 min 50 s ago to 1 hr ago; unmounting clears every interval the times started (counted by wrapping setInterval and clearInterval).",
}), async ({ page }) => {
  const root = await fixture(page, { install: true });
  const refresh = root.locator("#time-refresh time");
  await expect(refresh).toHaveText("59 min ago");
  // One interval per valid time; the harness page's own timers are not counted.
  expect(await page.evaluate(() => window.liveIntervals.size - window.baseIntervals)).toBe(4);
  await page.clock.runFor(29_000);
  await expect(refresh).toHaveText("59 min ago");
  await page.clock.runFor(1_000);
  await expect(refresh).toHaveText("1 hr ago");
  // 3 min 30 s is still 3 min ago; the next read, a minute after the start, says 4.
  await expect(root.locator("#time-min time")).toHaveText("3 min ago");
  await page.clock.runFor(30_000);
  await expect(root.locator("#time-min time")).toHaveText("4 min ago");
  await page.evaluate(() => window.hideTimes());
  await expect(root.locator("#times time")).toHaveCount(0);
  expect(await page.evaluate(() => window.liveIntervals.size - window.baseIntervals)).toBe(0);
});

test("server-rendered J3RelativeTime shows the absolute time, hydrates later with no mismatch, then shows the relative label", verification({
  component: "j3relativetime", category: "rendering",
  states: ["relative"], variants: ["ssr", "hydration"],
  note: "Chromium: renderToString in the page at the fixed clock, then createSSRApp hydrates the same HTML 5 minutes of page time later; console warnings are collected for Vue's hydration mismatch messages.",
}), async ({ page }) => {
  const warnings = [];
  page.on("console", message => { if (["warning", "error"].includes(message.type())) warnings.push(message.text()); });
  await page.clock.install({ time: CLOCK });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/text-ssr.ts").then(() => undefined));
  const time = page.locator("#ssr-time time");
  // With no provider zone the first render is zone-free, in UTC marked so; with one it is in that zone (A22).
  await expect(time).toHaveText("Dec 31, 23:57 UTC");
  await expect(page.locator("#ssr-time-zoned time")).toHaveText("Jan 1, 07:57");
  await expect(time).toHaveAttribute("datetime", "2025-12-31T23:57:00.000Z");
  expect(await page.evaluate(() => window.ssrHtml)).not.toContain("min ago");
  await page.clock.runFor(5 * 60_000);
  await page.evaluate(() => window.hydrate());
  await page.waitForFunction(() => window.ssrHydrated === true);
  await expect(time).toHaveText("8 min ago");
  await expect(page.locator("#ssr-time-zoned time")).toHaveText("8 min ago");
  await expect(page.locator("#ssr-text")).toHaveText("1,280");
  expect(warnings.filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
});

test.describe("in the reader's own zone", () => {
  // The reader is in Lima; the clock 2026-01-01 00:00 UTC is 19:00 on Wednesday Dec 31 there.
  test.use({ timezoneId: "America/Lima" });

  test("J3RelativeTime shows times in the reader's zone with no provider zone, and in the provider's when it sets one (A22)", verification({
    component: "j3relativetime", category: "rendering",
    states: ["relative", "tooltip"], variants: ["reader zone", "provider zone", "date"],
    note: "Chromium with the page in America/Lima at a fixed page clock: a time two days old with no provider zone reads in Lima, the same time under a provider timeZone Asia/Shanghai reads in Shanghai; a time 40 days old shows the month and day and its tooltip the short date and time. Ruling A22.",
  }), async ({ page }) => {
    const root = await fixture(page, { zones: true });
    await expect(root.locator("#time-week time")).toHaveText("Mon 19:02");
    await expect(root.locator("#time-week [role=tooltip]")).toHaveText("Mon 19:02");
    await expect(root.locator("#time-zoned time")).toHaveText("Tue 08:02");
    await expect(root.locator("#time-zoned [role=tooltip]")).toHaveText("Tue 08:02");
    await expect(root.locator("#time-day time")).toHaveText("Nov 21");
    await expect(root.locator("#time-day [role=tooltip]")).toHaveText("Nov 21, 19:00");
  });
});

test("J3RelativeTime in a de-DE provider shows its label and tooltip in German (A22)", verification({
  component: "j3relativetime", category: "rendering",
  states: ["relative", "tooltip"], variants: ["de-DE", "minutes", "hours", "weekday", "date"],
  note: "Chromium at a fixed page clock in Asia/Shanghai with a provider locale de-DE: Now, minutes and hours from Intl.RelativeTimeFormat (numeric auto, short), weekday, time and date from Intl.DateTimeFormat; focusing a time shows its German tooltip. Ruling A22.",
}), async ({ page }) => {
  const root = await fixture(page, { zones: true });
  await expect(root.locator("#zones .j3-relative-time time")).toHaveText(["Tue 08:02", "Tue 08:02", "vor 3 Min.", "vor 4 Std.", "Di., 08:02", "23. Nov."]);
  await expect(root.locator("#time-de-min [role=tooltip]")).toHaveText("Do., 07:57");
  await expect(root.locator("#time-de-old [role=tooltip]")).toHaveText("23. Nov., 07:58");
  const time = root.locator("#time-de-old time");
  await time.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(time).toBeFocused();
  await expect.poll(() => root.locator("#time-de-old [role=tooltip]").evaluate(el => el.matches(":popover-open"))).toBe(true);
});
