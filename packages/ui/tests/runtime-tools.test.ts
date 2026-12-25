import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, {
  J3Diagnostics,
  J3JsonViewer,
  J3LogViewer,
  J3Provider,
  type J3DiagnosticItem,
  type J3LogViewerItem,
} from "../src/index";
import { flattenJsonTree, safeJsonStringify } from "../src/metadata/json-viewer";
import { filterLogItems, logLevelModifier } from "../src/metadata/log-viewer";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

const sampleLogs = (count = 20): J3LogViewerItem[] =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    level: (["info", "ok", "warning", "error"] as const)[index % 4],
    text: `19:01:${String(12 + index).padStart(2, "0")}  ${["Read design tokens", "Finished rendering", "Source unavailable", "Missing metadata"][index % 4]}`,
  }));

describe("J3LogViewer", () => {
  it("renders toolbar (J3SearchField + Follow tail J3Switch) and virtualized 26 px rows with severity badges", () => {
    const items = sampleLogs(40);
    const wrapper = mount(J3LogViewer, {
      props: { items, height: 104, follow: false },
    });

    expect(wrapper.attributes("data-j3-cmp")).toBe("J3LogViewer");
    expect(wrapper.classes()).toContain("j3-log-viewer");
    expect(wrapper.attributes("data-j3-selectable")).toBe("true");

    const searchInput = wrapper.find('.j3-search-field input[type="text"]');
    expect(searchInput.exists()).toBe(true);
    expect(searchInput.attributes("placeholder")).toBe("Filter log");
    expect(wrapper.find(".j3-search-field-count span[aria-hidden='true']").text()).toBe("40");

    const followSwitch = wrapper.find('button.j3-switch[role="switch"]');
    expect(followSwitch.exists()).toBe(true);
    expect(followSwitch.attributes("aria-checked")).toBe("false");

    // VirtualList renders only a small window of the 40 rows (4 visible + overscan).
    const renderedRows = wrapper.findAll(".j3-log-viewer-line");
    expect(renderedRows.length).toBeGreaterThan(0);
    expect(renderedRows.length).toBeLessThan(40);

    expect(renderedRows[0].find(".j3-log-viewer-index").text()).toBe("1");
    expect(renderedRows[0].find(".j3-log-viewer-level").text()).toBe("INFO");
    expect(renderedRows[0].find(".j3-log-viewer-level").classes()).toContain("j3-log-viewer-level--info");
    expect(renderedRows[1].find(".j3-log-viewer-level").text()).toBe("OK");
    expect(renderedRows[1].find(".j3-log-viewer-level").classes()).toContain("j3-log-viewer-level--ok");
    expect(renderedRows[2].find(".j3-log-viewer-level").text()).toBe("WARN");
    expect(renderedRows[2].find(".j3-log-viewer-level").classes()).toContain("j3-log-viewer-level--warning");
    expect(renderedRows[3].find(".j3-log-viewer-level").text()).toBe("ERR");
    expect(renderedRows[3].find(".j3-log-viewer-level").classes()).toContain("j3-log-viewer-level--error");
  });

  it("filters log entries by text or severity level (including raw warning -> WARN) and highlights matches", async () => {
    const items = sampleLogs(12);
    const wrapper = mount(J3LogViewer, {
      props: { items, height: 240 },
    });

    const input = wrapper.find('.j3-search-field input[type="text"]');
    await input.setValue("warning");
    await nextTick();

    expect(wrapper.find(".j3-search-field-count span[aria-hidden='true']").text()).toBe("3");
    const lines = wrapper.findAll(".j3-log-viewer-line");
    expect(lines).toHaveLength(3);
    expect(lines[0].find(".j3-log-viewer-level mark.j3-match").text()).toBe("WARN");

    await input.setValue("metadata");
    await nextTick();
    expect(wrapper.find(".j3-search-field-count span[aria-hidden='true']").text()).toBe("3");
    expect(wrapper.find(".j3-log-viewer-text mark.j3-match").text()).toBe("metadata");

    // Empty items or unmatched filter renders the empty virtual list fallback cleanly.
    await input.setValue("does-not-exist-anywhere");
    await nextTick();
    expect(wrapper.find(".j3-search-field-count span[aria-hidden='true']").text()).toBe("0");
    expect(wrapper.find(".j3-virtual-list-empty").exists()).toBe(true);
  });

  it("toggles follow tail, emits update:follow, keeps reading position when turned off, and pauses on upward scroll", async () => {
    const items = sampleLogs(40);
    const wrapper = mount(J3LogViewer, {
      props: { items, height: 104, follow: true },
    });
    await nextTick();

    const followSwitch = wrapper.find('button.j3-switch[role="switch"]');
    expect(followSwitch.attributes("aria-checked")).toBe("true");

    const viewport = wrapper.find(".j3-scroll-area-viewport").element as HTMLElement;
    Object.defineProperty(viewport, "clientHeight", { configurable: true, value: 104 });
    Object.defineProperty(viewport, "scrollHeight", { configurable: true, value: 40 * 26 });

    // Turning follow off keeps current scrollTop unchanged and emits update:follow false.
    viewport.scrollTop = 312;
    await followSwitch.trigger("click");
    await nextTick();
    expect(wrapper.emitted("update:follow")).toEqual([[false]]);
    expect(followSwitch.attributes("aria-checked")).toBe("false");
    expect(viewport.scrollTop).toBe(312);

    // Turning follow back on jumps to the tail and emits update:follow true.
    await followSwitch.trigger("click");
    await nextTick();
    expect(wrapper.emitted("update:follow")).toEqual([[false], [true]]);
    expect(followSwitch.attributes("aria-checked")).toBe("true");
    expect(viewport.scrollTop).toBe(40 * 26 - 104);

    // Scrolling upward manually pauses follow tail and emits update:follow false.
    await Promise.resolve();
    viewport.scrollTop = 180;
    viewport.dispatchEvent(new Event("scroll", { bubbles: false }));
    await nextTick();
    expect(wrapper.emitted("update:follow")?.at(-1)).toEqual([false]);
    expect(followSwitch.attributes("aria-checked")).toBe("false");
    expect(viewport.scrollTop).toBe(180);
  });

  it("supports the #line slot and defaults safely when items is omitted", () => {
    const empty = mount(J3LogViewer);
    expect(empty.find(".j3-virtual-list-empty").exists()).toBe(true);

    const slotted = mount(J3LogViewer, {
      props: { items: ["alpha", { level: "ok", text: "beta" }] },
      slots: {
        line: ({ item, index }: { item: J3LogViewerItem; index: number }) =>
          h("span", { class: "custom-log-row" }, `${index}:${typeof item === "string" ? item : item.text}`),
      },
    });
    expect(slotted.findAll(".custom-log-row").map((n) => n.text())).toEqual(["0:alpha", "1:beta"]);
  });

  it("renders SSR HTML cleanly for Following tail and Paused states", async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () => [
          h(J3LogViewer, { items: sampleLogs(8), height: 104, follow: true }),
          h(J3LogViewer, { items: sampleLogs(8), height: 104, follow: false }),
        ]),
      ).use(UI),
    );
    expect(html).toContain('data-j3-cmp="J3LogViewer"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('aria-checked="false"');
    expect(html).toContain("Follow tail");
    expect(html).toContain("Read design tokens");
  });
});

describe("J3JsonViewer", () => {
  it("renders expanded and collapsed branches, syntax roles, Copy $ and Copy path on select", async () => {
    const data = {
      file: "draft",
      count: 2,
      active: true,
      empty: null,
      nested: { deep: { hidden: 1 } },
      tags: ["a", "b"],
    };
    const wrapper = mount(J3JsonViewer, {
      props: { value: data, label: "Manifest", expandDepth: 2, copyable: true },
    });

    expect(wrapper.attributes("data-j3-cmp")).toBe("J3JsonViewer");
    expect(wrapper.attributes("role")).toBe("tree");
    expect(wrapper.attributes("aria-label")).toBe("Manifest");

    // Root is expanded (depth 0 < 2), nested is expanded (depth 1 < 2), nested.deep is collapsed (depth 2 === 2).
    const rootRow = wrapper.find('[data-j3-json-path="$"]');
    expect(rootRow.attributes("aria-expanded")).toBe("true");
    expect(rootRow.find(".j3-json-count").element.textContent).toBe(" 6 keys");
    expect(rootRow.find(".j3-json-all button.j3-button").text()).toContain("Copy $");

    // Syntax role classes on string, number, boolean, null.
    expect(wrapper.find('[data-j3-json-path=\'$["file"]\'] .j3-json-value--string').text()).toBe('"draft"');
    expect(wrapper.find('[data-j3-json-path=\'$["count"]\'] .j3-json-value--number').text()).toBe("2");
    expect(wrapper.find('[data-j3-json-path=\'$["active"]\'] .j3-json-value--keyword').text()).toBe("true");
    expect(wrapper.find('[data-j3-json-path=\'$["empty"]\'] .j3-json-value--keyword').text()).toBe("null");

    const deepRow = wrapper.find('[data-j3-json-path=\'$["nested"]["deep"]\']');
    expect(deepRow.attributes("aria-expanded")).toBe("false");
    expect(deepRow.find(".j3-json-count").element.textContent).toBe(" 1 key ");
    expect(wrapper.find('[data-j3-json-path=\'$["nested"]["deep"]["hidden"]\']').exists()).toBe(false);

    // Expanding collapsed branch reveals its child.
    await deepRow.find("button.j3-json-toggle").trigger("click");
    expect(deepRow.attributes("aria-expanded")).toBe("true");
    expect(wrapper.find('[data-j3-json-path=\'$["nested"]["deep"]["hidden"]\']').exists()).toBe(true);

    // Selecting a nested property emits path + raw value and mounts Copy path only on the picked row.
    const fileRow = wrapper.find('[data-j3-json-path=\'$["file"]\']');
    await fileRow.trigger("click");
    expect(wrapper.emitted("select")).toEqual([[{ path: '$["file"]', value: "draft" }]]);
    expect(fileRow.classes()).toContain("j3-json-line--picked");
    expect(fileRow.find(".j3-json-actions button.j3-button").text()).toContain("Copy path");
  });

  it("supports full keyboard tree navigation (ArrowDown/Up/Right/Left/Home/End, Enter/Space)", async () => {
    const wrapper = mount(J3JsonViewer, {
      attachTo: document.body,
      props: { value: { config: { count: 2 }, name: "ok" }, expandDepth: 1 },
    });

    const root = wrapper.find('[data-j3-json-path="$"]');
    expect(root.attributes("tabindex")).toBe("0");
    (root.element as HTMLElement).focus();

    // ArrowDown moves roving tabindex and focus to config (collapsed at depth 1).
    await root.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    const configRow = wrapper.find('[data-j3-json-path=\'$["config"]\']');
    expect(configRow.attributes("tabindex")).toBe("0");
    expect(document.activeElement).toBe(configRow.element);
    expect(configRow.attributes("aria-expanded")).toBe("false");

    // ArrowRight expands collapsed config branch; second ArrowRight moves into first child count.
    await configRow.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    expect(configRow.attributes("aria-expanded")).toBe("true");
    await configRow.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    const countRow = wrapper.find('[data-j3-json-path=\'$["config"]["count"]\']');
    expect(countRow.attributes("tabindex")).toBe("0");
    expect(document.activeElement).toBe(countRow.element);

    // Enter selects the leaf row.
    await countRow.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("select")?.[0]).toEqual([{ path: '$["config"]["count"]', value: 2 }]);

    // ArrowLeft on a leaf moves to its parent branch; ArrowLeft on expanded branch collapses it.
    await countRow.trigger("keydown", { key: "ArrowLeft" });
    await nextTick();
    expect(document.activeElement).toBe(configRow.element);
    await configRow.trigger("keydown", { key: "ArrowLeft" });
    await nextTick();
    expect(configRow.attributes("aria-expanded")).toBe("false");

    // End jumps to last visible item; Home jumps back to root; Space toggles + selects root.
    await configRow.trigger("keydown", { key: "End" });
    await nextTick();
    const nameRow = wrapper.find('[data-j3-json-path=\'$["name"]\']');
    expect(document.activeElement).toBe(nameRow.element);

    await nameRow.trigger("keydown", { key: "Home" });
    await nextTick();
    expect(document.activeElement).toBe(root.element);

    await root.trigger("keydown", { key: " " });
    await nextTick();
    expect(root.attributes("aria-expanded")).toBe("false");
    expect(wrapper.emitted("select")?.at(-1)?.[0]).toMatchObject({ path: "$" });

    wrapper.unmount();
  });

  it("handles empty, null, primitive, circular, shared-reference, deeply nested and RTL trees safely", () => {
    // Omitted value defaults to {}.
    const omitted = mount(J3JsonViewer);
    expect(omitted.find(".j3-json-count").element.textContent).toBe(" 0 keys");

    // Null and primitive values render cleanly without throwing.
    const nullViewer = mount(J3JsonViewer, { props: { value: null } });
    expect(nullViewer.find(".j3-json-value--keyword").text()).toBe("null");

    // Circular references render "[Circular]" without infinite recursion, and safeJsonStringify never throws.
    const cyclic: Record<string, unknown> = { name: "loop" };
    cyclic.self = cyclic;
    const cyclicViewer = mount(J3JsonViewer, { props: { value: cyclic, expandDepth: 5 } });
    expect(cyclicViewer.find('[data-j3-json-path=\'$["self"]\'] .j3-json-value--keyword').text()).toBe('"[Circular]"');
    expect(safeJsonStringify(cyclic)).toContain('"[Circular]"');

    // Non-circular shared references render both branches completely.
    const shared = { code: 42 };
    const sharedViewer = mount(J3JsonViewer, { props: { value: { a: shared, b: shared }, expandDepth: 3 } });
    expect(sharedViewer.find('[data-j3-json-path=\'$["a"]["code"]\']').exists()).toBe(true);
    expect(sharedViewer.find('[data-j3-json-path=\'$["b"]["code"]\']').exists()).toBe(true);

    // Deep nesting (40 levels) renders without stack overflow and uses logical paddingInlineStart for RTL.
    let deep: Record<string, unknown> = { leaf: "ok" };
    for (let i = 0; i < 40; i += 1) deep = { next: deep };
    const deepViewer = mount(J3JsonViewer, {
      props: { value: deep, expandDepth: 3 },
      attrs: { dir: "rtl" },
    });
    expect(deepViewer.attributes("dir")).toBe("rtl");
    expect(deepViewer.find('[data-j3-json-path=\'$["next"]\']').attributes("style")).toContain("padding-inline-start: 16px");
  });

  it("renders SSR HTML cleanly", async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () =>
          h(J3JsonViewer, { label: "Order", value: { file: "draft", count: 2 }, copyable: true }),
        ),
      ).use(UI),
    );
    expect(html).toContain('data-j3-cmp="J3JsonViewer"');
    expect(html).toContain('role="tree"');
    expect(html).toContain("Copy $");
    expect(html).toContain("j3-json-value--string");
  });
});

describe("J3Diagnostics", () => {
  it("renders Error, Warning and Info rows with exact counts, glyphs, locations and select event", async () => {
    const items: J3DiagnosticItem[] = [
      { id: "e1", state: "error", message: "Missing label", file: "App.vue", line: 12 },
      { id: "w1", state: "warning", message: "Unused role", file: "Theme.vue", line: 8, column: 4 },
      { id: "i1", state: "info", label: "Fallback label", file: "index.ts", line: 1 },
    ];
    const wrapper = mount(J3Diagnostics, { props: { items } });

    expect(wrapper.attributes("data-j3-cmp")).toBe("J3Diagnostics");
    expect(wrapper.find(".j3-diagnostics-header").text()).toContain("Problems");
    expect(wrapper.find(".j3-diagnostics-summary").text()).toBe("1 error · 1 warning");

    const rows = wrapper.findAll("button.j3-diagnostics-row");
    expect(rows).toHaveLength(3);

    expect(rows[0].classes()).toContain("j3-diagnostics-row--error");
    expect(rows[0].find(".j3-diagnostics-glyph").text()).toBe("×");
    expect(rows[0].find(".j3-diagnostics-msg").text()).toBe("Missing label");
    expect(rows[0].find(".j3-diagnostics-file").text()).toBe("App.vue:12");

    expect(rows[1].classes()).toContain("j3-diagnostics-row--warning");
    expect(rows[1].find(".j3-diagnostics-glyph").text()).toBe("!");
    expect(rows[1].find(".j3-diagnostics-msg b").element.textContent).toBe("warning ");
    expect(rows[1].find(".j3-diagnostics-msg").text()).toBe("warning Unused role");
    expect(rows[1].find(".j3-diagnostics-file").text()).toBe("Theme.vue:8:4");

    expect(rows[2].classes()).toContain("j3-diagnostics-row--info");
    expect(rows[2].find(".j3-diagnostics-glyph").text()).toBe("i");
    expect(rows[2].find(".j3-diagnostics-msg").text()).toBe("Fallback label");
    expect(rows[2].find(".j3-diagnostics-file").text()).toBe("index.ts:1");

    await rows[1].trigger("click");
    expect(wrapper.emitted("select")).toEqual([[items[1]]]);
  });

  it("renders the Clean (0 problems) live status state when empty or omitted", () => {
    const empty = mount(J3Diagnostics, { props: { items: [] } });
    expect(empty.find(".j3-diagnostics-summary").text()).toBe("0 errors · 0 warnings");
    const clean = empty.find(".j3-diagnostics-clean");
    expect(clean.exists()).toBe(true);
    expect(clean.attributes("role")).toBe("status");
    expect(clean.attributes("aria-live")).toBe("polite");
    expect(clean.find(".j3-diagnostics-glyph--ok").text()).toBe("✓");
    expect(clean.text()).toContain("0 problems");
    expect(empty.find(".j3-diagnostics-rows").exists()).toBe(false);

    const omitted = mount(J3Diagnostics);
    expect(omitted.find(".j3-diagnostics-clean").exists()).toBe(true);
  });

  it("supports the #item slot and renders SSR HTML cleanly", async () => {
    const slotted = mount(J3Diagnostics, {
      props: { items: [{ state: "error", message: "Bad token", file: "a.ts", line: 3 }] },
      slots: {
        item: ({ item, index }: { item: J3DiagnosticItem; index: number }) =>
          h("div", { class: "custom-diag", role: "listitem" }, `${index}:${item.file}:${item.line}`),
      },
    });
    expect(slotted.find(".custom-diag").text()).toBe("0:a.ts:3");

    const html = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () => [
          h(J3Diagnostics, { items: [{ state: "error", message: "Missing label", file: "App.vue", line: 12 }] }),
          h(J3Diagnostics, { items: [] }),
        ]),
      ).use(UI),
    );
    expect(html).toContain('data-j3-cmp="J3Diagnostics"');
    expect(html).toContain("Missing label");
    expect(html).toContain("0 problems");
    expect(html).toContain('role="status"');
  });

  it("preserves separate listitem and native button semantics, severity in accessible name, selectable inheritance, and standalone reduced-motion CSS (a2.6, a2.8, a2.13)", () => {
    const wrapper = mount(J3Diagnostics, {
      props: {
        items: [
          { id: "e1", state: "error", message: "Missing label", file: "App.vue", line: 12 },
          { id: "w1", state: "warning", message: "Unused role", file: "Theme.vue", line: 8 },
          { id: "i1", state: "info", message: "Alias note", file: "tokens.css", line: 3 },
        ],
      },
    });
    const listItems = wrapper.findAll('.j3-diagnostics-rows > [role="listitem"]');
    expect(listItems).toHaveLength(3);
    const buttons = wrapper.findAll("button.j3-diagnostics-row");
    expect(buttons).toHaveLength(3);
    for (const btn of buttons) {
      expect(btn.attributes("role")).toBeUndefined();
    }
    expect(buttons[0].text()).toContain("error Missing label");
    expect(buttons[1].text()).toContain("warning Unused role");
    expect(buttons[1].text()).not.toContain("warning warning");
    expect(buttons[2].text()).toContain("info Alias note");

    // #item slot still lives inside a role="listitem" wrapper.
    const slotted = mount(J3Diagnostics, {
      props: { items: [{ state: "error", message: "Custom", file: "a.ts", line: 1 }] },
      slots: {
        item: ({ item }: { item: J3DiagnosticItem }) => h("span", { class: "plain-slot" }, item.message),
      },
    });
    expect(slotted.findAll('.j3-diagnostics-rows > [role="listitem"] .plain-slot')).toHaveLength(1);

    // CSS honours selectable inheritance, caps location width, sets header overflow-wrap normal, and adds standalone reduced-motion.
    const diagCss = readFileSync(path.join(pkgRoot, "src/styles/components/j3diagnostics.css"), "utf8");
    expect(diagCss).toContain("user-select: inherit;");
    expect(diagCss).not.toMatch(/\.j3-diagnostics-row\s*\{[^}]*user-select:\s*none;/s);
    expect(diagCss).toContain("fit-content(");
    expect(diagCss).toContain("overflow-wrap: normal;");
    expect(diagCss).toContain("prefers-reduced-motion: reduce");
    expect(diagCss).toContain('[data-j3-motion="reduce"]');
  });
});

describe("C6-07 a2 review regressions (deep JSON, APG tree, focus recovery, collapsed Copy $, log resize & level lookup)", () => {
  it("handles 3,000-level deep JSON iteratively without RangeError and tolerates own toString data fields (a2.1)", () => {
    let deep: Record<string, unknown> = { leaf: "ok" };
    for (let i = 0; i < 3000; i += 1) {
      deep = { n: deep };
    }
    const rows = flattenJsonTree(deep, () => true);
    expect(rows.length).toBe(3000 * 2 + 3);
    const json = safeJsonStringify(deep);
    expect(json).not.toBe("[object Object]");
    expect(json.startsWith('{\n  "n": {\n')).toBe(true);
    expect(json).toContain('"leaf": "ok"');

    const withToStringField = { toString: 123, nested: { toString: "plain" } };
    expect(safeJsonStringify(withToStringField)).toBe(JSON.stringify(withToStringField, null, 2));
    const viewer = mount(J3JsonViewer, { props: { value: withToStringField, copyable: true } });
    expect(viewer.find('[data-j3-json-path=\'$["toString"]\'] .j3-json-value--number').text()).toBe("123");
  });

  it("exposes APG parent-child role=group aria-owns, aria-posinset/setsize, and aria-hidden closing rows (a2.2)", () => {
    const wrapper = mount(J3JsonViewer, {
      props: { value: { file: "draft", nested: { count: 2 } }, expandDepth: 2 },
    });
    const rootItem = wrapper.find('[data-j3-json-path="$"]');
    expect(rootItem.attributes("aria-level")).toBe("1");
    expect(rootItem.attributes("aria-posinset")).toBe("1");
    expect(rootItem.attributes("aria-setsize")).toBe("1");

    const fileItem = wrapper.find('[data-j3-json-path=\'$["file"]\']');
    const nestedItem = wrapper.find('[data-j3-json-path=\'$["nested"]\']');
    expect(fileItem.attributes("aria-posinset")).toBe("1");
    expect(fileItem.attributes("aria-setsize")).toBe("2");
    expect(nestedItem.attributes("aria-posinset")).toBe("2");
    expect(nestedItem.attributes("aria-setsize")).toBe("2");

    const rootGroup = rootItem.find('[role="group"]');
    expect(rootGroup.exists()).toBe(true);
    expect(rootGroup.attributes("aria-owns")).toBe(`${fileItem.attributes("id")} ${nestedItem.attributes("id")}`);

    const nestedGroup = nestedItem.find('[role="group"]');
    const countItem = wrapper.find('[data-j3-json-path=\'$["nested"]["count"]\']');
    expect(nestedGroup.attributes("aria-owns")).toBe(countItem.attributes("id"));

    // Closing brace rows are excluded from the accessibility tree via aria-hidden="true" (no role="presentation").
    const closingRows = wrapper.findAll('.j3-json-line[aria-hidden="true"]');
    expect(closingRows.length).toBe(2);
    expect(wrapper.findAll('[role="presentation"]')).toHaveLength(0);
  });

  it("restores DOM focus to nearest surviving ancestor or root when focused row disappears on value or expandDepth update (a2.3)", async () => {
    const wrapper = mount(J3JsonViewer, {
      attachTo: document.body,
      props: { value: { a: { b: { c: 1 } }, keep: true }, expandDepth: 4 },
    });
    const leaf = wrapper.find('[data-j3-json-path=\'$["a"]["b"]["c"]\']');
    (leaf.element as HTMLElement).focus();
    expect(document.activeElement).toBe(leaf.element);

    // Replace value so $["a"]["b"] disappears while $["a"] survives: focus restores to $["a"].
    await wrapper.setProps({ value: { a: { other: 2 }, keep: true } });
    await nextTick();
    const ancestor = wrapper.find('[data-j3-json-path=\'$["a"]\']');
    expect(document.activeElement).toBe(ancestor.element);
    expect(ancestor.attributes("tabindex")).toBe("0");

    // Lower expandDepth to 0 so $["a"] disappears: focus restores to root "$".
    await wrapper.setProps({ expandDepth: 0 });
    await nextTick();
    const root = wrapper.find('[data-j3-json-path="$"]');
    expect(document.activeElement).toBe(root.element);
    expect(root.attributes("tabindex")).toBe("0");

    wrapper.unmount();
  });

  it("keeps Copy $ visible and functional when root is collapsed (expandDepth=0) (a2.4)", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });

    const payload = { file: "draft", count: 2 };
    const wrapper = mount(J3JsonViewer, {
      props: { value: payload, expandDepth: 0, copyable: true },
    });
    const root = wrapper.find('[data-j3-json-path="$"]');
    expect(root.attributes("aria-expanded")).toBe("false");
    const copyBtn = root.find(".j3-json-all button.j3-button");
    expect(copyBtn.exists()).toBe(true);
    expect(copyBtn.text()).toContain("Copy $");

    await copyBtn.trigger("click");
    expect(writeText).toHaveBeenCalledWith(JSON.stringify(payload, null, 2));
  });

  it("uses one array-entry policy for sparse holes and named properties across tree and copied JSON (a2.11)", () => {
    const sparse: unknown[] = [];
    sparse[0] = "first";
    sparse[2] = "third";
    (sparse as unknown as Record<string, unknown>).note = "extra";

    const rows = flattenJsonTree(sparse, () => true).filter((r) => r.depth === 1);
    expect(rows.map((r) => [r.path, r.literalText])).toEqual([
      ["$[0]", '"first"'],
      ["$[1]", "null"],
      ["$[2]", '"third"'],
    ]);
    expect(safeJsonStringify(sparse)).toBe(JSON.stringify(sparse, null, 2));
  });

  it("re-anchors J3LogViewer scrollTop on height change while following and preserves position while paused (a2.9)", async () => {
    const items = sampleLogs(40);
    const wrapper = mount(J3LogViewer, {
      props: { items, height: 240, follow: true },
    });
    await nextTick();
    const view = wrapper.find(".j3-scroll-area-viewport").element as HTMLElement;
    let clientH = 240;
    Object.defineProperty(view, "scrollHeight", { configurable: true, get: () => 1040 });
    Object.defineProperty(view, "clientHeight", { configurable: true, get: () => clientH });

    // Initial tail at height 240 -> 1040 - 240 = 800.
    await wrapper.setProps({ items: [...items] });
    await nextTick();
    expect(view.scrollTop).toBe(800);

    // Shrink viewport height to 104 while following -> tail re-anchors to 1040 - 104 = 936.
    clientH = 104;
    await wrapper.setProps({ height: 104 });
    await nextTick();
    expect(view.scrollTop).toBe(936);

    // Pause follow, move to 300, resize back to 240 -> reading position stays at 300.
    await wrapper.setProps({ follow: false });
    view.scrollTop = 300;
    clientH = 240;
    await wrapper.setProps({ height: 240 });
    await nextTick();
    expect(view.scrollTop).toBe(300);
  });

  it("uses own-key lookup for logLevelModifier and keeps fuzzy log search within visible fields (a2.12)", () => {
    expect(logLevelModifier("constructor")).toBeUndefined();
    expect(logLevelModifier("toString")).toBeUndefined();
    expect(logLevelModifier("warning")).toBe("j3-log-viewer-level--warning");

    // Fuzzy query "wrb" must NOT match across raw level "warning" + message "render batch".
    const items: J3LogViewerItem[] = [{ level: "warning", text: "render batch" }];
    expect(filterLogItems(items, "wrb")).toHaveLength(0);
    expect(filterLogItems(items, "warning")).toHaveLength(1);
    expect(filterLogItems(items, "rndr")).toHaveLength(1);
    // Mixed raw-level alias + fuzzy text query must still match in the fuzzy pass (a3.3).
    expect(filterLogItems(items, "warning rndr")).toHaveLength(1);
  });

  it("treats empty objects and arrays as non-expandable end nodes without aria-expanded or toggle buttons (a3.1)", async () => {
    const wrapper = mount(J3JsonViewer, {
      attachTo: document.body,
      props: { value: { emptyObj: {}, emptyArr: [], leaf: 1 }, expandDepth: 3 },
    });

    const root = wrapper.find('[data-j3-json-path="$"]');
    const emptyObj = wrapper.find('[data-j3-json-path=\'$["emptyObj"]\']');
    const emptyArr = wrapper.find('[data-j3-json-path=\'$["emptyArr"]\']');

    expect(emptyObj.attributes("aria-expanded")).toBeUndefined();
    expect(emptyObj.find("button.j3-json-toggle").exists()).toBe(false);
    expect(emptyObj.text()).toContain("{}");
    expect(emptyArr.attributes("aria-expanded")).toBeUndefined();
    expect(emptyArr.find("button.j3-json-toggle").exists()).toBe(false);
    expect(emptyArr.text()).toContain("[]");

    // ArrowLeft on an empty container moves focus straight to its parent; ArrowRight/Enter/Space never toggle it.
    (emptyObj.element as HTMLElement).focus();
    await emptyObj.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    expect(emptyObj.attributes("aria-expanded")).toBeUndefined();

    await emptyObj.trigger("keydown", { key: "Enter" });
    await nextTick();
    expect(wrapper.emitted("select")?.at(-1)).toEqual([{ path: '$["emptyObj"]', value: {} }]);
    expect(emptyObj.attributes("aria-expanded")).toBeUndefined();

    await emptyObj.trigger("keydown", { key: "ArrowLeft" });
    await nextTick();
    expect(document.activeElement).toBe(root.element);

    // Omitted / empty root also exposes no aria-expanded or disclosure toggle while keeping Copy $ and 0 keys.
    const emptyRoot = mount(J3JsonViewer, { props: { value: {}, copyable: true } });
    const emptyRootRow = emptyRoot.find('[data-j3-json-path="$"]');
    expect(emptyRootRow.attributes("aria-expanded")).toBeUndefined();
    expect(emptyRootRow.find("button.j3-json-toggle").exists()).toBe(false);
    expect(emptyRootRow.find(".j3-json-count").element.textContent).toBe(" 0 keys");
    expect(emptyRootRow.find(".j3-json-all button.j3-button").text()).toContain("Copy $");

    // Emptying a branch while its disclosure toggle is focused restores focus to the surviving row (a4.1).
    const shrinking = mount(J3JsonViewer, {
      attachTo: document.body,
      props: { value: { config: { count: 2 } }, expandDepth: 2 },
    });
    const configToggle = shrinking.find('[data-j3-json-path=\'$["config"]\'] button.j3-json-toggle');
    (configToggle.element as HTMLButtonElement).focus();
    expect(document.activeElement).toBe(configToggle.element);
    await shrinking.setProps({ value: { config: {} } });
    await nextTick();
    await nextTick();
    const survivingConfig = shrinking.find('[data-j3-json-path=\'$["config"]\']');
    expect(survivingConfig.find("button.j3-json-toggle").exists()).toBe(false);
    expect(document.activeElement).toBe(survivingConfig.element);
    expect(survivingConfig.attributes("tabindex")).toBe("0");
    shrinking.unmount();

    wrapper.unmount();
  });

  it("invokes toJSON at most once per property or array item in safeJsonStringify (a3.2)", () => {
    let calls = 0;
    const inner = {
      x: 1,
      toJSON() {
        calls += 1;
        return "twice";
      },
    };
    const payload = {
      nested: {
        toJSON() {
          calls += 1;
          return inner;
        },
      },
      list: [
        {
          toJSON() {
            calls += 1;
            return inner;
          },
        },
      ],
    };

    const expected = JSON.stringify(payload, null, 2);
    calls = 0;
    const actual = safeJsonStringify(payload);
    expect(actual).toBe(expected);
    expect(calls).toBe(2);
  });
});

describe("main-bundle tree-shaking and optional peer isolation", () => {
  it("exports J3LogViewer, J3JsonViewer and J3Diagnostics from main entry without pulling Shiki, pdfjs-dist or VitePress", () => {
    const distIndex = path.join(pkgRoot, "dist/index.js");
    if (!existsSync(distIndex)) return;
    const code = readFileSync(distIndex, "utf8");
    expect(code).toContain("J3LogViewer");
    expect(code).toContain("J3JsonViewer");
    expect(code).toContain("J3Diagnostics");
    expect(code).not.toMatch(/\bshiki\b/i);
    expect(code).not.toMatch(/pdfjs-dist/i);
    expect(code).not.toMatch(/\bvitepress\b/i);
  });
});
