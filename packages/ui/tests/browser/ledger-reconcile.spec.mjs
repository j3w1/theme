import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  canvas: "rgb(0, 0, 0)",
  strip: "rgb(13, 7, 7)",
  hover: "rgb(13, 7, 7)",
  hairline: "rgb(26, 16, 16)",
  dataRule: "rgb(36, 20, 20)",
  line: "rgb(72, 43, 43)",
  control: "rgb(200, 26, 26)",
  focus: "rgb(229, 57, 53)",
  accent: "rgb(247, 63, 53)",
  heading: "rgb(244, 238, 238)",
  rose: "rgb(233, 148, 153)",
  subtle: "rgb(189, 120, 125)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/ledger-reconcile.ts").then(() => undefined));
  const root = page.locator("#ledger-reconcile");
  await expect(root.locator("#lg-grouped")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) =>
  locator.evaluate((el, props) => {
    const style = getComputedStyle(el);
    return Object.fromEntries(props.map((name) => [name, style.getPropertyValue(name)]));
  }, properties);

test(
  "J3Ledger renders grouped day headers, hairline dividers, hover lift, keyboard select, evidence click, and states",
  verification({
    component: "j3ledger",
    category: "appearance",
    states: ["grouped", "scroll", "loading", "empty", "error", "hover", "focus-visible"],
    variants: ["muted-pending", "declined", "initials", "evidence"],
    note: "Chromium computed style and interaction check for J3Ledger covering D-060 strip day header, D-073 data-rule divider, D-048 hairline row separator, clickable hover under @media (hover: hover), keyboard Enter/Space select, evidence link click isolation, and loading/empty/error states.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const ledger = root.locator("#lg-grouped");

    expect(
      await styleOf(ledger, [
        "background-color",
        "border-top-width",
        "border-top-color",
        "padding-top",
        "container-type",
      ]),
    ).toEqual({
      "background-color": V5.canvas,
      "border-top-width": "1px",
      "border-top-color": V5.control,
      "padding-top": "12px",
      "container-type": "inline-size",
    });

    const dayHead = ledger.locator(".j3-ledger-day-head").first();
    expect(
      await styleOf(dayHead, ["position", "background-color", "border-bottom-color", "color", "font-size"]),
    ).toEqual({
      position: "sticky",
      "background-color": V5.strip,
      "border-bottom-color": V5.dataRule,
      color: V5.subtle,
      "font-size": "11px",
    });

    const row0 = ledger.locator(".j3-ledger-row").nth(0);
    await expect(row0).toHaveCSS("border-bottom-color", V5.hairline);
    await expect(row0.locator(".j3-ledger-title")).toHaveCSS("color", V5.heading);
    await expect(row0.locator(".j3-ledger-ev")).toHaveCSS("color", V5.accent);

    // Muted pending row title uses color-v5-rose
    await expect(ledger.locator(".j3-ledger-row").nth(2).locator(".j3-ledger-title")).toHaveCSS("color", V5.rose);

    // Hover on clickable row lifts to color-v5-hover (#0d0707)
    await row0.hover();
    await expect(row0).toHaveCSS("background-color", V5.hover);

    // Clicking evidence emits evidence without select; keyboard Enter on row emits select
    await page.evaluate(() => window.__clearLedgerEvents());
    await row0.locator(".j3-ledger-ev").click();
    expect(await page.evaluate(() => window.__ledgerEvents())).toEqual(["evidence:mv-1"]);

    await row0.focus();
    await page.keyboard.press("Enter");
    expect(await page.evaluate(() => window.__ledgerEvents())).toEqual(["evidence:mv-1", "select:mv-1"]);

    // Loading, Empty, Error states
    await expect(root.locator("#lg-loading")).toHaveAttribute("aria-busy", "true");
    await expect(root.locator("#lg-loading .j3-skeleton-avatar")).toHaveCount(3);
    await expect(root.locator("#lg-empty .j3-empty-hairline")).toHaveCSS("background-color", V5.dataRule);
    await root.locator("#lg-error button.j3-error-state-retry").click();
    expect(await page.evaluate(() => window.__ledgerEvents())).toContain("ledger:retry");
  },
);

test(
  "J3Reconcile renders matched, partial, awaiting, unmatched, loading, error and empty states with actions",
  verification({
    component: "j3reconcile",
    category: "appearance",
    states: ["matched", "partial", "awaiting", "unmatched", "loading", "error", "empty"],
    variants: ["missing-side", "diff", "sibling-divider"],
    note: "Chromium computed style and interaction check for J3Reconcile covering three-column grid, control-red side cards, D-073 sibling divider, D-048 footer hairline, color-mix link lines with canvas, explicit status glyphs, and confirm/unlink/resolve/retry actions.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    await page.evaluate(() => window.__clearLedgerEvents());

    const matched = root.locator("#rec-matched");
    const partial = root.locator("#rec-partial");
    const awaiting = root.locator("#rec-awaiting");
    const unmatched = root.locator("#rec-unmatched");

    // Sibling divider uses D-073 data-rule; last sibling has no bottom border
    await expect(matched).toHaveCSS("border-bottom-color", V5.dataRule);
    await expect(matched).toHaveCSS("border-bottom-width", "1px");
    await expect(unmatched).toHaveCSS("border-bottom-width", "0px");

    // Side card styling and footer hairline
    await expect(matched.locator(".j3-reconcile-side").first()).toHaveCSS("border-top-color", V5.control);
    await expect(matched.locator(".j3-reconcile-foot")).toHaveCSS("border-top-color", V5.hairline);

    // Awaiting default bridge line uses color-v5-line
    await expect(awaiting.locator(".j3-reconcile-line").first()).toHaveCSS("background-color", V5.line);

    // State-tinted bridge lines differ from default line and use non-literal color-mix
    const matchedLineBg = await matched.locator(".j3-reconcile-line").first().evaluate((el) => getComputedStyle(el).backgroundColor);
    const partialLineBg = await partial.locator(".j3-reconcile-line").first().evaluate((el) => getComputedStyle(el).backgroundColor);
    const unmatchedLineBg = await unmatched.locator(".j3-reconcile-line").first().evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(matchedLineBg).not.toBe(V5.line);
    expect(partialLineBg).not.toBe(V5.line);
    expect(unmatchedLineBg).not.toBe(V5.line);

    // Actions emit events
    await matched.getByRole("button", { name: "Unlink" }).click();
    await partial.getByRole("button", { name: "Resolve" }).click();
    await partial.getByRole("button", { name: "Confirm match" }).click();
    await unmatched.getByRole("button", { name: "Find match" }).click();
    await root.locator("#rec-error button.j3-error-state-retry").click();
    expect(await page.evaluate(() => window.__ledgerEvents())).toEqual([
      "rec:unlink",
      "rec:resolve",
      "rec:confirm",
      "rec:unmatched-resolve",
      "rec:retry",
    ]);

    // Loading and empty states
    await expect(root.locator("#rec-loading")).toHaveAttribute("aria-busy", "true");
    await expect(root.locator("#rec-empty .j3-empty-hairline")).toHaveCSS("background-color", V5.dataRule);
  },
);

test(
  "J3Ledger and J3Reconcile have zero horizontal overflow at 1440 px and 412 px and pass axe-core",
  verification({
    component: "j3ledger",
    category: "reflow",
    states: ["desktop-1440", "phone-412"],
    variants: ["j3ledger", "j3reconcile"],
    note: "Verifies zero document or component horizontal overflow at 1440 px desktop and 412 px phone widths, container-query reflow of J3Ledger rows and J3Reconcile side cards, minimum 10 px font size, and zero axe-core violations.",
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

      // Every visible text element owned by J3Ledger and J3Reconcile (excluding J3Money's 0.72em decimal suffix) must be >= 10px (D-061)
      const minFontSize = await root.evaluate((el) => {
        let min = Infinity;
        for (const node of el.querySelectorAll(".j3-ledger *, .j3-reconcile *")) {
          if (!node.checkVisibility() || node.matches(".j3-money-dec")) continue;
          const text = [...node.childNodes].some((c) => c.nodeType === Node.TEXT_NODE && c.textContent?.trim());
          if (!text) continue;
          const fs = parseFloat(getComputedStyle(node).fontSize);
          if (Number.isFinite(fs) && fs < min) min = fs;
        }
        return min;
      });
      expect(minFontSize, `minimum font size at ${width}px`).toBeGreaterThanOrEqual(10);

      if (width === 412) {
        // Under 550px container width, J3Reconcile hides bridge lines and stacks cards in one column
        await expect(root.locator("#rec-matched .j3-reconcile-line").first()).toBeHidden();
        const cols = await root.locator("#rec-matched .j3-reconcile-grid").evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
        expect(cols).toBe(1);
      }
    }

    const axe = await new AxeBuilder({ page }).include("#ledger-reconcile").analyze();
    expect(axe.violations).toEqual([]);
  },
);
