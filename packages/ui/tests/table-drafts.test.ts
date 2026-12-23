import { mount } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { describe, expect, it } from "vitest";
import { J3DataTable } from "../src/index";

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
