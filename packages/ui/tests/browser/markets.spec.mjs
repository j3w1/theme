import AxeBuilder from "@axe-core/playwright";
import { PNG } from "pngjs";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  canvas: "rgb(0, 0, 0)",
  control: "rgb(200, 26, 26)",
  focus: "rgb(229, 57, 53)",
  gold: "rgb(242, 198, 114)",
  select: "rgb(66, 15, 12)",
  onHover: "rgb(74, 22, 20)",
  onPress: "rgb(58, 17, 16)",
  heading: "rgb(244, 238, 238)",
};

const fixture = async (page, { themeFonts = false } = {}) => {
  await page.goto("/tests/browser/harness.html");
  if (themeFonts) await page.evaluate(() => import("/tests/browser/theme-fonts.ts").then(() => undefined));
  await page.evaluate(() => import("/tests/browser/markets.ts").then(() => undefined));
  const root = page.locator("#markets-fixture");
  await expect(root.locator("#fx-live")).toBeVisible();
  return root;
};

test(
  "J3FxRate, J3FxConverter, and J3TimeRange match v1.38 cascade, D-062 hover/press tokens, and interactive states",
  verification({
    component: "j3fxrate",
    category: "appearance",
    states: ["live", "stale", "loading", "empty", "error", "hover", "pressed", "disabled"],
    variants: ["default", "custom"],
    note: "Chromium computed style and interactive state check across J3FxRate (card border, fixed-pixel 24 px currency coins, stale gold warning, rate flash & reduced-motion suppression, retry), J3FxConverter (swap, live conversion, convert event, retry), and J3TimeRange (D-062 chosen hover color.v5.on-hover and press color.v5.on-press, keyboard roving navigation, custom event, disabled 38 %). Pixel parity runs via hosted parity workflow.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    // J3FxRate computed card styles & fixed-pixel currency coins
    const fxLive = root.locator("#fx-live");
    await expect(fxLive).toHaveCSS("background-color", V5.canvas);
    await expect(fxLive).toHaveCSS("border-top-color", V5.control);
    await expect(fxLive).toHaveCSS("line-height", "18px");
    await expect(root.locator("#fx-stale .j3-fx-fresh")).toHaveCSS("color", V5.gold);

    // Fixed-pixel coins hold 24 px at 200 % root font scaling
    await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
    const coinBox = await fxLive.locator(".j3-currency-coin-mark").first().boundingBox();
    expect(Math.round(coinBox.width)).toBe(24);
    expect(Math.round(coinBox.height)).toBe(24);
    await page.evaluate(() => { document.documentElement.style.fontSize = ""; });

    // Rate flash + polite live message + reduced-motion suppression
    await page.evaluate(() => window.bumpFxRate(7.29));
    await expect(fxLive).toHaveClass(/j3-fx-rate--flash-up/);
    await expect(fxLive.locator(".j3-fx-sr")).toHaveText("USD/CNY up to 7.2900");
    await expect(root.locator("#fx-reduced")).not.toHaveClass(/j3-fx-rate--flash-up/);

    // Error retries
    await root.locator("#fx-error button.j3-error-state-retry").click();
    await root.locator("#fxc-error button.j3-error-state-retry").click();
    expect(await page.evaluate(() => ({ r: window.marketsEvents.rateRetries, c: window.marketsEvents.converterRetries }))).toEqual({ r: 1, c: 1 });

    // J3FxConverter swap and convert
    const fxc = root.locator("#fxc-ready");
    await expect(fxc).toHaveCSS("border-top-color", V5.control);
    const fxcAmtBox = fxc.locator(".j3-fxc-amt-box");
    const fxcCurTrigger = fxc.locator(".j3-fxc-amt-cur .j3-select-trigger");
    expect(Math.round((await fxcAmtBox.boundingBox()).height)).toBe(24);
    expect(Math.round((await fxcCurTrigger.boundingBox()).height)).toBe(24);
    await fxc.locator(".j3-fxc-amt-input").focus();
    await page.keyboard.press("Tab");
    await expect(fxcCurTrigger).toBeFocused();
    await expect(fxcCurTrigger).toHaveCSS("outline-offset", "-1px");
    await fxcCurTrigger.click();
    await expect(fxcCurTrigger).toHaveAttribute("data-j3-join", /above|below/);
    await page.keyboard.press("Escape");
    await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
    expect(Math.round((await fxcCurTrigger.boundingBox()).height)).toBe(Math.round((await fxcAmtBox.boundingBox()).height));
    await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
    await expect(fxc.locator(".j3-fxc-rate-line strong")).toHaveText("1 USD = 7.2485 CNY");
    await fxc.locator("button.j3-fxc-swap").click();
    await expect(fxc.locator(".j3-fxc-rate-line strong")).toHaveText("1 CNY = 0.1380 USD");
    await fxc.locator("button.j3-fxc-submit").click();
    const converts = await page.evaluate(() => window.marketsEvents.converts);
    expect(converts).toHaveLength(1);
    expect(converts[0].from).toBe("CNY");
    expect(converts[0].to).toBe("USD");

    // J3TimeRange D-062 chosen hover (color.v5.on-hover) and chosen press (color.v5.on-press)
    const tr = root.locator("#tr-live");
    const chosen = tr.locator('button[role="radio"][aria-checked="true"]');
    const thumb = tr.locator(".j3-segmented-thumb");
    await chosen.scrollIntoViewIfNeeded();
    await expect(thumb).toBeVisible();
    await expect(thumb).toHaveCSS("background-color", V5.select);

    await chosen.hover();
    await expect(thumb).toHaveCSS("background-color", V5.onHover);
    await page.mouse.down();
    await expect(thumb).toHaveCSS("background-color", V5.onPress);
    await page.mouse.up();
    await page.mouse.move(0, 0);

    // Keyboard navigation & custom event on J3TimeRange
    await chosen.focus();
    await page.keyboard.press("End");
    await expect(tr.locator('button[role="radio"][aria-checked="true"]')).toHaveText("Custom");
    expect(await page.evaluate(() => window.marketsEvents.customCount)).toBe(1);

    // Held-arrow (repeat: true) keyboard journey skipping a disabled custom option
    const trCustom = root.locator("#tr-custom");
    const firstCustom = trCustom.locator('button[role="radio"]').first();
    await firstCustom.focus();
    const stepHeldRight = async (expectedText) => {
      await page.evaluate(() => {
        document.activeElement?.dispatchEvent(
          new KeyboardEvent("keydown", { key: "ArrowRight", repeat: true, bubbles: true, cancelable: true }),
        );
      });
      const selected = trCustom.locator('button[role="radio"][aria-checked="true"]');
      await expect(selected).toHaveCount(1);
      await expect(selected).toHaveText(expectedText);
      const tabStops = trCustom.locator('button[role="radio"][tabindex="0"]');
      await expect(tabStops).toHaveCount(1);
      await expect(tabStops).toHaveText(expectedText);
      const activeText = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? "");
      expect(activeText).toBe(expectedText);
    };
    await stepHeldRight("QuarterToDateExtendedReportingWindowRangeLabel");
    await stepHeldRight("Custom");
    await stepHeldRight("1D");
    await stepHeldRight("QuarterToDateExtendedReportingWindowRangeLabel");
  },
);

test(
  "J3FxRate, J3FxConverter, and J3TimeRange stay legible under forced-colors: active",
  verification({
    component: "j3timerange",
    category: "appearance",
    states: ["forced-colors", "selected", "hover", "pressed", "focused", "disabled"],
    variants: ["default"],
    note: "Chromium forced-colors: active verification ensuring Highlight/HighlightText beat hover/active/selected on enabled J3TimeRange, full-opacity GrayText/Canvas disabled styling preserves disabled selected legibility, and CanvasText/Highlight preserve borders, text, sparkline, and focused input frame on J3FxRate and J3FxConverter.",
  }),
  async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const root = await fixture(page);
    const sys = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.color = "CanvasText";
      probe.style.backgroundColor = "Highlight";
      probe.style.borderColor = "HighlightText";
      document.body.appendChild(probe);
      const s = getComputedStyle(probe);
      const disabledProbe = document.createElement("div");
      disabledProbe.style.color = "GrayText";
      disabledProbe.style.backgroundColor = "Canvas";
      document.body.appendChild(disabledProbe);
      const ds = getComputedStyle(disabledProbe);
      const out = {
        canvasText: s.color,
        highlight: s.backgroundColor,
        highlightText: s.borderTopColor,
        grayText: ds.color,
        canvas: ds.backgroundColor,
      };
      probe.remove();
      disabledProbe.remove();
      return out;
    });

    const tr = root.locator("#tr-live");
    const chosen = tr.locator('button[role="radio"][aria-checked="true"]');
    const thumb = tr.locator(".j3-segmented-thumb");
    await expect(thumb).toHaveCSS("background-color", sys.highlight);
    await expect(chosen).toHaveCSS("color", sys.highlightText);

    // Hover and press on chosen must STILL resolve to Highlight under forced-colors
    await chosen.scrollIntoViewIfNeeded();
    await chosen.hover();
    await expect(thumb).toHaveCSS("background-color", sys.highlight);
    await page.mouse.down();
    await expect(thumb).toHaveCSS("background-color", sys.highlight);
    await page.mouse.up();

    // Disabled selected option must use full-opacity system disabled styling (GrayText on Canvas with GrayText indicator)
    const trDisabled = root.locator("#tr-disabled");
    const disabledChosen = trDisabled.locator('button[role="radio"][aria-checked="true"]');
    const disabledThumb = trDisabled.locator(".j3-segmented-thumb");
    await expect(disabledChosen).toHaveCSS("opacity", "1");
    await expect(disabledChosen).toHaveCSS("color", sys.grayText);
    await expect(disabledThumb).toHaveCSS("opacity", "1");
    await expect(disabledThumb).toHaveCSS("background-color", sys.canvas);
    await expect(disabledThumb).toHaveCSS("border-top-color", sys.grayText);

    await expect(root.locator("#fx-live")).toHaveCSS("border-top-color", sys.canvasText);
    await expect(root.locator("#fx-live svg.j3-mini-spark path").nth(1)).toHaveCSS("stroke", sys.canvasText);

    const amtInput = root.locator("#fxc-ready input.j3-fxc-amt-input");
    await amtInput.focus();
    await expect(root.locator("#fxc-ready .j3-fxc-amt-box")).toHaveCSS("border-top-color", sys.highlight);
    await page.emulateMedia({ forcedColors: "none" });
  },
);

test(
  "J3FxRate, J3FxConverter, and J3TimeRange pass axe-core and reflow cleanly at 412 px, 320 px, and 200% text scale",
  verification({
    component: "j3fxconverter",
    category: "axe",
    states: ["live", "stale", "loading", "empty", "error", "disabled", "scale-200"],
    variants: ["default"],
    note: "Automated Chromium axe-core scan across #markets-fixture plus reflow/overflow checks with long unbroken source labels at 1440 px, 412 px, 320 px, and 200 % root font scaling (WCAG 1.4.4 / 1.4.10). No manual screen-reader claim.",
  }),
  async ({ page }) => {
    await fixture(page);
    const scan = await new AxeBuilder({ page }).include("#markets-fixture").analyze();
    expect(scan.violations).toEqual([]);

    await expect(page.locator("#fxc-long-source .j3-fxc-fresh")).toContainText(
      "SuperLongUnbrokenDeskQuoteSourceLabelForReflowCheck",
    );

    for (const [width, scale] of [
      [1440, 1],
      [412, 1],
      [412, 2],
      [320, 1],
      [320, 2],
    ]) {
      await page.setViewportSize({ width, height: 900 });
      await fixture(page);
      if (scale !== 1) {
        await page.evaluate((s) => { document.documentElement.style.fontSize = `${16 * s}px`; }, scale);
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      }
      const overflow = await page.evaluate(() => {
        const card = document.querySelector("#fx-extreme-change");
        const pair = card?.querySelector(".j3-fx-pair");
        const pill = card?.querySelector(".j3-change-pill");
        const cardRect = card?.getBoundingClientRect();
        const pairRect = pair?.getBoundingClientRect();
        const pillRect = pill?.getBoundingClientRect();
        return {
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          pairWidth: pairRect?.width ?? 0,
          pillRightOverflow: pillRect && cardRect ? pillRect.right - cardRect.right : 0,
        };
      });
      expect(overflow.scrollWidth, `overflow at ${width}px scale ${scale}`).toBeLessThanOrEqual(overflow.clientWidth);
      expect(overflow.pairWidth, `pair crowded at ${width}px scale ${scale}`).toBeGreaterThan(40);
      expect(overflow.pillRightOverflow, `pill overflow at ${width}px scale ${scale}`).toBeLessThanOrEqual(1);
    }
  },
);

test(
  "J3FxRate, J3FxConverter, and J3TimeRange SSR markup hydrates cleanly in Chromium with zero warnings or errors",
  verification({
    component: "j3fxrate",
    category: "rendering",
    states: ["live", "ready", "selected"],
    variants: ["default"],
    note: "Chromium SSR renderToString + hydrate check for J3FxRate, J3FxConverter, and J3TimeRange verifying zero hydration warnings/errors, zero NaN/Infinity leaks, and live post-hydration interaction.",
  }),
  async ({ page }) => {
    const warnings = [];
    const errors = [];
    page.on("console", (msg) => {
      if (msg.type() === "warning") warnings.push(msg.text());
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(String(err)));

    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/markets-ssr.ts").then(() => undefined));
    const ssrHtml = await page.evaluate(() => window.ssrHtml);
    expect(ssrHtml).toContain("J3FxRate");
    expect(ssrHtml).toContain("J3FxConverter");
    expect(ssrHtml).toContain("J3TimeRange");
    expect(ssrHtml).not.toMatch(/NaN|Infinity/);

    await page.evaluate(() => window.hydrate());
    expect(await page.evaluate(() => window.ssrHydrated)).toBe(true);
    expect(warnings.filter((w) => /hydrat/i.test(w))).toEqual([]);
    expect(errors).toEqual([]);

    await page.locator("#ssr-fx-converter button.j3-fxc-swap").click();
    await expect(page.locator("#ssr-fx-converter .j3-fxc-rate-line strong")).toHaveText("1 CNY = 0.1380 USD");

    const trChosen = page.locator('#ssr-time-range button[role="radio"][aria-checked="true"]');
    await trChosen.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator('#ssr-time-range button[role="radio"][aria-checked="true"]')).toHaveText("3M");

    expect(ssrHtml).toContain("J3AssetRow");
    expect(ssrHtml).toContain("J3Watchlist");

    await page.locator('#ssr-watchlist button[role="tab"]', { hasText: "All" }).click();
    await expect(page.locator("#ssr-watchlist .j3-asset-row")).toHaveCount(2);
    expect(ssrHtml).toContain("J3PriceChart");

    await expect(page.locator("#ssr-price-chart .j3-price-chart-svg > text")).toHaveText(["Nov 15", "Dec 14"]);
    await page.locator("#ssr-price-chart button.j3-price-chart-toggle").click();
    await expect(page.locator("#ssr-price-chart table.j3-price-chart-table")).toBeVisible();
  },
);

test(
  "J3AssetRow and J3Watchlist match v1.38 cascade, badge sizes under text scaling, filtering, and forced-colors legibility",
  verification({
    component: "j3assetrow",
    category: "appearance",
    states: ["live", "selected", "stale", "loading", "empty", "error", "forced-colors"],
    variants: ["initials"],
    note: "Chromium computed style, interaction, forced-colors, and badge size checks for J3AssetRow and J3Watchlist: the coin stays 32 px and the initials badge follows text scaling. Pixel parity runs via hosted parity workflow.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    // J3AssetRow at 200 % text scaling: the coin sprite stays 32 px; the initials badge grows with its text to 64 px
    const arPositive = root.locator("#ar-positive");
    const arSelected = root.locator("#ar-selected");
    const arInitials = root.locator("#ar-initials");
    await expect(arPositive).toHaveCSS("line-height", "18px");
    await expect(arSelected).toHaveCSS("line-height", "18px");
    await expect(arSelected).toHaveCSS("color", "rgb(255, 162, 167)");
    await expect(arSelected).toHaveAttribute("aria-pressed", "true");
    await arSelected.hover();
    await expect(arSelected.locator(".j3-asset-code")).toHaveCSS("color", "rgb(244, 238, 238)");
    await page.mouse.move(0, 0);
    await arPositive.click();
    expect(await page.evaluate(() => window.marketsEvents.assetSelections)).toEqual([
      { code: "USD", name: "US Dollar Reserve", amount: 84240.5 },
    ]);
    for (const [row, fill] of [[arPositive, V5.select], [arSelected, V5.onPress]]) {
      await row.hover();
      await page.mouse.down();
      await expect(row).toHaveCSS("background-color", fill);
      await page.mouse.up();
    }

    await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
    const arCoinBox = await arPositive.locator(".j3-currency-coin-mark").first().boundingBox();
    const arInitBox = await arInitials.locator(".j3-asset-initials").boundingBox();
    expect(Math.round(arCoinBox.width)).toBe(32);
    expect(Math.round(arCoinBox.height)).toBe(32);
    expect(Math.round(arInitBox.width)).toBe(64);
    expect(Math.round(arInitBox.height)).toBe(64);
    await expect(arInitials.locator(".j3-asset-initials")).toHaveCSS("font-size", "22px");
    await page.evaluate(() => { document.documentElement.style.fontSize = ""; });

    // J3Watchlist: tabs filter and sort items, stale warning is gold, retry delegates to J3ErrorState
    const wlLive = root.locator("#wl-live");
    await expect(wlLive).toHaveCSS("border-top-color", V5.control);
    await expect(wlLive.locator(".j3-asset-row")).toHaveCount(3);
    await wlLive.locator('button[role="tab"]', { hasText: "Losers" }).click();
    await expect(wlLive.locator(".j3-asset-row")).toHaveCount(2);
    await expect(wlLive.locator(".j3-asset-name").first()).toHaveText("Euro Escrows");
    await wlLive.locator('button[role="tab"]', { hasText: "Gainers" }).click();
    await expect(wlLive.locator(".j3-asset-name").first()).toHaveText("US Dollar Reserve");
    await wlLive.locator(".j3-asset-row").first().click();
    expect(await page.evaluate(() => window.marketsEvents.watchlistSelections)).toHaveLength(1);
    await expect(root.locator("#wl-stale .j3-watchlist-fresh")).toHaveCSS("color", V5.gold);
    await root.locator("#wl-error button.j3-error-state-retry").click();

    expect(await page.evaluate(() => window.marketsEvents.watchlistRetries)).toBe(1);

    // Forced-colors: active legibility on selected J3AssetRow and J3Watchlist
    await page.emulateMedia({ forcedColors: "active" });
    const sys = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.color = "CanvasText";
      probe.style.backgroundColor = "Highlight";
      probe.style.borderColor = "HighlightText";
      document.body.appendChild(probe);
      const s = getComputedStyle(probe);
      const out = { canvasText: s.color, highlight: s.backgroundColor, highlightText: s.borderTopColor };
      probe.remove();
      return out;
    });
    await expect(arSelected).toHaveCSS("background-color", sys.highlight);
    await expect(arSelected.locator(".j3-asset-name")).toHaveCSS("color", sys.highlightText);
    await arSelected.focus();
    await page.keyboard.down("Space");
    await expect(arSelected.locator(".j3-asset-code")).toHaveCSS("color", sys.highlightText);
    await page.keyboard.up("Space");
    await expect(wlLive).toHaveCSS("border-top-color", sys.canvasText);
    await page.emulateMedia({ forcedColors: "none" });
  },
);

test(
  "J3AssetRow and J3Watchlist have zero horizontal overflow at 1440 px and 412 px (100% and 200% text scale)",
  verification({
    component: "j3watchlist",
    category: "rendering",
    states: ["live", "stale", "scale-200"],
    variants: ["default"],
    note: "Chromium viewport reflow audit for J3AssetRow and J3Watchlist at 1440 px and 412 px across 100 % and 200 % text scale confirming zero document horizontal overflow and zero card-level clipping.",
  }),
  async ({ page }) => {
    for (const [width, scale] of [
      [1440, 1],
      [412, 1],
      [412, 2],
    ]) {
      await page.setViewportSize({ width, height: 900 });
      await fixture(page);
      if (scale !== 1) {
        await page.evaluate((s) => { document.documentElement.style.fontSize = `${16 * s}px`; }, scale);
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      }
      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        wlOverflow: (document.querySelector("#wl-live")?.scrollWidth ?? 0) - (document.querySelector("#wl-live")?.clientWidth ?? 0),
      }));
      expect(metrics.scrollWidth, `doc overflow at ${width}px s=${scale}`).toBeLessThanOrEqual(metrics.clientWidth);
      expect(metrics.wlOverflow, `watchlist overflow at ${width}px s=${scale}`).toBeLessThanOrEqual(1);
    }
  },
);

test(
  "J3PriceChart matches v1.38 cascade, keyboard scrubbing, privacy masking, and forced-colors legibility",
  verification({
    component: "j3pricechart",
    category: "appearance",
    states: ["live", "stale", "candlestick", "error", "forced-colors"],
    variants: ["area", "candlestick"],
    note: "Chromium computed style, interaction, privacy masking, retry and forced-colors checks for J3PriceChart. Pixel parity runs via hosted parity workflow.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    // J3PriceChart: keyboard scrubbing, table toggle, range update, candlestick mode, privacy mode, retry
    const pcLive = root.locator("#pc-live");
    await expect(pcLive).toHaveCSS("border-top-color", V5.control);
    await expect(root.locator("#pc-stale .j3-price-chart-fresh")).toHaveCSS("color", V5.gold);

    const slider = pcLive.locator('.j3-price-chart-canvas[role="slider"]');
    await slider.focus();
    await page.keyboard.press("Home");
    await expect(pcLive.locator(".j3-price-chart-hover-time")).toHaveText("Nov 15");
    await page.keyboard.press("ArrowRight");
    await expect(pcLive.locator(".j3-price-chart-hover-time")).toHaveText("Nov 19");
    expect(await page.evaluate(() => window.marketsEvents.chartSelections.length)).toBeGreaterThanOrEqual(2);

    // Table toggle preserves precision, uses v-j3-scroll (no native scrollbar, #1197) and masks under privacy mode
    await pcLive.locator("button.j3-price-chart-toggle").click();
    await expect(pcLive.locator("table.j3-price-chart-table")).toBeVisible();
    const tableWrap = pcLive.locator(".j3-price-chart-table-wrap");
    await expect(tableWrap).toHaveClass(/j3-scroll/);
    await expect(tableWrap).toHaveCSS("scrollbar-width", "none");
    await expect(pcLive.locator(".j3-price-chart-table-wrap + .j3-scroll-overlay")).toHaveCount(1);
    await page.evaluate(() => window.setMarketsPrivacy(true));
    await expect(pcLive.locator("table.j3-price-chart-table tbody td.j3-price-chart-num").first()).toHaveText("••••");
    await expect(root.locator("#pc-candle .j3-price-chart-hidden")).toHaveText("Amounts hidden");
    await page.evaluate(() => window.setMarketsPrivacy(false));
    await pcLive.locator("button.j3-price-chart-toggle").click();
    await expect(slider).toBeVisible();

    // Range selection emits update:range
    await pcLive.locator('.j3-time-range button[role="radio"]', { hasText: "1Y" }).click();
    expect(await page.evaluate(() => window.marketsEvents.chartRanges)).toContain("1Y");

    await root.locator("#pc-error button.j3-error-state-retry").click();
    expect(await page.evaluate(() => window.marketsEvents.chartRetries)).toBe(1);

    // Forced-colors: active legibility on the card, line, candles and legend
    await page.emulateMedia({ forcedColors: "active" });
    const sys = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.color = "CanvasText";
      document.body.appendChild(probe);
      const out = { canvasText: getComputedStyle(probe).color };
      probe.remove();
      return out;
    });
    await expect(pcLive).toHaveCSS("border-top-color", sys.canvasText);
    await expect(pcLive.locator(".j3-price-chart-line")).toHaveCSS("stroke", sys.canvasText);
    const candles = root.locator("#pc-candle");
    const canvas = await candles.evaluate((el) => getComputedStyle(el).backgroundColor);
    await expect(candles.locator(".j3-price-chart-candle--in").first()).toHaveCSS("fill", sys.canvasText);
    await expect(candles.locator(".j3-price-chart-candle--out").first()).toHaveCSS("fill", canvas);
    await expect(candles.locator(".j3-price-chart-candle--out").first()).toHaveCSS("stroke", sys.canvasText);
    await expect(candles.locator(".j3-price-chart-key-dot--in")).toHaveCSS("background-color", sys.canvasText);
    await expect(candles.locator(".j3-price-chart-key-dot--out")).toHaveCSS("background-color", canvas);
    await expect(candles.locator(".j3-price-chart-key-dot--out")).toHaveCSS("border-top-style", "solid");
    await expect(candles.locator(".j3-price-chart-key-dot--out")).toHaveCSS("border-top-color", sys.canvasText);
    await page.emulateMedia({ forcedColors: "none" });
  },
);

test(
  "J3PriceChart keeps endpoint dates separate when the axis text doubles",
  verification({
    component: "j3pricechart",
    category: "rendering",
    states: ["live", "scale-200"],
    variants: ["area"],
    note: "Chromium SVG date bounds at 275 and 520 px plot widths with the inventory dates and the theme's own font.",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 900 });
    const root = await fixture(page, { themeFonts: true });
    const plot = root.locator("#pc-live .j3-price-chart-canvas");
    const dates = plot.locator("svg > text");
    for (const [width, scale] of [[275, 1], [275, 2], [520, 2]]) {
      await plot.evaluate(async (el, [w, s]) => {
        el.style.width = `${w}px`;
        document.documentElement.style.fontSize = `${16 * s}px`;
        await document.fonts.ready;
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }, [width, scale]);
      await expect(plot.locator("svg")).toHaveAttribute("viewBox", `0 0 ${width} 180`);
      const expected = width === 275 && scale === 2 ? ["Dec 14"] : ["Nov 15", "Dec 14"];
      await expect(dates).toHaveText(expected);
      const boxes = await dates.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON()));
      if (boxes.length === 2) expect(boxes[0].right).toBeLessThan(boxes[1].left);
    }
  },
);

test(
  "J3PriceChart fits fallback-font dates at double text size",
  verification({
    component: "j3pricechart",
    category: "rendering",
    states: ["live", "scale-200"],
    variants: ["area", "candlestick"],
    note: "Chromium SVG bounds with CJK dates using the available fallback fonts at 340 and 400 px.",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 900 });
    const root = await fixture(page);
    for (const [mode, width] of [["area", 340], ["candlestick", 400]]) {
      const plot = root.locator(`#pc-dates-${mode} .j3-price-chart-slider`);
      await plot.evaluate(async (el, w) => {
        el.style.width = `${w}px`;
        document.documentElement.style.fontSize = "32px";
        await document.fonts.ready;
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }, width);
      const svg = plot.locator("svg");
      await expect(svg).toHaveAttribute("viewBox", `0 0 ${width} 180`);
      expect(await svg.evaluate((node) => node.outerHTML)).not.toMatch(/NaN|Infinity/);
      // Read in one call: the page may still move between two.
      const { dates, box } = await svg.evaluate((node) => ({
        dates: [...node.querySelectorAll(":scope > text")].map((text) => text.getBoundingClientRect().toJSON()),
        box: node.getBoundingClientRect().toJSON(),
      }));
      expect(dates.length).toBeGreaterThan(0);
      for (const [index, date] of dates.entries()) {
        expect(date.left).toBeGreaterThanOrEqual(index ? dates[index - 1].right : box.x);
        expect(date.right).toBeLessThanOrEqual(box.x + box.width);
        expect(date.bottom).toBeLessThanOrEqual(box.y + box.height);
      }
    }
  },
);

test(
  "J3PriceChart keeps compact candle ticks readable across text and plot resizes",
  verification({
    component: "j3pricechart",
    category: "rendering",
    states: ["live", "scale-200"],
    variants: ["candlestick"],
    note: "Chromium SVG advances, bounds and separation for inventory prices and localized dates at 128 and 520 px.",
  }),
  async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 900 });
    const root = await fixture(page);
    const plot = root.locator("#pc-dates-candlestick .j3-price-chart-slider");
    const svg = plot.locator("svg");
    for (const [width, scale] of [[128, 1], [128, 2], [520, 2], [128, 1]]) {
      await plot.evaluate(async (el, [w, s]) => {
        el.style.width = `${w}px`;
        document.documentElement.style.fontSize = `${16 * s}px`;
        await document.fonts.ready;
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }, [width, scale]);
      await expect(svg).toHaveAttribute("viewBox", `0 0 ${Math.max(160, width)} 180`);
      const prices = svg.locator("g > text");
      await expect(prices.first()).toHaveCSS("font-size", `${11 * scale}px`);
      if (width === 520 || scale === 1) {
        await expect(prices).toHaveText(["118,200.0000", "122,340.0000", "126,480.0000"]);
      }
      const metrics = await svg.evaluate((node) => {
        const grid = node.querySelector(".j3-price-chart-candle-grid");
        const labels = [...node.querySelectorAll("text")];
        return {
          plot: grid.x2.baseVal.value - grid.x1.baseVal.value,
          width: node.viewBox.baseVal.width,
          frame: node.getBoundingClientRect().toJSON(),
          ticks: labels.map((el) => ({
            advance: el.getComputedTextLength(),
            box: el.getBoundingClientRect().toJSON(),
          })),
        };
      });
      expect(metrics.plot).toBeGreaterThanOrEqual(metrics.width / 3);
      expect(metrics.ticks.length).toBeGreaterThan(3);
      for (const [index, { advance, box }] of metrics.ticks.entries()) {
        expect(advance).toBeGreaterThan(0);
        expect(box.left).toBeGreaterThanOrEqual(metrics.frame.left);
        expect(box.right).toBeLessThanOrEqual(metrics.frame.right);
        expect(box.top).toBeGreaterThanOrEqual(metrics.frame.top);
        expect(box.bottom).toBeLessThanOrEqual(metrics.frame.bottom);
        for (const { box: other } of metrics.ticks.slice(0, index)) {
          expect(box.right <= other.left || box.left >= other.right ||
            box.bottom <= other.top || box.top >= other.bottom).toBe(true);
        }
      }
    }
  },
);

test(
  "J3PriceChart paints a hollow lower close even for one-pixel FX candles",
  verification({
    component: "j3pricechart",
    category: "appearance",
    states: ["live", "forced-colors"],
    variants: ["candlestick"],
    note: "Chromium forced colours at DPR 1. Sample across the body away from the wick to check the painted interior.",
  }),
  async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const root = await fixture(page);
    const svg = root.locator("#pc-small-moves .j3-price-chart-candle-svg");
    const down = svg.locator(".j3-price-chart-candle--out");
    const up = svg.locator(".j3-price-chart-candle--in");
    await expect(down).toHaveAttribute("height", "1");
    await expect(up).toHaveAttribute("height", "1");
    async function checkPixels() {
      await svg.scrollIntoViewIfNeeded();
      const image = PNG.sync.read(await svg.screenshot({ scale: "css" }));
      const ink = await up.evaluate((el) => getComputedStyle(el).fill);
      const paper = await down.evaluate((el) => getComputedStyle(el).fill);
      expect(ink).not.toEqual(paper);
      for (const body of [down, up]) {
        const { x, y, width } = await body.evaluate((el) => {
          const rect = el.getBoundingClientRect();
          const plot = el.ownerSVGElement.getBoundingClientRect();
          return { x: rect.left - plot.left, y: rect.top - plot.top, width: rect.width };
        });
        const column = Math.floor(x + width / 4);
        const pixels = [];
        for (let row = Math.floor(y) - 2; row <= Math.ceil(y) + 3; row++) {
          const i = (row * image.width + column) * 4;
          pixels.push(`rgb(${image.data[i]}, ${image.data[i + 1]}, ${image.data[i + 2]})`);
        }
        const hollow = pixels.some((pixel, i) => pixel === paper && pixels[i - 1] === ink && pixels[i + 1] === ink);
        expect(pixels.some((pixel) => pixel !== paper)).toBe(true);
        expect(hollow, pixels.join(" / ")).toBe(body === down);
      }
    }
    await checkPixels();
    const plot = root.locator("#pc-small-moves .j3-price-chart-slider");
    await plot.evaluate((el) => { el.style.width = "128px"; });
    await expect(svg).toHaveCSS("width", "128px");
    await expect(svg).toHaveAttribute("viewBox", "0 0 160 180");
    await checkPixels();
  },
);

test(
  "J3PriceChart has no overflow or clipped axis labels at 1440 px and 412 px (100% and 200% text scale)",
  verification({
    component: "j3pricechart",
    category: "rendering",
    states: ["live", "scale-200"],
    variants: ["area", "candlestick"],
    note: "Chromium viewport reflow audit for J3PriceChart at 1440 px and 412 px across 100 % and 200 % text scale confirming zero document horizontal overflow, zero card-level clipping and unclipped axis labels.",
  }),
  async ({ page }) => {
    for (const [width, scale] of [
      [1440, 1],
      [412, 1],
      [412, 2],
    ]) {
      await page.setViewportSize({ width, height: 900 });
      await fixture(page);
      if (scale !== 1) {
        await page.evaluate((s) => { document.documentElement.style.fontSize = `${16 * s}px`; }, scale);
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      }
      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        pcOverflow: (document.querySelector("#pc-live")?.scrollWidth ?? 0) - (document.querySelector("#pc-live")?.clientWidth ?? 0),
      }));
      expect(metrics.scrollWidth, `doc overflow at ${width}px s=${scale}`).toBeLessThanOrEqual(metrics.clientWidth);
      expect(metrics.pcOverflow, `pricechart overflow at ${width}px s=${scale}`).toBeLessThanOrEqual(1);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      for (const id of ["pc-live", "pc-candle"]) {
        const labels = page.locator(`#${id} svg .j3-price-chart-axis-txt`);
        await expect(labels.first()).toBeVisible();
        const clipped = await labels.evaluateAll((nodes) => nodes.filter((node) => {
          const box = node.getBoundingClientRect();
          const svg = node.ownerSVGElement.getBoundingClientRect();
          return box.left < svg.left || box.right > svg.right || box.top < svg.top || box.bottom > svg.bottom;
        }).map((node) => node.textContent));
        expect(clipped, `${id} clipped labels at ${width}px s=${scale}`).toEqual([]);
      }
    }
  },
);

test(
  "J3TimeRange thumb disables transition under reduced motion and settles on its chosen segment at 320 px (#1024)",
  verification({
    component: "j3timerange",
    category: "reflow",
    states: ["chosen", "reduced-motion"],
    variants: ["default"],
    note: "Chromium with prefers-reduced-motion: reduce: selecting Custom on J3TimeRange and shrinking the viewport from 360 px to 320 px leaves transition-property none on .j3-segmented-thumb and settles the thumb onto the chosen segment within the track bounds.",
  }),
  async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 360, height: 900 });
    const root = await fixture(page);
    const tr = root.locator("#tr-live");
    await tr.locator('button[role="radio"]', { hasText: "Custom" }).click();
    const chosen = tr.locator('button[role="radio"][aria-checked="true"]');
    const thumb = tr.locator(".j3-segmented-thumb");
    await expect(chosen).toHaveText("Custom");
    await expect(tr).toHaveClass(/j3-segmented--ready/);
    await expect(thumb).toHaveCSS("transition-property", "none");
    await page.setViewportSize({ width: 320, height: 900 });
    await expect.poll(async () => tr.evaluate((el) => {
      const t = el.querySelector(".j3-segmented-thumb")?.getBoundingClientRect();
      const c = el.querySelector('button[aria-checked="true"]')?.getBoundingClientRect();
      if (!t || !c) return null;
      return {
        aligned: Math.abs(t.left - c.left) <= 1 && Math.abs(t.top - c.top) <= 1
          && Math.abs(t.width - c.width) <= 1 && Math.abs(t.height - c.height) <= 1,
        inside: t.right <= el.getBoundingClientRect().right + 1,
      };
    })).toEqual({ aligned: true, inside: true });
  },
);
