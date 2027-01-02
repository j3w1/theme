import { createApp, h, ref } from "vue";
import UI, {
  J3Button,
  J3Checkbox,
  J3DataTable,
  J3DocumentGallery,
  J3FileBrowser,
  J3List,
  J3MessageList,
  J3SearchField,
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
const toolbarListSelected = ref<Array<string | number>>([]);
const toolbarQuery = ref("");
const interactiveSelected = ref<Array<string | number>>([]);
const interactiveActivations = ref(0);
const gallerySelected = ref<string[]>([]);
const thumbData = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='60'%3E%3Crect width='80' height='60' fill='%23222'/%3E%3C/svg%3E";
const galleryItems = [
  { id: "g1", title: "Invoice 01", type: "pdf", status: "ok" as const, date: "2026-12-01", thumb: thumbData },
  { id: "g2", title: "Invoice 02", type: "pdf", status: "ok" as const, date: "2026-12-02", thumb: thumbData },
  { id: "g3", title: "Invoice 03", type: "pdf", status: "ok" as const, date: "2026-12-03", thumb: thumbData },
  { id: "g4", title: "Invoice 04", type: "pdf", status: "ok" as const, date: "2026-12-04", thumb: thumbData },
];
const fbSelected = ref<Array<string | number>>([]);
const fbRows = [
  { id: "f1", name: "Alpha.pdf", kind: "file" as const, date: "2026-12-01", type: "PDF", size: "12 KB" },
  { id: "f2", name: "Bravo.pdf", kind: "file" as const, date: "2026-12-02", type: "PDF", size: "18 KB" },
  { id: "f3", name: "Charlie.pdf", kind: "file" as const, date: "2026-12-03", type: "PDF", size: "24 KB" },
];
const msgSelected = ref<Array<string | number>>([]);
const msgItems = [
  { id: "m1", sender: "Ada", text: "First order note", time: "09:00", own: false },
  { id: "m2", sender: "Lin", text: "Second order note", time: "09:05", own: true },
  { id: "m3", sender: "Ada", text: "Third order note", time: "09:10", own: false },
];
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
      columns: ["id", "name", "region"],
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
    h(
      J3VirtualList,
      {
        id: "ms-vl",
        items: manyItems,
        height: 160,
        itemHeight: 26,
        multiSelect: true,
        selected: vlSelected.value,
        "onUpdate:selected": (next: Array<string | number>) => {
          vlSelected.value = next;
        },
      },
      {
        item: ({ item }: { item: unknown }) =>
          h("span", { class: "j3-vl-text" }, String((item as { label?: string }).label ?? "")),
      },
    ),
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
  h("div", { id: "ms-list-interactive-box" }, [
    h("span", { id: "ms-list-activations" }, String(interactiveActivations.value)),
    h(J3List, {
      id: "ms-list-interactive",
      items: listItems,
      interactive: true,
      multiSelect: true,
      selected: interactiveSelected.value,
      "onUpdate:selected": (next: Array<string | number>) => {
        interactiveSelected.value = next;
      },
      onActivate: () => {
        interactiveActivations.value += 1;
      },
    }),
  ]),
  h("div", { id: "ms-gallery-box" }, [
    h(J3DocumentGallery, {
      id: "ms-gallery",
      items: galleryItems,
      height: 320,
      multiSelect: true,
      selected: gallerySelected.value,
      "onUpdate:selected": (next: string[]) => {
        gallerySelected.value = next;
      },
    }),
  ]),
  h("div", { id: "ms-fb-box" }, [
    h(J3FileBrowser, {
      id: "ms-fb",
      explorer: true,
      rows: fbRows,
      multiSelect: true,
      selectedIds: fbSelected.value,
      "onUpdate:selectedIds": (next: Array<string | number>) => {
        fbSelected.value = next;
      },
    }),
  ]),
  h("div", { id: "ms-list-toolbar-box" }, [
    h(
      J3List,
      {
        id: "ms-list-toolbar",
        items: listItems,
        multiSelect: true,
        selected: toolbarListSelected.value,
        "onUpdate:selected": (next: Array<string | number>) => {
          toolbarListSelected.value = next;
        },
      },
      {
        toolbar: () => [
          h(J3SearchField, {
            modelValue: toolbarQuery.value,
            label: "Filter items",
            placeholder: "Search items",
            "onUpdate:modelValue": (v: string) => {
              toolbarQuery.value = v;
            },
          }),
          h(J3Button, { variant: "secondary" }, () => "Active"),
        ],
        selectionActions: ({ selected, clear }: { selected: readonly (string | number)[]; clear: () => void }) => [
          h(J3Button, { variant: "secondary", disabled: !selected.length, onClick: clear }, () => "Sync on"),
          h(J3Button, { variant: "secondary", disabled: !selected.length, onClick: clear }, () => "Sync off"),
          h(J3Button, { variant: "secondary", disabled: !selected.length, onClick: clear }, () => "Sync now"),
        ],
      },
    ),
  ]),
  h("div", { id: "ms-msg-box" }, [
    h(J3MessageList, {
      id: "ms-msg",
      messages: msgItems,
      height: 220,
      multiSelect: true,
      selected: msgSelected.value,
      "onUpdate:selected": (next: Array<string | number>) => {
        msgSelected.value = next;
      },
    }),
  ]),
]).use(UI).mount(target);
