// J3Link against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 7 (j3w1/theme#220): Default, Hover, Focus-visible, External, Disabled (38%).
// Specimens are the real links of the v1.38 j3link page (#j3link), never a constructed copy, in their own contexts
// (A15): the States card's Default (driven at rest, hover, focus and pressed), External and Disabled specimens
// (.state-render, layout only; the held copies .hold-hover and .hold-focus are not compared), the Example's external
// link (an absolute https destination, in a cluster with 16 px gaps; its holder .usage-spec is layout only) and the
// Examples' link inside a paragraph, inline. The Example's first link carries v1.38's leading icon, which is not
// ported (a J3Link without icon), so it is not compared.
// Hover: the inventory's "#f4eeee" is the held copy's colour (.state-render.hold-hover .j3-link, html:5832, A15
// excludes it); the live cascade keeps the link colour and turns the underline full (html:3206-3227, spec link.text).
// v1.38's disabled specimen keeps its href and is inert, so no pointer reaches it and it is compared at rest only; the
// kit's disabled link (no href, aria-disabled) keeps that look under the pointer in link.spec.mjs (A18 B2).
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-link`;
const live = ["rest", "hover", "focus", "pressed"];
const inventory = { rest: "Default", hover: "Hover", focus: "Focus-visible", pressed: "Pressed" };

const states = {};
const add = (name, label, drive, v138, kit) => { states[name] = { inventory: label, drive, v138, kit }; };
for (const drive of live) add(`default-${drive}`, `${inventory[drive]}, standalone`, drive, unit(1), "#plk-default");
for (const drive of ["rest", "hover", "focus"]) {
  add(`external-${drive}`, `External${drive === "rest" ? "" : `, ${inventory[drive].toLowerCase()}`}`, drive, unit(4), "#plk-external");
}
add("disabled-rest", "Disabled (38%)", "rest", unit(5), "#plk-disabled");
add("absolute-rest", "External (an absolute destination), in a row", "rest", "#example .usage-spec .j3-cluster > .j3-link.external", "#plk-releases");
// In a paragraph the link is inline and draws no box of its own, so Chromium measures it by its ink span (18.78 px
// tall); a focus ring gives it a box, and from then on it measures 14 px, 2.39 px lower, in v1.38 and the kit alike.
// The tool places the kit before it drives it and refuses a root that moves, so the paragraph link is compared at
// rest and under the pointer; its focus ring is the standalone link's, compared above, and link.spec.mjs checks it.
for (const drive of ["rest", "hover"]) {
  add(`prose-${drive}`, `${inventory[drive]}, in a paragraph`, drive, "#examples .case-example > p > .j3-link", "#plk-prose");
}

export default {
  id: "j3link",
  route: "/components/j3link/",
  v138: { hash: "j3link" },
  kit: {
    fixture: "/tests/browser/parity-link.ts",
    component: "J3Link",
    width: "container",
    props: {},
  },
  parts: { root: ":scope", ink: ".j3-link-ink" },
  states,
  allow: [{
    id: "a213-prose-hover-wrapped",
    kind: "named",
    ruling: "Analyst A213: not compared yet; needs the tool's first-line hover point",
    cause: "At 412 px and text scale 2 the paragraph link wraps, and the centre of its whole box misses the text, so the pointer never reaches v1.38's link.",
    removalTrigger: 593,
    scope: { states: ["prose-hover"], widths: [412], scales: [2] },
    count: 8,
  }],
};
