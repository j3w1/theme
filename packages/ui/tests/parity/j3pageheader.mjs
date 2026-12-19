// J3PageHeader against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 2 names one state, "default (layout only)". The v1.38 page draws J3PageHeader three times: the live
// Example (title "Shipments", count 8, level 2, a Refresh action), and the same header at level 3 in the Examples and
// States cards. The tool passes one prop set per description, so the description compares the live Example, the
// documented markup at its documented props, which is also the one level 2 header with its title line. Its frame
// (.example-frame > .usage-spec, html:5651-5652) is page layout (ruling A15): it stretches the header to the frame's
// content width and sets the frame's own text size. The kit fixture applies that width for the viewport, measured in
// Chromium on the pinned page (the same at every DPR and text scale); the kit header sets its own text.
//
// v1.38 draws the count as a J3Badge between the title and the actions; the kit has no count until J3Badge is ported
// (C3), so the kit header has no badge. Parts are selected by structure, which both sides share: the title, the
// actions box (the last child) and its button.
const live = '#example .example-frame > .usage-spec > .j3-page-head';
const kit = "#parity-page-header";

export default {
  id: "j3pageheader",
  route: "/components/j3pageheader/",
  v138: { hash: "j3pageheader" },
  kit: {
    fixture: "/tests/browser/parity-page.ts",
    component: "J3PageHeader",
    props: {
      id: "parity-page-header", level: 2,
      // The v1.38 Example frame's content width in CSS px at each viewport of the Job C matrix ("412-touch": 412 px with
      // touch). Page layout, applied by the fixture.
      cell: { 1600: 734, 1440: 734, 1280: 734, 1024: 714, 412: 366, "412-touch": 362 },
    },
    copy: {
      title: { part: "title", text: true },
      action: { part: "button", text: true },
    },
  },
  parts: {
    root: ":scope",
    title: ":scope > div > h2",
    actions: ":scope > div:last-child",
    button: ":scope > div:last-child > button",
  },
  states: {
    rest: { inventory: "default (layout only)", drive: "rest", v138: live, kit },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  allow: [],
};
