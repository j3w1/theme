import { mount } from "@vue/test-utils";
import { h, nextTick, ref, Teleport } from "vue";
import { describe, expect, it } from "vitest";
import { J3DataTable } from "../src/index";

describe("static data table draft ownership", () => {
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

});

describe("data table ownership through updates", () => {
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

  it("switches out of a forced window when only an ancestor becomes editable", async () => {
    const ancestor = document.createElement("div");
    ancestor.setAttribute("contenteditable", "false");
    document.body.append(ancestor);
    const rows = [{ name: "Original" }, ...Array.from({ length: 200 }, (_, id) => ({ id, name: "Other" }))];
    const table = mount(J3DataTable, { attachTo: ancestor, props: { rows, columns: ["name"], virtual: true } });
    try {
      expect(table.find(".j3-data-table-window").exists()).toBe(true);
      ancestor.setAttribute("contenteditable", "true");
      await nextTick();
      await nextTick();
      expect.soft(table.findAll("tbody tr")).toHaveLength(201);
      const cell = table.get("tbody td").element;
      cell.textContent = "Draft";
      await table.setProps({ query: "Orig" });
      expect(table.get("tbody td").text()).toBe("Draft");
      expect(table.get("tbody td").element === cell).toBe(true);
    } finally {
      table.unmount();
      ancestor.remove();
    }
  });

  it("leaves keys with a nested data table and hands off when its outer row disappears", async () => {
    const inner = [{ name: "Inside" }];
    const table = mount(J3DataTable, {
      attachTo: document.body,
      props: { columns: ["name"], rows: [{ name: "Original" }, { name: "Other" }] },
      slots: { cell: () => h(J3DataTable, { columns: ["name"], rows: inner }, {
        cell: () => h("button", "Edit"),
      }) },
    });
    try {
      const edit = table.get<HTMLButtonElement>("tbody .j3-data-table tbody button").element;
      edit.focus();
      expect(edit.dispatchEvent(new KeyboardEvent("keydown", { key: "End", cancelable: true, bubbles: true }))).toBe(true);
      await table.setProps({ query: "Orig" });
      await nextTick();
      expect(document.activeElement === edit).toBe(true);
      await table.setProps({ query: "Other" });
      await nextTick();
      expect(document.activeElement === table.get(".j3-switch").element).toBe(true);
    } finally { table.unmount(); }
  });

  it("keeps focus and range on a moved slot input without overriding another control", async () => {
    const table = mount(J3DataTable, {
      attachTo: document.body,
      props: {
        columns: ["name"], rows: ["AAA", "BBB", "CCC"].map((name) => ({ name })),
        sort: { key: "name", direction: "asc" },
      },
      slots: { cell: () => h("input") },
    });
    try {
      const editor = table.findAll<HTMLInputElement>("tbody input")[2]!.element;
      editor.focus();
      editor.value = "Unsaved";
      editor.setSelectionRange(1, 4, "backward");
      await table.setProps({ sort: { key: "name", direction: "desc" } });
      await nextTick();
      expect(table.get("tbody input").element === editor).toBe(true);
      expect(editor.value).toBe("Unsaved");
      expect(document.activeElement === editor).toBe(true);
      expect([editor.selectionStart, editor.selectionEnd, editor.selectionDirection]).toEqual([1, 4, "backward"]);
      const other = table.get<HTMLElement>(".j3-switch").element;
      await table.setProps({ sort: { key: "name", direction: "asc" } });
      other.focus();
      await nextTick();
      expect(document.activeElement === other).toBe(true);
    } finally { table.unmount(); }
  });
});

describe("controlled ownership across changes", () => {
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

  it.each([false, true])("tracks the new Teleport target when editable at arrival is %s", async (alreadyEditable) => {
    const first = document.body.appendChild(document.createElement("section"));
    const second = document.body.appendChild(document.createElement("section"));
    second.setAttribute("contenteditable", String(alreadyEditable));
    const rows = Array.from({ length: 201 }, (_, id) => ({ id }));
    const move = ref(false);
    const table = mount(() => h(Teleport, { to: move.value ? second : first }, [
      h(J3DataTable, { columns: ["id"], rows, virtual: true }),
    ]));
    try {
      expect(first.querySelector(".j3-data-table-window")).not.toBeNull();
      move.value = true;
      await nextTick();
      await nextTick();
      if (!alreadyEditable) {
        expect(second.querySelector(".j3-data-table-window")).not.toBeNull();
        second.setAttribute("contenteditable", "true");
        await nextTick();
        await nextTick();
      }
      expect(second.querySelectorAll("tbody tr")).toHaveLength(201);
      second.setAttribute("contenteditable", "false");
      first.setAttribute("contenteditable", "true");
      await nextTick();
      await nextTick();
      expect(second.querySelector(".j3-data-table-window")).not.toBeNull();
    } finally { table.unmount(); first.remove(); second.remove(); }
  });
});

describe("table editing context", () => {
  it.each(["portal", "shadow", "slot"])("uses the live %s ancestry after a wrapper moves", async (mode) => {
    const first = document.body.appendChild(document.createElement("section"));
    const destination = document.body.appendChild(document.createElement("section"));
    const host = first.appendChild(document.createElement("div"));
    const target = mode === "portal" ? destination : destination.attachShadow({ mode: "open" });
    if (mode === "slot") target.appendChild(document.createElement("slot"));
    const rows = Array.from({ length: 201 }, (_, id) => ({ id }));
    const table = mount(J3DataTable, { attachTo: host, props: { columns: ["id"], rows, virtual: true } });
    try {
      expect(table.find(".j3-data-table-window").exists()).toBe(true);
      (mode === "slot" ? destination : target).appendChild(host);
      await nextTick();
      await nextTick();
      destination.setAttribute("contenteditable", "true");
      await nextTick();
      await nextTick();
      expect(table.findAll("tbody tr")).toHaveLength(201);
    } finally {
      table.unmount();
      first.remove();
      destination.remove();
    }
  });
});

it("responds to a direct contenteditable change on the mounted table root", async () => {
  const rows = Array.from({ length: 201 }, (_, id) => ({ id }));
  const table = mount(J3DataTable, { attachTo: document.body, props: { columns: ["id"], rows, virtual: true } });
  try {
    expect(table.find(".j3-data-table-window").exists()).toBe(true);
    table.element.setAttribute("contenteditable", "plaintext-only");
    await nextTick();
    await nextTick();
    expect(table.findAll("tbody tr")).toHaveLength(201);
    table.element.removeAttribute("contenteditable");
    await nextTick();
    await nextTick();
    expect(table.find(".j3-data-table-window").exists()).toBe(true);
  } finally { table.unmount(); }
});
