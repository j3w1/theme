import { readUiStyles } from "./helpers/styles";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick, ref } from "vue";
import { expect, it } from "vitest";
import UI, { J3Provider, J3Tree, type J3TreeItem } from "../src/index";

const sampleTree: J3TreeItem[] = [
  {
    id: "release",
    label: "Release notes",
    children: [
      { id: "draft", label: "draft.md" },
      { id: "locked", label: "locked.md", disabled: true },
      { id: "final", label: "signed.md" },
    ],
  },
  { id: "report", label: "checks.json" },
];

const labels = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll('[role="treeitem"]').map(row => row.text());

const stops = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll('[role="treeitem"]').map(row => row.attributes("tabindex"));

it("renders a named role=tree with treeitem buttons, level indentation, branch triangles, and leaf file icons", () => {
  const wrapper = mount(J3Tree, {
    props: {
      label: "Evidence",
      items: sampleTree,
      expanded: ["release"],
      modelValue: "draft",
    },
  });
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Tree");
  expect(wrapper.attributes("role")).toBe("tree");
  expect(wrapper.attributes("aria-label")).toBe("Evidence");
  expect(wrapper.attributes("data-j3-selectable")).toBe("false");

  const rows = wrapper.findAll('[role="treeitem"]');
  expect(rows.map(r => r.text())).toEqual(["Release notes", "draft.md", "locked.md", "signed.md", "checks.json"]);
  expect(rows[0].attributes("aria-level")).toBe("1");
  expect(rows[0].attributes("aria-expanded")).toBe("true");
  expect(rows[0].attributes("aria-selected")).toBe("false");
  expect(rows[0].attributes("style")).toContain("padding-inline-start: 8px");
  expect(rows[0].find("i.j3-tree-triangle").exists()).toBe(true);
  expect(rows[0].find("i.j3-tree-triangle").attributes("aria-hidden")).toBe("true");
  expect(rows[0].find(".j3-icon").exists()).toBe(false);

  expect(rows[1].attributes("aria-level")).toBe("2");
  expect(rows[1].attributes("aria-expanded")).toBeUndefined();
  expect(rows[1].attributes("aria-selected")).toBe("true");
  expect(rows[1].attributes("style")).toContain("padding-inline-start: 22px");
  expect(rows[1].find("i.j3-tree-triangle").exists()).toBe(false);
  expect(rows[1].find(".j3-icon").exists()).toBe(true);

  expect(rows[2].attributes("disabled")).toBeDefined();
  expect(stops(wrapper)).toEqual(["0", "-1", "-1", "-1", "-1"]);
});

it("defaults aria-label to Folders and accepts string, number, and object items", () => {
  const wrapper = mount(J3Tree, {
    props: {
      items: ["package.json", 42, { id: "docs", title: "docs", children: [{ key: "readme", name: "README.md" }] }],
      expanded: ["docs"],
    },
  });
  expect(wrapper.attributes("aria-label")).toBe("Folders");
  expect(labels(wrapper)).toEqual(["package.json", "42", "docs", "README.md"]);
});

it("emits update:modelValue, select, and update:expanded on clicks while ignoring disabled nodes", async () => {
  const model = ref<string | number | undefined>("draft");
  const expanded = ref<Array<string | number>>([]);
  const picked: unknown[] = [];
  const wrapper = mount(() =>
    h(J3Tree, {
      label: "Evidence",
      items: sampleTree,
      modelValue: model.value,
      expanded: expanded.value,
      "onUpdate:modelValue": (v: string | number) => { model.value = v; },
      "onUpdate:expanded": (next: Array<string | number>) => { expanded.value = next; },
      onSelect: (item: unknown) => { picked.push(item); },
    }),
  );
  expect(labels(wrapper)).toEqual(["Release notes", "checks.json"]);
  expect(wrapper.findAll('[role="treeitem"]')[0].attributes("aria-expanded")).toBe("false");

  // Click collapsed branch: expands and selects
  await wrapper.findAll('[role="treeitem"]')[0].trigger("click");
  expect(expanded.value).toEqual(["release"]);
  expect(model.value).toBe("release");
  expect(labels(wrapper)).toEqual(["Release notes", "draft.md", "locked.md", "signed.md", "checks.json"]);

  // Click disabled leaf: ignored
  await wrapper.findAll('[role="treeitem"]')[2].trigger("click");
  expect(model.value).toBe("release");
  expect(picked).toHaveLength(1);

  // Click enabled leaf: selects without toggling expanded
  await wrapper.findAll('[role="treeitem"]')[3].trigger("click");
  expect(model.value).toBe("final");
  expect(expanded.value).toEqual(["release"]);
  expect(picked).toHaveLength(2);
});

it("supports roving tabindex and ARIA TreeView keyboard navigation skipping disabled nodes", async () => {
  const model = ref<string | number | undefined>("report");
  const expanded = ref<Array<string | number>>([]);
  const wrapper = mount(() =>
    h(J3Tree, {
      label: "Evidence",
      items: sampleTree,
      modelValue: model.value,
      expanded: expanded.value,
      "onUpdate:modelValue": (v: string | number) => { model.value = v; },
      "onUpdate:expanded": (next: Array<string | number>) => { expanded.value = next; },
    }),
    { attachTo: document.body },
  );
  const rows = () => wrapper.findAll('[role="treeitem"]');
  (rows()[0].element as HTMLElement).focus();

  // ArrowRight expands collapsed branch without changing selection
  await rows()[0].trigger("keydown", { key: "ArrowRight" });
  await nextTick();
  expect(expanded.value).toEqual(["release"]);
  expect(model.value).toBe("report");
  expect(rows()).toHaveLength(5);

  // ArrowRight on expanded branch enters first enabled child (draft.md)
  await rows()[0].trigger("keydown", { key: "ArrowRight" });
  await nextTick();
  expect(document.activeElement).toBe(rows()[1].element);
  expect(stops(wrapper)).toEqual(["-1", "0", "-1", "-1", "-1"]);

  // ArrowDown skips disabled locked.md and moves to signed.md
  await rows()[1].trigger("keydown", { key: "ArrowDown" });
  await nextTick();
  expect(document.activeElement).toBe(rows()[3].element);

  // End jumps to last enabled row (checks.json), Home jumps to first (Release notes)
  await rows()[3].trigger("keydown", { key: "End" });
  await nextTick();
  expect(document.activeElement).toBe(rows()[4].element);

  // ArrowDown wraps from last to first
  await rows()[4].trigger("keydown", { key: "ArrowDown" });
  await nextTick();
  expect(document.activeElement).toBe(rows()[0].element);

  // ArrowUp wraps from first to last
  await rows()[0].trigger("keydown", { key: "ArrowUp" });
  await nextTick();
  expect(document.activeElement).toBe(rows()[4].element);

  await rows()[4].trigger("keydown", { key: "Home" });
  await nextTick();
  expect(document.activeElement).toBe(rows()[0].element);

  // Move to child signed.md, then ArrowLeft returns to parent Release notes
  await rows()[0].trigger("keydown", { key: "ArrowRight" });
  await nextTick();
  await rows()[1].trigger("keydown", { key: "ArrowLeft" });
  await nextTick();
  expect(document.activeElement).toBe(rows()[0].element);

  // ArrowLeft on expanded branch collapses it
  await rows()[0].trigger("keydown", { key: "ArrowLeft" });
  await nextTick();
  expect(expanded.value).toEqual([]);
  expect(rows()).toHaveLength(2);
  expect(model.value).toBe("report");

  wrapper.unmount();
});

it("filters branches and highlights accent-folded and CJK matches via query", async () => {
  const query = ref("creme 纸箱");
  const wrapper = mount(() =>
    h(J3Tree, {
      label: "Files",
      query: query.value,
      items: [
        {
          id: "folder",
          label: "Shipments",
          children: [
            { id: "match", label: "Crème Café 纸箱" },
            { id: "other", label: "invoice.pdf" },
          ],
        },
        { id: "miss", label: "README.md" },
      ],
    }),
  );
  // Ancestor branch auto-expands and non-matching siblings are filtered out
  expect(labels(wrapper)).toEqual(["Shipments", "Crème Café 纸箱"]);
  const rows = wrapper.findAll('[role="treeitem"]');
  expect(rows[0].attributes("aria-expanded")).toBe("true");
  expect(rows[1].classes()).toContain("j3-tree-option--matched");
  const marks = rows[1].findAll("mark.j3-tree-mark").map(m => m.text());
  expect(marks).toEqual(["Crème", "纸箱"]);

  query.value = "";
  await nextTick();
  expect(labels(wrapper)).toEqual(["Shipments", "README.md"]);
});

it("supports the #item scoped slot with item and query", () => {
  const wrapper = mount(J3Tree, {
    props: { items: [{ id: "a", label: "alpha" }], query: "al" },
    slots: {
      item: ({ item, query }) => h("span", { class: "custom-node" }, `${typeof item === "object" ? item.label : item}:${query}`),
    },
  });
  expect(wrapper.find(".custom-node").text()).toBe("alpha:al");
});

it("inherits selectable from J3Provider and honours explicit selectable override", () => {
  const wrapper = mount(() =>
    h(J3Provider, { selectable: true }, () => [
      h(J3Tree, { items: ["a"] }),
      h(J3Tree, { items: ["a"], selectable: "all" }),
    ]),
  );
  const trees = wrapper.findAll('[data-j3-cmp="J3Tree"]');
  expect(trees[0].attributes("data-j3-selectable")).toBe("true");
  expect(trees[1].attributes("data-j3-selectable")).toBe("all");
});

it("renders live SSR markup for collapsed and expanded trees with selected and disabled rows", async () => {
  const collapsedHtml = await renderToString(
    createSSRApp(() =>
      h(J3Provider, null, () =>
        h(J3Tree, { label: "Evidence", items: sampleTree, modelValue: "report" }),
      ),
    ).use(UI),
  );
  expect(collapsedHtml).toContain('role="tree"');
  expect(collapsedHtml).toContain('aria-expanded="false"');
  expect(collapsedHtml).not.toContain("draft.md");

  const expandedHtml = await renderToString(
    createSSRApp(() =>
      h(J3Provider, null, () =>
        h(J3Tree, { label: "Evidence", items: sampleTree, expanded: ["release"], modelValue: "draft" }),
      ),
    ).use(UI),
  );
  expect(expandedHtml).toContain('aria-expanded="true"');
  expect(expandedHtml).toContain("draft.md");
  expect(expandedHtml).toContain('aria-selected="true"');
  expect(expandedHtml).toContain("disabled");
});

it("keeps roving focus, arrow navigation, and selection unambiguous across duplicate string leaves", async () => {
  const dupItems: J3TreeItem[] = [
    { id: "alpha", label: "alpha", children: ["README.md", "a.ts"] },
    { id: "beta", label: "beta", children: ["README.md", "b.ts"] },
  ];
  const model = ref<string | number | undefined>(undefined);
  const expanded = ref<Array<string | number>>(["alpha", "beta"]);
  const wrapper = mount(() =>
    h(J3Tree, {
      label: "Repos",
      items: dupItems,
      modelValue: model.value,
      expanded: expanded.value,
      "onUpdate:modelValue": (v: string | number) => { model.value = v; },
      "onUpdate:expanded": (next: Array<string | number>) => { expanded.value = next; },
    }),
    { attachTo: document.body },
  );

  const rows = () => wrapper.findAll('[role="treeitem"]');
  expect(labels(wrapper)).toEqual(["alpha", "README.md", "a.ts", "beta", "README.md", "b.ts"]);
  expect(stops(wrapper)).toEqual(["0", "-1", "-1", "-1", "-1", "-1"]);

  // Navigate through both duplicate README.md rows without getting stuck on the first one
  (rows()[0].element as HTMLElement).focus();
  await rows()[0].trigger("keydown", { key: "ArrowDown" });
  await nextTick();
  expect(document.activeElement).toBe(rows()[1].element);
  expect(stops(wrapper).filter(s => s === "0")).toHaveLength(1);
  expect(stops(wrapper)).toEqual(["-1", "0", "-1", "-1", "-1", "-1"]);

  await rows()[1].trigger("keydown", { key: "ArrowDown" });
  await nextTick();
  expect(document.activeElement).toBe(rows()[2].element);

  await rows()[2].trigger("keydown", { key: "ArrowDown" });
  await nextTick();
  expect(document.activeElement).toBe(rows()[3].element);

  await rows()[3].trigger("keydown", { key: "ArrowDown" });
  await nextTick();
  expect(document.activeElement).toBe(rows()[4].element);
  expect(stops(wrapper)).toEqual(["-1", "-1", "-1", "-1", "0", "-1"]);

  // ArrowDown from second README.md advances to b.ts (not back to a.ts)
  await rows()[4].trigger("keydown", { key: "ArrowDown" });
  await nextTick();
  expect(document.activeElement).toBe(rows()[5].element);

  // ArrowUp returns to second README.md, ArrowLeft jumps to its parent beta
  await rows()[5].trigger("keydown", { key: "ArrowUp" });
  await nextTick();
  expect(document.activeElement).toBe(rows()[4].element);
  await rows()[4].trigger("keydown", { key: "ArrowLeft" });
  await nextTick();
  expect(document.activeElement).toBe(rows()[3].element);

  // Selecting the second README.md marks only that row aria-selected="true"
  await rows()[4].trigger("click");
  await nextTick();
  const betaKey = model.value;
  expect(typeof betaKey).toBe("string");
  expect(rows().map(r => r.attributes("aria-selected"))).toEqual(["false", "false", "false", "false", "true", "false"]);

  // Selecting the first README.md switches selection cleanly to a distinct key for alpha's README.md
  await rows()[1].trigger("click");
  await nextTick();
  expect(model.value).not.toBe(betaKey);
  expect(rows().map(r => r.attributes("aria-selected"))).toEqual(["false", "true", "false", "false", "false", "false"]);

  // Even a bare duplicate modelValue selects at most one row
  model.value = "README.md";
  await nextTick();
  expect(rows().filter(r => r.attributes("aria-selected") === "true")).toHaveLength(1);

  wrapper.unmount();
});

it("restores focus and tabindex=0 to the nearest visible enabled ancestor when a branch collapses", async () => {
  const branches: J3TreeItem[] = [
    { id: "first", label: "First", children: [{ id: "f1", label: "f1.md" }] },
    { id: "second", label: "Second", children: [{ id: "s1", label: "s1.md" }, { id: "s2", label: "s2.md" }] },
  ];
  const expanded = ref<Array<string | number>>(["first", "second"]);
  const wrapper = mount(() =>
    h(J3Tree, {
      label: "Branches",
      items: branches,
      expanded: expanded.value,
      "onUpdate:expanded": (next: Array<string | number>) => { expanded.value = next; },
    }),
    { attachTo: document.body },
  );

  const rows = () => wrapper.findAll('[role="treeitem"]');
  expect(labels(wrapper)).toEqual(["First", "f1.md", "Second", "s1.md", "s2.md"]);

  // Focus child inside the second branch
  (rows()[3].element as HTMLElement).focus();
  await nextTick();
  expect(document.activeElement).toBe(rows()[3].element);
  expect(stops(wrapper)).toEqual(["-1", "-1", "-1", "0", "-1"]);

  // Collapse the second branch while its child is focused
  expanded.value = ["first"];
  await nextTick();
  expect(labels(wrapper)).toEqual(["First", "f1.md", "Second"]);
  expect(document.activeElement).toBe(rows()[2].element);
  expect(stops(wrapper)).toEqual(["-1", "-1", "0"]);

  wrapper.unmount();
});

it("ignores keydown events during IME composition without preventing default or expanding", async () => {
  const expanded = ref<Array<string | number>>([]);
  const wrapper = mount(() =>
    h(J3Tree, {
      label: "Evidence",
      items: sampleTree,
      expanded: expanded.value,
      "onUpdate:expanded": (next: Array<string | number>) => { expanded.value = next; },
    }),
    { attachTo: document.body },
  );
  const firstRow = wrapper.findAll('[role="treeitem"]')[0].element as HTMLElement;
  firstRow.focus();
  const composingEvent = new KeyboardEvent("keydown", {
    key: "ArrowRight",
    isComposing: true,
    cancelable: true,
    bubbles: true,
  });
  firstRow.dispatchEvent(composingEvent);
  await nextTick();
  expect(composingEvent.defaultPrevented).toBe(false);
  expect(expanded.value).toEqual([]);
  expect(wrapper.findAll('[role="treeitem"]')).toHaveLength(2);
  wrapper.unmount();
});

it("synchronizes expanded state when a ref-backed expanded array is mutated in place with push or splice", async () => {
  const expanded = ref<Array<string | number>>([]);
  const wrapper = mount(() =>
    h(J3Tree, {
      label: "Evidence",
      items: sampleTree,
      expanded: expanded.value,
    }),
  );
  expect(labels(wrapper)).toEqual(["Release notes", "checks.json"]);

  expanded.value.push("release");
  await nextTick();
  expect(labels(wrapper)).toEqual(["Release notes", "draft.md", "locked.md", "signed.md", "checks.json"]);
  expect(wrapper.findAll('[role="treeitem"]')[0].attributes("aria-expanded")).toBe("true");

  expanded.value.splice(0, 1);
  await nextTick();
  expect(labels(wrapper)).toEqual(["Release notes", "checks.json"]);
  expect(wrapper.findAll('[role="treeitem"]')[0].attributes("aria-expanded")).toBe("false");
});

it("uses logical inline-start indentation and start alignment so dir=rtl indents from the inline-start edge", () => {
  const wrapper = mount(() =>
    h("div", { dir: "rtl" }, [
      h(J3Tree, {
        label: "Evidence",
        items: [
          {
            id: "root",
            label: "Root",
            children: [{ id: "branch", label: "Branch", children: ["leaf.md"] }],
          },
        ],
        expanded: ["root", "branch"],
      }),
    ]),
  );
  const rows = wrapper.findAll('[role="treeitem"]');
  expect(rows).toHaveLength(3);
  expect(rows[0].attributes("style")).toContain("padding-inline-start: 8px");
  expect(rows[1].attributes("style")).toContain("padding-inline-start: 22px");
  expect(rows[2].attributes("style")).toContain("padding-inline-start: 36px");
  for (const row of rows) {
    expect(row.attributes("style")).not.toContain("padding-left:");
  }
});

it("keeps emitted selection and expansion keys stable and collision-free across item edits, explicit values, duplicate sibling ancestors, and collapse (a4.1, a5.1, a5.2)", async () => {
  const items = ref<J3TreeItem[]>([
    {
      label: "alpha",
      children: [
        "README.md",
        { label: "src", children: ["a.ts"] },
      ],
    },
    {
      label: "beta",
      children: [
        "README.md",
        { label: "src", children: ["b.ts"] },
      ],
    },
    {
      label: "Explicit alpha/src",
      value: "alpha/src",
      children: ["explicit.ts"],
    },
  ]);
  const selected = ref<string | number | undefined>(undefined);
  const expanded = ref<Array<string | number>>(["alpha", "beta"]);
  const wrapper = mount(() =>
    h(J3Tree, {
      label: "Repos",
      items: items.value,
      modelValue: selected.value,
      expanded: expanded.value,
      "onUpdate:modelValue": (next: string | number) => { selected.value = next; },
      "onUpdate:expanded": (next: Array<string | number>) => { expanded.value = next; },
    }),
  );

  // 1. Expanding alpha -> src does NOT expand the unrelated branch with explicit value "alpha/src" (a5.1)
  const rows = () => wrapper.findAll('[role="treeitem"]');
  await rows()[2].trigger("click"); // alpha -> src
  expect(rows()[2].attributes("aria-expanded")).toBe("true");
  expect(labels(wrapper)).toContain("a.ts");
  const explicitRow = wrapper.findAll('[role="treeitem"]').find(r => r.text() === "Explicit alpha/src");
  expect(explicitRow?.attributes("aria-expanded")).toBe("false");
  expect(labels(wrapper)).not.toContain("explicit.ts");

  // Expanding Explicit alpha/src is independent; collapsing alpha -> src leaves Explicit alpha/src open
  await explicitRow!.trigger("click");
  expect(labels(wrapper)).toContain("explicit.ts");
  await wrapper.findAll('[role="treeitem"]')[2].trigger("click"); // collapse alpha -> src
  expect(labels(wrapper)).not.toContain("a.ts");
  expect(labels(wrapper)).toContain("explicit.ts");

  // 2. Select beta -> README.md and expand beta -> src
  const betaReadmeRow = wrapper.findAll('[role="treeitem"]')[4];
  await betaReadmeRow.trigger("click");
  const betaReadmeKey = selected.value;
  await wrapper.findAll('[role="treeitem"]')[5].trigger("click"); // expand beta -> src
  expect(labels(wrapper)).toContain("b.ts");
  await wrapper.findAll('[role="treeitem"]')[4].trigger("click"); // re-select beta -> README.md
  expect(selected.value).toBe(betaReadmeKey);

  // 3. Removing alpha's README.md and alpha/src keeps beta -> README.md selected and beta -> src expanded (a4.1)
  items.value = [
    { label: "alpha", children: ["other.md"] },
    {
      label: "beta",
      children: [
        "README.md",
        { label: "src", children: ["b.ts"] },
      ],
    },
    { label: "Colliding", value: "beta/README.md" },
  ];
  await nextTick();
  const afterRemove = wrapper.findAll('[role="treeitem"]');
  const betaReadme = afterRemove.find(r => r.text() === "README.md");
  const betaSrc = afterRemove.find(r => r.text() === "src");
  const collidingRow = afterRemove.find(r => r.text() === "Colliding");
  expect(betaReadme?.attributes("aria-selected")).toBe("true");
  expect(collidingRow?.attributes("aria-selected")).toBe("false");
  expect(betaSrc?.attributes("aria-expanded")).toBe("true");
  expect(labels(wrapper)).toContain("b.ts");

  // 4. Collapsing beta -> src after its emitted id key and current flat key ("src") differ still closes it cleanly (a5.2)
  await betaSrc!.trigger("click");
  await nextTick();
  expect(wrapper.findAll('[role="treeitem"]').find(r => r.text() === "src")?.attributes("aria-expanded")).toBe("false");
  expect(labels(wrapper)).not.toContain("b.ts");

  // 5. Duplicate sibling ancestors with identical child names expand independently (a5.1)
  const dupExpanded = ref<Array<string | number>>([]);
  const dupWrapper = mount(() =>
    h(J3Tree, {
      label: "Duplicates",
      items: [
        { label: "dup", children: [{ label: "src", children: ["first.ts"] }] },
        { label: "dup", children: [{ label: "src", children: ["second.ts"] }] },
      ],
      expanded: dupExpanded.value,
      "onUpdate:expanded": (next: Array<string | number>) => { dupExpanded.value = next; },
    }),
  );
  await dupWrapper.findAll('[role="treeitem"]')[0].trigger("click"); // expand first dup
  await dupWrapper.findAll('[role="treeitem"]')[2].trigger("click"); // expand second dup
  expect(labels(dupWrapper)).toEqual(["dup", "src", "dup", "src"]);
  await dupWrapper.findAll('[role="treeitem"]')[1].trigger("click"); // expand first dup's src only
  expect(labels(dupWrapper)).toEqual(["dup", "src", "first.ts", "dup", "src"]);
  await dupWrapper.findAll('[role="treeitem"]')[1].trigger("click"); // collapse first dup's src
  expect(labels(dupWrapper)).toEqual(["dup", "src", "dup", "src"]);
  await dupWrapper.findAll('[role="treeitem"]')[3].trigger("click"); // expand second dup's src only
  expect(labels(dupWrapper)).toEqual(["dup", "src", "dup", "src", "second.ts"]);
  await dupWrapper.findAll('[role="treeitem"]')[3].trigger("click"); // collapse second dup's src
  expect(labels(dupWrapper)).toEqual(["dup", "src", "dup", "src"]);

  // 6. Explicit value colliding with synthetic node.id or an unnamed duplicate always wins ownership (a6.1, a6.2)
  const colExpanded = ref<Array<string | number>>([]);
  const colSelected = ref<string | number | undefined>(undefined);
  const colWrapper = mount(() =>
    h(J3Tree, {
      label: "Collision",
      items: [
        { label: "src", children: ["unnamed-a.ts"] },
        { label: "src", children: ["unnamed-b.ts"] },
        { label: "Explicit synthetic", value: "string:src#0", children: ["explicit-synth.ts"] },
        { label: "Explicit src", value: "src", children: ["explicit-src.ts"] },
      ],
      modelValue: colSelected.value,
      "onUpdate:modelValue": (next: string | number) => { colSelected.value = next; },
      expanded: colExpanded.value,
      "onUpdate:expanded": (next: Array<string | number>) => { colExpanded.value = next; },
    }),
  );
  // Click first unnamed "src" (whose synthetic id is "string:src#0"): must NOT couple with explicit value "string:src#0"
  await colWrapper.findAll('[role="treeitem"]')[0].trigger("click");
  await nextTick();
  expect(labels(colWrapper)).toContain("unnamed-a.ts");
  expect(labels(colWrapper)).not.toContain("explicit-synth.ts");
  expect(labels(colWrapper)).not.toContain("explicit-src.ts");
  expect(colWrapper.findAll('[role="treeitem"]')[0].attributes("aria-selected")).toBe("true");
  expect(colWrapper.findAll('[role="treeitem"]')[3].attributes("aria-selected")).toBe("false");

  // Programmatically select explicit "string:src#0": must select the explicit row, not unnamed "src"
  colSelected.value = "string:src#0";
  await nextTick();
  const afterSynth = colWrapper.findAll('[role="treeitem"]');
  expect(afterSynth.find(r => r.text() === "Explicit synthetic")?.attributes("aria-selected")).toBe("true");
  expect(afterSynth[0].attributes("aria-selected")).toBe("false");

  // Programmatically select explicit "src" after lastSelectedId was on unnamed "src": must select explicit "src"
  colSelected.value = "src";
  await nextTick();
  const afterSrc = colWrapper.findAll('[role="treeitem"]');
  expect(afterSrc.find(r => r.text() === "Explicit src")?.attributes("aria-selected")).toBe("true");
  expect(afterSrc[0].attributes("aria-selected")).toBe("false");

  // Expanding explicit "string:src#0" must not expand or collapse unnamed "src"
  await colWrapper.findAll('[role="treeitem"]').find(r => r.text() === "Explicit synthetic")!.trigger("click");
  await nextTick();
  expect(labels(colWrapper)).toContain("unnamed-a.ts");
  expect(labels(colWrapper)).toContain("explicit-synth.ts");
});

it("ships layered, prefixed, zero-literal tree CSS with red open triangle, logical padding, forced-colors selected focus ring, and no .j3-match selectors", () => {
  const css = readUiStyles();
  expect(css).toContain(".j3-tree");
  expect(css).toContain(".j3-tree-triangle");
  expect(css).toContain('aria-expanded="true"] > .j3-tree-triangle');
  expect(css).toContain("var(--color-v5-active)");
  expect(css).toContain("var(--color-v5-hover)");
  expect(css).toContain("var(--color-v5-heading)");
  expect(css).toContain("var(--color-v5-focus)");
  expect(css).toContain("padding-inline-start: var(--v5-size-space-8)");
  expect(css).toContain("padding-inline-end: var(--v5-size-space-12)");
  expect(css).toContain("text-align: start");
  expect(css).toContain("outline-offset: -3px");
  expect(css).toContain("Highlight");
  expect(css).toContain('[aria-selected="true"]:focus-visible');
  expect(css).toContain("HighlightText");
  expect(css).not.toMatch(/j3-tree[^}]*\.j3-match\b/);
});

it("collapses single-child folder chains into one a/b/c row when compactFolders is true, keeping keyboard, expand/collapse and search working (#1208)", async () => {
  const expanded = ref<Array<string | number>>([]);
  const selected = ref<string | number | undefined>(undefined);
  const query = ref("");
  const wrapper = mount(() =>
    h(J3Tree, {
      label: "Files",
      compactFolders: true,
      query: query.value || undefined,
      items: [
        {
          id: "src",
          label: "src",
          children: [
            {
              id: "packages",
              label: "packages",
              children: [
                {
                  id: "ui",
                  label: "ui",
                  children: [
                    { id: "btn", label: "Button.vue" },
                    { id: "list", label: "List.vue" },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: "disabled-root",
          label: "locked",
          children: [{ id: "disabled-child", label: "inner", disabled: true, children: ["secret.txt"] }],
        },
      ],
      expanded: expanded.value,
      modelValue: selected.value,
      "onUpdate:expanded": (next: Array<string | number>) => { expanded.value = next; },
      "onUpdate:modelValue": (next: string | number) => { selected.value = next; },
    }),
  );

  // Single-child folder chain collapses onto one level-1 row; disabled child stops compaction.
  expect(labels(wrapper)).toEqual(["src/packages/ui", "locked"]);
  const firstRow = wrapper.findAll('[role="treeitem"]')[0]!;
  expect(firstRow.attributes("aria-level")).toBe("1");
  expect(firstRow.attributes("aria-expanded")).toBe("false");
  expect(firstRow.attributes("aria-label")).toBe("src/packages/ui");

  // Keyboard ArrowRight expands the compacted chain directly to its leaf files at level 2.
  await firstRow.trigger("keydown", { key: "ArrowRight" });
  expect(labels(wrapper)).toEqual(["src/packages/ui", "Button.vue", "List.vue", "locked"]);
  expect(wrapper.findAll('[role="treeitem"]')[1]!.attributes("aria-level")).toBe("2");

  // ArrowLeft collapses it cleanly.
  await wrapper.findAll('[role="treeitem"]')[0]!.trigger("keydown", { key: "ArrowLeft" });
  expect(labels(wrapper)).toEqual(["src/packages/ui", "locked"]);

  // Query highlights across the compacted path.
  query.value = "packages";
  await nextTick();
  expect(wrapper.findAll(".j3-tree-mark").map((m) => m.text()).join("")).toBe("packages");
});
