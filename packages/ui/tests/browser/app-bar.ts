import { createApp, h, ref } from "vue";
import UI, { J3AppBar, J3Button, J3Provider, J3RouteProgress, J3Tabs, J3Text } from "../../src/index";
import "./long-version.css";

const host = window as unknown as {
  setNarrowWidth: (px: number) => void;
  setNoStampWidth: (px: number) => void;
  setRouteProgress: (progress: number | undefined, state?: "idle" | "loading" | "finish" | "error") => void;
  setRootScale: (scale: number) => void;
};

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "app-bar-fixture";
target.style.cssText = "padding: 24px; display: grid; gap: 20px; width: 100%; max-width: 720px";

const idleTab = ref<string | number>("Work");
const routeTab = ref<string | number>("Logs");
const routeProgress = ref<number | undefined>(58);
const routeState = ref<"idle" | "loading" | "finish" | "error" | undefined>(undefined);
const narrowWidth = ref(640);
const noStampWidth = ref(640);
const bottomTab = ref<string | number>("Queue");
const bottomRouteTab = ref<string | number>("Queue");

host.setNarrowWidth = (px: number) => {
  narrowWidth.value = px;
};
host.setNoStampWidth = (px: number) => {
  noStampWidth.value = px;
};
host.setRouteProgress = (progress, state) => {
  routeProgress.value = progress;
  routeState.value = state;
};
host.setRootScale = (scale: number) => {
  document.documentElement.style.fontSize = scale === 1 ? "" : `${scale * 100}%`;
};

createApp(() =>
  h(J3Provider, null, () => [
    h("button", { type: "button", id: "before-app-bar" }, "Before"),
    h("div", { "data-id": "idle", style: "width: 640px; max-width: 100%" }, [
      h(
        J3AppBar,
        { brand: "app" },
        {
          default: () =>
            h(J3Tabs, {
              label: "Sections",
              items: ["Work", "Logs"],
              modelValue: idleTab.value,
              "onUpdate:modelValue": (v: string | number) => { idleTab.value = v; },
            }),
        },
      ),
    ]),
    h("div", { "data-id": "route-navigating", style: "width: 640px; max-width: 100%" }, [
      h(
        J3AppBar,
        { brand: "app" },
        {
          default: () =>
            h(J3Tabs, {
              label: "Sections",
              items: ["Work", "Logs"],
              modelValue: routeTab.value,
              "onUpdate:modelValue": (v: string | number) => { routeTab.value = v; },
            }),
          route: () =>
            h(J3RouteProgress, {
              inline: true,
              progress: routeProgress.value,
              state: routeState.value,
              label: "Route",
            }),
        },
      ),
    ]),
    h("div", { class: "long-version", "data-id": "overflow", style: `width: ${narrowWidth.value}px; max-width: 100%` }, [
      h(
        J3AppBar,
        { brand: "Workspace", appVersion: "China v21.1" },
        {
          actions: () => h(J3Button, { variant: "danger" }, () => "Stop"),
          agents: () => h(J3Button, { variant: "secondary" }, () => "Agents 3"),
        },
      ),
    ]),
    h("div", { class: "long-version", "data-id": "overflow-long", style: "width: 240px; max-width: 100%" }, [
      h(
        J3AppBar,
        { brand: "Workspace", appVersion: "China v21.1 Production workspace release 2026.12.20" },
        {
          actions: () => h(J3Button, { variant: "danger" }, () => "Stop"),
          agents: () => h(J3Button, { variant: "secondary" }, () => "Agents 3"),
        },
      ),
    ]),
    h("div", { class: "long-version", "data-id": "overflow-long-200", style: "width: 240px; max-width: 100%" }, [
      h(J3AppBar, {
        brand: "Workspace",
        appVersion: "China v21.1 Production workspace release 2026.12.20",
      }),
    ]),
    h("div", { "data-id": "reflow-ltr", dir: "ltr", style: "width: 320px; max-width: 100%" }, [
      h(
        J3AppBar,
        { brand: "Workspace Administration", appVersion: "China v21.1" },
        {
          actions: () => h(J3Button, { variant: "danger" }, () => "Stop"),
          agents: () => h(J3Button, { variant: "secondary" }, () => "Agents 3"),
        },
      ),
    ]),
    h("div", { "data-id": "reflow-rtl", dir: "rtl", style: "width: 320px; max-width: 100%" }, [
      h(
        J3AppBar,
        { brand: "Workspace Administration", appVersion: "China v21.1" },
        {
          actions: () => h(J3Button, { variant: "danger" }, () => "Stop"),
          agents: () => h(J3Button, { variant: "secondary" }, () => "Agents 3"),
        },
      ),
    ]),
    h(
      "div",
      {
        "data-id": "full-slots",
        style: "width: 640px; max-width: 100%; height: 360px; overflow-y: auto; display: flex; flex-direction: column",
      },
      [
        h(
          J3AppBar,
          { brand: "j3w1 / app", bottomTabs: true },
          {
            actions: () => [
              h(J3Text, { tone: "ok", text: "✓ ready" }),
              h(J3Button, { variant: "tertiary", icon: "search", "aria-label": "Search" }),
            ],
            place: () => h(J3Text, { kind: "small", text: "Orders / 4471" }),
            tabs: () =>
              h(J3Tabs, {
                label: "Bottom destinations",
                items: ["Queue", "Shipments", "Reports"],
                modelValue: bottomTab.value,
                "onUpdate:modelValue": (v: string | number) => { bottomTab.value = v; },
              }),
          },
        ),
        h("div", { "data-id": "scroll-body", style: "flex: 0 0 900px" }, "Scrollable workspace content"),
      ],
    ),
    h(
      "main",
      {
        "data-id": "bottom-tabs-route",
        style: "position: relative; width: 640px; max-width: 100%; min-height: 900px; display: flex; flex-direction: column",
      },
      [
        h(
          J3AppBar,
          { brand: "j3w1 / app", bottomTabs: true },
          {
            tabs: () =>
              h(J3Tabs, {
                label: "Route bottom destinations",
                items: ["Queue", "Shipments", "Reports"],
                modelValue: bottomRouteTab.value,
                "onUpdate:modelValue": (v: string | number) => { bottomRouteTab.value = v; },
              }),
            route: () =>
              h(J3RouteProgress, {
                inline: true,
                progress: 58,
                label: "Route",
              }),
          },
        ),
        h("div", { "data-id": "bottom-tabs-route-body", style: "flex: 1 0 700px" }, "Main workspace content"),
      ],
    ),
    h("div", { "data-id": "no-stamp", style: `width: ${noStampWidth.value}px; max-width: 100%` }, [
      h(
        J3AppBar,
        { brand: "Workspace", appVersion: "China v21.1", stamp: false },
        {
          actions: () => h(J3Button, { variant: "danger" }, () => "Stop"),
          agents: () => h(J3Button, { variant: "secondary" }, () => "Agents 3"),
        },
      ),
    ]),
    h("div", { "data-id": "narrow-stamp", style: "width: 240px; max-width: 100%" }, [
      h(
        J3AppBar,
        { brand: "Workspace", appVersion: "China v21.1" },
        {
          actions: () => h(J3Button, { variant: "danger" }, () => "Stop"),
          agents: () => h(J3Button, { variant: "secondary" }, () => "Agents 3"),
        },
      ),
    ]),
  ]),
).use(UI).mount(target);
