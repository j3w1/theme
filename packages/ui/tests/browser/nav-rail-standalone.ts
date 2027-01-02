import { createApp, defineComponent, h, ref } from "vue";
import UI, { J3DockPanel, J3NavRail, type J3NavRailItem, type J3NavRailValue } from "../../src/index";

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

// Remove the harness J3Provider mount so J3NavRail and J3DockPanel render completely on their own
// without J3Provider or any app-level CSS reset.
document.getElementById("app")?.remove();

const style = document.createElement("style");
style.textContent = `
  body { margin: 0; }
  #nav-rail-standalone-fixture {
    width: 100vw;
    height: 100dvh;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-rows: minmax(0, 1fr);
    background: var(--color-v5-canvas);
  }
  @media (max-width: 599px) {
    #nav-rail-standalone-fixture {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: minmax(0, 1fr) auto;
    }
    #standalone-rail-slot {
      grid-row: 2;
      min-width: 0;
    }
    #standalone-main {
      grid-row: 1;
    }
  }
`;
document.head.appendChild(style);

const StandaloneApp = defineComponent({
  setup() {
    const active = ref<J3NavRailValue>("inbox");
    const open = ref(true);

    return () =>
      h("div", { id: "nav-rail-standalone-fixture" }, [
        h("div", { id: "standalone-rail-slot" }, [
          h(J3NavRail, {
            modelValue: active.value,
            items: ITEMS,
            utilityItems: UTILITIES,
            "onUpdate:modelValue": (value: J3NavRailValue) => {
              active.value = value;
            },
          }),
        ]),
        h("main", { id: "standalone-main", style: "min-width: 0; padding: 16px;" }, [
          h("button", { id: "standalone-toggle", type: "button", onClick: () => { open.value = !open.value; } }, "Toggle"),
        ]),
        h(
          J3DockPanel,
          {
            id: "standalone-dock-panel",
            open: open.value,
            title: "Inspector",
            side: "right",
            width: 340,
            "onUpdate:open": (value: boolean) => {
              open.value = value;
            },
          },
          {
            default: () => h("p", { id: "standalone-panel-copy" }, "Standalone panel body"),
          },
        ),
      ]);
  },
});

const host = document.body.appendChild(document.createElement("div"));
createApp(StandaloneApp).use(UI).mount(host);
