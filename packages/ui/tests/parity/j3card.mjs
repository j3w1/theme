// J3Card against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 5 names four states: Static (no hover), Clickable hover (#0d0707 lift), Clickable focus and Loading
// skeleton. Ruling A15: the States card's held copies (.state-render.hold-hover, .hold-focus) are state simulation and
// are not compared, and its loading copy draws two skeleton lines where the documented J3Card loading state has three
// (A17). So every state uses a live specimen with real input:
// - Static, hover and focus: the live Example, a two-column J3Grid of a static card ("Static card (no hover)") and a
//   clickable card. v1.38 makes a card clickable by wrapping it in a link (<a class="card-link">, docs.css:499-500); the
//   kit's link card is the card itself (href). Hover compares the card under the pointer. Keyboard focus lands on the
//   v1.38 wrapper, so the focus state's v1.38 root is the wrapper, which draws the ring, while the card frame inside it
//   is a separate box; the kit link card draws both.
// - Loading: the Examples card's "Delivery" card, a J3Button "Show result" in its actions and v1.38's three-line skeleton.
// The grid cell and the Examples card are page layout (A15): the kit fixture sets each card's width to the v1.38
// container's for the viewport, measured in Chromium on the pinned page (the same at every DPR and text scale).
//
// The tool passes one prop set per description, so the fixture mounts the static, link and loading cards with the
// texts copied from each state's specimen. Parts are selected by structure, which both sides share: the header (inside
// the v1.38 wrapper for focus), its title and its actions box.
const example = "#example .example-frame > .usage-spec > .j3-grid";

export default {
  id: "j3card",
  route: "/components/j3card/",
  v138: { hash: "j3card" },
  kit: {
    fixture: "/tests/browser/parity-surface.ts",
    component: "J3Card",
    props: {
      // The v1.38 container widths in CSS px at each viewport of the Job C matrix ("412-touch": 412 px with touch): the
      // Example grid's cell and the Examples card. Page layout, applied by the fixture.
      cell: { 1600: 363, 1440: 363, 1280: 363, 1024: 353, 412: 366, "412-touch": 362 },
      caseCell: { 1600: 734, 1440: 734, 1280: 734, 1024: 714, 412: 358, "412-touch": 362 },
    },
    copy: {
      title: { part: "title", text: true },
      text: { part: "root", text: true },
      action: { part: "actions", text: true },
    },
  },
  parts: {
    root: ":scope",
    header: ":scope header",
    title: ":scope header > div > h2",
    actions: ":scope header > div:last-child",
  },
  states: {
    static: { inventory: "Static (no hover)", drive: "rest", v138: `${example} > section.j3-card`, kit: "#parity-card" },
    hover: { inventory: "Clickable hover (#0d0707 lift)", drive: "hover", v138: `${example} > a.card-link > .j3-card`, kit: "#parity-card-link" },
    focus: { inventory: "Clickable focus", drive: "focus", v138: `${example} > a.card-link`, kit: "#parity-card-link" },
    loading: {
      inventory: "Loading skeleton", drive: "rest",
      v138: "#examples .case-example > section.j3-card:has(> .j3-skeleton)", kit: "#parity-card-loading",
    },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  allow: [],
};
