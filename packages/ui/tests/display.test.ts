import { readUiStyles } from "./helpers/styles";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Kbd, J3Match, J3Provider, J3Status } from "../src/index";
import { matches, matchRuns, resolveStatus, STATUS_GLYPHS, STATUS_STATES } from "../src/metadata/display";
import { resolveBadgeTone, resolveChipTone } from "../src/metadata/labels";
import { messageTone } from "../src/metadata/messages";
import { resolveStatTone } from "../src/metadata/stats";
import { textTone } from "../src/metadata/text";

afterEach(() => vi.restoreAllMocks());

it("renders J3Kbd as one kbd element, quiet by default, chrome for selection, with no role or tab stop", async () => {
  const wrapper = mount(J3Kbd, { slots: { default: () => "K" } });
  expect(wrapper.element.tagName).toBe("KBD");
  expect(wrapper.classes()).toEqual(["j3-kbd"]);
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Kbd");
  expect(wrapper.attributes("data-j3-selectable")).toBe("false");
  expect(wrapper.attributes("role")).toBeUndefined();
  expect(wrapper.attributes("tabindex")).toBeUndefined();
  expect(wrapper.text()).toBe("K");
  await wrapper.setProps({ variant: "lit", pressed: true, selectable: true });
  expect(wrapper.classes()).toEqual(["j3-kbd", "j3-kbd--lit", "j3-kbd--pressed"]);
  expect(wrapper.attributes("data-j3-selectable")).toBe("true");
});

it("pins J3Kbd quiet and lit text sizes and line heights to v1.38 rem * 0.8125 (D-061)", () => {
  const css = readUiStyles();
  expect(css.match(/\n  \.j3-kbd \{[^}]*font:[^;]*\/ ([\d.]+)rem/)?.[1]).toBe("0.9999998125");
  expect(css.match(/\n  \.j3-kbd--lit \{[^}]*font-size: ([\d.]+)rem;[^}]*line-height: ([\d.]+)rem;/)?.slice(1)).toEqual(["0.7500000625", "1.1249996875"]);
});

it("matches every query word across accents and case, in any order, exactly before fuzzily", () => {
  expect(matches("Café delivery · Lima", "cafe lim")).toBe(true);
  expect(matches("Café delivery · Lima", "LIMA café")).toBe(true);
  expect(matches("Café delivery · Lima", "Cusco")).toBe(false);
  expect(matches("Café delivery · Lima", "")).toBe(true);
  // Letters in order match only fuzzily, and only for words of 3 or more letters.
  expect(matches("Café delivery", "dlv")).toBe(false);
  expect(matches("Café delivery", "dlv", true)).toBe(true);
  expect(matches("Café delivery", "dl", true)).toBe(false);
  expect(matches(4471, "447")).toBe(true);
});

it("splits text into marked runs that keep whole characters, accents included", () => {
  expect(matchRuns("Café delivery · Lima", "cafe lim")).toEqual([
    { text: "Café", marked: true },
    { text: " delivery · ", marked: false },
    { text: "Lim", marked: true },
    { text: "a", marked: false },
  ]);
  // A decomposed é is one character: its accent is marked with it.
  expect(matchRuns("Cafe\u0301", "cafe")).toEqual([{ text: "Cafe\u0301", marked: true }]);
  // Every exact occurrence is marked.
  expect(matchRuns("ana banana", "ana")).toEqual([
    { text: "ana", marked: true },
    { text: " b", marked: false },
    { text: "ana", marked: true },
    { text: "na", marked: false },
  ]);
  expect(matchRuns("Café delivery · Lima", "Cusco")).toEqual([{ text: "Café delivery · Lima", marked: false }]);
  expect(matchRuns("Café delivery · Lima", "")).toEqual([{ text: "Café delivery · Lima", marked: false }]);
  expect(matchRuns("Café delivery · Lima", "   ")).toEqual([{ text: "Café delivery · Lima", marked: false }]);
  expect(matchRuns("", "x")).toEqual([]);
  // Emoji sequences are one character each: a skin tone and a joined family are marked whole.
  expect(matchRuns("Liked 👍🏽 by Ana", "👍")).toEqual([
    { text: "Liked ", marked: false },
    { text: "👍🏽", marked: true },
    { text: " by Ana", marked: false },
  ]);
  expect(matchRuns("Team 👨‍👩‍👧 trip", "👩").filter(run => run.marked).map(run => run.text)).toEqual(["👨‍👩‍👧"]);
  // Final sigma matches sigma, in the text and in the query.
  expect(matchRuns("ΟΔΟΣ", "οδος")).toEqual([{ text: "ΟΔΟΣ", marked: true }]);
  expect(matchRuns("ΟΔΟΣ", "ΟΔΟΣ")).toEqual([{ text: "ΟΔΟΣ", marked: true }]);
  expect(matches("Οδός", "ΟΔΟΣ")).toBe(true);
});

it("renders J3Match with mark elements for matches and plain text otherwise", async () => {
  const wrapper = mount(J3Match, { props: { text: "Café delivery · Lima", query: "cafe lim" } });
  expect(wrapper.classes()).toEqual(["j3-match-text"]);
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Match");
  expect(wrapper.attributes("data-j3-selectable")).toBe("true");
  expect(wrapper.findAll("mark.j3-match").map(mark => mark.text())).toEqual(["Café", "Lim"]);
  expect(wrapper.text()).toBe("Café delivery · Lima");
  await wrapper.setProps({ query: "Cusco" });
  expect(wrapper.findAll("mark")).toHaveLength(0);
  expect(wrapper.text()).toBe("Café delivery · Lima");
  await wrapper.setProps({ query: undefined });
  expect(wrapper.findAll("mark")).toHaveLength(0);
  expect(wrapper.text()).toBe("Café delivery · Lima");
});

it("resolves each status to one glyph, a word and a tone, as v1.38 does", () => {
  expect(resolveStatus({ state: "ok" })).toMatchObject({ state: "ok", presence: false, glyph: "ok", tone: "ok", word: "OK", variant: "tinted" });
  expect(resolveStatus({ state: "success" })).toMatchObject({ glyph: "ok", tone: "ok", word: "Success" });
  expect(resolveStatus({ state: "failed" })).toMatchObject({ glyph: "danger", tone: "danger", word: "Failed" });
  expect(resolveStatus({ state: "fail" })).toMatchObject({ state: "failed", glyph: "danger" });
  expect(resolveStatus({ state: "warn" })).toMatchObject({ state: "warning", glyph: "warn", tone: "warn", word: "Warning" });
  expect(resolveStatus({ state: "waiting" })).toMatchObject({ glyph: "warn", tone: "attention", word: "Waiting" });
  expect(resolveStatus({ state: "needs-you" })).toMatchObject({ state: "needs-you", glyph: "warn", tone: "attention", word: "Needs you" });
  expect(resolveStatus({ state: "working" })).toMatchObject({ state: "working", glyph: "working", tone: "working", word: "Working" });
  expect(resolveStatus({ state: "review" })).toMatchObject({ state: "review", glyph: "review", tone: "review", word: "Review" });
  expect(resolveStatus({ state: "merged" })).toMatchObject({ state: "merged", glyph: "merged", tone: "merged", word: "Merged" });
  expect(resolveStatus({ state: "queued" })).toMatchObject({ state: "queued", glyph: "queued", tone: "queued", word: "Queued" });
  expect(resolveStatus({ state: "idle" })).toMatchObject({ glyph: "neutral", tone: "quiet" });
  expect(resolveStatus({})).toMatchObject({ state: "unknown", glyph: "unknown", tone: "quiet", word: "Unknown" });
  // Presence comes from the state or the label, and shows the dot as its only glyph.
  expect(resolveStatus({ state: "busy" })).toMatchObject({ state: "busy", presence: true, tone: "danger" });
  expect(resolveStatus({ label: "Online" })).toMatchObject({ state: "online", presence: true, tone: "ok" });
  expect(resolveStatus({ label: "offline", state: "ok" })).toMatchObject({ state: "offline", presence: true, tone: "quiet" });
  // A workstation reported absent with the label "offline" is down.
  expect(resolveStatus({ label: "offline", state: "absent" })).toMatchObject({ state: "failed", presence: false, glyph: "danger", word: "Down" });
  expect(resolveStatus({ state: "down" })).toMatchObject({ state: "failed", word: "Down" });
  // tone overrides; boxed is the boxed variant.
  expect(resolveStatus({ state: "ok", tone: "violet", boxed: true })).toMatchObject({ tone: "violet", variant: "boxed" });
  expect(resolveStatus({ state: "ok", variant: "solid" })).toMatchObject({ variant: "solid" });
  // Every non-presence state has a glyph drawn from the table; a check only for ok and success.
  for (const state of Object.keys(STATUS_STATES) as (keyof typeof STATUS_STATES)[]) {
    const status = resolveStatus({ state });
    if (status.presence) continue;
    expect(STATUS_GLYPHS[status.glyph]).toBeDefined();
    expect(status.glyph === "ok").toBe(state === "ok" || state === "success");
  }
});

it("renders J3Status as glyph and word in one chip, with presence dots, variants, size and count", async () => {
  const wrapper = mount(J3Status, { props: { state: "ok" } });
  expect(wrapper.element.tagName).toBe("SPAN");
  expect(wrapper.classes()).toEqual(["j3-status", "j3-status--ok", "j3-status--tinted"]);
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Status");
  expect(wrapper.attributes("role")).toBeUndefined();
  expect(wrapper.get("svg.j3-status-glyph").attributes("aria-hidden")).toBe("true");
  expect(wrapper.get("svg path").attributes("d")).toBe(STATUS_GLYPHS.ok.d);
  expect(wrapper.find(".j3-status-presence").exists()).toBe(false);
  expect(wrapper.text()).toBe("OK");
  await wrapper.setProps({ state: "busy", label: "Busy now", live: true, size: "sm", variant: "plain" });
  expect(wrapper.classes()).toEqual(["j3-status", "j3-status--danger", "j3-status--plain", "j3-status--live", "j3-status--sm"]);
  expect(wrapper.find("svg").exists()).toBe(false);
  expect(wrapper.get("i.j3-status-presence").classes()).toContain("j3-status-presence--busy");
  expect(wrapper.findAll("i, svg")).toHaveLength(1);
  expect(wrapper.text()).toBe("Busy now");
  await wrapper.setProps({ state: "queued", label: undefined, live: false, size: undefined, variant: "solid", count: 1200 });
  // The count shows and reads as its number only, with no prohibited name on the <b>.
  expect(wrapper.get("b.j3-status-count").text()).toBe("1,200");
  expect(wrapper.get("b.j3-status-count").element.children).toHaveLength(0);
  expect(wrapper.get("b.j3-status-count").attributes("aria-label")).toBeUndefined();
  await wrapper.setProps({ count: 1 });
  expect(wrapper.get("b.j3-status-count").text()).toBe("1");
  await wrapper.setProps({ count: Number.NaN });
  expect(wrapper.find("b").exists()).toBe(false);
  const slotted = mount(J3Status, { props: { state: "info" }, slots: { default: () => "Read the note", glyph: () => h("span", { class: "custom" }, "◆") } });
  expect(slotted.find("svg").exists()).toBe(false);
  expect(slotted.get(".custom").text()).toBe("◆");
  expect(slotted.text()).toBe("◆Read the note");
  // Working renders a 2x4 upright moving dot spinner inside one SVG glyph (D-108).
  const working = mount(J3Status, { props: { state: "working" } });
  expect(working.classes()).toEqual(["j3-status", "j3-status--working", "j3-status--tinted"]);
  expect(working.get("svg.j3-status-glyph.j3-status-glyph--working").attributes("aria-hidden")).toBe("true");
  expect(working.findAll("svg circle.j3-status-dot")).toHaveLength(8);
  expect(working.text()).toBe("Working");
});

it("writes the status count as 1,200 in every provider locale, with a real minus", () => {
  const wrapper = mount(J3Provider, { props: { locale: "de-DE" }, slots: { default: () => h(J3Status, { state: "info", count: 1200 }) } });
  expect(wrapper.get("b.j3-status-count").text()).toBe("1,200");
  expect(mount(J3Status, { props: { state: "info", count: -1200 } }).get("b.j3-status-count").text()).toBe("−1,200");
});

it("renders the display parts on the server and hydrates without mismatch warnings", async () => {
  const tree = () => h("p", [
    h(J3Kbd, null, () => "Ctrl"),
    h(J3Match, { text: "Café delivery · Lima", query: "cafe lim" }),
    h(J3Status, { label: "online", live: true, count: 3 }),
  ]);
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(html).toMatch(/<kbd class="j3-kbd" data-j3-cmp="J3Kbd" data-j3-selectable="false">(<!--\[-->)?Ctrl(<!--\]-->)?<\/kbd>/);
  expect(html).toContain('<b class="j3-status-count"> 3</b>');
  expect(html).toContain('<mark class="j3-match">Café</mark>');
  expect(html).toContain("j3-status-presence--online");
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  expect(warn.mock.calls.filter(args => String(args[0]).includes("Hydration"))).toEqual([]);
  app.unmount();
  host.remove();
});

it("sizes .j3-status-glyph width from the SVG aspect ratio without aspect-ratio: 1 (A47)", () => {
  const css = readUiStyles();
  const match = css.match(/\.j3-status-glyph\s*\{([^}]*)\}/);
  expect(match, ".j3-status-glyph rule must exist in styles/index.css").not.toBeNull();
  const body = match![1];
  expect(body).toMatch(/\bwidth\s*:\s*auto\b/);
  expect(body).not.toMatch(/\baspect-ratio\s*:/);
});

it("maps needs-you and merged back to core tones in badge, chip, stat, text and message helpers", () => {
  expect(resolveBadgeTone("needs-you")).toBe("warn");
  expect(resolveBadgeTone("merged")).toBe("ok");
  expect(resolveChipTone("needs-you")).toBe("warn");
  expect(resolveChipTone("merged")).toBe("ok");
  expect(resolveStatTone("needs-you")).toBe("warn");
  expect(resolveStatTone("merged")).toBe("ok");
  expect(textTone("needs-you")).toBe("warn");
  expect(textTone("merged")).toBe("ok");
  expect(messageTone("needs-you")).toBe("warn");
  expect(messageTone("merged")).toBe("ok");
});
