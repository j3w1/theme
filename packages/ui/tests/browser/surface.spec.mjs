import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// The v1.38 final cascade, measured by hand in Chromium on docs-site-v1.38.html (sha256 84219155…) at 1440 px and
// 412 px, DPR 1, on #j3panel and #j3card, read from components outside the A15 docs containers where the page has
// them (.case-example) and the clickable card's real :hover and keyboard focus. Pinned so a changed token fails.
const V138 = {
  canvas: "rgb(0, 0, 0)", // panel and card background (color.v5.canvas, color.v5.surface)
  line: "rgb(72, 43, 43)", // panel border and footer rule, #482b2b (color.v5.line)
  control: "rgb(200, 26, 26)", // card resting frame, #c81a1a (color.v5.control, ruling 2)
  hover: "rgb(13, 7, 7)", // link card hover fill, #0d0707 (color.v5.hover)
  edge: "rgb(152, 111, 114)", // link card hover border, #986f72 (color.v5.edge, docs.css:500)
  focus: "rgb(229, 57, 53)", // keyboard ring, #e53935 (color.v5.focus)
  padding: "12px", compactPadding: "8px", gap: "8px", border: "1px",
};

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/surface.ts").then(() => undefined));
  await page.waitForFunction(() => window.surfacesReady === true);
  return page.locator("#surfaces");
};

const frame = async (locator, { border, background, padding = V138.padding }) => {
  await expect(locator).toHaveCSS("display", "grid");
  await expect(locator).toHaveCSS("row-gap", V138.gap);
  await expect(locator).toHaveCSS("align-content", "start");
  for (const side of ["top", "right", "bottom", "left"]) {
    await expect(locator).toHaveCSS(`border-${side}-width`, V138.border);
    await expect(locator).toHaveCSS(`border-${side}-style`, "solid");
    await expect(locator).toHaveCSS(`border-${side}-color`, border);
    await expect(locator).toHaveCSS(`padding-${side}`, padding);
  }
  await expect(locator).toHaveCSS("background-color", background);
  await expect(locator).toHaveCSS("border-radius", "0px");
  await expect(locator).toHaveCSS("box-shadow", "none");
  await expect(locator).toHaveCSS("min-width", "0px");
  await expect(locator).toHaveCSS("max-width", "100%");
  expect(await locator.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
};

const footer = async locator => {
  await expect(locator).toHaveCSS("display", "flex");
  // flex-end, as Chromium 159 serialises it; the v1.38 footer measures the same "flow-end".
  await expect(locator).toHaveCSS("justify-content", "flow-end");
  await expect(locator).toHaveCSS("align-items", "center");
  await expect(locator).toHaveCSS("column-gap", V138.gap);
  await expect(locator).toHaveCSS("border-top", `1px solid ${V138.line}`);
  await expect(locator).toHaveCSS("padding-top", V138.gap);
  await expect(locator).toHaveCSS("padding-bottom", "0px");
};

const ring = locator => locator.evaluate(el => {
  const style = getComputedStyle(el);
  return { visible: el.matches(":focus-visible"), style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor, offset: style.outlineOffset };
});

test("panel default: the v1.38 frame on approved v5 roles, compact padding and the footer row", verification({
  component: "j3panel", category: "appearance",
  states: ["default"], variants: ["default", "compact", "footer", "nested"],
  note: "Chromium computed style at desktop 1280 px and narrow 360 px against the v1.38 final cascade measured by hand (no parity tool): 1 px #482b2b border, #000 fill, 12 px padding (8 px compact), 8 px gap, square, no shadow; footer flex end, 8 px gap and top padding, 1 px #482b2b rule. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  await frame(root.locator("#panel"), { border: V138.line, background: V138.canvas });
  await frame(root.locator("#panel-compact"), { border: V138.line, background: V138.canvas, padding: V138.compactPadding });
  await footer(root.locator("#panel > footer"));
  const nested = root.locator("#card-in-panel");
  await expect(nested).toHaveCSS("border-top-width", "0px");
  await expect(nested).toHaveCSS("padding-top", "0px");
  await expect(nested).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});

test("panel content with a height scrolls through v-j3-scroll and remembers its place only with a scrollKey", verification({
  component: "j3panel", category: "structure",
  states: ["default"], variants: ["height", "scroll-key", "no-scroll-key"],
  note: "Chromium, real component: both panels are 120 px tall over 40 lines; the native bar is hidden once v-j3-scroll mounts and its overlay is the content's next sibling. Both are scrolled to 200 and the page reloaded: only the panel with scrollKey surface-log returns to 200 (A8).",
}), async ({ page }) => {
  let root = await fixture(page);
  for (const id of ["panel-keyed", "panel-unkeyed"]) {
    const body = root.locator(`#${id} > .j3-panel-body`);
    await expect(body).toHaveCSS("height", "120px");
    await expect(body).toHaveCSS("overflow-y", "auto");
    await expect(body).toHaveClass(/\bj3-scroll\b/);
    await expect(body).toHaveCSS("scrollbar-width", "none");
    await expect(body).toHaveAttribute("role", "region");
    expect(await body.evaluate(el => el.nextElementSibling?.className)).toBe("j3-scroll-overlay");
    expect(await body.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
    await body.evaluate(el => { el.scrollTop = 200; });
  }
  await expect.poll(() => page.evaluate(() => history.state?.["j3:scroll:surface-log"]?.top)).toBe(200);
  await page.reload();
  await page.evaluate(() => import("/tests/browser/surface.ts").then(() => undefined));
  await page.waitForFunction(() => window.surfacesReady === true);
  root = page.locator("#surfaces");
  await expect.poll(() => root.locator("#panel-keyed > .j3-panel-body").evaluate(el => el.scrollTop)).toBe(200);
  await page.waitForTimeout(300);
  expect(await root.locator("#panel-unkeyed > .j3-panel-body").evaluate(el => el.scrollTop)).toBe(0);
});

test("panel content without JavaScript keeps the browser's own bar until the directive mounts", verification({
  component: "j3panel", category: "enhancements",
  states: ["default"], variants: ["no-js", "hydrated"],
  note: "Chromium: the same server-rendered panel (renderToString in the page), one copy never hydrated as a page without JavaScript sees it and one hydrated. Only the hydrated copy hides the native bar (A7).",
}), async ({ page }) => {
  await fixture(page);
  const plain = page.locator("#ssr-plain .j3-panel-body");
  const hydrated = page.locator("#ssr-hydrated .j3-panel-body");
  await expect(plain).toHaveCSS("overflow-y", "auto");
  await expect(plain).not.toHaveClass(/\bj3-scroll\b/);
  await expect(plain).toHaveCSS("scrollbar-width", "auto");
  expect(await page.locator("#ssr-plain .j3-scroll-overlay").count()).toBe(0);
  await expect(hydrated).toHaveClass(/\bj3-scroll\b/);
  await expect(hydrated).toHaveCSS("scrollbar-width", "none");
  expect(await page.locator("#ssr-hydrated .j3-scroll-overlay").count()).toBe(1);
});

test("card static and loading: the 1 px control-red frame at rest, no hover, and loading marked busy", verification({
  component: "j3card", category: "appearance",
  states: ["static", "loading"], variants: ["default", "compact", "footer"],
  note: "Chromium computed style at desktop 1280 px and narrow 360 px against the measured v1.38 cascade: 1 px #c81a1a frame (ruling 2), #000 fill, 12 px padding (8 px compact), 8 px gap. The pointer over a static card changes nothing. Loading checks aria-busy and the frame here; the skeleton has its own tests below. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const card = root.locator("#card-static");
  await frame(card, { border: V138.control, background: V138.canvas });
  await frame(root.locator("#card-compact"), { border: V138.control, background: V138.canvas, padding: V138.compactPadding });
  await footer(root.locator("#card-static > footer"));
  await expect(card).toHaveJSProperty("tagName", "SECTION");
  await card.hover();
  await expect(card).toHaveCSS("background-color", V138.canvas);
  await expect(card).toHaveCSS("border-top-color", V138.control);
  await expect(card).toHaveCSS("cursor", "auto");
  const loading = root.locator("#card-loading");
  await expect(loading).toHaveAttribute("aria-busy", "true");
  await frame(loading, { border: V138.control, background: V138.canvas });
  await expect(card).not.toHaveAttribute("aria-busy", /.*/);
});

test("card clickable: hover lifts to #0d0707 with the edge border, keyboard focus draws the 1 px ring 2 px outside", verification({
  component: "j3card", category: "keyboard",
  states: ["clickable-hover", "clickable-focus"], variants: ["link"],
  note: "Chromium, real pointer and Tab: the link card rests on the control-red frame, hovers to #0d0707 with a #986f72 border (v1.38 docs.css:500, the measured cascade) and a pointer cursor; Tab focus shows 1 px solid #e53935 at 2 px offset (C0 focus table), a mouse press shows none; Enter follows the link. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const card = root.locator("#card-link");
  await expect(card).toHaveJSProperty("tagName", "A");
  await expect(card).toHaveAttribute("href", "#shipments");
  await frame(card, { border: V138.control, background: V138.canvas });
  await expect(card).toHaveCSS("text-decoration-line", "none");
  await card.hover();
  await expect(card).toHaveCSS("background-color", V138.canvas);
  await expect(card).toHaveCSS("border-top-color", V138.edge);
  await expect(card).toHaveCSS("cursor", "pointer");
  await page.mouse.move(0, 0);
  await expect(card).toHaveCSS("background-color", V138.canvas);
  await expect(card).toHaveCSS("border-top-color", V138.control);
  await card.click();
  expect(await ring(card)).toMatchObject({ visible: false, style: "none" });
  await page.evaluate(() => { history.replaceState(null, "", location.pathname); document.activeElement?.blur(); });
  // Start the sequential focus just before the card, so the next Tab lands on it.
  await card.evaluate(el => {
    const anchor = el.parentElement.insertBefore(document.createElement("span"), el);
    anchor.tabIndex = -1;
    anchor.focus();
  });
  await page.keyboard.press("Tab");
  expect(await card.evaluate(el => el === document.activeElement)).toBe(true);
  expect(await ring(card)).toEqual({ visible: true, style: "solid", width: "1px", color: V138.focus, offset: "2px" });
  await page.keyboard.press("Enter");
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("#shipments");
});

// v1.38's panel() draws its header as J3PageHeader at level 2 (layout.js), so a titled panel or card carries the level 2
// title line (.j3-page-head:has(>div>h2)::after, D-058): 1 px at bottom 0 across the header, one device pixel from
// 2 dppx, measured on #j3card and #j3panel (header padding-bottom 8 px, line rgb(125, 19, 16)).
const TITLE_LINE = "rgb(125, 19, 16)"; // v5 title line
const titleLine = locator => locator.evaluate(el => {
  const after = getComputedStyle(el, "::after");
  return {
    content: after.content, position: after.position, bottom: after.bottom, left: after.left, right: after.right, height: after.height,
    width: after.width, background: after.backgroundColor, transform: after.transform, pad: getComputedStyle(el).paddingBottom,
    header: `${el.getBoundingClientRect().width}px`,
  };
});

for (const dpr of [1, 2]) {
  test.describe(`surfaces at device pixel ratio ${dpr}`, () => {
    test.use({ deviceScaleFactor: dpr });

    test(`panel and card titles draw J3PageHeader level 2 with its one-device-pixel title line (${dpr} dppx)`, verification({
      component: "j3card", category: "appearance",
      states: ["static", "clickable-hover", "loading", "default"], variants: ["title", "description", "actions"],
      note: `Chromium computed style at device scale factor ${dpr}: a panel and a card with title get v1.38's level 2 header (h2 title, description, actions) whose ::after is a 1 px absolute bar at bottom 0 across the header in the v5 title-line colour, scaled by 0.5 at 2 dppx, 8 px under the header text; the J3Panel side is the same header. No manual display claim.`,
    }), async ({ page }) => {
      const root = await fixture(page);
      expect(await page.evaluate(() => devicePixelRatio)).toBe(dpr);
      for (const id of ["panel-titled", "card-titled", "card-titled-link", "card-skeleton"]) {
        const header = root.locator(`#${id} > header.j3-page-header`);
        await expect(header.locator("h2.j3-page-header-title")).toHaveCount(1);
        const line = await titleLine(header);
        expect(line, id).toEqual({
          content: '""', position: "absolute", bottom: "0px", left: "0px", right: "0px", height: "1px", width: line.header,
          background: TITLE_LINE, transform: dpr === 2 ? "matrix(1, 0, 0, 0.5, 0, 0)" : "none", pad: "8px", header: line.header,
        });
      }
      await expect(root.locator("#panel-titled small.j3-page-header-description")).toHaveText("2 rows");
      await expect(root.locator("#card-titled small.j3-page-header-description")).toHaveCSS("color", "rgb(166, 106, 110)");
      await expect(root.locator("#panel-titled .j3-page-header-actions > button")).toHaveText("Refresh");
      // A header slot draws no J3PageHeader, so no title line.
      expect(await root.locator("#panel > header").count()).toBe(0);
    });
  });
}

// v1.38's J3Card loading (the Delivery card on #j3card, docs-site-v1.38.html, foundations.css:766-803, measured):
// three 10 px pills at 86, 100 and 67 % with a 7 px gap, base #160b0b, one 40 % soft band peaking at #241414 that all
// lines share (container query units), a 2 s linear infinite cycle whose sweep takes the first 80 % (1.6 s).
const SKELETON = "rgb(22, 11, 11)"; // v5 skeleton (D-057)
const BAND = "linear-gradient(90deg, rgb(22, 11, 11) 0%, rgb(36, 20, 20) 50%, rgb(22, 11, 11) 100%)"; // peak: v5 track
const pills = locator => locator.evaluate(el => [...el.children].map(line => {
  const style = getComputedStyle(line);
  return {
    width: +(line.getBoundingClientRect().width / el.getBoundingClientRect().width * 100).toFixed(2),
    height: style.height, radius: style.borderTopLeftRadius, color: style.backgroundColor, image: style.backgroundImage,
    size: style.backgroundSize, repeat: style.backgroundRepeat, x: style.backgroundPositionX, top: line.getBoundingClientRect().top,
  };
}));

test("card loading: v1.38's three synchronized skeleton lines via J3Skeleton on the v5 skeleton and track roles, busy, never for empty content", verification({
  component: "j3card", category: "appearance",
  states: ["loading"], variants: ["title", "actions", "empty"],
  note: "Chromium computed style and two samples 400 ms apart at 1280 px: J3Skeleton renders three pills 86/100/67 % wide, 10 px tall, 999px radius, 7 px apart, base #160b0b with one 40 % band to #241414, the same band position on every line, moving; animation 2 s linear infinite. aria-busy on the card, the skeleton a status named Loading (role and accessible name, as v1.38's J3Skeleton), the content replaced; an empty card without loading draws none. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const card = root.locator("#card-skeleton");
  await expect(card).toHaveAttribute("aria-busy", "true");
  await expect(card).not.toContainText("Delivered");
  const skeleton = card.locator(":scope > .j3-skeleton");
  const lines = skeleton.locator(":scope > .j3-skeleton-lines");
  // Delegates to J3Skeleton: the loading state is announced as a status named Loading.
  await expect(skeleton).toHaveAttribute("data-j3-cmp", "J3Skeleton");
  await expect(skeleton).toHaveAttribute("role", "status");
  await expect(skeleton).toHaveAccessibleName("Loading");
  await expect(skeleton).not.toHaveAttribute("aria-hidden", /.*/);
  await expect(card.getByRole("status", { name: "Loading" })).toHaveCount(1);
  expect((await skeleton.ariaSnapshot()).trim()).toBe('- status "Loading"');
  await expect(skeleton).toHaveCSS("display", "flex");
  await expect(skeleton).toHaveCSS("min-width", "96px");
  await expect(skeleton).toHaveCSS("container-type", "inline-size");
  await expect(skeleton).toHaveCSS("animation-duration", "2s");
  await expect(skeleton).toHaveCSS("animation-timing-function", "linear");
  await expect(skeleton).toHaveCSS("animation-iteration-count", "infinite");
  await expect(lines).toHaveCSS("display", "grid");
  await expect(lines).toHaveCSS("row-gap", "7px");
  const width = await skeleton.evaluate(el => el.getBoundingClientRect().width);
  const first = await pills(lines);
  expect(first.map(line => line.width)).toEqual([86, 100, 67]);
  for (const line of first) {
    expect(line).toMatchObject({ height: "10px", radius: "999px", color: SKELETON, image: BAND, repeat: "no-repeat", size: `${+(width * 0.4).toFixed(2)}px 100%` });
    expect(line.x).toBe(first[0].x);
  }
  expect(first[1].top - first[0].top).toBe(17);
  expect(first[2].top - first[1].top).toBe(17);
  await page.waitForTimeout(400);
  const later = await pills(lines);
  expect(new Set(later.map(line => line.x)).size).toBe(1);
  expect(later[0].x).not.toBe(first[0].x);
  const empty = root.locator("#card-empty");
  await expect(empty.locator(".j3-skeleton")).toHaveCount(0);
  await expect(empty).not.toHaveAttribute("aria-busy", /.*/);
});

test("card loading under reduced motion draws the static skeleton base, with no sweep", verification({
  component: "j3card", category: "motion",
  states: ["loading"], variants: ["prefers-reduced-motion", "provider-reduce"],
  note: "Chromium with prefers-reduced-motion: reduce emulated, and a J3Provider with motion reduce without it: the skeleton has no animation and every line is the plain #160b0b base with no band image, as v1.38 under reduced motion.",
}), async ({ page }) => {
  let root = await fixture(page);
  const still = async locator => {
    await expect(locator).toHaveCSS("animation-name", "none");
    for (const line of await pills(locator.locator(":scope > .j3-skeleton-lines"))) expect(line).toMatchObject({ color: SKELETON, image: "none", height: "10px" });
  };
  await still(root.locator("#card-skeleton-reduce > .j3-skeleton"));
  await page.emulateMedia({ reducedMotion: "reduce" });
  root = page.locator("#surfaces");
  await still(root.locator("#card-skeleton > .j3-skeleton"));
});

test("card text is v1.38's 13 px on 18 px in rem and follows the reader's text size; skeleton heights stay px", verification({
  component: "j3card", category: "reflow",
  states: ["static", "loading"], variants: ["16px", "32px"],
  note: "Chromium computed style with the root font size at the 16 px default and at 32 px (D-056): the card's own text is 13/18 px at 16 px and 26/36 px at 32 px (the v1.38 pin block, html:777: 1rem on 1.384615rem of v1.38's 13 px root); the skeleton pills stay 10 px tall and 7 px apart, and the 12 px padding and 1 px border stay px.",
}), async ({ page }) => {
  const root = await fixture(page);
  const card = root.locator("#card-titled");
  for (const [scale, size, leading] of [[16, "13px", "18px"], [32, "26px", "36px"]]) {
    await page.evaluate(px => { document.documentElement.style.fontSize = `${px}px`; }, scale);
    await expect(card, `font-size at ${scale}`).toHaveCSS("font-size", size);
    await expect(card, `line-height at ${scale}`).toHaveCSS("line-height", leading);
    await expect(card).toHaveCSS("font-weight", "400");
    await expect(card).toHaveCSS("color", "rgb(233, 148, 153)");
    await expect(card).toHaveCSS("padding-top", "12px");
    await expect(card).toHaveCSS("border-top-width", "1px");
    const lines = root.locator("#card-skeleton > .j3-skeleton > .j3-skeleton-lines");
    await expect(lines).toHaveCSS("row-gap", "7px");
    for (const line of await pills(lines)) expect(line.height).toBe("10px");
  }
});

// The link card's lift sits in @media (hover: hover): a desktop pointer draws it; under touch emulation (hover: none)
// neither a tap nor a pointer move over the card does, so a tapped card never keeps a stuck hover fill.
for (const touch of [false, true]) {
  test.describe(touch ? "link card under touch emulation" : "link card with a desktop pointer", () => {
    if (touch) test.use({ hasTouch: true, isMobile: true });

    test(`card clickable: the hover lift ${touch ? "is absent without hover (hover: none)" : "draws with hover (hover: hover)"}`, verification({
      component: "j3card", category: "appearance",
      states: ["clickable", "clickable-hover"], variants: ["link", touch ? "touch" : "desktop"],
      note: touch
        ? "Chromium mobile emulation (hasTouch, isMobile) so hover: none matches: a real tap and a real pointer move over the link card leave it at rest, #000 fill and #c81a1a frame. Not a real device."
        : "Chromium desktop (hover: hover): a real pointer over the link card lifts it to #0d0707 with the #986f72 edge border, and moving away returns it to rest.",
    }), async ({ page }) => {
      const root = await fixture(page);
      expect(await page.evaluate(() => matchMedia("(hover: hover)").matches)).toBe(!touch);
      const card = root.locator("#card-titled-link");
      await card.scrollIntoViewIfNeeded();
      await expect(card).toHaveCSS("background-color", V138.canvas);
      await expect(card).toHaveCSS("border-top-color", V138.control);
      await card.hover();
      await expect(card).toHaveCSS("background-color", V138.canvas);
      await expect(card).toHaveCSS("border-top-color", touch ? V138.control : V138.edge);
      if (touch) {
        await card.tap();
        await expect.poll(() => page.evaluate(() => location.hash)).toBe("#components");
        await expect(card).toHaveCSS("background-color", V138.canvas);
        await expect(card).toHaveCSS("border-top-color", V138.control);
      } else {
        await page.mouse.move(0, 0);
        await expect(card).toHaveCSS("background-color", V138.canvas);
        await expect(card).toHaveCSS("border-top-color", V138.control);
      }
    });
  });
}

test("card selected: soft tint, white title, 4-sided active border preserved on hover, aria-current=false stays at rest, and forced-colors uses Highlight", verification({
  component: "j3card", category: "appearance",
  states: ["selected", "hover", "focus-visible", "forced-colors"], variants: ["link"],
  note: "Chromium desktop (D-105): selected link card uses --color-v5-hover tint, --color-v5-active border on all four sides, and --color-v5-heading title, kept on hover; aria-current=false stays at rest; forced-colors keeps Highlight/HighlightText and a Highlight focus ring.",
}), async ({ page }) => {
  const root = await fixture(page);
  const selected = root.locator("#card-selected-link");
  const notSelected = root.locator("#card-current-false");
  const activeBorder = "rgb(229, 57, 53)";
  const heading = "rgb(244, 238, 238)";

  await selected.scrollIntoViewIfNeeded();
  await expect(selected).toHaveCSS("background-color", V138.hover);
  await expect(selected).toHaveCSS("border-top-color", activeBorder);
  await expect(selected).toHaveCSS("border-right-color", activeBorder);
  await expect(selected).toHaveCSS("border-bottom-color", activeBorder);
  await expect(selected).toHaveCSS("border-left-color", activeBorder);
  await expect(selected.locator(".j3-page-header-title")).toHaveCSS("color", heading);

  // Hovering a selected link card keeps its selected active border and tint.
  await selected.hover();
  await expect(selected).toHaveCSS("background-color", V138.hover);
  await expect(selected).toHaveCSS("border-top-color", activeBorder);

  // aria-current="false" stays at rest.
  await expect(notSelected).toHaveCSS("background-color", V138.canvas);
  await expect(notSelected).toHaveCSS("border-top-color", V138.control);

  // Forced-colors: selected card uses Highlight/HighlightText and Highlight focus ring.
  await page.emulateMedia({ forcedColors: "active" });
  const fc = await page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.cssText = "forced-color-adjust:none;background-color:Highlight;color:HighlightText;outline:1px solid Highlight;position:absolute;visibility:hidden";
    document.body.appendChild(probe);
    const s = getComputedStyle(probe);
    const out = { bg: s.backgroundColor, text: s.color, outline: s.outlineColor };
    probe.remove();
    return out;
  });
  await expect(selected).toHaveCSS("background-color", fc.bg);
  await expect(selected).toHaveCSS("border-top-color", fc.text);
  await selected.hover();
  await expect(selected).toHaveCSS("border-top-color", fc.text);
  await selected.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(selected).toHaveCSS("outline-color", fc.outline);
  await page.emulateMedia({ forcedColors: "none" });
});
