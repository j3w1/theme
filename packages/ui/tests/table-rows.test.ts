import { mount } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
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

describe("data table rows: empty entries, replaced rows and empty results", () => {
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
