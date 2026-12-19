// J3Page against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 1 names one state, "default (layout only)". The v1.38 page draws J3Page three times: the live
// Example (title "Batch review", description, role region, one J3Status line), and the same page with compact in the
// Examples and States cards. v1.38 has no rule for a compact page, and the tool passes one prop set per description,
// so the description compares the live Example, the documented markup at its documented props. Its frame
// (.example-frame > .usage-spec, html:5651-5652) is page layout (ruling A15): it stretches the page to the frame's
// content width and sets the frame's own text size. The kit fixture applies that width for the viewport, measured in
// Chromium on the pinned page (the same at every DPR and text scale); the kit page sets its own text.
//
// Parts are selected by structure, which both sides share: the header row, its title and description, the empty
// actions box, and the status line in the page body.
const live = '#example .example-frame > .usage-spec > .j3-page';
const kit = "#parity-page";

export default {
  id: "j3page",
  route: "/components/j3page/",
  v138: { hash: "j3page" },
  kit: {
    fixture: "/tests/browser/parity-page.ts",
    component: "J3Page",
    props: {
      id: "parity-page", role: "region", statusState: "review",
      // The v1.38 Example frame's content width in CSS px at each viewport of the Job C matrix ("412-touch": 412 px with
      // touch). Page layout, applied by the fixture.
      cell: { 1600: 734, 1440: 734, 1280: 734, 1024: 714, 412: 366, "412-touch": 362 },
    },
    copy: {
      title: { part: "title", text: true },
      description: { part: "description", text: true },
      status: { part: "status", text: true },
    },
  },
  parts: {
    root: ":scope",
    header: ":scope > header",
    title: ":scope > header > div > h1",
    description: ":scope > header > div > small",
    actions: ":scope > header > div:last-child",
    status: ":scope > .j3-status",
  },
  states: {
    rest: { inventory: "default (layout only)", drive: "rest", v138: live, kit },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  allow: [],
};
