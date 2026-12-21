import { createApp, h, ref } from "vue";
import UI, { J3Disclosure, J3Provider, J3Tree, type J3TreeItem } from "../../src/index";

const host = window as unknown as {
  disclosureEvents: boolean[];
  treeEvents: Array<{ kind: "model" | "expanded" | "select"; payload: unknown }>;
  setTreeQuery: (q: string) => void;
};
host.disclosureEvents = [];
host.treeEvents = [];

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "disclosure-tree-fixture";
target.style.cssText = "padding: 24px; display: grid; gap: 20px; width: 420px; max-width: 100%";

const closedOpen = ref(false);
const openOpen = ref(true);
const summaryOpen = ref(false);
const reduceOpen = ref(false);

const treeItems: J3TreeItem[] = [
  {
    id: "packages",
    label: "packages",
    children: [
      {
        id: "ui",
        label: "ui",
        children: [
          "J3Button.vue",
          { id: "locked", label: "locked.css", disabled: true },
          "tokens.css",
        ],
      },
    ],
  },
  { id: "docs", label: "docs", children: ["index.md"] },
  "package.json",
];

const treeModel = ref<string | number>("tokens.css");
const treeExpanded = ref<Array<string | number>>(["packages", "ui"]);
const treeQuery = ref("");
const reduceExpanded = ref<Array<string | number>>([]);

host.setTreeQuery = (q: string) => {
  treeQuery.value = q;
};

createApp(() =>
  h(J3Provider, null, () => [
    h("button", { type: "button", id: "before-dt" }, "Before"),
    h("div", { "data-id": "disclosure-closed" }, [
      h(
        J3Disclosure,
        {
          label: "Details",
          open: closedOpen.value,
          "onUpdate:open": (next: boolean) => {
            closedOpen.value = next;
            host.disclosureEvents.push(next);
          },
        },
        { default: () => "No unresolved changes." },
      ),
    ]),
    h("div", { "data-id": "disclosure-open" }, [
      h(
        J3Disclosure,
        {
          label: "Details",
          open: openOpen.value,
          "onUpdate:open": (next: boolean) => {
            openOpen.value = next;
          },
        },
        { default: () => "No unresolved changes." },
      ),
    ]),
    h("div", { "data-id": "disclosure-disabled" }, [
      h(
        J3Disclosure,
        {
          label: "Details",
          open: false,
          disabled: true,
        },
        { default: () => "No unresolved changes." },
      ),
    ]),
    h("div", { "data-id": "disclosure-summary" }, [
      h(J3Disclosure, {
        variant: "summary",
        summaryPrefix: "Included",
        summaryItems: ["packing.pdf", "invoice.pdf", "customs.pdf", "labels.pdf"],
        previewCount: 3,
        open: summaryOpen.value,
        "onUpdate:open": (next: boolean) => {
          summaryOpen.value = next;
        },
      }),
    ]),
    h("div", { "data-id": "tree-interactive" }, [
      h(J3Tree, {
        label: "Evidence",
        items: treeItems,
        query: treeQuery.value,
        modelValue: treeModel.value,
        expanded: treeExpanded.value,
        "onUpdate:modelValue": (next: string | number) => {
          treeModel.value = next;
          host.treeEvents.push({ kind: "model", payload: next });
        },
        "onUpdate:expanded": (next: Array<string | number>) => {
          treeExpanded.value = next;
          host.treeEvents.push({ kind: "expanded", payload: next });
        },
        onSelect: (item: unknown) => {
          host.treeEvents.push({ kind: "select", payload: item });
        },
      }),
    ]),
    h("div", { "data-id": "tree-selected-state" }, [
      h(J3Tree, {
        label: "Archive",
        items: [{ label: "Archive" }],
        modelValue: "Archive",
      }),
    ]),
    h("div", { "data-id": "tree-disabled-state" }, [
      h(J3Tree, {
        label: "Archive",
        items: [{ label: "Archive", disabled: true }],
      }),
    ]),
    h(J3Provider, { motion: "reduce" }, () =>
      h("div", { "data-id": "reduced-motion" }, [
        h(
          J3Disclosure,
          {
            label: "Reduced disclosure",
            open: reduceOpen.value,
            "onUpdate:open": (next: boolean) => {
              reduceOpen.value = next;
            },
          },
          { default: () => "Instant" },
        ),
        h(J3Tree, {
          label: "Reduced tree",
          items: [{ id: "branch", label: "branch", children: ["leaf.md"] }],
          expanded: reduceExpanded.value,
          "onUpdate:expanded": (next: Array<string | number>) => {
            reduceExpanded.value = next;
          },
        }),
      ]),
    ),
  ]),
).use(UI).mount(target);
