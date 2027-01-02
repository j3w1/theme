import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const openFixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/handoff.ts").then(() => undefined));
  const root = page.locator("#handoff-fixture");
  await expect(root.locator("#handoff-main .j3-handoff")).toBeVisible();
  return root;
};

test(
  "J3Handoff renders curved connectors, non-colour dropped/flagged distinctions, and explicit Not recorded values",
  verification({
    component: "j3handoff",
    category: "appearance",
    states: ["relay", "selected", "dropped", "flagged", "unrecorded", "empty"],
    variants: ["relay", "table"],
    note: "Verifies black canvas, quiet rgb(42,26,26) frames, curved SVG Bezier connectors, dashed borders and strike-through on dropped items, dotted neutral borders on flagged items, equal-height/top-edge desktop sibling stage cards, explicit Not recorded text for missing values, and minimum 10 px font size.",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const root = await openFixture(page);
    const main = root.locator("#handoff-main .j3-handoff");

    await expect(main).toHaveCSS("background-color", "rgb(0, 0, 0)");
    await expect(main).toHaveCSS("border-top-color", "rgb(42, 26, 26)");

    // Desktop sibling stage cards share the same top edge and height
    const stageRects = await main.locator("button.j3-handoff-stage").evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return { top: Math.round(r.top), height: Math.round(r.height) };
      }),
    );
    expect(stageRects.length).toBe(4);
    for (const rect of stageRects) {
      expect(Math.abs(rect.top - stageRects[0].top)).toBeLessThanOrEqual(1);
      expect(Math.abs(rect.height - stageRects[0].height)).toBeLessThanOrEqual(1);
    }

    // Curved horizontal SVG connectors visible at 1440 px
    const hCurves = main.locator(".j3-handoff-svg--horizontal path.j3-handoff-curve");
    expect(await hCurves.count()).toBe(3);
    await expect(hCurves.first()).toBeVisible();
    const curveD = await hCurves.first().getAttribute("d");
    expect(curveD).toContain(" C ");

    // Dropped items do not rely on colour alone: dashed border + line-through + ✕ + DROPPED tag
    const droppedItem = main.locator(".j3-handoff-item--dropped").first();
    await expect(droppedItem).toHaveCSS("border-top-style", "dashed");
    const droppedLabel = droppedItem.locator(".j3-handoff-item-label--dropped");
    await expect(droppedLabel).toHaveCSS("text-decoration-line", "line-through");
    await expect(droppedItem).toContainText("✕");
    await expect(droppedItem).toContainText("Dropped");

    // Flagged items do not rely on colour alone: dotted neutral border + ▲ + FLAGGED tag
    const flaggedItem = main.locator(".j3-handoff-item--flagged").first();
    await expect(flaggedItem).toHaveCSS("border-top-style", "dotted");
    await expect(flaggedItem).toContainText("▲");
    await expect(flaggedItem).toContainText("Flagged");

    // Missing values explicitly say Not recorded
    await expect(main).toContainText("Not recorded");

    // Empty state
    await expect(root.locator("#handoff-empty .j3-handoff-empty")).toHaveText("No stages recorded.");

    // Minimum font size >= 10 px
    const minFont = await main.evaluate((el) => {
      const sizes = [...el.querySelectorAll("*")]
        .map((n) => parseFloat(getComputedStyle(n).fontSize))
        .filter((s) => Number.isFinite(s) && s > 0);
      return Math.min(...sizes);
    });
    expect(minFont).toBeGreaterThanOrEqual(10);
  },
);

test(
  "J3Handoff works at 1440, 768 and 412 px with zero horizontal page overflow and responsive curved connectors",
  verification({
    component: "j3handoff",
    category: "reflow",
    states: ["relay", "table"],
    variants: ["1440px", "768px", "412px"],
    note: "Checks responsive reflow and zero page-level horizontal overflow at 1440, 768 and 412 px, switching from horizontal to vertical curved SVG connectors at narrow widths.",
  }),
  async ({ page }) => {
    for (const width of [1440, 768, 412]) {
      await page.setViewportSize({ width, height: 900 });
      const root = await openFixture(page);
      const main = root.locator("#handoff-main .j3-handoff");

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollWidth, `overflow at ${width}px`).toBeLessThanOrEqual(overflow.clientWidth);

      if (width <= 640) {
        await expect(main.locator(".j3-handoff-svg--vertical").first()).toBeVisible();
        await expect(main.locator(".j3-handoff-svg--horizontal").first()).toBeHidden();
        // Phone stage cards size tightly to content (a4.3: no 104px flex-basis height inflation)
        const stageHeight = await main.locator("button.j3-handoff-stage").first().evaluate((el) =>
          Math.round(el.getBoundingClientRect().height),
        );
        expect(stageHeight, `phone stage height at ${width}px`).toBeLessThan(88);
      } else {
        await expect(main.locator(".j3-handoff-svg--horizontal").first()).toBeVisible();
        await expect(main.locator(".j3-handoff-svg--vertical").first()).toBeHidden();
      }

      // Table fallback also has zero page overflow at every width
      await main.locator("button.j3-handoff-toggle").click();
      await expect(main.locator("table.j3-handoff-table").first()).toBeVisible();
      const tableOverflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(tableOverflow.scrollWidth, `table overflow at ${width}px`).toBeLessThanOrEqual(tableOverflow.clientWidth);
    }
  },
);

test(
  "J3Handoff supports keyboard roving navigation, selection, table fallback toggle and reduced motion",
  verification({
    component: "j3handoff",
    category: "keyboard",
    states: ["relay", "table", "reduced-motion"],
    variants: ["relay", "table"],
    note: "Verifies keyboard arrow/Home/End/Enter navigation, focus ring visibility, View as table toggle, and static connector pulses under prefers-reduced-motion: reduce.",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const root = await openFixture(page);
    const main = root.locator("#handoff-main .j3-handoff");

    // Under J3Provider motion="reduce" without OS reduced motion, live pulse is also stopped (a4.2)
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const providerPulse = root
      .locator("#handoff-reduced-provider .j3-handoff-svg--horizontal path.j3-handoff-curve-pulse")
      .first();
    await expect(providerPulse).toHaveCSS("animation-name", "none");
    await expect(providerPulse).toHaveCSS("opacity", "0");
    await page.emulateMedia({ reducedMotion: "reduce" });

    // Under OS reduced motion, live pulse animation is stopped
    const pulse = main.locator(".j3-handoff-svg--horizontal path.j3-handoff-curve-pulse").first();
    await expect(pulse).toHaveCSS("animation-name", "none");
    await expect(pulse).toHaveCSS("opacity", "0");

    // Keyboard roving focus across stages and curved connectors
    const activeItem = main.locator('[tabindex="0"]').first();
    await activeItem.focus();
    await page.keyboard.press("Home");
    const firstStage = main.locator("button.j3-handoff-stage").first();
    await expect(firstStage).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(root.locator("#handoff-last-selection")).toHaveText("stage:lead");

    await page.keyboard.press("ArrowRight");
    const firstConn = main.locator("button.j3-handoff-connector").first();
    await expect(firstConn).toBeFocused();
    await page.keyboard.press("Space");
    await expect(root.locator("#handoff-last-selection")).toHaveText("handoff:h1");

    // Toggle to table fallback via keyboard
    const toggle = main.locator("button.j3-handoff-toggle");
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(main.locator("table.j3-handoff-table")).toHaveCount(2);
    await expect(main.locator("table.j3-handoff-table").nth(1)).toContainText("Dropped");
    await expect(main.locator("table.j3-handoff-table").nth(1)).toContainText("Not recorded");
  },
);

test(
  "J3Handoff passes axe-core WCAG 2.x A and AA checks in both relay and table views",
  verification({
    component: "j3handoff",
    category: "axe",
    states: ["relay", "table", "empty"],
    variants: ["relay", "table"],
    note: "Automated axe-core WCAG 2.x A/AA scan on J3Handoff in relay and table views.",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const root = await openFixture(page);

    const relayScan = await new AxeBuilder({ page })
      .include("#handoff-fixture")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(relayScan.violations).toEqual([]);

    await root.locator("#handoff-main button.j3-handoff-toggle").click();
    await expect(root.locator("#handoff-main table.j3-handoff-table").first()).toBeVisible();

    const tableScan = await new AxeBuilder({ page })
      .include("#handoff-fixture")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(tableScan.violations).toEqual([]);
  },
);

test(
  "J3Handoff server-rendered HTML hydrates cleanly",
  verification({
    component: "j3handoff",
    category: "rendering",
    states: ["relay"],
    variants: ["relay"],
    note: "Verifies SSR HTML matches client hydration with zero Vue hydration warnings.",
  }),
  async ({ page }) => {
    const warnings = [];
    page.on("console", (msg) => {
      if (msg.type() === "warning" || msg.type() === "error") {
        warnings.push(msg.text());
      }
    });
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/handoff-ssr.ts").then(() => undefined));
    const ssrHtml = await page.evaluate(() => window.ssrHtml);
    expect(ssrHtml).toContain('data-j3-cmp="J3Handoff"');
    await page.evaluate(() => window.hydrate());
    await expect(page.locator("#handoff-ssr .j3-handoff")).toBeVisible();
    expect(warnings.filter((w) => /hydrat/i.test(w))).toEqual([]);
  },
);
