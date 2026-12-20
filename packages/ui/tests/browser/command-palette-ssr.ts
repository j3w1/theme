import { createSSRApp, h, provide } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3CommandPalette, J3Provider } from "../../src/index";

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

const SAMPLE_ITEMS = [
  { label: "Open tokens", group: "Foundations", icon: "arrow", details: "Foundations › Tokens", shortcut: ["↵"] },
];

const SpecimenApp = {
  setup() {
    provide("j3-specimen", true);
    return () =>
      h(J3Provider, null, () =>
        h("div", { id: "ssr-command-palette-host" }, [
          h(J3CommandPalette, {
            id: "ssr-cp-active",
            open: true,
            title: "Commands",
            items: SAMPLE_ITEMS,
          }),
          h(J3CommandPalette, {
            id: "ssr-cp-empty",
            open: true,
            title: "Commands",
            items: [],
          }),
        ]),
      );
  },
};

const makeLiveApp = (id: string, open: boolean) => ({
  setup() {
    return () =>
      h(J3Provider, null, () =>
        h(J3CommandPalette, {
          id,
          open,
          title: "Commands",
          items: SAMPLE_ITEMS,
        }),
      );
  },
});

const specimenHost = document.body.appendChild(document.createElement("section"));
specimenHost.id = "command-palette-ssr";
specimenHost.innerHTML = state.ssrHtml = await renderToString(createSSRApp(SpecimenApp).use(UI));
state.hydrate = () => {
  createSSRApp(SpecimenApp).use(UI).mount(specimenHost);
  state.ssrHydrated = true;
};

const liveClosedHost = document.body.appendChild(document.createElement("section"));
liveClosedHost.id = "command-palette-ssr-live-closed";
const LiveClosedApp = makeLiveApp("ssr-live-closed", false);
liveClosedHost.innerHTML = state.liveClosedHtml = await renderToString(createSSRApp(LiveClosedApp).use(UI));
state.hydrateLiveClosed = () => {
  createSSRApp(LiveClosedApp).use(UI).mount(liveClosedHost);
  state.liveClosedHydrated = true;
};

const liveOpenHost = document.body.appendChild(document.createElement("section"));
liveOpenHost.id = "command-palette-ssr-live-open";
const LiveOpenApp = makeLiveApp("ssr-live-open", true);
liveOpenHost.innerHTML = state.liveOpenHtml = await renderToString(createSSRApp(LiveOpenApp).use(UI));
state.hydrateLiveOpen = () => {
  createSSRApp(LiveOpenApp).use(UI).mount(liveOpenHost);
  state.liveOpenHydrated = true;
};
