import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  rose: "rgb(233, 148, 153)",
  accent: "rgb(247, 63, 53)",
  danger: "rgb(240, 113, 120)",
  track: "rgb(36, 20, 20)",
  skeleton: "rgb(22, 11, 11)",
};

const styleOf = (locator, properties) =>
  locator.evaluate((el, properties) => {
    const s = getComputedStyle(el);
    return Object.fromEntries(properties.map(name => [name, s.getPropertyValue(name)]));
  }, properties);

const boxOf = locator =>
  locator.evaluate(el => {
    const { width, height, top, left, right, bottom } = el.getBoundingClientRect();
    return { width, height, top, left, right, bottom };
  });

const fixture = async (page, { clock = false, reduced = false } = {}) => {
  if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
  if (clock) await page.clock.install({ time: Date.UTC(2026, 0, 1) });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/progress.ts").then(() => undefined));
  const root = page.locator("#progress-fixture");
  await expect(root.locator("#skel-lines")).toBeVisible();
  if (clock) await page.clock.pauseAt(await page.evaluate(() => Date.now()));
  return root;
};

test("J3Skeleton draws v1.38 lines, avatar and 2 s synchronized sweep and stops under reduced motion", verification({
  component: "j3skeleton",
  category: "appearance",
  states: ["text lines", "avatar + pill", "reduced-motion"],
  variants: ["lines", "avatar", "provider-reduced-motion"],
  note: "Chromium computed styles against the pinned v1.38 final cascade (A15, A17 D-057, A25 G: #160b0b base, #241414 sweep peak, 2 s linear cycle, 10 px pills, 7 px gap, 28 px round avatar, 8 px gap). No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const skel = root.locator("#skel-lines");
  expect(await styleOf(skel, ["display", "align-items", "gap", "min-width", "container-type", "animation-name", "animation-duration", "animation-timing-function"])).toEqual({
    display: "flex",
    "align-items": "center",
    gap: "8px",
    "min-width": "96px",
    "container-type": "inline-size",
    "animation-name": "j3-skeleton-sweep",
    "animation-duration": "2s",
    "animation-timing-function": "linear",
  });
  expect((await boxOf(skel)).height).toBe(44);
  expect(await styleOf(skel.locator(".j3-skeleton-lines"), ["display", "gap"])).toEqual({ display: "grid", gap: "7px" });
  const line1 = skel.locator(".j3-skeleton-line").first();
  expect(await styleOf(line1, ["height", "border-top-left-radius", "background-color", "background-repeat"])).toEqual({
    height: "10px",
    "border-top-left-radius": "999px",
    "background-color": V138.skeleton,
    "background-repeat": "no-repeat",
  });
  expect(await line1.evaluate(el => getComputedStyle(el).backgroundImage)).toContain("linear-gradient");

  const avatar = root.locator("#skel-avatar .j3-skeleton-avatar");
  expect(await styleOf(avatar, ["width", "height", "border-top-left-radius", "background-color"])).toEqual({
    width: "28px",
    height: "28px",
    "border-top-left-radius": "50%",
    "background-color": V138.skeleton,
  });

  // Provider motion="reduce" stops the sweep and removes the gradient.
  const reduced = root.locator("#reduced-skel");
  await expect(reduced).toHaveCSS("animation-name", "none");
  await expect(reduced.locator(".j3-skeleton-line").first()).toHaveCSS("background-image", "none");
  await expect(reduced.locator(".j3-skeleton-line").first()).toHaveCSS("background-color", V138.skeleton);

  // a2.9: Inside an RTL host, J3Skeleton keeps direction: ltr so avatar and every line share the same physical x sweep phase.
  const rtl = root.locator("#skel-rtl");
  await expect(rtl).toHaveCSS("direction", "ltr");
  const rtlSweep = await rtl.evaluate(el => {
    const avatarEl = el.querySelector(".j3-skeleton-avatar");
    const lineEls = [...el.querySelectorAll(".j3-skeleton-line")];
    const phaseOf = node => node.getBoundingClientRect().left + parseFloat(getComputedStyle(node).backgroundPositionX);
    const avatarPhase = phaseOf(avatarEl);
    const linePhases = lineEls.map(phaseOf);
    return { avatarPhase, linePhases };
  });
  for (const linePhase of rtlSweep.linePhases) {
    expect(Math.abs(linePhase - rtlSweep.avatarPhase)).toBeLessThan(1);
  }
});

test("J3LoadingIndicator draws 12 px, 16 px and 24 px rings on v1.38 tokens and stops under reduced motion", verification({
  component: "j3loadingindicator",
  category: "appearance",
  states: ["12 px inline", "16 px default", "24 px block", "reduced-motion"],
  variants: ["sm", "md", "lg", "icon-only", "provider-reduced-motion"],
  note: "Chromium computed styles against v1.38 final cascade (inventory C3 row 32: 12 px inline, 16 px default, 24 px block; #f73f35 top arc, #241414 track sides, 650 ms linear turn, stops under reduced motion).",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const [id, px] of [["load-sm", "12px"], ["load-md", "16px"], ["load-lg", "24px"]]) {
    const el = root.locator(`#${id}`);
    expect(await styleOf(el, ["color", "font-size", "line-height", "gap"])).toEqual({
      color: V138.rose,
      "font-size": "11.5px",
      "line-height": "17.25px",
      gap: "8px",
    });
    const ring = el.locator(".j3-loading-indicator-ring");
    expect(await styleOf(ring, [
      "width", "height", "border-top-left-radius",
      "border-top-color", "border-right-color", "border-bottom-color", "border-left-color",
      "animation-name", "animation-duration", "animation-timing-function",
    ]), id).toEqual({
      width: px,
      height: px,
      "border-top-left-radius": "50%",
      "border-top-color": V138.accent,
      "border-right-color": V138.track,
      "border-bottom-color": V138.track,
      "border-left-color": V138.track,
      "animation-name": "j3-loading-indicator-turn",
      "animation-duration": "0.65s",
      "animation-timing-function": "linear",
    });
  }
  await expect(root.locator("#load-empty")).toHaveText("");
  await expect(root.locator("#reduced-load .j3-loading-indicator-ring")).toHaveCSS("animation-name", "none");

  // a2.12: Standalone layout keeps sm as inline-flex between sibling text and md/lg as block-level flex.
  await expect(root.locator("#load-standalone-sm")).toHaveCSS("display", "inline-flex");
  await expect(root.locator("#load-standalone-md")).toHaveCSS("display", "flex");
  await expect(root.locator("#load-standalone-lg")).toHaveCSS("display", "flex");
});

test("J3Progress draws determinate, indeterminate, caption and items layouts with keyboard Retry", verification({
  component: "j3progress",
  category: "keyboard",
  states: ["determinate", "indeterminate", "caption", "items", "reduced-motion"],
  variants: ["68%", "loading", "416px-caption", "failed-retry"],
  note: "Chromium computed styles against v1.38 final cascade (inventory C3 row 30: 3 px pill #f73f35 on #241414, 1.1 s slide, 416 px caption hug, 12/18 head, 11/16 tabular readout, keyboard-reachable Retry button on failed item).",
}), async ({ page }) => {
  const root = await fixture(page);
  const detTrack = root.locator("#prog-det .j3-progress-track");
  const detFill = root.locator("#prog-det .j3-progress-fill");
  expect(await styleOf(detTrack, ["height", "border-top-left-radius", "background-color", "overflow"])).toEqual({
    height: "3px",
    "border-top-left-radius": "999px",
    "background-color": V138.track,
    overflow: "hidden",
  });
  expect(await styleOf(detFill, ["height", "border-top-left-radius", "background-color", "animation-name"])).toEqual({
    height: "3px",
    "border-top-left-radius": "999px",
    "background-color": V138.accent,
    "animation-name": "none",
  });
  expect(await styleOf(root.locator("#prog-det .j3-progress-readout"), ["color", "font-size", "line-height", "font-variant-numeric"])).toEqual({
    color: V138.rose,
    "font-size": "11px",
    "line-height": "16px",
    "font-variant-numeric": "tabular-nums",
  });

  const indetFill = root.locator("#prog-indet .j3-progress-fill");
  expect(await styleOf(indetFill, ["animation-name", "animation-duration", "animation-timing-function"])).toEqual({
    "animation-name": "j3-progress-slide",
    "animation-duration": "1.1s",
    "animation-timing-function": "ease-in-out",
  });
  await expect(root.locator("#prog-indet .j3-progress-readout")).toHaveText("Loading");

  const cap = root.locator("#prog-cap-det");
  const capParentWidth = (await boxOf(root.locator("#progress-caption-box"))).width;
  expect((await boxOf(cap)).width).toBe(Math.min(416, capParentWidth));
  expect(await styleOf(cap.locator(".j3-progress-head"), ["font-size", "line-height", "color", "gap"])).toEqual({
    "font-size": "12px",
    "line-height": "18px",
    color: V138.rose,
    gap: "16px",
  });
  expect(await styleOf(cap.locator(".j3-progress-head > small"), ["font-size", "line-height", "color", "font-variant-numeric"])).toEqual({
    "font-size": "12px",
    "line-height": "16px",
    color: V138.rose,
    "font-variant-numeric": "tabular-nums",
  });

  // Provider motion="reduce" stops indeterminate animation and centres the bar.
  const redFill = root.locator("#reduced-prog .j3-progress-fill");
  await expect(redFill).toHaveCSS("animation-name", "none");
  const redTrackBox = await boxOf(root.locator("#reduced-prog .j3-progress-track"));
  const redFillBox = await boxOf(redFill);
  expect(Math.abs((redFillBox.left - redTrackBox.left) - (redTrackBox.right - redFillBox.right))).toBeLessThan(1.5);

  // Keyboard activation of failed item Retry button.
  const retry = root.locator("#prog-items .j3-progress-item-actions button");
  await retry.focus();
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => window.retried())).toEqual(["tokens.css"]);
});

test("J3Progress narrow uncaptioned readout wraps inside 200 px container without overflow (a2.8)", verification({
  component: "j3progress",
  category: "reflow",
  states: ["indeterminate"],
  variants: ["200px-narrow-loadingText"],
  note: "Chromium reflow check for uncaptioned J3Progress with long loadingText in a 200 px container (v1.38 normal wrap).",
}), async ({ page }) => {
  const root = await fixture(page);
  const narrowOverflow = await root.locator("#prog-narrow-box").evaluate(el => ({
    scrollWidth: el.scrollWidth,
    clientWidth: el.clientWidth,
    whiteSpace: getComputedStyle(el.querySelector(".j3-progress-readout")).whiteSpace,
  }));
  expect(narrowOverflow.whiteSpace).not.toBe("nowrap");
  expect(narrowOverflow.scrollWidth).toBeLessThanOrEqual(narrowOverflow.clientWidth);
});

test("J3Progress item rows match v1.38 ListRow gap, UI font/leading and single-line ellipsis (a2.11)", verification({
  component: "j3progress",
  category: "appearance",
  states: ["items"],
  variants: ["long-label-ellipsis"],
  note: "Chromium computed styles for temporary J3Progress item rows against v1.38 ListRow (8 px gap, UI font/leading, single-line ellipsis, exact 16 px D-061 small leading).",
}), async ({ page }) => {
  const root = await fixture(page);
  const firstRow = root.locator("#prog-items .j3-progress-item").first();
  await expect(firstRow).toHaveCSS("gap", "8px");
  const longStrong = root.locator("#prog-items .j3-progress-item").nth(3).locator(".j3-progress-item-content > strong");
  expect(await styleOf(longStrong, ["font-size", "line-height", "white-space", "overflow", "text-overflow"])).toEqual({
    "font-size": "11.5px",
    "line-height": "17.25px",
    "white-space": "nowrap",
    overflow: "hidden",
    "text-overflow": "ellipsis",
  });
  const longMetrics = await longStrong.evaluate(el => ({
    scrollWidth: el.scrollWidth,
    clientWidth: el.clientWidth,
    height: el.getBoundingClientRect().height,
  }));
  expect(longMetrics.scrollWidth).toBeGreaterThan(longMetrics.clientWidth);
  expect(longMetrics.height).toBeLessThanOrEqual(18);
  await expect(root.locator("#prog-items .j3-progress-item-content > small").first()).toHaveCSS("line-height", "16px");
});

test("J3RouteProgress pins 2 px line without layout shift, trickles, finishes, errors and honours reduced motion", verification({
  component: "j3routeprogress",
  category: "rendering",
  states: ["idle", "loading", "finishing", "fading", "error", "reduced-motion"],
  variants: ["fixed", "inline", "provider-reduced-motion"],
  note: "Chromium with installed page clock against v1.38 final cascade (inventory C3 row 31: 2 px solid #f73f35, #f07178 error, top 40 px fixed / bottom 0 inline, zero layout shift, aria-busy on main[data-page], Loaded / Navigation failed live announcements).",
}), async ({ page }) => {
  const root = await fixture(page, { clock: true });
  const main = root.locator("main[data-page='progress']");
  const fixed = root.locator("#route-fixed");
  const fixedBar = fixed.locator('[role="progressbar"]');
  const fill = fixed.locator(".j3-route-progress-fill");
  const beforeTop = (await boxOf(root.locator("#skeleton-box"))).top;

  const assertLiveRegionExposed = async () => {
    const info = await fixed.evaluate(el => {
      const sr = el.querySelector(".j3-route-progress-sr");
      return {
        rootRole: el.getAttribute("role"),
        rootAriaHidden: el.getAttribute("aria-hidden"),
        srPresent: Boolean(sr),
        srRole: sr?.getAttribute("role") ?? null,
        srLive: sr?.getAttribute("aria-live") ?? null,
        srAtomic: sr?.getAttribute("aria-atomic") ?? null,
        insideProgressbar: Boolean(sr?.closest('[role="progressbar"]')),
        insideAriaHidden: Boolean(sr?.closest('[aria-hidden="true"]')),
      };
    });
    expect(info).toEqual({
      rootRole: null,
      rootAriaHidden: null,
      srPresent: true,
      srRole: "status",
      srLive: "polite",
      srAtomic: "true",
      insideProgressbar: false,
      insideAriaHidden: false,
    });
  };

  expect(await styleOf(fixed, ["position", "top", "height", "z-index", "opacity", "pointer-events"])).toEqual({
    position: "fixed",
    top: "40px",
    height: "2px",
    "z-index": "40",
    opacity: "0",
    "pointer-events": "none",
  });
  await assertLiveRegionExposed();

  const inline = root.locator("#route-inline");
  expect(await styleOf(inline, ["position", "bottom", "height", "z-index", "opacity"])).toEqual({
    position: "absolute",
    bottom: "0px",
    height: "2px",
    "z-index": "8",
    opacity: "1",
  });

  await page.evaluate(() => window.setRoute({ loading: true }));
  await expect(fixed).toHaveAttribute("data-state", "loading");
  await expect(fixed).toHaveCSS("opacity", "1");
  await expect(fill).toHaveCSS("background-color", V138.accent);
  await expect(main).toHaveAttribute("aria-busy", "true");
  expect((await boxOf(root.locator("#skeleton-box"))).top).toBe(beforeTop);
  await assertLiveRegionExposed();

  await page.clock.runFor(540);
  expect(Number(await fixedBar.getAttribute("aria-valuenow"))).toBeGreaterThan(14);

  await page.evaluate(() => window.setRoute({ loading: false }));
  await expect(fixed).toHaveAttribute("data-state", "finishing");
  await expect(fixed.locator(".j3-route-progress-sr")).toHaveText("Loaded");
  await expect(main).not.toHaveAttribute("aria-busy");
  await assertLiveRegionExposed();
  await page.clock.runFor(80);
  await expect(fixed).toHaveAttribute("data-state", "fading");
  await assertLiveRegionExposed();
  await page.clock.runFor(200);
  await expect(fixed).toHaveAttribute("data-state", "idle");
  await assertLiveRegionExposed();

  await page.evaluate(() => window.setRoute({ state: "error" }));
  await expect(fixed).toHaveAttribute("data-state", "error");
  await expect(fill).toHaveCSS("background-color", V138.danger);
  await expect(fixed.locator(".j3-route-progress-sr")).toHaveText("Navigation failed");
  await assertLiveRegionExposed();
  await page.clock.runFor(320);
  await expect(fixed).toHaveAttribute("data-state", "fading");
  await expect(fixed).toHaveClass(/j3-route-progress--error/);
  await expect(fill).toHaveCSS("background-color", V138.danger);
  await assertLiveRegionExposed();
  await page.clock.runFor(200);
  await expect(fixed).toHaveAttribute("data-state", "idle");
  await expect(fixed).not.toHaveClass(/j3-route-progress--error/);

  await expect(root.locator('#reduced-route [role="progressbar"]')).toHaveAttribute("aria-valuenow", "48");
  await expect(root.locator("#reduced-route")).toHaveCSS("transition-property", "none");

  await page.evaluate(() => window.setRoute({ state: "loading" }));
  await expect(main).toHaveAttribute("aria-busy", "true");
  await page.evaluate(() => window.unmountRoute());
  await expect(main).not.toHaveAttribute("aria-busy");
});

test("all four components hydrate from SSR in Chromium with zero mismatch warnings", verification({
  component: "j3progress",
  category: "rendering",
  states: ["ssr", "hydration"],
  variants: ["J3Skeleton", "J3LoadingIndicator", "J3Progress", "J3RouteProgress"],
  note: "Chromium: renderToString then createSSRApp hydration for all four C3-02 components; asserts zero Vue hydration or mismatch warnings.",
}), async ({ page }) => {
  const warnings = [];
  page.on("console", msg => {
    if (["warning", "error"].includes(msg.type())) warnings.push(msg.text());
  });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/progress-ssr.ts").then(() => undefined));
  await expect(page.locator("#ssr-skel")).toBeVisible();
  await expect(page.locator("#ssr-load")).toHaveText("Checking status");
  await expect(page.locator("#ssr-prog .j3-progress-head > small")).toHaveText("68%");
  await expect(page.locator('#ssr-route [role="progressbar"]')).toHaveAttribute("aria-valuenow", "14");
  await page.evaluate(() => window.hydrate());
  await page.waitForFunction(() => window.ssrHydrated === true);
  expect(warnings.filter(text => /hydrat|mismatch/i.test(text))).toEqual([]);
});

test("all four components have zero horizontal overflow at 1440 px and 412 px", verification({
  component: "j3progress",
  category: "reflow",
  states: ["default"],
  variants: ["1440px", "412px"],
  note: "Chromium reflow check at desktop 1440 px and phone 412 px viewports: document scrollWidth never exceeds clientWidth.",
}), async ({ page }) => {
  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    await fixture(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, `horizontal overflow at ${width}px`).toBe(false);
  }
});
