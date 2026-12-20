// J3RadioGroup against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 15 draws, in the page's States card under "Focus and error states": Focus outline around the row (a
// held copy, its ring drawn by .state-render.hold-focus) and Error state; the card's first state is hidden. Ruling A15:
// rules scoped to docs-page containers never define the component and a held copy is never compared, so rest, hover,
// press and focus are driven by real input on the usage specimen (Sort order: Newest first chosen, Oldest first, and
// Manual order (locked) disabled, with its help line), and the card's Error state is compared at rest. The parts are the
// root, the legend, the radiogroup and the first two rows with their marks; v1.38 draws each label as the row's own
// text, so the row carries its values. The help line exists only in some states, so the crop covers it.
// What the v5 tool cannot express yet (issue #225, Dec 19): the Error state's own props (its two options, none chosen,
// and the error) and the focus drive's target row come with P5 #214. Until then Error renders the usage specimen's rows
// on the kit side and differs, and Focus cannot reach :focus-visible from the root, which takes no focus; Rest, Hover
// and Pressed are expressible now. No difference is allow-listed.
const usage = "#example .usage-spec > .j3-rad-grp";
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-rad-grp`;
const kit = ".j3-radio-group:has(> #parity-radio)";
const sortOrder = ["Newest first", "Oldest first", { label: "Manual order (locked)", disabled: true }];

export default {
  id: "j3radiogroup",
  route: "/components/j3radiogroup/",
  v138: { hash: "j3radiogroup" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3RadioGroup",
    // The usage specimen's options, choice and help; the legend comes from each v1.38 specimen.
    props: { id: "parity-radio", items: sortOrder, modelValue: "Newest first", hint: "Arrow keys move and choose. Tab leaves the group." },
    copy: { legend: { part: "legend", text: true } },
  },
  parts: {
    root: ":scope",
    legend: ":scope > legend",
    list: ":scope > [role=radiogroup]",
    row: ":scope > [role=radiogroup] > button:nth-child(1)",
    mark: ":scope > [role=radiogroup] > button:nth-child(1) > :first-child",
    row2: ":scope > [role=radiogroup] > button:nth-child(2)",
    mark2: ":scope > [role=radiogroup] > button:nth-child(2) > :first-child",
  },
  states: {
    rest: { inventory: "Rest (usage specimen: chosen, unchosen, disabled option, help)", drive: "rest", v138: usage, kit },
    hover: { inventory: "Hover (usage specimen: no change, as v1.38 draws it)", drive: "hover", v138: usage, kit },
    pressed: { inventory: "Pressed (usage specimen)", drive: "pressed", v138: usage, kit },
    // P5: Tab focuses the chosen row, so the drive targets that part; the v5 tool focuses the root and cannot.
    focus: { inventory: "Focus and error states: Focus outline around the row", drive: "focus", target: "row", v138: usage, kit },
    error: {
      inventory: "Focus and error states: Error state", drive: "rest", v138: unit(3), kit,
      props: { items: ["Release now", "Schedule for later"], modelValue: null, hint: null, error: "Choose when to publish." },
    },
  },
  allow: [
    {
      id: "a69-wrapped-label-row-growth",
      kind: "named",
      ruling: "Analyst A69(1) (WCAG 1.4.4): single-line radio rows stay 24 px at every text scale matching v1.38; wrapped long labels at scale 2 on narrow widths grow by each extra line so lines never overlap neighbours",
      cause: "WCAG 1.4.4 wrapped label grows; v1.38 overlaps neighbours",
      removalTrigger: "permanent",
      scope: { states: ["rest", "hover", "pressed", "focus", "error"], widths: [412], scales: [2] },
    },
  ],
};
