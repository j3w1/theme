import { createApp, h, nextTick, type VNode } from "vue";
import UI, { J3Button, J3Card, J3ListRow, J3Panel, J3Provider } from "../../src/index";

// The kit side of the v1.38 parity tool (scripts/tooling/parity.mjs) for J3Panel and J3Card (packages/ui/tests/parity/
// j3panel.mjs and j3card.mjs); no spec imports it. parity.ts mounts a component with one default-slot string; the v1.38
// specimens hold a title, body text, a J3Button in the actions slot or the footer, and the J3Card states sit in two
// contexts (the Example's two-column grid and the Examples card), so this fixture mounts the component with the texts
// the tool copied from the v1.38 specimen, inside boxes with the width of the v1.38 specimen's container for the
// viewport, which is page layout, never the component (ruling A15). The J3Panel box also takes the v1.38 example
// frame's own text (.usage-spec: 1rem on 1.384615rem of v1.38's 13 px root, so 13 px on 18 px in rem here), which the
// panel inherits there; J3Card sets its own text.
//
// One prop set serves every state of a description, so J3Card mounts each card a state compares, each with its own
// id: the static card, the link card (href) and the loading card. The tool places the state's card where the v1.38
// specimen sits. The geometry follows parity.ts, which runs on import and exports nothing to share.
type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = {
  component: string;
  props: Record<string, unknown>;
  inputs: {
    text?: string;
    action?: string;
    footer?: string;
    cell?: Record<string, number>;
    caseCell?: Record<string, number>;
  };
  slot?: string;
  at: { x: number; y: number };
  scroller: Box | null;
};
const input = (window as unknown as { parityInput: ParityInput }).parityInput;
if (input.component !== "J3Panel" && input.component !== "J3Card") {
  throw new Error(`parity-surface.ts mounts J3Panel or J3Card, not ${input.component}`);
}
// Hide the harness's own wide button row before reading innerWidth: on a mobile/touch viewport (isMobile: true),
// Chromium expands the layout viewport to fit visible content wider than 412 px.
document.getElementById("app")?.setAttribute("hidden", "");
// text (the whole specimen's text), action (the actions box's text) and footer (the footer button's label) are
// copied; cell and caseCell are the v1.38 container widths by viewport ("412-touch" on a touch screen).
// Declared below in parityInputs and passed apart from component props.
const { text, action, footer, cell, caseCell } = input.inputs;
const props = input.props;
const title = props.title;
const shape = `${innerWidth}${matchMedia("(pointer: coarse)").matches ? "-touch" : ""}`;
const widthOf = (table?: Record<string, number>) => {
  const width = table?.[shape];
  if (typeof width !== "number") throw new Error(`parity-surface.ts has no v1.38 container width for ${shape}`);
  return `${width}px`;
};
if (typeof title !== "string") throw new Error("parity-surface.ts needs the copied title");

let content: () => VNode[];
if (input.component === "J3Panel") {
  if (typeof footer !== "string") throw new Error("parity-surface.ts needs J3Panel's footer button label");
  // v1.38's live J3Panel example holds count via J3PageHeader (J3Badge), two J3ListRow records (A25 2D / A28), and a footer J3Button.
  content = () => [h("div", { style: { width: widthOf(cell) } }, [
    h(J3Panel, props, {
      default: () => [
        h(J3ListRow, { title: "Labels", value: "18" }),
        h(J3ListRow, { title: "Receipts", value: "8" }),
      ],
      footer: () => h(J3Button, null, () => footer),
    }),
  ])];
} else {
  if (typeof text !== "string" || typeof action !== "string") throw new Error("parity-surface.ts needs J3Card's copied text and actions");
  // The body is the specimen's text after its title and its actions' text: plain text, as in v1.38.
  const body = text.startsWith(title + action) ? text.slice((title + action).length) : null;
  if (body === null) throw new Error(`parity-surface.ts cannot split the card text ${JSON.stringify(text)}`);
  const slots = {
    ...(action ? { actions: () => h(J3Button, null, () => action) } : {}),
    ...(body ? { default: () => body } : {}),
  };
  content = () => [
    h("div", { style: { width: widthOf(cell), display: "grid", gap: "16px" } }, [
      h(J3Card, { ...props, id: "parity-card" }, slots),
      h(J3Card, { ...props, id: "parity-card-link", href: "#components" }, slots),
    ]),
    h("div", { style: { width: widthOf(caseCell), display: "grid", marginTop: "16px" } }, [
      h(J3Card, { ...props, id: "parity-card-loading", loading: true }, slots),
    ]),
  ];
}

const target = document.body.appendChild(document.createElement("section"));
target.id = "parity";
target.style.cssText = "position: fixed; inset: 0; margin: 0";
createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
  h("div", { id: "parity-scroller" }, [h("div", { id: "parity-content" }, [h("div", { id: "parity-at" }, content())])]),
])).use(UI).mount(target);

// Geometry is set from exact numbers after mount; the tool corrects the holder from data-x and data-y, never from
// the style text, which Chromium serialises to six significant digits (460.203125 px reads back as 460.203px).
void nextTick(() => {
  const box = input.scroller ?? { x: 0, y: 0, width: innerWidth, height: innerHeight, top: 0, left: 0 };
  const scroller = document.getElementById("parity-scroller")!;
  scroller.style.cssText = "position: absolute; overflow: auto; scrollbar-width: none";
  Object.assign(scroller.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.width}px`, height: `${box.height}px` });
  const inner = document.getElementById("parity-content")!;
  inner.style.cssText = "position: relative";
  Object.assign(inner.style, { width: `${box.left + box.width}px`, height: `${box.top + box.height}px` });
  const holder = document.getElementById("parity-at")!;
  // No transition on the holder: the provider's reduced-motion rule gives every element a near-zero transition, which
  // would leave the tool's placement reading the old position when it moves the holder.
  holder.style.cssText = "position: absolute; display: block; transition: none";
  holder.dataset.x = String(input.at.x - box.x + box.left);
  holder.dataset.y = String(input.at.y - box.y + box.top);
  holder.style.left = `${holder.dataset.x}px`;
  holder.style.top = `${holder.dataset.y}px`;
  scroller.scrollTop = box.top;
  scroller.scrollLeft = box.left;
  target.dataset.parityReady = "true";
});

// The inputs this fixture consumes apart from component props (scripts/tooling/parity-lib.mjs reads it).
export const parityInputs = ["text", "action", "footer", "cell", "caseCell"];
