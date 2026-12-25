import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createApp, createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { expect, it, vi } from "vitest";
import UI, { J3Icon, J3PlatformMark, J3Provider, registerMarks } from "../src/index";
import { resetBrandWarningsForTest } from "../src/icons/brand-registry";
import paths from "../src/icons/paths.json";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

const WHITE_ONLY = ["tiktok", "apple", "x", "github", "ios", "apple-pay"] as const;

it("J3PlatformMark renders pre-registered aliwangwang with isolated mask styling and switches to currentColor when brand is false", () => {
  const on = mount(J3PlatformMark, { props: { platform: "aliwangwang" } });
  expect(on.element.tagName).toBe("SPAN");
  expect(on.classes()).toContain("j3-platform-mark");
  expect(on.classes()).toContain("j3-platform-mark--masked");
  expect(on.classes()).toContain("j3-platform-mark--brand-aliwangwang");
  expect(on.attributes("data-j3-cmp")).toBe("J3PlatformMark");
  expect(on.attributes("data-j3-selectable")).toBe("true");
  expect(on.attributes("role")).toBe("img");
  expect(on.attributes("aria-label")).toBe("aliwangwang");
  expect(on.attributes("aria-hidden")).toBeUndefined();
  const styleOn = on.attributes("style") ?? "";
  expect(styleOn).toContain("mask-image:");
  expect(styleOn).toContain("var(--color-v5-aliwangwang)");
  expect(styleOn).toContain("opacity: 1");
  expect(styleOn).toContain("filter: none");
  expect(styleOn).toContain("mix-blend-mode: normal");
  expect(on.find("svg").exists()).toBe(false);

  const off = mount(J3PlatformMark, { props: { platform: "aliwangwang", brand: false } });
  const styleOff = off.attributes("style") ?? "";
  expect(styleOff).toContain("mask-image:");
  expect(styleOff).toContain("background-color: currentcolor");
  expect(styleOff).not.toContain("#1675cb");
});

it("J3PlatformMark supports alternate name prop, custom size, selectable override, and aria-hidden when unnamed", () => {
  const viaName = mount(J3PlatformMark, { props: { name: "telegram", size: 24, selectable: false } });
  expect(viaName.attributes("role")).toBe("img");
  expect(viaName.attributes("aria-label")).toBe("telegram");
  expect(viaName.attributes("data-j3-selectable")).toBe("false");
  expect(viaName.attributes("style")).toContain("width: 24px");
  expect(viaName.attributes("style")).toContain("height: 24px");
  expect(viaName.get("svg").attributes("width")).toBe("24");
  expect(viaName.get("svg").attributes("height")).toBe("24");

  const unnamed = mount(J3PlatformMark);
  expect(unnamed.attributes("role")).toBeUndefined();
  expect(unnamed.attributes("aria-label")).toBeUndefined();
  expect(unnamed.attributes("aria-hidden")).toBe("true");
  expect(unnamed.find('[data-j3-cmp="J3Icon"]').exists()).toBe(true);

  // Blank caller aria-label preserves the prop-derived label; non-empty caller label overrides it.
  const blankCaller = mount(J3PlatformMark, { props: { platform: "telegram" }, attrs: { "aria-label": "" } });
  expect(blankCaller.attributes("role")).toBe("img");
  expect(blankCaller.attributes("aria-label")).toBe("telegram");
  const spaceCaller = mount(J3PlatformMark, { props: { platform: "telegram" }, attrs: { "aria-label": "   " } });
  expect(spaceCaller.attributes("role")).toBe("img");
  expect(spaceCaller.attributes("aria-label")).toBe("telegram");
  const customCaller = mount(J3PlatformMark, { props: { platform: "telegram" }, attrs: { "aria-label": "Chat via Telegram" } });
  expect(customCaller.attributes("role")).toBe("img");
  expect(customCaller.attributes("aria-label")).toBe("Chat via Telegram");
});

it("J3PlatformMark falls back to J3Icon grid for unknown marks", () => {
  const unknown = mount(J3PlatformMark, { props: { platform: "no-such-platform" } });
  expect(unknown.attributes("role")).toBe("img");
  expect(unknown.attributes("aria-label")).toBe("no-such-platform");
  expect(unknown.classes()).not.toContain("j3-platform-mark--masked");
  const fallback = unknown.get('[data-j3-cmp="J3Icon"]');
  expect(fallback.attributes("aria-hidden")).toBe("true");
  expect(fallback.get("svg path").attributes("d")).toBe(
    "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  );
});

it("J3PlatformMark renders brand colour on and off for multi-layer, outline, and stroke marks", () => {
  // Multi-layer with gradient and mono cutout: yape & plin
  const yapeOn = mount(J3PlatformMark, { props: { platform: "yape" } });
  expect(yapeOn.get("svg").classes()).toContain("j3-icon-brand");
  expect(yapeOn.find("linearGradient").exists()).toBe(true);
  const yapeOff = mount(J3PlatformMark, { props: { platform: "yape", brand: false } });
  expect(yapeOff.get("svg").classes()).not.toContain("j3-icon-brand");
  expect(yapeOff.find("linearGradient").exists()).toBe(false);
  expect(yapeOff.get("svg path").attributes("fill")).toBe("currentColor");

  const plinOff = mount(J3PlatformMark, { props: { platform: "plin", brand: false } });
  const maskEl = plinOff.get("svg mask");
  expect(maskEl.attributes("id")).toBeTruthy();
  expect(plinOff.get("svg rect").attributes("mask")).toBe(`url(#${maskEl.attributes("id")})`);
  expect(plinOff.get("svg rect").attributes("fill")).toBe("currentColor");

  // Plate mark: visa
  const visaOn = mount(J3PlatformMark, { props: { platform: "visa" } });
  expect(visaOn.get("svg").attributes("overflow")).toBe("visible");
  expect(visaOn.get("svg rect").attributes("fill")).toBe("#fff");
  const visaOff = mount(J3PlatformMark, { props: { platform: "visa", brand: false } });
  expect(visaOff.get("svg").attributes("overflow")).toBeUndefined();
  expect(visaOff.find("svg rect").exists()).toBe(false);
  expect(visaOff.get("svg path").attributes("fill")).toBe("currentColor");

  // Reference outline: 1688-app, taobao, tmall (size-dependent sub wordmark)
  const appOn = mount(J3PlatformMark, { props: { platform: "1688-app" } });
  expect(appOn.find("linearGradient").exists()).toBe(true);
  expect(appOn.findAll("path").some((p) => p.attributes("fill") === "#ffffff")).toBe(true);
  const appOff = mount(J3PlatformMark, { props: { platform: "1688-app", brand: false } });
  expect(appOff.find("linearGradient").exists()).toBe(false);
  expect(appOff.get("svg").attributes("fill")).toBe("currentColor");

  const tmallSmall = mount(J3PlatformMark, { props: { platform: "tmall", size: 16 } });
  expect(tmallSmall.get("svg").attributes("viewBox")).toBe("19 25 110 53");
  expect(tmallSmall.get("svg").attributes("style")).toContain("var(--color-v5-active)");
  expect(tmallSmall.findAll("path")).toHaveLength(1);
  const tmallLarge = mount(J3PlatformMark, { props: { platform: "tmall", size: 24 } });
  expect(tmallLarge.get("svg").attributes("viewBox")).toBe("19 25 110 75");
  expect(tmallLarge.findAll("path")).toHaveLength(2);
  const tmallOff = mount(J3PlatformMark, { props: { platform: "tmall", brand: false } });
  expect(tmallOff.get("svg").attributes("style")).toBeUndefined();

  // Stroke platform: telegram (D-051)
  const tgOn = mount(J3PlatformMark, { props: { platform: "telegram" } });
  expect(tgOn.get("svg").classes()).toContain("j3-icon-brand");
  expect(tgOn.get("svg").attributes("style")).toContain("var(--color-v5-telegram)");
  const tgOff = mount(J3PlatformMark, { props: { platform: "telegram", brand: false } });
  expect(tgOff.get("svg").classes()).not.toContain("j3-icon-brand");
  expect(tgOff.get("svg").attributes("style")).toBeUndefined();

  // Sol currency glyph
  const sol = mount(J3PlatformMark, { props: { name: "sol" } });
  expect(sol.find('[data-j3-cmp="J3Icon"]').exists()).toBe(false);
  expect(sol.get("svg path").attributes("d")).toContain("M13 7");
});

it("J3PlatformMark keeps black-and-white marks white and j3w1 dots active-red when brand is false", () => {
  for (const name of WHITE_ONLY) {
    for (const brand of [true, false]) {
      const w = mount(J3PlatformMark, { props: { platform: name, brand } });
      const svg = w.get("svg");
      expect(svg.classes(), `${name} brand=${brand}`).toContain("j3-icon-brand");
      const fills = w.findAll("svg path").map((p) => p.attributes("fill"));
      expect(fills.length, `${name} paths`).toBeGreaterThan(0);
      for (const fill of fills) {
        expect(fill?.toLowerCase(), `${name} brand=${brand} fill`).toMatch(/^#fff(?:fff)?$/);
      }
    }
  }

  const j3On = mount(J3PlatformMark, { props: { platform: "j3w1", brand: true } });
  const onFills = j3On.findAll("svg path").map((p) => p.attributes("fill"));
  expect(onFills).toEqual(["#98040e", "#98040e", "#99040e", "#98040e", "#e53935", "#e53935"]);

  const j3Off = mount(J3PlatformMark, { props: { platform: "j3w1", brand: false } });
  const offFills = j3Off.findAll("svg path").map((p) => p.attributes("fill"));
  expect(offFills).toEqual(["currentColor", "currentColor", "currentColor", "currentColor", "#e53935", "#e53935"]);
});

it("registerMarks validates complete SVG, injects xmlns, preserves aliwangwang, and updates reactively", async () => {
  expect(() => registerMarks({ bad1: { svg: "<path d='M0 0'/>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad2: { svg: "<svg viewBox='0 0 16 16'>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad3: { svg: "" } })).toThrow(TypeError);
  // Reject malformed SVG with unclosed elements, case mismatch, unquoted/duplicate attrs, illegal tag whitespace, or unescaped '&'.
  expect(() => registerMarks({ bad4: { svg: '<svg viewBox="0 0 16 16"><g><path d="M0 0"/></svg>' } })).toThrow(TypeError);
  expect(() => registerMarks({ bad5: { svg: "<svg><g></G></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad6: { svg: "<svg><path d=M0 /></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad7: { svg: "<svg><g></ g></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad8: { svg: "<svg><rect / ></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad9: { svg: '<svg aria-label="A & B"><rect/></svg>' } })).toThrow(TypeError);
  expect(() => registerMarks({ bad10: { svg: "<svg><text>A & B</text></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad11: { svg: "<svg><!-- a -- b --></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad12: { svg: '<svg a="1" a="2"></svg>' } })).toThrow(TypeError);
  // Reject non-XML whitespace (\v, \f, NBSP), non-XML 1.0 characters (U+FFFE/U+FFFF, lone surrogates)
  // across text, attributes, comments, CDATA, and PIs, invalid QNames, bogus declarations, empty/xml PIs,
  // undeclared prefixes, and non-SVG root xmlns.
  expect(() => registerMarks({ bad13: { svg: "<svg><rect\v/></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad14: { svg: "<svg><rect\u00A0/></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad15: { svg: "<svg><g></g\f></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad16: { svg: "<svg><text>\uFFFE</text></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad17: { svg: '<svg aria-label="\uFFFF"><rect/></svg>' } })).toThrow(TypeError);
  expect(() => registerMarks({ bad18: { svg: "<svg><:g/></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad19: { svg: "<svg><a:b:c/></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad20: { svg: '<svg :a="1"><rect/></svg>' } })).toThrow(TypeError);
  expect(() => registerMarks({ bad21: { svg: "<svg><text>\uD800</text></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad22: { svg: "<svg><text>\uDC00</text></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad22a: { svg: '<svg aria-label="\uD800"><rect/></svg>' } })).toThrow(TypeError);
  expect(() => registerMarks({ bad22b: { svg: '<svg aria-label="\uDC00"><rect/></svg>' } })).toThrow(TypeError);
  expect(() => registerMarks({ bad23: { svg: "<svg><!-- \uFFFF --></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad24: { svg: "<svg><!-- \uD800 --></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad25: { svg: "<svg><![CDATA[\uFFFF]]></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad26: { svg: "<svg><![CDATA[\uDC00]]></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad27: { svg: "<svg><?target \uFFFF?></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad28: { svg: "<svg><?target \uD800?></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad29: { svg: "<svg><!bogus></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad30: { svg: "<svg><??></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad31: { svg: '<svg><?xml version="1.0"?></svg>' } })).toThrow(TypeError);
  expect(() => registerMarks({ bad32: { svg: "<svg><m:g/></svg>" } })).toThrow(TypeError);
  expect(() => registerMarks({ bad33: { svg: '<svg xmlns=""><rect/></svg>' } })).toThrow(TypeError);
  expect(() => registerMarks({ bad34: { svg: '<svg xmlns="http://example.com/not-svg"><rect/></svg>' } })).toThrow(TypeError);
  expect(() => registerMarks({ bad35: { svg: '<svg xmlns:m=""><m:g/></svg>' } })).toThrow(TypeError);
  expect(() => registerMarks({ bad36: { svg: '<svg xmlns:a="urn:x" xmlns:b="urn:x" a:k="1" b:k="2"><rect/></svg>' } })).toThrow(TypeError);
  expect(() => registerMarks({ bad37: { svg: '<svg xmlns:a="urn:a\tb" xmlns:b="urn:a b" a:x="1" b:x="2"><rect/></svg>' } })).toThrow(TypeError);
  expect(() => registerMarks({ bad38: { svg: '<svg xmlns:a="urn:a b" a:x="1"><rect/></svg>' } })).toThrow(TypeError);
  expect(() => registerMarks({ bad39: { svg: '<svg xmlns:a="urn:a&#9;b" a:x="1"><rect/></svg>' } })).toThrow(TypeError);
  expect(() => registerMarks({ bad40: { svg: '<svg xmlns:a="urn:x" xmlns:b="urn:&#120;" a:k="1" b:k="2"><rect/></svg>' } })).toThrow(TypeError);
  // Valid XML entities, numeric references, valid Unicode namespace prefixes, valid PIs, and unprefixed <xmlns> metadata elements are accepted.
  expect(() => registerMarks({
    "valid-entities": { svg: '<svg aria-label="A &amp; B &#38; &#x26;" viewBox="0 0 16 16"><rect width="16" height="16"/></svg>' },
    "unicode-ns": { svg: '<svg xmlns:métadata="https://example.com/ns" viewBox="0 0 16 16"><?custom ok?><métadata:info métadata:id="1"/><rect width="16" height="16"/></svg>' },
    "xmlns-element": { svg: '<svg viewBox="0 0 16 16"><metadata><xmlns xmlns="urn:example"/></metadata><rect width="16" height="16"/></svg>' },
    "entity-svg-ns": { svg: '<svg xmlns="http://www.w3.org/2000/&#115;vg" aria-label="a\tb" viewBox="0 0 16 16"><rect width="16" height="16"/></svg>' },
  })).not.toThrow();
  // Quoted '>' in a root attribute must not truncate xmlns detection; text resembling xmlns in a value must not suppress injection.
  registerMarks({
    "quoted-gt": {
      svg: '<svg aria-label="larger > smaller" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M0 0h16v16H0z"/></svg>',
    },
    "fake-xmlns": {
      svg: '<svg aria-label="xmlns=fake" viewBox="0 0 16 16"><path d="M0 0h16v16H0z"/></svg>',
    },
  });
  const quotedGt = mount(J3PlatformMark, { props: { platform: "quoted-gt" } });
  const quotedGtSvg = decodeURIComponent(quotedGt.attributes("style") ?? "");
  expect((quotedGtSvg.match(/xmlns=/g) ?? []).length).toBe(1);
  const fakeXmlns = mount(J3PlatformMark, { props: { platform: "fake-xmlns" } });
  expect(decodeURIComponent(fakeXmlns.attributes("style") ?? "")).toContain('<svg xmlns="http://www.w3.org/2000/svg" aria-label="xmlns=fake"');
  // Descendant xmlns must not suppress root SVG namespace injection.
  registerMarks({
    "nested-ns": {
      svg: '<svg viewBox="0 0 16 16"><g xmlns="http://www.w3.org/2000/svg"><path d="M0 0h16v16H0z"/></g></svg>',
      color: "#ffa2a7",
    },
  });
  const nestedNs = mount(J3PlatformMark, { props: { platform: "nested-ns" } });
  const nestedStyle = nestedNs.attributes("style") ?? "";
  expect(decodeURIComponent(nestedStyle)).toContain('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">');

  const w = mount(J3PlatformMark, { props: { platform: "custom-north" } });
  expect(w.find('[data-j3-cmp="J3Icon"]').exists()).toBe(true);

  registerMarks({
    "Custom-North": {
      svg: '<svg viewBox="0 0 16 16"><path d="M8 1 15 15 8 11 1 15Z"/></svg>',
      color: "#ffa2a7",
    },
    "custom-plain": {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/></svg>',
    },
  });
  await nextTick();

  expect(w.classes()).toContain("j3-platform-mark--masked");
  const style = w.attributes("style") ?? "";
  expect(style).toContain(encodeURIComponent('xmlns="http://www.w3.org/2000/svg"'));
  expect(style).toMatch(/color:\s*(?:#ffa2a7|rgb\(255,\s*162,\s*167\))/i);
  expect(style).toMatch(/background-color:\s*(?:#ffa2a7|rgb\(255,\s*162,\s*167\))/i);

  // Default color falls back to currentColor when omitted.
  const plain = mount(J3PlatformMark, { props: { platform: "custom-plain" } });
  expect(plain.attributes("style")).toContain("background-color: currentcolor");

  // Re-registering aliwangwang preserves its canonical mask and brand colour.
  registerMarks({ aliwangwang: { svg: '<svg viewBox="0 0 10 10"><rect width="10" height="10"/></svg>', color: "#ff0000" } });
  const ww = mount(J3PlatformMark, { props: { platform: "aliwangwang" } });
  expect(ww.attributes("style")).toContain("var(--color-v5-aliwangwang)");
  expect(ww.attributes("style")).not.toContain("#ff0000");
});

it("J3PlatformMark generates SSR-safe unique SVG IDs across instances and independent apps and hydrates cleanly", async () => {
  const App = defineComponent({
    render() {
      return h(J3Provider, null, () => h("div", [
        h(J3PlatformMark, { platform: "yape" }),
        h(J3PlatformMark, { platform: "yape" }),
        h(J3PlatformMark, { platform: "plin", brand: false }),
        h(J3PlatformMark, { platform: "plin", brand: false }),
        h(J3PlatformMark, { platform: "1688-app" }),
        h(J3PlatformMark, { platform: "1688-app" }),
        h(J3PlatformMark, { platform: "aliwangwang" }),
      ]));
    },
  });

  const appA = createSSRApp(App).use(UI);
  appA.config.idPrefix = "appA";
  const htmlA = await renderToString(appA);

  const appB = createSSRApp(App).use(UI);
  appB.config.idPrefix = "appB";
  const htmlB = await renderToString(appB);

  // Two independent default-prefix SSR apps rendering different marks never collide on gradient IDs.
  const defaultYape = await renderToString(createSSRApp(() => h(J3PlatformMark, { platform: "yape" })));
  const defaultPlin = await renderToString(createSSRApp(() => h(J3PlatformMark, { platform: "plin" })));
  const extractIds = (html: string) => [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  const yapeIds = extractIds(defaultYape);
  const plinIds = extractIds(defaultPlin);
  expect(yapeIds.length).toBeGreaterThan(0);
  expect(plinIds.length).toBeGreaterThan(0);
  for (const id of yapeIds) {
    expect(plinIds).not.toContain(id);
  }

  const idsA = extractIds(htmlA);
  const idsB = extractIds(htmlB);
  expect(idsA.length).toBe(6);
  expect(new Set(idsA).size).toBe(idsA.length);
  expect(idsB.length).toBe(6);
  expect(new Set(idsB).size).toBe(idsB.length);
  for (const id of idsA) {
    expect(idsB).not.toContain(id);
  }

  // Hydrate htmlA into a container and verify zero hydration warnings.
  const warnings: string[] = [];
  const host = document.createElement("div");
  host.innerHTML = htmlA;
  const clientApp = createSSRApp(App).use(UI);
  clientApp.config.idPrefix = "appA";
  clientApp.config.warnHandler = (msg) => warnings.push(msg);
  clientApp.mount(host);
  await nextTick();
  expect(warnings).toEqual([]);
  clientApp.unmount();
});

it("every mark in docs/brand-sources.md resolves in J3PlatformMark without fallback and keeps Android CC BY 3.0 credit", () => {
  const register = readFileSync(path.join(repoRoot, "docs/brand-sources.md"), "utf8");
  expect(register).toContain("Creative Commons Attribution 3.0");
  expect(register).toContain("Google, CC BY 3.0, adapted");

  const rows = [...register.matchAll(/^\|\s*`([^`]+)`\s*\|/gm)].map((m) => m[1]);
  expect(rows.length).toBe(44);
  for (const name of rows) {
    const w = mount(J3PlatformMark, { props: { platform: name } });
    expect(w.find('[data-j3-cmp="J3Icon"]').exists(), `${name} must not fall back to J3Icon grid`).toBe(false);
    const hasMask = w.classes().includes("j3-platform-mark--masked");
    const hasSvg = w.find("svg").exists();
    expect(hasMask || hasSvg, `${name} must render a mask or SVG`).toBe(true);
  }
});

it("J3Icon brand activation is app-scoped (A40): no SSR cross-app leak and clean warm-server/cold-client hydration", async () => {
  const warnings: string[] = [];
  const warnHandler = (msg: string) => warnings.push(msg);
  resetBrandWarningsForTest();

  // Warm the server by rendering an unrelated app that mounts J3PlatformMark.
  const warmHtml = await renderToString(createSSRApp(() => h(J3PlatformMark, { platform: "yape" })));
  expect(warmHtml).toContain('viewBox="0 0 188 188"');

  // An unrelated app rendering only J3Icon without UI.install(app) or J3PlatformMark must NOT inherit activation.
  const IconOnly = defineComponent({ render: () => h(J3Icon, { name: "yape", brand: true }) });
  const coldServerApp = createSSRApp(IconOnly);
  coldServerApp.config.warnHandler = warnHandler;
  const coldHtml = await renderToString(coldServerApp);
  expect(coldHtml).toContain('viewBox="0 0 24 24"');
  expect(coldHtml).toContain(paths.grid);
  expect(warnings.length).toBe(1);
  expect(warnings[0]).toContain("yape");

  // Hydrating that warm-server HTML into a fresh cold client app produces zero hydration mismatches.
  const coldHost = document.createElement("div");
  coldHost.innerHTML = coldHtml;
  const coldClientWarnings: string[] = [];
  const coldClientApp = createSSRApp(IconOnly);
  coldClientApp.config.warnHandler = (msg) => coldClientWarnings.push(msg);
  coldClientApp.mount(coldHost);
  await nextTick();
  expect(coldClientWarnings.filter((m) => /hydrat/i.test(m))).toEqual([]);
  coldClientApp.unmount();

  // An app that installs UI enables brand artwork on J3Icon deterministically on SSR and hydration.
  const uiServerHtml = await renderToString(createSSRApp(IconOnly).use(UI));
  expect(uiServerHtml).toContain('viewBox="0 0 188 188"');
  const uiHost = document.createElement("div");
  uiHost.innerHTML = uiServerHtml;
  const uiClientWarnings: string[] = [];
  const uiClientApp = createSSRApp(IconOnly).use(UI);
  uiClientApp.config.warnHandler = (msg) => uiClientWarnings.push(msg);
  uiClientApp.mount(uiHost);
  await nextTick();
  expect(uiClientWarnings).toEqual([]);
  uiClientApp.unmount();

  // Repeated renders inside one app without UI warn only once for the same brand mark.
  const pairWarnings: string[] = [];
  mount(
    defineComponent({
      render: () => h("div", [h(J3Icon, { name: "wechat", brand: true }), h(J3Icon, { name: "wechat", brand: true })]),
    }),
    { global: { config: { warnHandler: (msg) => pairWarnings.push(msg) } } },
  );
  expect(pairWarnings.length).toBe(1);

  // Within one app that renders J3PlatformMark, J3Icon renders real brand artwork regardless of sibling order or later mount.
  const shared = mount(
    defineComponent({
      render: () => h("div", [h(J3PlatformMark, { platform: "wechat" }), h(J3Icon, { name: "wechat", brand: true, size: 18 })]),
    }),
  );
  const iconSvg = shared.get('[data-j3-cmp="J3Icon"] svg');
  expect(iconSvg.attributes("viewBox")).toBe("1 13 194 194");
  expect(iconSvg.attributes("style")).toContain("var(--color-v5-wechat)");

  // Simultaneous sibling order: J3Icon mounted BEFORE J3PlatformMark in one render without UI.install.
  const sameRenderReverse = mount(
    defineComponent({
      render: () => h("div", [h(J3Icon, { name: "yape", brand: true }), h(J3PlatformMark, { platform: "yape" })]),
    }),
    { global: { config: { warnHandler: () => {} } } },
  );
  await nextTick();
  expect(sameRenderReverse.get('[data-j3-cmp="J3Icon"] svg').attributes("viewBox")).toBe("0 0 188 188");

  // Icon mounted BEFORE J3PlatformMark (and when J3PlatformMark mounts later) updates reactively without UI.install.
  const showMark = ref(false);
  const reverseOrder = mount(
    defineComponent({
      render: () => h("div", [
        h(J3Icon, { name: "yape", brand: true }),
        showMark.value ? h(J3PlatformMark, { platform: "yape" }) : null,
      ]),
    }),
    { global: { config: { warnHandler: () => {} } } },
  );
  expect(reverseOrder.get('[data-j3-cmp="J3Icon"] svg').attributes("viewBox")).toBe("0 0 24 24");
  showMark.value = true;
  await nextTick();
  expect(reverseOrder.get('[data-j3-cmp="J3Icon"] svg').attributes("viewBox")).toBe("0 0 188 188");

  // Composite strings containing the brand-registry delimiter must NOT match as a known brand name.
  const delimiterWarnings: string[] = [];
  const delimIcon = mount(J3Icon, {
    props: { name: "apple|apple-pay", brand: true },
    global: { config: { warnHandler: (msg) => delimiterWarnings.push(msg) } },
  });
  expect(delimIcon.html()).toBe("<!--v-if-->");
  expect(delimiterWarnings).toEqual([
    'J3Icon: nothing to draw for "apple|apple-pay". The full icon set needs app.use(UI); your own icons go in its icons option.',
  ]);
});

it("J3PlatformMark forwards passthrough attributes added dynamically after an initially attr-free mount", async () => {
  const dynamicAttrs = ref<Record<string, string>>({});
  const host = mount(
    defineComponent({
      render: () => h(J3PlatformMark, { platform: "telegram", ...dynamicAttrs.value }),
    }),
  );
  expect(host.attributes("id")).toBeUndefined();
  expect(host.attributes("aria-describedby")).toBeUndefined();
  expect(host.attributes("aria-label")).toBe("telegram");

  dynamicAttrs.value = { id: "tg-mark", "aria-describedby": "tg-hint", "aria-label": "Telegram channel" };
  await nextTick();
  expect(host.attributes("id")).toBe("tg-mark");
  expect(host.attributes("aria-describedby")).toBe("tg-hint");
  expect(host.attributes("aria-label")).toBe("Telegram channel");
});

it("registerMarks isolates per-app registrations across SSR apps and hydrates unrelated apps cleanly", async () => {
  const MarkApp = defineComponent({ render: () => h(J3PlatformMark, { platform: "ssr-only-brand" }) });
  const appA = createSSRApp(MarkApp).use(UI);
  appA.runWithContext(() => {
    registerMarks({
      "ssr-only-brand": {
        svg: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/></svg>',
        color: "#ffa2a7",
      },
    });
  });
  const htmlA = await renderToString(appA);
  expect(htmlA).toContain("j3-platform-mark--masked");

  // Unrelated SSR app B must NOT see app A's custom mark and must hydrate cleanly on a fresh client.
  const appB = createSSRApp(MarkApp).use(UI);
  const htmlB = await renderToString(appB);
  expect(htmlB).not.toContain("j3-platform-mark--masked");
  expect(htmlB).toContain('data-j3-cmp="J3Icon"');

  const host = document.createElement("div");
  host.innerHTML = htmlB;
  const warnings: string[] = [];
  const clientB = createSSRApp(MarkApp).use(UI);
  clientB.config.warnHandler = (msg) => warnings.push(msg);
  clientB.mount(host);
  await nextTick();
  expect(warnings).toEqual([]);
  clientB.unmount();

  // Explicit app parameter isolates custom registrations even when UI.install is not used.
  const PlainMarkApp = defineComponent({ render: () => h(J3PlatformMark, { platform: "plain-app-brand" }) });
  const plainA = createSSRApp(PlainMarkApp);
  registerMarks(
    {
      "plain-app-brand": {
        svg: '<svg viewBox="0 0 16 16"><rect width="16" height="16"/></svg>',
        color: "#ffa2a7",
      },
    },
    plainA,
  );
  const plainHtmlA = await renderToString(plainA);
  expect(plainHtmlA).toContain("j3-platform-mark--masked");
  const plainHtmlB = await renderToString(createSSRApp(PlainMarkApp));
  expect(plainHtmlB).not.toContain("j3-platform-mark--masked");

  // Uninstalled appA.runWithContext and top-level 1-arg registerMarks must NEVER leak into unrelated SSR or installed apps.
  const UninstalledLeakApp = defineComponent({ render: () => h(J3PlatformMark, { platform: "no-leak-runwithcontext" }) });
  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    const uninstalledA = createSSRApp(UninstalledLeakApp);
    uninstalledA.runWithContext(() => {
      registerMarks({
        "no-leak-runwithcontext": {
          svg: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/></svg>',
          color: "#ffa2a7",
        },
      });
    });
    expect(warnSpy).toHaveBeenCalled();
  } finally {
    warnSpy.mockRestore();
  }
  const installedBHtml = await renderToString(createSSRApp(UninstalledLeakApp).use(UI));
  expect(installedBHtml).not.toContain("j3-platform-mark--masked");

  registerMarks({
    "top-level-only-client": {
      svg: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/></svg>',
      color: "#ffa2a7",
    },
  });
  const TopLevelLeakApp = defineComponent({ render: () => h(J3PlatformMark, { platform: "top-level-only-client" }) });
  expect(await renderToString(createSSRApp(TopLevelLeakApp).use(UI))).not.toContain("j3-platform-mark--masked");
  expect(await renderToString(createSSRApp(TopLevelLeakApp))).not.toContain("j3-platform-mark--masked");

  // Nested uninstalled appB.runWithContext inside appA.setup() must NOT leak into appA.
  const nestedWarnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    const outerApp = createSSRApp(
      defineComponent({
        setup() {
          const innerUninstalled = createSSRApp({ render: () => null });
          innerUninstalled.runWithContext(() => {
            registerMarks({
              "nested-leak-brand": {
                svg: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/></svg>',
                color: "#ffa2a7",
              },
            });
          });
          return () => h(J3PlatformMark, { platform: "nested-leak-brand" });
        },
      }),
    );
    const outerHtml = await renderToString(outerApp);
    expect(outerHtml).not.toContain("j3-platform-mark--masked");
    expect(nestedWarnSpy).toHaveBeenCalled();
  } finally {
    nestedWarnSpy.mockRestore();
  }
});

it("J3PlatformMark updates reactively on first late registerMarks(entries, app) and later sibling setup without UI.install", async () => {
  const host1 = document.createElement("div");
  const lateApp = createApp(() => h(J3PlatformMark, { platform: "late-app-brand" }));
  lateApp.mount(host1);
  expect(host1.querySelector(".j3-platform-mark--masked")).toBeNull();
  registerMarks(
    {
      "late-app-brand": {
        svg: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/></svg>',
        color: "#ffa2a7",
      },
    },
    lateApp,
  );
  await nextTick();
  expect(host1.querySelector(".j3-platform-mark--masked")).not.toBeNull();
  lateApp.unmount();

  const showRegistrar = ref(false);
  const Registrar = defineComponent({
    setup() {
      registerMarks({
        "sibling-setup-brand": {
          svg: '<svg viewBox="0 0 16 16"><rect width="16" height="16"/></svg>',
          color: "#07c160",
        },
      });
      return () => h("span");
    },
  });
  const host2 = document.createElement("div");
  const siblingApp = createApp(() => h("div", [
    h(J3PlatformMark, { platform: "sibling-setup-brand" }),
    showRegistrar.value ? h(Registrar) : null,
  ]));
  siblingApp.mount(host2);
  expect(host2.querySelector(".j3-platform-mark--masked")).toBeNull();
  showRegistrar.value = true;
  await nextTick();
  expect(host2.querySelector(".j3-platform-mark--masked")).not.toBeNull();
  siblingApp.unmount();
});
