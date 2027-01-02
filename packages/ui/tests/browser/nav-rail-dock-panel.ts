import { computed, createApp, defineComponent, h, ref } from "vue";
import UI, {
  J3Button,
  J3Card,
  J3DescriptionList,
  J3DockPanel,
  J3List,
  J3NavRail,
  J3PageHeader,
  J3Provider,
  J3ScrollArea,
  J3Stack,
  J3StatList,
  J3Text,
  type J3NavRailItem,
  type J3NavRailValue,
} from "../../src/index";

const ITEMS: J3NavRailItem[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "inbox", label: "Inbox", icon: "inbox", badge: 3, badgeTooltip: "3 waiting" },
  { id: "work", label: "Work", icon: "work" },
  { id: "chat", label: "Chat", icon: "chat" },
  { id: "agents", label: "Agents", icon: "agents" },
  { id: "files", label: "Files", icon: "layers" },
  { id: "keys", label: "Keys", icon: "key" },
];

const UTILITIES: J3NavRailItem[] = [
  { id: "settings", label: "Settings", icon: "gear" },
];

const STATS = [
  { label: "Active", value: "12" },
  { label: "Waiting", value: "3" },
  { label: "Completed", value: "48" },
  { label: "Latency", value: "18 ms" },
];

const QUEUE_ITEMS = [
  { id: "Q-101", label: "Icon rail responsive widths", count: 5, state: "ok", time: "2m" },
  { id: "Q-102", label: "Docked inspector side panel", count: 3, state: "working", time: "5m" },
  { id: "Q-103", label: "Fold 7 bottom strip scroll cues", count: 2, state: "review", time: "11m" },
  { id: "Q-104", label: "Keyboard focus return on Escape", count: 1, state: "ok", time: "19m" },
  { id: "Q-105", label: "Safe area inset padding", count: 4, state: "queued", time: "28m" },
];

const PANEL_META = [
  { label: "Status", value: "Working" },
  { label: "Surface", value: "True black (#000000)" },
  { label: "Layout", value: "Docked beside page" },
  { label: "Margin", value: "0 px" },
];

const PANEL_EVENTS = [
  { id: "E-1", label: "Rail resized to viewport", state: "ok", time: "10:24" },
  { id: "E-2", label: "Docked panel opened beside main", state: "working", time: "10:26" },
  { id: "E-3", label: "Focus moved to panel container", state: "ok", time: "10:26" },
];

const style = document.createElement("style");
style.textContent = `
  html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: var(--color-v5-canvas); overflow-x: hidden; }
  #nav-rail-dock-fixture { width: 100vw; height: 100dvh; display: grid; }
  .fixture-shell {
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-rows: minmax(0, 1fr);
    background: var(--color-v5-canvas);
  }
  .fixture-main {
    min-width: 0;
    min-height: 0;
    display: grid;
    grid-template-rows: minmax(0, 1fr);
    background: var(--color-v5-canvas);
  }
  .fixture-main-inner {
    padding: 16px;
    min-width: 0;
  }
  @media (max-width: 599px) {
    .fixture-shell {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: minmax(0, 1fr) auto;
    }
    .fixture-rail-slot {
      grid-row: 2;
      min-width: 0;
    }
    .fixture-main {
      grid-row: 1;
    }
  }
`;
document.head.appendChild(style);

const App = defineComponent({
  setup() {
    const active = ref<J3NavRailValue>("inbox");
    const panelOpen = ref(false);
    const viewportWidth = ref(typeof window !== "undefined" ? window.innerWidth : 1440);
    if (typeof window !== "undefined") {
      window.addEventListener("resize", () => {
        viewportWidth.value = window.innerWidth;
      });
    }
    const railOffset = computed(() => {
      const w = viewportWidth.value;
      if (w >= 1280) return 76;
      if (w >= 900) return 68;
      if (w >= 600) return 60;
      return 0;
    });

    return () =>
      h(J3Provider, null, () =>
        h("div", { id: "nav-rail-dock-fixture" }, [
          h("div", { class: "fixture-shell" }, [
            h("div", { class: "fixture-rail-slot" }, [
              h(J3NavRail, {
                modelValue: active.value,
                items: ITEMS,
                utilityItems: UTILITIES,
                "onUpdate:modelValue": (value: J3NavRailValue) => {
                  active.value = value;
                },
              }),
            ]),
            h("main", { id: "fixture-main", class: "fixture-main" }, [
              h(J3ScrollArea, { label: "Workspace" }, () =>
                h("div", { class: "fixture-main-inner" }, [
                  h(J3Stack, { gap: 14 }, () => [
                    h(
                      J3PageHeader,
                      {
                        title: `Workspace: ${String(active.value)}`,
                        description: "Docked panels sit beside this content without floating over it or adding outer margins.",
                        count: 5,
                      },
                      {
                        actions: () =>
                          h(
                            J3Button,
                            {
                              id: "toggle-dock-panel",
                              onClick: () => {
                                panelOpen.value = !panelOpen.value;
                              },
                            },
                            () => (panelOpen.value ? "Close inspector" : "Open inspector"),
                          ),
                      },
                    ),
                    h(J3StatList, { items: STATS }),
                    h(
                      J3Card,
                      { title: "Active items", description: "Page content narrows cleanly beside the docked panel" },
                      () => h(J3List, { items: QUEUE_ITEMS }),
                    ),
                    h("input", {
                      id: "fixture-draft-input",
                      type: "text",
                      placeholder: "Draft note",
                      style: "background: var(--color-v5-canvas); color: var(--color-v5-text); border: var(--v5-size-hair) solid var(--color-v5-line); padding: 6px 8px; max-width: 260px;",
                    }),
                  ]),
                ]),
              ),
            ]),
            h(
              J3DockPanel,
              {
                id: "fixture-dock-panel",
                open: panelOpen.value,
                title: "Inspector",
                side: "right",
                width: 360,
                railOffset: railOffset.value,
                "onUpdate:open": (value: boolean) => {
                  panelOpen.value = value;
                },
              },
              {
                default: () =>
                  h(J3Stack, { gap: 12 }, () => [
                    h(J3Text, { kind: "body", text: "Full-height docked details on true black." }),
                    h(J3DescriptionList, { items: PANEL_META }),
                    h(J3List, { items: PANEL_EVENTS }),
                    h(J3Button, { id: "dock-inner-btn", variant: "secondary" }, () => "Inspect log"),
                  ]),
                footer: ({ close }: { close: () => void }) =>
                  h(J3Button, { id: "dock-footer-close", variant: "tertiary", onClick: close }, () => "Done"),
              },
            ),
          ]),
        ]),
      );
  },
});

const host = document.body.appendChild(document.createElement("div"));
createApp(App).use(UI).mount(host);
