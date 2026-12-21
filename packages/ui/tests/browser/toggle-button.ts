import { createApp, h, ref } from "vue";
import UI, { J3Button, J3ButtonGroup, J3Icon, J3Provider, J3ToggleButton } from "../../src/index";

document.getElementById("app")!.hidden = true;
const target = document.body.appendChild(document.createElement("main"));
const checked = ref(false);
const activations = ref(0);
const pinned = ref(false);
const saved = ref(false);
const kept = ref(false);
const action = ref("");
const click = (name: string) => () => { action.value = name; };
createApp(() => h(J3Provider, { style: "display:grid; justify-items:start; gap:16px; padding:16px" }, () => [
  h(J3ToggleButton, { label: "Check", modelValue: checked.value, "onUpdate:modelValue": (v: boolean) => { checked.value = v; },
    onClick: () => { activations.value++; } }),
  h(J3ToggleButton, { label: "Locked", disabled: true, variant: "danger" }),
  h(J3ButtonGroup, { label: "History" }, () => [
    h(J3Button, { onClick: click("Back") }, () => "Back"),
    h(J3Button, { disabled: true, onClick: click("Next") }, () => "Next"),
    h(J3Button, { loading: true, onClick: click("Reload") }, () => "Reload"),
    h(J3ToggleButton, { label: "Pin", modelValue: true }),
  ]),
  h(J3ButtonGroup, { label: "Draft" }, () => [
    h(J3Button, null, () => "Undo"),
    h(J3Button, null, () => "Redo"),
    h(J3Button, { variant: "primary" }, () => "Save"),
  ]),
  h("output", { "data-activations": activations.value }, action.value),
  h(J3ToggleButton, { icon: "save", "aria-label": "Keep", modelValue: kept.value,
    "onUpdate:modelValue": (v: boolean) => { kept.value = v; } }),
  h(J3ButtonGroup, { label: "Files" }, () => [
    h(J3ToggleButton, { icon: "save", "aria-label": "Keep file", modelValue: saved.value,
      "onUpdate:modelValue": (v: boolean) => { saved.value = v; } }),
    h(J3ToggleButton, { icon: "save", "aria-label": "Keep locked file", modelValue: true, disabled: true }),
    h(J3ToggleButton, { label: "Publish", variant: "primary", modelValue: true }),
  ]),
  h(J3ToggleButton, { label: "Share", variant: "primary", modelValue: true }),
  h(J3ButtonGroup, { label: "Read only" }, () => [
    h(J3Button, null, () => "Start"),
    h(J3ToggleButton, { label: "Fixed", disabled: true, modelValue: true }),
    h(J3Button, { variant: "primary", disabled: true }, () => "Send"),
    h(J3Button, null, () => "End"),
  ]),
  h(J3Provider, { motion: "reduce" }, () => h(J3ButtonGroup, { label: "Quiet" }, () => [
    h(J3Button, null, () => "First"),
    h(J3ToggleButton, { label: "Quiet toggle" }),
  ])),
])).use(UI).mount(target);

// Also exercise the default group and toggle without a provider or layout wrapper.
const bare = document.body.appendChild(document.createElement("section"));
createApp(() => [
  h(J3ToggleButton, { label: "Unwrapped" }),
  h(J3ButtonGroup, { label: "Orders" }, () => [
    h(J3Button, null, () => "Approve pending orders"),
    h(J3ToggleButton, { label: "Reassign current request" }),
    h(J3Button, null, () => "Add to drafts for later"),
  ]),
  h(J3ButtonGroup, { label: "Pins", style: "--mono: sans-serif" }, () => [
    h(J3ToggleButton, { label: "Pin draft", modelValue: pinned.value, "onUpdate:modelValue": (v: boolean) => { pinned.value = v; } }),
    h(J3ToggleButton, { modelValue: pinned.value }, () => h("span", "Pin message")),
    h(J3Button, null, () => "Move"),
  ]),
  h(J3ButtonGroup, { label: "Approvals" }, () => [
    h(J3Button, null, () => "First"),
    h(J3ToggleButton, { label: "Review pending approvals assigned to the publishing team" }),
    h(J3Button, null, () => "Last"),
  ]),
  h(J3ButtonGroup, { label: "References" }, () => [
    h(J3Button, null, () => "Previous"),
    h(J3Button, { icon: "save" }, () => "SavePublishingTeamApprovalReferenceWithoutWordBreaks"),
  ]),
  // #430 reviews a3 and a4: a built-in and a custom 16 px icon beside grouped text.
  h(J3ButtonGroup, { label: "Icon members" }, () => [
    h(J3Button, { icon: "save" }, () => "Store"),
    h(J3Button, null, {
      icon: () => h("svg", { class: "own-glyph", width: 16, height: 16, viewBox: "0 0 16 16", "aria-hidden": "true" },
        h("rect", { width: 16, height: 16, fill: "currentColor" })),
      default: () => "Custom",
    }),
  ]),
  // #473: a custom slot icon taller than J3Button's 16 px labelled icon.
  h(J3ButtonGroup, { label: "Large icon members" }, () => [
    h(J3Button, null, {
      icon: () => h("svg", { class: "own-glyph-large", width: 24, height: 24, viewBox: "0 0 24 24", "aria-hidden": "true" },
        h("rect", { width: 24, height: 24, fill: "currentColor" })),
      default: () => "Large",
    }),
    h(J3Button, null, () => "Plain"),
  ]),
  // #473 review a1: a wrapped 24 px svg and a non-square img with explicit dimensions in labelled members' icon slots.
  h(J3ButtonGroup, { label: "Slot icon shapes" }, () => [
    h(J3Button, null, {
      icon: () => h("span", { class: "own-wrap" },
        h("svg", { class: "own-glyph-wrapped", width: 24, height: 24, viewBox: "0 0 24 24", "aria-hidden": "true" },
          h("rect", { width: 24, height: 24, fill: "currentColor" }))),
      default: () => "Wrapped",
    }),
    h(J3Button, null, {
      icon: () => h("img", { class: "own-img", width: 32, height: 24, alt: "",
        src: "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='32' height='24'><rect width='32' height='24'/></svg>") }),
      default: () => "Wide",
    }),
    // #473 review a2: a dimensioned svg without a viewBox (A119: not scaled, keeps its own size and all its art)
    // and an img inside an svg's foreignObject, which scales with its svg.
    h(J3Button, null, {
      icon: () => h("svg", { class: "own-glyph-bare", width: 32, height: 24, "aria-hidden": "true" },
        h("rect", { class: "own-glyph-bare-art", x: 18, y: 8, width: 12, height: 8, fill: "currentColor" })),
      default: () => "Bare",
    }),
    h(J3Button, null, {
      icon: () => h("svg", { class: "own-glyph-foreign", width: 32, height: 24, viewBox: "0 0 32 24", "aria-hidden": "true" },
        h("foreignObject", { width: 32, height: 24 },
          h("img", { class: "own-foreign-img", width: 32, height: 24, alt: "",
            src: "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='32' height='24'><rect width='32' height='24'/></svg>") }))),
      default: () => "Inner",
    }),
  ]),
  // #473 review a3: an svg two wrappers deep, an img in a picture, a hidden wrapper and the kit's J3Icon at size 24.
  h(J3ButtonGroup, { label: "Deep slot icons" }, () => [
    h(J3Button, null, {
      icon: () => h("span", { class: "own-outer" }, h("span", null,
        h("svg", { class: "own-glyph-deep", width: 24, height: 24, viewBox: "0 0 24 24", "aria-hidden": "true" },
          h("rect", { width: 24, height: 24, fill: "currentColor" })))),
      default: () => "Deep",
    }),
    h(J3Button, null, {
      icon: () => h("span", null, h("picture", null,
        h("img", { class: "own-picture-img", width: 32, height: 24, alt: "",
          src: "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='32' height='24'><rect width='32' height='24'/></svg>") }))),
      default: () => "Picture",
    }),
    h(J3Button, null, {
      icon: () => h(J3Icon, { name: "save", size: 24, class: "own-kit-icon" }),
      default: () => "Kit",
    }),
    h(J3Button, null, {
      icon: () => h("span", { class: "own-hidden", hidden: true },
        h("svg", { width: 32, height: 24, viewBox: "0 0 32 24", "aria-hidden": "true" },
          h("rect", { width: 32, height: 24, fill: "currentColor" }))),
      default: () => "Hidden",
    }),
  ]),
  // #473 review a4: an icon and text sharing a wrapper; a registry icon whose svg has no viewBox; a J3Icon inside an
  // svg's foreignObject, with and without a viewBox on the outer svg.
  h(J3Provider, { icons: { "own-plain": () => h("svg", { class: "own-registry-svg", width: 24, height: 24, "aria-hidden": "true" },
    h("rect", { class: "own-registry-art", x: 18, y: 8, width: 6, height: 8, fill: "currentColor" })) } }, () =>
    h(J3ButtonGroup, { label: "Mixed and registry icons" }, () => [
      h(J3Button, null, {
        icon: () => h("span", null, h("span", { class: "own-mixed-svg" }, [
          h("svg", { class: "own-mixed-glyph", width: 12, height: 12, viewBox: "0 0 12 12", "aria-hidden": "true" },
            h("rect", { width: 12, height: 12, fill: "currentColor" })),
          " x",
        ])),
        default: () => "MixedSvg",
      }),
      h(J3Button, null, {
        icon: () => h("span", null, h("span", { class: "own-mixed-icon" }, [h(J3Icon, { name: "save", size: 12, class: "own-mixed-glyph" }), " y"])),
        default: () => "MixedIcon",
      }),
      h(J3Button, null, {
        icon: () => h(J3Icon, { name: "own-plain", size: 24, class: "own-registry" }),
        default: () => "Registry",
      }),
      h(J3Button, null, {
        icon: () => h("svg", { width: 32, height: 24, viewBox: "0 0 32 24", "aria-hidden": "true" },
          h("foreignObject", { width: 32, height: 24 }, h(J3Icon, { name: "save", size: 24, class: "own-foreign-icon" }))),
        default: () => "Foreign",
      }),
      h(J3Button, null, {
        icon: () => h("svg", { width: 32, height: 24, "aria-hidden": "true" },
          h("foreignObject", { width: 32, height: 24 }, h(J3Icon, { name: "save", size: 24, class: "own-foreign-bare-icon" }))),
        default: () => "ForeignBare",
      }),
    ])),
  // The Analyst's check on #473: the cap is for labelled members only; an icon-only member keeps its slot icon's size.
  h(J3ButtonGroup, { label: "Large icon-only member" }, () => [
    h(J3Button, { "aria-label": "Big only" }, {
      icon: () => h("svg", { class: "own-glyph-icon-only", width: 24, height: 24, viewBox: "0 0 24 24", "aria-hidden": "true" },
        h("rect", { width: 24, height: 24, fill: "currentColor" })),
    }),
  ]),
]).use(UI).mount(bare);
