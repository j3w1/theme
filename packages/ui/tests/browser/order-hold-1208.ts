import { createApp, h, ref } from "vue";
import UI, {
  J3Button,
  J3HoverCard,
  J3List,
  J3Provider,
  J3Skeleton,
  J3Tree,
} from "../../src/index";

const host = document.body.appendChild(document.createElement("section"));
host.id = "hold-1208-fixture";
host.style.cssText = "padding: 16px; max-width: 640px";
document.getElementById("app")?.setAttribute("hidden", "");

const liveItems = ref([
  { id: "a", title: "Alpha", count: 1 },
  { id: "b", title: "Beta", count: 2 },
  { id: "c", title: "Gamma", count: 3 },
  { id: "d", title: "Delta", count: 4 },
  { id: "e", title: "Epsilon", count: 5 },
]);

const skeletonLoading = ref(true);
const buttonLoading = ref(false);
const treeExpanded = ref<Array<string | number>>([]);

(window as unknown as Record<string, unknown>).__hold1208 = {
  liveItems,
  skeletonLoading,
  buttonLoading,
  reorderLive: () => {
    liveItems.value = [
      { id: "c", title: "Gamma", count: 9 },
      { id: "a", title: "Alpha", count: 4 },
      { id: "b", title: "Beta", count: 2 },
      { id: "d", title: "Delta", count: 4 },
      { id: "e", title: "Epsilon", count: 5 },
    ];
  },
};

createApp(() =>
  h(J3Provider, null, () =>
    h("div", { id: "hold-1208-root", style: "display: grid; gap: 20px" }, [
      h("div", { id: "hold-scroll-wrap", style: "max-height: 110px; overflow-y: auto" }, [
        h(J3List, {
          id: "hold-list",
          items: liveItems.value,
          holdOrder: true,
          initialLimit: 3,
          limitStep: 2,
        }),
      ]),
      h(J3Tree, {
        id: "compact-tree",
        label: "Project files",
        compactFolders: true,
        items: [
          {
            id: "src",
            label: "src",
            children: [
              {
                id: "packages",
                label: "packages",
                children: [
                  {
                    id: "ui",
                    label: "ui",
                    children: [
                      { id: "btn", label: "Button.vue" },
                      { id: "list", label: "List.vue" },
                    ],
                  },
                ],
              },
            ],
          },
        ],
        expanded: treeExpanded.value,
        "onUpdate:expanded": (next: Array<string | number>) => {
          treeExpanded.value = next;
        },
      }),
      h("div", { id: "latch-section" }, [
        h(
          J3Skeleton,
          { loading: skeletonLoading.value, latch: true, lines: 2, label: "Loading feed" },
          {
            default: ({ refreshing }: { refreshing: boolean }) =>
              h("div", { id: "latch-content", "data-refreshing": String(refreshing) }, refreshing ? "Refreshing…" : "Feed ready"),
          },
        ),
      ]),
      h("div", { id: "delay-section" }, [
        h(
          J3Button,
          { id: "delay-btn", variant: "secondary", loading: buttonLoading.value, loadingDelay: 200 },
          () => "Sync",
        ),
      ]),
      h("div", { id: "glide-section", style: "display: flex; gap: 16px" }, [
        h(
          J3HoverCard,
          { label: "First card" },
          {
            default: () => h("button", { id: "glide-a", type: "button" }, "First"),
            card: () => h("p", "First details"),
          },
        ),
        h(
          J3HoverCard,
          { label: "Second card" },
          {
            default: () => h("button", { id: "glide-b", type: "button" }, "Second"),
            card: () => h("p", "Second details"),
          },
        ),
      ]),
    ]),
  ),
)
  .use(UI)
  .mount(host);
