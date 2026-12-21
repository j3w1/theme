import { mount } from "@vue/test-utils";
import { h, nextTick, ref } from "vue";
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
