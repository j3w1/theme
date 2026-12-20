import { createApp, h, ref } from "vue";
import UI, { J3Provider, J3Tabs } from "../../src/index";

const host = window as unknown as {
  tabsEvents: Array<{ kind: "model" | "select"; payload: unknown }>;
  setTabValue: (val: string | number) => void;
};
host.tabsEvents = [];

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "tabs-fixture";
target.style.cssText = "padding: 24px; display: grid; gap: 20px; justify-items: start; max-width: 100%";

const activeModel = ref<string | number>("Overview");
const disabledModel = ref<string | number>("Overview");
const usageModel = ref<string | number>("General");
const overflowModel = ref<string | number>("Overview");
const reduceModel = ref<string | number>("Overview");
const longItems = [
  "Overview",
  "Shipments",
  "Customs",
  "Invoices",
  "Suppliers",
  "Warehouses",
  "Quality",
  "Settings",
];
host.setTabValue = (val: string | number) => {
  overflowModel.value = val;
};

createApp(() =>
  h(J3Provider, null, () => [
    h("button", { type: "button", id: "before-tabs" }, "Before"),
    h("div", { "data-id": "active-idle" }, [
      h(J3Tabs, {
        label: "Views",
        items: ["Overview", "Review"],
        modelValue: activeModel.value,
        "onUpdate:modelValue": (value: string | number) => {
          activeModel.value = value;
          host.tabsEvents.push({ kind: "model", payload: value });
        },
        onSelect: (item: unknown) => {
          host.tabsEvents.push({ kind: "select", payload: item });
        },
      }),
    ]),
    h("div", { "data-id": "disabled-tab" }, [
      h(J3Tabs, {
        label: "Views",
        items: ["Overview", { label: "Review", disabled: true }],
        modelValue: disabledModel.value,
        "onUpdate:modelValue": (value: string | number) => {
          disabledModel.value = value;
        },
      }),
    ]),
    h("div", { "data-id": "disabled-all" }, [
      h(J3Tabs, {
        label: "Locked",
        items: ["Overview", "Review"],
        modelValue: "Overview",
        disabled: true,
      }),
    ]),
    h("div", { "data-id": "usage-icons-counts" }, [
      h(J3Tabs, {
        label: "Settings",
        items: [
          { label: "General", icon: "forms", count: 3 },
          { label: "Appearance", icon: "grid", count: 12 },
          { label: "Keys", icon: "keyboard", count: 8 },
        ],
        modelValue: usageModel.value,
        "onUpdate:modelValue": (value: string | number) => {
          usageModel.value = value;
        },
      }),
    ]),
    h("div", { "data-id": "overflow-narrow", style: "width: 240px; max-width: 100%" }, [
      h(J3Tabs, {
        label: "Destinations",
        items: longItems,
        modelValue: overflowModel.value,
        "onUpdate:modelValue": (value: string | number) => {
          overflowModel.value = value;
        },
      }),
    ]),
    h(J3Provider, { motion: "reduce" }, () =>
      h("div", { "data-id": "reduced-motion" }, [
        h(J3Tabs, {
          label: "Motion",
          items: ["Overview", "Review", "Logs"],
          modelValue: reduceModel.value,
          "onUpdate:modelValue": (value: string | number) => {
            reduceModel.value = value;
          },
        }),
      ]),
    ),
  ]),
).use(UI).mount(target);
