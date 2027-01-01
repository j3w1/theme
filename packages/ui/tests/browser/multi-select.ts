import { createApp, h, ref } from "vue";
import UI, {
  J3Button,
  J3Checkbox,
  J3DataTable,
  J3List,
  J3SidebarNav,
  J3Table,
  J3VirtualList,
} from "../../src/index";

const target = document.body.appendChild(document.createElement("section"));
target.id = "multi-select-harness";
target.style.display = "grid";
target.style.gap = "20px";
target.style.padding = "16px";
target.style.maxWidth = "640px";

const listItems = [
  { id: "a1", title: "Alpha account", meta: "Active" },
  { id: "a2", title: "Bravo account", meta: "Active" },
  { id: "a3", title: "Charlie account", meta: "Disabled", disabled: true },
  { id: "a4", title: "Delta account", meta: "Active" },
  { id: "a5", title: "Echo account", meta: "Active" },
];

const listSelected = ref<Array<string | number>>([]);
const tableSelected = ref<Array<string | number>>([]);
const dtSelected = ref<Array<string | number>>([]);
const vlSelected = ref<Array<string | number>>([]);
const bareChecked = ref(false);

const dtRows = [
  { id: "r1", name: "Lima order", region: "South" },
  { id: "r2", name: "Cusco order", region: "South" },
  { id: "r3", name: "Piura order", region: "North" },
  { id: "r4", name: "Tacna order", region: "South" },
];

const manyItems = Array.from({ length: 120 }, (_, i) => ({
  id: `v-${i + 1}`,
  label: `Virtual row ${i + 1}`,
}));

createApp(() => [
  h("div", { id: "ms-list-box" }, [
    h(
      J3List,
      {
        id: "ms-list",
        items: listItems,
        multiSelect: true,
        selected: listSelected.value,
        "onUpdate:selected": (next: Array<string | number>) => {
          listSelected.value = next;
        },
      },
      {
        selectionActions: ({ selected, clear }: { selected: readonly (string | number)[]; clear: () => void }) =>
          h(J3Button, { variant: "secondary", disabled: !selected.length, onClick: clear }, () => "Archive"),
      },
    ),
  ]),
  h("div", { id: "ms-table-box" }, [
    h(J3Table, {
      id: "ms-table",
      columns: ["name", "region"],
      rows: dtRows,
      rowKey: "id",
      stack: true,
      multiSelect: true,
      selected: tableSelected.value,
      "onUpdate:selected": (next: Array<string | number>) => {
        tableSelected.value = next;
      },
    }),
  ]),
  h("div", { id: "ms-dt-box" }, [
    h(J3DataTable, {
      id: "ms-dt",
      columns: ["name", "region"],
      rows: dtRows,
      rowKey: "id",
      filterable: true,
      multiSelect: true,
      selected: dtSelected.value,
      "onUpdate:selected": (next: Array<string | number>) => {
        dtSelected.value = next;
      },
    }),
  ]),
  h("div", { id: "ms-vl-box" }, [
    h(J3VirtualList, {
      id: "ms-vl",
      items: manyItems,
      height: 160,
      itemHeight: 26,
      multiSelect: true,
      selected: vlSelected.value,
      "onUpdate:selected": (next: Array<string | number>) => {
        vlSelected.value = next;
      },
    }),
  ]),
  h("div", { id: "ms-bare-check-box" }, [
    h("button", { id: "ms-before-bare", type: "button" }, "Before"),
    h(J3Checkbox, {
      id: "ms-bare-check",
      "aria-label": "Bare checkbox",
      modelValue: bareChecked.value,
      "onUpdate:modelValue": (v: boolean) => {
        bareChecked.value = v;
      },
    }),
  ]),
  h("div", { id: "ms-sidebar-gap-box" }, [
    h(J3SidebarNav, {
      label: "Flat icon gap",
      items: [
        { id: "with-icon", label: "Vault", icon: "lock" },
        { id: "plain", label: "Overview" },
      ],
    }),
  ]),
]).use(UI).mount(target);
