import { createSSRApp, h, provide } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Button, J3Dialog, J3Drawer, J3Provider, J3Text } from "../../src/index";

type SsrState = {
  ssrHtml: string;
  liveClosedHtml: string;
  liveOpenHtml: string;
  phoneSheetHtml: string;
  ssrHydrated: boolean;
  liveClosedHydrated: boolean;
  liveOpenHydrated: boolean;
  phoneSheetHydrated: boolean;
  hydrate: () => void;
  hydrateLiveClosed: () => void;
  hydrateLiveOpen: () => void;
  hydratePhoneSheet: () => void;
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
            J3Dialog,
            { id: "ssr-dialog-submitting", open: true, busy: true, title: "Publishing release" },
            {
              default: () => "Uploading j3w1-ui-5.0.0.tgz.",
              footer: () => [
                h(J3Button, { disabled: true }, () => "Cancel"),
                h(J3Button, { variant: "primary", loading: true }, () => "Publish"),
              ],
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
        h(
          J3Dialog,
          { id: `${prefix}-dialog-standard`, open, title: "Publish release 5.0.0?" },
          {
            default: () => "Ready.",
            footer: () => [h(J3Button, null, () => "Cancel"), h(J3Button, { variant: "primary" }, () => "Publish")],
          },
        ),
        h(
          J3Dialog,
          { id: `${prefix}-dialog-submitting`, open, busy: true, title: "Publishing release" },
          {
            default: () => "Uploading j3w1-ui-5.0.0.tgz.",
            footer: () => [
              h(J3Button, { disabled: true }, () => "Cancel"),
              h(J3Button, { variant: "primary", loading: true }, () => "Publish"),
            ],
          },
        ),
        h(
          J3Drawer,
          { id: `${prefix}-drawer-right`, open, side: "right", title: "Filters" },
          {
            default: () => "Right drawer / phone bottom sheet.",
            footer: () => [h(J3Button, { variant: "tertiary" }, () => "Reset"), h(J3Button, { variant: "primary" }, () => "Apply")],
          },
        ),
        h(J3Drawer, { id: `${prefix}-drawer-left`, open, side: "left", title: "Browse docs" }, () => "Navigation."),
      ]);
  },
});

const PhoneSheetApp = {
  setup() {
    return () =>
      h(J3Provider, null, () =>
        h(
          J3Drawer,
          { id: "ssr-phone-bottom-sheet", open: true, side: "right", title: "Filters" },
          {
            default: () => "Phone bottom sheet body.",
            footer: () => [h(J3Button, { variant: "tertiary" }, () => "Reset"), h(J3Button, { variant: "primary" }, () => "Apply")],
          },
        ),
      );
  },
};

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

const phoneSheetHost = document.body.appendChild(document.createElement("section"));
phoneSheetHost.id = "dialog-drawer-ssr-phone-sheet";
phoneSheetHost.innerHTML = state.phoneSheetHtml = await renderToString(createSSRApp(PhoneSheetApp).use(UI));
state.hydratePhoneSheet = () => {
  createSSRApp(PhoneSheetApp).use(UI).mount(phoneSheetHost);
  state.phoneSheetHydrated = true;
};
