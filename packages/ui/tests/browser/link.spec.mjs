import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38's final computed values for J3Link, measured in Chromium on design/docs-site-v1.38.html (#j3link) with a real
// pointer, Tab and held mouse button on the page's live links (A15): the States card's Default, External and Disabled
// links (.state-render is layout only) and the Examples' link in a paragraph. The late unscoped link block
// (html:3206-3243) is part of that cascade: the colour stays the link colour under the pointer and only the underline
// turns full (spec link.text). Pinned here so a changed token or rule fails.
const LINK = "rgb(247, 63, 53)";
const ROSE = "rgb(196, 187, 187)";
const HEADING = "rgb(244, 238, 238)";
const RED = "rgb(229, 57, 53)";
const FONT = '"Hack Nerd Font", "Hack Nerd Font Mono", "J3 CJK", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", "HarmonyOS Sans SC", "Noto Sans CJK SC", "Source Han Sans SC", monospace';
const inkAt = alpha => alpha
  ? `linear-gradient(color(srgb 0.968627 0.247059 0.207843 / 0.6) 0px, color(srgb 0.968627 0.247059 0.207843 / 0.6) 1px, rgba(0, 0, 0, 0) 1px)`
  : `linear-gradient(${LINK} 0px, ${LINK} 1px, rgba(0, 0, 0, 0) 1px)`;
const REST = inkAt(true);
const FULL = inkAt(false);
const ring = { style: "solid", width: "1px", color: RED, offset: "2px" };
const look = (ink, more = {}) => ({ color: LINK, ink, opacity: "1", ring: null, ...more });
const CASES = [
  ["default", "rest", look(REST)],
  ["default", "hover", look(FULL)],
  ["default", "focus", look(FULL, { ring })],
  ["default", "pressed", look(FULL, { opacity: "0.8" })],
  ["external", "rest", look(REST)],
  ["external", "hover", look(FULL)],
  ["external", "focus", look(FULL, { ring })],
  ["disabled", "rest", look(REST, { opacity: "0.38", cursor: "not-allowed" })],
  ["disabled", "hover", look(REST, { opacity: "0.38", cursor: "not-allowed" })],
  ["inline", "rest", look(REST)],
  ["inline", "hover", look(FULL)],
  ["inline", "focus", look(FULL, { ring })],
];

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/link.ts").then(() => undefined));
  const root = page.locator("#links");
  await expect(root.locator("#default")).toBeVisible();
  await page.mouse.move(0, 0);
  return root;
};

const clicks = (page, id) => page.evaluate(id => window.linkState.clicks[id] ?? 0, id);
const settled = locator => locator.evaluate(el => Promise.all([el, ...el.querySelectorAll("*")].flatMap(node => node.getAnimations())
  .map(animation => animation.finished)));
const focusBefore = (page, locator) => locator.evaluate(el => {
  const anchor = el.parentElement.insertBefore(document.createElement("span"), el);
  anchor.tabIndex = -1;
  anchor.focus();
  anchor.remove();
});

const lookOf = locator => locator.evaluate(el => {
  const s = getComputedStyle(el);
  const ink = getComputedStyle(el.querySelector(".j3-link-ink"));
  const visible = el.matches(":focus-visible");
  return {
    color: s.color, ink: ink.backgroundImage, opacity: s.opacity,
    ring: visible && s.outlineStyle !== "none" ? { style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset } : null,
    ...(s.cursor === "pointer" ? {} : { cursor: s.cursor }),
  };
});

test("J3Link draws every inventory state with v1.38's computed values: default, hover, focus-visible, pressed, external, disabled and in prose", verification({
  component: "j3link", category: "appearance",
  states: ["default", "hover", "focus-visible", "pressed", "external", "disabled"], variants: ["standalone", "prose"],
  note: "Chromium (hover: hover, DPR 1) with a real pointer, Tab and held mouse button against v1.38's computed values on its j3link page: the link colour in every state, the 1 px underline gradient at 60 % at rest and full on hover and focus, 80 % while pressed, 38 % and a not-allowed cursor disabled, the 1 px focus-red ring 2 px out; 12 px mono text on an 18 px line, the ink span's 2.4 px block padding and underline geometry, the ↗ box, and inline display in a paragraph. Not Firefox or WebKit; no pixel diff (the parity tool does that).",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const [id, how, expected] of CASES) {
    const link = root.locator(`#${id}`);
    if (how === "hover") await link.hover();
    if (how === "pressed") { await link.hover(); await page.mouse.down(); }
    if (how === "focus") { await focusBefore(page, link); await page.keyboard.press("Tab"); }
    await settled(link);
    expect(await lookOf(link), `${id} ${how}`).toEqual(expected);
    if (how === "pressed") await page.mouse.up();
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.activeElement?.blur());
  }
  const values = await root.locator("#external").evaluate(el => {
    const s = getComputedStyle(el);
    const ink = getComputedStyle(el.querySelector(".j3-link-ink"));
    const out = getComputedStyle(el.querySelector(".j3-link-out"));
    return {
      root: [s.display, s.fontFamily, s.fontSize, s.fontWeight, s.lineHeight, s.textDecorationLine, s.gap, s.alignItems, s.height, s.transitionProperty, s.transitionDuration],
      ink: [ink.paddingTop, ink.paddingBottom, ink.backgroundSize, ink.backgroundPosition, ink.backgroundOrigin, ink.backgroundRepeat, ink.boxDecorationBreak],
      out: [out.width, out.height, out.backgroundColor, out.maskSize, out.maskPosition, out.maskRepeat, out.transform, out.verticalAlign, out.flexShrink],
    };
  });
  expect(values).toEqual({
    root: ["flex", FONT, "12px", "400", "18px", "none", "4px 3px", "center", "18px", "--_j3-link-ink, opacity", "0.1s, 0.1s"],
    ink: ["2.4px", "2.4px", "calc(100% - 3px) 8px", "1.5px calc(50% + 11.2px)", "content-box", "no-repeat", "clone"],
    out: ["12px", "12px", LINK, "70% 70%", "0% 50%", "no-repeat", "matrix(1, 0, 0, 1, 0, -0.72)", "0.36px", "0"],
  });
  // In a paragraph the link is inline, so it wraps and every line carries its own underline.
  const inline = await root.locator("#inline").evaluate(el => ({
    display: getComputedStyle(el).display, lines: el.querySelector(".j3-link-ink").getClientRects().length,
  }));
  expect(inline).toEqual({ display: "inline", lines: 2 });
});

test("J3Link keyboard journey: Tab reaches each link in order and skips a disabled one; Enter follows it", verification({
  component: "j3link", category: "keyboard",
  states: ["focus-visible", "disabled"], variants: ["standalone", "external", "prose"],
  note: "Chromium with real key presses: Tab order from a plain button before the links to one after them, skipping the disabled link; Enter on a focused link follows it (the hash changes) and emits click once. The external links are not followed, to keep the run on one page. Not Firefox or WebKit; no screen reader.",
}), async ({ page }) => {
  const root = await fixture(page);
  await page.locator("#before").focus();
  const order = [];
  for (let step = 0; step < 10; step += 1) {
    await page.keyboard.press("Tab");
    const id = await page.evaluate(() => document.activeElement?.id);
    order.push(id);
    if (id === "after") break;
  }
  expect(order).toEqual(["default", "external", "absolute", "inline", "after"]);
  await root.locator("#inline").focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("#contrast");
  expect(await clicks(page, "inline")).toBe(1);
  await root.locator("#disabled").click({ force: true });
  expect(await clicks(page, "disabled")).toBe(0);
});

test("J3Link exposes its text as the name, a new-tab note on external links, and a disabled link as role link with aria-disabled", verification({
  component: "j3link", category: "structure",
  states: ["default", "external", "disabled"], variants: ["standalone", "prose"],
  note: "Chromium's accessibility tree through Playwright role queries and attributes: role link named by its text, external links named with \"(opens in a new tab)\", target _blank and rel noopener noreferrer, the ↗ hidden from assistive technology, and a disabled link exposed as a link with aria-disabled true and no href. No screen reader was run.",
}), async ({ page }) => {
  const root = await fixture(page);
  await expect(root.getByRole("link", { name: "Tokens reference", exact: true })).toHaveAttribute("href", "#tokens");
  await expect(root.getByRole("link", { name: "Release notes (opens in a new tab)", exact: true })).toHaveAttribute("target", "_blank");
  const absolute = root.getByRole("link", { name: "GitHub releases (opens in a new tab)", exact: true });
  await expect(absolute).toHaveAttribute("rel", "noopener noreferrer");
  await expect(absolute.locator(".j3-link-out")).toHaveAttribute("aria-hidden", "true");
  const disabled = root.getByRole("link", { name: "Archived link", exact: true });
  await expect(disabled).toHaveAttribute("aria-disabled", "true");
  await expect(disabled).not.toHaveAttribute("href");
  await expect(root.getByRole("link", { name: "colour contrast table", exact: true })).toHaveAttribute("href", "#contrast");
});

test("J3Link shows no ring after a mouse press, as v1.38", verification({
  component: "j3link", category: "appearance",
  states: ["pressed", "focus-visible"], variants: ["standalone", "prose"],
  note: "Chromium: a real mouse click focuses the link without :focus-visible, so no outline shows, while the underline stays full under :focus as v1.38's cascade draws it. Not Firefox or WebKit.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const id of ["default", "inline"]) {
    const link = root.locator(`#${id}`);
    await link.click();
    await expect(link).toBeFocused();
    expect(await link.evaluate(el => el.matches(":focus-visible")), id).toBe(false);
    await expect(link, id).toHaveCSS("outline-style", "none");
    await page.mouse.move(0, 0);
    await settled(link);
    expect((await lookOf(link)).ink, id).toBe(FULL);
  }
});

test("J3Link keeps its underline and external arrow in forced-colors mode and stops transitions under reduced motion", verification({
  component: "j3link", category: "appearance",
  states: ["default", "external"], variants: ["forced-colors", "reduced-motion"],
  note: "Chromium with emulated forcedColors active and reducedMotion reduce on standalone J3Link outside J3Provider: the ink span restores a native underline, the external arrow falls back to its stroked SVG without a mask, and reduced motion suppresses transitions. Not Firefox or WebKit.",
}), async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  const root = await fixture(page);
  const state = await root.evaluate(section => {
    const def = section.querySelector("#default");
    const ink = def.querySelector(".j3-link-ink");
    const ext = section.querySelector("#external");
    const arrow = ext.querySelector(".j3-link-out");
    const defStyle = getComputedStyle(def);
    const inkStyle = getComputedStyle(ink);
    const arrowStyle = getComputedStyle(arrow);
    return {
      transition: defStyle.transitionProperty,
      underline: inkStyle.textDecorationLine,
      arrowTag: arrow.tagName.toLowerCase(),
      arrowMask: arrowStyle.maskImage,
      arrowStroke: arrowStyle.stroke,
    };
  });
  expect(state.transition).toBe("none");
  expect(state.underline).toContain("underline");
  expect(state.arrowTag).toBe("svg");
  expect(state.arrowMask).toBe("none");
  expect(state.arrowStroke).not.toBe("none");
});

test("J3Link keeps explicit names and describes new tabs", verification({
  component: "j3link", category: "keyboard",
  states: ["external"], variants: ["aria-label", "aria-labelledby"],
  note: "Chromium accessible names and descriptions only. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  await expect(root.locator("#described-title")).toHaveAccessibleDescription("PDF (opens in a new tab)");
  await expect(root.locator("#described-aria")).toHaveAccessibleDescription("CSV (opens in a new tab)");
  await expect(root.locator("#labelled")).toHaveAccessibleName("Monthly report");
  await expect(root.locator("#labelled")).toHaveAccessibleDescription("(opens in a new tab)");
  await expect(root.locator("#referenced")).toHaveAttribute("target", "_blank");
  await expect(root.locator("#referenced")).toHaveAccessibleName("Report for May");
  await expect(root.locator("#referenced")).toHaveAccessibleDescription("PDF (opens in a new tab)");
});

test("J3Link navigation variant: no underline in any state, rose at rest, light on hover/pressed/current, focus ring kept, default unchanged", verification({
  component: "j3link", category: "appearance",
  states: ["default", "hover", "pressed", "current", "focus-visible", "disabled"], variants: ["navigation"],
  note: "Chromium (hover: hover, DPR 1) with real pointer, Tab and held mouse button on variant=\"navigation\" links: plain v5 rose (#e99499) at rest, v5 heading (#f4eeee) when hovered, pressed or aria-current=\"page\", no underline in any state, 80 % opacity while pressed, 38 % and not-allowed disabled, 1 px focus-red ring 2 px out on keyboard focus, and default J3Link retains its underline. Not Firefox or WebKit.",
}), async ({ page }) => {
  const root = await fixture(page);
  const navLook = (color, more = {}) => ({ color, ink: "none", opacity: "1", ring: null, ...more });
  const navCases = [
    ["nav-rest", "rest", navLook(ROSE)],
    ["nav-rest", "hover", navLook(HEADING)],
    ["nav-rest", "pressed", navLook(HEADING, { opacity: "0.8" })],
    ["nav-rest", "focus", navLook(ROSE, { ring })],
    ["nav-current", "rest", navLook(HEADING)],
    ["nav-current", "hover", navLook(HEADING)],
    ["nav-current", "pressed", navLook(HEADING, { opacity: "0.8" })],
    ["nav-current", "focus", navLook(HEADING, { ring })],
    ["nav-disabled", "rest", navLook(ROSE, { opacity: "0.38", cursor: "not-allowed" })],
    ["nav-disabled", "hover", navLook(ROSE, { opacity: "0.38", cursor: "not-allowed" })],
  ];
  for (const [id, how, expected] of navCases) {
    const link = root.locator(`#${id}`);
    if (how === "hover") await link.hover();
    if (how === "pressed") { await link.hover(); await page.mouse.down(); }
    if (how === "focus") { await focusBefore(page, link); await page.keyboard.press("Tab"); }
    await settled(link);
    expect(await lookOf(link), `${id} ${how}`).toEqual(expected);
    await expect(link, `${id} ${how}`).toHaveCSS("text-decoration-line", "none");
    if (how === "pressed") await page.mouse.up();
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.activeElement?.blur());
  }
  // Tab skips disabled navigation link and disabled click is ignored.
  await root.locator("#nav-icon-count").focus();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("nav-after");
  await root.locator("#nav-disabled").click({ force: true });
  expect(await clicks(page, "nav-disabled")).toBe(0);
  // Default link keeps its hairline underline.
  expect((await lookOf(root.locator("#default"))).ink).toBe(REST);
  await root.locator("#default").hover();
  await settled(root.locator("#default"));
  expect((await lookOf(root.locator("#default"))).ink).toBe(FULL);
});

test("J3Link navigation variant fits desktop, 768 and 412 viewports and scales with doubled text", verification({
  component: "j3link", category: "appearance",
  states: ["default", "current"], variants: ["navigation", "desktop", "768", "412", "doubled-text"],
  note: "Chromium across 1280x720, 768x900 and 412x915 viewports at 16 px and 32 px root font sizes: horizontal navigation row has no overflow, links stay un-underlined, font-size doubles at 32 px root, and current link stays light while resting links stay rose. Not Firefox or WebKit.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const [width, height] of [[1280, 720], [768, 900], [412, 915]]) {
    await page.setViewportSize({ width, height });
    for (const [rootFont, expectedFont] of [["16px", "12px"], ["32px", "24px"]]) {
      await page.evaluate(size => { document.documentElement.style.fontSize = size; }, rootFont);
      const metrics = await root.evaluate(() => {
        const nav = document.getElementById("nav-links");
        const rest = document.getElementById("nav-rest");
        const current = document.getElementById("nav-current");
        const links = [...nav.querySelectorAll("a.j3-link--navigation")];
        return {
          docOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          navOverflow: nav.scrollWidth > nav.clientWidth + 1,
          restColor: getComputedStyle(rest).color,
          currentColor: getComputedStyle(current).color,
          restFontSize: getComputedStyle(rest).fontSize,
          allUnunderlined: links.every(el => getComputedStyle(el.querySelector(".j3-link-ink")).backgroundImage === "none"),
          allInsideViewport: links.every(el => {
            const box = el.getBoundingClientRect();
            return box.width > 0 && box.height > 0 && box.right <= window.innerWidth + 1;
          }),
        };
      });
      expect(metrics, `${width}x${height} root=${rootFont}`).toEqual({
        docOverflow: false,
        navOverflow: false,
        restColor: ROSE,
        currentColor: HEADING,
        restFontSize: expectedFont,
        allUnunderlined: true,
        allInsideViewport: true,
      });
    }
  }
});
