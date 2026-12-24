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

describe("static data table draft ownership", () => {
  it("keeps a draft with its column when columns share the same field", async () => {
    const net = { key: "price", label: "Net" };
    const gross = { key: "price", label: "Gross" };
    const table = mount(J3DataTable, {
      attachTo: document.body,
      props: { rows: [{ id: "a", price: 5 }], columns: [net, gross] },
      slots: { cell: () => h("input") },
    });
    try {
      const editor = table.get<HTMLInputElement>('td[data-column="Net"] input');
      editor.element.focus();
      await editor.setValue("Unsubmitted");
      await table.setProps({ columns: [gross, net] });
      const current = table.get<HTMLInputElement>('td[data-column="Net"] input').element;
      expect.soft(current.value).toBe("Unsubmitted");
      expect.soft(document.activeElement === current).toBe(true);
      expect(table.get<HTMLInputElement>('td[data-column="Gross"] input').element.value).toBe("");
    } finally { table.unmount(); }
  });

  it("preserves a markup-only edit and its live range when the search changes", async () => {
    const table = mount(J3DataTable, {
      attachTo: document.body,
      attrs: { contenteditable: "true" },
      props: { rows: [{ id: 1, name: "Original" }], columns: ["name"], query: "Original" },
    });
    const selection = document.getSelection()!;
    try {
      const mark = table.get("tbody mark").element;
      const text = mark.firstChild!;
      const br = document.createElement("br");
      mark.appendChild(br);
      const range = document.createRange();
      range.setStart(text, 2);
      range.setEnd(text, 7);
      selection.removeAllRanges();
      selection.addRange(range);
      await table.setProps({ query: "Orig" });
      expect.soft(br.isConnected).toBe(true);
      await table.setProps({ query: "" });
      expect.soft(br.isConnected).toBe(true);
      expect.soft(text.isConnected).toBe(true);
      expect(selection.getRangeAt(0).startContainer === text).toBe(true);
    } finally { selection.removeAllRanges(); table.unmount(); }
  });

  it("keeps a draft when its column is renamed or another column joins before it", async () => {
    const table = mount(J3DataTable, {
      props: { rows: [{ id: "a", price: 5, name: "A" }], columns: [{ key: "price", label: "Net" }] },
      slots: { cell: () => h("input") },
    });
    try {
      const editor = table.get<HTMLInputElement>("tbody input");
      await editor.setValue("Unsubmitted");
      await table.setProps({ columns: ["name", { key: "price", label: "Total" }] });
      expect(table.get('td[data-column="Total"] input').element === editor.element).toBe(true);
    } finally { table.unmount(); }
  });

  it("still updates the highlight of cells nobody edited in an editable table", async () => {
    const table = mount(J3DataTable, {
      attachTo: document.body,
      attrs: { contenteditable: "true" },
      props: { rows: [{ id: 1, name: "Original" }, { id: 2, name: "Origin" }], columns: ["name"], query: "Origin" },
    });
    try {
      table.findAll("tbody mark")[0]!.element.appendChild(document.createElement("br"));
      await table.setProps({ query: "Orig" });
      expect(table.findAll("tbody mark").map((mark) => mark.text())).toEqual(["Origin", "Orig"]);
      await table.setProps({ query: "" });
      expect(table.findAll("tbody mark")).toHaveLength(1);
      expect(table.findAll("tbody td").map((cell) => cell.text())).toEqual(["Original", "Origin"]);
    } finally { table.unmount(); }
  });

  it.each(["attribute", "ancestor"])("keeps a cell edited before the first search (editable by %s)", async (by) => {
    const host = document.body.appendChild(document.createElement("div"));
    if (by === "ancestor") host.setAttribute("contenteditable", "true");
    const table = mount(J3DataTable, {
      attachTo: host,
      attrs: by === "attribute" ? { contenteditable: "true" } : {},
      props: { rows: [{ id: 1, name: "Original" }, { id: 2, name: "Origin" }], columns: ["name"] },
    });
    try {
      await nextTick();
      const [first, second] = table.findAll("tbody td").map((cell) => cell.element);
      const text = [...first!.childNodes].find((node) => node.textContent === "Original")!;
      text.textContent = "Original draft";
      const mark = first!.appendChild(document.createElement("b"));
      await table.setProps({ query: "Orig" });
      expect(first!.textContent).toBe("Original draft");
      expect(text.isConnected && mark.isConnected).toBe(true);
      expect(second!.querySelector("mark")?.textContent).toBe("Orig");
      await table.setProps({ query: "" });
      expect(first!.textContent).toBe("Original draft");
      expect(second!.textContent).toBe("Origin");
      expect(second!.querySelector("mark")).toBeNull();
    } finally {
      table.unmount();
      host.remove();
    }
  });

  it.each([undefined, true])("keeps the unsaved contenteditable draft and range on the static table (virtual=%s)", async (virtual) => {
    const wrapper = mount(J3DataTable, {
      attachTo: document.body,
      props: { rows: makeRows(201), columns: ["id"], query: "ORD-000", virtual },
      slots: { cell: () => h("div", { contenteditable: "true" }, "Draft") },
    });
    const selection = document.getSelection()!;
    try {
      const table = wrapper.get("table").element;
      const editor = wrapper.get<HTMLElement>("tbody [contenteditable]").element;
      editor.focus();
      editor.textContent = "Draft with changes";
      editor.dispatchEvent(new Event("input", { bubbles: true }));
      const text = editor.firstChild!;
      const range = document.createRange();
      range.setStart(text, 2);
      range.setEnd(text, 7);
      selection.removeAllRanges();
      selection.addRange(range);
      for (const [query, count] of [["", 201], ["ORD-000", 99]] as const) {
        await wrapper.setProps({ query });
        await nextTick();
        const current = wrapper.get<HTMLElement>("tbody [contenteditable]").element;
        expect(current.textContent).toBe("Draft with changes");
        expect(current === editor && document.activeElement === editor).toBe(true);
        const saved = selection.getRangeAt(0);
        expect(saved.startContainer === text && saved.endContainer === text).toBe(true);
        expect([saved.startOffset, saved.endOffset]).toEqual([2, 7]);
        expect(wrapper.get("table").element === table).toBe(true);
        expect(wrapper.find(".j3-data-table-window").exists()).toBe(false);
        expect(wrapper.findAll("tbody tr")).toHaveLength(count);
      }
    } finally {
      selection.removeAllRanges();
      wrapper.unmount();
    }
  });

  it("preserves the native highlighted draft and range while filtering other editable cells", async () => {
    const rows = [{ id: 1, name: "Original", code: "Original" }, ...makeRows(200)];
    const wrapper = mount(J3DataTable, {
      attachTo: document.body,
      attrs: { contenteditable: "true" },
      props: { columns: ["name", "code"], rows, query: "Original", virtual: true },
    });
    const selection = document.getSelection()!;
    try {
      const cell = wrapper.get<HTMLElement>('td[data-column="name"]').element;
      const mark = wrapper.get("tbody mark").element;
      mark.textContent = "Unsubmitted";
      const text = mark.firstChild!;
      const range = document.createRange();
      range.setStart(text, 2);
      range.setEnd(text, 7);
      selection.removeAllRanges();
      selection.addRange(range);
      await wrapper.setProps({ query: "" });
      expect(wrapper.findAll("tbody tr")).toHaveLength(201);
      expect(wrapper.get('td[data-column="name"]').element === cell).toBe(true);
      expect(cell.textContent).toBe("Unsubmitted");
      expect(wrapper.find('td[data-column="code"] mark').exists()).toBe(false);
      await wrapper.setProps({ query: "Orig", columns: ["name", "code", "id"] });
      expect(wrapper.get('td[data-column="code"] mark').text()).toBe("Orig");
      expect(cell.textContent).toBe("Unsubmitted");
      const saved = selection.getRangeAt(0);
      expect(saved.startContainer === text && saved.endContainer === text).toBe(true);
      expect([saved.startOffset, saved.endOffset]).toEqual([2, 7]);
    } finally {
      selection.removeAllRanges();
      wrapper.unmount();
    }
  });

  it("inherits an editable ancestor and preserves direct native edits through inline filters", async () => {
    const outer = document.createElement("div");
    outer.setAttribute("contenteditable", "");
    document.body.append(outer);
    const wrapper = mount(J3DataTable, {
      attachTo: outer,
      props: { columns: [{ key: "id", filter: true }], rows: makeRows(201), filterable: true, virtual: true },
    });
    try {
      await nextTick();
      expect(wrapper.findAll("tbody tr")).toHaveLength(201);
      const cell = wrapper.get("tbody td").element;
      cell.textContent = "Unsubmitted";
      await wrapper.setProps({ filters: { id: "ORD-00001" } });
      expect(wrapper.get("tbody td").text()).toBe("Unsubmitted");
      expect(wrapper.get("tbody td").element === cell).toBe(true);
    } finally {
      wrapper.unmount();
      outer.remove();
    }
  });

  it.each([
    ["joins", ["Net"], ["Net", "Gross"], "Net"],
    ["joins before it", ["Net"], ["Gross", "Net"], "Net"],
    ["leaves", ["Net", "Gross"], ["Net"], "Net"],
    ["stays while this one is renamed", ["Net", "Gross"], ["Total", "Gross"], "Total"],
  ])("keeps a draft and focus when another column on the same field %s", async (_, before, after, label) => {
    const columns = (labels: string[]) => labels.map((name) => ({ key: "price", label: name }));
    const table = mount(J3DataTable, {
      attachTo: document.body,
      props: { rows: [{ id: "a", price: 5 }], columns: columns(before) },
      slots: { cell: () => h("input") },
    });
    try {
      const editor = table.get<HTMLInputElement>('td[data-column="Net"] input');
      editor.element.focus();
      await editor.setValue("Unsubmitted");
      await table.setProps({ columns: columns(after) });
      expect(table.get(`td[data-column="${label}"] input`).element === editor.element).toBe(true);
      expect(editor.element.value).toBe("Unsubmitted");
      expect(document.activeElement === editor.element).toBe(true);
    } finally { table.unmount(); }
  });

  it.each(["", "Orig"])("keeps a cell edited after the table became editable in an update (first search %j)", async (query) => {
    const table = mount(J3DataTable, {
      attachTo: document.body,
      props: { rows: [{ id: 1, name: "Original" }, { id: 2, name: "Origin" }], columns: ["name"], query },
    });
    try {
      await table.setProps({ contenteditable: "true" } as Record<string, unknown>);
      await nextTick();
      const cell = table.get("tbody td").element;
      const draft = cell.appendChild(document.createElement("b"));
      draft.textContent = " draft";
      await table.setProps({ query: query ? "" : "Orig" });
      expect(cell.textContent).toBe("Original draft");
      expect(draft.isConnected).toBe(true);
    } finally { table.unmount(); }
  });
});
