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
import { safeJsonStringify } from "../src/metadata/json-viewer";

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
