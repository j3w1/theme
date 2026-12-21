import { createApp, defineComponent, h, provide, ref } from "vue";
import UI, { J3Button, J3Dialog, J3Drawer, J3Provider, J3Text } from "../../src/index";

const openStandard = ref(false);
const openPersistent = ref(false);
const openBusy = ref(false);
const busySubmitting = ref(true);
const openLong = ref(false);
const openRightDrawer = ref(false);
const openRightDrawerLong = ref(false);
const openLeftDrawer = ref(false);
const openPersistentDrawer = ref(false);
const openReducedDialog = ref(false);
const openReducedDrawer = ref(false);
const openBareDialog = ref(false);
const openBusyFormDialog = ref(false);
const busyFormActive = ref(true);
const behindClicks = ref(0);

const SpecimenBox = defineComponent({
  setup(_, { slots }) {
    provide("j3-specimen", true);
    return () => h("div", { class: "specimen-box" }, slots.default?.());
  },
});

const target = document.body.appendChild(document.createElement("section"));
target.id = "dialog-drawer-fixture";
target.style.cssText = "padding: 24px; min-height: 200vh;";
document.getElementById("app")?.setAttribute("hidden", "");

createApp(() => [
  h(J3Provider, null, () => [
    // Inline specimens for every inventory state.
    h(SpecimenBox, null, () => [
      h(
        J3Dialog,
        { id: "specimen-dialog-standard", open: true, title: "Save draft?" },
        {
          default: () => "Review the draft before saving.",
          footer: () => [
            h(J3Button, null, () => "Cancel"),
            h(J3Button, { variant: "primary" }, () => "Save"),
          ],
        },
      ),
      h(
        J3Dialog,
        { id: "specimen-dialog-busy", open: true, title: "Publishing release" },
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
        { id: "specimen-drawer-right", open: true, side: "right", title: "Right" },
        { default: () => h(J3Text, { kind: "small", text: "320 px" }) },
      ),
      h(
        J3Drawer,
        { id: "specimen-drawer-left", open: true, side: "left", title: "Left" },
        { default: () => h(J3Text, { kind: "small", text: "320 px" }) },
      ),
      h(
        J3Drawer,
        {
          id: "specimen-drawer-right-scroll",
          open: true,
          side: "right",
          title: "Right",
          style: "width: 120px; height: 240px;",
        },
        {
          default: () =>
            Array.from({ length: 20 }, (_, i) => h("p", { style: "margin: 0 0 6px" }, `Right item ${i + 1}`)),
        },
      ),
      h(
        J3Drawer,
        {
          id: "specimen-drawer-left-scroll",
          open: true,
          side: "left",
          title: "Left",
          style: "width: 120px; height: 240px;",
        },
        {
          default: () =>
            Array.from({ length: 20 }, (_, i) => h("p", { style: "margin: 0 0 6px" }, `Left item ${i + 1}`)),
        },
      ),
    ]),

    // Live triggers and a background target to verify dim presses never leak behind the modal (#190).
    h("div", { id: "trigger-bar", style: "display: flex; flex-wrap: wrap; gap: 8px; margin-top: 24px;" }, [
      h(J3Button, { id: "open-standard", onClick: () => { openStandard.value = true; } }, () => "Open dialog"),
      h(J3Button, { id: "open-persistent", onClick: () => { openPersistent.value = true; } }, () => "Open persistent"),
      h(J3Button, { id: "open-busy", onClick: () => { busySubmitting.value = true; openBusy.value = true; } }, () => "Open busy"),
      h(J3Button, { id: "open-long", onClick: () => { openLong.value = true; } }, () => "Open long"),
      h(J3Button, { id: "open-right-drawer", onClick: () => { openRightDrawer.value = true; } }, () => "Open right drawer"),
      h(J3Button, { id: "open-right-drawer-long", onClick: () => { openRightDrawerLong.value = true; } }, () => "Open long right drawer"),
      h(J3Button, { id: "open-left-drawer", onClick: () => { openLeftDrawer.value = true; } }, () => "Open left drawer"),
      h(J3Button, { id: "open-persistent-drawer", onClick: () => { openPersistentDrawer.value = true; } }, () => "Open persistent drawer"),
      h(J3Button, { id: "open-bare-dialog", onClick: () => { openBareDialog.value = true; } }, () => "Open bare dialog"),
      h(J3Button, { id: "open-busy-form-dialog", onClick: () => { busyFormActive.value = true; openBusyFormDialog.value = true; } }, () => "Open busy form dialog"),
      h(
        "button",
        {
          id: "behind-target",
          type: "button",
          style: "position: fixed; top: 8px; left: 8px; width: 48px; height: 48px;",
          onClick: () => { behindClicks.value += 1; },
        },
        () => `Behind:${behindClicks.value}`,
      ),
    ]),

    h(
      J3Dialog,
      {
        id: "live-dialog-standard",
        open: openStandard.value,
        title: "Publish release 5.0.0?",
        "onUpdate:open": (v: boolean) => { openStandard.value = v; },
      },
      {
        default: () => "Creates a release tarball and publishes its documentation.",
        footer: ({ close }: { close: () => void }) => [
          h(J3Button, { id: "std-cancel", onClick: close }, () => "Cancel"),
          h(J3Button, { id: "std-confirm", variant: "primary", onClick: close }, () => "Publish"),
        ],
      },
    ),

    h(
      J3Dialog,
      {
        id: "live-dialog-persistent",
        open: openPersistent.value,
        persistent: true,
        title: "Unsaved changes",
        "onUpdate:open": (v: boolean) => { openPersistent.value = v; },
      },
      {
        default: () => "Choose Discard or Keep editing.",
        footer: ({ close }: { close: () => void }) => [
          h(J3Button, { id: "persist-close", onClick: close }, () => "Keep editing"),
        ],
      },
    ),

    h(
      J3Dialog,
      {
        id: "live-dialog-busy",
        open: openBusy.value,
        title: "Publishing release",
        "onUpdate:open": (v: boolean) => { openBusy.value = v; },
      },
      {
        default: () => "Uploading j3w1-ui-5.0.0.tgz.",
        footer: () => [
          h(J3Button, { id: "busy-cancel", disabled: busySubmitting.value, onClick: () => { openBusy.value = false; } }, () => "Cancel"),
          h(
            J3Button,
            {
              id: "busy-publish",
              variant: "primary",
              loading: busySubmitting.value,
              onClick: () => { busySubmitting.value = !busySubmitting.value; },
            },
            () => "Publish",
          ),
        ],
      },
    ),

    h(
      J3Dialog,
      {
        id: "live-dialog-long",
        open: openLong.value,
        title: "Review dispatches",
        "onUpdate:open": (v: boolean) => { openLong.value = v; },
      },
      {
        default: () => Array.from({ length: 40 }, (_, i) => h("p", { style: "margin: 0 0 8px" }, `Dispatch batch ${i + 1}`)),
        footer: ({ close }: { close: () => void }) => [
          h(J3Button, { onClick: close }, () => "Close"),
        ],
      },
    ),

    h(
      J3Drawer,
      {
        id: "live-drawer-right",
        open: openRightDrawer.value,
        side: "right",
        title: "Filters",
        "onUpdate:open": (v: boolean) => { openRightDrawer.value = v; },
      },
      {
        default: () => "Right drawer / phone bottom sheet content.",
        footer: ({ close }: { close: () => void }) => [
          h(J3Button, { id: "drawer-right-reset", variant: "tertiary", onClick: close }, () => "Reset"),
          h(J3Button, { id: "drawer-right-apply", variant: "primary", onClick: close }, () => "Apply"),
        ],
      },
    ),

    h(
      J3Drawer,
      {
        id: "live-drawer-right-long",
        open: openRightDrawerLong.value,
        side: "right",
        title: "Filters and options",
        "onUpdate:open": (v: boolean) => { openRightDrawerLong.value = v; },
      },
      {
        default: () => Array.from({ length: 30 }, (_, i) => h("p", { style: "margin: 0 0 8px" }, `Filter option ${i + 1}`)),
        footer: ({ close }: { close: () => void }) => [
          h(J3Button, { id: "drawer-right-long-reset", variant: "tertiary", onClick: close }, () => "Reset"),
          h(J3Button, { id: "drawer-right-long-apply", variant: "primary", onClick: close }, () => "Apply"),
        ],
      },
    ),

    h(
      J3Drawer,
      {
        id: "live-drawer-left",
        open: openLeftDrawer.value,
        side: "left",
        title: "Browse docs",
        "onUpdate:open": (v: boolean) => { openLeftDrawer.value = v; },
      },
      {
        default: () => Array.from({ length: 30 }, (_, i) => h("p", { style: "margin: 0 0 8px" }, `Doc section ${i + 1}`)),
      },
    ),

    h(
      J3Drawer,
      {
        id: "live-drawer-persistent",
        open: openPersistentDrawer.value,
        side: "right",
        persistent: true,
        title: "Unsaved filter preset",
        "onUpdate:open": (v: boolean) => { openPersistentDrawer.value = v; },
      },
      {
        default: () => "Save or discard changes before closing.",
        footer: ({ close }: { close: () => void }) => [
          h(J3Button, { id: "drawer-persist-close", onClick: close }, () => "Keep editing"),
        ],
      },
    ),

    // Review a5 findings 2-4 browser probes: bare <J3Dialog open>, busy toggle without loading button, and <form method="dialog"> under busy.
    h(
      J3Dialog,
      {
        id: "live-dialog-bare",
        open: openBareDialog.value,
        "onUpdate:open": (v: boolean) => { openBareDialog.value = v; },
      },
      { default: () => "Dialog without title or label." },
    ),

    h(
      J3Dialog,
      {
        id: "live-dialog-busy-form",
        open: openBusyFormDialog.value,
        busy: busyFormActive.value,
        title: "Form submission guard",
        "onUpdate:open": (v: boolean) => { openBusyFormDialog.value = v; },
      },
      {
        default: () =>
          h("form", { id: "live-method-dialog-form", method: "dialog" }, [
            h(J3Button, { id: "live-method-dialog-submit", type: "submit", variant: "primary" }, () => "Submit dialog form"),
          ]),
      },
    ),
  ]),

  // Reduced-motion provider section (verifies J3Provider motion="reduce" independently of OS media).
  h(J3Provider, { id: "reduced-provider", motion: "reduce" }, () => [
    h("div", { style: "display: flex; gap: 8px; margin-top: 16px;" }, [
      h(J3Button, { id: "open-reduced-dialog", onClick: () => { openReducedDialog.value = true; } }, () => "Open reduced dialog"),
      h(J3Button, { id: "open-reduced-drawer", onClick: () => { openReducedDrawer.value = true; } }, () => "Open reduced drawer"),
    ]),
    h(
      J3Dialog,
      {
        id: "live-dialog-reduced",
        open: openReducedDialog.value,
        title: "Reduced motion dialog",
        "onUpdate:open": (v: boolean) => { openReducedDialog.value = v; },
      },
      {
        default: () => "No motion under J3Provider motion='reduce'.",
        footer: ({ close }: { close: () => void }) => [
          h(J3Button, { id: "reduced-dialog-close", onClick: close }, () => "Close"),
        ],
      },
    ),
    h(
      J3Drawer,
      {
        id: "live-drawer-reduced",
        open: openReducedDrawer.value,
        side: "right",
        title: "Reduced motion drawer",
        "onUpdate:open": (v: boolean) => { openReducedDrawer.value = v; },
      },
      {
        default: () => "No motion under J3Provider motion='reduce'.",
        footer: ({ close }: { close: () => void }) => [
          h(J3Button, { id: "reduced-drawer-close", onClick: close }, () => "Close"),
        ],
      },
    ),
  ]),
]).use(UI).mount(target);

(window as unknown as {
  __setBusySubmitting?: (v: boolean) => void;
  __setBusyFormActive?: (v: boolean) => void;
  __closeBusyFormFromParent?: () => void;
  __isBusyFormOpen?: () => boolean;
}).__setBusySubmitting = (v: boolean) => {
  busySubmitting.value = v;
};
(window as unknown as { __setBusyFormActive?: (v: boolean) => void }).__setBusyFormActive = (v: boolean) => {
  busyFormActive.value = v;
};
(window as unknown as { __closeBusyFormFromParent?: () => void }).__closeBusyFormFromParent = () => {
  openBusyFormDialog.value = false;
};
(window as unknown as { __isBusyFormOpen?: () => boolean }).__isBusyFormOpen = () => openBusyFormDialog.value;
