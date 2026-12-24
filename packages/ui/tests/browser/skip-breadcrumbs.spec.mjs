import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38's final computed values for J3SkipLink and J3Breadcrumbs, measured in Chromium (Playwright's bundled build)
// from design/docs-site-v1.38.html at 1440 x 900 with real input (Tab, pointer): the routes #j3skiplink and
// #j3breadcrumbs, the live specimens only (A15: .state-render.hold-* copies are state simulation), getComputedStyle and
// getBoundingClientRect on the component's own parts. The parity tool (packages/ui/tests/parity/j3skiplink.mjs and
// j3breadcrumbs.mjs) compares the same parts pixel for pixel with v1.38's fonts; this harness loads no fonts, so text
// widths are not compared here. Pinned here, so a changed token or rule fails.
const V138 = {
  muted: "rgb(212, 134, 139)", // v5 muted: the trail, its separators and a plain level
  heading: "rgb(244, 238, 238)", // v5 heading: the skip link's label and the current page
  link: "rgb(247, 63, 53)", // v5 link: a level's link and its underline on hover and focus
  linkInk: "color(srgb 0.968627 0.247059 0.207843 / 0.6)", // v5 link at 60 %: a link's underline at rest
  focus: "rgb(229, 57, 53)", // v5 focus: every ring
  control: "rgb(200, 26, 26)", // v5 control: the focused skip link's border
  primary: "rgb(125, 19, 16)", // v5 primary: the focused skip link's fill
  messageOwn: "rgb(26, 9, 8)", // v5 message own: the skip link's fill before focus
  clear: "rgba(0, 0, 0, 0)",
};

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/skip-breadcrumbs.ts").then(() => undefined));
  const root = page.locator("#skip-crumbs");
  await expect(root.locator("#crumbs li").first()).toBeVisible();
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

/** A custom property's computed value as the browser resolves it on a font-family declaration. */
const fontFamily = (root, name) => root.evaluate((el, name) => {
  const probe = el.appendChild(document.createElement("i"));
  probe.style.fontFamily = `var(${name})`;
  const value = getComputedStyle(probe).fontFamily;
  probe.remove();
  return value;
}, name);

/** The computed values the tests compare, with the box relative to the given origin element (or the part's own). */
const read = (locator, pseudo = null) => locator.evaluate((el, pseudo) => {
  const style = getComputedStyle(el, pseudo);
  const box = el.getBoundingClientRect();
  return {
    width: box.width, height: box.height, display: style.display, position: style.position, top: style.top, left: style.left,
    zIndex: style.zIndex, clipPath: style.clipPath, pointerEvents: style.pointerEvents, align: style.alignItems,
    wrap: style.flexWrap, rowGap: style.rowGap, columnGap: style.columnGap, padding: style.padding, margin: style.margin,
    listStyle: style.listStyleType, border: `${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor}`,
    borders: [style.borderTopColor, style.borderRightColor, style.borderBottomColor, style.borderLeftColor],
    radius: style.borderRadius, background: style.backgroundColor, image: style.backgroundImage, color: style.color,
    fontSize: style.fontSize, lineHeight: style.lineHeight, fontWeight: style.fontWeight, fontFamily: style.fontFamily,
    decoration: style.textDecorationLine, outline: `${style.outlineWidth} ${style.outlineStyle} ${style.outlineColor}`,
    outlineStyle: style.outlineStyle, offset: style.outlineOffset, transition: style.transitionProperty,
    duration: style.transitionDuration, opacity: style.opacity, cursor: style.cursor,
    pseudoWidth: style.width, pseudoHeight: style.height,
  };
}, pseudo);

/** The underline strip v1.38 paints under a reading link: a hairline of the ink, then transparent. */
const strip = (ink, width = "1px") => `linear-gradient(${ink} 0px, ${ink} ${width}, rgba(0, 0, 0, 0) ${width})`;

test("J3SkipLink At rest: clipped out of sight and out of the pointer's way until it has focus", verification({
  component: "j3skiplink", category: "appearance",
  states: ["at-rest"], variants: ["default"],
  note: "Chromium computed style against the measured v1.38 values (inventory row 12, At rest; html:3424 and the j3-skip rules): absolute at 4 px, z-index 20, clip-path inset(50%), no pointer events, the message-own fill and 12 px bold mono on an 18 px line in a 24 px box. Text width depends on the installed mono face and is not compared. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const link = root.locator("#skip");
  await expect(link).toHaveAttribute("href", "#skip-target");
  await expect(link).toHaveText("Skip to content");
  const m = await read(link);
  expect(m).toMatchObject({
    position: "absolute", top: "4px", left: "4px", zIndex: "20", clipPath: "inset(50%)", pointerEvents: "none",
    display: "flex", align: "center", height: 24, padding: "0px 10px", border: `0px none ${V138.heading}`, radius: "0px",
    background: V138.messageOwn, color: V138.heading, fontSize: "12px", lineHeight: "18px", fontWeight: "700",
    decoration: "none", outlineStyle: "none", transition: "background-color, border-color, color", duration: "0.1s, 0.1s, 0.1s",
  });
  expect(m.fontFamily).toBe(await fontFamily(root, "--v5-type-mono"));
  expect(V138.messageOwn).toBe(await colour(root, "--color-v5-message-own"));
  expect(V138.heading).toBe(await colour(root, "--color-v5-heading"));
  // Still in the accessibility tree: clipped, never display none or visibility hidden.
  await expect(page.getByRole("link", { name: "Skip to content" })).toHaveCount(1);
});

test("J3SkipLink Focused (first Tab): the first Tab stop shows it with the control border, primary fill and the v5 ring", verification({
  component: "j3skiplink", category: "keyboard",
  states: ["focused"], variants: ["default"],
  note: "Real Tab from the top of the page in Chromium against the measured v1.38 values (inventory row 12, Focused (first Tab)): unclipped, 1 px v5 control border, v5 primary fill, the C0 focus ring (1 px solid v5 focus, 2 px outside; html:3424 wins over html:2181's 1 px offset), 24 px tall and 2 px wider than at rest. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const link = root.locator("#skip");
  const rest = await read(link);
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  await expect(link).toHaveCSS("background-color", V138.primary);
  await expect(link).toHaveCSS("border-top-color", V138.control);
  const m = await read(link);
  expect(m).toMatchObject({
    clipPath: "none", pointerEvents: "auto", display: "flex", height: 24, border: `1px solid ${V138.control}`,
    borders: Array(4).fill(V138.control), background: V138.primary, color: V138.heading,
    outline: `1px solid ${V138.focus}`, offset: "2px", fontSize: "12px", lineHeight: "18px", fontWeight: "700",
  });
  expect(m.width).toBeCloseTo(rest.width + 2, 3);
  expect(V138.primary).toBe(await colour(root, "--color-v5-primary"));
  expect(V138.control).toBe(await colour(root, "--color-v5-control"));
  expect(V138.focus).toBe(await colour(root, "--color-v5-focus"));
  // Leaving it clips it again.
  await page.keyboard.press("Tab");
  await expect(page.locator("#menu")).toBeFocused();
  await expect(link).toHaveCSS("clip-path", "inset(50%)");
});

test("J3SkipLink moves focus to its target: a target that cannot take focus gets tabindex -1 until it loses it", verification({
  component: "j3skiplink", category: "keyboard",
  states: ["focused"], variants: ["default"],
  note: "Real Tab and Enter in Chromium: the link's own navigation goes to the fragment and focus lands on the target, so the next Tab continues from there; the temporary tabindex -1 the target needed is removed when focus leaves it. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const target = root.locator("#skip-target");
  await expect(target).not.toHaveAttribute("tabindex");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(target).toBeFocused();
  await expect(target).toHaveAttribute("tabindex", "-1");
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("#skip-target");
  // The skip passed the header control: the next stop is inside the target.
  await page.keyboard.press("Tab");
  await expect(root.locator("#inside")).toBeFocused();
  await expect(target).not.toHaveAttribute("tabindex");
});

test("J3SkipLink leaves focus alone on a real click cancelled by an ancestor @click.prevent", verification({
  component: "j3skiplink", category: "keyboard",
  states: ["focused"], variants: ["default"],
  note: "Real trusted pointer click in Chromium on a focused J3SkipLink whose ancestor calls event.preventDefault(): native microtask checkpoints between the anchor listener and ancestor listener must not move focus to #skip-target or add tabindex=-1, and location.hash stays empty. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const cancelledLink = root.locator("#skip-cancelled");
  const target = root.locator("#skip-target");
  await cancelledLink.focus();
  await expect(cancelledLink).toBeFocused();
  await expect(cancelledLink).toHaveCSS("clip-path", "none");
  await expect(cancelledLink).toHaveCSS("pointer-events", "auto");
  await cancelledLink.click();
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 20)));
  await expect(page.locator("#cancelled-count")).toHaveText("1");
  await expect(cancelledLink).toBeFocused();
  await expect(target).not.toBeFocused();
  await expect(target).not.toHaveAttribute("tabindex");
  expect(await page.evaluate(() => location.hash)).toBe("");
});

test("J3SkipLink leaves focus alone on a real click cancelled by a bubbling-installed Window delegate", verification({
  component: "j3skiplink", category: "keyboard",
  states: ["focused"], variants: ["default"],
  note: "Real trusted pointer click in Chromium on a focused J3SkipLink whose ancestor installs a one-shot Window click delegate during bubbling that calls event.preventDefault(): because focus settles only in a task after click dispatch completes, the later Window delegate still prevents focus transfer to #skip-target, leaves tabindex unset, and keeps location.hash empty. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const delegatedLink = root.locator("#skip-delegated-cancelled");
  const target = root.locator("#skip-target");
  await delegatedLink.focus();
  await expect(delegatedLink).toBeFocused();
  await expect(delegatedLink).toHaveCSS("clip-path", "none");
  await expect(delegatedLink).toHaveCSS("pointer-events", "auto");
  await delegatedLink.click();
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 20)));
  await expect(page.locator("#delegated-cancelled-count")).toHaveText("1");
  await expect(delegatedLink).toBeFocused();
  await expect(target).not.toBeFocused();
  await expect(target).not.toHaveAttribute("tabindex");
  expect(await page.evaluate(() => location.hash)).toBe("");
});

test("J3Breadcrumbs Default trail: a labelled nav of an ordered list, muted 11 px mono, links in v5 link, the current page bold", verification({
  component: "j3breadcrumbs", category: "appearance",
  states: ["default-trail"], variants: ["default"],
  note: "Chromium computed style against the measured v1.38 values (inventory row 14, Default trail; the j3-crumbs rules and html:3200-3241): v5 muted 11 px / 18 px mono, a wrapping row with 4 px rows and 8 px columns on the baseline, the link in v5 link with no text decoration and the 1 px underline strip at 60 %, a plain level muted, the current page v5 heading 700, 10 px chevrons. Text widths depend on the installed mono face and are not compared. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const nav = root.locator("#crumbs");
  await expect(nav.locator("li")).toHaveCount(3);
  const m = await read(nav);
  expect(m).toMatchObject({ height: 18, color: V138.muted, fontSize: "11px", lineHeight: "18px", fontWeight: "400" });
  expect(m.fontFamily).toBe(await fontFamily(root, "--v5-type-mono"));
  expect(await read(nav.locator("ol"))).toMatchObject({
    display: "flex", wrap: "wrap", align: "baseline", rowGap: "4px", columnGap: "8px", margin: "0px", padding: "0px", listStyle: "none",
  });
  expect(await read(nav.locator("li").first())).toMatchObject({ display: "flex", columnGap: "8px" });
  expect(await read(nav.locator("a"))).toMatchObject({
    display: "flex", color: V138.link, decoration: "none", image: strip(V138.linkInk), outlineStyle: "none",
  });
  expect(await read(nav.locator(".j3-breadcrumbs-text"))).toMatchObject({ color: V138.muted, fontWeight: "400" });
  expect(await read(nav.locator("[aria-current]"))).toMatchObject({ color: V138.heading, fontWeight: "700" });
  for (const separator of await nav.locator(".j3-breadcrumbs-separator").all()) {
    expect(await read(separator)).toMatchObject({ width: 10, height: 10, color: V138.muted });
  }
  expect(V138.muted).toBe(await colour(root, "--color-v5-muted"));
  expect(V138.link).toBe(await colour(root, "--color-v5-link"));
  expect(V138.heading).toBe(await colour(root, "--color-v5-heading"));
});

test("J3Breadcrumbs Default trail structure: nav landmark, ordered list, the current page not a link, separators hidden", verification({
  component: "j3breadcrumbs", category: "structure",
  states: ["default-trail"], variants: ["default"],
  note: "Chromium accessibility tree: one navigation landmark named Breadcrumb holding an ordered list of one item per level; the last level is aria-current=page text, never a link; the chevrons are aria-hidden; a second trail takes its own landmark name; a trail that hides no level has no button. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const nav = page.getByRole("navigation", { name: "Breadcrumb", exact: true });
  await expect(nav).toHaveCount(1);
  await expect(nav).toHaveAttribute("id", "crumbs");
  await expect(nav.getByRole("list")).toHaveCount(1);
  await expect(nav.locator("ol > li")).toHaveCount(3);
  await expect(nav.getByRole("listitem")).toHaveText(["Home", "Projects", "Theme"]);
  await expect(nav.getByRole("link")).toHaveText(["Home"]);
  await expect(nav.locator("[aria-current=page]")).toHaveText("Theme");
  await expect(nav.locator("[aria-current=page]")).not.toHaveAttribute("href");
  await expect(nav.locator(".j3-breadcrumbs-separator")).toHaveCount(2);
  for (const separator of await nav.locator(".j3-breadcrumbs-separator").all()) await expect(separator).toHaveAttribute("aria-hidden", "true");
  const second = page.getByRole("navigation", { name: "Example breadcrumb", exact: true });
  await expect(second).toHaveCount(1);
  await expect(second.locator("button")).toHaveCount(0);
});

test("J3Breadcrumbs link under the pointer: the underline strip goes to full v5 link", verification({
  component: "j3breadcrumbs", category: "appearance",
  states: ["default-trail"], variants: ["default"],
  note: "A real pointer move in Chromium (a hover-capable pointer) against v1.38's measured hover (html:3221-3222): the strip's ink goes from 60 % to full v5 link, the text colour and decoration do not change. A touch screen has no hover (A25 F). No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const link = root.locator("#crumbs a");
  await link.hover();
  expect(await read(link)).toMatchObject({ color: V138.link, decoration: "none", image: strip(V138.link), outlineStyle: "none" });
});

test("J3Breadcrumbs link underline strip follows --hair at DPR 1, 1.25, 1.5, 1.75 and 2", verification({
  component: "j3breadcrumbs", category: "appearance",
  states: ["default-trail"], variants: ["default"],
  note: "Chromium deviceScaleFactor emulation at DPR 1, 1.25, 1.5, 1.75 and 2 against A29's --hair steps (1px, 0.8px, 0.666667px, 0.571429px, 0.5px): verifies the breadcrumb link underline strip's linear-gradient stops match --hair at every DPR and track a local --hair override directly. No manual screen reader claim.",
}), async ({ browser, baseURL }) => {
  const steps = [
    [1, "1px", "1px"],
    [1.25, "calc(1px / 1.25)", "0.8px"],
    [1.5, "calc(1px / 1.5)", "0.666667px"],
    [1.75, "calc(1px / 1.75)", "0.571429px"],
    [2, "calc(1px / 2)", "0.5px"],
  ];
  for (const [dpr, hairToken, stopPx] of steps) {
    const context = await browser.newContext({ baseURL, deviceScaleFactor: dpr, viewport: { width: 1280, height: 800 } });
    try {
      const page = await context.newPage();
      const root = await fixture(page);
      const link = root.locator("#crumbs a");
      const resolvedHair = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--hair").trim());
      expect(resolvedHair, `DPR ${dpr} --hair`).toBe(hairToken);
      expect((await read(link)).image, `DPR ${dpr} strip`).toBe(strip(V138.linkInk, stopPx));
    } finally {
      await context.close();
    }
  }
  const context = await browser.newContext({ baseURL, deviceScaleFactor: 1, viewport: { width: 1280, height: 800 } });
  try {
    const page = await context.newPage();
    const root = await fixture(page);
    await root.locator("#crumbs").evaluate(el => el.style.setProperty("--hair", "0.75px"));
    expect((await read(root.locator("#crumbs a"))).image, "local --hair override").toBe(strip(V138.linkInk, "0.75px"));
  } finally {
    await context.close();
  }
});

test("J3Breadcrumbs Focused link: Tab draws the C0 link ring and the full underline", verification({
  component: "j3breadcrumbs", category: "keyboard",
  states: ["focused-link"], variants: ["default"],
  note: "Real Tab in Chromium against the measured v1.38 values (inventory row 14, Focused link): 1 px solid v5 focus, 2 px outside, no fill, the strip at full v5 link. Selecting a level reports it. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  await root.locator("#inside").focus();
  await page.keyboard.press("Tab");
  const link = root.locator("#crumbs a");
  await expect(link).toBeFocused();
  expect(await read(link)).toMatchObject({
    outline: `1px solid ${V138.focus}`, offset: "2px", background: V138.clear, color: V138.link, image: strip(V138.link),
  });
  // The next stop is the second trail's first link: the plain level and the current page take no focus.
  await page.keyboard.press("Tab");
  await expect(root.locator("#crumbs-linked a").first()).toBeFocused();
  await root.locator("#crumbs a").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#picked")).toHaveText(JSON.stringify({ label: "Home", href: "#home" }));
});

test("J3Breadcrumbs link keeps a LinkText underline under the pointer and on focus in forced colours", verification({
  component: "j3breadcrumbs", category: "appearance",
  states: ["default-trail", "focused-link"], variants: ["forced-colours"],
  note: "Chromium forcedColors: active emulation with a real pointer and real focus: the link has a real underline in the system LinkText at rest, on hover and on focus, because forced colours drop the gradient strip. No Windows High Contrast run.",
}), async ({ page }) => {
  const root = await fixture(page);
  await page.emulateMedia({ forcedColors: "active" });
  const system = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.cssText = "color: LinkText; forced-color-adjust: none";
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  });
  expect(system, "LinkText differs from v5 link").not.toBe(V138.link);
  const link = root.locator("#crumbs a");
  const underline = () => link.evaluate(el => {
    const { textDecorationLine: line, textDecorationColor: color, backgroundImage: image } = getComputedStyle(el);
    return { line, color, image };
  });
  const expected = { line: "underline", color: system, image: "none" };
  expect(await underline(), "at rest").toEqual(expected);
  await link.hover();
  expect(await underline(), "hover").toEqual(expected);
  await page.mouse.move(0, 0);
  await link.focus();
  expect(await underline(), "focus").toEqual(expected);
});

test("J3Breadcrumbs External link: renders inline arrow with link-icon gap, shortens underline before the arrow, and keeps accessible suffix", verification({
  component: "j3breadcrumbs", category: "appearance",
  states: ["default-trail"], variants: ["external-link"],
  note: "Chromium computed style and accessibility tree against SPEC link.icons (625-634) and v1.38 html:3230-3255: external breadcrumb links render an inline aria-hidden 1em arrow SVG with --v5-size-link-icon-gap (0.25em), shorten the underline strip by 1em + 0.25em so it stops before the arrow, and expose '(opens in a new tab)' in the accessible name. Internal links carry neither arrow nor shortening. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const nav = root.locator("#crumbs-external");
  const internal = nav.locator('a[href="#home"]');
  const external = nav.locator("a.j3-breadcrumbs-link--external");
  await expect(internal.locator(".j3-breadcrumbs-out")).toHaveCount(0);
  await expect(nav.getByRole("link", { name: "Docs (opens in a new tab)", exact: true })).toHaveCount(1);

  const arrow = external.locator("svg.j3-breadcrumbs-out");
  await expect(arrow).toHaveCount(1);
  await expect(arrow).toHaveAttribute("aria-hidden", "true");
  const metrics = await external.evaluate((el) => {
    const style = getComputedStyle(el);
    const svg = el.querySelector("svg.j3-breadcrumbs-out");
    const svgStyle = svg ? getComputedStyle(svg) : null;
    const box = el.getBoundingClientRect();
    const svgBox = svg ? svg.getBoundingClientRect() : null;
    return {
      columnGap: parseFloat(style.columnGap),
      fontSize: parseFloat(style.fontSize),
      bgSize: style.backgroundSize,
      width: box.width,
      svgWidth: svgBox?.width ?? 0,
      svgHeight: svgBox?.height ?? 0,
      svgPointerEvents: svgStyle?.pointerEvents ?? "",
      svgMask: svgStyle?.maskImage ?? "",
    };
  });
  expect(metrics.fontSize).toBe(11);
  expect(metrics.columnGap).toBeCloseTo(11 * 0.25, 3);
  expect(metrics.svgWidth).toBeCloseTo(11, 2);
  expect(metrics.svgHeight).toBeCloseTo(11, 2);
  expect(metrics.svgPointerEvents).toBe("none");
  expect(metrics.svgMask).toContain("data:image/svg+xml");
  // Computed background-size shrinks the underline by 1em + 0.25em (external end) plus the 0.25em inset.
  expect(metrics.bgSize).toBe(`calc(100% - ${11 * 1.5}px) 8px`);

  const internalBg = await internal.evaluate((el) => getComputedStyle(el).backgroundSize);
  expect(internalBg).toBe(`calc(100% - ${11 * 0.25}px) 8px`);
});

test("J3Breadcrumbs Collapsed levels: one … button opens a menu of them by keyboard and by pointer", verification({
  component: "j3breadcrumbs", category: "keyboard",
  states: ["collapsed"], variants: ["default"],
  note: "Real keys and a real pointer in Chromium on v1.38's Examples trail (Theme, two hidden levels, Forms, J3TimePicker): the button is a tab stop between its neighbours; Enter opens the menu, Down moves, Enter follows and reports the level, Escape closes and returns to the button. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const nav = root.locator("#crumbs-deep");
  const button = nav.getByRole("button", { name: "Show 2 hidden levels" });
  await nav.getByRole("link", { name: "Theme" }).focus();
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(nav.getByRole("link", { name: "Forms" })).toBeFocused();
  await button.focus();
  await page.keyboard.press("ArrowDown");
  const rows = nav.getByRole("menuitem");
  await expect(rows).toHaveText(["Components", "Navigation"]);
  await expect(rows.first()).toBeFocused();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(nav.getByRole("menu")).toHaveCount(0);
  await expect(button).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(rows.first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(rows.nth(1)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#picked")).toHaveText(JSON.stringify({ label: "Navigation", href: "#gallery-shell" }));
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("#gallery-shell");
  await button.click();
  await rows.first().click();
  await expect(page.locator("#picked")).toHaveText(JSON.stringify({ label: "Components", href: "#components" }));
  await expect(nav.getByRole("menu")).toHaveCount(0);
});

test("J3Breadcrumbs Collapsed levels: a 24 px button without a frame, on one line at a narrow width", verification({
  component: "j3breadcrumbs", category: "appearance",
  states: ["collapsed"], variants: ["default", "narrow"],
  note: "Chromium computed style against v1.38 (html:3833-3848) in a 359 px box: the button is 24 px square with no border and v5 icon dots, on the v5 selected fill under the pointer and while open; the levels are centred on one line. The menu keeps its whole frame, 2 px below the button (nav.breadcrumbs-menus, field.pickers). A long trail that hides no level still wraps. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const nav = root.locator("#crumbs-deep");
  const button = nav.getByRole("button");
  const text = await colour(root, "--color-v5-text");
  const selected = await colour(root, "--color-v5-selected");
  expect(await read(button)).toMatchObject({ width: 24, height: 24, padding: "0px", background: V138.clear, color: text });
  await expect(button).toHaveCSS("border-top-width", "0px");
  await expect(button.locator("svg")).toHaveCSS("color", await colour(root, "--color-v5-icon"));
  expect(await read(nav)).toMatchObject({ height: 24 });
  await expect(nav.locator("ol")).toHaveCSS("align-items", "center");
  await button.hover();
  await expect(button).toHaveCSS("background-color", selected);
  await expect(button).toHaveCSS("color", V138.heading);
  await button.click();
  await page.mouse.move(0, 0);
  await expect(button).toHaveCSS("background-color", selected);
  const panel = nav.locator(".j3-popover-panel");
  await expect(panel).toBeVisible();
  // Measured at rest: the panel slides in as it opens.
  await panel.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
  const [at, below] = [await button.boundingBox(), await panel.boundingBox()];
  expect(below.y - (at.y + at.height)).toBeCloseTo(2, 0);
  expect(below.x).toBeCloseTo(at.x, 0);
  expect(new Set((await read(panel)).borders).size).toBe(1);
  const long = root.locator("#crumbs-long");
  await expect(long.getByRole("button")).toHaveCount(0);
  expect((await read(long)).height).toBeGreaterThan(24);
});

test("J3SkipLink and J3Breadcrumbs pass axe, at rest and with the skip link focused", verification({
  component: "j3breadcrumbs", category: "axe",
  states: ["default-trail", "at-rest", "focused", "menu-open"], variants: ["default"],
  note: "Automated axe-core WCAG scan in Chromium of the skip link (at rest, then focused) and the trails, then with a … menu open (landmark name, list structure, link names, contrast). Does not prove manual keyboard or screen-reader conformance.",
}), async ({ page }) => {
  await fixture(page);
  expect((await new AxeBuilder({ page }).include("#skip-crumbs").analyze()).violations).toEqual([]);
  await page.keyboard.press("Tab");
  await expect(page.locator("#skip")).toHaveCSS("background-color", V138.primary);
  expect((await new AxeBuilder({ page }).include("#skip-crumbs").analyze()).violations).toEqual([]);
  const deep = page.locator("#crumbs-deep");
  await deep.getByRole("button").click();
  const panel = deep.locator(".j3-popover-panel");
  await expect(panel).toBeVisible();
  await panel.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
  expect((await new AxeBuilder({ page }).include("#skip-crumbs").analyze()).violations).toEqual([]);
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 412, height: 915 } });

  test("J3Breadcrumbs shows the parent visually with 24 px reach, keeps aria-current=page in the landmark, and rings on keyboard focus", verification({
    component: "j3breadcrumbs", category: "appearance",
    states: ["default-trail", "focused-link"], variants: ["default"],
    note: "Chromium with touch emulation (pointer: coarse) against the measured v1.38 touch values (navigation.js:322 isPhone; html:5364-5381): visually only the parent level renders (as a muted 11.5 px button on the 18 px line when it has no link, or as a link), each with a transparent 24 px minimum target, while the current page stays in the landmark visually hidden (clip-path inset(50%)) with aria-current=page without changing the nav's 18 px box. Real keyboard Tab focuses both the parent button and parent link with the 1 px solid v5 focus ring at 2 px offset, and axe passes. No manual screen reader claim.",
  }), async ({ page }) => {
    const root = await fixture(page);
    const nav = root.locator("#crumbs");
    await expect(nav.locator("li")).toHaveCount(2);
    expect((await read(nav)).height).toBe(18);
    const parent = nav.getByRole("button", { name: "Projects" });
    expect(await read(parent)).toMatchObject({
      height: 18, color: V138.muted, fontSize: "11.5px", lineHeight: "18px", fontWeight: "400", padding: "0px",
      border: `0px none ${V138.muted}`, background: V138.clear, cursor: "pointer",
    });
    const reach = await read(parent, "::after");
    expect(reach).toMatchObject({ position: "absolute", pseudoHeight: "24px", background: V138.clear });
    expect(parseFloat(reach.pseudoWidth)).toBeCloseTo((await read(parent)).width, 3);
    // Current page stays in the landmark for assistive technology, clipped out of sight.
    const hiddenItem = nav.locator("li.j3-breadcrumbs-sr-only");
    await expect(hiddenItem).toHaveCount(1);
    await expect(hiddenItem.locator('[aria-current="page"]')).toHaveText("Theme");
    expect(await read(hiddenItem)).toMatchObject({ position: "absolute", clipPath: "inset(50%)", pointerEvents: "none" });

    const linked = root.locator("#crumbs-linked");
    await expect(linked.locator("li")).toHaveCount(2);
    expect((await read(linked)).height).toBe(18);
    const parentLink = linked.getByRole("link", { name: "Forms" });
    await expect(parentLink).toHaveCount(1);
    await expect(linked.locator('[aria-current="page"]')).toHaveText("J3TimePicker");
    expect(await read(parentLink, "::after")).toMatchObject({ position: "absolute", pseudoHeight: "24px" });

    // External parent link keeps its inline arrow, accessible suffix, AND 24 px ::after touch reach without collision.
    const ext = root.locator("#crumbs-external");
    const extParent = ext.getByRole("link", { name: "Docs (opens in a new tab)", exact: true });
    await expect(extParent).toHaveCount(1);
    await expect(extParent.locator("svg.j3-breadcrumbs-out")).toHaveCount(1);
    expect(await read(extParent, "::after")).toMatchObject({ position: "absolute", pseudoHeight: "24px" });

    // Hardware keyboard focus ring on both the coarse-pointer parent button and parent link (focus table).
    await root.locator("#inside").focus();
    await page.keyboard.press("Tab");
    await expect(parent).toBeFocused();
    expect(await read(parent)).toMatchObject({ outline: `1px solid ${V138.focus}`, offset: "2px" });
    await page.keyboard.press("Tab");
    await expect(parentLink).toBeFocused();
    expect(await read(parentLink)).toMatchObject({ outline: `1px solid ${V138.focus}`, offset: "2px", image: strip(V138.link) });

    await parent.tap();
    await expect(page.locator("#picked")).toHaveText(JSON.stringify({ label: "Projects" }));
    expect((await new AxeBuilder({ page }).include("#skip-crumbs").analyze()).violations).toEqual([]);
  });
});
