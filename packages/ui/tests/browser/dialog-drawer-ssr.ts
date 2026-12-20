import { createSSRApp, h, provide } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Button, J3Dialog, J3Drawer, J3Provider, J3Text } from "../../src/index";

type SsrState = {
  ssrHtml: string;
  liveClosedHtml: string;
  liveOpenHtml: string;
  ssrHydrated: boolean;
  liveClosedHydrated: boolean;
  liveOpenHydrated: boolean;
  hydrate: () => void;
  hydrateLiveClosed: () => void;
  hydrateLiveOpen: () => void;
};

const state = window as unknown as SsrState;

const SpecimenApp = {
  setup() {
    provide("j3-specimen", true);
    return () =>
      h(J3Provider, null, () =>
        h("div", { id: "ssr-dialog-drawer-host" }, [
          h(
            J3Dialog,
            { id: "ssr-dialog-standard", open: true, title: "Save draft?" },
            {
              default: () => "Review the draft before saving.",
              footer: () => [h(J3Button, null, () => "Cancel"), h(J3Button, { variant: "primary" }, () => "Save")],
            },
          ),
          h(
            J3Drawer,
            { id: "ssr-drawer-right", open: true, side: "right", title: "Right" },
            { default: () => h(J3Text, { kind: "small", text: "320 px" }) },
          ),
          h(
            J3Drawer,
            { id: "ssr-drawer-left", open: true, side: "left", title: "Left" },
            { default: () => h(J3Text, { kind: "small", text: "320 px" }) },
          ),
        ]),
      );
  },
};

const makeLiveApp = (prefix: string, open: boolean) => ({
  setup() {
    return () =>
      h(J3Provider, null, () => [
        h(J3Dialog, { id: `${prefix}-dialog`, open, title: "Publish release 5.0.0?" }, () => "Ready."),
        h(J3Drawer, { id: `${prefix}-drawer`, open, side: "left", title: "Browse docs" }, () => "Navigation."),
      ]);
  },
});

const specimenHost = document.body.appendChild(document.createElement("section"));
specimenHost.id = "dialog-drawer-ssr";
specimenHost.innerHTML = state.ssrHtml = await renderToString(createSSRApp(SpecimenApp).use(UI));
state.hydrate = () => {
  createSSRApp(SpecimenApp).use(UI).mount(specimenHost);
  state.ssrHydrated = true;
};

const liveClosedHost = document.body.appendChild(document.createElement("section"));
liveClosedHost.id = "dialog-drawer-ssr-live-closed";
const LiveClosedApp = makeLiveApp("ssr-live-closed", false);
liveClosedHost.innerHTML = state.liveClosedHtml = await renderToString(createSSRApp(LiveClosedApp).use(UI));
state.hydrateLiveClosed = () => {
  createSSRApp(LiveClosedApp).use(UI).mount(liveClosedHost);
  state.liveClosedHydrated = true;
};

const liveOpenHost = document.body.appendChild(document.createElement("section"));
liveOpenHost.id = "dialog-drawer-ssr-live-open";
const LiveOpenApp = makeLiveApp("ssr-live-open", true);
liveOpenHost.innerHTML = state.liveOpenHtml = await renderToString(createSSRApp(LiveOpenApp).use(UI));
state.hydrateLiveOpen = () => {
  createSSRApp(LiveOpenApp).use(UI).mount(liveOpenHost);
  state.liveOpenHydrated = true;
};
