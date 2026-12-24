import { mount } from "@vue/test-utils";
import { h, nextTick, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { describe, expect, it, vi } from "vitest";
import { J3DataTable, type J3TableRow } from "../src/index";

function makeRows(count: number): J3TableRow[] {
  const out: J3TableRow[] = new Array(count);
  for (let i = 0; i < count; i += 1) {
    out[i] = {
      id: `ORD-${String(i + 1).padStart(5, "0")}`,
      supplier: `Supplier ${i + 1}`,
      items: (i * 7) % 1000,
      disabled: i === 2,
    };
  }
  return out;
}

describe("data table rows without an ID, and rows listed more than once", () => {
  it("keeps the original slot editor when another record claims its fallback key", async () => {
    const rows = [{ name: "Draft" }, ...makeRows(199)];
    const wrapper = mount(J3DataTable, {
      attachTo: document.body,
      props: { columns: ["name"], rows, virtual: true },
      slots: { cell: () => h("div", { contenteditable: "true" }, "Draft") },
    });
    try {
      const editor = wrapper.get<HTMLElement>("tbody [contenteditable]").element;
      editor.focus();
      editor.textContent = "Unsubmitted";
      await wrapper.setProps({ rows: [...rows, { id: 0, name: "New" }] });
      await nextTick();
      const editors = wrapper.findAll("tbody [contenteditable]");
      expect(editors).toHaveLength(201);
      expect(editors[0]!.text()).toBe("Unsubmitted");
      expect(editors[0]!.element === editor && document.activeElement === editor).toBe(true);
      expect(editors[200]!.text()).toBe("Draft");
    } finally {
      wrapper.unmount();
    }
  });

  it("does not transfer a draft or focus to a replacement without an ID", async () => {
    const wrapper = mount(J3DataTable, {
      attachTo: document.body,
      props: { columns: ["name"], rows: [{ name: "Original" }] },
      slots: { cell: () => h("input") },
    });
    try {
      const input = wrapper.get<HTMLInputElement>("tbody input");
      input.element.focus();
      await input.setValue("Unsubmitted");
      await wrapper.setProps({ rows: [{ name: "Replacement" }] });
      await nextTick();
      expect(wrapper.get<HTMLInputElement>("tbody input").element.value).toBe("");
      expect(document.activeElement === wrapper.get(".j3-switch").element).toBe(true);
    } finally {
      wrapper.unmount();
    }
  });

  it("keeps a stacked slot draft in its logical column when selection and column order change", async () => {
    const wrapper = mount(J3DataTable, {
      props: { columns: ["name", "code"], rows: [{ name: "Original", code: "A" }], stack: true, virtual: true },
      slots: { cell: () => h("input") },
    });
    try {
      const input = wrapper.get<HTMLInputElement>('td[data-column="name"] input');
      await input.setValue("Unsubmitted");
      await wrapper.setProps({ columns: ["code", "name"], selectRows: true });
      const current = wrapper.get<HTMLInputElement>('td[data-column="name"] input');
      expect(current.element === input.element).toBe(true);
      expect(current.element.value).toBe("Unsubmitted");
      expect(wrapper.get<HTMLInputElement>('td[data-column="code"] input').element.value).toBe("");
    } finally {
      wrapper.unmount();
    }
  });

  it.each([20, 201])("reserves a removed repeat's selected fallback among %i rows until reconciliation", async (count) => {
    const rows = makeRows(count);
    rows[0] = rows[1] = { supplier: "Repeated" };
    const wrapper = mount(J3DataTable, {
      props: { columns: ["supplier"], rows, selectRows: true },
    });
    try {
      await wrapper.findAll("tbody button")[1]!.trigger("click");
      expect(wrapper.emitted("update:selected")).toEqual([[[1]]]);
      await wrapper.setProps({ selected: [1] });
      const replacement = { supplier: "Replacement" };
      await wrapper.setProps({ rows: [rows[0]!, replacement, ...rows.slice(2)] });
      expect(wrapper.find('tr[aria-selected="true"]').exists()).toBe(false);
      expect(wrapper.find(".j3-data-table-bulk").exists()).toBe(false);
      expect(wrapper.emitted("update:selected")?.at(-1)).toEqual([[]]);
      await wrapper.setProps({ rows: [rows[0]!, replacement, rows[1]!, ...rows.slice(2)] });
      expect(wrapper.findAll("tbody tr")[2]!.attributes("aria-selected")).toBe("true");
      expect(wrapper.findAll('tr[aria-selected="true"]')).toHaveLength(1);
      await wrapper.setProps({ selected: [] });
      expect(wrapper.find('tr[aria-selected="true"]').exists()).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });

  it("does not reuse a retired checkbox in a retained short result", async () => {
    const rows = makeRows(201);
    rows[0] = { supplier: "Special" };
    const wrapper = mount(J3DataTable, {
      attachTo: document.body,
      props: { columns: ["supplier"], rows, filterable: true, selectRows: true, selected: [0] },
    });
    try {
      await wrapper.get(".j3-search-field input").setValue("Special");
      const checkbox = wrapper.get<HTMLButtonElement>("tbody button").element;
      checkbox.focus();
      await wrapper.setProps({ rows: [{ supplier: "Special replacement" }, ...rows.slice(1)] });
      await nextTick();
      expect(wrapper.get("tbody button").attributes("aria-checked")).toBe("false");
      expect(wrapper.get("tbody button").element === checkbox).toBe(false);
      expect(document.activeElement === wrapper.get(".j3-switch").element).toBe(true);
    } finally {
      wrapper.unmount();
    }
  });

  it.each([20, 201])("selects just one occurrence of a repeated keyless object among %i rows", async (count) => {
    const rows = makeRows(count);
    rows[0] = rows[1] = { supplier: "Unassigned" };
    const wrapper = mount(J3DataTable, { props: { columns: ["supplier"], rows, selectRows: true } });
    try {
      await wrapper.get("tbody button").trigger("click");
      const selected = wrapper.emitted<[number[]]>("update:selected")![0]![0];
      expect(selected).toEqual([0]);
      await wrapper.setProps({ selected });
      expect(wrapper.findAll('tbody button[aria-checked="true"]')).toHaveLength(1);
      expect(wrapper.findAll('tbody tr[aria-selected="true"]')).toHaveLength(1);
      await wrapper.findAll("tbody button")[1]!.trigger("click");
      expect(wrapper.emitted("update:selected")?.at(-1)).toEqual([[0, 1]]);
    } finally {
      wrapper.unmount();
    }
  });

  it.each([199, 200, 201])("follows a displaced fallback owner when growing from %i rows", async (count) => {
    const rows = makeRows(count);
    rows[0] = { supplier: "Original" };
    const wrapper = mount(J3DataTable, {
      attachTo: document.body,
      props: { columns: ["supplier"], rows, selectRows: true },
    });
    try {
      wrapper.get<HTMLButtonElement>("tbody button").element.focus();
      await wrapper.setProps({ rows: [...rows, { id: 0, supplier: "New" }] });
      await nextTick();
      await nextTick();
      const current = wrapper.get<HTMLButtonElement>("tbody button");
      expect(document.activeElement === current.element).toBe(true);
      expect(current.element.closest("tr")?.textContent).toContain("Original");
      await current.trigger("click");
      expect(wrapper.emitted("update:selected")).toEqual([[[1]]]);
    } finally {
      wrapper.unmount();
    }
  });

  it("returns focus to the toolbar when a removed fallback owner's key is reused", async () => {
    const rows = makeRows(200);
    rows[0] = { supplier: "Original" };
    const wrapper = mount(J3DataTable, {
      attachTo: document.body,
      props: { columns: ["supplier"], rows, selectRows: true },
    });
    try {
      wrapper.get<HTMLButtonElement>("tbody button").element.focus();
      await wrapper.setProps({ rows: [{ id: 0 }, ...rows.slice(1), { id: "extra" }] });
      await nextTick();
      expect(document.activeElement === wrapper.get(".j3-switch").element).toBe(true);
    } finally {
      wrapper.unmount();
    }
  });

  it.each([Infinity, -Infinity, NaN])("resolves a legacy selected ID of %s to its unique fallback", async (id) => {
    const rows = makeRows(201);
    rows[0] = { id };
    rows[1] = { id: 0 };
    const wrapper = mount(J3DataTable, { props: { columns: ["id"], rows, selectRows: true, selected: [id] } });
    try {
      expect(wrapper.get("tbody button").attributes("aria-checked")).toBe("true");
      expect(wrapper.get(".j3-data-table-bulk-count").text()).toBe("1 selected item");
      await wrapper.get(".j3-data-table-bulk-apply").trigger("click");
      expect(wrapper.emitted("bulk")).toEqual([[[1]]]);
      await wrapper.get("tbody button").trigger("click");
      expect(wrapper.emitted("update:selected")?.at(-1)).toEqual([[]]);
    } finally {
      wrapper.unmount();
    }
  });

  it("excludes ambiguous and absent non-finite IDs from counts and bulk actions", async () => {
    const rows = makeRows(201);
    rows[0] = { id: NaN };
    rows[1] = { id: NaN };
    const wrapper = mount(J3DataTable, {
      props: { columns: ["id"], rows, selectRows: true, selected: [NaN, Infinity, "ORD-00004"] },
    });
    try {
      expect(wrapper.get(".j3-data-table-bulk-count").text()).toBe("1 selected item");
      await wrapper.get(".j3-data-table-bulk-apply").trigger("click");
      expect(wrapper.emitted("bulk")).toEqual([[["ORD-00004"]]]);
      await wrapper.setProps({ selected: [NaN, Infinity] });
      expect(wrapper.find(".j3-data-table-bulk").exists()).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });

  it("keeps focus and a stable finite fallback key for controlled selection of a NaN ID", async () => {
    const rows = makeRows(201);
    rows[0] = { id: Number.NaN };
    rows[1] = { id: 0 };
    const selected = ref<Array<string | number>>([]);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const wrapper = mount(() => h(J3DataTable, {
      columns: ["id"], rows, selectRows: true, selected: selected.value,
      "onUpdate:selected": (keys: Array<string | number>) => { selected.value = keys; },
    }), { attachTo: document.body });
    try {
      const first = wrapper.get<HTMLButtonElement>("tbody button");
      first.element.focus();
      await first.trigger("click");
      await nextTick();
      expect(document.activeElement === first.element).toBe(true);
      expect(first.attributes("aria-checked")).toBe("true");
      expect(selected.value).toEqual([1]);
      expect(warn.mock.calls.some(([message]) => /invalid vnode key/i.test(String(message)))).toBe(false);
    } finally {
      warn.mockRestore();
      wrapper.unmount();
    }
  });

  it("skips sparse source holes before counting, indexing and selecting real rows", async () => {
    const rows = makeRows(201);
    delete rows[175];
    const html = await renderToString(h(J3DataTable, { columns: ["id"], rows }));
    expect(html).not.toContain("aria-rowcount");
    expect(html.match(/ORD-\d+/g)).toHaveLength(200);
    rows.push({ id: "Last" });
    const wrapper = mount(J3DataTable, { props: { columns: ["id"], rows, rowKey: "id", selectRows: true } });
    try {
      expect(wrapper.get("table").attributes("aria-rowcount")).toBe("202");
      wrapper.vm.scrollToIndex(200);
      await nextTick();
      await wrapper.get('tr[data-row-index="200"] button').trigger("click");
      expect(wrapper.emitted("update:selected")).toEqual([[["Last"]]]);
    } finally {
      wrapper.unmount();
    }
  });

  it.each(["splice", "replace", "filter", "splice-copy", "sorted"])("retains the surviving occurrence's draft and selection after %s", async (method) => {
    const same = { name: "Repeated" };
    const rows = ref([same, { id: "B", name: "Middle" }, same]);
    const sorted = ref(false);
    const selected = ref<Array<string | number>>([]);
    const table = mount(() => h(J3DataTable, {
      rows: rows.value, columns: ["name"], selectRows: true, selected: selected.value,
      sort: sorted.value ? { key: "name", direction: "desc" as const } : undefined,
      "onUpdate:selected": (keys: Array<number | string>) => { selected.value = keys; },
    }, { cell: () => h("input") }), { attachTo: document.body });
    try {
      const inputs = table.findAll<HTMLInputElement>("tbody input");
      await inputs[0]!.setValue("Earlier");
      await inputs[2]!.setValue("Surviving");
      await table.findAll('tbody [role="checkbox"]')[2]!.trigger("click");
      if (method === "sorted") {
        sorted.value = true;
        rows.value = rows.value.slice(1);
      }
      if (method === "splice") rows.value.splice(0, 1);
      if (method === "replace") rows.value = rows.value.slice(1);
      if (method === "filter") rows.value = rows.value.filter((_, i) => i !== 0);
      if (method === "splice-copy") {
        const copy = [...rows.value];
        copy.splice(0, 1);
        rows.value = copy;
      }
      await nextTick();
      const index = method === "sorted" ? 0 : 1;
      const survivor = table.findAll<HTMLInputElement>("tbody input")[index]!;
      expect.soft(survivor.element.value).toBe("Surviving");
      expect.soft(survivor.element === inputs[2]!.element).toBe(true);
      expect(table.findAll('tbody [role="checkbox"]')[index]!.attributes("aria-checked")).toBe("true");
    } finally { table.unmount(); }
  });

  it("remaps both selected owners when a new ID takes another selected fallback", async () => {
    const rows = ref<Array<{ id?: number; name: string }>>([{ name: "A" }, { name: "B" }]);
    const table = mount(J3DataTable, {
      props: { columns: ["name"], rows: rows.value, selectRows: true, selected: [0, 1] },
    });
    const checks = () => table.findAll('tbody [role="checkbox"]').map((el) => el.attributes("aria-checked"));
    try {
      rows.value[0]!.id = 1;
      await nextTick();
      expect.soft(table.emitted("update:selected")).toEqual([[[1, 2]]]);
      expect.soft(checks()).toEqual(["true", "true"]);
      await table.get(".j3-data-table-bulk-apply").trigger("click");
      expect.soft(table.emitted("bulk")).toEqual([[[1, 2]]]);
      await table.setProps({ selected: [0, 1] });
      expect.soft(checks()).toEqual(["true", "true"]);
      await table.setProps({ selected: [1, 2] });
      expect(checks()).toEqual(["true", "true"]);
      await table.get(".j3-data-table-bulk-apply").trigger("click");
      expect(table.emitted("bulk")?.at(-1)).toEqual([[1, 2]]);
    } finally { table.unmount(); }
  });

  it("matches a middle occurrence by surviving neighbors across source replacement and insertion", async () => {
    const same = { name: "Repeated" };
    const left = { id: "L" };
    const right = { id: "R" };
    const table = mount(J3DataTable, {
      props: { columns: ["name"], rows: [same, left, same, right, same], selectRows: true, selected: [2] },
      slots: { cell: () => h("input") },
    });
    try {
      const editor = table.findAll<HTMLInputElement>("tbody input")[2]!;
      await editor.setValue("Middle");
      await table.setProps({ rows: [{ ...left }, same, { ...right }] });
      expect(table.findAll("tbody input")[1]!.element === editor.element).toBe(true);
      await table.setProps({ rows: [same, left, same, right] });
      expect(table.findAll("tbody input")[2]!.element === editor.element).toBe(true);
      expect(table.get('tr[aria-selected="true"] input').element === editor.element).toBe(true);
      expect(editor.element.value).toBe("Middle");
    } finally { table.unmount(); }
  });

  it("keeps equal occurrences in source order through in-place sorting and removal of the second", async () => {
    const same = { name: "Repeated" };
    const rows = ref([same, { id: "B", name: "Middle" }, same]);
    const table = mount(J3DataTable, {
      props: { columns: ["name"], rows: rows.value, selectRows: true, selected: [0] },
      slots: { cell: () => h("input") },
    });
    try {
      const inputs = table.findAll<HTMLInputElement>("tbody input");
      await inputs[0]!.setValue("First");
      await inputs[2]!.setValue("Second");
      rows.value.sort((a, b) => a.name.localeCompare(b.name));
      await nextTick();
      expect(table.findAll<HTMLInputElement>("tbody input").map((el) => el.element.value)).toEqual(["", "First", "Second"]);
      rows.value.splice(2, 1);
      await nextTick();
      expect(table.get('tr[aria-selected="true"] input').element === inputs[0]!.element).toBe(true);
      expect(table.emitted("update:selected")).toBeUndefined();
    } finally { table.unmount(); }
  });

  it("uses surviving repeated neighbors as anchors when removing the first occurrence", async () => {
    const same = { name: "Repeated" };
    const neighbor = { name: "Neighbor" };
    const table = mount(J3DataTable, {
      props: { columns: ["name"], rows: [same, neighbor, same, neighbor], selectRows: true, selected: [2] },
      slots: { cell: () => h("input") },
    });
    try {
      const editor = table.findAll<HTMLInputElement>("tbody input")[2]!;
      await editor.setValue("Surviving");
      await table.setProps({ rows: [neighbor, same, neighbor] });
      expect(table.findAll("tbody input")[1]!.element === editor.element).toBe(true);
      expect(table.get('tr[aria-selected="true"] input').element === editor.element).toBe(true);
    } finally { table.unmount(); }
  });

  it("accepts remapped selection in the parent's order without reordering the emitted keys", async () => {
    const rows = ref<Array<{ id?: number; name: string }>>([{ name: "A" }, { name: "B" }, { name: "C" }]);
    const table = mount(J3DataTable, {
      props: { columns: ["name"], rows: rows.value, selectRows: true, selected: [0, 1, 2] },
    });
    try {
      rows.value[0]!.id = 1;
      rows.value[1]!.id = 2;
      await nextTick();
      expect(table.emitted("update:selected")).toEqual([[[1, 2, 3]]]);
      await table.setProps({ selected: [3, 2, 1] });
      expect.soft(table.findAll('tbody tr[aria-selected="true"]')).toHaveLength(3);
      await table.get(".j3-data-table-bulk-apply").trigger("click");
      expect(table.emitted("bulk")).toEqual([[[3, 2, 1]]]);
    } finally { table.unmount(); }
  });

  it.each([2, 3, 5])("retains drafts across %i overlapping groups of repeated references", async (count) => {
    const repeated = Array.from({ length: count }, (_, i) => ({ name: String(i) }));
    const rows = [repeated[0]!, { id: "anchor", name: "C" }, ...repeated.slice(1), ...repeated];
    const selected = repeated.map((_, i) => count + 1 + i);
    const table = mount(J3DataTable, {
      props: { columns: ["name"], rows, selectRows: true, selected },
      slots: { cell: () => h("input") },
    });
    try {
      const editors = table.findAll<HTMLInputElement>("tbody input");
      for (const [i, editor] of editors.entries()) await editor.setValue("Draft " + i);
      await table.setProps({ rows: rows.filter((_, i) => i === 1 || i > count) });
      const after = table.findAll<HTMLInputElement>("tbody input");
      expect(after.map((e) => e.element.value)).toEqual(["Draft 1", ...selected.map((i) => "Draft " + i)]);
      expect(table.findAll('tbody tr[aria-selected="true"]')).toHaveLength(count);
      expect(table.emitted("update:selected")).toBeUndefined();
    } finally { table.unmount(); }
  });

  it("keeps the draft when a row with an ID is replaced by a new object with the same ID", async () => {
    const table = mount(J3DataTable, {
      props: { columns: ["name"], rows: [{ id: 0, name: "Original" }] },
      slots: { cell: () => h("input") },
    });
    try {
      await table.get("tbody input").setValue("Unsubmitted");
      await table.setProps({ rows: [{ id: 0, name: "Updated" }] });
      expect(table.get<HTMLInputElement>("tbody input").element.value).toBe("Unsubmitted");
    } finally { table.unmount(); }
  });

  it("does not count rows of a window when a search leaves an empty table", async () => {
    const html = await renderToString(h(J3DataTable, {
      rows: makeRows(10_000), rowKey: "id", columns: ["id"], query: "no such order", virtual: true,
    }));
    expect(html).toContain("No matching rows");
    expect(html).not.toContain("aria-rowcount");
    expect(html).not.toContain("aria-rowindex");
  });

  it.each(["reverse", "sort", "swap"])("keeps the draft and selection of rows without an ID through an in-place %s", async (how) => {
    const rows = ref([{ name: "C" }, { name: "B" }, { name: "A" }]);
    const table = mount(J3DataTable, {
      props: { columns: ["name"], rows: rows.value, selectRows: true, selected: [2] },
      slots: { cell: () => h("input") },
    });
    try {
      const editor = table.findAll<HTMLInputElement>("tbody input")[2]!;
      await editor.setValue("Unsubmitted");
      if (how === "reverse") rows.value.reverse();
      if (how === "sort") rows.value.sort((a, b) => a.name.localeCompare(b.name));
      if (how === "swap") {
        const last = rows.value[2]!;
        rows.value[2] = rows.value[0]!;
        rows.value[0] = last;
      }
      await nextTick();
      expect(table.findAll("tbody input")[0]!.element === editor.element).toBe(true);
      expect(editor.element.value).toBe("Unsubmitted");
      expect(table.findAll("tbody tr").map((row) => row.attributes("aria-selected"))).toEqual(["true", undefined, undefined]);
      expect(table.emitted("update:selected")).toBeUndefined();
    } finally { table.unmount(); }
  });

  it("does not give a new row the selected number of a removed row that had it as its ID", async () => {
    const table = mount(J3DataTable, {
      props: { columns: ["name"], rows: [{ id: 1, name: "Old" }, { id: 2, name: "Stays" }], selectRows: true, selected: [1] },
    });
    try {
      await table.setProps({ rows: [{ id: 2, name: "Stays" }, { name: "New" }] });
      expect(table.findAll('tbody tr[aria-selected="true"]')).toHaveLength(0);
      await table.setProps({ rows: [{ id: 2, name: "Stays" }] });
      await table.setProps({ rows: [{ id: 2, name: "Stays" }, { name: "Newer" }] });
      expect(table.findAll('tbody tr[aria-selected="true"]')).toHaveLength(0);
    } finally { table.unmount(); }
  });

  it("reads a selection that arrives together with new rows as meant for those rows", async () => {
    const kept = { name: "Kept" };
    const table = mount(J3DataTable, { props: { columns: ["name"], rows: [kept], selectRows: true, selected: [] } });
    try {
      await table.setProps({ selected: [0], rows: [kept, { id: 0, name: "New" }] });
      expect(table.findAll("tbody tr").map((row) => row.attributes("aria-selected"))).toEqual([undefined, "true"]);
      expect(table.emitted("update:selected")).toBeUndefined();
    } finally { table.unmount(); }
  });

  it.each<{ before: number[]; after: number[]; shown: Array<string | undefined> }>([
    { before: [0], after: [1], shown: [undefined, "true"] },
    { before: [0], after: [0, 1], shown: ["true", "true"] },
    { before: [], after: [0], shown: ["true", undefined] },
  ])("numbers new rows by the selection they came with: $before to $after", async ({ before, after, shown }) => {
    const table = mount(J3DataTable, { props: { columns: ["name"], rows: [{ name: "A" }], selectRows: true, selected: before } });
    try {
      await table.setProps({ rows: [{ name: "C" }, { name: "D" }], selected: after });
      expect(table.findAll("tbody tr").map((row) => row.attributes("aria-selected"))).toEqual(shown);
      expect(table.emitted("update:selected")).toBeUndefined();
      await table.get(".j3-data-table-bulk-apply").trigger("click");
      expect(table.emitted("bulk")).toEqual([[after]]);
    } finally { table.unmount(); }
  });

  it("does not number an added row like a removed one that is still in a new selection", async () => {
    const [a, b] = [{ name: "A" }, { name: "B" }];
    const table = mount(J3DataTable, { props: { columns: ["name"], rows: [a, b], selectRows: true, selected: [0, 1] } });
    try {
      await table.setProps({ rows: [b, { name: "New" }], selected: [0] });
      expect(table.findAll("tbody tr").map((row) => row.attributes("aria-selected"))).toEqual([undefined, undefined]);
    } finally { table.unmount(); }
  });

  it("follows a row that gets an ID while another row is selected", async () => {
    const rows = ref<Array<{ id?: number; name: string }>>([{ name: "A" }, { name: "B" }]);
    const table = mount(J3DataTable, { props: { columns: ["name"], rows: rows.value, selectRows: true, selected: [0] } });
    try {
      rows.value[0]!.id = 10;
      await table.setProps({ selected: [0, 1] });
      expect(table.findAll("tbody tr").map((row) => row.attributes("aria-selected"))).toEqual(["true", "true"]);
      expect(table.emitted("update:selected")).toEqual([[[10, 1]]]);
    } finally { table.unmount(); }
  });

  it.each(["Clear selection", "the parent"])("does not take a new selection for a late answer after %s cleared it", async (how) => {
    const table = mount(J3DataTable, { props: { columns: ["name"], rows: [{ name: "A" }], selectRows: true, selected: [] as number[] } });
    try {
      await table.get("tbody button.j3-checkbox-control").trigger("click");
      expect(table.emitted("update:selected")).toEqual([[[0]]]);
      await table.setProps({ selected: [0] });
      if (how === "Clear selection") await table.get(".j3-data-table-bulk-clear").trigger("click");
      await table.setProps({ selected: [] });
      const reports = table.emitted("update:selected")!.length;
      await table.setProps({ rows: [{ name: "C" }], selected: [0] });
      expect(table.findAll("tbody tr").map((row) => row.attributes("aria-selected"))).toEqual(["true"]);
      expect(table.emitted("update:selected")).toHaveLength(reports);
    } finally { table.unmount(); }
  });

  it("follows the last report when the parent skipped an earlier one", async () => {
    const rows = ref<Array<{ id?: number; name: string }>>([{ name: "A" }, { name: "B" }]);
    const table = mount(J3DataTable, {
      props: { columns: ["name"], rows: rows.value, selectRows: true, selected: [0, 1] },
    });
    try {
      rows.value[0]!.id = 1;
      rows.value[1]!.id = 2;
      await nextTick();
      expect(table.emitted("update:selected")).toEqual([[[1, 2]]]);
      await table.findAll("tbody tr")[1]!.get("button.j3-checkbox-control").trigger("click");
      expect(table.emitted("update:selected")!.at(-1)).toEqual([[1]]);
      await table.setProps({ selected: [1] });
      expect(table.findAll("tbody tr").map((row) => row.attributes("aria-selected"))).toEqual(["true", undefined]);
    } finally { table.unmount(); }
  });

  it("tells two copies of an object apart after it loses its ID", async () => {
    const same = ref<{ id?: string; name: string }>({ id: "x", name: "Same" });
    const rows = [same.value, same.value];
    const table = mount(J3DataTable, { props: { columns: ["name"], rows, selectRows: true, selected: [] } });
    try {
      delete same.value.id;
      await nextTick();
      await table.findAll("tbody tr")[1]!.get("button.j3-checkbox-control").trigger("click");
      await table.setProps({ selected: table.emitted("update:selected")!.at(-1)![0] as number[] });
      expect(table.findAll("tbody tr").map((row) => row.attributes("aria-selected"))).toEqual([undefined, "true"]);
    } finally { table.unmount(); }
  });

  it("reads a copy of the same selection as no new selection when the rows are replaced", async () => {
    const table = mount(J3DataTable, { props: { columns: ["name"], rows: [{ name: "A" }], selectRows: true, selected: [0] } });
    try {
      await table.setProps({ rows: [{ name: "C" }], selected: [0] });
      expect(table.find('tr[aria-selected="true"]').exists()).toBe(false);
      expect(table.emitted("update:selected")).toEqual([[[]]]);
    } finally { table.unmount(); }
  });

  it("keeps the tick on its row when a new ID takes its number and the parent passes a copy of the selection", async () => {
    const a = { name: "A" };
    const table = mount(J3DataTable, { props: { columns: ["name"], rows: [a] as J3TableRow[], selectRows: true, selected: [0] } });
    try {
      await table.setProps({ rows: [a, { id: 0, name: "New" }], selected: [0] });
      expect(table.findAll("tbody tr").map((row) => row.attributes("aria-selected"))).toEqual(["true", undefined]);
      expect(table.emitted("update:selected")).toEqual([[[1]]]);
      await table.setProps({ selected: [0] });
      expect(table.findAll("tbody tr").map((row) => row.attributes("aria-selected"))).toEqual(["true", undefined]);
    } finally { table.unmount(); }
  });

  it("still knows its last report after the parent rendered a copy of the old selection", async () => {
    const rows = ref<Array<{ id?: number; name: string }>>([{ name: "A" }, { name: "B" }]);
    const table = mount(J3DataTable, {
      props: { columns: ["name"], rows: rows.value, selectRows: true, selected: [0, 1] },
    });
    try {
      rows.value[0]!.id = 1;
      rows.value[1]!.id = 2;
      await nextTick();
      await table.findAll("tbody tr")[1]!.get("button.j3-checkbox-control").trigger("click");
      expect(table.emitted("update:selected")!.at(-1)).toEqual([[1]]);
      await table.setProps({ selected: [0, 1] });
      await table.setProps({ selected: [1] });
      expect(table.findAll("tbody tr").map((row) => row.attributes("aria-selected"))).toEqual(["true", undefined]);
    } finally { table.unmount(); }
  });

  it("does not give a returning row the number that another row got while it was away", async () => {
    const [a, c] = [{ name: "A" }, { name: "C" }];
    const table = mount(J3DataTable, { props: { columns: ["name"], rows: [a], selectRows: true, selected: [] as number[] } });
    try {
      await table.setProps({ rows: [c] });
      await table.get("tbody button.j3-checkbox-control").trigger("click");
      expect(table.emitted("update:selected")).toEqual([[[0]]]);
      await table.setProps({ selected: [0] });
      await table.setProps({ rows: [a, c] });
      expect(table.findAll("tbody tr").map((row) => row.attributes("aria-selected"))).toEqual([undefined, "true"]);
      expect(table.emitted("update:selected")).toHaveLength(1);
    } finally { table.unmount(); }
  });

  const ticks = (table: { element: Element }) =>
    [...table.element.querySelectorAll("tbody tr")].map((row) => row.getAttribute("aria-selected") ?? undefined);

  it("keeps a tick when a removed row comes back with an ID, or after a row with its number as ID", async () => {
    const [a, c]: J3TableRow[] = [{ name: "A" }, { name: "C" }];
    const table = mount(J3DataTable, { props: { columns: ["name"], rows: [a!], selectRows: true, selected: [] as number[] } });
    try {
      await table.setProps({ rows: [c!] });
      await table.setProps({ selected: [0] });
      Object.assign(a!, { id: 10 });
      await table.setProps({ rows: [c!, a!] });
      expect(ticks(table)).toEqual(["true", undefined]);
      expect(table.emitted("update:selected")).toBeUndefined();
    } finally { table.unmount(); }
    const b = { name: "B" };
    const second = mount(J3DataTable, { props: { columns: ["name"], rows: [b] as J3TableRow[], selectRows: true, selected: [] as number[] } });
    try {
      await second.setProps({ rows: [] });
      await second.setProps({ rows: [{ id: 0, name: "X" }] });
      await second.setProps({ selected: [0] });
      await second.setProps({ rows: [b] });
      expect(ticks(second)).toEqual([undefined]);
    } finally { second.unmount(); }
  });

  it.each([
    { ticked: 0, shown: undefined, reported: [] },
    { ticked: 2, shown: "true", reported: [10] },
  ])("follows the listed copy when a repeated object gets an ID (copy $ticked ticked)", async ({ ticked, shown, reported }) => {
    const same = ref<J3TableRow>({ name: "Same" });
    const other = { id: "B", name: "Other" };
    const table = mount(J3DataTable, {
      props: { columns: ["name"], rows: [same.value, other, same.value], selectRows: true, selected: [ticked] },
    });
    try {
      await table.setProps({ rows: [other, same.value] });
      Object.assign(same.value, { id: 10 });
      await nextTick();
      expect(ticks(table)).toEqual([undefined, shown]);
      expect(table.emitted("update:selected")?.at(-1)).toEqual([reported]);
    } finally { table.unmount(); }
  });

  it("reads a late answer as meant for the rows of its report", async () => {
    const a = { name: "A" };
    const table = mount(J3DataTable, { props: { columns: ["name"], rows: [a] as J3TableRow[], selectRows: true, selected: [] as number[] } });
    try {
      await table.get("tbody button.j3-checkbox-control").trigger("click");
      expect(table.emitted("update:selected")).toEqual([[[0]]]);
      await table.setProps({ rows: [a, { id: 0, name: "New" }] });
      await table.setProps({ selected: [0] });
      expect(ticks(table)).toEqual(["true", undefined]);
      expect(table.emitted("update:selected")?.at(-1)).toEqual([[1]]);
      await table.setProps({ selected: [1] });
      expect(ticks(table)).toEqual(["true", undefined]);
      expect(table.emitted("update:selected")).toHaveLength(2);
    } finally { table.unmount(); }
  });

  it("does not tick a row that came between a click and its answer", async () => {
    const table = mount(J3DataTable, { props: { columns: ["name"], rows: [{ name: "A" }], selectRows: true, selected: [] as number[] } });
    try {
      await table.get("tbody button.j3-checkbox-control").trigger("click");
      await table.setProps({ rows: [{ name: "C" }] });
      await table.setProps({ selected: [0] });
      expect(ticks(table)).toEqual([undefined]);
      expect(table.emitted("update:selected")?.at(-1)).toEqual([[]]);
    } finally { table.unmount(); }
  });

  it("keeps both ticks when the parent answers two quick clicks one after the other", async () => {
    const table = mount(J3DataTable, {
      props: { columns: ["name"], rows: [{ name: "A" }, { name: "B" }] as J3TableRow[], selectRows: true, selected: [] as number[] },
    });
    try {
      await table.findAll("tbody button.j3-checkbox-control")[0]!.trigger("click");
      await table.setProps({ selected: [0] });
      await table.findAll("tbody button.j3-checkbox-control")[1]!.trigger("click");
      await table.setProps({ selected: [0, 1] });
      expect(ticks(table)).toEqual(["true", "true"]);
      expect(table.emitted("update:selected")).toEqual([[[0]], [[0, 1]]]);
    } finally { table.unmount(); }
  });

  it("reports the number that a ticked row gets when it loses its ID", async () => {
    const rows = ref<J3TableRow[]>([{ id: 5, name: "A" }]);
    const table = mount(J3DataTable, { props: { columns: ["name"], rows: rows.value, selectRows: true, selected: [5] } });
    try {
      Reflect.deleteProperty(rows.value[0]!, "id");
      await nextTick();
      expect(ticks(table)).toEqual(["true"]);
      expect(table.emitted("update:selected")).toEqual([[[0]]]);
    } finally { table.unmount(); }
  });

  it("keeps the selection while the list is empty and the same rows come back", async () => {
    const rows = [{ name: "A" }];
    const table = mount(J3DataTable, { props: { columns: ["name"], rows, selectRows: true, selected: [0] } });
    try {
      await table.setProps({ rows: [] });
      await table.setProps({ rows });
      expect(ticks(table)).toEqual(["true"]);
      expect(table.emitted("update:selected")).toBeUndefined();
    } finally { table.unmount(); }
  });

  it.each([
    { how: "together with the empty list", selected: [0, 2], shown: ["true", undefined, "true"] },
    { how: "after the empty list", selected: [0, 2], shown: ["true", undefined, "true"] },
    { how: "together with the empty list", selected: [0, 1], shown: ["true", "true", undefined] },
  ])("reads a selection of $selected.length keys set $how as meant for the next rows", async ({ how, selected, shown }) => {
    const table = mount(J3DataTable, {
      props: { columns: ["name"], rows: [{ name: "A" }, { name: "B" }, { name: "C" }] as J3TableRow[], selectRows: true, selected: [] as number[] },
    });
    try {
      await table.get("tbody button.j3-checkbox-control").trigger("click");
      await table.setProps({ selected: [0] });
      if (how.startsWith("after")) await table.setProps({ rows: [] });
      await table.setProps({ rows: [], selected });
      await table.setProps({ rows: [{ name: "D" }, { name: "E" }, { name: "F" }] });
      expect(ticks(table)).toEqual(shown);
      expect(table.emitted("update:selected")).toEqual([[[0]]]);
    } finally { table.unmount(); }
  });

  it.each([
    { how: "with the empty list", steps: [{ rows: [], selected: [0, 2] }, { rows: "back" }] },
    { how: "after the empty list", steps: [{ rows: [] }, { selected: [0, 2] }, { rows: "back" }] },
    { how: "with the returning rows", steps: [{ rows: [] }, { rows: "back", selected: [0, 2] }] },
  ])("reads a selection set $how by place when the same rows return in another order", async ({ steps }) => {
    const rows: J3TableRow[] = [{ name: "A" }, { name: "B" }, { name: "C" }];
    const table = mount(J3DataTable, { props: { columns: ["name"], rows, selectRows: true, selected: [0] as number[] } });
    try {
      for (const step of steps) {
        await table.setProps({ ...step, ...(step.rows ? { rows: step.rows === "back" ? [...rows].reverse() : [] } : {}) } as { rows?: J3TableRow[]; selected?: number[] });
      }
      expect(ticks(table)).toEqual(["true", undefined, "true"]);
      expect(table.emitted("update:selected")).toBeUndefined();
    } finally { table.unmount(); }
  });

  it("ticks no new row when an old selection holds a number through an empty list", async () => {
    const table = mount(J3DataTable, {
      props: { columns: ["name"], rows: [{ name: "A" }] as J3TableRow[], selectRows: true, selected: [0, 2] },
    });
    try {
      await table.setProps({ rows: [] });
      await table.setProps({ rows: [{ name: "D" }, { name: "E" }] });
      expect(ticks(table)).toEqual([undefined, undefined]);
    } finally { table.unmount(); }
  });

  it.each([
    { back: true, shown: ["true"], reported: [[[0]]] },
    { back: false, shown: [undefined], reported: [[[0]], [[]]] },
  ])("keeps a late answer that comes while the list is empty (same row back: $back)", async ({ back, shown, reported }) => {
    const rows: J3TableRow[] = [{ name: "A" }];
    const table = mount(J3DataTable, { props: { columns: ["name"], rows, selectRows: true, selected: [] as number[] } });
    try {
      await table.get("tbody button.j3-checkbox-control").trigger("click");
      await table.setProps({ rows: [] });
      await table.setProps({ selected: [0] });
      expect(table.emitted("update:selected")).toEqual([[[0]]]);
      await table.setProps({ rows: back ? [...rows] : [{ name: "B" }] });
      expect(ticks(table)).toEqual(shown);
      expect(table.emitted("update:selected")).toEqual(reported);
    } finally { table.unmount(); }
  });

  it("skips an undefined entry and still selects the rows after it", async () => {
    const rows = [undefined, { id: "a", name: "A" }, null, { id: "b", name: "B" }] as unknown as J3TableRow[];
    const table = mount(J3DataTable, { props: { columns: ["name"], rows, selectRows: true } });
    try {
      expect(table.findAll("tbody tr")).toHaveLength(2);
      await table.findAll("tbody tr")[1]!.get("button.j3-checkbox-control").trigger("click");
      expect(table.emitted("update:selected")).toEqual([[["b"]]]);
    } finally { table.unmount(); }
  });
});
