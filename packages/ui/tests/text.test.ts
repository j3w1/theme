import { mount } from "@vue/test-utils";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import UI, { J3Provider, J3RelativeTime, J3Text } from "../src/index";
import { relativeAbsolute, relativeLabel, relativeTip, relativeZoneFree, textOf, textTone } from "../src/metadata/text";

// The visual settings' clock: 2026-01-01 00:00 UTC, 08:00 on a Thursday in Asia/Shanghai.
const NOW = Date.UTC(2026, 0, 1);
const MIN = 60_000;
const SHANGHAI = "Asia/Shanghai";
// The reader's own zone: Intl's default where the tests run (ruling A22).
const READER = Intl.DateTimeFormat().resolvedOptions().timeZone;

// Happy DOM has no popover API; the tooltip only asks for these.
beforeEach(() => {
  Object.assign(HTMLElement.prototype, { showPopover() {}, hidePopover() {} });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

it("J3Text renders the element its kind names, else a span, with the tone class and its text", () => {
  for (const kind of ["h1", "h2", "h3", "h4", "p", "strong", "small", "code", "pre", "em"] as const) {
    const wrapper = mount(J3Text, { props: { kind, text: "Packed" } });
    expect(wrapper.element.tagName.toLowerCase()).toBe(kind);
    expect(wrapper.classes()).toEqual(["j3-text", "j3-text--normal"]);
    expect(wrapper.text()).toBe("Packed");
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3Text");
  }
  for (const kind of [undefined, "span", "div", "script"]) {
    expect(mount(J3Text, { props: { kind: kind as never, text: "x" } }).element.tagName).toBe("SPAN");
  }
});

it("J3Text tones: text tones as they are, J3Status states as their tone, anything else normal", () => {
  expect(["normal", "bright", "violet", "ok", "warn", "danger", "info", "quiet"].map(textTone))
    .toEqual(["normal", "bright", "violet", "ok", "warn", "danger", "info", "quiet"]);
  expect(textTone("fail")).toBe("danger");
  expect(textTone("failed")).toBe("danger");
  expect(textTone("error")).toBe("danger");
  expect(textTone("down")).toBe("danger");
  expect(textTone("warning")).toBe("warn");
  expect(textTone("waiting")).toBe("warn");
  expect(textTone("success")).toBe("ok");
  expect(textTone("online")).toBe("ok");
  expect(textTone("working")).toBe("info");
  expect(textTone("idle")).toBe("quiet");
  expect(textTone(undefined)).toBe("normal");
  expect(textTone("red")).toBe("normal");
  expect(textTone("constructor")).toBe("normal");
  expect(mount(J3Text, { props: { tone: "failed", text: "x" } }).classes()).toContain("j3-text--danger");
});

it("J3Text formats a number like v1.38 numberText, prefers the slot, and shows a dash with neither", () => {
  expect(textOf(1280.5, "en")).toBe("1,280.5");
  expect(textOf(-1280, "en")).toBe("−1,280");
  expect(textOf(-0, "en")).toBe("0");
  expect(textOf(Number.NaN, "en")).toBe("NaN");
  expect(textOf(undefined, "en")).toBe("—");
  expect(textOf("4471", "en")).toBe("4471");
  expect(mount(J3Text, { props: { text: -4471 } }).text()).toBe("−4,471");
  expect(mount(J3Text).text()).toBe("—");
  expect(mount(J3Text, { props: { text: "ignored" }, slots: { default: () => "Slot" } }).text()).toBe("Slot");
  // The provider's locale groups the digits.
  const german = mount(J3Provider, { props: { locale: "de-DE" }, slots: { default: () => h(J3Text, { text: 1280.5 }) } });
  expect(german.find(".j3-text").text()).toBe("1.280,5");
});

it("J3Text truncate, lang and selectable reach the element", () => {
  const wrapper = mount(J3Text, { props: { text: "Long", truncate: true, lang: "zh", selectable: "all" } });
  expect(wrapper.classes()).toContain("j3-text--truncate");
  expect(wrapper.attributes("lang")).toBe("zh");
  expect(wrapper.attributes("data-j3-selectable")).toBe("all");
  expect(mount(J3Text, { props: { text: "x" } }).attributes("data-j3-selectable")).toBe("true");
  expect(mount(J3Text, { props: { text: "x" } }).attributes("lang")).toBeUndefined();
});

it("J3RelativeTime uses v1.38's wording and thresholds in whole minutes", () => {
  const at = (minutes: number, seconds = 0) => relativeLabel(new Date(NOW - minutes * MIN - seconds * 1000), NOW, SHANGHAI);
  expect(at(0)).toBe("Now");
  expect(at(0, 59)).toBe("Now");
  expect(at(-5)).toBe("Now");
  expect(at(1)).toBe("1 min ago");
  expect(at(3)).toBe("3 min ago");
  expect(at(59, 59)).toBe("59 min ago");
  expect(at(60)).toBe("1 hr ago");
  expect(at(4 * 60)).toBe("4 hr ago");
  expect(at(1439)).toBe("23 hr ago");
  // From a day to under six days: the weekday and 24-hour time in Asia/Shanghai.
  expect(at(1440)).toBe("Wed 08:00");
  expect(at(2 * 1440 + 2)).toBe("Tue 07:58");
  expect(at(6 * 1440 - 1)).toBe("Fri 08:01");
  // Six days and older: month and day.
  expect(at(6 * 1440)).toBe("Dec 26");
  expect(at(39 * 1440 + 2)).toBe("Nov 23");
  expect(relativeLabel(new Date(Date.UTC(2025, 10, 2, 16)), NOW, SHANGHAI)).toBe("Nov 3");
});

it("J3RelativeTime's tooltip and absolute texts are short local times, never ISO or UTC", () => {
  const date = new Date(NOW - 3 * MIN);
  expect(relativeTip(date, NOW, SHANGHAI)).toBe("Thu 07:57");
  expect(relativeAbsolute(date, SHANGHAI)).toBe("Jan 1, 07:57");
  expect(relativeTip(new Date(Date.UTC(2025, 11, 31, 16)), NOW, SHANGHAI)).toBe("Thu 00:00");
  expect(relativeTip(date, NOW, "America/Lima")).toBe("Wed 18:57");
  expect(relativeAbsolute(date, "America/Lima")).toBe("Dec 31, 18:57");
});

it("J3RelativeTime's tooltip is the weekday and time under six days, then the full short date and time (A22)", () => {
  expect(relativeTip(new Date(NOW - (6 * 1440 - 1) * MIN), NOW, SHANGHAI)).toBe("Fri 08:01");
  expect(relativeTip(new Date(NOW - 6 * 1440 * MIN), NOW, SHANGHAI)).toBe("Dec 26, 08:00");
  expect(relativeTip(new Date(Date.UTC(2025, 10, 2, 11, 2)), NOW, SHANGHAI)).toBe("Nov 2, 19:02");
});

it("J3RelativeTime shows times in the reader's own zone when the provider sets none (A22)", () => {
  const date = new Date(NOW - 2 * 1440 * MIN + 2 * MIN);
  expect(relativeLabel(date, NOW)).toBe(relativeLabel(date, NOW, READER));
  expect(relativeTip(date, NOW)).toBe(relativeTip(date, NOW, READER));
  expect(relativeAbsolute(date)).toBe(relativeAbsolute(date, READER));
  expect(relativeLabel(date, NOW, "America/Lima")).toBe("Mon 19:02");
});

it("J3RelativeTime's zone-free label, before mount with no provider zone, is the absolute time in UTC marked UTC (A22)", () => {
  expect(relativeZoneFree(new Date(NOW - 3 * MIN))).toBe("Dec 31, 23:57 UTC");
});

it("J3RelativeTime speaks the provider's language when it is not English, through Intl (A22)", () => {
  const de = (minutes: number) => relativeLabel(new Date(NOW - minutes * MIN), NOW, SHANGHAI, "de-DE");
  expect(de(0)).toBe("jetzt");
  expect(de(-5)).toBe("jetzt");
  expect(de(3)).toBe("vor 3 Min.");
  expect(de(4 * 60)).toBe("vor 4 Std.");
  expect(de(2 * 1440 - 2)).toBe("Di., 08:02");
  const old = new Date(Date.UTC(2025, 10, 22, 23, 58));
  expect(relativeLabel(old, NOW, SHANGHAI, "de-DE")).toBe("23. Nov.");
  expect(relativeTip(old, NOW, SHANGHAI, "de-DE")).toBe("23. Nov., 07:58");
  expect(relativeTip(new Date(NOW - 3 * MIN), NOW, SHANGHAI, "de-DE")).toBe("Do., 07:57");
  expect(relativeAbsolute(new Date(NOW - 3 * MIN), SHANGHAI, "de-DE")).toBe("1. Jan., 07:57");
  expect(relativeZoneFree(new Date(NOW - 3 * MIN), "de-DE")).toBe("31. Dez., 23:57 UTC");
  // English, set or not, keeps v1.38's own ladder.
  for (const locale of [undefined, "en", "en-US", "en-GB"]) {
    expect(relativeLabel(new Date(NOW - 3 * MIN), NOW, SHANGHAI, locale)).toBe("3 min ago");
    expect(relativeLabel(new Date(NOW - 4 * 60 * MIN), NOW, SHANGHAI, locale)).toBe("4 hr ago");
    expect(relativeLabel(new Date(NOW - (2 * 1440 - 2) * MIN), NOW, SHANGHAI, locale)).toBe("Tue 08:02");
  }
});

it("J3RelativeTime renders a focusable time with the exact datetime, and the relative label once mounted", async () => {
  vi.useFakeTimers({ now: NOW });
  const wrapper = mount(J3RelativeTime, { props: { time: NOW - 3 * MIN }, attachTo: document.body });
  const time = wrapper.find("time");
  expect(time.attributes("datetime")).toBe("2025-12-31T23:57:00.000Z");
  expect(time.attributes("tabindex")).toBe("0");
  expect(time.classes()).toEqual(["j3-relative-time-label"]);
  await nextTick();
  expect(time.text()).toBe("3 min ago");
  expect(wrapper.classes()).toEqual(["j3-tooltip", "j3-relative-time"]);
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3RelativeTime");
  expect(wrapper.attributes("data-j3-selectable")).toBe("true");
  expect(wrapper.get("[role=tooltip]").text()).toBe(relativeTip(new Date(NOW - 3 * MIN), NOW, READER));
  // Dates and strings name the same instant.
  for (const time of [new Date(NOW - 3 * MIN), "2025-12-31T23:57:00Z"]) {
    expect(mount(J3RelativeTime, { props: { time } }).find("time").attributes("datetime")).toBe("2025-12-31T23:57:00.000Z");
  }
});

it("J3RelativeTime refreshes every 30 s and stops its timer on unmount", async () => {
  vi.useFakeTimers({ now: NOW });
  const set = vi.spyOn(globalThis, "setInterval");
  const clear = vi.spyOn(globalThis, "clearInterval");
  const wrapper = mount(J3RelativeTime, { props: { time: NOW - 59 * MIN - 50_000 }, attachTo: document.body });
  await nextTick();
  expect(wrapper.find("time").text()).toBe("59 min ago");
  expect(set).toHaveBeenCalledTimes(1);
  expect(set.mock.calls[0]![1]).toBe(30_000);
  expect(vi.getTimerCount()).toBe(1);
  await vi.advanceTimersByTimeAsync(30_000);
  expect(wrapper.find("time").text()).toBe("1 hr ago");
  const id = set.mock.results[0]!.value;
  wrapper.unmount();
  expect(clear).toHaveBeenCalledWith(id);
  expect(vi.getTimerCount()).toBe(0);
});

it("J3RelativeTime runs no timer for a time that names no instant, and starts one when the time becomes valid", async () => {
  vi.useFakeTimers({ now: NOW });
  const set = vi.spyOn(globalThis, "setInterval");
  const clear = vi.spyOn(globalThis, "clearInterval");
  const wrapper = mount(J3RelativeTime, { props: { time: "soon" }, attachTo: document.body });
  await nextTick();
  expect(set).not.toHaveBeenCalled();
  await wrapper.setProps({ time: NOW - 2 * MIN });
  await nextTick();
  expect(wrapper.find("time").text()).toBe("2 min ago");
  expect(set).toHaveBeenCalledTimes(1);
  const id = set.mock.results[0]!.value;
  await wrapper.setProps({ time: "later" });
  expect(clear).toHaveBeenCalledWith(id);
  expect(wrapper.text()).toBe("Unknown time");
  wrapper.unmount();
  expect(vi.getTimerCount()).toBe(0);
});

it("J3RelativeTime follows the provider's time zone and a new time", async () => {
  vi.useFakeTimers({ now: NOW });
  const wrapper = mount(J3Provider, {
    props: { timeZone: "America/Lima" },
    slots: { default: () => h(J3RelativeTime, { time: NOW - 2 * 1440 * MIN }) },
    attachTo: document.body,
  });
  await nextTick();
  expect(wrapper.find("time").text()).toBe("Mon 19:00");
  expect(wrapper.get("[role=tooltip]").text()).toBe("Mon 19:00");
});

it("J3RelativeTime shows Unknown time, with no tooltip or tab stop, for a time that names no instant", () => {
  for (const time of ["not a date", Number.NaN, "", new Date(Number.NaN)]) {
    const wrapper = mount(J3RelativeTime, { props: { time } });
    expect(wrapper.text()).toBe("Unknown time");
    expect(wrapper.find("time").exists()).toBe(false);
    expect(wrapper.find("[role=tooltip]").exists()).toBe(false);
    expect(wrapper.find("[tabindex]").exists()).toBe(false);
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3RelativeTime");
  }
});

it("J3RelativeTime renders the same server HTML at any clock, and hydrates without a mismatch or a server timer", async () => {
  const tree = () => h("p", [h(J3RelativeTime, { time: NOW - 3 * MIN }), h(J3Text, { kind: "strong", tone: "ok", text: 1280 })]);
  vi.useFakeTimers({ now: NOW });
  const set = vi.spyOn(globalThis, "setInterval");
  const clear = vi.spyOn(globalThis, "clearInterval");
  const first = await renderToString(createSSRApp(tree).use(UI));
  expect(set).not.toHaveBeenCalled();
  vi.setSystemTime(NOW + 90 * MIN);
  const later = await renderToString(createSSRApp(tree).use(UI));
  expect(later).toBe(first);
  expect(first).toContain('datetime="2025-12-31T23:57:00.000Z"');
  expect(first).toContain(">Dec 31, 23:57 UTC</time>");
  expect(first).not.toContain("min ago");

  // Hydrate that HTML at yet another time: no mismatch warning, then the relative label.
  vi.setSystemTime(NOW + 5 * MIN);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = first;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  await nextTick();
  expect([...warn.mock.calls, ...error.mock.calls].map(String).filter(text => /hydrat|mismatch/i.test(text))).toEqual([]);
  expect(host.querySelector("time")!.textContent).toBe("8 min ago");
  expect(set).toHaveBeenCalledTimes(1);
  app.unmount();
  expect(clear).toHaveBeenCalledWith(set.mock.results[0]!.value);
});

it("J3RelativeTime falls back to the reader's zone for a time zone Intl does not know, never throws, and warns once (A22)", async () => {
  const date = new Date(NOW - 2 * 1440 * MIN + 2 * MIN);
  for (const zone of ["UTC+8", "Mars/Phobos", ""]) {
    expect(relativeTip(date, NOW, zone)).toBe(relativeTip(date, NOW, READER));
    expect(relativeAbsolute(date, zone)).toBe(relativeAbsolute(date, READER));
    expect(relativeLabel(date, NOW, zone)).toBe(relativeLabel(date, NOW, READER));
  }
  vi.useFakeTimers({ now: NOW });
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const tree = () => h(J3Provider, { timeZone: "Venus/Maxwell" }, () => [h(J3RelativeTime, { time: date }), h(J3RelativeTime, { time: date })]);
  const wrapper = mount({ render: tree }, { attachTo: document.body });
  await nextTick();
  expect(wrapper.findAll("time").map(time => time.text())).toEqual([relativeLabel(date, NOW, READER), relativeLabel(date, NOW, READER)]);
  expect(wrapper.get("[role=tooltip]").text()).toBe(relativeTip(date, NOW, READER));
  mount({ render: tree }, { attachTo: document.body });
  await nextTick();
  const warnings = warn.mock.calls.map(String).filter(text => text.includes("Venus/Maxwell"));
  expect(warnings).toHaveLength(1);
  expect(warnings[0]).toContain("J3RelativeTime");
});

it("J3RelativeTime renders the same server and hydrating HTML with and without a provider zone, an unknown zone counting as none (A22)", async () => {
  const time = NOW - 3 * MIN;
  vi.spyOn(console, "warn").mockImplementation(() => {});
  for (const [zone, label] of [[SHANGHAI, "Jan 1, 07:57"], ["America/Lima", "Dec 31, 18:57"], [undefined, "Dec 31, 23:57 UTC"], ["UTC+8", "Dec 31, 23:57 UTC"]] as const) {
    const tree = () => h(J3Provider, { timeZone: zone }, () => h(J3RelativeTime, { time }));
    vi.useFakeTimers({ now: NOW });
    const html = await renderToString(createSSRApp(tree).use(UI));
    expect(html, String(zone)).toContain(`>${label}</time>`);
    // The hydrating render before mount is the server's: no mismatch, then the relative label.
    vi.setSystemTime(NOW + 5 * MIN);
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = html;
    const app = createSSRApp(tree).use(UI);
    const warn = vi.mocked(console.warn);
    warn.mockClear();
    app.mount(host);
    await nextTick();
    expect([...warn.mock.calls, ...error.mock.calls].map(String).filter(text => /hydrat|mismatch/i.test(text)), String(zone)).toEqual([]);
    expect(host.querySelector("time")!.textContent).toBe("8 min ago");
    app.unmount();
    vi.useRealTimers();
  }
});

it("J3RelativeTime with a de-DE provider shows its label, tooltip and first render in German (A22)", async () => {
  vi.useFakeTimers({ now: NOW });
  const tree = () => h(J3Provider, { locale: "de-DE", timeZone: SHANGHAI }, () => [
    h(J3RelativeTime, { time: NOW - 3 * MIN }), h(J3RelativeTime, { time: Date.UTC(2025, 10, 22, 23, 58) }),
  ]);
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(html).toContain(">1. Jan., 07:57</time>");
  const wrapper = mount({ render: tree }, { attachTo: document.body });
  await nextTick();
  expect(wrapper.findAll("time").map(time => time.text())).toEqual(["vor 3 Min.", "23. Nov."]);
  expect(wrapper.findAll("[role=tooltip]").map(tip => tip.text())).toEqual(["Do., 07:57", "23. Nov., 07:58"]);
});

// The repository file, read the way exports.test.ts reads its files.
const repoFile = (file: string) => readFileSync(fileURLToPath(new URL(path.posix.join("../../..", file), import.meta.url)), "utf8");

it("J3RelativeTime's docs name the zone fallback, the English wording and the hydration rule, and its example reads no clock", () => {
  const docs = repoFile("exports/ui/components/j3relativetime.md");
  expect(docs).toContain("Times are shown in the provider's timeZone, else in the reader's own zone");
  expect(docs).toContain("a zone Intl does not know counts as none, and development builds warn once");
  expect(docs).toContain("Server-rendered apps should set the provider timeZone so the first label is in their zone.");
  expect(docs).toContain("Dec 31, 23:57 UTC");
  expect(docs).toContain("When the provider locale is not English, the label and tooltip use that language through Intl");
  expect(docs).toContain("the month, day and time (Nov 3, 19:02) from six days");
  expect(docs).toContain("as long as the time prop is the same on the server and the client");
  const example = repoFile("packages/ui/examples/J3RelativeTime.vue");
  expect(example).not.toMatch(/Date\.now|new Date\(\)/);
  expect(example).toContain("<J3RelativeTime :time=");
});

it("J3Text's docs give a normal heading the same heading ink as bright, with no second role", () => {
  const docs = repoFile("exports/ui/components/j3text.md");
  expect(docs).not.toContain("heading light");
  expect(docs).toContain("a normal heading (h1 to h4) takes v5 heading, the same ink as bright");
});

it("J3Text and J3RelativeTime write every text size and text line height in rem (D-061), so they follow the reader's text size", () => {
  const css = repoFile("packages/ui/src/styles/index.css");
  const blocks = ["/* J3Text:", "/* J3RelativeTime:"].map(start => {
    const from = css.indexOf(start);
    expect(from).toBeGreaterThan(-1);
    return css.slice(from, css.indexOf("\n}\n", from));
  });
  const text = blocks.join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
  const sizes = [...text.matchAll(/(font-size|line-height):\s*([^;]+);/g)].map(match => `${match[1]}: ${match[2]}`);
  expect(sizes.filter(size => /\dpx/.test(size))).toEqual([]);
  expect(text).toContain("small.j3-text { font-size: var(--v5-type-font-caption); line-height: 0.9999998125rem; }"); // D-061: 1.230769rem * 0.8125
  expect(text).toContain("font-size: 0.7500000625rem;"); // D-061: 0.923077rem * 0.8125
  expect(text).toContain("line-height: 1.1249996875rem;"); // D-061: 1.384615rem * 0.8125
});

it("J3RelativeTime draws its underline with the D-059 time-rule role, never the scrollbar thumb role (D-052)", () => {
  const css = repoFile("packages/ui/src/styles/index.css");
  const from = css.indexOf("/* J3RelativeTime:");
  expect(from).toBeGreaterThan(-1);
  const block = css.slice(from, css.indexOf("\n}\n", from)).replace(/\/\*[\s\S]*?\*\//g, "");
  expect(block).toContain("border-bottom: var(--v5-size-hair) solid var(--color-v5-time-rule);");
  expect(block).not.toContain("--color-v5-thumb-expanded");
});

it("an invalid provider locale tag never breaks J3Text or J3RelativeTime, on the server or in the browser: they fall back to English", async () => {
  const time = NOW - 3 * MIN;
  vi.useFakeTimers({ now: NOW });
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  for (const locale of ["en_US", "not a locale"]) {
    expect(textOf(-1234.5, locale), locale).toBe(textOf(-1234.5, "en"));
    expect(relativeLabel(new Date(time), NOW, SHANGHAI, locale), locale).toBe("3 min ago");
    expect(relativeAbsolute(new Date(time), SHANGHAI, locale), locale).toBe(relativeAbsolute(new Date(time), SHANGHAI));
    const tree = () => h(J3Provider, { locale, timeZone: SHANGHAI }, () => [h(J3Text, { text: 1234 }), h(J3RelativeTime, { time })]);
    const html = await renderToString(createSSRApp(tree).use(UI));
    expect(html, locale).toContain(">1,234<");
    expect(html, locale).toContain(">Jan 1, 07:57</time>");
    const wrapper = mount({ render: tree }, { attachTo: document.body });
    await nextTick();
    expect(wrapper.get("time").text(), locale).toBe("3 min ago");
    expect(wrapper.get(".j3-text").text(), locale).toBe("1,234");
    wrapper.unmount();
  }
  const warnings = warn.mock.calls.map(String).filter(text => text.includes("en_US"));
  expect(warnings).toHaveLength(1);
});
