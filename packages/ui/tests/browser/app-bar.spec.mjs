import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38 final computed values for J3AppBar, from design/docs-site-v1.38.html#j3appbar
// (html:755, :756, :900, :901, :1084, :1085, :1103-1129, :1226-1228, :1715, :2534).
const V138 = {
  canvas: "rgb(0, 0, 0)", // --color-v5-canvas
  text: "rgb(233, 148, 153)", // --color-v5-text
  heading: "rgb(244, 238, 238)", // --color-v5-heading
  muted: "rgb(212, 134, 139)", // --color-v5-muted
  line: "rgb(72, 43, 43)", // --color-v5-line
  focus: "rgb(229, 57, 53)", // --color-v5-focus
  accent: "rgb(247, 63, 53)", // --color-v5-accent (J3RouteProgress)
};

const openFixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/app-bar.ts").then(() => undefined));
  const root = page.locator("#app-bar-fixture");
  await expect(root).toBeVisible();
  return root;
};

test("J3AppBar Idle and Route navigating states match v1.38 computed cascade and route bar geometry", verification({
  component: "j3appbar", category: "appearance",
  states: ["idle", "route-navigating"], variants: ["default"],
  note: "Chromium computed styles against v1.38 #j3appbar final cascade (inventory C2 row 9) plus inline J3RouteProgress geometry.",
}), async ({ page }) => {
  const root = await openFixture(page);

  const idleBar = root.locator('[data-id="idle"] header.j3-app-bar');
  await expect(idleBar).toBeVisible();
  const headerStyle = await idleBar.evaluate(el => {
    const cs = getComputedStyle(el);
    return {
      bg: cs.backgroundColor, color: cs.color, fontSize: cs.fontSize, fontWeight: cs.fontWeight,
      lineHeight: cs.lineHeight, padding: cs.padding, gap: cs.gap, minHeight: cs.minHeight,
      borderTop: cs.borderTop, borderRight: cs.borderRight, borderBottom: cs.borderBottom, borderLeft: cs.borderLeft,
      borderRadius: cs.borderRadius,
    };
  });
  expect(headerStyle).toEqual({
    bg: V138.canvas, color: V138.text, fontSize: "13px", fontWeight: "400",
    lineHeight: "18px", padding: "0px 10px", gap: "8px", minHeight: "36px",
    borderTop: `1px solid ${V138.line}`, borderRight: `1px solid ${V138.line}`,
    borderBottom: `1px solid ${V138.line}`, borderLeft: `1px solid ${V138.line}`,
    borderRadius: "0px",
  });

  const rowBg = await idleBar.locator(".j3-app-bar-row").evaluate(el => getComputedStyle(el).backgroundColor);
  expect(rowBg).toBe(V138.canvas);

  const brandStyle = await idleBar.locator("strong.j3-app-bar-brand").evaluate(el => {
    const cs = getComputedStyle(el);
    return { color: cs.color, fontWeight: cs.fontWeight };
  });
  expect(brandStyle).toEqual({ color: V138.heading, fontWeight: "700" });

  const versionStyle = await idleBar.locator("small.j3-app-bar-version").evaluate(el => {
    const cs = getComputedStyle(el);
    return { color: cs.color, fontSize: cs.fontSize, lineHeight: cs.lineHeight, whiteSpace: cs.whiteSpace };
  });
  expect(versionStyle).toEqual({ color: V138.muted, fontSize: "11px", lineHeight: "16px", whiteSpace: "nowrap" });

  // Route navigating state hosts visible 2 px J3RouteProgress immediately below the header's bottom border (A84.2)
  const routeHost = root.locator('[data-id="route-navigating"]');
  const routeHeader = routeHost.locator("header.j3-app-bar");
  const progressBar = routeHost.locator('[role="progressbar"]');
  await expect(progressBar).toHaveAttribute("aria-valuenow", "58");
  const fillStyle = await routeHost.locator(".j3-route-progress-fill").evaluate(el => {
    const cs = getComputedStyle(el);
    return { bg: cs.backgroundColor, height: cs.height };
  });
  expect(fillStyle).toEqual({ bg: V138.accent, height: "2px" });

  const routeGeom = await routeHeader.evaluate(el => {
    const headerRect = el.getBoundingClientRect();
    const progressEl = el.querySelector('[role="progressbar"]');
    const fillEl = el.querySelector(".j3-route-progress-fill");
    const progressRect = progressEl.getBoundingClientRect();
    const fillRect = fillEl.getBoundingClientRect();
    return {
      headerHeight: headerRect.height,
      headerBottom: headerRect.bottom,
      headerLeft: headerRect.left,
      headerRight: headerRect.right,
      progressTop: progressRect.top,
      progressHeight: progressRect.height,
      progressLeft: progressRect.left,
      progressRight: progressRect.right,
      fillTop: fillRect.top,
    };
  });
  expect(routeGeom.headerHeight).toBe(36);
  expect(Math.abs(routeGeom.progressTop - routeGeom.headerBottom)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(routeGeom.fillTop - routeGeom.headerBottom)).toBeLessThanOrEqual(0.5);
  expect(routeGeom.progressHeight).toBe(2);
  expect(Math.abs(routeGeom.progressLeft - routeGeom.headerLeft)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(routeGeom.progressRight - routeGeom.headerRight)).toBeLessThanOrEqual(0.5);
});

test("J3AppBar version stamp keyboard focus ring, compact/tight steps, and fallback More keyboard open/Escape return", verification({
  component: "j3appbar", category: "keyboard",
  states: ["focus-visible", "compact", "tight", "fallback"], variants: ["default"],
  note: "Chromium: Tab reaches version stamp with 1px solid focus-red ring at 2px offset (none on mouse click), opens J3Tooltip and dismisses on Escape; narrowing steps through compact and tight to fallback More popover activated by Enter/Space with Escape focus return.",
}), async ({ page }) => {
  const root = await openFixture(page);
  const idleBar = root.locator('[data-id="idle"] header.j3-app-bar');
  const stamp = idleBar.locator("small.j3-app-bar-version");
  await expect(stamp).toBeVisible();

  // Mouse click leaves no focus-visible outline
  await stamp.click();
  expect(await stamp.evaluate(el => ({ fv: el.matches(":focus-visible"), outlineStyle: getComputedStyle(el).outlineStyle }))).toEqual({
    fv: false, outlineStyle: "none",
  });

  // Tab from before the bar through tabs to version stamp
  await page.locator("#before-app-bar").focus();
  await page.keyboard.press("Tab"); // Work tab
  await page.keyboard.press("Tab"); // version stamp
  await expect(stamp).toBeFocused();
  const ring = await stamp.evaluate(el => {
    const cs = getComputedStyle(el);
    return {
      fv: el.matches(":focus-visible"),
      outline: `${cs.outlineWidth} ${cs.outlineStyle} ${cs.outlineColor}`,
      offset: cs.outlineOffset,
    };
  });
  expect(ring).toEqual({ fv: true, outline: `1px solid ${V138.focus}`, offset: "2px" });

  // Tooltip opens on focus with full version text and closes on Escape
  const tip = idleBar.locator(".j3-tooltip-tip");
  await expect(tip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();
  await expect(stamp).toBeFocused();

  // Narrowing steps through intermediate compact and tight states before reaching fallback More popover
  const overflowWrap = root.locator('[data-id="overflow"]');
  const overflowHeader = overflowWrap.locator("header.j3-app-bar");
  const overflowRow = overflowWrap.locator(".j3-app-bar-row");
  await expect(overflowRow).toHaveAttribute("data-fit", "full");

  // Measure the exact widths where compact and tight activate
  const fullContentWidth = await overflowRow.evaluate(el => {
    const brand = el.querySelector(".j3-app-bar-brand").getBoundingClientRect().width;
    const action = el.querySelector(":scope > .j3-button").getBoundingClientRect().width;
    const end = el.querySelector(".j3-app-bar-end").getBoundingClientRect().width;
    return Math.ceil(brand + action + end + 16 + 22);
  });

  await page.evaluate(w => window.setNarrowWidth(w), fullContentWidth - 20);
  await expect(overflowRow).toHaveAttribute("data-fit", "compact");
  await expect(overflowWrap.locator(".j3-app-bar-stamp-short")).toBeVisible();
  expect(await overflowWrap.locator("small.j3-app-bar-version").evaluate(el => getComputedStyle(el).fontSize)).toBe("10px");

  // Narrow slightly past compact's width so tight activates (header inline padding narrows from 10 px to 4 px)
  const compactContentWidth = await overflowRow.evaluate(el => {
    const brand = el.querySelector(".j3-app-bar-brand").getBoundingClientRect().width;
    const action = el.querySelector(":scope > .j3-button").getBoundingClientRect().width;
    const end = el.querySelector(".j3-app-bar-end").getBoundingClientRect().width;
    return Math.ceil(brand + action + end + 16 + 22);
  });
  await page.evaluate(w => window.setNarrowWidth(w), compactContentWidth - 6);
  await expect(overflowRow).toHaveAttribute("data-fit", "tight");
  expect(await overflowHeader.evaluate(el => getComputedStyle(el).paddingLeft)).toBe("4px");

  // Narrow further to trigger fallback More popover and verify Tab + Enter/Space + Escape focus return
  await page.evaluate(() => window.setNarrowWidth(240));
  await expect(overflowRow).toHaveAttribute("data-fit", /^(fallback|fallback-dense)$/);
  const moreBtn = overflowWrap.locator(".j3-app-bar-stamp-fallback button.j3-button");
  await expect(moreBtn).toBeVisible();
  const agentsBtn = overflowWrap.locator(".j3-app-bar-end > button.j3-button");
  await agentsBtn.focus();
  await page.keyboard.press("Tab");
  await expect(moreBtn).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(overflowWrap.locator(".j3-app-bar-version-note")).toBeVisible();
  await expect(overflowWrap.locator(".j3-app-bar-version-note")).toContainText("China v21.1");
  await page.keyboard.press("Escape");
  await expect(overflowWrap.locator(".j3-app-bar-version-note")).toBeHidden();
  await expect(moreBtn).toBeFocused();

  await page.keyboard.press("Space");
  await expect(overflowWrap.locator(".j3-app-bar-version-note")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(overflowWrap.locator(".j3-app-bar-version-note")).toBeHidden();
  await expect(moreBtn).toBeFocused();
});

test("J3AppBar with stamp off shows no version anywhere and still tightens and wraps", verification({
  component: "j3appbar", category: "rendering",
  states: ["default", "tight", "wrap"], variants: ["stamp-off"],
  note: "Chromium: stamp=false draws no version text, tooltip, tab stop or More popover beside a bar that keeps its stamp; the bar still narrows its side padding and then wraps with every control inside its row.",
}), async ({ page }) => {
  const root = await openFixture(page);
  await expect(root.locator('[data-id="overflow"] small.j3-app-bar-version')).toBeVisible();
  const wrap = root.locator('[data-id="no-stamp"]');
  const row = wrap.locator(".j3-app-bar-row");
  const noStamp = async () => {
    await expect(wrap.locator('small, .j3-app-bar-stamp-fallback, [role="tooltip"], [tabindex="0"], [aria-label="More"]')).toHaveCount(0);
    await expect(wrap).not.toContainText(/theme|China/);
  };
  await expect(row).toHaveAttribute("data-fit", "full");
  await noStamp();

  // Tab goes from one action straight to the next.
  await wrap.getByRole("button", { name: "Stop" }).focus();
  await page.keyboard.press("Tab");
  await expect(wrap.getByRole("button", { name: "Agents 3" })).toBeFocused();

  const content = await row.evaluate(el => {
    const width = (selector) => el.querySelector(selector).getBoundingClientRect().width;
    return Math.ceil(width(".j3-app-bar-brand") + width(":scope > .j3-button") + width(".j3-app-bar-end") + 16 + 22);
  });
  await page.evaluate(w => window.setNoStampWidth(w), content - 6);
  await expect(row).toHaveAttribute("data-fit", "tight");
  await expect(wrap.locator("header.j3-app-bar")).toHaveCSS("padding-left", "4px");
  await noStamp();

  await page.evaluate(() => window.setNoStampWidth(130));
  await expect(row).toHaveAttribute("data-wrap", "true");
  await noStamp();
  expect(await row.evaluate(el => {
    const box = el.getBoundingClientRect();
    return [...el.querySelectorAll(".j3-app-bar-brand, button")].every(node => {
      const r = node.getBoundingClientRect();
      return r.left >= box.left - 0.5 && r.right <= box.right + 0.5;
    });
  })).toBe(true);
});

test("J3AppBar keeps its controls inside at 240 px with the package's own version (#731)", verification({
  component: "j3appbar", category: "reflow",
  states: ["narrow"], variants: ["240px-package-version"],
  note: "Chromium: a 240 px bar with the version the package really has shows either the short stamp or the More button, and every control stays inside its row.",
}), async ({ page }) => {
  const root = await openFixture(page);
  const row = root.locator('[data-id="narrow-stamp"] .j3-app-bar-row');
  await expect(row).not.toHaveAttribute("data-fit", "full");
  await expect(row.locator(".j3-app-bar-stamp-short, .j3-app-bar-stamp-fallback button.j3-button").filter({ visible: true })).toHaveCount(1);
  expect(await row.evaluate(el => {
    const box = el.getBoundingClientRect();
    return [...el.querySelectorAll(".j3-app-bar-brand, .j3-app-bar-stamp-short, button")].every(node => {
      const r = node.getBoundingClientRect();
      return !r.width || (r.left >= box.left - 0.5 && r.right <= box.right + 0.5);
    });
  })).toBe(true);
});

test("J3AppBar More popover version note reflows inside the panel at 240 px fallback with long appVersion and 200 % text", verification({
  component: "j3appbar", category: "reflow",
  states: ["fallback", "open"], variants: ["240px-long-version-100%", "240px-long-version-200%"],
  note: "Chromium: opening the fallback More popover at 240 px with appVersion='China v21.1 Production workspace release 2026.12.20' at both 100 % and 200 % text wraps the full version note cleanly inside the panel (scrollWidth <= clientWidth).",
}), async ({ page }) => {
  const root = await openFixture(page);
  const verifyMoreNoteReflow = async (id) => {
    const host = root.locator(`[data-id="${id}"]`);
    const row = host.locator(".j3-app-bar-row");
    await expect(row).toHaveAttribute("data-fit", /^(fallback|fallback-dense)$/);
    const moreBtn = host.locator(".j3-app-bar-stamp-fallback button.j3-button");
    await expect(moreBtn).toBeVisible();
    await moreBtn.click();

    const panel = host.locator(".j3-popover-panel");
    const note = host.locator(".j3-app-bar-version-note");
    await expect(panel).toBeVisible();
    await expect(note).toBeVisible();
    await expect(note).toContainText("China v21.1 Production workspace release 2026.12.20");

    const metrics = await host.evaluate(el => {
      const panelEl = el.querySelector(".j3-popover-panel");
      const noteEl = el.querySelector(".j3-app-bar-version-note");
      const panelRect = panelEl.getBoundingClientRect();
      const noteRect = noteEl.getBoundingClientRect();
      const cs = getComputedStyle(noteEl);
      return {
        scrollWidth: noteEl.scrollWidth,
        clientWidth: noteEl.clientWidth,
        whiteSpace: cs.whiteSpace,
        noteLeft: noteRect.left,
        noteRight: noteRect.right,
        noteTop: noteRect.top,
        noteBottom: noteRect.bottom,
        panelLeft: panelRect.left,
        panelRight: panelRect.right,
        panelTop: panelRect.top,
        panelBottom: panelRect.bottom,
      };
    });
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth);
    expect(metrics.noteLeft).toBeGreaterThanOrEqual(metrics.panelLeft - 0.5);
    expect(metrics.noteRight).toBeLessThanOrEqual(metrics.panelRight + 0.5);
    expect(metrics.noteTop).toBeGreaterThanOrEqual(metrics.panelTop - 0.5);
    expect(metrics.noteBottom).toBeLessThanOrEqual(metrics.panelBottom + 0.5);
    expect(metrics.whiteSpace).toBe("normal");

    await page.keyboard.press("Escape");
    await expect(note).toBeHidden();
  };

  // 100 % text at 240 px fallback (with Stop + Agents 3)
  await verifyMoreNoteReflow("overflow-long");

  // 200 % text at 240 px fallback (Workspace + long appVersion)
  await page.evaluate(() => window.setRootScale(2));
  try {
    await verifyMoreNoteReflow("overflow-long-200");
  } finally {
    await page.evaluate(() => window.setRootScale(1));
  }
});

test("J3AppBar with bottomTabs and #route anchors the route bar immediately below the bar on desktop", verification({
  component: "j3appbar", category: "appearance",
  states: ["bottom-tabs", "route-navigating"], variants: ["desktop"],
  note: "Chromium desktop: J3AppBar with bottomTabs, #tabs, and inline J3RouteProgress in #route inside a positioned 900 px main places the 2 px route bar immediately below the header's bottom border.",
}), async ({ page }) => {
  const root = await openFixture(page);
  const host = root.locator('[data-id="bottom-tabs-route"]');
  const header = host.locator("header.j3-app-bar");
  const progress = host.locator('[role="progressbar"]');
  await expect(header).toBeVisible();
  await expect(progress).toHaveAttribute("aria-valuenow", "58");

  const geom = await host.evaluate(el => {
    const mainRect = el.getBoundingClientRect();
    const headerEl = el.querySelector("header.j3-app-bar");
    const headerRect = headerEl.getBoundingClientRect();
    const progressRect = el.querySelector('[role="progressbar"]').getBoundingClientRect();
    return {
      headerDisplay: getComputedStyle(headerEl).display,
      mainBottom: mainRect.bottom,
      headerBottom: headerRect.bottom,
      headerLeft: headerRect.left,
      headerRight: headerRect.right,
      progressTop: progressRect.top,
      progressHeight: progressRect.height,
      progressLeft: progressRect.left,
      progressRight: progressRect.right,
    };
  });
  expect(geom.headerDisplay).toBe("flex");
  expect(geom.progressHeight).toBe(2);
  expect(Math.abs(geom.progressTop - geom.headerBottom)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(geom.progressLeft - geom.headerLeft)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(geom.progressRight - geom.headerRight)).toBeLessThanOrEqual(0.5);
  expect(geom.mainBottom - geom.progressTop).toBeGreaterThan(500);
});

// Sets the root text scale and resolves once J3AppBar has re-fitted both reflow bars. Each row gets a
// ResizeObserver created after the bar's own: observers are notified in creation order, so this one's
// first delivery after the change follows the bar's re-fit. Its initial delivery is taken first, so the
// one awaited is caused by the scale change.
const setScaleAfterRefit = (page, scale) => page.evaluate(async scale => {
  const rows = [...document.querySelectorAll('[data-id="reflow-ltr"] .j3-app-bar-row, [data-id="reflow-rtl"] .j3-app-bar-row')];
  const watches = rows.map(row => {
    let deliveries = 0;
    let initial;
    let refitted;
    const seen = new Promise(resolve => { initial = resolve; });
    const after = new Promise(resolve => { refitted = resolve; });
    const observer = new ResizeObserver(() => {
      deliveries += 1;
      if (deliveries === 1) initial();
      else {
        observer.disconnect();
        refitted();
      }
    });
    observer.observe(row);
    return { seen, after };
  });
  await Promise.all(watches.map(watch => watch.seen));
  window.setRootScale(scale);
  await Promise.all(watches.map(watch => watch.after));
}, scale);

const expectReflowContained = async page => {
  const root = await openFixture(page);
  await setScaleAfterRefit(page, 2);
  try {
    for (const id of ["reflow-ltr", "reflow-rtl"]) {
      const host = root.locator(`[data-id="${id}"]`);
      const header = host.locator("header.j3-app-bar");
      const row = host.locator(".j3-app-bar-row");
      await expect(row).toHaveAttribute("data-wrap", "true");
      const metrics = await header.evaluate(el => {
        const rowEl = el.querySelector(".j3-app-bar-row");
        const bounds = rowEl.getBoundingClientRect();
        const offenders = [];
        for (const child of rowEl.querySelectorAll(":scope > *, .j3-app-bar-end > *")) {
          if (child.closest(".j3-popover-panel")) continue;
          const r = child.getBoundingClientRect();
          if (!r.width) continue;
          if (r.left < bounds.left - 0.5 || r.right > bounds.right + 0.5) {
            offenders.push({ tag: child.tagName, cls: child.className, left: r.left, right: r.right, rowLeft: bounds.left, rowRight: bounds.right });
          }
        }
        return {
          overflowX: el.scrollWidth - el.clientWidth,
          offenders,
        };
      });
      expect(metrics.overflowX).toBeLessThanOrEqual(0);
      expect(metrics.offenders).toEqual([]);
    }
  } finally {
    await page.evaluate(() => window.setRootScale(1));
  }
};

test("J3AppBar contains controls inside 320 px with long and 200 % text in both LTR and RTL without inline tabs", verification({
  component: "j3appbar", category: "reflow",
  states: ["compact", "fallback", "wrap"], variants: ["ltr-320-200%", "rtl-320-200%"],
  note: "Chromium: 320 px LTR and RTL bars without inline J3Tabs reflow cleanly at 200 % text with zero horizontal overflow across either physical edge.",
}), async ({ page }) => {
  await expectReflowContained(page);
});

// J3AppBar re-fits from a ResizeObserver callback, which a busy machine can deliver late. Deferring
// every ResizeObserver callback makes that lateness certain, so the check above must wait for the re-fit.
test("J3AppBar contains controls inside 320 px at 200 % text when its ResizeObserver re-fit runs late", verification({
  component: "j3appbar", category: "reflow",
  states: ["compact", "fallback", "wrap"], variants: ["ltr-320-200%", "rtl-320-200%", "late-resize-observer"],
  note: "Chromium: the 320 px LTR and RTL reflow check with every ResizeObserver callback deferred 250 ms, as a loaded CI runner can deliver them; zero horizontal overflow once the bar has re-fitted.",
}), async ({ page }) => {
  await page.addInitScript(() => {
    const Native = window.ResizeObserver;
    window.ResizeObserver = class extends Native {
      constructor(callback) {
        super((entries, observer) => setTimeout(() => callback(entries, observer), 250));
      }
    };
  });
  await expectReflowContained(page);
});

test.describe("J3AppBar phone coarse pointer and bottomTabs", () => {
  test.use({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });

  test("coarse pointer keeps data-fit=full and pins bottomTabs sticky at the bottom while scrolling", verification({
    component: "j3appbar", category: "reflow",
    states: ["idle", "bottom-tabs"], variants: ["phone-touch"],
    note: "Chromium 412x915 touch (pointer: coarse): J3AppBar keeps data-fit=full and bottomTabs stays pinned to the bottom edge of a scrolling shell.",
  }), async ({ page }) => {
    const root = await openFixture(page);
    const shell = root.locator('[data-id="full-slots"]');
    const fullSlots = shell.locator("header.j3-app-bar");
    const nav = fullSlots.locator('nav.j3-bottom-tabs[aria-label="Main destinations"]');
    await expect(nav).toBeVisible();
    const styles = await fullSlots.evaluate(el => {
      const navEl = el.querySelector("nav.j3-bottom-tabs");
      const rowEl = el.querySelector(".j3-app-bar-row");
      return {
        headerDisplay: getComputedStyle(el).display,
        navPosition: getComputedStyle(navEl).position,
        navBottom: getComputedStyle(navEl).bottom,
        fit: rowEl.dataset.fit,
      };
    });
    expect(styles).toEqual({
      headerDisplay: "contents",
      navPosition: "sticky",
      navBottom: "0px",
      fit: "full",
    });

    // Measure sticky nav bottom edge inside the scrolling shell before and after scrolling down
    const before = await shell.evaluate(el => {
      const shellRect = el.getBoundingClientRect();
      const navRect = el.querySelector("nav.j3-bottom-tabs").getBoundingClientRect();
      return { delta: Math.abs(navRect.bottom - shellRect.bottom), top: navRect.top };
    });
    await shell.evaluate(el => { el.scrollTop = 320; });
    const after = await shell.evaluate(el => {
      const shellRect = el.getBoundingClientRect();
      const navRect = el.querySelector("nav.j3-bottom-tabs").getBoundingClientRect();
      return { scrollTop: el.scrollTop, delta: Math.abs(navRect.bottom - shellRect.bottom), top: navRect.top };
    });
    expect(after.scrollTop).toBeGreaterThan(200);
    expect(before.delta).toBeLessThanOrEqual(1);
    expect(after.delta).toBeLessThanOrEqual(1);
    expect(Math.abs(after.top - before.top)).toBeLessThanOrEqual(1);
  });

  test("coarse pointer with bottomTabs and #route keeps a positioned top-bar box so the route line sits immediately below the bar", verification({
    component: "j3appbar", category: "reflow",
    states: ["bottom-tabs", "route-navigating"], variants: ["phone-touch"],
    note: "Chromium 412x915 touch (pointer: coarse): J3AppBar with bottomTabs, #tabs, and inline J3RouteProgress in #route inside a positioned 900 px main keeps header display:contents for sticky bottomTabs while anchoring the 2 px route bar immediately below the positioned .j3-app-bar-chrome top box.",
  }), async ({ page }) => {
    const root = await openFixture(page);
    const host = root.locator('[data-id="bottom-tabs-route"]');
    const header = host.locator("header.j3-app-bar");
    const chrome = host.locator(".j3-app-bar-chrome");
    const nav = host.locator('nav.j3-bottom-tabs[aria-label="Main destinations"]');
    const progress = host.locator('[role="progressbar"]');
    await expect(chrome).toBeVisible();
    await expect(nav).toBeVisible();
    await expect(progress).toHaveAttribute("aria-valuenow", "58");

    const geom = await host.evaluate(el => {
      const mainRect = el.getBoundingClientRect();
      const headerEl = el.querySelector("header.j3-app-bar");
      const chromeEl = el.querySelector(".j3-app-bar-chrome");
      const navEl = el.querySelector("nav.j3-bottom-tabs");
      const chromeRect = chromeEl.getBoundingClientRect();
      const progressRect = el.querySelector('[role="progressbar"]').getBoundingClientRect();
      const fillRect = el.querySelector(".j3-route-progress-fill").getBoundingClientRect();
      return {
        headerDisplay: getComputedStyle(headerEl).display,
        chromePosition: getComputedStyle(chromeEl).position,
        chromeDisplay: getComputedStyle(chromeEl).display,
        navPosition: getComputedStyle(navEl).position,
        navBottom: getComputedStyle(navEl).bottom,
        mainBottom: mainRect.bottom,
        chromeBottom: chromeRect.bottom,
        chromeLeft: chromeRect.left,
        chromeRight: chromeRect.right,
        progressTop: progressRect.top,
        progressHeight: progressRect.height,
        progressLeft: progressRect.left,
        progressRight: progressRect.right,
        fillTop: fillRect.top,
      };
    });
    expect(geom.headerDisplay).toBe("contents");
    expect(geom.chromePosition).toBe("relative");
    expect(geom.chromeDisplay).toBe("flex");
    expect(geom.navPosition).toBe("sticky");
    expect(geom.navBottom).toBe("0px");
    expect(geom.progressHeight).toBe(2);
    expect(Math.abs(geom.progressTop - geom.chromeBottom)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(geom.fillTop - geom.chromeBottom)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(geom.progressLeft - geom.chromeLeft)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(geom.progressRight - geom.chromeRight)).toBeLessThanOrEqual(0.5);
    expect(geom.mainBottom - geom.progressTop).toBeGreaterThan(500);
  });

  test("coarse pointer 320 px at 200 % text keeps the full version stamp inside the row in both LTR and RTL", verification({
    component: "j3appbar", category: "reflow",
    states: ["idle", "wrap"], variants: ["phone-touch-ltr-320-200%", "phone-touch-rtl-320-200%"],
    note: "Chromium 412x915 touch (pointer: coarse): 320 px LTR and RTL bars at 200 % text with appVersion='China v21.1' wrap cleanly with row.scrollWidth <= clientWidth and the full version stamp contained inside the row while retaining aria-label and tooltip text.",
  }), async ({ page }) => {
    const root = await openFixture(page);
    await page.evaluate(() => window.setRootScale(2));
    try {
      for (const id of ["reflow-ltr", "reflow-rtl"]) {
        const host = root.locator(`[data-id="${id}"]`);
        const header = host.locator("header.j3-app-bar");
        const row = host.locator(".j3-app-bar-row");
        const stamp = host.locator("small.j3-app-bar-version");
        await expect(row).toHaveAttribute("data-fit", "full");
        await expect(row).toHaveAttribute("data-wrap", "true");
        await expect(stamp).toBeVisible();

        const metrics = await header.evaluate(el => {
          const rowEl = el.querySelector(".j3-app-bar-row");
          const stampEl = el.querySelector("small.j3-app-bar-version");
          const fullSpan = el.querySelector(".j3-app-bar-stamp-full");
          const tooltipEl = el.querySelector('[role="tooltip"]');
          const rowBounds = rowEl.getBoundingClientRect();
          const stampRect = stampEl.getBoundingClientRect();
          const fullRect = fullSpan.getBoundingClientRect();
          const offenders = [];
          for (const child of rowEl.querySelectorAll(":scope > *, .j3-app-bar-end > *, .j3-app-bar-version")) {
            if (child.closest(".j3-popover-panel")) continue;
            const r = child.getBoundingClientRect();
            if (!r.width) continue;
            if (r.left < rowBounds.left - 0.5 || r.right > rowBounds.right + 0.5) {
              offenders.push({
                tag: child.tagName,
                cls: child.className,
                left: r.left,
                right: r.right,
                rowLeft: rowBounds.left,
                rowRight: rowBounds.right,
              });
            }
          }
          return {
            headerWidth: el.getBoundingClientRect().width,
            headerOverflowX: el.scrollWidth - el.clientWidth,
            rowOverflowX: rowEl.scrollWidth - rowEl.clientWidth,
            stampLeft: stampRect.left,
            stampRight: stampRect.right,
            fullLeft: fullRect.left,
            fullRight: fullRect.right,
            rowLeft: rowBounds.left,
            rowRight: rowBounds.right,
            ariaLabel: stampEl.getAttribute("aria-label"),
            tooltipText: tooltipEl?.textContent?.trim() ?? "",
            offenders,
          };
        });
        expect(metrics.headerWidth).toBeLessThanOrEqual(320.5);
        expect(metrics.headerOverflowX).toBeLessThanOrEqual(0);
        expect(metrics.rowOverflowX).toBeLessThanOrEqual(0);
        expect(metrics.stampLeft).toBeGreaterThanOrEqual(metrics.rowLeft - 0.5);
        expect(metrics.stampRight).toBeLessThanOrEqual(metrics.rowRight + 0.5);
        expect(metrics.fullLeft).toBeGreaterThanOrEqual(metrics.rowLeft - 0.5);
        expect(metrics.fullRight).toBeLessThanOrEqual(metrics.rowRight + 0.5);
        expect(metrics.ariaLabel).toContain("China v21.1");
        expect(metrics.tooltipText).toBe(metrics.ariaLabel);
        expect(metrics.offenders).toEqual([]);
      }
    } finally {
      await page.evaluate(() => window.setRootScale(1));
    }
  });
});

test("J3AppBar hydrates SSR markup with zero hydration warnings and interactive tabs + tooltip", verification({
  component: "j3appbar", category: "rendering",
  states: ["idle", "route-navigating"], variants: ["ssr"],
  note: "Chromium: renders J3AppBar + J3Tabs + J3RouteProgress via renderToString, hydrates via createSSRApp, verifies zero console errors/warnings.",
}), async ({ page }) => {
  const warnings = [];
  page.on("console", msg => {
    if (msg.type() === "warning" || msg.type() === "error") warnings.push(msg.text());
  });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/app-bar-ssr.ts").then(() => undefined));
  const ssrHtml = await page.evaluate(() => window.ssrHtml);
  expect(ssrHtml).toContain('data-j3-cmp="J3AppBar"');
  expect(ssrHtml).toContain('data-fit="full"');

  await page.evaluate(() => window.hydrate());
  const logsTab = page.locator('#ssr-app-bar [role="tab"]').nth(1);
  await logsTab.click();
  await expect(page.locator("#ssr-selected")).toHaveText("Logs");
  await page.keyboard.press("Tab");
  const stamp = page.locator("#ssr-app-bar small.j3-app-bar-version");
  await expect(stamp).toBeFocused();
  const tip = page.locator("#ssr-app-bar .j3-tooltip-tip");
  await expect(tip).toBeVisible();
  await expect(tip).toContainText("Dev v4.0");
  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();
  expect(warnings).toEqual([]);
});

// v1.38's final cascade at the dense steps, from design/docs-site-v1.38.html: a bar rendered outside the docs containers
// (A15) with data-fit set, its controls cloned from their own docs pages (html:1115, 1121-1129, 1437, 2199). v1.38's own #gallery-shell bar reads
// data-fit="dense" from 390 px down to 320 px, and its "Auto" switch is 44 x 24 px there with the values below (A189). The picker
// measures 65 px wide there with the kit's Hack font, which v1.38 names but does not embed: a 5ch value (35 px), a 4 px gap, the 8 px chevron, 16 px padding and the frame.
const DENSE = {
  hiddenLabel: { position: "absolute", clipPath: "inset(50%)", height: "1px" },
  switch: { paddingInline: "2px", justifyContent: "center", minWidth: "44px", width: 44, height: 24 },
  picker: { paddingInline: "8px", minWidth: "44px", maxWidth: "72px", width: 65, gap: "4px" },
  buttonPadding: "8px",
  tabPadding: "6px",
};

const openDense = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/app-bar-dense.ts").then(() => undefined));
  const root = page.locator("#app-bar-dense-fixture");
  await expect(root).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  return root;
};

/** Narrows the bars 4 px at a time until one reaches the step on a single row, as a resized window would. */
const narrowTo = (page, id, step) => page.evaluate(async ([id, step]) => {
  const row = document.querySelector(`[data-id="${id}"] .j3-app-bar-row`);
  const frame = () => new Promise(done => requestAnimationFrame(done));
  for (let px = 1000; px >= 120; px -= 4) {
    window.setDenseWidth(px);
    await frame();
    await frame();
    if (row.dataset.fit === step && !row.dataset.wrap) return px;
  }
  return null;
}, [id, step]);

const readDense = bar => bar.evaluate(el => {
  const css = (selector, ...names) => {
    const node = el.querySelector(selector);
    const style = getComputedStyle(node);
    return Object.fromEntries(names.map(name => [name, style[name]]));
  };
  const box = selector => {
    const { width, height } = el.querySelector(selector).getBoundingClientRect();
    return { width, height };
  };
  const row = el.querySelector(".j3-app-bar-row");
  return {
    switch: { ...css(".j3-switch", "paddingInline", "justifyContent", "minWidth"), ...box(".j3-switch") },
    switchLabel: css(".j3-switch-label", "position", "clipPath", "width", "height"),
    picker: {
      ...css(".j3-select-trigger", "paddingInline", "minWidth", "maxWidth"),
      width: Math.round(box(".j3-select-trigger").width),
      ...css(".j3-select-content", "gap"),
    },
    selectLabel: css(".j3-select-label", "position", "clipPath", "width", "height"),
    value: (() => {
      const node = el.querySelector(".j3-select-value");
      const probe = node.appendChild(document.createElement("i"));
      probe.style.cssText = "position: absolute; width: 5ch";
      const fiveCh = probe.getBoundingClientRect().width;
      probe.remove();
      return { ellipsis: getComputedStyle(node).textOverflow, cut: node.scrollWidth > node.clientWidth, within: node.getBoundingClientRect().width <= fiveCh + 0.1 };
    })(),
    rowOverflow: row.scrollWidth - row.clientWidth,
  };
});

test("J3AppBar's dense step squeezes its switch and select through their density hooks and keeps both names", verification({
  component: "j3appbar", category: "appearance",
  states: ["dense"], variants: ["inline-menu"],
  note: "Chromium: a bar with an inline J3Menu narrowed to data-fit=dense on one row gives J3Switch, J3Select and J3Button v1.38's final computed values, with both hidden labels still naming their controls and no row overflow from the hidden text.",
}), async ({ page }) => {
  const root = await openDense(page);
  expect(await narrowTo(page, "dense", "dense")).not.toBeNull();
  const bar = root.locator('[data-id="dense"]');
  expect(await readDense(bar)).toEqual({
    switch: DENSE.switch,
    switchLabel: { ...DENSE.hiddenLabel, width: "0px" },
    picker: DENSE.picker,
    selectLabel: { ...DENSE.hiddenLabel, width: "1px" },
    value: { ellipsis: "ellipsis", cut: true, within: true },
    rowOverflow: 0,
  });
  expect(await bar.locator(".j3-button--danger").evaluate(el => getComputedStyle(el).paddingInline)).toBe(DENSE.buttonPadding);

  const strict = bar.getByRole("switch", { name: "Strict mode", exact: true });
  await expect(strict).toHaveAttribute("aria-checked", "false");
  await strict.click();
  await expect(strict).toHaveAttribute("aria-checked", "true");
  await expect(bar.getByRole("switch", { name: "Follow the newest entries", exact: true })).toHaveCount(1);
  await expect(bar.getByRole("button", { name: "Environment Production", exact: true })).toHaveCount(1);
});

test("J3AppBar's fallback-dense step draws tabs with 6 px side padding and leaves the switch label visible", verification({
  component: "j3appbar", category: "appearance",
  states: ["fallback-dense"], variants: ["inline-tabs"],
  note: "Chromium: a bar with no inline menu narrowed to data-fit=fallback-dense on one row gives J3Tabs and J3Select v1.38's final computed values, keeps the switch label visible as v1.38 does, and keeps the tab ink on the selected tab.",
}), async ({ page }) => {
  const root = await openDense(page);
  expect(await narrowTo(page, "fallback-dense", "fallback-dense")).not.toBeNull();
  const bar = root.locator('[data-id="fallback-dense"]');
  const read = await readDense(bar);
  expect(read.picker).toEqual(DENSE.picker);
  expect(read.selectLabel).toEqual({ ...DENSE.hiddenLabel, width: "1px" });
  expect(read.switchLabel.position).toBe("static");
  expect(read.switch.minWidth).toBe("0px");
  expect(read.rowOverflow).toBe(0);
  expect(await bar.getByRole("tab").evaluateAll(tabs => tabs.map(tab => getComputedStyle(tab).paddingInline)))
    .toEqual([DENSE.tabPadding, DENSE.tabPadding]);
  await expect.poll(() => bar.locator(".j3-tabs-list").evaluate(list => {
    const tab = list.querySelector('[aria-selected="true"]').getBoundingClientRect();
    const ink = list.querySelector(".j3-tabs-ink").getBoundingClientRect();
    return Math.abs(tab.left - ink.left) <= 0.5 && Math.abs(tab.width - ink.width) <= 0.5;
  })).toBe(true);
});

test("J3Switch, J3Select and J3Tabs keep their shipped look with no density hook set", verification({
  component: "j3appbar", category: "appearance",
  states: ["default"], variants: ["hooks-unset"],
  note: "Chromium: the same controls outside a bar compute the shipped padding, widths and visible labels.",
}), async ({ page }) => {
  const root = await openDense(page);
  await page.evaluate(() => window.setDenseWidth(300));
  const read = await root.locator('[data-id="defaults"]').evaluate(el => {
    const css = (selector, ...names) => names.map(name => getComputedStyle(el.querySelector(selector))[name]);
    return {
      switch: css(".j3-switch", "paddingInline", "justifyContent", "minWidth"),
      switchLabel: css(".j3-switch-label", "position", "clipPath", "overflow"),
      trigger: css(".j3-select-trigger", "paddingInline", "minWidth", "maxWidth"),
      content: css(".j3-select-content", "gap"),
      value: css(".j3-select-value", "maxWidth"),
      selectLabel: css(".j3-select-label", "position", "clipPath", "overflow"),
      tab: css(".j3-tabs-tab", "paddingInline"),
      button: css(".j3-button", "paddingInline"),
    };
  });
  expect(read).toEqual({
    switch: ["2px", "start", "0px"],
    switchLabel: ["static", "none", "visible"],
    trigger: ["8px", "112px", "100%"],
    content: ["8px"],
    value: ["none"],
    selectLabel: ["static", "none", "visible"],
    tab: ["8px"],
    button: ["8px"],
  });
});

test("J3AppBar pads its row 6 px above and below at every step for a picker that draws its own label", verification({
  component: "j3appbar", category: "appearance",
  states: ["full", "dense"], variants: ["labelled-picker", "unlabelled-picker", "no-picker"],
  note: "Chromium: v1.38 html:903 (A179, A185) read as computed padding at full and dense. v1.38's gallery bar draws no picker label and keeps 0 and 34 px; no v1.38 page shows a drawn one, so v1.38's label element was added to that bar by hand for the measurement (A186): the row is then its tallest child plus 12 px (57.25 at full, 44 around a 32 px button below). Not a parity capture.",
}), async ({ page }) => {
  const root = await openDense(page);
  const row = id => root.locator(`[data-id="${id}"] .j3-app-bar-row`).evaluate(el => {
    const { paddingTop, paddingBottom } = getComputedStyle(el);
    const height = el.getBoundingClientRect().height;
    const tallest = Math.max(...[...el.children].map(child => child.getBoundingClientRect().height));
    return { fit: el.dataset.fit, paddingTop, paddingBottom, height, around: height - tallest };
  });
  expect(await row("dense")).toMatchObject({ fit: "full", paddingTop: "6px", paddingBottom: "6px", around: 12 });
  expect(await row("in-dialog")).toMatchObject({ paddingTop: "6px", paddingBottom: "6px", around: 12 });
  for (const id of ["unlabelled", "no-picker"]) {
    expect(await row(id)).toMatchObject({ fit: "full", paddingTop: "0px", paddingBottom: "0px", height: 34 });
  }
  expect(await narrowTo(page, "dense", "dense")).not.toBeNull();
  expect(await row("dense")).toMatchObject({ fit: "dense", paddingTop: "6px", paddingBottom: "6px", around: 12 });
  for (const id of ["unlabelled", "no-picker"]) {
    expect(await row(id)).toMatchObject({ paddingTop: "0px", paddingBottom: "0px" });
  }
});

test("J3AppBar's dense step leaves a filled multiselect's frame and an opened popover's controls alone", verification({
  component: "j3appbar", category: "appearance",
  states: ["dense"], variants: ["filled-multiselect", "popover-in-bar"],
  note: "Chromium: at data-fit=dense a filled J3Multiselect's frame still holds its chips and chevron, and a popover opened from the row shows its J3Select label, J3Switch label and J3Tabs padding as shipped without changing the bar's height. Not a parity capture.",
}), async ({ page }) => {
  const root = await openDense(page);
  expect(await narrowTo(page, "overlay", "dense")).not.toBeNull();
  const bar = root.locator('[data-id="overlay"]');
  const row = bar.locator(".j3-app-bar-row");
  const frame = await bar.locator(".j3-multiselect").evaluate(el => {
    const box = selector => el.querySelector(selector).getBoundingClientRect();
    const [trigger, chip, end] = [box(".j3-multiselect-trigger"), box(".j3-chip"), box(".j3-select-end")];
    return { chipInside: chip.right <= trigger.right, chevronClear: chip.right <= end.left, wide: trigger.width > 72 };
  });
  expect(frame).toEqual({ chipInside: true, chevronClear: true, wide: true });

  const size = () => row.evaluate(el => [getComputedStyle(el).paddingTop, el.getBoundingClientRect().height, el.dataset.fit]);
  const closed = await size();
  expect(closed[0]).toBe("0px");
  await page.evaluate(() => window.setOverlayOpen(true));
  const panel = bar.locator(".j3-popover-panel").filter({ has: page.locator(".j3-switch") });
  await expect(panel).toBeVisible();
  expect(await panel.evaluate(el => {
    const css = (selector, name) => getComputedStyle(el.querySelector(selector))[name];
    return {
      selectLabel: css(".j3-select-label", "position"), triggerMin: css(".j3-select-trigger", "minWidth"),
      triggerMax: css(".j3-select-trigger", "maxWidth"), switchLabel: css(".j3-switch-label", "position"),
      switchMin: css(".j3-switch", "minWidth"), tab: css('[role="tab"]', "paddingInline"),
    };
  })).toEqual({ selectLabel: "static", triggerMin: "112px", triggerMax: "100%", switchLabel: "static", switchMin: "0px", tab: "8px" });
  expect(await size()).toEqual(closed);
});

test("a button that is a picker's own trigger is in the app bar's row (A18 B1, #579)", verification({
  component: "j3appbar", category: "appearance",
  states: ["default"], variants: ["picker-button"],
  note: "The row state and the computed icon colour in Chromium. As in v1.38 the whole bar is one row, so the icon takes the button's own colour.",
}), async ({ page }) => {
  const root = await openDense(page);
  const button = root.locator('[data-id="picker-button"] button[aria-label="Workspace"]');
  await expect(button).toHaveAttribute("data-j3-in-row", "");
  const [icon, own] = await button.evaluate(el => [getComputedStyle(el.querySelector('[data-j3-cmp="J3Icon"]')).color, getComputedStyle(el).color]);
  expect(icon).toBe(own);
});

/** The bar at a width: its step, how many lines the end group's controls take, and how far anything leaves the frame. */
const readWrapped = (page, id, px) => page.evaluate(async ([id, px]) => {
  const frame = () => new Promise(done => requestAnimationFrame(done));
  window.setDenseWidth(px);
  for (let i = 0; i < 4; i += 1) await frame();
  const root = document.querySelector(`[data-id="${id}"] .j3-app-bar`);
  const row = root.querySelector(".j3-app-bar-row");
  const boxes = selector => [...root.querySelectorAll(selector)]
    .filter(el => !el.closest(".j3-popover-panel")).map(el => el.getBoundingClientRect()).filter(box => box.width);
  const lines = [];
  for (const box of boxes(".j3-app-bar-end > :not(.j3-cluster), .j3-app-bar-end .j3-cluster > *").sort((a, b) => a.top - b.top)) {
    const line = lines.at(-1);
    if (line && box.top < line.bottom) line.bottom = Math.min(line.bottom, box.bottom);
    else lines.push({ bottom: box.bottom });
  }
  const bounds = root.getBoundingClientRect();
  const out = boxes(".j3-app-bar-row > *, .j3-app-bar-end > *, .j3-app-bar-end .j3-cluster > *")
    .map(box => Math.max(bounds.left - box.left, box.right - bounds.right));
  return { wrap: row.dataset.wrap === "true", fit: row.dataset.fit, endLines: lines.length, outside: Math.max(0, ...out), height: bounds.height };
}, [id, px]);

test("a wrapped app bar keeps its end group on one line while any step can (A274)", verification({
  component: "j3appbar", category: "reflow",
  states: ["wrap"], variants: ["gallery-360", "tabs", "narrower-than-dense"],
  note: "Chromium, fine pointer, LTR. 310 px is the bar's width on v1.38's 360 px gallery page, where v1.38 itself leaves its frame. The kit's own rule, not a parity capture.",
}), async ({ page }) => {
  await openDense(page);
  for (const id of ["gallery", "wrapped-tabs"]) {
    const bar = await readWrapped(page, id, 310);
    expect(bar, `${id}: ${JSON.stringify(bar)}`).toMatchObject({ wrap: true, endLines: 1, outside: 0 });
  }
  expect((await readWrapped(page, "gallery", 310)).height).toBeLessThanOrEqual(72);
  // Not even dense holds the end group here: it breaks, at dense, inside the frame.
  expect(await readWrapped(page, "gallery", 200)).toMatchObject({ wrap: true, fit: "dense", outside: 0 });
  expect((await readWrapped(page, "gallery", 200)).endLines).toBeGreaterThan(1);
});

test("the app bar picks the same steps with reduced motion as without (#579)", verification({
  component: "j3appbar", category: "motion",
  states: ["dense", "fallback-dense"], variants: ["gallery-384", "reduced-motion"],
  note: "Chromium, fine pointer. 334 px is the bar's width on v1.38's gallery page at 384 px, where its dense step fits on one row. Reduced motion gives every element a 0.01 ms transition, which must not reach the sizes the bar reads.",
}), async ({ page }) => {
  const seen = [];
  for (const reducedMotion of ["no-preference", "reduce"]) {
    await page.emulateMedia({ reducedMotion });
    await openDense(page);
    expect(await readWrapped(page, "gallery", 334), reducedMotion).toMatchObject({ wrap: false, fit: "dense", endLines: 1, outside: 0, height: 36 });
    seen.push([await narrowTo(page, "dense", "dense"), await narrowTo(page, "fallback-dense", "fallback-dense")]);
  }
  expect(seen[0]).not.toContain(null);
  expect(seen[1]).toEqual(seen[0]);
});

test("the app bar keeps its controls inside when the window is narrowed with reduced motion (#368)", verification({
  component: "j3appbar", category: "reflow",
  states: ["full", "wrap"], variants: ["gallery-360", "narrowing", "widening", "reduced-motion"],
  note: "Chromium, fine pointer. The bar's widths on the gallery page at 1440, 360 and 320 px, one after the other in one page, with and without reduced motion.",
}), async ({ page }) => {
  const seen = [];
  for (const reducedMotion of ["no-preference", "reduce"]) {
    await page.emulateMedia({ reducedMotion });
    await openDense(page);
    const steps = [];
    for (const px of [930, 310, 270, 310, 930, 310]) {
      const bar = await readWrapped(page, "gallery", px);
      expect(bar.outside, `${reducedMotion} ${px}: ${JSON.stringify(bar)}`).toBe(0);
      steps.push(bar);
    }
    seen.push(steps);
  }
  expect(seen[0][1]).toMatchObject({ wrap: true, endLines: 1 });
  expect(seen[1]).toEqual(seen[0]);
});

test("the app bar reads its version stamp's size at once with reduced motion (#579)", verification({
  component: "j3appbar", category: "motion",
  states: ["full", "compact"], variants: ["narrowing", "widening", "reduced-motion"],
  note: "Chromium, fine pointer. The stamp is smaller from the compact step down; the bar is narrowed and widened through both, with and without reduced motion.",
}), async ({ page }) => {
  const seen = [];
  for (const reducedMotion of ["no-preference", "reduce"]) {
    await page.emulateMedia({ reducedMotion });
    await openDense(page);
    seen.push(await page.evaluate(async () => {
      const row = document.querySelector('[data-id="fallback-dense"] .j3-app-bar-row');
      const frame = () => new Promise(done => requestAnimationFrame(done));
      const steps = [];
      const at = async px => {
        window.setDenseWidth(px);
        await frame();
        await frame();
        steps.push(`${px} ${row.dataset.fit}`);
      };
      for (let px = 800; px >= 400; px -= 4) await at(px);
      for (let px = 400; px <= 800; px += 4) await at(px);
      return steps;
    }));
  }
  expect(seen[0].some(step => step.endsWith(" full"))).toBe(true);
  expect(seen[0].some(step => step.endsWith(" compact"))).toBe(true);
  expect(seen[1]).toEqual(seen[0]);
});

test("a dialog opened from an app bar is not part of its row (#579)", verification({
  component: "j3appbar", category: "structure",
  states: ["open"], variants: ["dialog-in-slot"],
  note: "Chromium, fine pointer. A dialog renders in place, so it stays a descendant of the bar: its lone button keeps the standalone look, it is no neighbour for the bar's only button, and it does not change the step of a wrapped bar.",
}), async ({ page }) => {
  const root = await openDense(page);
  const only = root.locator('[data-id="one-button"] [data-id="only"]');
  await expect(only).toBeVisible();
  await expect(only).not.toHaveAttribute("data-j3-in-row");
  await page.evaluate(() => window.setBarDialog("one-button"));
  const dialog = root.locator('[data-id="one-button"] dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('[data-id="paired"]')).toHaveAttribute("data-j3-in-row", "");
  await expect(dialog.locator('[data-id="alone"]')).not.toHaveAttribute("data-j3-in-row");
  await expect(only).not.toHaveAttribute("data-j3-in-row");
  await page.evaluate(() => window.setBarDialog(""));
  await expect(dialog).toBeHidden();

  // The widest wrapped bar whose step is not the last one: an open dialog must not push it there.
  let width = 700;
  let step;
  for (; width >= 310; width -= 10) {
    step = await readWrapped(page, "wrapped-tabs", width);
    if (step.wrap && step.fit !== "dense") break;
  }
  const closed = await readWrapped(page, "wrapped-tabs", width - 1);
  expect(closed.wrap && closed.fit !== "dense", JSON.stringify([width, step, closed])).toBe(true);
  await readWrapped(page, "wrapped-tabs", width);
  await page.evaluate(() => window.setBarDialog("wrapped-tabs"));
  await expect(root.locator('[data-id="wrapped-tabs"] dialog')).toBeVisible();
  // A new width makes the bar measure again.
  expect(await readWrapped(page, "wrapped-tabs", width - 1)).toMatchObject({ wrap: true, fit: closed.fit });
});
