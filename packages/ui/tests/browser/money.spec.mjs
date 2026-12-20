import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  moneyIn: "rgb(130, 217, 160)",
  moneyOut: "rgb(240, 113, 120)",
  moneyNeutral: "rgb(244, 238, 238)",
  moneyNote: "rgb(176, 111, 115)",
  rose: "rgb(233, 148, 153)",
  violet: "rgb(217, 166, 255)",
  heading: "rgb(244, 238, 238)",
  line: "rgb(72, 43, 43)",
  black: "rgb(0, 0, 0)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/money.ts").then(() => undefined));
  const root = page.locator("#money");
  await expect(root.locator("#m-inflow")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) => locator.evaluate((el, properties) => {
  const style = getComputedStyle(el);
  return Object.fromEntries(properties.map(name => [name, style.getPropertyValue(name)]));
}, properties);

const box = locator => locator.evaluate(el => {
  const { left, top, right, bottom, width, height } = el.getBoundingClientRect();
  return { left, top, right, bottom, width, height };
});

test("J3Money renders all four inventory states at v1.38 computed colours, sizes and opacity", verification({
  component: "j3money", category: "appearance",
  states: ["inflow", "outflow", "zero", "disabled"], variants: ["list", "signed"],
  note: "Chromium computed style for all four C3 row 37 inventory states (Inflow, Outflow, Zero/neutral, Disabled 38%) against v1.38 final cascade (A15) and approved v5 money roles. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const props = ["display", "font-size", "line-height", "font-weight", "font-variant-numeric", "color", "opacity"];

  expect(await styleOf(root.locator("#m-inflow"), props)).toEqual({
    display: "flex", "font-size": "14px", "line-height": "18px", "font-weight": "700",
    "font-variant-numeric": "tabular-nums", color: V138.moneyIn, opacity: "1",
  });
  expect(await styleOf(root.locator("#m-outflow"), props)).toEqual({
    display: "flex", "font-size": "14px", "line-height": "18px", "font-weight": "700",
    "font-variant-numeric": "tabular-nums", color: V138.moneyOut, opacity: "1",
  });
  expect(await styleOf(root.locator("#m-zero"), props)).toEqual({
    display: "flex", "font-size": "14px", "line-height": "18px", "font-weight": "700",
    "font-variant-numeric": "tabular-nums", color: V138.moneyNeutral, opacity: "1",
  });
  expect(await styleOf(root.locator("#m-disabled"), props)).toEqual({
    display: "flex", "font-size": "14px", "line-height": "18px", "font-weight": "700",
    "font-variant-numeric": "tabular-nums", color: V138.moneyNote, opacity: "0.38",
  });

  await expect(root.locator("#m-inflow")).toHaveText("+$1,240.00");
  await expect(root.locator("#m-outflow")).toHaveText("−$318.50");
  await expect(root.locator("#m-zero")).toHaveText("$0.00");
  await expect(root.locator("#m-disabled")).toHaveText("+$120.00");

  // Decimals are 0.72em (10.08px at 14px list size) and 700 weight.
  await expect(root.locator("#m-inflow .j3-money-dec")).toHaveCSS("font-size", "10.08px");
  await expect(root.locator("#m-inflow .j3-money-dec")).toHaveCSS("font-weight", "700");
});

test("J3Money sizes, unit code chip, masked width preservation, hero meta, and 600 ms flash work in Chromium", verification({
  component: "j3money", category: "appearance",
  states: ["row", "list", "card", "hero", "masked", "flash"], variants: ["code", "change", "sparkline", "reduced-motion"],
  note: "Chromium computed values for row/list/card/hero sizes (D-061), unit code chip sizing/frame (VALUE-CENSUS rows 33-36), width-preserving mask, hero change pill + sparkline, and 600 ms change flash skipped under provider motion=reduce.",
}), async ({ page }) => {
  const root = await fixture(page);
  await expect(root.locator("#m-row")).toHaveCSS("font-size", "12px");
  await expect(root.locator("#m-row")).toHaveCSS("line-height", "16px");
  await expect(root.locator("#m-card")).toHaveCSS("font-size", "20px");
  await expect(root.locator("#m-card")).toHaveCSS("line-height", "24px");
  await expect(root.locator("#m-hero .j3-money")).toHaveCSS("font-size", "32px");
  await expect(root.locator("#m-hero .j3-money")).toHaveCSS("line-height", "36px");

  // Unit code chip on list and hero.
  const listChip = root.locator("#m-list-code .j3-money-code");
  await expect(listChip).toHaveText("USD");
  await expect(listChip).toHaveCSS("border-top-width", "1px");
  await expect(listChip).toHaveCSS("border-top-color", V138.line);
  await expect(listChip).toHaveCSS("color", V138.rose);
  await expect(listChip).toHaveCSS("background-color", V138.black);

  // Hero has change pill and sparkline.
  await expect(root.locator("#m-hero .j3-change-pill")).toHaveText("¥1,240.00 (2.40%)");
  await expect(root.locator("#m-hero .j3-mini-spark")).toBeVisible();

  // Masked preserves exact width of unmasked equivalent.
  const maskedBox = await box(root.locator("#m-masked"));
  const unmaskedBox = await box(root.locator("#m-unmasked"));
  expect(Math.abs(maskedBox.width - unmaskedBox.width)).toBeLessThanOrEqual(0.5);
  await expect(root.locator("#m-masked .j3-money-num")).toHaveCSS("visibility", "hidden");
  await expect(root.locator("#m-masked .j3-money-mask")).toHaveText("••••");

  // PEN uses S/ symbol.
  await expect(root.locator("#m-pen .j3-money-sym")).toHaveText("S/");

  // Flash applies on amount change and skips under provider motion="reduce".
  await page.evaluate(() => {
    window.setLiveAmount(250);
    window.setReducedAmount(250);
  });
  await expect(root.locator("#m-live")).toHaveClass(/j3-money--flash-up/);
  await expect(root.locator("#m-reduced")).not.toHaveClass(/j3-money--flash-up/);
});

test("J3CurrencyCoin renders all three inventory states and stays fixed-pixel under 2x text scaling (A16)", verification({
  component: "j3currencycoin", category: "appearance",
  states: ["single", "pair", "code-fallback"], variants: ["24px", "32px", "text-scale-2x"],
  note: "Chromium computed geometry and colours for C3 row 38 inventory states (Single USD 24px, Pair USD/CNY 24px, Code fallback XTS/XXX 32px), verifying circular 1:1 marks, -4px pair overlap with 2px canvas cut ring, and fixed-pixel sprite invariance under 200% root text scaling per C3-04 slice ruling and A16.",
}), async ({ page }) => {
  const root = await fixture(page);
  const usd = root.locator("#c-usd .j3-currency-coin-mark");
  expect(await styleOf(usd, ["width", "height", "font-size", "border-top-left-radius", "border-top-width", "color"])).toEqual({
    width: "24px", height: "24px", "font-size": "12px", "border-top-left-radius": "50%", "border-top-width": "1px", color: V138.moneyIn,
  });

  // Pair: base coin has z-index 1 and 2px canvas box-shadow; quote overlaps by -4px.
  const pairBase = root.locator("#c-pair .j3-currency-coin-mark").nth(0);
  const pairQuote = root.locator("#c-pair .j3-currency-coin-mark").nth(1);
  await expect(pairBase).toHaveCSS("z-index", "1");
  await expect(pairBase).toHaveCSS("box-shadow", "rgb(0, 0, 0) 0px 0px 0px 2px");
  await expect(pairQuote).toHaveCSS("margin-inline-start", "-4px");
  await expect(pairQuote).toHaveCSS("color", V138.moneyOut);
  expect((await box(root.locator("#c-pair"))).width).toBe(44);

  // Code fallback XTS / XXX at 32px.
  const fb0 = root.locator("#c-fallback .j3-currency-coin-mark").nth(0);
  const fb1 = root.locator("#c-fallback .j3-currency-coin-mark").nth(1);
  await expect(fb0).toHaveText("XTS");
  await expect(fb1).toHaveText("XXX");
  await expect(fb0).toHaveCSS("width", "32px");
  await expect(fb0).toHaveCSS("height", "32px");
  await expect(fb0).toHaveCSS("font-size", "10px");
  await expect(fb0).toHaveCSS("color", V138.rose);

  // Scale root font-size to 200%: coins stay fixed-pixel sprites (A16 / C3-04 slice ruling).
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  await expect(usd).toHaveCSS("width", "24px");
  await expect(usd).toHaveCSS("height", "24px");
  await expect(usd).toHaveCSS("font-size", "12px");
  await expect(pairQuote).toHaveCSS("margin-inline-start", "-4px");
  await expect(fb0).toHaveCSS("width", "32px");
  await expect(fb0).toHaveCSS("font-size", "10px");
});

test("J3Money and J3CurrencyCoin have zero horizontal overflow at 1440 px and 412 px", verification({
  component: "j3money", category: "reflow",
  states: ["default"], variants: ["1440px", "412px"],
  note: "Chromium document scrollWidth <= clientWidth check at 1440px desktop and 412px phone viewports covering both J3Money (including hero with change pill and sparkline) and J3CurrencyCoin.",
}), async ({ page }) => {
  await fixture(page);
  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `viewport ${width}px`).toBeLessThanOrEqual(0);
  }
});

test("server-rendered J3Money and J3CurrencyCoin hydrate in Chromium with zero mismatch warnings", verification({
  component: "j3money", category: "rendering",
  states: ["inflow", "hero", "pair"], variants: ["ssr", "hydration"],
  note: "Chromium SSR renderToString followed by createSSRApp client hydration for J3Money (inflow + hero) and J3CurrencyCoin (pair), asserting zero Vue hydration mismatch warnings.",
}), async ({ page }) => {
  const warnings = [];
  page.on("console", message => { if (["warning", "error"].includes(message.type())) warnings.push(message.text()); });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/money-ssr.ts").then(() => undefined));
  await expect(page.locator("#ssr-inflow")).toHaveText("+$1,240.00");
  await expect(page.locator("#ssr-coin")).toHaveAttribute("aria-label", "USD to CNY currency pair");
  await page.evaluate(() => window.hydrate());
  await page.waitForFunction(() => window.ssrHydrated === true);
  await expect(page.locator("#ssr-hero .j3-change-pill")).toHaveText("¥1,240.00 (2.40%)");
  expect(warnings.filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
});
