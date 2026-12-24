import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, {
  J3CodeEditor,
  J3EditorSearch,
  J3Provider,
  type J3CodeEditorMarkers,
  type J3EditorSearchMode,
} from "../src/index";
import { registerCodeHighlighter } from "../src/primitives/code-registry";
import { setDiffHighlighter } from "../src/primitives/diff";
import {
  findEditorMatches,
  isSafeEditorRegex,
  mapNormalizedRangesToRaw,
  normalizeEditorNewlines,
  replaceAllEditorRanges,
  replaceEditorRange,
  sliceLeadingTokens,
} from "../src/metadata/code-editor";
import { compileEditorRegex, executeEditorRegex, executeEditorRegexWithStatus, runEditorRegexAsync, searchEditorMatches } from "../src/metadata/code-editor";
import { formatSearchCount } from "../src/metadata/editor-search";

afterEach(() => {
  setDiffHighlighter(null);
});

const flushAsync = async () => {
  for (let i = 0; i < 6; i += 1) await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 0));
};

describe("J3EditorSearch", () => {
  it("labels a phone keyboard's Enter key search in Find and done in Replace", async () => {
    const wrapper = mount(J3EditorSearch, { props: { modelValue: "radius", count: 2, index: 0 } });
    await wrapper.get("button.j3-editor-search-toggle").trigger("click");
    expect(wrapper.findAll("input").map(input => input.attributes("enterkeyhint"))).toEqual(["search", "done"]);
  });

  it("renders Matches found and Zero matches inventory states with live count, mode toggles and disabled controls", async () => {
    const found = mount(J3EditorSearch, {
      props: { modelValue: "radius", count: 12, index: 2, modes: ["Aa"] },
    });

    expect(found.attributes("data-j3-cmp")).toBe("J3EditorSearch");
    expect(found.attributes("data-j3-selectable")).toBe("false");
    expect(found.classes()).not.toContain("j3-editor-search--empty");
    expect(found.classes()).not.toContain("j3-editor-search--open");

    const count = found.find(".j3-editor-search-count");
    expect(count.attributes("aria-live")).toBe("polite");
    expect(count.text()).toBe("3 of 12");
    expect(count.classes()).not.toContain("j3-editor-search-count--none");

    const modeButtons = found.findAll(".j3-editor-search-mode");
    expect(modeButtons.map((b) => b.text())).toEqual(["Aa", "ab", ".*"]);
    expect(modeButtons[0].attributes("aria-pressed")).toBe("true");
    expect(modeButtons[1].attributes("aria-pressed")).toBe("false");
    expect(modeButtons[2].attributes("aria-pressed")).toBe("false");

    const prev = found.find('button[aria-label="Previous match"]');
    const next = found.find('button[aria-label="Next match"]');
    expect(prev.attributes("disabled")).toBeUndefined();
    expect(next.attributes("disabled")).toBeUndefined();

    const zero = mount(J3EditorSearch, {
      props: { modelValue: "nothing", count: 0, index: 0, modes: [] },
    });
    expect(zero.classes()).toContain("j3-editor-search--empty");
    const zeroCount = zero.find(".j3-editor-search-count");
    expect(zeroCount.text()).toBe("No results");
    expect(zeroCount.classes()).toContain("j3-editor-search-count--none");
    expect(zero.find('button[aria-label="Previous match"]').attributes("disabled")).toBeDefined();
    expect(zero.find('button[aria-label="Next match"]').attributes("disabled")).toBeDefined();

    // Empty query with zero count shows "0 of 0", not danger "No results".
    const empty = mount(J3EditorSearch, {
      props: { modelValue: "", count: 0, index: 0 },
    });
    expect(empty.classes()).not.toContain("j3-editor-search--empty");
    expect(empty.find(".j3-editor-search-count").text()).toBe("0 of 0");
  });

  it("toggles replace row with aria-expanded and aria-controls, emits replace events, and disables replace at count 0", async () => {
    const wrapper = mount(J3EditorSearch, {
      props: { modelValue: "radius", count: 4, index: 0, replaceText: "border-radius" },
    });

    const toggle = wrapper.find("button.j3-editor-search-toggle");
    expect(toggle.text()).toBe("▶");
    expect(toggle.attributes("aria-expanded")).toBe("false");
    expect(toggle.attributes("aria-controls")).toBeUndefined();
    expect(wrapper.find(".j3-editor-search-replace-row").exists()).toBe(false);

    await toggle.trigger("click");
    expect(toggle.text()).toBe("▼");
    expect(toggle.attributes("aria-expanded")).toBe("true");
    const row = wrapper.find(".j3-editor-search-replace-row");
    expect(row.exists()).toBe(true);
    expect(toggle.attributes("aria-controls")).toBe(row.attributes("id"));
    expect(wrapper.emitted("update:replaceOpen")).toEqual([[true]]);

    const replaceInput = row.find("input");
    await replaceInput.setValue("corner-radius");
    expect(wrapper.emitted("update:replaceText")).toEqual([["corner-radius"]]);

    const actions = row.findAll("button.j3-editor-search-action");
    expect(actions.map((b) => b.text())).toEqual(["Replace", "All"]);
    await actions[0].trigger("click");
    await actions[1].trigger("click");
    expect(wrapper.emitted("replace")).toEqual([["corner-radius"]]);
    expect(wrapper.emitted("replace-all")).toEqual([["corner-radius"]]);

    // When count drops to 0, Replace and All become disabled.
    await wrapper.setProps({ count: 0 });
    expect(actions[0].attributes("disabled")).toBeDefined();
    expect(actions[1].attributes("disabled")).toBeDefined();

    // Readonly mode disables Replace and All, makes Replace input readonly, and blocks Enter replace while keeping Find active.
    await wrapper.setProps({ count: 4, readonly: true });
    expect(replaceInput.attributes("readonly")).toBeDefined();
    expect(actions[0].attributes("disabled")).toBeDefined();
    expect(actions[1].attributes("disabled")).toBeDefined();
    expect(wrapper.find('button[aria-label="Next match"]').attributes("disabled")).toBeUndefined();
    const replaceBefore = wrapper.emitted("replace")?.length ?? 0;
    await replaceInput.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("replace")?.length ?? 0).toBe(replaceBefore);
  });

  it("handles keyboard journeys (Enter, Shift+Enter, Escape) and emits option toggles", async () => {
    const wrapper = mount(J3EditorSearch, {
      props: { modelValue: "val", count: 3, index: 1, modes: ["Aa"], replaceOpen: true, replaceText: "next" },
    });

    const inputs = wrapper.findAll("input");
    const findInput = inputs[0];
    const replaceInput = inputs[1];

    await findInput.trigger("keydown", { key: "Enter" });
    await findInput.trigger("keydown", { key: "Enter", shiftKey: true });
    await findInput.trigger("keydown", { key: "Escape" });
    expect(wrapper.emitted("next")).toHaveLength(1);
    expect(wrapper.emitted("previous")).toHaveLength(1);
    expect(wrapper.emitted("close")).toHaveLength(1);

    await replaceInput.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("replace")).toEqual([["next"]]);

    // Toggling modes emits updated mode array.
    const wholeWord = wrapper.find('button[aria-label="Whole words"]');
    await wholeWord.trigger("click");
    const regex = wrapper.find('button[aria-label="Regular expression"]');
    await regex.trigger("click");
    const matchCase = wrapper.find('button[aria-label="Match case"]');
    await matchCase.trigger("click");
    expect(wrapper.emitted("options")).toEqual([
      [["Aa", "ab"]],
      [["Aa", "ab", ".*"]],
      [["ab", ".*"]],
    ]);

    await wrapper.find('button[aria-label="Close search"]').trigger("click");
    expect(wrapper.emitted("close")).toHaveLength(2);
  });

  it("forwards selectable prop and renders SSR HTML deterministically", async () => {
    const selectableOn = mount(J3EditorSearch, {
      props: { modelValue: "radius", count: 2, index: 0, selectable: true },
    });
    expect(selectableOn.attributes("data-j3-selectable")).toBe("true");
    // Chrome buttons remain non-selectable.
    expect(selectableOn.find("button.j3-editor-search-mode").attributes("data-j3-selectable")).toBe("false");

    const html = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () =>
          h(J3EditorSearch, { modelValue: "radius", count: 12, index: 2, modes: ["Aa"], replaceOpen: true, replaceText: "border-radius" }),
        ),
      ).use(UI),
    );
    expect(html).toContain('data-j3-cmp="J3EditorSearch"');
    expect(html).toContain("3 of 12");
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain("Replace");
  });
});

describe("J3CodeEditor", () => {
  it("renders Editable and Read-only inventory states with markers, fold marks, active line, indent guides and toolbar slot", () => {
    const sample = [
      "export function clamp(n: number) {",
      "  const val = Math.max(0, n);",
      "  if (val < 0) return 0;",
      "  return unknownSym;",
      "  // info note",
      "}",
    ].join("\n");
    const markers: J3CodeEditorMarkers = { 3: "warning", 4: "error", 5: "info" };

    const editable = mount(J3CodeEditor, {
      props: { modelValue: sample, language: "ts", label: "clamp.ts", rows: 6, activeLine: 2, markers },
      slots: { toolbar: () => h("span", { class: "custom-tool" }, "TS") },
    });

    expect(editable.attributes("data-j3-cmp")).toBe("J3CodeEditor");
    expect(editable.attributes("data-j3-selectable")).toBe("true");
    expect(editable.classes()).not.toContain("j3-code-editor--readonly");
    expect(editable.find(".j3-code-editor-label").text()).toBe("clamp.ts");
    expect(editable.find(".j3-code-editor-readonly").exists()).toBe(false);
    expect(editable.find(".custom-tool").text()).toBe("TS");
    expect(editable.find("button.j3-code-editor-find-btn").attributes("data-j3-selectable")).toBe("false");
    expect(editable.find(".j3-copy-button").attributes("data-j3-selectable")).toBe("false");

    const paint = editable.find(".j3-code-editor-paint");
    expect(paint.attributes("aria-hidden")).toBe("true");
    const rows = paint.findAll(".j3-code-editor-row");
    expect(rows).toHaveLength(6);

    // Line 1 opens a block with '{' -> fold mark '▾'.
    expect(rows[0].find(".j3-code-editor-gutter-mark").text()).toBe("▾");
    // Line 2 is active and has 2-space indent guide.
    expect(rows[1].classes()).toContain("j3-code-editor-row--active");
    expect(rows[1].find(".j3-code-editor-indent").attributes("data-dots")).toBe("··");
    // Line 3 warning, line 4 error, line 5 info.
    expect(rows[2].classes()).toContain("j3-code-editor-row--warning");
    expect(rows[2].find(".j3-code-editor-gutter-mark").text()).toBe("!");
    expect(rows[3].classes()).toContain("j3-code-editor-row--error");
    expect(rows[3].find(".j3-code-editor-gutter-mark").text()).toBe("×");
    expect(rows[4].classes()).toContain("j3-code-editor-row--info");
    expect(rows[4].find(".j3-code-editor-gutter-mark").text()).toBe("i");

    const ta = editable.find("textarea.j3-code-editor-input");
    expect(ta.attributes("spellcheck")).toBe("false");
    expect(ta.attributes("aria-label")).toBe("clamp.ts");
    expect(ta.attributes("readonly")).toBeUndefined();

    // Read-only state shows lock tag and sets native readonly.
    const readonly = mount(J3CodeEditor, {
      props: { modelValue: "// read-only view\nconst x = 42;", language: "js", label: "Source", rows: 2, readonly: true },
    });
    expect(readonly.classes()).toContain("j3-code-editor--readonly");
    expect(readonly.find(".j3-code-editor-readonly").text()).toContain("Read-only");
    expect(readonly.find("textarea.j3-code-editor-input").attributes("readonly")).toBeDefined();
    editable.unmount();
    readonly.unmount();
  });

  it("emits update:modelValue on input and save on Ctrl/Cmd+S, and tracks caret active line", async () => {
    const wrapper = mount(J3CodeEditor, {
      props: { modelValue: "line 1\nline 2", label: "notes.ts", activeLine: 1 },
    });

    const ta = wrapper.find("textarea.j3-code-editor-input");
    const preventDefault = vi.fn();
    await ta.trigger("keydown", { key: "s", ctrlKey: true, preventDefault });
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted("save")).toEqual([["line 1\nline 2"]]);

    const preventMeta = vi.fn();
    await ta.trigger("keydown", { key: "S", metaKey: true, preventDefault: preventMeta });
    expect(preventMeta).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted("save")).toHaveLength(2);

    // Caret moving to line 2 shifts active row from line 1 to line 2.
    const el = ta.element as HTMLTextAreaElement;
    el.selectionStart = 8;
    await ta.trigger("keyup");
    const rows = wrapper.findAll(".j3-code-editor-row");
    expect(rows[0].classes()).not.toContain("j3-code-editor-row--active");
    expect(rows[1].classes()).toContain("j3-code-editor-row--active");

    await ta.setValue("line 1\nline 2 edited");
    expect(wrapper.emitted("update:modelValue")).toEqual([["line 1\nline 2 edited"]]);
  });

  it("integrates J3EditorSearch for find, selection jump, mode switches, regex safety, and replace / replace-all", async () => {
    const wrapper = mount(J3CodeEditor, {
      props: { modelValue: "const foo = 1;\nconst Foo = foo + 2;\nconst foobar = 3;", label: "calc.ts" },
    });

    expect(wrapper.findComponent(J3EditorSearch).exists()).toBe(false);
    await wrapper.find("button.j3-code-editor-find-btn").trigger("click");
    const search = wrapper.findComponent(J3EditorSearch);
    expect(search.exists()).toBe(true);

    // Case-insensitive search finds 4 matches ("foo", "Foo", "foo", "foo" in "foobar").
    await search.find("input").setValue("foo");
    expect(search.find(".j3-editor-search-count").text()).toBe("1 of 4");

    // Match case ("Aa") narrows to 3 matches.
    await search.find('button[aria-label="Match case"]').trigger("click");
    expect(search.find(".j3-editor-search-count").text()).toBe("1 of 3");

    // Whole words ("ab") narrows to 2 matches.
    await search.find('button[aria-label="Whole words"]').trigger("click");
    expect(search.find(".j3-editor-search-count").text()).toBe("1 of 2");

    // Next jump selects the second match in the textarea.
    const ta = wrapper.find("textarea.j3-code-editor-input").element as HTMLTextAreaElement;
    const setSel = vi.spyOn(ta, "setSelectionRange");
    await search.find('button[aria-label="Next match"]').trigger("click");
    expect(search.find(".j3-editor-search-count").text()).toBe("2 of 2");
    expect(setSel).toHaveBeenCalledWith(27, 30);

    // Regex mode with invalid pattern never throws and shows "No results".
    await search.find('button[aria-label="Regular expression"]').trigger("click");
    await search.find("input").setValue("[unclosed");
    expect(search.find(".j3-editor-search-count").text()).toBe("No results");

    // Valid regex + replace single match and replace-all.
    await search.find("input").setValue("foo");
    await search.find("button.j3-editor-search-toggle").trigger("click");
    const replaceInput = search.find(".j3-editor-search-replace-row input");
    await replaceInput.setValue("bar");
    await search.findAll("button.j3-editor-search-action")[0].trigger("click");
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual([
      "const bar = 1;\nconst Foo = foo + 2;\nconst foobar = 3;",
    ]);

    await search.findAll("button.j3-editor-search-action")[1].trigger("click");
    expect(wrapper.emitted("update:modelValue")?.[1]).toEqual([
      "const bar = 1;\nconst Foo = bar + 2;\nconst foobar = 3;",
    ]);

    // Read-only editor passes readonly to search (disables Replace/All and blocks mutations).
    await wrapper.setProps({ readonly: true });
    expect(search.find(".j3-editor-search-replace-row input").attributes("readonly")).toBeDefined();
    expect(search.find("button.j3-editor-search-replace").attributes("disabled")).toBeDefined();
    expect(search.find("button.j3-editor-search-replace-all").attributes("disabled")).toBeDefined();
    const emittedBefore = wrapper.emitted("update:modelValue")?.length ?? 0;
    await search.findAll("button.j3-editor-search-action")[0].trigger("click");
    await search.findAll("button.j3-editor-search-action")[1].trigger("click");
    expect(wrapper.emitted("update:modelValue")?.length ?? 0).toBe(emittedBefore);

    // Escape closes the search bar.
    await search.find("input").trigger("keydown", { key: "Escape" });
    expect(wrapper.findComponent(J3EditorSearch).exists()).toBe(false);
  });

  it("restores focus when inline search closes, aligns CRLF offsets with textarea, handles >10k matches, and guards against ReDoS", async () => {
    // 1. Focus restoration on Escape and Close button (textarea when enabled, Find button when disabled).
    const host = document.createElement("div");
    document.body.appendChild(host);
    const enabled = mount(J3CodeEditor, {
      attachTo: host,
      props: { modelValue: "alpha\nbeta", label: "focus.ts" },
    });
    await enabled.find("button.j3-code-editor-find-btn").trigger("click");
    const searchInput = enabled.find('[data-j3-cmp="J3EditorSearch"] input');
    (searchInput.element as HTMLInputElement).focus();
    await searchInput.trigger("keydown", { key: "Escape" });
    await flushAsync();
    expect(document.activeElement).toBe(enabled.find("textarea.j3-code-editor-input").element);

    await enabled.find("button.j3-code-editor-find-btn").trigger("click");
    await enabled.find("button.j3-editor-search-close").trigger("click");
    await flushAsync();
    expect(document.activeElement).toBe(enabled.find("textarea.j3-code-editor-input").element);
    enabled.unmount();

    const disabled = mount(J3CodeEditor, {
      attachTo: host,
      props: { modelValue: "alpha\nbeta", label: "locked.ts", disabled: true },
    });
    await disabled.find("button.j3-code-editor-find-btn").trigger("click");
    const disSearch = disabled.findComponent(J3EditorSearch);
    await disSearch.find("button.j3-editor-search-toggle").trigger("click");
    expect(disSearch.find("button.j3-editor-search-replace").attributes("disabled")).toBeDefined();
    expect(disSearch.find("button.j3-editor-search-replace-all").attributes("disabled")).toBeDefined();
    await disSearch.find("input").trigger("keydown", { key: "Escape" });
    await flushAsync();
    expect(document.activeElement).toBe(disabled.find("button.j3-code-editor-find-btn").element);
    disabled.unmount();
    host.remove();

    // 2. CRLF offsets match native textarea's LF-normalised selection space while replacements preserve CRLF.
    const crlf = "const a = 1;\r\nconst foo = 2;\r\nconst foo = 3;";
    expect(normalizeEditorNewlines(crlf)).toBe("const a = 1;\nconst foo = 2;\nconst foo = 3;");
    const crlfWrap = mount(J3CodeEditor, { props: { modelValue: crlf, label: "win.ts" } });
    await crlfWrap.find("button.j3-code-editor-find-btn").trigger("click");
    const crlfSearch = crlfWrap.findComponent(J3EditorSearch);
    await crlfSearch.find("input").setValue("foo");
    expect(crlfSearch.find(".j3-editor-search-count").text()).toBe("1 of 2");
    const crlfTa = crlfWrap.find("textarea.j3-code-editor-input").element as HTMLTextAreaElement;
    const setSel = vi.spyOn(crlfTa, "setSelectionRange");
    await crlfSearch.find('button[aria-label="Next match"]').trigger("click");
    // In LF-normalised textarea space, second "foo" starts at 34 ("const a = 1;\nconst foo = 2;\nconst ".length === 34).
    expect(setSel).toHaveBeenCalledWith(34, 37);
    await crlfSearch.find("button.j3-editor-search-toggle").trigger("click");
    await crlfSearch.find(".j3-editor-search-replace-row input").setValue("bar");
    await crlfSearch.find("button.j3-editor-search-replace").trigger("click");
    expect(crlfWrap.emitted("update:modelValue")?.[0]).toEqual(["const a = 1;\r\nconst foo = 2;\r\nconst bar = 3;"]);
    await crlfSearch.find("button.j3-editor-search-replace-all").trigger("click");
    expect(crlfWrap.emitted("update:modelValue")?.[1]).toEqual(["const a = 1;\r\nconst bar = 2;\r\nconst bar = 3;"]);
    expect(mapNormalizedRangesToRaw(crlf, [[19, 3], [34, 3]])).toEqual([[20, 3], [36, 3]]);
    crlfWrap.unmount();

    // 3. >10,000 matches are counted and replaced completely without silent truncation.
    const big = "a".repeat(10_005);
    const bigMatches = findEditorMatches(big, "a", []);
    expect(bigMatches).toHaveLength(10_005);
    expect(replaceAllEditorRanges(big, bigMatches, "b")).toBe("b".repeat(10_005));

    // 4. Unicode case-insensitive literal search preserves exact UTF-16 offsets and full Unicode case folding (a3.2, a4.1).
    const unicodeSource = "İx x";
    const unicodeMatches = findEditorMatches(unicodeSource, "x", []);
    expect(unicodeMatches).toEqual([[1, 1], [3, 1]]);
    expect(replaceAllEditorRanges(unicodeSource, unicodeMatches, "Y")).toBe("İY Y");
    // Kelvin sign (K U+212A) matches 'k', and astral Deseret (𐐀 U+10400) matches lowercase '𐐨' with 2-code-unit UTF-16 range.
    expect(findEditorMatches("K", "k", [])).toEqual([[0, 1]]);
    expect(findEditorMatches("aKb", "k", [])).toEqual([[1, 1]]);
    expect(findEditorMatches("𐐀", "𐐨", [])).toEqual([[0, 2]]);
    expect(findEditorMatches("x𐐀y", "𐐨", [])).toEqual([[1, 2]]);
    expect(replaceAllEditorRanges("x𐐀y", findEditorMatches("x𐐀y", "𐐨", []), "Z")).toBe("xZy");

    // 5. Bounded Pike VM regex engine preserves lazy/alternation priority, escapes, syntax validation, O(1) classes, and incomplete status (a3.3, a4.2..a4.5).
    const evil = "a".repeat(35) + "!";
    const startMs = performance.now();
    for (const tricky of ["(a+)+$", "(a*)*b", "(a|aa)+$", "(\\w+)+$", "((a+))+b", "(a{1,5})+b", ".*.*.*b$", "([a-z]+)*$", "(\\w+|\\d+)+$"]) {
      expect(findEditorMatches(evil, tricky, [".*"]), tricky).toEqual([]);
    }
    expect(findEditorMatches(evil, ".*.*.*!$", [".*"])).toEqual([[0, 36]]);
    // Classic optional-quantifier ReDoS pattern completes in linear time and finds the exact match.
    expect(findEditorMatches("a".repeat(30), "(a?){30}a{30}", [".*"])).toEqual([[0, 30]]);
    expect(performance.now() - startMs).toBeLessThan(200);

    // Lazy quantifiers and left-to-right alternation priority (a4.2).
    const lazyMatches = findEditorMatches("aa aa", "a+?", [".*"]);
    expect(lazyMatches).toEqual([[0, 1], [1, 1], [3, 1], [4, 1]]);
    expect(replaceAllEditorRanges("aa aa", lazyMatches, "Y")).toBe("YY YY");
    expect(findEditorMatches("foobar", "foo|foobar", [".*"])).toEqual([[0, 3]]);
    expect(findEditorMatches("foobar", "foobar|foo", [".*"])).toEqual([[0, 6]]);
    expect(findEditorMatches("aaa", "a{1,3}?", [".*"])).toEqual([[0, 1], [1, 1], [2, 1]]);

    // Analyst A118: native JS RegExp(pattern, Aa ? "g" : "gi") semantics (no u flag); invalid syntax and runaway backrefs fail safely.
    expect(findEditorMatches("! x21", "\\x21", [".*"])).toEqual([[0, 1]]);
    expect(findEditorMatches("a\u2003b", "a\\sb", [".*"])).toEqual([[0, 3]]);
    expect(findEditorMatches("!", "\\u0021", [".*"])).toEqual([[0, 1]]);
    for (const bad of ["(\\w+)\\1+", "a{1}{2}", "(", "[unclosed", "a{3,2}"]) {
      expect(isSafeEditorRegex(bad), bad).toBe(false);
      expect(findEditorMatches("aa ab a{2} q xZZ !", bad, [".*"])).toEqual([]);
    }

    // Bounded O(1) character-class matching work (a4.4): wide class runs natively and stays fast; Pike VM step budget holds too.
    const wideClass = compileEditorRegex("[\\u0000-\\u007f]+", true, false)!;
    expect(wideClass).not.toBeNull();
    const wideStart = performance.now();
    const wideRes = executeEditorRegexWithStatus("x".repeat(2000), wideClass, 400);
    expect(performance.now() - wideStart).toBeLessThan(50);
    expect(wideRes.incomplete).toBe(true);
    expect(searchEditorMatches("x".repeat(5), "[\\u0000-\\uffff]+", [".*"])).toEqual({ matches: [[0, 5]], incomplete: false });
    // Oversized character classes (>64 items) are rejected by the Pike VM compiler when hazardous.
    expect(compileEditorRegex(`[${"a".repeat(70)}]`, false, false)).toBeNull();

    // Literal-prefix skipping finds matches past 500,000 code units; genuine budget exhaustion reports incomplete rather than "No results" (a4.5).
    const longDoc = "a".repeat(500_000) + "end";
    const endRes = searchEditorMatches(longDoc, "end", [".*"]);
    expect(endRes).toEqual({ matches: [[500_000, 3]], incomplete: false });
    const budgeted = compileEditorRegex("a+", false, false)!;
    expect(executeEditorRegexWithStatus("aaa" + "b".repeat(500) + "aaa", budgeted, 50)).toEqual({
      matches: [[0, 3]],
      incomplete: true,
    });
    expect(executeEditorRegex("b".repeat(500) + "aaa", budgeted, 50)).toEqual([]);
    expect(formatSearchCount("a+", 0, 0, true)).toEqual({ none: false, total: 0, text: "Search limit reached" });
    expect(formatSearchCount("a+", 3, 0, true)).toEqual({ none: false, total: 3, text: "1 of 3+" });
    const incBar = mount(J3EditorSearch, { props: { modelValue: "a+", count: 0, index: 0, incomplete: true } });
    expect(incBar.classes()).not.toContain("j3-editor-search--empty");
    expect(incBar.find(".j3-editor-search-count").text()).toBe("Search limit reached");
    incBar.unmount();

    for (const good of ["foo", "const\\s+\\w+", "a*", "\\b\\d{2,4}\\b", "(foo|bar)", "https?://\\S+"]) {
      expect(isSafeEditorRegex(good), good).toBe(true);
    }
    expect(findEditorMatches("const x = 42; const y = 7;", "const\\s+\\w+", [".*"])).toEqual([[0, 7], [14, 7]]);
    expect(findEditorMatches("foo bar baz", "(foo|baz)", [".*"])).toEqual([[0, 3], [8, 3]]);
  });

  it("highlights lazily via code-registry while preserving indent guides, skips plain languages, and clears stale tokens", async () => {
    const calls: Array<{ code: string; lang?: string }> = [];
    registerCodeHighlighter(async (code, lang) => {
      calls.push({ code, lang });
      return {
        lang: lang ?? "text",
        fallback: false,
        html: '<pre class="shiki"><code><span class="line"><span style="color:var(--j3-code-token-comment);font-style:italic">  // note</span></span>\n<span class="line"><span style="color:var(--j3-code-token-keyword)">  const</span><span style="color:var(--j3-code-foreground)"> x = </span><span style="color:var(--j3-code-token-constant)">42</span></span></code></pre>',
      };
    });

    const wrapper = mount(J3CodeEditor, {
      props: { modelValue: "  // note\n  const x = 42", language: "ts", label: "x.ts" },
    });

    // Synchronous initial render is plain text with indent guide intact.
    expect(wrapper.find(".j3-code-editor-indent").attributes("data-dots")).toBe("··");
    expect(wrapper.findAll(".j3-code-editor-code-text")[1].text()).toBe("const x = 42");

    await vi.waitFor(() => {
      expect(wrapper.findAll(".j3-code-editor-code-text span[style]").length).toBeGreaterThan(0);
    }, { timeout: 2000 });
    expect(calls).toEqual([{ code: "  // note\n  const x = 42", lang: "ts" }]);
    // Leading 2 spaces stripped from the first token so indent-guide + tokens align 1:1.
    expect(wrapper.findAll(".j3-code-editor-indent")[0].attributes("data-dots")).toBe("··");
    expect(wrapper.findAll(".j3-code-editor-code-text")[0].text()).toBe("// note");
    const commentStyle = wrapper.findAll(".j3-code-editor-code-text")[0].find("span[style]").attributes("style");
    expect(commentStyle).toContain("--j3-code-token-comment");
    expect(commentStyle).toContain("italic");
    expect(wrapper.findAll(".j3-code-editor-code-text")[1].text()).toBe("const x = 42");
    expect(wrapper.findAll(".j3-code-editor-code-text")[1].findAll("span[style]")[0].attributes("style")).toContain("--j3-code-token-keyword");

    // Plain language skips highlighter calls.
    wrapper.unmount();
    const plainLoader = vi.fn(async () => null);
    setDiffHighlighter(plainLoader);
    const plain = mount(J3CodeEditor, { props: { modelValue: "hello", language: "text", label: "notes.txt" } });
    await flushAsync();
    expect(plainLoader).not.toHaveBeenCalled();
    plain.unmount();

    // Pure helpers handle edge cases cleanly.
    expect(findEditorMatches("aaa", "a*", [".*"] as J3EditorSearchMode[])).toEqual([[0, 3]]);
    expect(findEditorMatches("hello", "(", [".*"] as J3EditorSearchMode[])).toEqual([]);
    expect(replaceEditorRange("abc", [1, 1], "X")).toBe("aXc");
    expect(replaceAllEditorRanges("a1b1c", [[1, 1], [3, 1]], "$&")).toBe("a$&b$&c");
    expect(sliceLeadingTokens([{ text: "  " }, { text: "const", style: "var(--j3-code-token-keyword)" }], "  const", 2)).toEqual([
      { text: "const", style: "var(--j3-code-token-keyword)" },
    ]);
  });

  it("renders SSR HTML deterministically and excludes shiki from the built main bundle", async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () =>
          h(J3CodeEditor, {
            modelValue: "export const n = 1;\n  return n;",
            language: "ts",
            label: "ssr.ts",
            readonly: true,
            activeLine: 2,
            markers: { 2: "error" },
          }),
        ),
      ).use(UI),
    );
    expect(html).toContain('data-j3-cmp="J3CodeEditor"');
    expect(html).toContain("Read-only");
    expect(html).toContain('data-dots="··"');
    expect(html).toContain("j3-code-editor-row--error");
    expect(html).toContain("j3-code-editor-row--active");

    const distIndex = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist/index.js");
    const distWorker = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist/regex-worker.js");
    if (existsSync(distIndex)) {
      const bundle = readFileSync(distIndex, "utf8");
      // The package ships one module per source file (#556), so the worker URL sits in the editor's own module.
      const editorModule = readFileSync(path.join(path.dirname(distIndex), "metadata/code-editor.js"), "utf8");
      expect(existsSync(distWorker)).toBe(true);
      expect(editorModule).toContain('new Worker(new URL("../regex-worker.js", import.meta.url), { type: "module" })');
      for (const code of [bundle, editorModule]) {
        expect(code).not.toMatch(/shiki/i);
        expect(code).not.toContain("data:video/mp2t");
      }
    }
  });

  it("enforces C5 and C6 CSS rules (zero literal colours, zero motion-reduce token vars, D-061 rem text sizes with only the A80 20 px floor)", () => {
    const stylesIndex = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src/styles/index.css");
    const indexCss = readFileSync(stylesIndex, "utf8");
    const start = indexCss.indexOf("/* C5 components (C5 coordinator):");
    expect(start).toBeGreaterThan(-1);
    const imports = [...indexCss.slice(start).matchAll(/@import\s+"([^"]+)";/g)].map((m) => m[1]);
    expect(imports.length).toBeGreaterThanOrEqual(6);
    const combined = imports
      .map((rel) => readFileSync(path.resolve(path.dirname(stylesIndex), rel), "utf8"))
      .join("\n")
      .replace(/\/\*[\s\S]*?\*\//g, "");

    expect(combined).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/i);
    // Check all reduced-motion blocks (both :where(.j3-provider[data-j3-motion="reduce"]) and bare [data-j3-motion="reduce"], a4.6).
    for (const match of combined.matchAll(/\[data-j3-motion="reduce"\][^{]*\{([^}]*)\}/g)) {
      expect(match[1]).not.toContain("var(--");
    }
    const textProps = [...combined.matchAll(/(?:^|[;{\s])(font|font-size|line-height):\s*([^;]+);/g)].map(
      (m) => `${m[1]}: ${m[2].trim()}`,
    );
    const pxEntries = textProps.filter((entry) => /\dpx/.test(entry));
    // Analyst A80 allows exactly the two 20 px minimum line-height floors on J3CodeEditor (textarea + wrapped paint).
    expect(pxEntries).toEqual([
      "line-height: max(20px, calc(1.538462rem * 0.8125))",
      "line-height: max(20px, calc(1.538462rem * 0.8125))",
    ]);
  });

  it("resolves a5–a11 native non-u regex semantics, same-origin worker fallback, Find reveal, and Find focus regressions", async () => {
    // a5.1: partial prefix inside nested concat finds exact match.
    expect(searchEditorMatches("acb", "(?:a.)b", [".*"])).toEqual({ matches: [[0, 3]], incomplete: false });

    // a5.2 & a6.2: winning empty match prunes lower-priority branch; 2-layer non-empty repeats match ECMAScript semantics.
    expect(searchEditorMatches("b", "a*?|b", [".*"])).toEqual({ matches: [], incomplete: false });
    const rep = searchEditorMatches("bbb", "(?:a?|b){1,3}", [".*"]);
    expect(rep).toEqual({ matches: [[0, 2], [2, 1]], incomplete: false });
    expect(replaceAllEditorRanges("bbb", rep.matches, "Y")).toBe("YY");
    expect(searchEditorMatches("bbb", "(?:a?|b){1,3}?", [".*"])).toEqual({ matches: [], incomplete: false });
    expect(searchEditorMatches("bbb", "(?:a?|b)*", [".*"])).toEqual({ matches: [[0, 3]], incomplete: false });
    expect(searchEditorMatches("bbb", "(?:a?|b)+", [".*"])).toEqual({ matches: [[0, 3]], incomplete: false });
    expect(searchEditorMatches("ab", "(?:a?b?){1,3}", [".*"])).toEqual({ matches: [[0, 2]], incomplete: false });
    expect(searchEditorMatches("ba", "(?:\\ba?)*", [".*"])).toEqual({ matches: [], incomplete: false });
    expect(searchEditorMatches("aa", "(?:a??a?)?", [".*"])).toEqual({ matches: [[0, 1], [1, 1]], incomplete: false });
    expect(searchEditorMatches("a", "(?:(?:a?){2})*", [".*"])).toEqual({ matches: [[0, 1]], incomplete: false });

    // Standard ASCII empty classes [] and [^] plus leading/trailing hyphen classes.
    expect(searchEditorMatches("a\nb", "[^]", [".*"])).toEqual({ matches: [[0, 1], [1, 1], [2, 1]], incomplete: false });
    expect(searchEditorMatches("abc", "[]", [".*"])).toEqual({ matches: [], incomplete: false });
    expect(searchEditorMatches("0-9a", "[\\d-]", [".*"])).toEqual({ matches: [[0, 1], [1, 1], [2, 1]], incomplete: false });
    expect(searchEditorMatches("0-9a", "[-\\d]", [".*"])).toEqual({ matches: [[0, 1], [1, 1], [2, 1]], incomplete: false });

    // Analyst A118: native JS RegExp(pattern, Aa ? "g" : "gi") (no u flag) for /é+/, \u00e9, Annex-B [\w-.] / [\d--/],
    // astral literals (😀), mixed [\d--/]\u{61}, and non-u case folding across literals, classes, and \b boundaries.
    expect(searchEditorMatches("café ÉÉ", "é+", [".*"])).toEqual({ matches: [[3, 1], [5, 2]], incomplete: false });
    expect(searchEditorMatches("café ÉÉ", "é+", ["Aa", ".*"])).toEqual({ matches: [[3, 1]], incomplete: false });
    expect(searchEditorMatches("café", "\\u00e9", [".*"])).toEqual({ matches: [[3, 1]], incomplete: false });
    expect(searchEditorMatches("a-b.c!", "[\\w-.]", [".*"])).toEqual({
      matches: [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1]],
      incomplete: false,
    });
    expect(searchEditorMatches("0-./", "[\\d--/]", [".*"])).toEqual({ matches: [[0, 1], [1, 1], [3, 1]], incomplete: false });
    expect(searchEditorMatches("-a", "[\\d--/]\\u{61}", [".*"])).toEqual({ matches: [], incomplete: false });
    expect(searchEditorMatches("a😀b😀", "😀", [".*"])).toEqual({ matches: [[1, 2], [4, 2]], incomplete: false });
    expect(searchEditorMatches("😀😀x", "😀+", [".*"])).toEqual({ matches: [[0, 2], [2, 2]], incomplete: false });
    expect(searchEditorMatches("😀😀x", "😀+", ["Aa", ".*"])).toEqual({ matches: [[0, 2], [2, 2]], incomplete: false });
    expect(searchEditorMatches("😀😀x", "😀.", [".*"])).toEqual({ matches: [[0, 3]], incomplete: false });
    expect(searchEditorMatches("K", "k", [".*"])).toEqual({ matches: [], incomplete: false });
    expect(searchEditorMatches("K", "\\bk\\b", [".*"])).toEqual({ matches: [], incomplete: false });
    expect(searchEditorMatches("ſ", "s", [".*"])).toEqual({ matches: [], incomplete: false });
    expect(searchEditorMatches("K ſ K S", "[a-z]", [".*"])).toEqual({ matches: [[4, 1], [6, 1]], incomplete: false });
    expect(searchEditorMatches("K", "\\bk\\b", [".*"])).toEqual({ matches: [[0, 1]], incomplete: false });
    expect(searchEditorMatches("a\u212Ab K", "k", [".*"])).toEqual({ matches: [[4, 1]], incomplete: false });

    // A118 safety guard: valid deterministic patterns like a{101} complete normally via native RegExp,
    // while unguarded catastrophic backtracking (e.g. (é+)+$, (\w+)\1+) fails closed with incomplete=true
    // and invalid syntax '(' returns incomplete=false.
    expect(searchEditorMatches("a".repeat(600), "a{101}", [".*"])).toEqual({
      matches: [[0, 101], [101, 101], [202, 101], [303, 101], [404, 101]],
      incomplete: false,
    });
    expect(searchEditorMatches("é".repeat(35) + "!", "(é+)+$", [".*"])).toEqual({ matches: [], incomplete: true });
    expect(searchEditorMatches("a".repeat(35) + "!", "(\\w+)\\1+$", [".*"])).toEqual({ matches: [], incomplete: true });
    expect(searchEditorMatches("a".repeat(600), "(", [".*"])).toEqual({ matches: [], incomplete: false });

    // a8.1: slow native miss (0 matches after >25 ms) reports incomplete=true instead of silent No results.
    let fakeNow = 100;
    const nowSpy = vi.spyOn(performance, "now").mockImplementation(() => {
      const current = fakeNow;
      fakeNow += 100;
      return current;
    });
    try {
      expect(searchEditorMatches("plain text without hit", "needle", [".*"])).toEqual({ matches: [], incomplete: true });
    } finally {
      nowSpy.mockRestore();
    }

    // a8.1 & a9.1: same-origin module Worker interrupts hanging native exec on deadline, propagates incomplete while
    // pending so Replace All stays disabled, terminates superseded workers, and falls back strictly to the bounded
    // Pike VM (never unrestricted native RegExp.exec on the UI thread) when Worker construction or startup fails.
    const originalWorker = globalThis.Worker;
    const spawned: Array<{ url: unknown; opts: unknown; terminated: boolean; posted: unknown[]; onmessage: ((e: MessageEvent) => void) | null; onerror: ((e: Event) => void) | null }> = [];
    class HangingWorker {
      onmessage: ((e: MessageEvent) => void) | null = null;
      onerror: ((e: Event) => void) | null = null;
      terminated = false;
      posted: unknown[] = [];
      url: unknown;
      opts: unknown;
      constructor(url: unknown, opts?: unknown) {
        this.url = url;
        this.opts = opts;
        spawned.push(this);
        queueMicrotask(() => this.onmessage?.({ data: { started: true } } as MessageEvent));
      }
      postMessage(data: unknown) {
        this.posted.push(data);
      }
      terminate() {
        this.terminated = true;
      }
    }
    vi.stubGlobal("Worker", HangingWorker);
    try {
      let workerResult: { matches: Array<[number, number]>; incomplete: boolean } | null = null;
      runEditorRegexAsync("hello world", "needle", [".*"], {
        deadlineMs: 15,
        onResult(res) {
          workerResult = res;
        },
      });
      expect(spawned).toHaveLength(1);
      // Same-origin module worker (never a blob: URL).
      expect(String(spawned[0].url)).not.toMatch(/^blob:/);
      expect(spawned[0].opts).toEqual({ type: "module" });
      expect(workerResult).toBeNull();
      await new Promise((resolve) => setTimeout(resolve, 40));
      expect(spawned[0].terminated).toBe(true);
      expect(workerResult).toEqual({ matches: [], incomplete: true });

      // Async worker startup error on ordinary query `app.e` falls back strictly to bounded Pike VM (exact match, no native exec).
      let asyncErrResult: { matches: Array<[number, number]>; incomplete: boolean } | null = null;
      let asyncNonVm: { matches: Array<[number, number]>; incomplete: boolean } | null = null;
      let asyncSimpleExecCalls = -1;
      let asyncNonVmExecCalls = -1;
      const execSpyAsync = vi.spyOn(RegExp.prototype, "exec");
      try {
        runEditorRegexAsync("apple pie", "app.e", [".*"], {
          onResult(res) {
            asyncErrResult = res;
          },
        });
        const errWorker = spawned[spawned.length - 1];
        execSpyAsync.mockClear();
        errWorker.onerror?.(new Event("error"));
        asyncSimpleExecCalls = execSpyAsync.mock.calls.length;
        // Async worker error on non-VM query fails closed as incomplete without running native exec on UI thread.
        runEditorRegexAsync("café", "é+", [".*"], {
          onResult(res) {
            asyncNonVm = res;
          },
        });
        execSpyAsync.mockClear();
        spawned[spawned.length - 1].onerror?.(new Event("error"));
        asyncNonVmExecCalls = execSpyAsync.mock.calls.length;
      } finally {
        execSpyAsync.mockRestore();
      }
      expect(asyncErrResult).toEqual({ matches: [[0, 5]], incomplete: false });
      expect(asyncSimpleExecCalls).toBe(0);
      expect(asyncNonVm).toEqual({ matches: [], incomplete: true });
      expect(asyncNonVmExecCalls).toBe(0);

      // Inside J3CodeEditor, while a regex worker is pending (and after timeout), All stays disabled.
      const asyncEd = mount(J3CodeEditor, { props: { modelValue: "alpha needle beta", language: "text", label: "async.txt" } });
      await asyncEd.find("button.j3-code-editor-find-btn").trigger("click");
      const asyncSearch = asyncEd.findComponent(J3EditorSearch);
      await asyncSearch.find('button[aria-label="Regular expression"]').trigger("click");
      await asyncSearch.find('button[aria-label="Show replace"]').trigger("click");
      await asyncSearch.find("input").setValue("needle");
      // Pending worker: incomplete=true -> All disabled until worker finishes.
      expect(asyncSearch.find("button.j3-editor-search-replace-all").attributes("disabled")).toBeDefined();
      expect(asyncSearch.find(".j3-editor-search-count").text()).toBe("Search limit reached");
      const firstWorker = spawned[spawned.length - 1];
      // Superseding query cancels the previous worker immediately.
      await asyncSearch.find("input").setValue("alpha");
      expect(firstWorker.terminated).toBe(true);
      const secondWorker = spawned[spawned.length - 1];
      // Late message from superseded worker is ignored; second worker delivers exact matches and enables All.
      firstWorker.onmessage?.({ data: { matches: [[6, 6]], incomplete: false } } as MessageEvent);
      secondWorker.onmessage?.({ data: { matches: [[0, 5]], incomplete: false } } as MessageEvent);
      await flushAsync();
      expect(asyncSearch.find(".j3-editor-search-count").text()).toBe("1 of 1");
      expect(asyncSearch.find("button.j3-editor-search-replace-all").attributes("disabled")).toBeUndefined();
      asyncEd.unmount();

      // Synchronous Worker construction throw (e.g. strict CSP) falls back strictly to bounded Pike VM (no native exec on UI thread).
      class ThrowingWorker {
        constructor() {
          throw new Error("CSP worker-src blocked");
        }
      }
      vi.stubGlobal("Worker", ThrowingWorker);
      let syncThrowResult: { matches: Array<[number, number]>; incomplete: boolean } | null = null;
      let syncNonVm: { matches: Array<[number, number]>; incomplete: boolean } | null = null;
      let syncSimpleExecCalls = -1;
      let syncNonVmExecCalls = -1;
      const execSpySync = vi.spyOn(RegExp.prototype, "exec");
      try {
        execSpySync.mockClear();
        runEditorRegexAsync("apple pie", "app.e", [".*"], {
          onResult(res) {
            syncThrowResult = res;
          },
        });
        syncSimpleExecCalls = execSpySync.mock.calls.length;
        execSpySync.mockClear();
        runEditorRegexAsync("café", "é+", [".*"], {
          onResult(res) {
            syncNonVm = res;
          },
        });
        syncNonVmExecCalls = execSpySync.mock.calls.length;
      } finally {
        execSpySync.mockRestore();
      }
      expect(syncThrowResult).toEqual({ matches: [[0, 5]], incomplete: false });
      expect(syncSimpleExecCalls).toBe(0);
      expect(syncNonVm).toEqual({ matches: [], incomplete: true });
      expect(syncNonVmExecCalls).toBe(0);

      // a10.1: Closing Find (Escape / close button) and subsequent modelValue edits must not fall through
      // to synchronous searchEditorMatches / native RegExp.exec on the main thread while Find is closed.
      vi.stubGlobal("Worker", HangingWorker);
      const closedEd = mount(J3CodeEditor, {
        props: { modelValue: "apple pie", language: "text", label: "closed-find.txt" },
      });
      await closedEd.find("button.j3-code-editor-find-btn").trigger("click");
      const closedSearch = closedEd.findComponent(J3EditorSearch);
      await closedSearch.find('button[aria-label="Regular expression"]').trigger("click");
      await closedSearch.find("input").setValue("app.e");
      const pendingClosedWorker = spawned[spawned.length - 1];
      const origExec = RegExp.prototype.exec;
      let closedAppExecs = 0;
      let closeExecCalls = -1;
      let editWhileClosedExecCalls = -1;
      const execSpyClosed = vi.spyOn(RegExp.prototype, "exec").mockImplementation(function (this: RegExp, input: string) {
        if (this.source.includes("app.e")) closedAppExecs += 1;
        return origExec.call(this, input);
      });
      try {
        closedAppExecs = 0;
        await closedSearch.find("button.j3-editor-search-close").trigger("click");
        await flushAsync();
        closeExecCalls = closedAppExecs;
        closedAppExecs = 0;
        await closedEd.setProps({ modelValue: "apple pie apple" });
        await flushAsync();
        editWhileClosedExecCalls = closedAppExecs;
      } finally {
        execSpyClosed.mockRestore();
      }
      expect(pendingClosedWorker.terminated).toBe(true);
      expect(closeExecCalls).toBe(0);
      expect(editWhileClosedExecCalls).toBe(0);
      closedEd.unmount();

      // a10.2: Absent-Worker bounded Pike VM fallback enforces maxSteps during prefix discovery and enforces maxMatches.
      vi.stubGlobal("Worker", undefined);
      let prefixStepRes: { matches: Array<[number, number]>; incomplete: boolean } | null = null;
      runEditorRegexAsync("x".repeat(210), "app.e", [".*"], {
        maxSteps: 1,
        onResult(res) {
          prefixStepRes = res;
        },
      });
      expect(prefixStepRes).toEqual({ matches: [], incomplete: true });

      let prefixCaseRes: { matches: Array<[number, number]>; incomplete: boolean } | null = null;
      runEditorRegexAsync("x".repeat(210), "app.e", ["Aa", ".*"], {
        maxSteps: 1,
        onResult(res) {
          prefixCaseRes = res;
        },
      });
      expect(prefixCaseRes).toEqual({ matches: [], incomplete: true });

      let matchCapRes: { matches: Array<[number, number]>; incomplete: boolean } | null = null;
      runEditorRegexAsync("apple pie apple", "app.e", [".*"], {
        maxMatches: 1,
        onResult(res) {
          matchCapRes = res;
        },
      });
      expect(matchCapRes).toEqual({ matches: [[0, 5]], incomplete: true });

      // a11.2: Inner prefix character comparisons charge steps and check deadlines in both Aa and non-Aa modes.
      let innerPrefixCi: { matches: Array<[number, number]>; incomplete: boolean } | null = null;
      runEditorRegexAsync("append", "apples", [".*"], {
        maxSteps: 1,
        onResult(res) {
          innerPrefixCi = res;
        },
      });
      expect(innerPrefixCi).toEqual({ matches: [], incomplete: true });

      let innerPrefixCs: { matches: Array<[number, number]>; incomplete: boolean } | null = null;
      runEditorRegexAsync("append", "apples", ["Aa", ".*"], {
        maxSteps: 1,
        onResult(res) {
          innerPrefixCs = res;
        },
      });
      expect(innerPrefixCs).toEqual({ matches: [], incomplete: true });
    } finally {
      vi.stubGlobal("Worker", originalWorker);
    }

    // a5.4: J3EditorSearch disables All when incomplete=true, and J3CodeEditor refuses partial Replace All.
    const partialSearch = mount(J3EditorSearch, {
      props: { modelValue: "a", count: 166666, index: 0, incomplete: true, replaceOpen: true, replaceText: "b" },
    });
    expect(partialSearch.find("button.j3-editor-search-replace-all").attributes("disabled")).toBeDefined();
    expect(partialSearch.find(".j3-editor-search-count").text()).toBe("1 of 166666+");
    partialSearch.unmount();

    const bigDoc = "a".repeat(200_000);
    const bigEditor = mount(J3CodeEditor, { props: { modelValue: bigDoc, language: "text", label: "big.txt" } });
    await bigEditor.find("button.j3-code-editor-find-btn").trigger("click");
    await flushAsync();
    const bigSearch = bigEditor.findComponent(J3EditorSearch);
    await bigSearch.find('button[aria-label="Regular expression"]').trigger("click");
    await bigSearch.find("input").setValue("a");
    await bigSearch.find('button[aria-label="Show replace"]').trigger("click");
    await flushAsync();
    expect(bigSearch.find("button.j3-editor-search-replace-all").attributes("disabled")).toBeDefined();
    bigSearch.vm.$emit("replace-all", "b");
    await flushAsync();
    expect(bigEditor.emitted("update:modelValue")).toBeUndefined();
    bigEditor.unmount();

    // a5.7 & a7.4: Query/mode change selects match 0 immediately; Enter and Shift+Enter keep focus in Find.
    const host = document.createElement("div");
    document.body.appendChild(host);
    const editor = mount(J3CodeEditor, {
      attachTo: host,
      props: { modelValue: "LO one lo two lo three", language: "text", label: "nav.txt" },
    });
    await editor.find("button.j3-code-editor-find-btn").trigger("click");
    await flushAsync();
    const taEl = editor.find("textarea.j3-code-editor-input").element as HTMLTextAreaElement;
    const selSpy = vi.spyOn(taEl, "setSelectionRange");
    const findInput = editor.find('[data-j3-cmp="J3EditorSearch"] input');
    await findInput.setValue("lo");
    expect(editor.find(".j3-editor-search-count").text()).toBe("1 of 3");
    expect(selSpy).toHaveBeenLastCalledWith(0, 2);
    // Toggling Match case ("Aa") immediately selects the new first match ("lo" at index 7).
    await editor.find('button[aria-label="Match case"]').trigger("click");
    expect(editor.find(".j3-editor-search-count").text()).toBe("1 of 2");
    expect(selSpy).toHaveBeenLastCalledWith(7, 9);
    await editor.find('button[aria-label="Match case"]').trigger("click");
    expect(selSpy).toHaveBeenLastCalledWith(0, 2);
    (findInput.element as HTMLInputElement).focus();
    await findInput.trigger("keydown", { key: "Enter" });
    await flushAsync();
    expect(editor.find(".j3-editor-search-count").text()).toBe("2 of 3");
    expect(document.activeElement).toBe(findInput.element);
    await findInput.trigger("keydown", { key: "Enter" });
    await flushAsync();
    expect(editor.find(".j3-editor-search-count").text()).toBe("3 of 3");
    expect(document.activeElement).toBe(findInput.element);
    await findInput.trigger("keydown", { key: "Enter", shiftKey: true });
    await flushAsync();
    expect(editor.find(".j3-editor-search-count").text()).toBe("2 of 3");
    expect(document.activeElement).toBe(findInput.element);
    await findInput.trigger("keydown", { key: "Escape" });
    await flushAsync();
    expect(editor.find('[data-j3-cmp="J3EditorSearch"]').exists()).toBe(false);
    expect(document.activeElement).toBe(editor.find("textarea.j3-code-editor-input").element);
    editor.unmount();
    host.remove();
  });

  it("counts the regex deadline from the worker's start, so a slow start ends no search (#869)", () => {
    class SlowWorker {
      static last: SlowWorker;
      onmessage: ((e: { data: unknown }) => void) | null = null;
      onerror: ((e: Event) => void) | null = null;
      terminated = false;
      constructor() {
        SlowWorker.last = this;
      }
      postMessage() {}
      terminate() {
        this.terminated = true;
      }
    }
    vi.useFakeTimers();
    vi.stubGlobal("Worker", SlowWorker);
    try {
      const search = (source = "a 日 b", query = "日+") => {
        const onResult = vi.fn();
        runEditorRegexAsync(source, query, [".*"], { onResult });
        return { onResult, worker: SlowWorker.last };
      };
      const slow = search();
      vi.advanceTimersByTime(500);
      expect(slow.onResult).not.toHaveBeenCalled();
      expect(slow.worker.terminated).toBe(false);
      slow.worker.onmessage?.({ data: { started: true } });
      vi.advanceTimersByTime(49);
      slow.worker.onmessage?.({ data: { matches: [[2, 1]], incomplete: false } });
      expect(slow.onResult.mock.calls).toEqual([[{ matches: [[2, 1]], incomplete: false }]]);
      expect(slow.worker.terminated).toBe(true);

      const hanging = search();
      hanging.worker.onmessage?.({ data: { started: true } });
      vi.advanceTimersByTime(49);
      expect(hanging.onResult).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(hanging.onResult.mock.calls).toEqual([[{ matches: [], incomplete: true }]]);
      expect(hanging.worker.terminated).toBe(true);

      // A worker that never starts ends after 5 s with the same fallback as one that cannot start.
      const never = search("apple pie", "app.e");
      vi.advanceTimersByTime(4999);
      expect(never.onResult).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(never.onResult.mock.calls).toEqual([[{ matches: [[0, 5]], incomplete: false }]]);
      expect(never.worker.terminated).toBe(true);
    } finally {
      vi.unstubAllGlobals();
      vi.useRealTimers();
    }
  });
});
