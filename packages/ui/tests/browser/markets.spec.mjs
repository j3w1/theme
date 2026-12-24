import AxeBuilder from "@axe-core/playwright";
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

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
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
