import { createSSRApp, h, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Disclosure, J3Provider, J3Tree } from "../../src/index";

const state = window as unknown as {
  ssrHtml: string;
  ssrHydrated: boolean;
  hydrate: () => void;
};

const App = {
  setup() {
    const closedOpen = ref(false);
    const openOpen = ref(true);
    const selected = ref<string | number>("draft");
    const expanded = ref<Array<string | number>>(["release"]);
    const collapsedExpanded = ref<Array<string | number>>([]);

    const items = [
      {
        id: "release",
        label: "Release notes",
        children: [
          { id: "draft", label: "draft.md" },
          { id: "final", label: "signed.md" },
        ],
      },
      { id: "report", label: "checks.json" },
    ];

    return () =>
      h(J3Provider, null, () =>
        h("div", { id: "ssr-dt-wrap" }, [
          h(
            J3Disclosure,
            {
              id: "ssr-disclosure-closed",
              label: "Closed details",
              open: closedOpen.value,
              "onUpdate:open": (next: boolean) => {
                closedOpen.value = next;
              },
            },
            { default: () => "Closed body text" },
          ),
          h(
            J3Disclosure,
            {
              id: "ssr-disclosure-open",
              label: "Open details",
              open: openOpen.value,
              "onUpdate:open": (next: boolean) => {
                openOpen.value = next;
              },
            },
            { default: () => "Open body text" },
          ),
          h(J3Tree, {
            id: "ssr-tree-open",
            label: "Open tree",
            items,
            modelValue: selected.value,
            expanded: expanded.value,
            "onUpdate:modelValue": (next: string | number) => {
              selected.value = next;
            },
            "onUpdate:expanded": (next: Array<string | number>) => {
              expanded.value = next;
            },
          }),
          h(J3Tree, {
            id: "ssr-tree-closed",
            label: "Closed tree",
            items,
            expanded: collapsedExpanded.value,
            "onUpdate:expanded": (next: Array<string | number>) => {
              collapsedExpanded.value = next;
            },
          }),
          h("output", { id: "ssr-dt-state" }, `${closedOpen.value}|${openOpen.value}|${selected.value}|${expanded.value.join(",")}`),
        ]),
      );
  },
};

const host = document.body.appendChild(document.createElement("section"));
host.id = "disclosure-tree-ssr";
const serverApp = createSSRApp(App).use(UI);
host.innerHTML = state.ssrHtml = await renderToString(serverApp);
state.hydrate = () => {
  const clientApp = createSSRApp(App).use(UI);
  clientApp.mount(host);
  state.ssrHydrated = true;
};
