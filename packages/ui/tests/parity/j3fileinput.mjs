// C1 row 25. The id is forwarded to the native picker by field-control (#211).
// A15: use actual card props, never the docs' .held-drag styling. The disabled attribute
// copies as "" (Vue boolean true) or null. P5 still needs to match the specimen width and
// supply dragging only for the second specimen. file-input.spec.mjs drives a real dragover.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-file-input`;
const kit = '[data-j3-cmp="J3FileInput"]:has(#parity-file)';
export default {
  id: "j3fileinput",
  route: "/components/j3fileinput/",
  v138: { hash: "j3fileinput" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3FileInput",
    props: { id: "parity-file", "aria-label": "Attachment", accept: ".png,.svg,.json", maxBytes: 10485760 },
    copy: { disabled: { part: "browse", attribute: "disabled" } },
  },
  parts: {
    root: ":scope", card: ":scope > div:first-of-type", icon: ":scope > div:first-of-type > span:first-child",
    title: "strong", hint: "small", browse: "button",
  },
  states: {
    idle: { inventory: "Idle drop card", drive: "rest", v138: unit(1), kit },
    drag: { inventory: "Drag-over glow", drive: "rest", v138: unit(2), kit },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(3), kit },
  },
  allow: [],
};
