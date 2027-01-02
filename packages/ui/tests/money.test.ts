import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readUiStyles } from "./helpers/styles";
import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, inject, nextTick, onMounted, provide, ref, watch } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import UI, { J3CurrencyCoin, J3Money, J3Provider, setPrivacyStorage as rootSetPrivacyStorage } from "../src/index";
import {
  changeArrow, changePill, finIcon, formatMoneyParts, J3_PRIVACY_KEY, miniSparkline, moneyFill, movement, numberText,
  resetPrivacyMode, setPrivacyStorage, solSymbol, syncPrivacyFromStorage, usePrivacyMode, type J3PrivacyStorage,
} from "../src/primitives/money";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");


beforeEach(() => {
  try { sessionStorage.removeItem("j3-privacy"); } catch {}
  setPrivacyStorage(() => window.sessionStorage);
  resetPrivacyMode();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  try { sessionStorage.removeItem("j3-privacy"); } catch {}
  setPrivacyStorage(null);
  resetPrivacyMode();
  document.body.innerHTML = "";
});

it("formatMoneyParts obeys Rulebook §20: comma grouping, no spaces in thousands, dot decimals, S/ for PEN, true minus, sign before symbol", () => {
  expect(solSymbol).toBe("S/");
  expect(formatMoneyParts(1240, "USD", "en", "in")).toEqual({
    sign: "+", symbol: "$", integer: "1,240", fraction: ".00", spoken: "plus 1,240.00 US dollars", zero: false,
  });
  expect(formatMoneyParts(-318.5, "USD", "en", "out")).toEqual({
    sign: "−", symbol: "$", integer: "318", fraction: ".50", spoken: "minus 318.50 US dollars", zero: false,
  });
  expect(formatMoneyParts(0, "USD", "en", "neutral")).toEqual({
    sign: "", symbol: "$", integer: "0", fraction: ".00", spoken: "0.00 US dollars", zero: true,
  });
  expect(formatMoneyParts(1234567.89, "PEN", "es-PE", "neutral")).toEqual({
    sign: "", symbol: "S/", integer: "1,234,567", fraction: ".89", spoken: "1,234,567.89 Peruvian soles", zero: false,
  });
  expect(formatMoneyParts(1234567.89, "CNY", "zh-CN", "neutral")).toEqual({
    sign: "", symbol: "¥", integer: "1,234,567", fraction: ".89", spoken: "1,234,567.89 Chinese yuan", zero: false,
  });
  expect(formatMoneyParts(1000, "JPY", "en", "in")).toEqual({
    sign: "+", symbol: "¥", integer: "1,000", fraction: "", spoken: "plus 1,000 Japanese yen", zero: false,
  });
  // Rounding to zero is treated as zero and unsigned.
  expect(formatMoneyParts(0.001, "USD", "en", "in").zero).toBe(true);
  expect(formatMoneyParts(0.001, "USD", "en", "in").sign).toBe("");
  // Unknown / malformed currency code never throws.
  const fallback = formatMoneyParts(42.5, "NOT_ISO", "en", "in");
  expect(fallback.integer).toBe("42");
  expect(fallback.fraction).toBe(".50");
  expect(fallback.sign).toBe("+");
  // Locale does not change grouping or decimal mark (Rulebook §20).
  const de = formatMoneyParts(1234567.89, "EUR", "de-DE", "neutral");
  expect(de.integer).toBe("1,234,567");
  expect(de.fraction).toBe(".89");
  expect(de.integer).not.toMatch(/\s/);
});

it("numberText, movement and moneyFill match v1.38 semantics", () => {
  expect(numberText(1234.5, 2)).toBe("1,234.50");
  expect(numberText(-0, 2)).toBe("0.00");
  expect(numberText(-42.1, 1)).toBe("−42.1");
  expect(numberText(Number.NaN)).toBe("NaN");
  expect(numberText(undefined)).toBe("—");

  expect(movement(100, undefined)).toBe("in");
  expect(movement(-100, undefined)).toBe("out");
  expect(movement(0, "in")).toBe("neutral");
  expect(movement(100, "in", true)).toBe("note");
  expect(movement(100, "out")).toBe("out");
  for (const kind of ["neutral", "balance", "total", "own", "bill", "credit", "fee", "charge", "loan", "refund"]) {
    expect(movement(100, kind), kind).toBe("neutral");
  }

  expect(moneyFill({ money: "in" })).toBe("var(--color-v5-money-in)");
  expect(moneyFill({ direction: "out" })).toBe("var(--color-v5-money-out-fill)");
  expect(moneyFill({ money: "fee" })).toBe("var(--color-v5-money-label)");
  expect(moneyFill({ money: "neutral" })).toBeNull();
});

it("J3Money renders all four inventory states: inflow, outflow, zero/neutral, and disabled", () => {
  const inflow = mount(J3Money, { props: { amount: 1240, signed: true } });
  expect(inflow.attributes("data-j3-cmp")).toBe("J3Money");
  expect(inflow.attributes("data-money")).toBe("in");
  expect(inflow.attributes("data-size")).toBe("list");
  expect(inflow.attributes("aria-label")).toBeUndefined();
  expect(inflow.find(".j3-money-sr").text()).toBe("plus 1,240.00 US dollars");
  expect(inflow.attributes("data-j3-selectable")).toBe("true");
  expect(inflow.find(".j3-money-num").text()).toBe("+$1,240.00");
  expect(inflow.find(".j3-money-sign").text()).toBe("+");
  expect(inflow.find(".j3-money-sym").text()).toBe("$");
  expect(inflow.find(".j3-money-int").text()).toBe("1,240");
  expect(inflow.find(".j3-money-dec").text()).toBe(".00");

  const outflow = mount(J3Money, { props: { amount: -318.5, signed: true } });
  expect(outflow.attributes("data-money")).toBe("out");
  expect(outflow.attributes("aria-label")).toBeUndefined();
  expect(outflow.find(".j3-money-sr").text()).toBe("minus 318.50 US dollars");
  expect(outflow.find(".j3-money-num").text()).toBe("−$318.50");

  const zero = mount(J3Money, { props: { amount: 0, signed: true } });
  expect(zero.attributes("data-money")).toBe("neutral");
  expect(zero.attributes("aria-label")).toBeUndefined();
  expect(zero.find(".j3-money-sr").text()).toBe("0.00 US dollars");
  expect(zero.find(".j3-money-sign").exists()).toBe(false);
  expect(zero.find(".j3-money-num").text()).toBe("$0.00");

  const disabled = mount(J3Money, { props: { amount: 120, disabled: true, signed: true } });
  expect(disabled.attributes("data-money")).toBe("note");
  expect(disabled.attributes("aria-disabled")).toBe("true");
  expect(disabled.attributes("aria-label")).toBeUndefined();
  expect(disabled.find(".j3-money-sr").text()).toBe("plus 120.00 US dollars");
  expect(disabled.find(".j3-money-num").text()).toBe("+$120.00");
});

it("J3Money supports all four sizes, categories, tint, code chip, note suffix, and fallback defaults", () => {
  for (const size of ["row", "list", "card", "hero"] as const) {
    const w = mount(J3Money, { props: { amount: 50, size } });
    expect(w.classes()).toContain(`j3-money--${size}`);
    expect(w.attributes("data-size")).toBe(size);
  }
  const badSize = mount(J3Money, { props: { amount: 50, size: "giant" as never } });
  expect(badSize.classes()).toContain("j3-money--list");
  expect(badSize.attributes("data-size")).toBe("list");

  for (const kind of ["bill", "credit", "fee", "charge", "loan", "refund", "balance", "total", "own", "neutral"] as const) {
    const w = mount(J3Money, { props: { amount: 95, kind } });
    expect(w.attributes("data-money"), kind).toBe("neutral");
    expect(w.find(".j3-money-sign").exists(), kind).toBe(false);
  }

  const withCode = mount(J3Money, { props: { amount: 48920.5, currency: "USD", size: "card", code: true, tint: true } });
  expect(withCode.classes()).toContain("j3-money--tint");
  expect(withCode.find(".j3-money-code").text()).toBe("USD");
  expect(withCode.find(".j3-money-note").exists()).toBe(false);

  const withNote = mount(J3Money, { props: { amount: 25, note: "est." } });
  expect(withNote.find(".j3-money-note").text()).toBe("est.");
  expect(withNote.find(".j3-money-code").exists()).toBe(false);

  // Omitted amount renders neutral $0.00.
  const empty = mount(J3Money);
  expect(empty.find(".j3-money-num").text()).toBe("$0.00");
  expect(empty.attributes("data-money")).toBe("neutral");
});

it("J3Money hero renders change pill (unsigned with arrow) and sparkline, and hides change pill when masked", () => {
  const hero = mount(J3Money, {
    props: {
      amount: 1234567.89, currency: "CNY", size: "hero", kind: "balance", code: true,
      change: { pct: 2.4, amount: 1240, currency: "CNY" },
      sparkline: [118200, 119450, 121300, 126480.5],
    },
  });
  expect(hero.classes()).toContain("j3-money-hero");
  expect(hero.attributes("data-j3-cmp")).toBe("J3Money");
  expect(hero.find(".j3-money--hero").exists()).toBe(true);
  expect(hero.find(".j3-money-code").text()).toBe("CNY");
  const pill = hero.find(".j3-change-pill");
  expect(pill.exists()).toBe(true);
  expect(pill.classes()).toContain("j3-change-pill--in");
  expect(pill.attributes("aria-label")).toBeUndefined();
  expect(pill.find(".j3-money-sr").element.textContent).toBe("Up ");
  expect(pill.text()).toBe("Up ¥1,240.00 (2.40%)");
  expect(pill.find(".j3-change-arrow--in").exists()).toBe(true);
  // Rulebook §20: changes carry arrow + unsigned figures, never arrow and sign together.
  expect(pill.find(".j3-change-pill-text").text()).toBe("¥1,240.00 (2.40%)");
  expect(pill.find(".j3-change-pill-text").text()).not.toMatch(/[+−-]/);
  expect(hero.find("svg.j3-mini-spark.j3-mini-spark--in").exists()).toBe(true);

  const maskedHero = mount(J3Money, {
    props: {
      amount: 1234567.89, currency: "CNY", size: "hero", kind: "balance", masked: true,
      change: { pct: -1.2, amount: -500 },
      sparkline: [120, 110],
    },
  });
  expect(maskedHero.find(".j3-change-pill").exists()).toBe(false);
  expect(maskedHero.find(".j3-money").attributes("aria-label")).toBeUndefined();
  expect(maskedHero.find(".j3-money-sr").text()).toBe("masked amount");
  expect(maskedHero.find(".j3-money-mask").text()).toBe("••••");
  expect(maskedHero.find(".j3-money-num").attributes("aria-hidden")).toBe("true");
  expect(maskedHero.find("svg.j3-mini-spark.j3-mini-spark--out").exists()).toBe(true);
});

it("J3Money honours masked prop, injected J3_PRIVACY_KEY ref, and usePrivacyMode session toggle", async () => {
  const direct = mount(J3Money, { props: { amount: 1240, masked: true } });
  expect(direct.attributes("data-money")).toBe("neutral");
  expect(direct.attributes("aria-label")).toBeUndefined();
  expect(direct.find(".j3-money-sr").text()).toBe("masked amount");
  expect(direct.find(".j3-money-val").classes()).toContain("j3-money-val--masked");
  expect(direct.find(".j3-money-mask").text()).toBe("••••");

  // Session privacy mode masks reactive J3Money instances and syncs sessionStorage + html[data-j3-privacy].
  const session = mount(J3Money, { props: { amount: 500 } });
  await nextTick();
  expect(session.attributes("data-money")).toBe("in");
  const privacy = usePrivacyMode();
  privacy.toggle();
  await nextTick();
  expect(session.attributes("data-money")).toBe("neutral");
  expect(session.find(".j3-money-sr").text()).toBe("masked amount");
  expect(sessionStorage.getItem("j3-privacy")).toBe("1");
  expect(document.documentElement.dataset.j3Privacy).toBe("1");

  // Explicit :masked="false" stays unmasked and never falls through to active session privacy when no J3_PRIVACY_KEY is injected.
  const explicitFalseSession = mount(J3Money, { props: { amount: 500, masked: false } });
  await nextTick();
  expect(explicitFalseSession.attributes("data-money")).toBe("in");
  expect(explicitFalseSession.find(".j3-money-sr").text()).toBe("plus 500.00 US dollars");
  expect(explicitFalseSession.classes()).not.toContain("j3-money--masked");

  // Dynamically toggling :masked between false and undefined reacts cleanly with active session privacy.
  await explicitFalseSession.setProps({ masked: undefined });
  expect(explicitFalseSession.attributes("data-money")).toBe("neutral");
  expect(explicitFalseSession.find(".j3-money-sr").text()).toBe("masked amount");
  expect(explicitFalseSession.classes()).toContain("j3-money--masked");
  await explicitFalseSession.setProps({ masked: false });
  expect(explicitFalseSession.attributes("data-money")).toBe("in");
  expect(explicitFalseSession.find(".j3-money-sr").text()).toBe("plus 500.00 US dollars");
  expect(explicitFalseSession.classes()).not.toContain("j3-money--masked");
  explicitFalseSession.unmount();

  // Scoped J3_PRIVACY_KEY=ref(false) overrides active session privacy and stays unmasked.
  const injected = ref(false);
  const scoped = mount(J3Money, {
    props: { amount: 500 },
    global: { provide: { [J3_PRIVACY_KEY as symbol]: injected } },
  });
  await nextTick();
  expect(scoped.attributes("data-money")).toBe("in");
  expect(scoped.find(".j3-money-sr").text()).toBe("plus 500.00 US dollars");

  // Explicit :masked="true" overrides scoped J3_PRIVACY_KEY=ref(false) and inactive session privacy.
  privacy.set(false);
  await nextTick();
  expect(session.attributes("data-money")).toBe("in");
  expect(sessionStorage.getItem("j3-privacy")).toBe("0");
  expect(document.documentElement.dataset.j3Privacy).toBeUndefined();
  const explicitTrueOverScope = mount(J3Money, {
    props: { amount: 500, masked: true },
    global: { provide: { [J3_PRIVACY_KEY as symbol]: ref(false) } },
  });
  expect(explicitTrueOverScope.attributes("data-money")).toBe("neutral");
  expect(explicitTrueOverScope.find(".j3-money-sr").text()).toBe("masked amount");

  // Explicit :masked="false" defers to scoped J3_PRIVACY_KEY=ref(true).
  injected.value = true;
  await nextTick();
  expect(scoped.attributes("data-money")).toBe("neutral");
  expect(scoped.find(".j3-money-sr").text()).toBe("masked amount");
  const explicitFalseOverScope = mount(J3Money, {
    props: { amount: 500, masked: false },
    global: { provide: { [J3_PRIVACY_KEY as symbol]: ref(true) } },
  });
  expect(explicitFalseOverScope.attributes("data-money")).toBe("neutral");
  expect(explicitFalseOverScope.find(".j3-money-sr").text()).toBe("masked amount");
});

it("J3Money flashes for 600 ms on amount change, clears on unmount, and skips under reduced motion", async () => {
  vi.useFakeTimers();
  const clear = vi.spyOn(globalThis, "clearTimeout");
  const w = mount(J3Money, { props: { amount: 100 } });
  expect(w.classes()).not.toContain("j3-money--flash-up");
  expect(w.classes()).not.toContain("j3-money--flash-down");

  await w.setProps({ amount: 150 });
  expect(w.classes()).toContain("j3-money--flash-up");
  await vi.advanceTimersByTimeAsync(599);
  expect(w.classes()).toContain("j3-money--flash-up");
  await vi.advanceTimersByTimeAsync(1);
  expect(w.classes()).not.toContain("j3-money--flash-up");

  await w.setProps({ amount: 80 });
  expect(w.classes()).toContain("j3-money--flash-down");
  w.unmount();
  expect(clear).toHaveBeenCalled();

  // Disabled does not flash.
  const disabled = mount(J3Money, { props: { amount: 100, disabled: true } });
  await disabled.setProps({ amount: 200 });
  expect(disabled.classes()).not.toContain("j3-money--flash-up");

  // Provider motion="reduce" skips flash.
  const reducedAmount = ref(100);
  const reduced = mount({
    render: () => h(J3Provider, { motion: "reduce" }, () => h(J3Money, { amount: reducedAmount.value })),
  });
  reducedAmount.value = 250;
  await nextTick();
  expect(reduced.find(".j3-money").classes()).not.toContain("j3-money--flash-up");
});

it("shared finance helpers changeArrow, changePill, miniSparkline, finIcon render cleanly", () => {
  const up = mount({ render: () => changeArrow("up") });
  expect(up.classes()).toEqual(["j3-change-arrow", "j3-change-arrow--in"]);
  expect(up.find("svg path").exists()).toBe(true);

  const flat = mount({ render: () => changeArrow("flat") });
  expect(flat.classes()).toEqual(["j3-change-arrow", "j3-change-arrow--flat"]);
  expect(flat.find("svg rect").exists()).toBe(true);

  const pillDown = mount({ render: () => changePill({ pct: -0.45 })! });
  expect(pillDown.attributes("aria-label")).toBeUndefined();
  expect(pillDown.find(".j3-money-sr").element.textContent).toBe("Down ");
  expect(pillDown.text()).toBe("Down 0.45%");
  expect(pillDown.find(".j3-change-pill-text").text()).toBe("0.45%");

  expect(miniSparkline([10])).toBeNull();
  const spark = mount({ render: () => miniSparkline([10, 12, 15])! });
  expect(spark.classes()).toContain("j3-mini-spark--in");
  expect(spark.findAll("path")).toHaveLength(2);
  expect(spark.find("circle").exists()).toBe(true);

  const icon = mount({ render: () => finIcon("in", 24) });
  expect(icon.classes()).toContain("j3-fin-icon--in");
  expect(icon.attributes("style")).toContain("width: 24px");
  expect(icon.attributes("aria-hidden")).toBe("true");
});

it("J3CurrencyCoin renders all inventory states: single USD, pair USD/CNY, code fallback XTS/XXX, clamping, and showCode", () => {
  const single = mount(J3CurrencyCoin, { props: { code: "USD", size: 24 } });
  expect(single.attributes("data-j3-cmp")).toBe("J3CurrencyCoin");
  expect(single.attributes("role")).toBe("img");
  expect(single.attributes("aria-label")).toBe("USD (US Dollar)");
  expect(single.attributes("data-j3-selectable")).toBe("false");
  expect(single.classes()).toEqual(["j3-currency-coin"]);
  const marks1 = single.findAll(".j3-currency-coin-mark");
  expect(marks1).toHaveLength(1);
  expect(marks1[0]!.text()).toBe("$");
  expect(marks1[0]!.attributes("aria-hidden")).toBe("true");
  expect(marks1[0]!.attributes("style")).toContain("width: 24px");
  expect(marks1[0]!.attributes("style")).toContain("height: 24px");
  expect(marks1[0]!.attributes("style")).toContain("font-size: 13px");

  const pair = mount(J3CurrencyCoin, { props: { code: "USD", quote: "CNY", size: 24 } });
  expect(pair.classes()).toContain("j3-currency-coin--pair");
  expect(pair.attributes("aria-label")).toBe("USD to CNY currency pair");
  const marks2 = pair.findAll(".j3-currency-coin-mark");
  expect(marks2).toHaveLength(2);
  expect(marks2[0]!.text()).toBe("$");
  expect(marks2[0]!.classes()).toContain("j3-currency-coin-mark--usd");
  expect(marks2[1]!.text()).toBe("CN¥");
  expect(marks2[1]!.classes()).toContain("j3-currency-coin-mark--cny");
  expect(marks2[1]!.classes()).toContain("j3-currency-coin-mark--quote");

  // CNY and JPY stay distinct by symbol even without showCode (#1180).
  const yenPair = mount(J3CurrencyCoin, { props: { code: "CNY", quote: "JPY", size: 24 } });
  expect(yenPair.findAll(".j3-currency-coin-mark").map(m => m.text())).toEqual(["CN¥", "JP¥"]);

  const fallback = mount(J3CurrencyCoin, { props: { code: "XTS", quote: "XXX", size: 32 } });
  expect(fallback.attributes("aria-label")).toBe("XTS to XXX currency pair");
  const marks3 = fallback.findAll(".j3-currency-coin-mark");
  expect(marks3.map(m => m.text())).toEqual(["XTS", "XXX"]);
  expect(marks3[0]!.classes()).toContain("j3-currency-coin-mark--default");
  expect(marks3[0]!.attributes("style")).toContain("width: 32px");
  expect(marks3[0]!.attributes("style")).toContain("font-size: 12px");

  // showCode on single coin vs pair.
  const shown = mount(J3CurrencyCoin, { props: { code: "pen", showCode: true, size: 24 } });
  expect(shown.find(".j3-currency-coin-mark").text()).toBe("PEN");
  expect(shown.attributes("aria-label")).toBe("PEN (Peruvian Sol)");
  const pairShown = mount(J3CurrencyCoin, { props: { code: "PEN", quote: "USD", showCode: true } });
  expect(pairShown.findAll(".j3-currency-coin-mark").map(m => m.text())).toEqual(["S/", "$"]);

  // Size clamping 16..48 and invalid fallback to 28.
  expect(mount(J3CurrencyCoin, { props: { code: "USD", size: 8 } }).find(".j3-currency-coin-mark").attributes("style")).toContain("width: 16px");
  expect(mount(J3CurrencyCoin, { props: { code: "USD", size: 96 } }).find(".j3-currency-coin-mark").attributes("style")).toContain("width: 48px");
  expect(mount(J3CurrencyCoin, { props: { code: "USD", size: 0 } }).find(".j3-currency-coin-mark").attributes("style")).toContain("width: 28px");
});

it("J3Money and J3CurrencyCoin render deterministically on the server and hydrate without mismatch", async () => {
  const tree = () => h(J3Provider, null, () => [
    h(J3Money, { amount: 1240, signed: true }),
    h(J3Money, { amount: -318.5, currency: "PEN", size: "card", code: true }),
    h(J3Money, {
      amount: 1234567.89, currency: "CNY", size: "hero", kind: "balance", code: true,
      change: { pct: 2.4, amount: 1240 }, sparkline: [100, 120, 140],
    }),
    h(J3CurrencyCoin, { code: "USD", quote: "CNY", size: 24 }),
  ]);
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(html).toContain('<span class="j3-money-sign">+</span><span class="j3-money-sym">$</span>');
  expect(html).toContain("1,240");
  expect(html).toContain("S/");
  expect(html).toContain("USD to CNY currency pair");

  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  await nextTick();
  expect([...warn.mock.calls, ...error.mock.calls].map(String).filter(t => /hydrat|mismatch/i.test(t))).toEqual([]);
  app.unmount();
});

it("J3Money uses rem for text sizes and line heights (D-061)", () => {
  const css = readUiStyles();
  const from = css.indexOf("/* J3Money:");
  expect(from).toBeGreaterThan(-1);
  const block = css.slice(from);
  const clean = block.replace(/\/\*[\s\S]*?\*\//g, "");
  const moneySection = clean.slice(0, clean.indexOf(".j3-currency-coin"));
  const sizes = [...moneySection.matchAll(/(font-size|line-height):\s*([^;]+);/g)].map(m => `${m[1]}: ${m[2]}`);
  expect(sizes.filter(s => /\dpx/.test(s))).toEqual([]);
});

it("J3CurrencyCoin uses no direction or status-collision colours: no money-in, money-out, green, danger, accent or violet (#1180, D-108)", () => {
  const coinCss = readFileSync(path.join(pkgRoot, "src/styles/components/j3currencycoin.css"), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  for (const forbidden of ["--color-v5-money-in", "--color-v5-money-out", "--color-v5-green", "--color-v5-danger", "--color-v5-accent", "--color-v5-violet"]) {
    expect(coinCss, `j3currencycoin.css must not use ${forbidden}`).not.toContain(forbidden);
  }
});

it("a2.1: server render with masked or exported J3_PRIVACY_KEY emits zero clear digits or hero change pill", async () => {
  const { default: FreshUI, J3Money: FreshMoney, J3Provider: FreshProvider, J3_PRIVACY_KEY: RootPrivacyKey } = await import("../src/index");
  const html = await renderToString(
    createSSRApp(
      defineComponent({
        setup() {
          provide(RootPrivacyKey, ref(true));
          return () =>
            h(FreshProvider, null, () => [
              h(FreshMoney, { amount: 1240, signed: true }),
              h(FreshMoney, {
                amount: 1234567.89, currency: "CNY", size: "hero", kind: "balance", code: true,
                change: { pct: 2.4, amount: 1240, currency: "CNY" }, sparkline: [100, 120, 140],
              }),
            ]);
        },
      }),
    ).use(FreshUI),
  );
  expect(html).toContain("••••");
  expect(html).not.toContain("1,240");
  expect(html).not.toContain("1,234,567");
  expect(html).not.toContain("j3-change-pill");
});

it("documents that generic fields must replace their own private SSR text and ARIA", async () => {
  const Field = defineComponent({
    props: { maskOnServer: Boolean },
    setup(props) {
      const privacy = inject(J3_PRIVACY_KEY);
      return () => {
        const masked = props.maskOnServer && privacy?.value;
        return h("span", {
          class: "j3-private-until-hydrated",
          "aria-label": masked ? "Amount hidden" : "Amount 640",
        }, masked ? "••••" : "640");
      };
    },
  });
  const unmasked = await renderToString(createSSRApp(Field).provide(J3_PRIVACY_KEY, ref(true)));
  expect(unmasked).toContain('aria-label="Amount 640"');
  expect(unmasked).toContain(">640</span>");

  const masked = await renderToString(
    createSSRApp(Field, { maskOnServer: true }).provide(J3_PRIVACY_KEY, ref(true)),
  );
  expect(masked).toContain('aria-label="Amount hidden"');
  expect(masked).toContain(">••••</span>");
  expect(masked).not.toContain("640");

  const readme = readFileSync(path.join(pkgRoot, "README.md"), "utf8");
  expect(readme.replace(/\s+/g, " ")).toContain(
    "For generic fields, omit or replace sensitive text and ARIA labels during server rendering",
  );
});

it("a2.1: provided J3_PRIVACY_KEY works deterministically across SSR and hydration without consulting sessionStorage", async () => {
  const buildTree = (masked: boolean) => defineComponent({
    setup() {
      provide(J3_PRIVACY_KEY, ref(masked));
      return () => h(J3Provider, null, () => [
        h(J3Money, { amount: 1240, signed: true }),
        h(J3Money, {
          amount: 1234567.89, currency: "CNY", size: "hero", kind: "balance", code: true,
          change: { pct: 2.4, amount: 1240, currency: "CNY" }, sparkline: [100, 120, 140],
        }),
      ]);
    },
  });

  const maskedHtml = await renderToString(createSSRApp(buildTree(true)).use(UI));
  expect(maskedHtml).toContain("••••");
  expect(maskedHtml).not.toContain("1,240");
  expect(maskedHtml).not.toContain("1,234,567");
  expect(maskedHtml).not.toContain("j3-change-pill");

  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = maskedHtml;
  const app = createSSRApp(buildTree(true)).use(UI);
  app.mount(host);
  await nextTick();
  expect([...warn.mock.calls, ...error.mock.calls].map(String).filter(t => /hydrat|mismatch/i.test(t))).toEqual([]);
  app.unmount();

  const unmaskedHtml = await renderToString(createSSRApp(buildTree(false)).use(UI));
  expect(unmaskedHtml).toContain("1,240");
  expect(unmaskedHtml).toContain("j3-change-pill");
});

it("a2.2: J3Money and changePill expose spoken text via visually hidden .j3-money-sr without prohibited aria-label on span", () => {
  const inflow = mount(J3Money, { props: { amount: 1240, signed: true } });
  expect(inflow.attributes("aria-label")).toBeUndefined();
  expect(inflow.find(".j3-money-sr").text()).toBe("plus 1,240.00 US dollars");
  expect(inflow.find(".j3-money-num").attributes("aria-hidden")).toBe("true");

  const masked = mount(J3Money, { props: { amount: 1240, masked: true } });
  expect(masked.attributes("aria-label")).toBeUndefined();
  expect(masked.find(".j3-money-sr").text()).toBe("masked amount");
  expect(masked.find(".j3-money-num").attributes("aria-hidden")).toBe("true");
  expect(masked.find(".j3-money-mask").attributes("aria-hidden")).toBe("true");

  const disabled = mount(J3Money, { props: { amount: 120, disabled: true, signed: true } });
  expect(disabled.attributes("aria-label")).toBeUndefined();
  expect(disabled.find(".j3-money-sr").text()).toBe("plus 120.00 US dollars");

  const pillDown = mount({ render: () => changePill({ pct: -4.2, amount: -120, currency: "USD" })! });
  expect(pillDown.attributes("aria-label")).toBeUndefined();
  expect(pillDown.find(".j3-change-arrow").attributes("aria-hidden")).toBe("true");
  expect(pillDown.find(".j3-money-sr").element.textContent).toBe("Down ");
  expect(pillDown.text()).toBe("Down $120.00 (4.20%)");
  expect(pillDown.find(".j3-change-pill-text").text()).toBe("$120.00 (4.20%)");
});

it("a2.3: J3Money skips flash when masked or non-finite, and clears active flash immediately on disable/mask/non-finite", async () => {
  vi.useFakeTimers();
  const clear = vi.spyOn(globalThis, "clearTimeout");

  // Masked 50 -> 60 gets no flash class.
  const masked = mount(J3Money, { props: { amount: 50, masked: true } });
  await masked.setProps({ amount: 60 });
  expect(masked.classes()).not.toContain("j3-money--flash-up");
  expect(masked.classes()).not.toContain("j3-money--flash-down");

  // Disabling mid-flash clears flashDir and timer immediately.
  const live = mount(J3Money, { props: { amount: 50 } });
  await live.setProps({ amount: 60 });
  expect(live.classes()).toContain("j3-money--flash-up");
  clear.mockClear();
  await live.setProps({ disabled: true });
  expect(live.classes()).not.toContain("j3-money--flash-up");
  expect(clear).toHaveBeenCalled();

  // Masking mid-flash clears flashDir and timer immediately.
  const maskLive = mount(J3Money, { props: { amount: 50 } });
  await maskLive.setProps({ amount: 60 });
  expect(maskLive.classes()).toContain("j3-money--flash-up");
  clear.mockClear();
  await maskLive.setProps({ masked: true });
  expect(maskLive.classes()).not.toContain("j3-money--flash-up");
  expect(clear).toHaveBeenCalled();

  // 50 -> NaN and NaN -> Infinity get no flash class.
  const nonFinite = mount(J3Money, { props: { amount: 50 } });
  await nonFinite.setProps({ amount: Number.NaN });
  expect(nonFinite.classes()).not.toContain("j3-money--flash-up");
  expect(nonFinite.classes()).not.toContain("j3-money--flash-down");
  await nonFinite.setProps({ amount: Number.POSITIVE_INFINITY });
  expect(nonFinite.classes()).not.toContain("j3-money--flash-up");
  expect(nonFinite.classes()).not.toContain("j3-money--flash-down");
});

it("a2.4: changePill and miniSparkline sanitize non-finite values and never emit NaN/Infinity in SSR or DOM", async () => {
  const partialPill = changePill({ pct: Number.NaN, amount: 100 });
  expect(partialPill).not.toBeNull();
  const partialMount = mount({ render: () => partialPill! });
  expect(partialMount.classes()).toContain("j3-change-pill--in");
  expect(partialMount.find(".j3-change-pill-text").text()).toBe("$100.00");
  expect(partialMount.html()).not.toMatch(/NaN|Infinity/);

  expect(changePill({ pct: Number.POSITIVE_INFINITY })).toBeNull();
  expect(changePill({ pct: Number.NaN })).toBeNull();

  const filteredSpark = miniSparkline([100, Number.NaN, 200]);
  expect(filteredSpark).not.toBeNull();
  const sparkMount = mount({ render: () => filteredSpark! });
  expect(sparkMount.html()).not.toMatch(/NaN|Infinity/);
  expect(sparkMount.classes()).toContain("j3-mini-spark--in");

  expect(miniSparkline([Number.NaN, Number.POSITIVE_INFINITY])).toBeNull();

  const ssrHtml = await renderToString(
    createSSRApp(() =>
      h(J3Provider, null, () => [
        h(J3Money, {
          amount: 500, size: "hero",
          change: { pct: Number.NaN, amount: 100 },
          sparkline: [100, Number.NaN, 200],
        }),
        h(J3Money, {
          amount: 500, size: "hero",
          change: { pct: Number.POSITIVE_INFINITY },
          sparkline: [Number.NaN, Number.POSITIVE_INFINITY],
        }),
      ]),
    ).use(UI),
  );
  expect(ssrHtml).not.toMatch(/NaN|Infinity/);
  expect(ssrHtml).toContain("$100.00");
  expect(ssrHtml.match(/j3-change-pill-text/g)?.length).toBe(1);
  expect(ssrHtml.match(/j3-mini-spark--/g)?.length).toBe(1);
});

it("a2.5: J3Money isolates the formatted numeric run LTR with dir=ltr and unicode-bidi: isolate", () => {
  const standard = mount(J3Money, { props: { amount: -318.5, signed: true, code: true } });
  expect(standard.find(".j3-money-num").attributes("dir")).toBe("ltr");
  const hero = mount(J3Money, { props: { amount: -318.5, size: "hero", change: { pct: -1.2 } } });
  expect(hero.find(".j3-money-num").attributes("dir")).toBe("ltr");
  const css = readUiStyles();
  const block = css.slice(css.indexOf("/* J3Money:"));
  expect(block).toMatch(/\.j3-money-num\s*\{[^}]*direction:\s*ltr;/);
  expect(block).toMatch(/\.j3-money-num\s*\{[^}]*unicode-bidi:\s*isolate;/);
});

it("a2.8: J3CurrencyCoin clamps negative finite sizes to 16px while 0, undefined, and NaN fall back to 28px (mount + SSR)", async () => {
  expect(mount(J3CurrencyCoin, { props: { code: "USD", size: -1 } }).find(".j3-currency-coin-mark").attributes("style")).toContain("width: 16px");
  expect(mount(J3CurrencyCoin, { props: { code: "USD", size: 0 } }).find(".j3-currency-coin-mark").attributes("style")).toContain("width: 28px");
  expect(mount(J3CurrencyCoin, { props: { code: "USD", size: undefined } }).find(".j3-currency-coin-mark").attributes("style")).toContain("width: 28px");
  expect(mount(J3CurrencyCoin, { props: { code: "USD", size: Number.NaN } }).find(".j3-currency-coin-mark").attributes("style")).toContain("width: 28px");

  const htmlNeg = await renderToString(createSSRApp(() => h(J3CurrencyCoin, { code: "USD", size: -1 })).use(UI));
  expect(htmlNeg).toContain("width:16px");
  const htmlZero = await renderToString(createSSRApp(() => h(J3CurrencyCoin, { code: "USD", size: 0 })).use(UI));
  expect(htmlZero).toContain("width:28px");
  const htmlNaN = await renderToString(createSSRApp(() => h(J3CurrencyCoin, { code: "USD", size: Number.NaN })).use(UI));
  expect(htmlNaN).toContain("width:28px");
});

it("a4.1: exports J3_PRIVACY_KEY and usePrivacyMode from package root and keeps SSR/hydration deterministic", async () => {
  const pkgRoot = await import("../src/index");
  expect((pkgRoot as Record<string, unknown>).J3_PRIVACY_KEY).toBe(J3_PRIVACY_KEY);
  expect((pkgRoot as Record<string, unknown>).usePrivacyMode).toBe(usePrivacyMode);

  const tree = (masked: boolean) => defineComponent({
    setup() {
      provide(J3_PRIVACY_KEY, ref(masked));
      return () => h(J3Provider, null, () => [
        h(J3Money, { amount: 1240, signed: true }),
        h(J3Money, { amount: 1240, size: "hero", change: { pct: 2.4, amount: 1240 } }),
      ]);
    },
  });
  const serverHtml = await renderToString(createSSRApp(tree(true)).use(UI));
  expect(serverHtml).toContain("••••");
  expect(serverHtml).not.toContain("1,240");
  expect(serverHtml).not.toContain("j3-change-pill");

  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = serverHtml;
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const app = createSSRApp(tree(true)).use(UI);
  app.mount(host);
  await nextTick();
  const mismatches = [...warn.mock.calls, ...error.mock.calls].map(String).filter(s => /hydrat|mismatch/i.test(s));
  expect(mismatches).toEqual([]);
  const firstMoney = host.querySelector(".j3-money")!;
  expect(firstMoney.classList.contains("j3-money--masked")).toBe(true);
  expect(firstMoney.getAttribute("data-money")).toBe("neutral");
  expect(firstMoney.querySelector(".j3-money-mask")?.textContent).toBe("••••");
  expect(firstMoney.querySelector(".j3-money-sr")?.textContent).toBe("masked amount");
  expect(host.querySelector(".j3-change-pill")).toBeNull();
  app.unmount();
  host.remove();
});

it("a4.2 & a4.4: masked/disabled/non-finite CSS suppresses flash tint and transition immediately, and disabled code chip keeps v1.38 hover", () => {
  const css = readUiStyles();
  const block = css.slice(css.indexOf("/* J3Money:"));
  expect(block).toMatch(/\.j3-money--masked,\s*\.j3-money--no-flash,\s*\.j3-money\[aria-disabled="true"\]\s*\{[^}]*background(?:-color)?:\s*transparent;[^}]*transition:\s*none;/);
  expect(block).not.toContain('.j3-money:not([aria-disabled="true"]) > .j3-money-code:hover');
  expect(block).toContain(".j3-money > .j3-money-code:hover");
  // a7.1: selection rule targets rendered .j3-currency-coin class (not .j3-coin).
  expect(css).toContain('.j3-currency-coin)[data-j3-selectable="true"]');
  expect(css).toContain('.j3-currency-coin)[data-j3-selectable="false"]');
  expect(css).toContain('.j3-currency-coin)[data-j3-selectable="all"]');
  expect(css).not.toContain(".j3-coin)");
});

it("a7.2 & a7.4: mid-flash transition to NaN/Infinity suppresses fade immediately, and large sparklines avoid spread limit", async () => {
  vi.useFakeTimers();
  const w = mount(J3Money, { props: { amount: 100 } });
  await w.setProps({ amount: 250 });
  expect(w.classes()).toContain("j3-money--flash-up");
  expect(w.classes()).not.toContain("j3-money--no-flash");
  await w.setProps({ amount: Number.NaN });
  expect(w.classes()).not.toContain("j3-money--flash-up");
  expect(w.classes()).toContain("j3-money--no-flash");
  await w.setProps({ amount: 300 });
  expect(w.classes()).not.toContain("j3-money--no-flash");
  await w.setProps({ amount: 400 });
  expect(w.classes()).toContain("j3-money--flash-up");
  await w.setProps({ amount: Number.POSITIVE_INFINITY });
  expect(w.classes()).not.toContain("j3-money--flash-up");
  expect(w.classes()).toContain("j3-money--no-flash");
  w.unmount();

  // a7.4: 200,000 finite points compute min/max iteratively without hitting Math.min/max spread stack limits.
  const large = Array.from({ length: 200_000 }, (_, i) => i % 100);
  const spark = miniSparkline(large);
  expect(spark).not.toBeNull();
});

it("a4.3: miniSparkline emits only finite SVG coordinates for extreme finite endpoints with NaN", async () => {
  const spark = miniSparkline([-Number.MAX_VALUE, Number.NaN, Number.MAX_VALUE]);
  expect(spark).not.toBeNull();
  const mounted = mount({ render: () => spark! });
  expect(mounted.html()).not.toMatch(/NaN|Infinity/);
  const ssrHtml = await renderToString(
    createSSRApp(() => h(J3Money, { amount: 500, size: "hero", sparkline: [-Number.MAX_VALUE, Number.NaN, Number.MAX_VALUE] })).use(UI),
  );
  expect(ssrHtml).not.toMatch(/NaN|Infinity/);
});

it("C3-04b (#312): standalone usePrivacyMode reads storage, toggles 1 -> 0 -> 1, and syncs html[data-j3-privacy]", () => {
  sessionStorage.clear();
  resetPrivacyMode();
  sessionStorage.setItem("j3-privacy", "1");
  const mode = usePrivacyMode();
  expect(mode.masked.value).toBe(true);
  expect(document.documentElement.dataset.j3Privacy).toBe("1");
  mode.toggle();
  expect(mode.masked.value).toBe(false);
  expect(sessionStorage.getItem("j3-privacy")).toBe("0");
  expect(document.documentElement.dataset.j3Privacy).toBeUndefined();
  mode.toggle();
  expect(mode.masked.value).toBe(true);
  expect(sessionStorage.getItem("j3-privacy")).toBe("1");
  expect(document.documentElement.dataset.j3Privacy).toBe("1");
});

it("C3-04b (#312): warm-ref SSR toggle-only route hydrates with zero mismatch and SSR server calls stay isolated", async () => {
  const PrivacyToggle = defineComponent({
    setup() {
      const privacy = usePrivacyMode();
      return () => h("button", {
        type: "button",
        "aria-pressed": String(privacy.masked.value),
        onClick: privacy.toggle,
      }, privacy.masked.value ? "Privacy on" : "Privacy off");
    },
  });

  // Warm the shared client ref before SSR render and hydration.
  sessionStorage.setItem("j3-privacy", "1");
  const warmed = usePrivacyMode();
  expect(warmed.masked.value).toBe(true);
  expect(document.documentElement.dataset.j3Privacy).toBe("1");

  const warmSsr = await renderToString(createSSRApp(PrivacyToggle));
  expect(warmSsr).toContain('aria-pressed="false"');
  expect(warmSsr).toContain("Privacy off");

  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  const host = document.createElement("div");
  document.body.appendChild(host);
  host.innerHTML = warmSsr;
  const app = createSSRApp(PrivacyToggle);
  app.mount(host);
  await nextTick();

  const mismatches = [...warnSpy.mock.calls, ...errSpy.mock.calls]
    .map(args => args.join(" "))
    .filter(text => /hydrat|mismatch/i.test(text));
  expect(mismatches).toEqual([]);
  const btn = host.querySelector("button")!;
  expect(btn.getAttribute("aria-pressed")).toBe("true");
  expect(btn.textContent).toBe("Privacy on");
  app.unmount();
  host.remove();
  warnSpy.mockRestore();
  errSpy.mockRestore();

  // SSR isolation: when window is undefined, usePrivacyMode uses a per-call local ref and never leaks across calls or mutates client state.
  sessionStorage.clear();
  resetPrivacyMode();
  vi.stubGlobal("window", undefined);
  try {
    const first = usePrivacyMode();
    expect(first.masked.value).toBe(false);
    first.set(true);
    expect(first.masked.value).toBe(true);

    const second = usePrivacyMode();
    expect(second.masked.value).toBe(false);
    second.toggle();
    expect(second.masked.value).toBe(true);

    const third = usePrivacyMode();
    expect(third.masked.value).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
  expect(usePrivacyMode().masked.value).toBe(false);
  expect(document.documentElement.dataset.j3Privacy).toBeUndefined();
});

it("C3-04b (#312): usePrivacyMode resynchronizes after external sessionStorage.clear() and keeps fallback state only when setItem throws", async () => {
  const mode = usePrivacyMode();
  mode.set(true);
  expect(mode.masked.value).toBe(true);
  expect(sessionStorage.getItem("j3-privacy")).toBe("1");
  expect(document.documentElement.dataset.j3Privacy).toBe("1");

  // External clear after successful set(true) resyncs on subsequent standalone call.
  sessionStorage.clear();
  const resynced = usePrivacyMode();
  expect(resynced.masked.value).toBe(false);
  expect(mode.masked.value).toBe(false);
  expect(document.documentElement.dataset.j3Privacy).toBeUndefined();

  // External clear after successful set(true) also resyncs when a component mounts.
  mode.set(true);
  expect(document.documentElement.dataset.j3Privacy).toBe("1");
  sessionStorage.clear();
  const money = mount(J3Money, { props: { amount: 500 } });
  await nextTick();
  expect(mode.masked.value).toBe(false);
  expect(document.documentElement.dataset.j3Privacy).toBeUndefined();
  expect(money.attributes("data-money")).toBe("in");
  money.unmount();

  // When setItem throws SecurityError (while getItem still returns null), in-memory fallback survives subsequent calls.
  sessionStorage.clear();
  resetPrivacyMode();
  const writeDenied = vi.spyOn(window, "sessionStorage", "get").mockReturnValue({
    getItem: () => null,
    setItem: () => { throw new DOMException("Storage write denied", "SecurityError"); },
  } as unknown as Storage);
  try {
    const fallbackMode = usePrivacyMode();
    expect(() => fallbackMode.set(true)).not.toThrow();
    expect(fallbackMode.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");

    const again = usePrivacyMode();
    expect(again.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");
  } finally {
    writeDenied.mockRestore();
  }
});

it("C3-04b (#312): SSR toggle-only route calling usePrivacyMode hydrates with zero mismatch and adopts saved sessionStorage on mount", async () => {
  const PrivacyToggle = defineComponent({
    setup() {
      const privacy = usePrivacyMode();
      return () => h("button", {
        type: "button",
        "aria-pressed": String(privacy.masked.value),
        onClick: privacy.toggle,
      }, privacy.masked.value ? "Privacy on" : "Privacy off");
    },
  });

  const toggleSsr = await renderToString(createSSRApp(PrivacyToggle));
  expect(toggleSsr).toContain('aria-pressed="false"');
  expect(toggleSsr).toContain("Privacy off");

  sessionStorage.setItem("j3-privacy", "1");
  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  const toggleHost = document.createElement("div");
  document.body.appendChild(toggleHost);
  toggleHost.innerHTML = toggleSsr;
  const toggleApp = createSSRApp(PrivacyToggle);
  toggleApp.mount(toggleHost);
  await nextTick();

  const hydrateWarnings = [...warnSpy.mock.calls, ...errSpy.mock.calls]
    .map(args => args.join(" "))
    .filter(text => /hydrat|mismatch/i.test(text));
  expect(hydrateWarnings).toEqual([]);
  const btn = toggleHost.querySelector("button")!;
  expect(btn.getAttribute("aria-pressed")).toBe("true");
  expect(btn.textContent).toBe("Privacy on");
  expect(document.documentElement.dataset.j3Privacy).toBe("1");

  btn.click();
  await nextTick();
  expect(btn.getAttribute("aria-pressed")).toBe("false");
  expect(btn.textContent).toBe("Privacy off");
  expect(sessionStorage.getItem("j3-privacy")).toBe("0");
  expect(document.documentElement.dataset.j3Privacy).toBeUndefined();
  toggleApp.unmount();
  toggleHost.remove();
});

it("C3-04b (#312): pre-hydration CSS guard lives in j3money.css (not index.css), hydrates session privacy cleanly, and releases scoped J3_PRIVACY_KEY=ref(false)", async () => {
  const moneyCss = readFileSync(path.join(pkgRoot, "src/styles/components/j3money.css"), "utf8");
  const indexCss = readFileSync(path.join(pkgRoot, "src/styles/index.css"), "utf8");
  expect(moneyCss).toContain('[data-j3-privacy="1"] .j3-money:not(.j3-money--masked):not([data-j3-hydrated="1"]) > .j3-money-val > .j3-money-num { visibility: hidden; }');
  expect(moneyCss).toContain('[data-j3-privacy="1"] .j3-money:not(.j3-money--masked):not([data-j3-hydrated="1"]) > .j3-money-val > .j3-money-sr,');
  expect(moneyCss).toContain('[data-j3-privacy="1"] .j3-money-hero:not([data-j3-hydrated="1"]) > .j3-money-hero-meta > .j3-change-pill { display: none; }');
  expect(indexCss).not.toContain("data-j3-privacy");

  // Server render without storage -> client hydration with sessionStorage j3-privacy=1 hydrates with zero mismatch into masked state.
  const clearTree = () => h(J3Provider, null, () => [
    h(J3Money, { amount: 1240, signed: true }),
    h(J3Money, { amount: 1240, size: "hero", change: { pct: 2.4, amount: 1240 } }),
  ]);
  const clearHtml = await renderToString(createSSRApp(clearTree).use(UI));
  expect(clearHtml).not.toContain("data-j3-hydrated");
  expect(clearHtml).toContain("1,240");

  sessionStorage.setItem("j3-privacy", "1");
  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = clearHtml;
  const app = createSSRApp(clearTree).use(UI);
  app.mount(host);
  await nextTick();
  expect([...warnSpy.mock.calls, ...errSpy.mock.calls].map(String).filter(t => /hydrat|mismatch/i.test(t))).toEqual([]);
  const hydratedMoney = host.querySelector(".j3-money")!;
  expect(hydratedMoney.getAttribute("data-j3-hydrated")).toBe("1");
  expect(hydratedMoney.classList.contains("j3-money--masked")).toBe(true);
  expect(hydratedMoney.querySelector(".j3-money-mask")?.textContent).toBe("••••");
  expect(hydratedMoney.querySelector(".j3-money-sr")?.textContent).toBe("masked amount");
  expect(host.querySelector(".j3-change-pill")).toBeNull();
  app.unmount();
  host.remove();
  warnSpy.mockRestore();
  errSpy.mockRestore();

  // Scoped J3_PRIVACY_KEY=ref(false) stamps data-j3-hydrated="1" on both simple and hero layouts and stays unmasked under session privacy + data-j3-privacy="1".
  resetPrivacyMode();
  sessionStorage.setItem("j3-privacy", "1");
  document.documentElement.dataset.j3Privacy = "1";
  const ScopedUnmasked = defineComponent({
    setup() {
      provide(J3_PRIVACY_KEY, ref(false));
      return () => h(J3Provider, null, () => [
        h(J3Money, { amount: 1240, signed: true }),
        h(J3Money, { amount: 1240, size: "hero", change: { pct: 2.4, amount: 1240 } }),
      ]);
    },
  });
  const ssrScoped = await renderToString(createSSRApp(ScopedUnmasked).use(UI));
  expect(ssrScoped).not.toContain("data-j3-hydrated");
  const scopedWarnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const scopedErrSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  const scopedHost = document.body.appendChild(document.createElement("div"));
  scopedHost.innerHTML = ssrScoped;
  const scopedApp = createSSRApp(ScopedUnmasked).use(UI);
  scopedApp.mount(scopedHost);
  await nextTick();
  expect([...scopedWarnSpy.mock.calls, ...scopedErrSpy.mock.calls].map(String).filter(t => /hydrat|mismatch/i.test(t))).toEqual([]);
  const moneyEls = scopedHost.querySelectorAll(".j3-money");
  expect(moneyEls).toHaveLength(2);
  expect(moneyEls[0]!.getAttribute("data-j3-hydrated")).toBe("1");
  expect(moneyEls[0]!.classList.contains("j3-money--masked")).toBe(false);
  expect(scopedHost.querySelector(".j3-money-hero")?.getAttribute("data-j3-hydrated")).toBe("1");
  expect(moneyEls[1]!.getAttribute("data-j3-hydrated")).toBe("1");
  expect(moneyEls[1]!.classList.contains("j3-money--masked")).toBe(false);
  expect(scopedHost.querySelector(".j3-change-pill")).not.toBeNull();
  scopedApp.unmount();
  scopedHost.remove();
  scopedWarnSpy.mockRestore();
  scopedErrSpy.mockRestore();
});

it("C3-04b (#312): usePrivacyMode and J3Money tolerate SecurityError from restricted sessionStorage", async () => {
  const securityError = () => { throw new DOMException("Storage access denied", "SecurityError"); };
  const storageSpy = vi.spyOn(window, "sessionStorage", "get").mockReturnValue({
    getItem: securityError,
    setItem: securityError,
  } as unknown as Storage);

  expect(() => syncPrivacyFromStorage()).not.toThrow();
  const mode = usePrivacyMode();
  expect(mode.masked.value).toBe(false);

  const w = mount(J3Money, { props: { amount: 500 } });
  await nextTick();
  expect(w.attributes("data-money")).toBe("in");

  expect(() => mode.set(true)).not.toThrow();
  await nextTick();
  expect(mode.masked.value).toBe(true);
  expect(document.documentElement.dataset.j3Privacy).toBe("1");
  expect(w.attributes("data-money")).toBe("neutral");
  expect(w.find(".j3-money-sr").text()).toBe("masked amount");

  // Explicit state survives subsequent syncPrivacyFromStorage calls even when storage reads throw.
  expect(() => syncPrivacyFromStorage()).not.toThrow();
  expect(mode.masked.value).toBe(true);

  // Also tolerate restricted frames where accessing window.sessionStorage itself throws SecurityError.
  storageSpy.mockImplementation(securityError);
  expect(() => mode.toggle()).not.toThrow();
  await nextTick();
  expect(mode.masked.value).toBe(false);
  expect(document.documentElement.dataset.j3Privacy).toBeUndefined();
  expect(w.attributes("data-money")).toBe("in");
  w.unmount();
  storageSpy.mockRestore();
});

it("C3-04b (#312, a4.1): preserves in-memory fallback on setItem SecurityError even with pre-seeded '0' or '1' and accepts external storage changes", async () => {
  // 1) Pre-seeded '0' + setItem SecurityError -> set(true) survives subsequent usePrivacyMode() and J3Money mount.
  let storedRaw: string | null = "0";
  const storageMock = vi.spyOn(window, "sessionStorage", "get").mockReturnValue({
    getItem: (key: string) => (key === "j3-privacy" ? storedRaw : null),
    setItem: () => { throw new DOMException("Storage write denied", "SecurityError"); },
    removeItem: (key: string) => { if (key === "j3-privacy") storedRaw = null; },
  } as unknown as Storage);

  try {
    const mode = usePrivacyMode();
    expect(mode.masked.value).toBe(false);
    expect(() => mode.set(true)).not.toThrow();
    expect(mode.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");

    const reread = usePrivacyMode();
    expect(reread.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");

    const mountedMasked = mount(J3Money, { props: { amount: 500 } });
    await nextTick();
    expect(mode.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");
    expect(mountedMasked.attributes("data-money")).toBe("neutral");
    expect(mountedMasked.find(".j3-money-sr").text()).toBe("masked amount");
    mountedMasked.unmount();

    // 3a) Observable external change (removing 'j3-privacy') clears fallback and syncs to unmasked.
    storedRaw = null;
    const afterExternalRemove = usePrivacyMode();
    expect(afterExternalRemove.masked.value).toBe(false);
    expect(mode.masked.value).toBe(false);
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();

    // 2) Inverse: pre-seeded '1' + setItem SecurityError -> set(false) survives subsequent usePrivacyMode() and J3Money mount.
    resetPrivacyMode();
    storedRaw = "1";
    const mode2 = usePrivacyMode();
    expect(mode2.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");
    expect(() => mode2.set(false)).not.toThrow();
    expect(mode2.masked.value).toBe(false);
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();

    const reread2 = usePrivacyMode();
    expect(reread2.masked.value).toBe(false);
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();

    const mountedUnmasked = mount(J3Money, { props: { amount: 500 } });
    await nextTick();
    expect(mode2.masked.value).toBe(false);
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();
    expect(mountedUnmasked.attributes("data-money")).toBe("in");
    expect(mountedUnmasked.find(".j3-money-sr").text()).toBe("plus 500.00 US dollars");
    mountedUnmasked.unmount();

    // 3b) Observable external change (updating stored value externally from '1' -> '0', then '0' -> '1') is accepted on next sync.
    storedRaw = "0";
    expect(usePrivacyMode().masked.value).toBe(false);
    storedRaw = "1";
    expect(usePrivacyMode().masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");
  } finally {
    storageMock.mockRestore();
  }
});

it("C3-04b (#312, a4.2): publishes reactive sessionPrivacy.value after storage, fallback state, and DOM attribute so flush:'sync' watchers observe settled state", () => {
  const privacy = usePrivacyMode();
  const observed: Array<{ masked: boolean; stored: string | null; attr: string | undefined }> = [];
  const stop = watch(
    privacy.masked,
    () => {
      const latest = usePrivacyMode();
      observed.push({
        masked: latest.masked.value,
        stored: sessionStorage.getItem("j3-privacy"),
        attr: document.documentElement.dataset.j3Privacy,
      });
    },
    { flush: "sync" },
  );

  try {
    privacy.set(true);
    expect(privacy.masked.value).toBe(true);
    expect(sessionStorage.getItem("j3-privacy")).toBe("1");
    expect(document.documentElement.dataset.j3Privacy).toBe("1");
    expect(observed).toEqual([{ masked: true, stored: "1", attr: "1" }]);

    privacy.set(false);
    expect(privacy.masked.value).toBe(false);
    expect(sessionStorage.getItem("j3-privacy")).toBe("0");
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();
    expect(observed).toEqual([
      { masked: true, stored: "1", attr: "1" },
      { masked: false, stored: "0", attr: undefined },
    ]);
  } finally {
    stop();
  }
});

it("C3-04b (#312, a4.3): calling usePrivacyMode inside an already-mounted onMounted hook syncs immediately", async () => {
  sessionStorage.setItem("j3-privacy", "1");
  let lateMasked: boolean | undefined;
  let lateHandle: ReturnType<typeof usePrivacyMode> | undefined;

  const LateConsumer = defineComponent({
    setup() {
      onMounted(() => {
        lateHandle = usePrivacyMode();
        lateMasked = lateHandle.masked.value;
      });
      return () => h("div", "late");
    },
  });

  const w = mount(LateConsumer);
  await nextTick();
  expect(lateMasked).toBe(true);
  expect(lateHandle?.masked.value).toBe(true);
  expect(document.documentElement.dataset.j3Privacy).toBe("1");
  w.unmount();
});

it("C3-04b (#312, a6.1): preserves lastObservedRaw baseline across temporary storage outage and resyncs on external change", async () => {
  // 1) Read stored '0' via usePrivacyMode().
  let storedRaw: string | null = "0";
  let outage = false;
  const securityError = () => { throw new DOMException("Storage access denied", "SecurityError"); };
  const storageMock = vi.spyOn(window, "sessionStorage", "get").mockReturnValue({
    getItem: (key: string) => {
      if (outage) securityError();
      return key === "j3-privacy" ? storedRaw : null;
    },
    setItem: (key: string, value: string) => {
      if (outage) securityError();
      if (key === "j3-privacy") storedRaw = value;
    },
    removeItem: (key: string) => {
      if (outage) securityError();
      if (key === "j3-privacy") storedRaw = null;
    },
  } as unknown as Storage);

  try {
    const mode = usePrivacyMode();
    expect(mode.masked.value).toBe(false);
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();

    // 2) Both sessionStorage.getItem and sessionStorage.setItem throw SecurityError.
    outage = true;

    // 3) Call set(true) during outage -> masked === true and data-j3-privacy === "1".
    expect(() => mode.set(true)).not.toThrow();
    expect(mode.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");

    // 4) Restore sessionStorage access with '0' unchanged -> next usePrivacyMode() AND mounting J3Money stay masked.
    outage = false;
    const afterRecover = usePrivacyMode();
    expect(afterRecover.masked.value).toBe(true);
    expect(mode.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");

    const mountedMasked = mount(J3Money, { props: { amount: 500 } });
    await nextTick();
    expect(mode.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");
    expect(mountedMasked.attributes("data-money")).toBe("neutral");
    expect(mountedMasked.find(".j3-money-sr").text()).toBe("masked amount");
    mountedMasked.unmount();

    // 5) Externally change sessionStorage (removeItem -> null) -> next usePrivacyMode() resyncs cleanly.
    window.sessionStorage.removeItem("j3-privacy");
    const afterExternalClear = usePrivacyMode();
    expect(afterExternalClear.masked.value).toBe(false);
    expect(mode.masked.value).toBe(false);
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();

    // Inverse direction: successful set(true) records '1', outage + set(false) keeps unmasked on recovery with '1' unchanged, then external change to '0' -> '1' resyncs.
    resetPrivacyMode();
    storedRaw = null;
    const mode2 = usePrivacyMode();
    mode2.set(true);
    expect(storedRaw).toBe("1");
    expect(mode2.masked.value).toBe(true);
    outage = true;
    expect(() => mode2.set(false)).not.toThrow();
    expect(mode2.masked.value).toBe(false);
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();
    outage = false;
    expect(usePrivacyMode().masked.value).toBe(false);
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();
    storedRaw = "0";
    expect(usePrivacyMode().masked.value).toBe(false);
    storedRaw = "1";
    expect(usePrivacyMode().masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");
  } finally {
    storageMock.mockRestore();
  }
});

it("C3-04b (#312, a8.1): establishes fallback baseline on first recovery read after cold startup outage and resyncs on external change", async () => {
  let storedRaw: string | null = "0";
  let outage = true;
  const securityError = () => { throw new DOMException("Storage access denied", "SecurityError"); };
  const storageMock = vi.spyOn(window, "sessionStorage", "get").mockReturnValue({
    getItem: (key: string) => {
      if (outage) securityError();
      return key === "j3-privacy" ? storedRaw : null;
    },
    setItem: (key: string, value: string) => {
      if (outage) securityError();
      if (key === "j3-privacy") storedRaw = value;
    },
    removeItem: (key: string) => {
      if (outage) securityError();
      if (key === "j3-privacy") storedRaw = null;
    },
  } as unknown as Storage);

  try {
    // 1) Cold startup outage with pre-existing '0' (no prior successful read): set(true) enters fallback with unknown baseline.
    const mode = usePrivacyMode();
    expect(mode.masked.value).toBe(false);
    expect(() => mode.set(true)).not.toThrow();
    expect(mode.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");

    // 2) Storage recovers with '0' unchanged -> first read establishes baseline and preserves masked state; mounting J3Money stays masked.
    outage = false;
    const afterRecover = usePrivacyMode();
    expect(afterRecover.masked.value).toBe(true);
    expect(mode.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");

    const mountedMasked = mount(J3Money, { props: { amount: 500 } });
    await nextTick();
    expect(mode.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");
    expect(mountedMasked.attributes("data-money")).toBe("neutral");
    expect(mountedMasked.find(".j3-money-sr").text()).toBe("masked amount");
    mountedMasked.unmount();

    // 3) Genuine external change ('0' -> null) clears fallback and resyncs cleanly.
    window.sessionStorage.removeItem("j3-privacy");
    const afterExternalClear = usePrivacyMode();
    expect(afterExternalClear.masked.value).toBe(false);
    expect(mode.masked.value).toBe(false);
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();

    // 4) Cold startup outage with empty/null storage: set(true) survives recovery with null unchanged, then resyncs on null -> '0'.
    resetPrivacyMode();
    storedRaw = null;
    outage = true;
    const modeNull = usePrivacyMode();
    expect(() => modeNull.set(true)).not.toThrow();
    expect(modeNull.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");

    outage = false;
    expect(usePrivacyMode().masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");

    const mountedMaskedNull = mount(J3Money, { props: { amount: 500 } });
    await nextTick();
    expect(modeNull.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");
    expect(mountedMaskedNull.attributes("data-money")).toBe("neutral");
    expect(mountedMaskedNull.find(".j3-money-sr").text()).toBe("masked amount");
    mountedMaskedNull.unmount();

    storedRaw = "0";
    expect(usePrivacyMode().masked.value).toBe(false);
    expect(modeNull.masked.value).toBe(false);
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();

    // 5) Cold startup outage inverse direction: pre-existing '1' + set(false) stays unmasked on recovery, then resyncs on '1' -> '0' -> '1'.
    resetPrivacyMode();
    storedRaw = "1";
    outage = true;
    const modeInv = usePrivacyMode();
    expect(() => modeInv.set(false)).not.toThrow();
    expect(modeInv.masked.value).toBe(false);
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();

    outage = false;
    expect(usePrivacyMode().masked.value).toBe(false);
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();

    const mountedUnmasked = mount(J3Money, { props: { amount: 500 } });
    await nextTick();
    expect(modeInv.masked.value).toBe(false);
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();
    expect(mountedUnmasked.attributes("data-money")).toBe("in");
    mountedUnmasked.unmount();

    storedRaw = "0";
    expect(usePrivacyMode().masked.value).toBe(false);
    storedRaw = "1";
    expect(usePrivacyMode().masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");
  } finally {
    storageMock.mockRestore();
  }
});

it("C3-04b (#312, a8.2, a10.1): hands off pre-existing html[data-j3-privacy='1'] into client ref on denied storage read while keeping scoped/explicit unmasked precedence and recovery resync", async () => {
  let storedRaw: string | null = "0";
  let outage = true;
  const securityError = () => { throw new DOMException("Storage access denied", "SecurityError"); };
  const storageMock = vi.spyOn(window, "sessionStorage", "get").mockReturnValue({
    getItem: (key: string) => {
      if (outage) securityError();
      return key === "j3-privacy" ? storedRaw : null;
    },
    setItem: (key: string, value: string) => {
      if (outage) securityError();
      if (key === "j3-privacy") storedRaw = value;
    },
    removeItem: (key: string) => {
      if (outage) securityError();
      if (key === "j3-privacy") storedRaw = null;
    },
  } as unknown as Storage);

  try {
    // Host pre-paint script set data-j3-privacy="1" before hydration while storage reads throw SecurityError.
    document.documentElement.dataset.j3Privacy = "1";

    // Cold-mounting J3Money (unscoped + hero with change) hands off the pre-hydration marker into client state on mount,
    // keeping unscoped figures masked after data-j3-hydrated="1" releases the CSS guard while scoped/explicit overrides stay unmasked.
    const unscoped = mount(J3Money, { props: { amount: 500 } });
    const hero = mount(J3Money, { props: { amount: 1240, size: "hero", change: { pct: 2.4, amount: 1240 } } });
    const scoped = mount(J3Money, {
      props: { amount: 500 },
      global: { provide: { [J3_PRIVACY_KEY as symbol]: ref(false) } },
    });
    const explicitUnmasked = mount(J3Money, { props: { amount: 500, masked: false } });
    await nextTick();

    expect(document.documentElement.dataset.j3Privacy).toBe("1");

    expect(unscoped.attributes("data-j3-hydrated")).toBe("1");
    expect(unscoped.attributes("data-money")).toBe("neutral");
    expect(unscoped.classes()).toContain("j3-money--masked");
    expect(unscoped.find(".j3-money-sr").text()).toBe("masked amount");

    expect(hero.attributes("data-j3-hydrated")).toBe("1");
    expect(hero.attributes("data-money")).toBe("neutral");
    expect(hero.classes()).toContain("j3-money--masked");
    expect(hero.find(".j3-money-sr").text()).toBe("masked amount");
    expect(hero.find(".j3-change-pill").exists()).toBe(false);

    expect(scoped.attributes("data-j3-hydrated")).toBe("1");
    expect(scoped.attributes("data-money")).toBe("in");
    expect(scoped.classes()).not.toContain("j3-money--masked");
    expect(scoped.find(".j3-money-sr").text()).toBe("plus 500.00 US dollars");

    expect(explicitUnmasked.attributes("data-j3-hydrated")).toBe("1");
    expect(explicitUnmasked.attributes("data-money")).toBe("in");
    expect(explicitUnmasked.classes()).not.toContain("j3-money--masked");
    expect(explicitUnmasked.find(".j3-money-sr").text()).toBe("plus 500.00 US dollars");

    unscoped.unmount();
    hero.unmount();
    scoped.unmount();
    explicitUnmasked.unmount();

    // Standalone usePrivacyMode() and direct syncPrivacyFromStorage() reflect the preserved marker on read failure.
    const mode = usePrivacyMode();
    expect(mode.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");
    expect(() => syncPrivacyFromStorage()).not.toThrow();
    expect(mode.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");

    // If storage later recovers cleanly before any explicit choice, sync resynchronizes to the real stored value.
    outage = false;
    storedRaw = "0";
    expect(() => syncPrivacyFromStorage()).not.toThrow();
    expect(mode.masked.value).toBe(false);
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();

    // Without a pre-hydration marker, a denied read leaves both DOM attribute and ref unmasked.
    resetPrivacyMode();
    outage = true;
    const unmaskedMode = usePrivacyMode();
    expect(unmaskedMode.masked.value).toBe(false);
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();

    // Once the user makes an explicit choice after a pre-hydration handoff, applyPrivacyDocumentAttr reflects it even while storage throws.
    resetPrivacyMode();
    document.documentElement.dataset.j3Privacy = "1";
    const explicitMode = usePrivacyMode();
    expect(explicitMode.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");

    expect(() => explicitMode.set(false)).not.toThrow();
    expect(explicitMode.masked.value).toBe(false);
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();
    expect(() => syncPrivacyFromStorage()).not.toThrow();
    expect(explicitMode.masked.value).toBe(false);
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();

    expect(() => explicitMode.set(true)).not.toThrow();
    expect(explicitMode.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");
    expect(() => syncPrivacyFromStorage()).not.toThrow();
    expect(explicitMode.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");
  } finally {
    storageMock.mockRestore();
  }
});

it("#549: a digit's edge gets 1 px of room only before a unit code or note, and the root never clips", () => {
  const moneyCss = readFileSync(path.join(pkgRoot, "src/styles/components/j3money.css"), "utf8");
  const room = moneyCss.match(/\.j3-money > \.j3-money-val:not\(:last-child, \.j3-money-val--masked\) \{([^}]*)\}/)?.[1] ?? "";
  expect(room).toContain("display: inline-flex;");
  expect(room).toContain("margin-inline-end: -1px;");
  expect(moneyCss).toMatch(/:not\(:last-child, \.j3-money-val--masked\)::after \{[^}]*flex: 0 1 1px;[^}]*min-width: 0;/);
  expect(moneyCss.match(/\n  \.j3-money \{([^}]*)\}/)?.[1]).not.toContain("overflow");
});

it("#580: room before the first character is off by default and only padded containers turn it on", () => {
  const css = (name: string) => readFileSync(path.join(pkgRoot, `src/styles/components/${name}.css`), "utf8");
  const room = css("j3money").match(/\.j3-money > \.j3-money-val:not\(\.j3-money-val--masked\) \{([^}]*)\}/)?.[1] ?? "";
  expect(room).toContain("margin-inline-start: calc(-1 * var(--j3-money-start-room, 0px));");
  expect(css("j3money")).not.toMatch(/--j3-money-start-room:/);
  const users = readdirSync(path.join(pkgRoot, "src/styles/components")).filter(file => /--j3-money-start-room:/.test(css(file.replace(/\.css$/, ""))));
  expect(users).toEqual(["j3assetrow.css", "j3balancehero.css", "j3cashflow.css", "j3documentcard.css", "j3fxconverter.css", "j3ledger.css", "j3reconcile.css", "j3statlist.css"]);
});

it("#598: room after the last digit is off by default and only padded containers turn it on", () => {
  const dir = path.join(pkgRoot, "src/styles/components");
  const moneyCss = readFileSync(path.join(dir, "j3money.css"), "utf8");
  const room = moneyCss.match(/\.j3-money > \.j3-money-val:last-child:not\(\.j3-money-val--masked\) \{([^}]*)\}/)?.[1] ?? "";
  expect(room).toContain("margin-inline-end: calc(-1 * var(--j3-money-end-room, 0px));");
  expect(readdirSync(dir).filter(file => /--j3-money-end-room:/.test(readFileSync(path.join(dir, file), "utf8")))).toEqual(["j3cashflow.css", "j3fxconverter.css", "j3ledger.css", "j3reconcile.css", "j3statlist.css"]);
});

it("A125 (#501): J3Money keeps integer and numeric figure unbroken and moves wrap/scroll containment outside digits", () => {
  const moneyCss = readFileSync(path.join(pkgRoot, "src/styles/components/j3money.css"), "utf8");
  expect(moneyCss).not.toMatch(/\.j3-money-int\s*\{[^}]*white-space:\s*normal/);
  expect(moneyCss).not.toMatch(/\.j3-money-int\s*\{[^}]*overflow-wrap:\s*anywhere/);
  expect(moneyCss).toMatch(/\.j3-money-int\s*\{[^}]*white-space:\s*nowrap;/);
  expect(moneyCss).toMatch(/\.j3-money-int\s*\{[^}]*overflow-wrap:\s*normal;/);
  expect(moneyCss).toMatch(/\.j3-money-int\s*\{[^}]*word-break:\s*normal;/);
  expect(moneyCss).toMatch(/\.j3-money-num\s*\{[^}]*flex-wrap:\s*nowrap;/);
  expect(moneyCss).toMatch(/\.j3-money-num\s*\{[^}]*white-space:\s*nowrap;/);
  expect(moneyCss).toMatch(/\.j3-money\s*>\s*\.j3-money-val\s*\{[^}]*max-width:\s*100%;[^}]*overflow-x:\s*auto;[^}]*overflow-y:\s*hidden;/);
  expect(moneyCss).not.toMatch(/\.j3-money:has\(>\s*\.j3-money-code\)\s*\{[^}]*flex-wrap:\s*nowrap/);
});

it("#1188: privacy mode without setPrivacyStorage stays in memory and never touches sessionStorage or localStorage", async () => {
  expect(rootSetPrivacyStorage).toBe(setPrivacyStorage);
  const moneySource = readFileSync(path.join(pkgRoot, "src/primitives/money.ts"), "utf8");
  expect(moneySource).not.toMatch(/\b(?:sessionStorage|localStorage)\b/);

  sessionStorage.setItem("j3-privacy", "1");
  setPrivacyStorage(null);
  resetPrivacyMode();

  const sessionSpy = vi.spyOn(window, "sessionStorage", "get").mockImplementation(() => {
    throw new Error("sessionStorage must not be accessed when storage is not configured");
  });
  const localSpy = vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new Error("localStorage must not be accessed when storage is not configured");
  });

  try {
    const mode = usePrivacyMode();
    expect(mode.masked.value).toBe(false);
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();

    const w = mount(J3Money, { props: { amount: 500 } });
    await nextTick();
    expect(w.attributes("data-money")).toBe("in");

    mode.set(true);
    await nextTick();
    expect(mode.masked.value).toBe(true);
    expect(document.documentElement.dataset.j3Privacy).toBe("1");
    expect(w.attributes("data-money")).toBe("neutral");
    expect(w.find(".j3-money-sr").text()).toBe("masked amount");

    // Subsequent standalone calls and new mounts preserve the in-memory choice without touching storage.
    expect(usePrivacyMode().masked.value).toBe(true);
    const w2 = mount(J3Money, { props: { amount: 250 } });
    await nextTick();
    expect(w2.attributes("data-money")).toBe("neutral");

    mode.toggle();
    await nextTick();
    expect(mode.masked.value).toBe(false);
    expect(document.documentElement.dataset.j3Privacy).toBeUndefined();
    expect(w.attributes("data-money")).toBe("in");
    expect(w2.attributes("data-money")).toBe("in");

    syncPrivacyFromStorage();
    expect(mode.masked.value).toBe(false);
    expect(sessionSpy).not.toHaveBeenCalled();
    expect(localSpy).not.toHaveBeenCalled();

    w.unmount();
    w2.unmount();
  } finally {
    sessionSpy.mockRestore();
    localSpy.mockRestore();
  }
});

it("#1188: setPrivacyStorage persists across reloads, syncs already-mounted J3Money on late opt-in, and detaches on null", async () => {
  const backing = new Map<string, string>();
  const customStorage: J3PrivacyStorage = {
    getItem: (key) => backing.get(key) ?? null,
    setItem: (key, value) => { backing.set(key, value); },
  };

  setPrivacyStorage(null);
  resetPrivacyMode();

  // Direct storage object persists across simulated reload (resetPrivacyMode).
  setPrivacyStorage(customStorage);
  const mode = usePrivacyMode();
  mode.set(true);
  expect(backing.get("j3-privacy")).toBe("1");

  resetPrivacyMode();
  const reloaded = usePrivacyMode();
  expect(reloaded.masked.value).toBe(true);
  expect(document.documentElement.dataset.j3Privacy).toBe("1");

  // Detaching storage with null keeps in-memory toggles working without writing to previous storage.
  setPrivacyStorage(null);
  reloaded.set(false);
  expect(reloaded.masked.value).toBe(false);
  expect(backing.get("j3-privacy")).toBe("1");

  // Late opt-in while J3Money is already mounted immediately syncs the mounted component.
  const w = mount(J3Money, { props: { amount: 500 } });
  await nextTick();
  expect(w.attributes("data-money")).toBe("in");

  setPrivacyStorage(customStorage);
  await nextTick();
  expect(w.attributes("data-money")).toBe("neutral");
  expect(w.find(".j3-money-sr").text()).toBe("masked amount");
  w.unmount();
});
