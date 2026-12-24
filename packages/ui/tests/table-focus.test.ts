import { mount } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { describe, expect, it } from "vitest";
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

describe("data table focus through updates", () => {
  it("hands focus to the toolbar when filtering out a focused static slot control", async () => {
    const wrapper = mount(J3DataTable, {
      attachTo: document.body,
      props: {
        columns: ["supplier"], rows: [{ supplier: "Original" }, ...makeRows(200)],
        filterable: true, query: "Original",
      },
      slots: { cell: () => h("button", "Edit") },
    });
    try {
      const edit = wrapper.get<HTMLButtonElement>("tbody button").element;
      edit.focus();
      await wrapper.setProps({ query: "Orig" });
      await nextTick();
      expect(document.activeElement === edit).toBe(true);
      await wrapper.setProps({ query: "Supplier" });
      await nextTick();
      expect(wrapper.findAll("tbody tr")).toHaveLength(200);
      expect(document.activeElement === wrapper.get(".j3-switch").element).toBe(true);
    } finally {
      wrapper.unmount();
    }
  });

  it("hands focus back when a filtered row contains a nested table action", async () => {
    const wrapper = mount(J3DataTable, {
      attachTo: document.body,
      props: { columns: ["supplier"], rows: [{ supplier: "Original" }, ...makeRows(200)], filterable: true, query: "Original" },
      slots: { cell: () => h("table", [h("tbody", [h("tr", [h("td", [h("button", "Edit")])])])]) },
    });
    try {
      const edit = wrapper.get<HTMLButtonElement>("tbody td table button").element;
      edit.focus();
      await wrapper.setProps({ query: "Orig" });
      await nextTick();
      expect(document.activeElement === edit).toBe(true);
      await wrapper.setProps({ query: "Supplier" });
      await nextTick();
      expect(document.activeElement === wrapper.get(".j3-switch").element).toBe(true);
    } finally {
      wrapper.unmount();
    }
  });

  it("keeps checkbox focus when hiding numbers while clearing a controlled query", async () => {
    const wrapper = mount(J3DataTable, {
      attachTo: document.body,
      props: { columns: ["id"], rows: makeRows(201), selectRows: true, showNumbers: true, query: "ORD-000" },
      slots: { cell: () => h("button", "Edit") },
    });
    try {
      wrapper.get<HTMLButtonElement>("tbody .j3-checkbox-control").element.focus();
      await wrapper.setProps({ query: "", showNumbers: false });
      await nextTick();
      expect(document.activeElement === wrapper.get("tbody .j3-checkbox-control").element).toBe(true);
    } finally {
      wrapper.unmount();
    }
  });

  it("keeps the sorted header focused when the table changes shells and column order", async () => {
    const wrapper = mount(J3DataTable, {
      attachTo: document.body,
      props: { columns: ["id", "supplier"], rows: makeRows(201), query: "ORD-000" },
    });
    try {
      wrapper.get<HTMLButtonElement>("thead button").element.focus();
      await wrapper.setProps({ columns: ["supplier", "id"], query: "", sort: { key: "id", direction: "desc" } });
      await nextTick();
      expect(document.activeElement === wrapper.get('th[aria-sort="descending"] button').element).toBe(true);
    } finally {
      wrapper.unmount();
    }
  });

  it("retains the same inline filter and caret when column positions change across shells", async () => {
    const columns = [{ key: "id", filter: true }, { key: "supplier", filter: true }];
    const wrapper = mount(J3DataTable, {
      attachTo: document.body,
      props: { columns, rows: makeRows(201), filterable: true, filters: { id: "ORD" } },
    });
    try {
      const input = wrapper.get<HTMLInputElement>("thead input").element;
      input.focus();
      input.setSelectionRange(1, 2);
      await wrapper.setProps({ columns: [...columns].reverse(), query: "ORD-000" });
      await nextTick();
      const current = wrapper.get<HTMLInputElement>("thead th:last-child input").element;
      expect(document.activeElement === current).toBe(true);
      expect([current.selectionStart, current.selectionEnd]).toEqual([1, 2]);
    } finally {
      wrapper.unmount();
    }
  });

  it("keeps tracking a focused row through successive short results in the retained shell", async () => {
    const wrapper = mount(J3DataTable, {
      attachTo: document.body,
      props: { columns: ["id"], rows: makeRows(201), selectRows: true, filterable: true },
    });
    try {
      await wrapper.get(".j3-search-field input").setValue("ORD-000");
      const first = wrapper.get<HTMLButtonElement>("tbody button").element;
      first.focus();
      await wrapper.setProps({ query: "ORD-00001" });
      await nextTick();
      expect(document.activeElement === first).toBe(true);
      await wrapper.setProps({ query: "ORD-00002" });
      await nextTick();
      expect(document.activeElement === wrapper.get(".j3-switch").element).toBe(true);
    } finally {
      wrapper.unmount();
    }
  });

  it("keeps an inline filter focused across the threshold and returns focus when a row disappears", async () => {
    const wrapper = mount(J3DataTable, {
      attachTo: document.body,
      props: { columns: [{ key: "id", filter: "text" }], rows: makeRows(201), rowKey: "id", filterable: true, selectRows: true },
    });
    try {
      const input = wrapper.get<HTMLInputElement>("thead input");
      input.element.focus();
      await input.setValue("ORD-00001");
      expect(document.activeElement === input.element).toBe(true);
      expect(wrapper.findAll("tbody tr")).toHaveLength(1);
      expect(wrapper.get("table").attributes("aria-rowcount")).toBeUndefined();
      await input.setValue("");
      expect(wrapper.get("table").attributes("aria-rowcount")).toBe("203");
      wrapper.get<HTMLButtonElement>("tbody button").element.focus();
      await wrapper.setProps({ query: "unmatched" });
      await nextTick();
      expect(document.activeElement === wrapper.get(".j3-switch").element).toBe(true);
    } finally {
      wrapper.unmount();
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

  it("hands focus to the toolbar when the focused row action disappears", async () => {
    const table = mount(J3DataTable, {
      attachTo: document.body,
      props: { columns: ["id"], rows: [{ id: "a", open: true }, { id: "b", open: true }] },
      slots: { cell: ({ row }: { row: Record<string, unknown> }) => row.open ? h("button", "Close") : "Closed" },
    });
    try {
      table.get<HTMLButtonElement>("tbody button").element.focus();
      await table.setProps({ rows: [{ id: "a", open: false }, { id: "b", open: true }] });
      expect(document.activeElement === table.get(".j3-switch").element).toBe(true);
    } finally { table.unmount(); }
  });

  it("restores a contenteditable host without tabindex and leaves navigation to the editor", async () => {
    const wrapper = mount(J3DataTable, {
      attachTo: document.body,
      props: { columns: ["id"], rows: makeRows(201), query: "ORD-000" },
      slots: { cell: () => h("div", { contenteditable: "true" }, "Draft") },
    });
    try {
      const editor = wrapper.get<HTMLElement>("tbody [contenteditable]");
      editor.element.focus();
      expect(document.activeElement === editor.element).toBe(true);
      await wrapper.setProps({ query: "" });
      await nextTick();
      const current = wrapper.get<HTMLElement>("tbody [contenteditable]");
      expect(document.activeElement === current.element).toBe(true);
      const key = new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true });
      current.element.dispatchEvent(key);
      await nextTick();
      expect(key.defaultPrevented).toBe(false);
      expect(document.activeElement === current.element).toBe(true);
    } finally {
      wrapper.unmount();
    }
  });

  it.each([false, true])("preserves the inline filter selection across a shell change (initially windowed %s)", async (long) => {
    const wrapper = mount(J3DataTable, {
      attachTo: document.body,
      props: {
        columns: [{ key: "id", filter: "text" }], rows: makeRows(201), rowKey: "id", filterable: true,
        filters: { id: long ? "ORD" : "OxRD" },
      },
    });
    try {
      const input = wrapper.get<HTMLInputElement>("thead input").element;
      input.focus();
      if (long) {
        input.setSelectionRange(0, 2, "backward");
        await wrapper.setProps({ filters: { id: "OxRD" } });
      } else {
        input.value = "ORD";
        input.setSelectionRange(1, 1);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }
      await nextTick();
      await nextTick();
      const current = wrapper.get<HTMLInputElement>("thead input").element;
      expect(current === input).toBe(true);
      expect(document.activeElement === current).toBe(true);
      expect([current.selectionStart, current.selectionEnd]).toEqual(long ? [0, 2] : [1, 1]);
      if (long) expect(current.selectionDirection).toBe("backward");
    } finally {
      wrapper.unmount();
    }
  });

  it("leaves the caret at the end when the parent formats a value typed at the end", async () => {
    const table = mount(J3DataTable, {
      attachTo: document.body,
      props: { columns: [{ key: "id", filter: "text" }], rows: makeRows(3), rowKey: "id", filterable: true, filters: { id: "1000" } },
    });
    try {
      const input = table.get<HTMLInputElement>("thead input").element;
      input.focus();
      input.setSelectionRange(4, 4);
      await table.setProps({ filters: { id: "1,000" } });
      await nextTick();
      expect(input.value).toBe("1,000");
      expect([input.selectionStart, input.selectionEnd]).toEqual([5, 5]);
    } finally { table.unmount(); }
  });
});
