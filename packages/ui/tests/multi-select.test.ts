import { describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { nextTick, ref } from "vue";
import UI, {
  J3DataTable,
  J3DocumentGallery,
  J3FileBrowser,
  J3List,
  J3MessageList,
  J3Table,
  J3VirtualList,
  useMultiSelect,
} from "../src/index";

describe("useMultiSelect and standard multi-select across listing components (D-100)", () => {
  it("supports Shift ranges, disabled skipping, filtered Select all, hidden-row pruning, Escape/Done, and announcements", async () => {
    const keys = ref<string[]>(["a", "b", "c", "d", "e"]);
    const disabled = ref(new Set<string>(["c"]));
    const changes: string[][] = [];

    const ms = useMultiSelect<string>({
      enabled: () => true,
      keys: () => keys.value,
      disabledKeys: () => disabled.value,
      onChange: (next) => changes.push(next),
    });

    expect(ms.selecting.value).toBe(false);
    expect(ms.selected.value).toEqual([]);

    // First tick enters selection mode and sets anchor.
    ms.toggle("a");
    expect(ms.selecting.value).toBe(true);
    expect(ms.selected.value).toEqual(["a"]);
    expect(ms.announcement.value).toBe("1 selected");

    // Shift range from a -> d skips disabled c.
    ms.toggle("d", { shiftKey: true });
    expect(ms.selected.value).toEqual(["a", "b", "d"]);
    expect(ms.announcement.value).toBe("3 selected");

    // Filtered Select all selects only visible enabled keys.
    ms.toggleAll(true);
    expect(ms.selected.value).toEqual(["a", "b", "d", "e"]);
    expect(ms.allSelected.value).toBe(true);

    // Narrowing visible keys prunes hidden selected rows automatically.
    keys.value = ["b", "e"];
    await nextTick();
    expect(ms.selected.value).toEqual(["b", "e"]);
    expect(changes.at(-1)).toEqual(["b", "e"]);

    // Escape / clear exits selection mode and clears selection.
    ms.clear();
    expect(ms.selecting.value).toBe(false);
    expect(ms.selected.value).toEqual([]);
    expect(ms.announcement.value).toBe("Selection cleared");
  });

  it("is off by default on every listing component and keeps existing markup unchanged when off", () => {
    const listWrap = mount(J3List, { props: { items: [{ id: "1", title: "Alpha" }] }, global: { plugins: [UI] } });
    expect(listWrap.find(".j3-list-ms-check").exists()).toBe(false);

    const tableWrap = mount(J3Table, {
      props: { columns: ["name"], rows: [{ id: "1", name: "Alpha" }] },
      global: { plugins: [UI] },
    });
    expect(tableWrap.find(".j3-table-ms-check").exists()).toBe(false);

    const dtWrap = mount(J3DataTable, {
      props: { columns: ["name"], rows: [{ id: "1", name: "Alpha" }] },
      global: { plugins: [UI] },
    });
    expect(dtWrap.find(".j3-data-table-bulk").exists()).toBe(false);
    expect(dtWrap.find("tbody .j3-checkbox").exists()).toBe(false);

    const vlWrap = mount(J3VirtualList, {
      props: { items: [{ id: "1", label: "Alpha" }] },
      global: { plugins: [UI] },
    });
    expect(vlWrap.find(".j3-virtual-list-check").exists()).toBe(false);

    const fbWrap = mount(J3FileBrowser, {
      props: { explorer: true, rows: [{ id: "f1", name: "report.pdf" }] },
      global: { plugins: [UI] },
    });
    expect(fbWrap.find(".j3-ex-ms-check").exists()).toBe(false);

    const mlWrap = mount(J3MessageList, {
      props: { messages: [{ id: "m1", body: "Hello" }] },
      global: { plugins: [UI] },
    });
    expect(mlWrap.find(".j3-checkbox").exists()).toBe(false);

    const dgWrap = mount(J3DocumentGallery, {
      props: { items: [{ id: "d1", title: "Invoice" }] },
      global: { plugins: [UI] },
    });
    expect(dgWrap.classes()).not.toContain("j3-doc-gallery--multi-select");
  });

  it("enables unified multiSelect on J3List, J3Table, J3VirtualList, J3FileBrowser, J3MessageList, J3DataTable, and J3DocumentGallery", async () => {
    const items = [
      { id: "r1", title: "Alpha", label: "Alpha", name: "Alpha", body: "Alpha" },
      { id: "r2", title: "Bravo", label: "Bravo", name: "Bravo", body: "Bravo" },
      { id: "r3", title: "Charlie", label: "Charlie", name: "Charlie", body: "Charlie" },
      { id: "r4", title: "Delta", label: "Delta", name: "Delta", body: "Delta" },
    ];

    // J3List: click first checkbox, Shift+click fourth -> selects all 4, Escape exits.
    const listWrap = mount(J3List, { props: { items, multiSelect: true }, global: { plugins: [UI] } });
    const listBoxes = listWrap.findAll(".j3-list-ms-check button[role='checkbox']");
    await listBoxes[0]!.trigger("click");
    await listBoxes[3]!.trigger("click", { shiftKey: true });
    expect(listWrap.emitted("update:selected")?.at(-1)).toEqual([["r1", "r2", "r3", "r4"]]);
    expect(listWrap.find(".j3-ms-bar-count").text()).toBe("4 selected");
    await listWrap.trigger("keydown", { key: "Escape" });
    expect(listWrap.emitted("update:selected")?.at(-1)).toEqual([[]]);
    expect(listWrap.find(".j3-ms-bar").exists()).toBe(false);

    // J3Table (including stack card mode): Shift+click range + Done button.
    const tableWrap = mount(J3Table, {
      props: { columns: ["name"], rows: items, rowKey: "id", stack: true, multiSelect: true },
      global: { plugins: [UI] },
    });
    const tableBoxes = tableWrap.findAll(".j3-table-ms-check button[role='checkbox']");
    await tableBoxes[0]!.trigger("click");
    await tableBoxes[2]!.trigger("click", { shiftKey: true });
    expect(tableWrap.emitted("update:selected")?.at(-1)).toEqual([["r1", "r2", "r3"]]);
    await tableWrap.find(".j3-ms-bar-done").trigger("click");
    expect(tableWrap.emitted("update:selected")?.at(-1)).toEqual([[]]);

    // J3DataTable: multiSelect prop + filtered Select all + pruning hidden rows.
    const dtWrap = mount(J3DataTable, {
      props: { columns: ["name"], rows: items, rowKey: "id", filterable: true, multiSelect: true },
      global: { plugins: [UI] },
    });
    const dtBoxes = dtWrap.findAll("tbody button[role='checkbox']");
    await dtBoxes[0]!.trigger("click");
    await dtBoxes[2]!.trigger("click", { shiftKey: true });
    expect(dtWrap.emitted("update:selected")?.at(-1)).toEqual([["r1", "r2", "r3"]]);
    await dtWrap.find(".j3-search-field input").setValue("Bravo");
    await nextTick();
    expect(dtWrap.emitted("update:selected")?.at(-1)).toEqual([["r2"]]);

    // J3VirtualList: multiSelect Shift range (loads async multi-select engine on demand).
    const vlWrap = mount(J3VirtualList, {
      props: { items, multiSelect: true, height: 200 },
      global: { plugins: [UI] },
    });
    await vi.dynamicImportSettled();
    await flushPromises();
    await nextTick();
    const vlBoxes = vlWrap.findAll(".j3-virtual-list-check button[role='checkbox']");
    await vlBoxes[0]!.trigger("click");
    await vlBoxes[2]!.trigger("click", { shiftKey: true });
    expect(vlWrap.emitted("update:selected")?.at(-1)).toEqual([["r1", "r2", "r3"]]);

    // J3FileBrowser explorer mode: multiSelect Shift range.
    const fbWrap = mount(J3FileBrowser, {
      props: { explorer: true, rows: items, multiSelect: true },
      global: { plugins: [UI] },
    });
    const fbBoxes = fbWrap.findAll(".j3-ex-ms-check button[role='checkbox']");
    await fbBoxes[0]!.trigger("click");
    await fbBoxes[2]!.trigger("click", { shiftKey: true });
    expect(fbWrap.emitted("update:selectedIds")?.at(-1)).toEqual([["r1", "r2", "r3"]]);

    // J3MessageList: multiSelect prop + Shift range.
    const mlWrap = mount(J3MessageList, {
      props: { messages: items, multiSelect: true },
      global: { plugins: [UI] },
    });
    const mlBoxes = mlWrap.findAll(".j3-message-list-slot--can-select button[role='checkbox']");
    await mlBoxes[0]!.trigger("click");
    await mlBoxes[2]!.trigger("click", { shiftKey: true });
    expect(mlWrap.emitted("update:selected")?.at(-1)).toEqual([["r1", "r2", "r3"]]);

    // J3DocumentGallery: multiSelect prop + filter prunes hidden selected rows.
    const dgWrap = mount(J3DocumentGallery, {
      props: { items, multiSelect: true, height: 300 },
      global: { plugins: [UI] },
    });
    const dgBoxes = dgWrap.findAll(".j3-doc-card-check button[role='checkbox']");
    await dgBoxes[0]!.trigger("click");
    await dgBoxes[2]!.trigger("click", { shiftKey: true });
    expect(dgWrap.emitted("update:selected")?.at(-1)).toEqual([["r1", "r2", "r3"]]);
    await dgWrap.find(".j3-search-field input").setValue("Bravo");
    await nextTick();
    expect(dgWrap.emitted("update:selected")?.at(-1)).toEqual([["r2"]]);
  });
});
