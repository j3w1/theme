// J3Panel against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 3 names one state, "default (layout only)". The v1.38 page draws J3Panel three times, always the
// same panel: title "Packing list", a count badge 5, two J3DataRow rows and a J3Button in the footer; the Examples and
// States copies are compact. The tool passes one prop set per description, so the description compares the live
// Example, the documented markup at its documented props. Its frame (.example-frame > .usage-spec, html:5651-5652) is
// page layout (ruling A15): it sets the panel's width to the frame's content width and its own text (1rem on
// 1.384615rem), which the panel inherits. The kit fixture applies both for the viewport, measured in Chromium on the
// pinned page (the same at every DPR and text scale).
//
// Both sides draw the count as a J3Badge between the title and the actions; the two J3DataRow rows are not ported, so
// they are not listed. Parts are selected by structure, which both sides share: the header, its title, count badge and
// actions box, the footer and its button.
const live = "#example .example-frame > .usage-spec > .j3-panel";
const kit = "#parity-panel";

export default {
  id: "j3panel",
  route: "/components/j3panel/",
  v138: { hash: "j3panel" },
  kit: {
    fixture: "/tests/browser/parity-surface.ts",
    component: "J3Panel",
    props: {
      id: "parity-panel",
      // The v1.38 Example frame's content width in CSS px at each viewport of the Job C matrix ("412-touch": 412 px with
      // touch). Page layout, applied by the fixture.
      cell: { 1600: 734, 1440: 734, 1280: 734, 1024: 714, 412: 366, "412-touch": 362 },
    },
    copy: {
      title: { part: "title", text: true },
      count: { part: "badge", text: true },
      footer: { part: "button", text: true },
    },
  },
  parts: {
    root: ":scope",
    header: ":scope > header",
    title: ":scope > header > div > h2",
    badge: ":scope > header > .j3-badge",
    actions: ":scope > header > div:last-child",
    footer: ":scope > footer",
    button: ":scope > footer > button",
  },
  states: {
    rest: { inventory: "default (layout only)", drive: "rest", v138: live, kit },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  allow: [],
};
