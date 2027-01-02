import { computed, createApp, defineComponent, h, ref } from "vue";
import UI, {
  J3Button,
  J3DockPanel,
  J3NavRail,
  J3Provider,
  J3Stack,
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
    padding: 16px;
    overflow: auto;
    background: var(--color-v5-canvas);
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
              h(J3Stack, { gap: 10 }, () => [
                h(J3Text, { kind: "h1", text: `Workspace: ${String(active.value)}` }),
                h(J3Text, {
                  kind: "body",
                  text: "Docked panels sit beside this content without floating over it or adding outer margins.",
                }),
                h("input", {
                  id: "fixture-draft-input",
                  type: "text",
                  placeholder: "Draft note",
                  style: "background: var(--color-v5-canvas); color: var(--color-v5-text); border: var(--v5-size-hair) solid var(--color-v5-line); padding: 6px 8px; max-width: 240px;",
                }),
                h(
                  J3Button,
                  {
                    id: "toggle-dock-panel",
                    style: "justify-self: start",
                    onClick: () => {
                      panelOpen.value = !panelOpen.value;
                    },
                  },
                  () => (panelOpen.value ? "Close inspector" : "Open inspector"),
                ),
              ]),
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
                  h(J3Stack, { gap: 8 }, () => [
                    h(J3Text, { kind: "body", text: "Full-height docked details on true black." }),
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
