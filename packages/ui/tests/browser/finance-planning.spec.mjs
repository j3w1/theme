import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  canvas: "rgb(0, 0, 0)",
  hover: "rgb(13, 7, 7)",
  hairline: "rgb(26, 16, 16)",
  track: "rgb(36, 20, 20)",
  dataRule: "rgb(36, 20, 20)",
  control: "rgb(200, 26, 26)",
  focus: "rgb(229, 57, 53)",
  accent: "rgb(247, 63, 53)",
  heading: "rgb(244, 238, 238)",
  moneyIn: "rgb(130, 217, 160)",
  moneyOut: "rgb(240, 113, 120)",
  gold: "rgb(242, 198, 114)",
  violet: "rgb(217, 166, 255)",
  text: "rgb(233, 148, 153)",
  rose: "rgb(233, 148, 153)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/finance-planning.ts").then(() => undefined));
  const root = page.locator("#finance-planning");
  await expect(root.locator("#alloc-populated")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) =>
  locator.evaluate((el, props) => {
    const style = getComputedStyle(el);
    return Object.fromEntries(props.map((name) => [name, style.getPropertyValue(name)]));
  }, properties);

test(
  "J3AllocationSplit, J3CashFlow, J3Budget, and J3PnLCalendar apply approved v5 tokens and state chrome",
  verification({
    component: "j3allocationsplit",
    category: "appearance",
    states: ["populated", "loading", "empty", "error", "on-track", "near-limit", "over-budget"],
    variants: ["j3allocationsplit", "j3cashflow", "j3budget", "j3pnlcalendar"],
    note: "Chromium computed-style check for C3-18: Analyst A122(3) .j3-allocation-split-bar on color-v5-track, D-048 hairline cashflow tracks and inspect/detail borders, D-073 empty hairlines, budget ring/bar track and pace-mark colours, heatmap cell color-mix tokens, and >= 24x24 CSS px interactive hit targets.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    // 1. J3AllocationSplit: A122(3) track background, allowlisted segment colours, D-073 empty hairline
    const alloc = root.locator("#alloc-populated");
    expect(
      await styleOf(alloc, ["background-color", "border-top-color", "container-type"]),
    ).toEqual({
      "background-color": V5.canvas,
      "border-top-color": V5.control,
      "container-type": "inline-size",
    });
    await expect(alloc.locator(".j3-allocation-split-bar")).toHaveCSS("background-color", V5.track);
    await expect(alloc.locator(".j3-allocation-split-seg").nth(0)).toHaveCSS("background-color", V5.moneyIn);
    await expect(alloc.locator(".j3-allocation-split-seg").nth(1)).toHaveCSS("background-color", V5.gold);
    await expect(alloc.locator(".j3-allocation-split-seg").nth(2)).toHaveCSS("background-color", V5.violet);
    await expect(alloc.locator(".j3-allocation-split-seg").nth(3)).toHaveCSS("background-color", V5.rose);
    await expect(alloc.locator(".j3-allocation-split-seg").nth(4)).toHaveCSS("background-color", V5.accent);
    await expect(root.locator("#alloc-empty .j3-empty-hairline")).toHaveCSS("background-color", V5.dataRule);

    // Interactive row buttons meet >= 24x24 CSS px hit target
    const allocRowBox = await alloc.locator("button.j3-allocation-split-row").first().boundingBox();
    expect(allocRowBox.width).toBeGreaterThanOrEqual(24);
    expect(allocRowBox.height).toBeGreaterThanOrEqual(24);

    // 2. J3CashFlow: hairline tracks, money-in/money-out bars, inspect top border
    const cf = root.locator("#cf-populated");
    await expect(cf.locator(".j3-cash-flow-track").first()).toHaveCSS("background-color", V5.hairline);
    await expect(cf.locator(".j3-cash-flow-bar--in").first()).toHaveCSS("background-color", V5.moneyIn);
    await expect(cf.locator(".j3-cash-flow-bar--out").first()).toHaveCSS("background-color", V5.moneyOut);
    const cfCol0 = cf.locator("button.j3-cash-flow-col").first();
    await expect(cfCol0).toHaveCSS("color", V5.text);
    const cfColBox = await cfCol0.boundingBox();
    expect(cfColBox.width).toBeGreaterThanOrEqual(24);
    expect(cfColBox.height).toBeGreaterThanOrEqual(24);
    await cfCol0.click();
    await expect(cf.locator(".j3-cash-flow-inspect")).toHaveCSS("border-top-color", V5.hairline);
    await expect(root.locator("#cf-empty .j3-empty-hairline")).toHaveCSS("background-color", V5.dataRule);

    // 3. J3Budget: track, ring track, pace mark, and semantic state colours
    const bgt = root.locator("#bgt-on-track");
    await expect(bgt.locator(".j3-budget-bar-track")).toHaveCSS("background-color", V5.track);
    await expect(bgt.locator(".j3-budget-ring-track")).toHaveCSS("stroke", V5.track);
    await expect(bgt.locator(".j3-budget-ring-fill")).toHaveCSS("stroke", V5.moneyIn);
    await expect(bgt.locator(".j3-budget-pace-mark")).toHaveCSS("background-color", V5.heading);
    await expect(bgt.locator(".j3-budget-pace-mark")).toHaveCSS("border-top-color", V5.canvas);
    await expect(root.locator("#bgt-near-limit .j3-budget-bar-fill")).toHaveCSS("background-color", V5.gold);
    await expect(root.locator("#bgt-over-budget .j3-budget-ring-fill")).toHaveCSS("stroke", V5.accent);
    await expect(root.locator("#bgt-empty .j3-empty-hairline")).toHaveCSS("background-color", V5.dataRule);

    // 4. J3PnLCalendar: flat track cell, gain/loss color-mix cells, detail top border
    const pnl = root.locator("#pnl-populated");
    await expect(pnl.locator('.j3-heat-cell[data-pnl="flat"]').first()).toHaveCSS("background-color", V5.track);
    const gainBg = await pnl.locator('.j3-heat-cell[data-pnl="in"]').first().evaluate((el) => getComputedStyle(el).backgroundColor);
    const lossBg = await pnl.locator('.j3-heat-cell[data-pnl="out"]').first().evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(gainBg).not.toBe(V5.track);
    expect(lossBg).not.toBe(V5.track);
    expect(gainBg).not.toBe(lossBg);

    const cellBox = await pnl.locator(".j3-heat-cell").first().boundingBox();
    expect(cellBox.width).toBeGreaterThanOrEqual(24);
    expect(cellBox.height).toBeGreaterThanOrEqual(24);
    await expect(root.locator("#pnl-empty .j3-empty-hairline")).toHaveCSS("background-color", V5.dataRule);
  },
);

test(
  "C3-18 keyboard journeys cover arrow navigation, Enter/Space selection, table toggles, and retry controls",
  verification({
    component: "j3pnlcalendar",
    category: "keyboard",
    states: ["focus-visible", "table-view", "selected"],
    variants: ["j3allocationsplit", "j3cashflow", "j3pnlcalendar"],
    note: "Verifies keyboard journeys across J3AllocationSplit rows, J3CashFlow period columns, J3PnLCalendar slider cells, View as table toggles, and error Retry actions.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    await page.evaluate(() => window.__clearFpEvents());

    // J3AllocationSplit: arrow navigation + Enter select + View as table toggle
    const allocRow0 = root.locator("#alloc-populated button.j3-allocation-split-row").first();
    await allocRow0.focus();
    await page.keyboard.press("ArrowDown");
    await expect(root.locator("#alloc-populated button.j3-allocation-split-row").nth(1)).toBeFocused();
    await page.keyboard.press("Enter");

    const allocToggle = root.locator("#alloc-populated button.j3-plot-toggle");
    await allocToggle.focus();
    await page.keyboard.press("Space");
    await expect(root.locator('#alloc-populated [data-j3-cmp="J3Table"]')).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(root.locator("#alloc-populated .j3-allocation-split-bar")).toBeVisible();

    // J3CashFlow: arrow navigation updates inspect readout + Enter select
    const cfCol0 = root.locator("#cf-populated button.j3-cash-flow-col").first();
    await cfCol0.focus();
    await expect(root.locator("#cf-populated .j3-cash-flow-inspect")).toContainText("Jul");
    await page.keyboard.press("ArrowRight");
    await expect(root.locator("#cf-populated .j3-cash-flow-inspect")).toContainText("Aug");
    await page.keyboard.press("Enter");

    // J3PnLCalendar: slider arrow navigation updates tooltip + Enter selects day + detail border
    const pnlSlider = root.locator('#pnl-populated .j3-plot-body[role="slider"]');
    await pnlSlider.focus();
    await page.keyboard.press("ArrowRight");
    await expect(root.locator("#pnl-populated .j3-plot-tip")).toContainText("Dec 2026 · 2");
    await page.keyboard.press("Enter");
    const detail = root.locator("#pnl-populated .j3-pnl-cal-detail");
    await expect(detail).toContainText("Dec 2026 2");
    await expect(detail).toHaveCSS("border-top-color", V5.hairline);

    // Retry buttons via keyboard
    await root.locator("#alloc-error button.j3-error-state-retry").focus();
    await page.keyboard.press("Enter");
    await root.locator("#cf-error button.j3-error-state-retry").focus();
    await page.keyboard.press("Space");

    expect(await page.evaluate(() => window.__fpEvents())).toEqual([
      "alloc:freight",
      "cf:Aug",
      "pnl:2",
      "alloc:retry",
      "cf:retry",
    ]);
  },
);

test(
  "C3-18 components have zero bounding-box overflow, satisfy D-061 + A122 0.72x decimal ratio, and pass axe-core at 1440 px and 412 px",
  verification({
    component: "j3budget",
    category: "reflow",
    states: ["desktop-1440", "phone-412"],
    variants: ["j3allocationsplit", "j3cashflow", "j3budget", "j3pnlcalendar"],
    note: "Verifies zero document/component bounding-box overflow, minimum 10 px non-decimal font size (D-061), explicit Analyst A122(2) 0.72x .j3-money-dec ratio assertion, and zero axe-core violations at both 1440 px and 412 px.",
  }),
  async ({ page }) => {
    for (const width of [1440, 412]) {
      await page.setViewportSize({ width, height: 900 });
      const root = await fixture(page);

      const overflow = await page.evaluate(() => ({
        docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        bodyOverflow: document.body.scrollWidth - document.body.clientWidth,
      }));
      expect(overflow.docOverflow, `document overflow at ${width}px`).toBeLessThanOrEqual(0);
      expect(overflow.bodyOverflow, `body overflow at ${width}px`).toBeLessThanOrEqual(0);

      // Component-level bounding-box overflow audit
      const boxViolations = await root.evaluate((el) => {
        const container = el.querySelector("#fp-body");
        const containerRect = container.getBoundingClientRect();
        const containerContentRight = containerRect.right - parseFloat(getComputedStyle(container).paddingRight);
        const failures = [];
        const selector = [
          ".j3-allocation-split",
          ".j3-cash-flow",
          ".j3-budget",
          ".j3-pnl-calendar",
          ".j3-allocation-split-row",
          ".j3-cash-flow-bars",
          ".j3-budget-body",
          ".j3-heat-calendar",
        ].join(", ");
        for (const cmp of el.querySelectorAll(selector)) {
          if (!cmp.checkVisibility()) continue;
          const r = cmp.getBoundingClientRect();
          if (cmp.scrollWidth > cmp.clientWidth + 1) {
            failures.push(`${cmp.id || cmp.className}: scrollWidth ${cmp.scrollWidth} > clientWidth ${cmp.clientWidth}`);
          }
          if (r.right > containerContentRight + 1) {
            failures.push(`${cmp.id || cmp.className}: right ${r.right} > container ${containerContentRight}`);
          }
        }
        return failures;
      });
      expect(boxViolations, `component bounding-box overflow at ${width}px`).toEqual([]);

      // D-061 minimum non-decimal font size >= 10 px AND explicit Analyst A122(2) 0.72x .j3-money-dec ratio
      const fontAudit = await root.evaluate((el) => {
        let minNonDec = Infinity;
        const decMismatches = [];
        let decChecked = 0;
        for (const node of el.querySelectorAll(".j3-allocation-split *, .j3-cash-flow *, .j3-budget *, .j3-pnl-calendar *")) {
          if (!node.checkVisibility()) continue;
          const text = [...node.childNodes].some((c) => c.nodeType === Node.TEXT_NODE && c.textContent?.trim());
          if (!text) continue;
          const fs = parseFloat(getComputedStyle(node).fontSize);
          if (!Number.isFinite(fs)) continue;
          if (node.matches(".j3-money-dec")) {
            const money = node.closest(".j3-money");
            const parentFs = money ? parseFloat(getComputedStyle(money).fontSize) : NaN;
            const expected = parentFs * 0.72;
            decChecked += 1;
            if (!Number.isFinite(expected) || Math.abs(fs - expected) > 0.1) {
              decMismatches.push({ text: node.textContent?.trim(), fs, parentFs, expected });
            }
          } else if (fs < minNonDec) {
            minNonDec = fs;
          }
        }
        return { minNonDec, decChecked, decMismatches };
      });
      expect(fontAudit.minNonDec, `minimum non-decimal font size at ${width}px`).toBeGreaterThanOrEqual(10);
      expect(fontAudit.decChecked, `visible .j3-money-dec nodes checked at ${width}px`).toBeGreaterThan(0);
      expect(fontAudit.decMismatches, `Analyst A122(2) 0.72x decimal font-size ratio at ${width}px`).toEqual([]);

      const axe = await new AxeBuilder({ page }).include("#finance-planning").analyze();
      expect(axe.violations, `axe violations at ${width}px`).toEqual([]);
    }
  },
);
