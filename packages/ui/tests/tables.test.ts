import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { createSSRApp, defineComponent, h, nextTick, reactive, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, {
  J3DataTable,
  J3FilterBar,
  J3Provider,
  J3Table,
  type J3TableColumn,
  type J3TableRow,
  type J3TableSort,
} from "../src/index";
import {
  isTableMoneyCell,
  paginationTokens,
  resolveTableMoneyKind,
  TABLE_NEUTRAL_MONEY_KINDS,
  tableColumnKey,
  tableFillIndex,
} from "../src/metadata/tables";
import {
  filterTableRows,
  formatTableCellText,
  tableCountText,
} from "../src/primitives/table-rules";

const sampleColumns: J3TableColumn[] = [
  { key: "id", label: "Order" },
  { key: "supplier", label: "Supplier", fill: true },
  { key: "items", label: "Items", numeric: true },
];

const sampleRows: J3TableRow[] = [
  { id: "R14", supplier: "North Pier", items: 18 },
  { id: "R15", supplier: "Alder Quay", items: 8 },
  { id: "R16", supplier: "Pine Basin", items: 42 },
];

function withProvider(render: () => ReturnType<typeof h>, providerProps: Record<string, unknown> = {}) {
  return mount(defineComponent({
    setup() {
      return () => h(J3Provider, providerProps, render);
    },
  }));
}

describe("tables metadata helpers", () => {
  it("computes flexible fill index from explicit fill or last non-numeric non-fixed column", () => {
    expect(tableFillIndex(sampleColumns, false)).toBe(1);
    expect(tableFillIndex(sampleColumns, true)).toBe(2);
    expect(tableFillIndex([
      { key: "id", label: "ID", width: 80 },
      { key: "name", label: "Name" },
      { key: "amount", label: "Amount", numeric: true, money: true },
    ], false)).toBe(1);
    expect(tableFillIndex([{ key: "a", numeric: true }, { key: "b", numeric: true }], false)).toBe(-1);
  });

  it("formats cell text, counts, exact-first filtering and pagination ellipsis tokens", () => {
    expect(formatTableCellText("")).toBe("—");
    expect(formatTableCellText(null)).toBe("—");
    expect(formatTableCellText(1240)).toBe("1,240");
    expect(tableCountText(1, "selected item")).toBe("1 selected item");
    expect(tableCountText(3, "selected item")).toBe("3 selected items");
    expect(filterTableRows(["J3Table", "J3Tabs", "J3Button"], "tab", (v) => v)).toEqual(["J3Table", "J3Tabs"]);
    expect(filterTableRows(["J3Table", "J3Tabs", "J3Button"], "jtb", (v) => v)).toEqual(["J3Table", "J3Tabs"]);
    expect(paginationTokens(1, 3)).toEqual([1, 2, 3]);
    expect(paginationTokens(1, 8)).toEqual([1, 2, "…", 8]);
    expect(paginationTokens(4, 8)).toEqual([1, "…", 3, 4, 5, "…", 8]);
    expect(paginationTokens(8, 8)).toEqual([1, "…", 7, 8]);
  });

  it("identifies money cells and preserves neutral money kinds over row direction", () => {
    const amountCol: J3TableColumn = { key: "amount", label: "Amount", numeric: true };
    const totalCol: J3TableColumn = { key: "total", label: "Total", money: "balance" };
    expect(isTableMoneyCell(amountCol, 120)).toBe(true);
    expect(isTableMoneyCell(totalCol, 0)).toBe(true);
    expect(isTableMoneyCell(totalCol, "120")).toBe(false);
    expect(isTableMoneyCell({ key: "count", numeric: true }, 12)).toBe(false);

    for (const kind of TABLE_NEUTRAL_MONEY_KINDS) {
      expect(resolveTableMoneyKind(amountCol, { amount: 20, kind, direction: "out" })).toBe(kind);
    }
    expect(resolveTableMoneyKind(amountCol, { amount: 20, direction: "in" })).toBe("in");
    expect(resolveTableMoneyKind(totalCol, { total: 20 })).toBe("balance");
  });

  it("resolves column keys with value and id fallbacks before label (v1.38 parts.js:6)", () => {
    expect(tableColumnKey({ key: "order_id", value: "v", id: "i", label: "Order" })).toBe("order_id");
    expect(tableColumnKey({ value: "order_val", id: "i", label: "Order" })).toBe("order_val");
    expect(tableColumnKey({ id: "order_id_only", label: "Order" })).toBe("order_id_only");
    expect(tableColumnKey({ label: "Order" })).toBe("Order");
  });
});

describe("J3Table", () => {
  it("renders static rows inside horizontal J3ScrollArea with fill index, numeric alignment and showNumbers", () => {
    const wrapper = withProvider(() =>
      h(J3Table, {
        label: "Order totals",
        columns: sampleColumns,
        rows: sampleRows,
        showNumbers: true,
        selected: ["R15"],
      }),
    );

    const wrap = wrapper.find(".j3-table-wrap");
    expect(wrap.exists()).toBe(true);
    expect(wrap.attributes("data-j3-cmp")).toBe("J3Table");
    const table = wrapper.find("table.j3-table");
    expect(table.attributes("aria-label")).toBe("Order totals");
    expect(table.attributes("data-fill")).toBe("2");

    const headers = wrapper.findAll("thead th");
    expect(headers.map((th) => th.text())).toEqual(["#", "Order", "Supplier", "Items"]);
    expect(headers[0]!.classes()).toContain("j3-table-numeric");
    expect(headers[2]!.attributes("data-flexible")).toBe("");
    expect(headers[3]!.classes()).toContain("j3-table-numeric");

    const rows = wrapper.findAll("tbody tr");
    expect(rows).toHaveLength(3);
    expect(rows[0]!.findAll("td")[0]!.text()).toBe("1");
    expect(rows[1]!.attributes("aria-selected")).toBe("true");
    expect(rows[0]!.attributes("aria-selected")).toBeUndefined();
  });

  it("renders collapsed aria-hidden inert columnSet tbody for stable column widths", () => {
    const wrapper = withProvider(() =>
      h(J3Table, {
        label: "Components",
        columns: sampleColumns,
        rows: [sampleRows[0]!],
        columnSet: sampleRows,
      }),
    );

    const colSet = wrapper.find("tbody.j3-table-column-set");
    expect(colSet.exists()).toBe(true);
    expect(colSet.attributes("aria-hidden")).toBe("true");
    expect(colSet.attributes("inert")).toBeDefined();
    expect(colSet.findAll("tr")).toHaveLength(3);
  });

  it("renders J3Money cells for amount/money columns and honours neutralKinds over direction", () => {
    const wrapper = withProvider(() =>
      h(J3Table, {
        label: "Statement",
        columns: [
          { key: "title", label: "Entry" },
          { key: "amount", label: "Amount (USD)", numeric: true },
        ],
        rows: [
          { id: 1, title: "Loan", amount: 1800, kind: "loan" },
          { id: 2, title: "Fee", amount: 20, kind: "fee", direction: "out" },
          { id: 3, title: "Refund", amount: 80, kind: "refund", direction: "in" },
          { id: 4, title: "Credit", amount: -150, kind: "credit", direction: "out" },
          { id: 5, title: "Payment", amount: 450, direction: "in" },
          { id: 6, title: "Unavailable", amount: 420, disabled: true },
        ],
      }),
    );

    const moneys = wrapper.findAll(".j3-money");
    expect(moneys).toHaveLength(6);
    // Neutral kinds keep neutral styling (never tinted in/out) even when direction is present.
    expect(moneys[0]!.attributes("data-money")).toBe("neutral");
    expect(moneys[1]!.attributes("data-money")).toBe("neutral");
    expect(moneys[2]!.attributes("data-money")).toBe("neutral");
    expect(moneys[3]!.attributes("data-money")).toBe("neutral");
    expect(moneys[4]!.attributes("data-money")).toBe("in");
    expect(moneys[5]!.attributes("aria-disabled")).toBe("true");
    expect(wrapper.findAll("tbody tr")[5]!.attributes("aria-disabled")).toBe("true");
  });

  it("renders loading skeleton, error state with retry emit, empty fallback and phone-stack mode", async () => {
    const loading = withProvider(() => h(J3Table, { label: "Orders", columns: sampleColumns, loading: true }));
    const skeleton = loading.find(".j3-table-skeleton");
    expect(skeleton.exists()).toBe(true);
    expect(skeleton.attributes("role")).toBe("status");
    expect(skeleton.attributes("aria-label")).toBe("Orders: loading rows");
    expect(skeleton.findAll(".j3-table-skeleton-cell")).toHaveLength(12);

    const onRetry = vi.fn();
    const errored = withProvider(() =>
      h(J3Table, { label: "Orders", columns: sampleColumns, error: "Orders unavailable", onRetry }),
    );
    expect(errored.find(".j3-table-error").exists()).toBe(true);
    expect(errored.text()).toContain("Orders unavailable");
    await errored.find(".j3-error-state-retry").trigger("click");
    expect(onRetry).toHaveBeenCalledTimes(1);

    const empty = withProvider(() =>
      h(J3Table, { label: "Orders", columns: sampleColumns, rows: [], empty: "No rows to display." }),
    );
    expect(empty.find(".j3-table-empty-row").text()).toBe("No rows to display.");
    expect(empty.find(".j3-table-empty-row td").attributes("colspan")).toBe("3");

    const stacked = withProvider(() =>
      h(J3Table, { label: "Orders", columns: sampleColumns, rows: [sampleRows[0]!], stack: true }),
    );
    expect(stacked.find("table.j3-table").classes()).toContain("j3-table--stack");
    expect(stacked.find("tbody td").attributes("data-column")).toBe("Order");
  });

  it("supports custom default, header, filters, cell, row and empty slots and selectable propagation", () => {
    const customSlots = withProvider(() =>
      h(
        J3Table,
        { label: "Custom", columns: sampleColumns, rows: [sampleRows[0]!], selectable: "all" },
        {
          header: ({ column }: { column: J3TableColumn }) => `H:${typeof column === "string" ? column : column.label}`,
          filters: () => h("tr", { class: "custom-filters" }, [h("th", { colspan: 3 }, "Filter row")]),
          cell: ({ value }: { value: unknown }) => `[${String(value)}]`,
        },
      ),
    );
    expect(customSlots.find("table.j3-table").attributes("data-j3-selectable")).toBe("all");
    expect(customSlots.find("thead th").text()).toBe("H:Order");
    expect(customSlots.find("tr.custom-filters").exists()).toBe(true);
    expect(customSlots.find("tbody td").text()).toBe("[R14]");

    const customRow = withProvider(() =>
      h(
        J3Table,
        { label: "Row slot", columns: sampleColumns, rows: [sampleRows[0]!] },
        { row: ({ row }: { row: J3TableRow }) => h("td", { colspan: 3 }, `Row:${String(row.id)}`) },
      ),
    );
    expect(customRow.find("tbody td").text()).toBe("Row:R14");

    const customDefault = withProvider(() =>
      h(J3Table, { label: "Raw" }, { default: () => h("tbody", [h("tr", [h("td", "Raw cell")])]) }),
    );
    expect(customDefault.find("tbody td").text()).toBe("Raw cell");
  });
});

describe("J3DataTable", () => {
  const columns: J3TableColumn[] = [
    { key: "id", label: "Component", filter: "text" },
    { key: "group", label: "Group", filter: ["Navigation", "Data display", "Actions"] },
    { key: "states", label: "States", numeric: true },
  ];

  const rows: J3TableRow[] = [
    { id: "J3Tabs", group: "Navigation", states: 7 },
    { id: "J3Table", group: "Data display", states: 5 },
    { id: "J3DataTable", group: "Data display", states: 8 },
    { id: "J3Button", group: "Actions", states: 6, disabled: true },
    { id: "J3Menu", group: "Navigation", states: 4 },
  ];

  it("filters via toolbar J3SearchField when no column defines filter and highlights matches with J3Match", async () => {
    const queries: string[] = [];
    const wrapper = withProvider(() =>
      h(J3DataTable, {
        label: "Orders",
        columns: sampleColumns,
        rows: sampleRows,
        filterable: true,
        "onUpdate:query": (q: string) => queries.push(q),
      }),
    );

    const search = wrapper.find(".j3-search-field input");
    expect(search.exists()).toBe(true);
    expect(wrapper.find(".j3-data-table-filters").exists()).toBe(false);

    await search.setValue("alder");
    await nextTick();
    expect(queries).toEqual(["alder"]);
    expect(wrapper.findAll("tbody tr")).toHaveLength(1);
    expect(wrapper.find("tbody tr").text()).toContain("Alder Quay");
    expect(wrapper.find("mark.j3-match").exists()).toBe(true);

    // Fuzzy fallback when direct substring has no match.
    await search.setValue("npir");
    await nextTick();
    expect(wrapper.findAll("tbody tr")).toHaveLength(1);
    expect(wrapper.find("tbody tr").text()).toContain("North Pier");
  });

  it("renders inline column filters (J3TextField and J3Select) and omits toolbar search", async () => {
    const filterUpdates: Array<Record<string, unknown>> = [];
    const wrapper = withProvider(() =>
      h(J3DataTable, {
        label: "Component states",
        columns,
        rows,
        filterable: true,
        filters: { id: "tab", group: "" },
        "onUpdate:filters": (next: Record<string, unknown>) => filterUpdates.push(next),
      }),
    );

    expect(wrapper.find(".j3-search-field").exists()).toBe(false);
    expect(wrapper.find(".j3-data-table-filters").exists()).toBe(true);
    expect(wrapper.findAll("tbody tr")).toHaveLength(3); // J3Tabs, J3Table, J3DataTable
    expect(wrapper.find("mark.j3-match").exists()).toBe(true);

    const textFilter = wrapper.find(".j3-data-table-filters input");
    await textFilter.setValue("data");
    await nextTick();
    expect(filterUpdates.at(-1)).toEqual({ id: "data", group: "" });
    expect(wrapper.findAll("tbody tr")).toHaveLength(1);
    expect(wrapper.find("tbody tr").text()).toContain("J3DataTable");
  });

  it("sorts columns with aria-sort and arrow left of numeric header and right of text header", async () => {
    const sorts: Array<{ key: string; direction: string }> = [];
    const wrapper = withProvider(() =>
      h(J3DataTable, {
        label: "Orders",
        columns: [
          { key: "id", label: "Order" },
          { key: "supplier", label: "Supplier", sortable: false },
          { key: "items", label: "Items", numeric: true },
        ],
        rows: sampleRows,
        "onUpdate:sort": (next: { key: string; direction: string }) => sorts.push(next),
      }),
    );

    const headers = wrapper.findAll("thead th");
    expect(headers[1]!.find("button.j3-table-sort-btn").exists()).toBe(false);
    expect(headers[1]!.text()).toBe("Supplier");

    const idSortBtn = headers[0]!.find("button.j3-table-sort-btn");
    await idSortBtn.trigger("click");
    await nextTick();
    expect(sorts.at(-1)).toEqual({ key: "id", direction: "asc" });
    expect(headers[0]!.attributes("aria-sort")).toBe("ascending");
    expect(idSortBtn.text()).toBe("Order ↑");

    await idSortBtn.trigger("click");
    await nextTick();
    expect(sorts.at(-1)).toEqual({ key: "id", direction: "desc" });
    expect(headers[0]!.attributes("aria-sort")).toBe("descending");
    expect(idSortBtn.text()).toBe("Order ↓");
    expect(wrapper.findAll("tbody tr")[0]!.text()).toContain("R16");

    const numSortBtn = headers[2]!.find("button.j3-table-sort-btn");
    await numSortBtn.trigger("click");
    await nextTick();
    expect(headers[2]!.attributes("aria-sort")).toBe("ascending");
    expect(numSortBtn.text()).toBe("↑ Items");
    expect(wrapper.findAll("tbody tr")[0]!.text()).toContain("8");
  });

  it("handles row selection, indeterminate select-all, disabled rows (A31), bulk actions and Clear selection", async () => {
    let selected: Array<string | number> = ["J3Tabs"];
    const bulkEvents: Array<Array<string | number>> = [];
    const wrapper = mount(defineComponent({
      setup() {
        return () => h(J3Provider, null, () =>
          h(J3DataTable, {
            label: "Components",
            columns,
            rows,
            selectRows: true,
            selected,
            bulkLabel: "Archive",
            "onUpdate:selected": (next: Array<string | number>) => {
              selected = next;
              wrapper.vm.$forceUpdate();
            },
            onBulk: (ids: Array<string | number>) => bulkEvents.push(ids),
          }),
        );
      },
    }));

    // Bulk bar shows count, custom bulkLabel, and Clear selection.
    const bulk = wrapper.find(".j3-data-table-bulk");
    expect(bulk.exists()).toBe(true);
    expect(bulk.find(".j3-data-table-bulk-count").text()).toBe("1 selected item");
    expect(bulk.find(".j3-data-table-bulk-apply").text()).toBe("Archive");

    // Header select-all checkbox is indeterminate (1 of 4 enabled rows selected).
    const headerCheck = wrapper.find("thead th button.j3-checkbox-control");
    expect(headerCheck.attributes("aria-checked")).toBe("mixed");

    // Disabled row (J3Button, index 3) has aria-disabled="true" and a disabled checkbox (A31).
    const bodyRows = wrapper.findAll("tbody tr");
    expect(bodyRows[3]!.attributes("aria-disabled")).toBe("true");
    const disabledCheck = bodyRows[3]!.find("button.j3-checkbox-control");
    expect(disabledCheck.attributes("disabled")).toBeDefined();

    // Clicking Apply emits bulk with selected keys.
    await bulk.find(".j3-data-table-bulk-apply").trigger("click");
    expect(bulkEvents).toEqual([["J3Tabs"]]);

    // Clicking select-all selects all enabled rows and skips disabled J3Button.
    await headerCheck.trigger("click");
    await nextTick();
    expect(selected).toEqual(["J3Tabs", "J3Table", "J3DataTable", "J3Menu"]);
    expect(selected).not.toContain("J3Button");
    expect(headerCheck.attributes("aria-checked")).toBe("true");

    // Clicking Clear selection resets selection and hides the bulk bar.
    await wrapper.find(".j3-data-table-bulk-clear").trigger("click");
    await nextTick();
    expect(selected).toEqual([]);
    expect(wrapper.find(".j3-data-table-bulk").exists()).toBe(false);
  });

  it("toggles row numbers with Show numbers switch and paginates client-side with Previous/Next/page controls", async () => {
    const wrapper = withProvider(() =>
      h(J3DataTable, {
        label: "Components",
        columns: sampleColumns,
        rows: [
          ...sampleRows,
          { id: "R17", supplier: "South Dock", items: 11 },
          { id: "R18", supplier: "West Yard", items: 5 },
        ],
        pageSize: 2,
      }),
    );

    expect(wrapper.findAll("tbody tr")).toHaveLength(2);
    expect(wrapper.findAll("thead th").map((th) => th.text())).toEqual(["Order", "Supplier", "Items"]);

    await wrapper.find("button.j3-switch").trigger("click");
    await nextTick();
    expect(wrapper.findAll("thead th")[0]!.text()).toBe("#");

    const nav = wrapper.find("nav.j3-data-table-pagination");
    expect(nav.exists()).toBe(true);
    const prev = nav.find("button.j3-data-table-page-prev");
    const next = nav.find("button.j3-data-table-page-next");
    expect(prev.attributes("disabled")).toBeDefined();
    expect(next.attributes("disabled")).toBeUndefined();
    expect(nav.find('button.j3-data-table-page-btn[aria-current="page"]').text()).toBe("1");

    await next.trigger("click");
    await nextTick();
    expect(nav.find('button.j3-data-table-page-btn[aria-current="page"]').text()).toBe("2");
    expect(wrapper.findAll("tbody tr")[0]!.text()).toContain("R16");

    await nav.findAll("button.j3-data-table-page-btn")[2]!.trigger("click");
    await nextTick();
    expect(wrapper.findAll("tbody tr")).toHaveLength(1);
    expect(wrapper.find("tbody tr").text()).toContain("R18");
    expect(next.attributes("disabled")).toBeDefined();
  });

  it("forwards loading, error and retry through J3Table and hides pagination during loading/error", async () => {
    const onRetry = vi.fn();
    const loading = withProvider(() =>
      h(J3DataTable, { label: "Orders", columns: sampleColumns, rows: sampleRows, pageSize: 1, loading: true }),
    );
    expect(loading.find(".j3-table-skeleton").exists()).toBe(true);
    expect(loading.find(".j3-data-table-pagination").exists()).toBe(false);

    const errored = withProvider(() =>
      h(J3DataTable, { label: "Orders", columns: sampleColumns, rows: sampleRows, pageSize: 1, error: "Timeout", onRetry }),
    );
    expect(errored.find(".j3-table-error").exists()).toBe(true);
    expect(errored.find(".j3-data-table-pagination").exists()).toBe(false);
    await errored.find(".j3-error-state-retry").trigger("click");
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("keeps stable source row identity across pageSize=1 pagination, sorting and filtering when rows omit IDs", async () => {
    const selected = ref<Array<string | number>>([]);
    const keylessRows: J3TableRow[] = [
      { supplier: "Bravo Pier", items: 20 },
      { supplier: "Alpha Quay", items: 10 },
      { supplier: "Charlie Basin", items: 30 },
    ];
    const wrapper = mount(defineComponent({
      setup() {
        return () => h(J3Provider, null, () =>
          h(J3DataTable, {
            label: "Keyless orders",
            columns: [
              { key: "supplier", label: "Supplier" },
              { key: "items", label: "Items", numeric: true },
            ],
            rows: keylessRows,
            selectRows: true,
            selected: selected.value,
            pageSize: 1,
            "onUpdate:selected": (next: Array<string | number>) => { selected.value = next; },
          }),
        );
      },
    }));

    // Navigate to page 2 (source index 1: Alpha Quay) and select it.
    await wrapper.find("button.j3-data-table-page-next").trigger("click");
    await nextTick();
    expect(wrapper.find("tbody tr").text()).toContain("Alpha Quay");
    await wrapper.find("tbody tr button.j3-checkbox-control").trigger("click");
    await nextTick();
    expect(selected.value).toEqual([1]);

    // Returning to page 1 (source index 0: Bravo Pier) must NOT show Bravo Pier selected.
    await wrapper.find("button.j3-data-table-page-prev").trigger("click");
    await nextTick();
    expect(wrapper.find("tbody tr").text()).toContain("Bravo Pier");
    expect(wrapper.find("tbody tr").attributes("aria-selected")).toBeUndefined();
    expect(wrapper.find("tbody tr button.j3-checkbox-control").attributes("aria-checked")).toBe("false");

    // Sorting ascending moves Alpha Quay (source key 1) to page 1 while keeping its selection intact.
    await wrapper.find("thead th button.j3-table-sort-btn").trigger("click");
    await nextTick();
    expect(wrapper.find("tbody tr").text()).toContain("Alpha Quay");
    expect(wrapper.find("tbody tr").attributes("aria-selected")).toBe("true");
    expect(wrapper.find("tbody tr button.j3-checkbox-control").attributes("aria-checked")).toBe("true");
  });

  it("excludes rows that become disabled from bulk actions while preserving hidden enabled selections", async () => {
    const selected = ref<Array<string | number>>(["R1", "R2"]);
    const rowsState = ref<J3TableRow[]>([
      { id: "R1", group: "Ops", disabled: false },
      { id: "R2", group: "Docs", disabled: false },
      { id: "R3", group: "Ops", disabled: false },
    ]);
    const filtersState = ref<Record<string, string | number>>({ group: "Ops" });
    const bulkEvents: Array<Array<string | number>> = [];
    const slotCounts: number[] = [];

    const wrapper = mount(defineComponent({
      setup() {
        return () => h(J3Provider, null, () =>
          h(J3DataTable, {
            label: "Tasks",
            columns: [
              { key: "id", label: "ID" },
              { key: "group", label: "Group", filter: ["Ops", "Docs"] },
            ],
            rows: rowsState.value,
            filterable: true,
            filters: filtersState.value,
            selectRows: true,
            selected: selected.value,
            "onUpdate:selected": (next: Array<string | number>) => { selected.value = next; },
            onBulk: (ids: Array<string | number>) => bulkEvents.push(ids),
          }),
        );
      },
    }));

    // R1 (visible) and R2 (hidden by Ops filter) are both enabled and counted.
    expect(wrapper.find(".j3-data-table-bulk-count").text()).toBe("2 selected items");

    // Now disable R1 after it was already selected.
    rowsState.value = [
      { id: "R1", group: "Ops", disabled: true },
      { id: "R2", group: "Docs", disabled: false },
      { id: "R3", group: "Ops", disabled: false },
    ];
    await nextTick();

    // Only enabled R2 remains active in bulk count and Apply payload; disabled R1 is excluded.
    expect(wrapper.find(".j3-data-table-bulk-count").text()).toBe("1 selected item");
    await wrapper.find(".j3-data-table-bulk-apply").trigger("click");
    expect(bulkEvents).toEqual([["R2"]]);

    // Also verify custom bulk slot receives only active non-disabled keys.
    const slotWrapper = mount(defineComponent({
      setup() {
        return () => h(J3Provider, null, () =>
          h(
            J3DataTable,
            {
              label: "Tasks",
              columns: [{ key: "id", label: "ID" }],
              rows: rowsState.value,
              selectRows: true,
              selected: selected.value,
            },
            {
              bulk: ({ selected: ids }: { selected: readonly (string | number)[] }) => {
                slotCounts.push(ids.length);
                return h("span", { class: "slot-bulk" }, ids.join(","));
              },
            },
          ),
        );
      },
    }));
    expect(slotWrapper.find(".slot-bulk").text()).toBe("R2");
    expect(slotCounts.at(-1)).toBe(1);
  });

  it("reacts to in-place parent mutations of reactive sort and filters and resets page on filter change", async () => {
    const sortModel = reactive<J3TableSort>({ key: "id", direction: "asc" });
    const filtersModel = reactive<Record<string, string | number>>({ group: "" });

    const wrapper = mount(defineComponent({
      setup() {
        return () => h(J3Provider, null, () =>
          h(J3DataTable, {
            label: "Components",
            columns,
            rows,
            filterable: true,
            sort: sortModel,
            filters: filtersModel,
            pageSize: 2,
          }),
        );
      },
    }));

    expect(wrapper.findAll("tbody tr")[0]!.text()).toContain("J3Button");
    // Move to page 2 before mutating in-place.
    await wrapper.find("button.j3-data-table-page-next").trigger("click");
    await nextTick();
    expect(wrapper.find('.j3-data-table-page-btn[aria-current="page"]').text()).toBe("2");

    // Mutate sort.direction in place without replacing object.
    sortModel.direction = "desc";
    await nextTick();
    expect(wrapper.find("thead th").attributes("aria-sort")).toBe("descending");

    // Mutate filters.group in place without replacing object: results update and page resets to 1.
    filtersModel.group = "Data display";
    await nextTick();
    expect(wrapper.findAll("tbody tr")).toHaveLength(2);
    expect(wrapper.findAll("tbody tr")[0]!.text()).toContain("J3Table");
    expect(wrapper.find("nav.j3-data-table-pagination").exists()).toBe(false);
  });

  it("preserves strict value identity for J3Select option filters alongside an active text filter", async () => {
    const mixedColumns: J3TableColumn[] = [
      { key: "name", label: "Name", filter: "text" },
      {
        key: "code",
        label: "Code",
        filter: [
          { label: "Number 1", value: 1 },
          { label: "String 1", value: "1" },
        ],
      },
    ];
    const mixedRows: J3TableRow[] = [
      { id: "a", name: "Item alpha", code: 1 },
      { id: "b", name: "Item alpha string", code: "1" },
      { id: "c", name: "Other beta", code: 1 },
    ];
    const activeFilters = ref<Record<string, string | number>>({ name: "alpha", code: 1 });

    const wrapper = mount(defineComponent({
      setup() {
        return () => h(J3Provider, null, () =>
          h(J3DataTable, {
            label: "Mixed codes",
            columns: mixedColumns,
            rows: mixedRows,
            filterable: true,
            filters: activeFilters.value,
          }),
        );
      },
    }));

    expect(wrapper.findAll("tbody tr")).toHaveLength(1);
    expect(wrapper.find("tbody tr").text()).toContain("Item alpha");
    expect(wrapper.find("tbody tr").text()).not.toContain("string");

    activeFilters.value = { name: "alpha", code: "1" };
    await nextTick();
    expect(wrapper.findAll("tbody tr")).toHaveLength(1);
    expect(wrapper.find("tbody tr").text()).toContain("Item alpha string");
  });

  it("preserves focused pagination button across ellipsis window shifts and hands off focus when Previous/Next disables", async () => {
    const eightRows: J3TableRow[] = Array.from({ length: 8 }, (_, i) => ({
      id: `R${i + 1}`,
      supplier: `Supplier ${i + 1}`,
      items: i + 1,
    }));
    const wrapper = mount(defineComponent({
      setup() {
        return () => h(J3Provider, null, () =>
          h(J3DataTable, {
            label: "Paginated",
            columns: sampleColumns,
            rows: eightRows,
            pageSize: 1,
          }),
        );
      },
    }), { attachTo: document.body });

    try {
      // Navigate to page 4 so window is [1, '…', 3, 4, 5, '…', 8].
      const nextBtn = wrapper.find("button.j3-data-table-page-next");
      await nextBtn.trigger("click");
      await nextBtn.trigger("click");
      await nextBtn.trigger("click");
      await nextTick();
      expect(wrapper.find('.j3-data-table-page-btn[aria-current="page"]').text()).toBe("4");

      // Focus Page 5 button and activate it: ellipsis shifts but Page 5 button DOM node and focus stay intact.
      const page5Btn = wrapper.find('button.j3-data-table-page-btn[aria-label="Page 5"]');
      const page5El = page5Btn.element as HTMLButtonElement;
      page5El.focus();
      expect(document.activeElement).toBe(page5El);
      await page5Btn.trigger("click");
      await nextTick();
      expect(wrapper.find('.j3-data-table-page-btn[aria-current="page"]').text()).toBe("5");
      expect(wrapper.find('button.j3-data-table-page-btn[aria-label="Page 5"]').element).toBe(page5El);
      expect(document.activeElement).toBe(page5El);

      // Navigate to page 7 then press Next -> page 8 disables Next and moves focus to current page button (not body).
      await wrapper.find('button.j3-data-table-page-btn[aria-label="Page 8"]').trigger("click");
      await nextTick();
      await wrapper.find("button.j3-data-table-page-prev").trigger("click");
      await nextTick();
      const nextEl = wrapper.find("button.j3-data-table-page-next").element as HTMLButtonElement;
      nextEl.focus();
      await wrapper.find("button.j3-data-table-page-next").trigger("click");
      await nextTick();
      expect(nextEl.disabled).toBe(true);
      expect(document.activeElement).toBe(wrapper.find('.j3-data-table-page-btn[aria-current="page"]').element);
    } finally {
      wrapper.unmount();
    }
  });

  it("updates header separator --_j3-sep-pixel on DPR-only resolution changes and cleans up on unmount", async () => {
    const origDpr = Object.getOwnPropertyDescriptor(window, "devicePixelRatio");
    const origMatchMedia = window.matchMedia;
    let currentDpr = 2;
    const listeners = new Map<string, Set<() => void>>();

    Object.defineProperty(window, "devicePixelRatio", {
      configurable: true,
      get: () => currentDpr,
    });
    window.matchMedia = ((query: string) => {
      const set = listeners.get(query) ?? new Set<() => void>();
      listeners.set(query, set);
      return {
        matches: query.includes(`${currentDpr}dppx`),
        media: query,
        onchange: null,
        addEventListener: (_type: string, fn: () => void) => set.add(fn),
        removeEventListener: (_type: string, fn: () => void) => set.delete(fn),
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => true,
      } as unknown as MediaQueryList;
    }) as typeof window.matchMedia;

    const wrapper = mount(defineComponent({
      setup() {
        return () => h(J3Provider, null, () =>
          h(J3Table, { label: "DPR", columns: sampleColumns, rows: sampleRows }),
        );
      },
    }), { attachTo: document.body });

    const waitFrame = () => new Promise<void>((resolve) => setTimeout(resolve, 40));

    try {
      await waitFrame();
      const headRow = wrapper.find("thead tr").element as HTMLElement;
      expect(headRow.style.getPropertyValue("--_j3-sep-pixel")).toBe("0.5px");

      // Simulate DPR-only change (2 -> 1.25) with zero DOM or box-size mutation.
      currentDpr = 1.25;
      for (const fn of [...(listeners.get("(resolution: 2dppx)") ?? [])]) fn();
      await waitFrame();
      expect(headRow.style.getPropertyValue("--_j3-sep-pixel")).toBe("0.8px");
      expect(listeners.get("(resolution: 2dppx)")?.size ?? 0).toBe(0);
      expect(listeners.get("(resolution: 1.25dppx)")?.size ?? 0).toBe(1);
    } finally {
      wrapper.unmount();
      expect(listeners.get("(resolution: 1.25dppx)")?.size ?? 0).toBe(0);
      window.matchMedia = origMatchMedia;
      if (origDpr) Object.defineProperty(window, "devicePixelRatio", origDpr);
    }
  });

  it("reserves explicit row IDs before assigning fallback keys so mixed keyed and keyless rows never collide", async () => {
    const selected = ref<Array<string | number>>([]);
    const bulkEvents: Array<Array<string | number>> = [];
    const mixedRows = ref<J3TableRow[]>([
      { id: 1, supplier: "Explicit Row 1", items: 10 },
      { supplier: "Keyless Row 2", items: 20, disabled: false },
    ]);

    const wrapper = mount(defineComponent({
      setup() {
        return () => h(J3Provider, null, () =>
          h(J3DataTable, {
            label: "Mixed identity",
            columns: [
              { key: "supplier", label: "Supplier" },
              { key: "items", label: "Items", numeric: true },
            ],
            rows: mixedRows.value,
            selectRows: true,
            selected: selected.value,
            pageSize: 1,
            "onUpdate:selected": (next: Array<string | number>) => { selected.value = next; },
            onBulk: (ids: Array<string | number>) => bulkEvents.push(ids),
          }),
        );
      },
    }));

    // Select page 1 (explicit id: 1).
    await wrapper.find("tbody tr button.j3-checkbox-control").trigger("click");
    await nextTick();
    expect(selected.value).toEqual([1]);

    // Page 2 (keyless row at source index 1) must NOT inherit key 1 or appear selected.
    await wrapper.find("button.j3-data-table-page-next").trigger("click");
    await nextTick();
    expect(wrapper.find("tbody tr").text()).toContain("Keyless Row 2");
    expect(wrapper.find("tbody tr").attributes("aria-selected")).toBeUndefined();
    expect(wrapper.find("tbody tr button.j3-checkbox-control").attributes("aria-checked")).toBe("false");

    // Disabling the keyless second row must NOT strip the explicit id: 1 row's selection or bulk action.
    mixedRows.value = [
      { id: 1, supplier: "Explicit Row 1", items: 10 },
      { supplier: "Keyless Row 2", items: 20, disabled: true },
    ];
    await nextTick();
    await wrapper.find("button.j3-data-table-page-prev").trigger("click");
    await nextTick();
    expect(wrapper.find("tbody tr").attributes("aria-selected")).toBe("true");
    expect(wrapper.find("tbody tr button.j3-checkbox-control").attributes("aria-checked")).toBe("true");
    expect(wrapper.find(".j3-data-table-bulk-count").text()).toBe("1 selected item");
    await wrapper.find(".j3-data-table-bulk-apply").trigger("click");
    expect(bulkEvents).toEqual([[1]]);
  });

  it("does not leak J3DataTable row-key bridge to unrelated J3Tables rendered in public slots", () => {
    const wrapper = withProvider(() =>
      h(
        J3DataTable,
        {
          label: "Outer data table",
          columns: [{ key: "id", label: "Order" }],
          rows: [{ id: "outer-id" }],
          selectRows: true,
          selected: ["outer-id"],
        },
        {
          actions: () =>
            h(J3Table, {
              label: "Inner static table",
              columns: [{ key: "id", label: "Inner" }],
              rows: [{ id: "inner-id" }],
              selected: ["inner-id"],
            }),
        },
      ),
    );

    const innerTable = wrapper.find('.j3-data-table-toolbar table.j3-table[aria-label="Inner static table"]');
    expect(innerTable.exists()).toBe(true);
    expect(innerTable.find("tbody tr").attributes("aria-selected")).toBe("true");
  });

  it("preserves keyless row selection ownership when a reactive append adds an explicit ID matching the earlier fallback key", async () => {
    const selected = ref<Array<string | number>>([]);
    const bulkEvents: Array<Array<string | number>> = [];
    const rowsRef = ref<J3TableRow[]>([
      { id: 1, name: "First" },
      { name: "Original keyless" },
    ]);

    const wrapper = mount(defineComponent({
      setup() {
        return () => h(J3Provider, null, () =>
          h(J3DataTable, {
            label: "Reactive append",
            columns: [{ key: "name", label: "Name" }],
            rows: rowsRef.value,
            selectRows: true,
            selected: selected.value,
            pageSize: 1,
            "onUpdate:selected": (next: Array<string | number>) => { selected.value = next; },
            onBulk: (ids: Array<string | number>) => bulkEvents.push(ids),
          }),
        );
      },
    }));

    // Select page 1 (explicit id: 1) and page 2 (original keyless row -> fallback key 0).
    await wrapper.find("tbody tr button.j3-checkbox-control").trigger("click");
    await nextTick();
    await wrapper.find("button.j3-data-table-page-next").trigger("click");
    await nextTick();
    await wrapper.find("tbody tr button.j3-checkbox-control").trigger("click");
    await nextTick();
    expect(selected.value).toEqual([1, 0]);

    // Append a new row with explicit id: 0 without moving either existing row.
    rowsRef.value = [...rowsRef.value, { id: 0, name: "New explicit" }];
    await nextTick();

    // Original keyless row (still on page 2) keeps its selection under a non-colliding key.
    expect(wrapper.find("tbody tr").text()).toContain("Original keyless");
    expect(wrapper.find("tbody tr").attributes("aria-selected")).toBe("true");
    expect(wrapper.find("tbody tr button.j3-checkbox-control").attributes("aria-checked")).toBe("true");
    expect(selected.value).not.toContain(0);

    // Newly appended { id: 0 } row on page 3 MUST NOT inherit selection.
    await wrapper.find("button.j3-data-table-page-next").trigger("click");
    await nextTick();
    expect(wrapper.find("tbody tr").text()).toContain("New explicit");
    expect(wrapper.find("tbody tr").attributes("aria-selected")).toBeUndefined();
    expect(wrapper.find("tbody tr button.j3-checkbox-control").attributes("aria-checked")).toBe("false");

    // Apply emits keys for First and Original keyless, NEVER 0 for New explicit.
    await wrapper.find(".j3-data-table-bulk-apply").trigger("click");
    expect(bulkEvents).toHaveLength(1);
    expect(bulkEvents[0]).toHaveLength(2);
    expect(bulkEvents[0]).toContain(1);
    expect(bulkEvents[0]).not.toContain(0);
  });

  it("tracks in-place rows.push and selected.splice/push mutations without stale selection remaps (a5.1)", async () => {
    const keylessRow: J3TableRow = { name: "Original keyless" };
    const rowsRef = ref<J3TableRow[]>([
      { id: 1, name: "First" },
      keylessRow,
    ]);
    const selectedRef = ref<Array<string | number>>([1, 0]);
    const emitted: Array<Array<string | number>> = [];

    const wrapper = mount(defineComponent({
      setup() {
        return () => h(J3Provider, null, () =>
          h(J3DataTable, {
            label: "In-place mutations",
            columns: [{ key: "name", label: "Name" }],
            rows: rowsRef.value,
            selectRows: true,
            selected: selectedRef.value,
            pageSize: 1,
            "onUpdate:selected": (next: Array<string | number>) => { emitted.push(next); },
          }),
        );
      },
    }));

    // In-place rows.push with an explicit ID colliding with fallback key 0 must update pages to 3 and emit [1, 2].
    rowsRef.value.push({ id: 0, name: "New explicit" });
    await nextTick();
    expect(wrapper.findAll("button.j3-data-table-page-btn")).toHaveLength(3);
    expect(emitted).toEqual([[1, 2]]);

    // Clear selected in-place via splice, then push 0: must select New explicit (id: 0), NOT Original keyless.
    selectedRef.value.splice(0);
    await nextTick();
    selectedRef.value.push(0);
    await nextTick();

    // Navigate to page 2 (Original keyless) -> must NOT be selected.
    await wrapper.find("button.j3-data-table-page-next").trigger("click");
    await nextTick();
    expect(wrapper.find("tbody tr").text()).toContain("Original keyless");
    expect(wrapper.find("tbody tr").attributes("aria-selected")).toBeUndefined();

    // Navigate to page 3 (New explicit, id: 0) -> MUST be selected.
    await wrapper.find("button.j3-data-table-page-next").trigger("click");
    await nextTick();
    expect(wrapper.find("tbody tr").text()).toContain("New explicit");
    expect(wrapper.find("tbody tr").attributes("aria-selected")).toBe("true");
  });

  it("reserves surviving fallback owners on prepend and tracks chained displacements with unsynced parent props (a5.2, a5.3)", async () => {
    const keylessRow: J3TableRow = { name: "Original keyless" };
    const rowsRef = ref<J3TableRow[]>([
      { id: 1, name: "First" },
      keylessRow,
    ]);
    const selectedRef = ref<Array<string | number>>([1, 0]);
    const queryRef = ref("");
    const emitted: Array<Array<string | number>> = [];

    const wrapper = mount(defineComponent({
      setup() {
        return () => h(J3Provider, null, () =>
          h(J3DataTable, {
            label: "Chained ownership",
            columns: [{ key: "name", label: "Name" }],
            rows: rowsRef.value,
            selectRows: true,
            selected: selectedRef.value,
            query: queryRef.value,
            "onUpdate:selected": (next: Array<string | number>) => { emitted.push(next); },
          }),
        );
      },
    }));

    // Prepending a new keyless row must let surviving Original keyless keep fallback key 0 (new keyless gets 2).
    rowsRef.value = [{ name: "Prepended keyless" }, ...rowsRef.value];
    await nextTick();
    const afterPrepend = wrapper.findAll("tbody tr");
    expect(afterPrepend[0].text()).toContain("Prepended keyless");
    expect(afterPrepend[0].attributes("aria-selected")).toBeUndefined();
    expect(afterPrepend[2].text()).toContain("Original keyless");
    expect(afterPrepend[2].attributes("aria-selected")).toBe("true");
    expect(emitted).toEqual([]);

    // Drop Prepended keyless and append explicit id: 0 with unsynced selected [1, 0] -> keyless moves 0 -> 2, emits [1, 2].
    rowsRef.value = [{ id: 1, name: "First" }, keylessRow, { id: 0, name: "New explicit 0" }];
    await nextTick();
    expect(emitted).toEqual([[1, 2]]);

    // While parent props.selected stays [1, 0], clicking New explicit 0 emits [1, 2, 0] and keeps local selection [1, 2].
    await wrapper.findAll("tbody tr")[2].find("button.j3-checkbox-control").trigger("click");
    await nextTick();
    expect(emitted[emitted.length - 1]).toEqual([1, 2, 0]);
    expect(wrapper.findAll("tbody tr")[1].attributes("aria-selected")).toBe("true");
    expect(wrapper.findAll("tbody tr")[2].attributes("aria-selected")).toBeUndefined();

    // Filtering out Original keyless and clicking Select-All while unsynced must also emit [1, 2, 0] (not [1, 0]).
    queryRef.value = "New explicit 0";
    await nextTick();
    await wrapper.find("thead button.j3-checkbox-control").trigger("click");
    await nextTick();
    expect(emitted[emitted.length - 1]).toEqual([1, 2, 0]);
    queryRef.value = "";
    await nextTick();

    // Still unsynced at [1, 0], append explicit id: 2 -> Original keyless moves 2 -> 3, emits [1, 3], id: 2 NOT selected.
    rowsRef.value = [...rowsRef.value, { id: 2, name: "New explicit 2" }];
    await nextTick();
    expect(emitted[emitted.length - 1]).toEqual([1, 3]);
    const rowsAfterChain = wrapper.findAll("tbody tr");
    expect(rowsAfterChain[1].text()).toContain("Original keyless");
    expect(rowsAfterChain[1].attributes("aria-selected")).toBe("true");
    expect(rowsAfterChain[2].text()).toContain("New explicit 0");
    expect(rowsAfterChain[2].attributes("aria-selected")).toBeUndefined();
    expect(rowsAfterChain[3].text()).toContain("New explicit 2");
    expect(rowsAfterChain[3].attributes("aria-selected")).toBeUndefined();

    // Once parent acknowledges [1, 3, 0], First (1), Original keyless (3), and New explicit 0 (0) are all selected.
    selectedRef.value = [1, 3, 0];
    await nextTick();
    const rowsAfterSync = wrapper.findAll("tbody tr");
    expect(rowsAfterSync[0].attributes("aria-selected")).toBe("true");
    expect(rowsAfterSync[1].attributes("aria-selected")).toBe("true");
    expect(rowsAfterSync[2].attributes("aria-selected")).toBe("true");
    expect(rowsAfterSync[3].attributes("aria-selected")).toBeUndefined();
  });

  it("keeps pagination endpoint focus handoff inside the outer J3DataTable when a slotted inner J3DataTable also paginates", async () => {
    const outerRows: J3TableRow[] = [
      { id: "O1", name: "Outer 1" },
      { id: "O2", name: "Outer 2" },
    ];
    const innerRows: J3TableRow[] = [
      { id: "I1", name: "Inner 1" },
      { id: "I2", name: "Inner 2" },
    ];

    const wrapper = mount(defineComponent({
      setup() {
        return () => h(J3Provider, null, () =>
          h(
            J3DataTable,
            {
              label: "Outer paginated",
              columns: [{ key: "name", label: "Outer" }],
              rows: outerRows,
              pageSize: 1,
            },
            {
              actions: () =>
                h(J3DataTable, {
                  label: "Inner paginated",
                  columns: [{ key: "name", label: "Inner" }],
                  rows: innerRows,
                  pageSize: 1,
                }),
            },
          ),
        );
      },
    }), { attachTo: document.body });

    try {
      const outerNav = wrapper.find(".j3-data-table > nav.j3-data-table-pagination");
      const outerNext = outerNav.find("button.j3-data-table-page-next");
      (outerNext.element as HTMLButtonElement).focus();
      await outerNext.trigger("click");
      await nextTick();

      const outerPage2Btn = outerNav.find('button.j3-data-table-page-btn[aria-current="page"]').element;
      expect(outerPage2Btn.textContent?.trim()).toBe("2");
      expect(document.activeElement).toBe(outerPage2Btn);
    } finally {
      wrapper.unmount();
    }
  });
});

describe("J3FilterBar", () => {
  it("combines J3SearchField, optional J3Tabs, slots and Clear action resetting query and active filter", async () => {
    const queries: string[] = [];
    const actives: Array<string | number | undefined> = [];
    const cleared = vi.fn();

    const wrapper = withProvider(() =>
      h(
        J3FilterBar,
        {
          modelValue: "red",
          filters: ["All", "Open", { label: "Failed", value: "failed" }],
          active: "failed",
          label: "Find a shipment",
          count: 4,
          selectable: false,
          "onUpdate:modelValue": (v: string) => queries.push(v),
          "onUpdate:active": (v: string | number | undefined) => actives.push(v),
          onClear: cleared,
        },
        {
          default: () => h("span", { class: "slot-extra" }, "Extra"),
          actions: () => h("span", { class: "slot-action" }, "Export"),
        },
      ),
    );

    expect(wrapper.find(".j3-filter-bar").attributes("data-j3-cmp")).toBe("J3FilterBar");
    expect(wrapper.find(".j3-filter-bar").attributes("data-j3-selectable")).toBe("false");
    expect(wrapper.find(".j3-search-field input").attributes("placeholder")).toBe("Find a shipment");
    expect(wrapper.find(".j3-tabs").exists()).toBe(true);
    expect(wrapper.find(".slot-extra").text()).toBe("Extra");
    expect(wrapper.find(".slot-action").text()).toBe("Export");

    await wrapper.find(".j3-search-field input").setValue("blue");
    expect(queries.at(-1)).toBe("blue");

    const openTab = wrapper.findAll("button.j3-tabs-tab")[1]!;
    await openTab.trigger("click");
    expect(actives.at(-1)).toBe("Open");

    await wrapper.find("button.j3-filter-bar-clear").trigger("click");
    expect(queries.at(-1)).toBe("");
    expect(actives.at(-1)).toBe("All");
    expect(cleared).toHaveBeenCalledTimes(1);
  });

  it("omits J3Tabs when filters are empty and emits undefined active on Clear", async () => {
    const actives: Array<string | number | undefined> = [];
    const wrapper = withProvider(() =>
      h(J3FilterBar, {
        modelValue: "abc",
        "onUpdate:active": (v: string | number | undefined) => actives.push(v),
      }),
    );

    expect(wrapper.find(".j3-tabs").exists()).toBe(false);
    await wrapper.find("button.j3-filter-bar-clear").trigger("click");
    expect(actives).toEqual([undefined]);
  });
});

describe("SSR renderToString", () => {
  it("renders J3Table, J3DataTable and J3FilterBar cleanly on the server with unique IDs", async () => {
    const app = createSSRApp({
      render() {
        return h(J3Provider, null, () => [
          h(J3Table, {
            label: "Orders",
            columns: sampleColumns,
            rows: sampleRows,
            columnSet: sampleRows,
            showNumbers: true,
          }),
          h(J3DataTable, {
            label: "Interactive orders",
            columns: sampleColumns,
            rows: sampleRows,
            filterable: true,
            selectRows: true,
            selected: ["R14"],
            pageSize: 2,
          }),
          h(J3FilterBar, {
            modelValue: "",
            filters: ["All", "Open", "Failed"],
            active: "All",
            label: "Find a shipment",
          }),
        ]);
      },
    }).use(UI);

    const html = await renderToString(app);
    expect(html).toContain('data-j3-cmp="J3Table"');
    expect(html).toContain('data-j3-cmp="J3DataTable"');
    expect(html).toContain('data-j3-cmp="J3FilterBar"');
    expect(html).toContain("j3-table-column-set");
    expect(html).toContain("j3-data-table-pagination");

    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]!);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
