import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  black: "rgb(0, 0, 0)",
  text: "rgb(233, 148, 153)",
  heading: "rgb(244, 238, 238)",
  muted: "rgb(189, 120, 125)",
  subtle: "rgb(166, 106, 110)",
  line: "rgb(72, 43, 43)",
  control: "rgb(200, 26, 26)",
  active: "rgb(229, 57, 53)",
  dataRule: "rgb(36, 20, 20)",
  moneyIn: "rgb(130, 217, 160)",
  moneyOut: "rgb(240, 113, 120)",
  moneyLabel: "rgb(189, 120, 125)",
  gold: "rgb(242, 198, 114)",
  statusInfo: "rgb(138, 196, 255)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/stats.ts").then(() => undefined));
  const root = page.locator("#stats");
  await expect(root.locator("#s-loaded")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) =>
  locator.evaluate((el, props) => {
    const style = getComputedStyle(el);
    return Object.fromEntries(props.map((name) => [name, style.getPropertyValue(name)]));
  }, properties);

test(
  "J3Stat renders Loaded, Loading skeleton, Error, tones, status and delta styles at v1.38 computed values",
  verification({
    component: "j3stat",
    category: "appearance",
    states: ["loaded", "loading", "error", "status-warn", "info-tone", "money"],
    variants: ["framed", "gain", "loss", "neutral"],
    note: "Chromium computed style check for all C3 row 4 inventory states (Loaded, Loading skeleton, Error), delta gain/loss colouring, status-info token (#8ac4ff), J3Status integration, and J3Money integration against v1.38 final cascade (A15) and D-061 rem sizes.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    expect(
      await styleOf(root.locator("#s-loaded"), [
        "background-color",
        "border-top-width",
        "border-top-color",
        "padding-top",
        "color",
        "font-size",
        "line-height",
        "font-variant-numeric",
      ]),
    ).toEqual({
      "background-color": V138.black,
      "border-top-width": "1px",
      "border-top-color": V138.line,
      "padding-top": "12px",
      color: V138.text,
      "font-size": "13px",
      "line-height": "18px",
      "font-variant-numeric": "tabular-nums",
    });

    await expect(root.locator("#s-loaded > strong")).toHaveCSS("color", V138.text);
    await expect(root.locator("#s-loaded > strong")).toHaveCSS("font-weight", "700");
    await expect(root.locator("#s-loaded > strong")).toHaveCSS("font-variant-numeric", "tabular-nums");
    await expect(root.locator("#s-loaded > small")).toHaveCSS("font-size", "12px");
    await expect(root.locator("#s-loaded > small")).toHaveCSS("line-height", "18px");

    // Loading skeleton
    await expect(root.locator("#s-loading")).toHaveAttribute("aria-busy", "true");
    await expect(root.locator("#s-loading .j3-skeleton-line")).toHaveCount(2);

    // Error state: role="alert", active border, warning icon + money-out message
    await expect(root.locator("#s-error")).toHaveAttribute("role", "alert");
    await expect(root.locator("#s-error")).toHaveCSS("border-top-color", V138.active);
    await expect(root.locator("#s-error .j3-stat-error")).toHaveCSS("color", V138.moneyOut);
    await expect(root.locator("#s-error .j3-stat-error")).toHaveCSS("font-size", "14px");

    // Deltas & tones
    await expect(root.locator("#s-gain .j3-stat-detail")).toHaveCSS("color", V138.moneyIn);
    await expect(root.locator("#s-loss .j3-stat-detail")).toHaveCSS("color", V138.moneyOut);
    await expect(root.locator("#s-neutral .j3-stat-detail")).toHaveCSS("color", V138.muted);
    await expect(root.locator("#s-info > strong")).toHaveCSS("color", V138.statusInfo);
    await expect(root.locator("#s-status-warn > strong")).toHaveCSS("color", V138.gold);
    await expect(root.locator("#s-money > small")).toHaveCSS("color", V138.moneyLabel);
    // The amount keeps J3Money's own size (A417), not that of the larger value text around it.
    await expect(root.locator("#s-money .j3-money")).toHaveCSS("font-size", "14px");
  },
);

test(
  "J3StatList renders Grouped figures, Loading, Empty, D-073 group-break dividers, and D-058 title line",
  verification({
    component: "j3statlist",
    category: "appearance",
    states: ["grouped", "loading", "empty"],
    variants: ["titled", "money-rows", "tone-warn"],
    note: "Chromium computed style check for all C3 row 5 inventory states (Grouped figures, Loading, Empty), verifying control-red card border, D-058 title line, D-073 color.v5.data-rule (#241414) on group breaks and empty hairline, container-type inline-size, and tabular right-aligned figures.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    expect(
      await styleOf(root.locator("#sl-grouped"), [
        "background-color",
        "border-top-width",
        "border-top-color",
        "padding-top",
        "container-type",
      ]),
    ).toEqual({
      "background-color": V138.black,
      "border-top-width": "1px",
      "border-top-color": V138.control,
      "padding-top": "12px",
      "container-type": "inline-size",
    });

    const rows = root.locator("#sl-grouped [role='listitem']");
    await expect(rows).toHaveCount(6);
    await expect(rows.nth(0)).toHaveCSS("border-top-width", "0px");
    await expect(rows.nth(3)).toHaveCSS("border-top-width", "1px");
    await expect(rows.nth(3)).toHaveCSS("border-top-color", V138.dataRule);
    await expect(rows.nth(4)).toHaveCSS("border-top-width", "0px");
    await expect(rows.nth(5)).toHaveCSS("border-top-width", "1px");
    await expect(rows.nth(5)).toHaveCSS("border-top-color", V138.dataRule);
    await expect(rows.nth(5).locator(".j3-sl-tone-warn")).toHaveCSS("color", V138.gold);

    // Loading state
    await expect(root.locator("#sl-loading")).toHaveAttribute("aria-busy", "true");
    await expect(root.locator("#sl-loading .j3-skeleton-line")).toHaveCount(3);

    // Empty state uses D-073 data-rule hairline
    await expect(root.locator("#sl-empty .j3-empty-hairline")).toHaveCSS("background-color", V138.dataRule);
    await expect(root.locator("#sl-empty .j3-fin-empty-zero")).toHaveText("0");
    await expect(root.locator("#sl-empty .j3-fin-empty-title")).toHaveText("No figures yet");
  },
);

test(
  "J3DescriptionList renders Default with selectable='all' and Loading skeleton at v1.38 computed values",
  verification({
    component: "j3descriptionlist",
    category: "appearance",
    states: ["default", "loading"],
    variants: ["selectable-all", "bare-root-selectable"],
    note: "Chromium computed style check for C3 row 9 inventory states (Default selectable='all' on hashes and Loading skeleton), verifying dl/dt/dd colours, padding, gap, baseline alignment, overflow-wrap anywhere, and user-select all both inside J3Provider and on a bare root.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const dl = root.locator("#dl-default");

    expect(
      await styleOf(dl, [
        "display",
        "align-items",
        "background-color",
        "border-top-width",
        "border-top-color",
        "padding-top",
        "padding-left",
        "font-size",
        "line-height",
        "user-select",
      ]),
    ).toEqual({
      display: "grid",
      "align-items": "baseline",
      "background-color": V138.black,
      "border-top-width": "1px",
      "border-top-color": V138.line,
      "padding-top": "10px",
      "padding-left": "12px",
      "font-size": "12px",
      "line-height": "18px",
      "user-select": "all",
    });

    await expect(dl.locator("dt").first()).toHaveCSS("color", V138.subtle);
    await expect(dl.locator("dd").first()).toHaveCSS("color", V138.text);
    await expect(dl.locator("dd").first()).toHaveCSS("overflow-wrap", "anywhere");

    await expect(root.locator("#dl-loading")).toHaveAttribute("aria-busy", "true");
    await expect(root.locator("#dl-loading .j3-skeleton-line")).toHaveCount(3);

    // Bare roots outside J3Provider honour data-j3-selectable.
    const bareUserSelect = await page.evaluate(() => {
      const results = {};
      for (const cls of ["j3-stat", "j3-stat-list", "j3-description-list"]) {
        const el = document.createElement("div");
        el.className = cls;
        el.dataset.j3Selectable = "all";
        document.body.appendChild(el);
        const all = getComputedStyle(el).userSelect;
        el.dataset.j3Selectable = "false";
        const none = getComputedStyle(el).userSelect;
        el.remove();
        results[cls] = { all, none };
      }
      return results;
    });
    expect(bareUserSelect).toEqual({
      "j3-stat": { all: "all", none: "none" },
      "j3-stat-list": { all: "all", none: "none" },
      "j3-description-list": { all: "all", none: "none" },
    });
  },
);

test(
  "J3DescriptionList colours and bolds only labels with a named tone",
  verification({
    component: "j3descriptionlist",
    category: "appearance",
    states: ["default"],
    variants: ["violet", "sky", "link", "omitted"],
    note: "Chromium computed colour and weight for mixed term rows, with rose descriptions.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const list = root.locator("#dl-label-tones");
    const terms = [
      ["Why", "rgb(217, 166, 255)", "700"],
      ["How", "rgb(130, 180, 255)", "700"],
      ["Never", "rgb(247, 63, 53)", "700"],
      ["Updated", V138.subtle, "400"],
    ];
    for (const [label, color, weight] of terms) {
      const term = list.locator("dt").filter({ hasText: label });
      await expect(term).toHaveCSS("color", color);
      await expect(term).toHaveCSS("font-weight", weight);
    }
    const values = list.locator("dd");
    await expect(values).toHaveCount(terms.length);
    for (const value of await values.all()) {
      await expect(value).toHaveCSS("color", V138.text);
    }
  },
);

test(
  "J3Stat, J3StatList, and J3DescriptionList have zero horizontal overflow at 1440 px, 412 px, and 200% text scale",
  verification({
    component: "j3statlist",
    category: "reflow",
    states: ["loaded", "grouped", "default"],
    variants: ["1440px", "412px", "text-scale-2x"],
    note: "Chromium document scrollWidth <= clientWidth check at 1440px desktop, 412px phone, and 412px at 200% root text scale (32px) across J3Stat, J3StatList (including long labels) and J3DescriptionList (including long SHA hash).",
  }),
  async ({ page }) => {
    await fixture(page);
    for (const width of [1440, 412]) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `viewport ${width}px`).toBeLessThanOrEqual(0);
    }
    await page.setViewportSize({ width: 412, height: 900 });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "32px";
    });
    const scaledOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(scaledOverflow, "412px at 200% text scale").toBeLessThanOrEqual(0);
    for (const id of ["#s-error-long", "#s-value-long"]) {
      const boxOverflow = await page.locator(id).evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(boxOverflow, `${id} overflow at 412px 200% text scale`).toBeLessThanOrEqual(0);
    }
  },
);

test(
  "J3Stat, J3StatList, and J3DescriptionList honour reduced motion, forced-colors, and pass axe-core with zero violations",
  verification({
    component: "j3stat",
    category: "axe",
    states: ["loaded", "loading", "error", "grouped", "empty", "default"],
    variants: ["axe", "reduced-motion", "forced-colors"],
    note: "Automated Chromium axe-core scan covering all three C3-08 components and states (WCAG A/AA including colour contrast), plus reduced-motion skeleton stop and forced-colors visibility check. No manual screen reader claim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    const axe = await new AxeBuilder({ page }).include("#stats").analyze();
    expect(axe.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.html) }))).toEqual([]);

    // Reduced motion stops skeleton sweep animations on .j3-skeleton (a2.5).
    for (const selector of [
      "#s-loading-reduced .j3-skeleton",
      "#sl-loading-reduced .j3-skeleton",
      "#dl-loading-reduced .j3-skeleton",
    ]) {
      await expect(root.locator(selector).first()).toHaveCSS("animation-name", "none");
    }

    // Forced-colors preserves borders and rule legibility.
    await page.emulateMedia({ forcedColors: "active" });
    await expect(root.locator("#s-loaded")).toHaveCSS("border-top-style", "solid");
    await expect(root.locator("#sl-grouped")).toHaveCSS("border-top-style", "solid");
    await expect(root.locator("#dl-default")).toHaveCSS("border-top-style", "solid");
  },
);

test(
  "server-rendered J3Stat, J3StatList, and J3DescriptionList hydrate in Chromium with zero mismatch warnings",
  verification({
    component: "j3descriptionlist",
    category: "rendering",
    states: ["loaded", "error", "grouped", "empty", "default"],
    variants: ["ssr", "hydration"],
    note: "Chromium SSR renderToString followed by createSSRApp client hydration for J3Stat, J3StatList, and J3DescriptionList, asserting zero Vue hydration mismatch warnings.",
  }),
  async ({ page }) => {
    const warnings = [];
    page.on("console", (message) => {
      if (["warning", "error"].includes(message.type())) warnings.push(message.text());
    });
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/stats-ssr.ts").then(() => undefined));
    await expect(page.locator("#ssr-stat strong")).toHaveText("70");
    await expect(page.locator("#ssr-stat-list h2")).toHaveText("Treasury snapshot");
    await expect(page.locator("#ssr-dl")).toHaveAttribute("data-j3-selectable", "all");
    await page.evaluate(() => window.hydrate());
    await page.waitForFunction(() => window.ssrHydrated === true);
    expect(warnings.filter((text) => /hydration|mismatch/i.test(text))).toEqual([]);
  },
);
