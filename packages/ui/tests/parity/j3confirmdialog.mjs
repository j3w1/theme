// J3ConfirmDialog against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 22 (Overlays > Dialogs): Standard confirm, Danger filled confirm and Async busy confirm in #states.
// Listed here are only the value differences that existing rulings already give J3Dialog's shared parts. The danger
// button's colours without a v5 role and every pixel pin wait for a ruling and a hosted run, so those captures fail.
import { buildA87DialogButtonEntries } from "../helpers/a87-dialog-button-guard.mjs";

const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .open-sample > section.inline-dialog`;
const kit = "#parity-confirm-dialog";
const PROSE_LINE_HEIGHT = {
  ruling: "Analyst A15 + A25 + A50.1 + A53 + A73(1) + D-061: v1.38's inline dialog root and content inherit line-height 1.6 from the docs article, the kit's inherit J3Provider's body line-height; neither holds direct text",
  cause: "The inline dialog root and content wrapper inherit J3Provider's body line-height instead of the v1.38 docs article's 1.6; neither holds direct text.",
  removalTrigger: "permanent",
};
const DIALOG_BUTTON = {
  ruling: "A87.1 (as A86.2): v1.38 restyles buttons inside a dialog (docs-site-v1.38.html:1310 header close, :1314 footer Cancel); the kit uses the shipped J3Button until #450 adds documented tone hooks",
  cause: "The header close and footer Cancel use the shipped J3Button instead of v1.38's dialog-context colours and borders until #450 lands.",
  removalTrigger: 450,
};
const SIDES = ["top", "right", "bottom", "left"];

const danger = { title: "Delete draft?", message: "Removes the draft permanently.", confirm: "Delete", danger: true };

export default {
  id: "j3confirmdialog",
  route: "/components/j3confirmdialog/",
  v138: { hash: "j3confirmdialog" },
  kit: {
    fixture: "/tests/browser/parity-dialog-drawer.ts",
    component: "J3ConfirmDialog",
    width: "container",
    props: { id: "parity-confirm-dialog", open: true, stage: "dialog-state" },
  },
  parts: {
    root: ":scope",
    content: ":scope > div",
    header: ":scope > div > header",
    title: ":scope > div > header > h3",
    close: ":scope > div > header > button",
    closeGlyph: ":scope > div > header > button svg",
    body: ":is(.scrolled, .j3-scroll-area-content)",
    footer: ":scope > div > footer",
    cancel: ":scope > div > footer > button:first-child",
    confirm: ":scope > div > footer > button:last-child",
    busyArc: ":scope > div > footer > button:last-child > svg, :scope > div > footer > button:last-child:not(:has(> svg))",
  },
  states: {
    standard: {
      inventory: "Standard confirm",
      drive: "rest",
      v138: stateUnit(1),
      kit,
      props: { title: "Publish v5.0.0?", message: "Creates an immutable release tarball.", confirm: "Publish" },
    },
    danger: { inventory: "Danger filled confirm", drive: "rest", v138: stateUnit(2), kit, props: danger },
    busy: { inventory: "Async busy confirm", drive: "rest", v138: stateUnit(3), kit, props: { ...danger, loading: true } },
  },
  allow: [
    ...["root", "content"].flatMap((part) =>
      [[0.8, "16.64px", "14.4px"], [1, "20.8px", "18px"], [1.15, "23.92px", "20.7px"], [1.3, "27.04px", "23.4px"], [2, "41.6px", "36px"]]
        .map(([scale, v138, kitValue]) => ({
          id: `a50-confirm-${part}-line-height-s${String(scale).replace(".", "-")}`,
          ...PROSE_LINE_HEIGHT, state: "*", scale, part, property: "line-height", v138, kit: kitValue,
        }))),
    ...buildA87DialogButtonEntries([
      ...SIDES.flatMap((side) => [
        { id: `a87-1-confirm-close-border-${side}-width`, ...DIALOG_BUTTON, state: "*", part: "close", property: `border-${side}-width`, v138: "0px", kit: "1px" },
        { id: `a87-1-confirm-close-border-${side}-style`, ...DIALOG_BUTTON, state: "*", part: "close", property: `border-${side}-style`, v138: "none", kit: "solid" },
        { id: `a87-1-confirm-close-border-${side}-color`, ...DIALOG_BUTTON, state: "*", part: "close", property: `border-${side}-color`, v138: "rgb(255, 162, 167)", kit: "rgba(0, 0, 0, 0)" },
      ]),
      { id: "a87-1-confirm-close-color", ...DIALOG_BUTTON, state: "*", part: "close", property: "color", v138: "rgb(255, 162, 167)", kit: "rgb(233, 148, 153)" },
      { id: "a87-1-confirm-cancel-color", ...DIALOG_BUTTON, state: "*", part: "cancel", property: "color", v138: "rgb(255, 162, 167)", kit: "rgb(233, 148, 153)" },
    ]),
  ],
};
