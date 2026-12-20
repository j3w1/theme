import { mount } from "@vue/test-utils";
import { createSSRApp, h, nextTick, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import UI, { J3CurrencyCoin, J3Money, J3Provider } from "../src/index";
import {
  changeArrow, changePill, finIcon, formatMoneyParts, J3_PRIVACY_KEY, miniSparkline, moneyFill, movement, numberText,
  solSymbol, usePrivacyMode,
} from "../src/primitives/money";

const repoFile = (file: string) => readFileSync(fileURLToPath(new URL(path.posix.join("../../..", file), import.meta.url)), "utf8");

beforeEach(() => {
  usePrivacyMode().set(false);
  try { sessionStorage.removeItem("j3-privacy"); } catch {}
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  usePrivacyMode().set(false);
  try { sessionStorage.removeItem("j3-privacy"); } catch {}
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
  expect(inflow.attributes("aria-label")).toBe("plus 1,240.00 US dollars");
  expect(inflow.attributes("data-j3-selectable")).toBe("true");
  expect(inflow.text()).toBe("+$1,240.00");
  expect(inflow.find(".j3-money-sign").text()).toBe("+");
  expect(inflow.find(".j3-money-sym").text()).toBe("$");
  expect(inflow.find(".j3-money-int").text()).toBe("1,240");
  expect(inflow.find(".j3-money-dec").text()).toBe(".00");

  const outflow = mount(J3Money, { props: { amount: -318.5, signed: true } });
  expect(outflow.attributes("data-money")).toBe("out");
  expect(outflow.attributes("aria-label")).toBe("minus 318.50 US dollars");
  expect(outflow.text()).toBe("−$318.50");

  const zero = mount(J3Money, { props: { amount: 0, signed: true } });
  expect(zero.attributes("data-money")).toBe("neutral");
  expect(zero.attributes("aria-label")).toBe("0.00 US dollars");
  expect(zero.find(".j3-money-sign").exists()).toBe(false);
  expect(zero.text()).toBe("$0.00");

  const disabled = mount(J3Money, { props: { amount: 120, disabled: true, signed: true } });
  expect(disabled.attributes("data-money")).toBe("note");
  expect(disabled.attributes("aria-disabled")).toBe("true");
  expect(disabled.attributes("aria-label")).toBe("plus 120.00 US dollars");
  expect(disabled.text()).toBe("+$120.00");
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
  expect(empty.text()).toBe("$0.00");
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
  expect(pill.attributes("aria-label")).toBe("Up ¥1,240.00 (2.40%)");
  expect(pill.find(".j3-change-arrow--in").exists()).toBe(true);
  // Rulebook §20: changes carry arrow + unsigned figures, never arrow and sign together.
  expect(pill.text()).toBe("¥1,240.00 (2.40%)");
  expect(pill.text()).not.toMatch(/[+−-]/);
  expect(hero.find("svg.j3-mini-spark.j3-mini-spark--in").exists()).toBe(true);

  const maskedHero = mount(J3Money, {
    props: {
      amount: 1234567.89, currency: "CNY", size: "hero", kind: "balance", masked: true,
      change: { pct: -1.2, amount: -500 },
      sparkline: [120, 110],
    },
  });
  expect(maskedHero.find(".j3-change-pill").exists()).toBe(false);
  expect(maskedHero.find(".j3-money").attributes("aria-label")).toBe("masked amount");
  expect(maskedHero.find(".j3-money-mask").text()).toBe("••••");
  expect(maskedHero.find(".j3-money-num").attributes("aria-hidden")).toBe("true");
  expect(maskedHero.find("svg.j3-mini-spark.j3-mini-spark--out").exists()).toBe(true);
});

it("J3Money honours masked prop, injected privacy ref, and usePrivacyMode session toggle", async () => {
  const direct = mount(J3Money, { props: { amount: 1240, masked: true } });
  expect(direct.attributes("data-money")).toBe("neutral");
  expect(direct.attributes("aria-label")).toBe("masked amount");
  expect(direct.find(".j3-money-val").classes()).toContain("j3-money-val--masked");
  expect(direct.find(".j3-money-mask").text()).toBe("••••");

  // Session privacy mode.
  const session = mount(J3Money, { props: { amount: 500 } });
  expect(session.attributes("data-money")).toBe("in");
  const privacy = usePrivacyMode();
  privacy.toggle();
  await nextTick();
  expect(session.attributes("data-money")).toBe("neutral");
  expect(session.attributes("aria-label")).toBe("masked amount");
  privacy.set(false);
  await nextTick();
  expect(session.attributes("data-money")).toBe("in");

  // Injected privacy ref overrides session ref.
  const injected = ref(true);
  const scoped = mount(J3Money, {
    props: { amount: 500 },
    global: { provide: { [J3_PRIVACY_KEY as symbol]: injected } },
  });
  expect(scoped.attributes("aria-label")).toBe("masked amount");
  injected.value = false;
  await nextTick();
  expect(scoped.attributes("aria-label")).toBe("plus 500.00 US dollars");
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

  const pillDown = mount({ render: () => changePill({ pct: -0.45 }) });
  expect(pillDown.attributes("aria-label")).toBe("Down 0.45%");
  expect(pillDown.text()).toBe("0.45%");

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
  expect(marks1[0]!.attributes("style")).toContain("font-size: 12px");

  const pair = mount(J3CurrencyCoin, { props: { code: "USD", quote: "CNY", size: 24 } });
  expect(pair.classes()).toContain("j3-currency-coin--pair");
  expect(pair.attributes("aria-label")).toBe("USD to CNY currency pair");
  const marks2 = pair.findAll(".j3-currency-coin-mark");
  expect(marks2).toHaveLength(2);
  expect(marks2[0]!.text()).toBe("$");
  expect(marks2[0]!.classes()).toContain("j3-currency-coin-mark--usd");
  expect(marks2[1]!.text()).toBe("¥");
  expect(marks2[1]!.classes()).toContain("j3-currency-coin-mark--cny");
  expect(marks2[1]!.classes()).toContain("j3-currency-coin-mark--quote");

  const fallback = mount(J3CurrencyCoin, { props: { code: "XTS", quote: "XXX", size: 32 } });
  expect(fallback.attributes("aria-label")).toBe("XTS to XXX currency pair");
  const marks3 = fallback.findAll(".j3-currency-coin-mark");
  expect(marks3.map(m => m.text())).toEqual(["XTS", "XXX"]);
  expect(marks3[0]!.classes()).toContain("j3-currency-coin-mark--default");
  expect(marks3[0]!.attributes("style")).toContain("width: 32px");
  expect(marks3[0]!.attributes("style")).toContain("font-size: 10px");

  // showCode on single coin vs pair.
  const shown = mount(J3CurrencyCoin, { props: { code: "pen", showCode: true, size: 24 } });
  expect(shown.find(".j3-currency-coin-mark").text()).toBe("PEN");
  expect(shown.attributes("aria-label")).toBe("PEN (Peruvian Sol)");
  const pairShown = mount(J3CurrencyCoin, { props: { code: "PEN", quote: "USD", showCode: true } });
  expect(pairShown.findAll(".j3-currency-coin-mark").map(m => m.text())).toEqual(["S/", "$"]);

  // Size clamping 16..48 and invalid fallback to 24.
  expect(mount(J3CurrencyCoin, { props: { code: "USD", size: 8 } }).find(".j3-currency-coin-mark").attributes("style")).toContain("width: 16px");
  expect(mount(J3CurrencyCoin, { props: { code: "USD", size: 96 } }).find(".j3-currency-coin-mark").attributes("style")).toContain("width: 48px");
  expect(mount(J3CurrencyCoin, { props: { code: "USD", size: 0 } }).find(".j3-currency-coin-mark").attributes("style")).toContain("width: 24px");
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

it("J3Money uses rem (D-061) for text sizes/line-heights and zero literal colours in styles", () => {
  const css = repoFile("packages/ui/src/styles/index.css");
  const from = css.indexOf("/* J3Money:");
  expect(from).toBeGreaterThan(-1);
  const block = css.slice(from);
  const clean = block.replace(/\/\*[\s\S]*?\*\//g, "");
  expect(clean).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
  const moneySection = clean.slice(0, clean.indexOf(".j3-currency-coin"));
  const sizes = [...moneySection.matchAll(/(font-size|line-height):\s*([^;]+);/g)].map(m => `${m[1]}: ${m[2]}`);
  expect(sizes.filter(s => /\dpx/.test(s))).toEqual([]);
});
