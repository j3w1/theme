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
  expect(rows[0].attributes("style")).toContain("padding-left: 8px");
  expect(rows[0].find("i.j3-tree-triangle").exists()).toBe(true);
  expect(rows[0].find("i.j3-tree-triangle").attributes("aria-hidden")).toBe("true");
  expect(rows[0].find(".j3-icon").exists()).toBe(false);

  expect(rows[1].attributes("aria-level")).toBe("2");
  expect(rows[1].attributes("aria-expanded")).toBeUndefined();
  expect(rows[1].attributes("aria-selected")).toBe("true");
  expect(rows[1].attributes("style")).toContain("padding-left: 22px");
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

it("ships layered, prefixed, zero-literal tree CSS with red open triangle and no .j3-match selectors", () => {
  const css = readUiStyles();
  expect(css).toContain(".j3-tree");
  expect(css).toContain(".j3-tree-triangle");
  expect(css).toContain('aria-expanded="true"] > .j3-tree-triangle');
  expect(css).toContain("var(--color-v5-active)");
  expect(css).toContain("var(--color-v5-hover)");
  expect(css).toContain("var(--color-v5-heading)");
  expect(css).toContain("var(--color-v5-focus)");
  expect(css).toContain("outline-offset: -3px");
  expect(css).toContain("Highlight");
  expect(css).not.toMatch(/j3-tree[^}]*\.j3-match\b/);
});
