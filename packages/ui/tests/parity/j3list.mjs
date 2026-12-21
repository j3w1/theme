// J3List against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 6: Clickable hover (#0d0707 lift) driven live on the real interactive row (never comparing the held
// .is-hover simulation, per A15), Current / selected, and Disabled (38%). Disabled under pointer (A31) cannot be
// driven by parity.mjs because v1.38 sets inert="" on disabled rows; it is verified directly in list.spec.mjs.
//
// Rulings recorded below (cross-checked against hosted parity run 50757037576 across all 5 scales):
// - Analyst A56 (A15): v1.38 wraps the docs article inside .scroll.j3-scroll.main:has(>.gutter), adding 4 px
//   padding-inline-end (12 px vs 8 px standalone) so title width differs by +4 px.
// - Analyst A59(a): at scale 1 and DPR 1.25, the 20 captures whose only rect delta is +4 px title.width qualify as
//   fractional-DPR raster-only under A48.
// - Analyst A56 (#357): inherited shipped C1 J3Button fixed 24 px height on .j3-sort-grip at non-1.0 text scales
//   (s0.8, s1.15, s1.3, s2); C3-07b does not restyle J3Button.
// - Analyst A59(c): 4 integer-DPR captures carry exact permanent pixel pins (3 disabled s2 DPR 1 + 1 active w1024 DPR 2 s0.8).
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-list`;
const exList = "#example .usage-spec[data-example=J3List] > .j3-list";

export default {
  id: "j3list",
  route: "/components/j3list/",
  v138: { hash: "j3list" },
  kit: {
    fixture: "/tests/browser/parity-lists.ts",
    component: "J3List",
    props: {},
    width: "container",
  },
  parts: {
    root: ":scope",
    title: ":scope > :is(.j3-sort-row:nth-child(2), .j3-data-row) .j3-row-content > strong",
    action: ":scope > :is(.j3-sort-row:nth-child(2), .j3-data-row) .j3-row-action",
  },
  states: {
    active: { inventory: "Current / selected", drive: "rest", props: { specimen: "active" }, v138: stateUnit(2), kit: "#pl-list-active" },
    disabled: { inventory: "Disabled (38%)", drive: "rest", props: { specimen: "disabled" }, v138: stateUnit(3), kit: "#pl-list-disabled" },
    "list-rest": { inventory: "Sortable list (rest)", drive: "rest", props: { specimen: "example-row" }, v138: exList, kit: "#pl-list-example" },
    "list-hover": { inventory: "Clickable hover (#0d0707 lift)", drive: "hover", target: "action", props: { specimen: "example-row" }, v138: exList, kit: "#pl-list-example" },
    "list-focus": { inventory: "Clickable row (focus)", drive: "focus", target: "action", props: { specimen: "example-row" }, v138: exList, kit: "#pl-list-example" },
  },
  allow: [
    {
      "id": "a56-gutter-active-w1440-s0p8-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 1440,
      "touch": false,
      "scale": 0.8,
      "part": "title",
      "property": "width",
      "v138": 186.8125,
      "kit": 190.8125
    },
    {
      "id": "a56-gutter-disabled-w1440-s0p8-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 1440,
      "touch": false,
      "scale": 0.8,
      "part": "title",
      "property": "width",
      "v138": 184.8125,
      "kit": 188.8125
    },
    {
      "id": "a56-gutter-active-w1440-s1-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 1440,
      "touch": false,
      "scale": 1,
      "part": "title",
      "property": "width",
      "v138": 184.015625,
      "kit": 188.015625
    },
    {
      "id": "a56-gutter-disabled-w1440-s1-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 1440,
      "touch": false,
      "scale": 1,
      "part": "title",
      "property": "width",
      "v138": 182.015625,
      "kit": 186.015625
    },
    {
      "id": "a56-gutter-active-w1440-s1p15-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 1440,
      "touch": false,
      "scale": 1.15,
      "part": "title",
      "property": "width",
      "v138": 181.90625,
      "kit": 185.90625
    },
    {
      "id": "a56-gutter-disabled-w1440-s1p15-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 1440,
      "touch": false,
      "scale": 1.15,
      "part": "title",
      "property": "width",
      "v138": 179.90625,
      "kit": 183.90625
    },
    {
      "id": "a56-gutter-active-w1440-s1p3-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 1440,
      "touch": false,
      "scale": 1.3,
      "part": "title",
      "property": "width",
      "v138": 179.8125,
      "kit": 183.8125
    },
    {
      "id": "a56-gutter-disabled-w1440-s1p3-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 1440,
      "touch": false,
      "scale": 1.3,
      "part": "title",
      "property": "width",
      "v138": 177.8125,
      "kit": 181.8125
    },
    {
      "id": "a56-gutter-active-w1440-s2-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 1440,
      "touch": false,
      "scale": 2,
      "part": "title",
      "property": "width",
      "v138": 170.015625,
      "kit": 174.015625
    },
    {
      "id": "a56-gutter-disabled-w1440-s2-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 1440,
      "touch": false,
      "scale": 2,
      "part": "title",
      "property": "width",
      "v138": 168.015625,
      "kit": 172.015625
    },
    {
      "id": "a56-gutter-active-w1280-s0p8-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 1280,
      "touch": false,
      "scale": 0.8,
      "part": "title",
      "property": "width",
      "v138": 186.8125,
      "kit": 190.8125
    },
    {
      "id": "a56-gutter-disabled-w1280-s0p8-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 1280,
      "touch": false,
      "scale": 0.8,
      "part": "title",
      "property": "width",
      "v138": 184.8125,
      "kit": 188.8125
    },
    {
      "id": "a56-gutter-active-w1280-s1-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 1280,
      "touch": false,
      "scale": 1,
      "part": "title",
      "property": "width",
      "v138": 184.015625,
      "kit": 188.015625
    },
    {
      "id": "a56-gutter-disabled-w1280-s1-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 1280,
      "touch": false,
      "scale": 1,
      "part": "title",
      "property": "width",
      "v138": 182.015625,
      "kit": 186.015625
    },
    {
      "id": "a56-gutter-active-w1280-s1p15-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 1280,
      "touch": false,
      "scale": 1.15,
      "part": "title",
      "property": "width",
      "v138": 181.90625,
      "kit": 185.90625
    },
    {
      "id": "a56-gutter-disabled-w1280-s1p15-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 1280,
      "touch": false,
      "scale": 1.15,
      "part": "title",
      "property": "width",
      "v138": 179.90625,
      "kit": 183.90625
    },
    {
      "id": "a56-gutter-active-w1280-s1p3-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 1280,
      "touch": false,
      "scale": 1.3,
      "part": "title",
      "property": "width",
      "v138": 179.8125,
      "kit": 183.8125
    },
    {
      "id": "a56-gutter-disabled-w1280-s1p3-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 1280,
      "touch": false,
      "scale": 1.3,
      "part": "title",
      "property": "width",
      "v138": 177.8125,
      "kit": 181.8125
    },
    {
      "id": "a56-gutter-active-w1280-s2-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 1280,
      "touch": false,
      "scale": 2,
      "part": "title",
      "property": "width",
      "v138": 170.015625,
      "kit": 174.015625
    },
    {
      "id": "a56-gutter-disabled-w1280-s2-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 1280,
      "touch": false,
      "scale": 2,
      "part": "title",
      "property": "width",
      "v138": 168.015625,
      "kit": 172.015625
    },
    {
      "id": "a56-gutter-active-w1024-s0p8-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 1024,
      "touch": false,
      "scale": 0.8,
      "part": "title",
      "property": "width",
      "v138": 180.140625,
      "kit": 184.140625
    },
    {
      "id": "a56-gutter-disabled-w1024-s0p8-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 1024,
      "touch": false,
      "scale": 0.8,
      "part": "title",
      "property": "width",
      "v138": 178.140625,
      "kit": 182.140625
    },
    {
      "id": "a56-gutter-active-w1024-s1-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 1024,
      "touch": false,
      "scale": 1,
      "part": "title",
      "property": "width",
      "v138": 177.34375,
      "kit": 181.34375
    },
    {
      "id": "a56-gutter-disabled-w1024-s1-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 1024,
      "touch": false,
      "scale": 1,
      "part": "title",
      "property": "width",
      "v138": 175.34375,
      "kit": 179.34375
    },
    {
      "id": "a56-gutter-active-w1024-s1p15-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 1024,
      "touch": false,
      "scale": 1.15,
      "part": "title",
      "property": "width",
      "v138": 175.234375,
      "kit": 179.234375
    },
    {
      "id": "a56-gutter-disabled-w1024-s1p15-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 1024,
      "touch": false,
      "scale": 1.15,
      "part": "title",
      "property": "width",
      "v138": 173.234375,
      "kit": 177.234375
    },
    {
      "id": "a56-gutter-active-w1024-s1p3-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 1024,
      "touch": false,
      "scale": 1.3,
      "part": "title",
      "property": "width",
      "v138": 173.140625,
      "kit": 177.140625
    },
    {
      "id": "a56-gutter-disabled-w1024-s1p3-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 1024,
      "touch": false,
      "scale": 1.3,
      "part": "title",
      "property": "width",
      "v138": 171.140625,
      "kit": 175.140625
    },
    {
      "id": "a56-gutter-active-w1024-s2-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 1024,
      "touch": false,
      "scale": 2,
      "part": "title",
      "property": "width",
      "v138": 163.34375,
      "kit": 167.34375
    },
    {
      "id": "a56-gutter-disabled-w1024-s2-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 1024,
      "touch": false,
      "scale": 2,
      "part": "title",
      "property": "width",
      "v138": 161.34375,
      "kit": 165.34375
    },
    {
      "id": "a56-gutter-active-w412-s0p8-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 412,
      "touch": false,
      "scale": 0.8,
      "part": "title",
      "property": "width",
      "v138": 310.8125,
      "kit": 314.8125
    },
    {
      "id": "a56-gutter-disabled-w412-s0p8-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 412,
      "touch": false,
      "scale": 0.8,
      "part": "title",
      "property": "width",
      "v138": 308.8125,
      "kit": 312.8125
    },
    {
      "id": "a56-gutter-active-w412-s1-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 412,
      "touch": false,
      "scale": 1,
      "part": "title",
      "property": "width",
      "v138": 308.015625,
      "kit": 312.015625
    },
    {
      "id": "a56-gutter-disabled-w412-s1-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 412,
      "touch": false,
      "scale": 1,
      "part": "title",
      "property": "width",
      "v138": 306.015625,
      "kit": 310.015625
    },
    {
      "id": "a56-gutter-active-w412-s1p15-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 412,
      "touch": false,
      "scale": 1.15,
      "part": "title",
      "property": "width",
      "v138": 305.90625,
      "kit": 309.90625
    },
    {
      "id": "a56-gutter-disabled-w412-s1p15-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 412,
      "touch": false,
      "scale": 1.15,
      "part": "title",
      "property": "width",
      "v138": 303.90625,
      "kit": 307.90625
    },
    {
      "id": "a56-gutter-active-w412-s1p3-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 412,
      "touch": false,
      "scale": 1.3,
      "part": "title",
      "property": "width",
      "v138": 303.8125,
      "kit": 307.8125
    },
    {
      "id": "a56-gutter-disabled-w412-s1p3-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 412,
      "touch": false,
      "scale": 1.3,
      "part": "title",
      "property": "width",
      "v138": 301.8125,
      "kit": 305.8125
    },
    {
      "id": "a56-gutter-active-w412-s2-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 412,
      "touch": false,
      "scale": 2,
      "part": "title",
      "property": "width",
      "v138": 294.015625,
      "kit": 298.015625
    },
    {
      "id": "a56-gutter-disabled-w412-s2-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 412,
      "touch": false,
      "scale": 2,
      "part": "title",
      "property": "width",
      "v138": 292.015625,
      "kit": 296.015625
    },
    {
      "id": "a56-gutter-active-w412-touch-s0p8-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 412,
      "touch": true,
      "scale": 0.8,
      "part": "title",
      "property": "width",
      "v138": 314.8125,
      "kit": 318.8125
    },
    {
      "id": "a56-gutter-disabled-w412-touch-s0p8-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 412,
      "touch": true,
      "scale": 0.8,
      "part": "title",
      "property": "width",
      "v138": 312.8125,
      "kit": 316.8125
    },
    {
      "id": "a56-gutter-active-w412-touch-s1-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 412,
      "touch": true,
      "scale": 1,
      "part": "title",
      "property": "width",
      "v138": 312.015625,
      "kit": 316.015625
    },
    {
      "id": "a56-gutter-disabled-w412-touch-s1-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 412,
      "touch": true,
      "scale": 1,
      "part": "title",
      "property": "width",
      "v138": 310.015625,
      "kit": 314.015625
    },
    {
      "id": "a56-gutter-active-w412-touch-s1p15-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 412,
      "touch": true,
      "scale": 1.15,
      "part": "title",
      "property": "width",
      "v138": 309.90625,
      "kit": 313.90625
    },
    {
      "id": "a56-gutter-disabled-w412-touch-s1p15-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 412,
      "touch": true,
      "scale": 1.15,
      "part": "title",
      "property": "width",
      "v138": 307.90625,
      "kit": 311.90625
    },
    {
      "id": "a56-gutter-active-w412-touch-s1p3-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 412,
      "touch": true,
      "scale": 1.3,
      "part": "title",
      "property": "width",
      "v138": 307.8125,
      "kit": 311.8125
    },
    {
      "id": "a56-gutter-disabled-w412-touch-s1p3-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 412,
      "touch": true,
      "scale": 1.3,
      "part": "title",
      "property": "width",
      "v138": 305.8125,
      "kit": 309.8125
    },
    {
      "id": "a56-gutter-active-w412-touch-s2-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "active",
      "width": 412,
      "touch": true,
      "scale": 2,
      "part": "title",
      "property": "width",
      "v138": 298.015625,
      "kit": 302.015625
    },
    {
      "id": "a56-gutter-disabled-w412-touch-s2-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "disabled",
      "width": 412,
      "touch": true,
      "scale": 2,
      "part": "title",
      "property": "width",
      "v138": 296.015625,
      "kit": 300.015625
    },
    {
      "id": "a56-gutter-list-rest-s0p8-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "list-rest",
      "scale": 0.8,
      "part": "title",
      "property": "width",
      "v138": 260.8125,
      "kit": 264.8125
    },
    {
      "id": "a56-gutter-list-hover-s0p8-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "list-hover",
      "scale": 0.8,
      "part": "title",
      "property": "width",
      "v138": 260.8125,
      "kit": 264.8125
    },
    {
      "id": "a56-gutter-list-focus-s0p8-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "list-focus",
      "scale": 0.8,
      "part": "title",
      "property": "width",
      "v138": 260.8125,
      "kit": 264.8125
    },
    {
      "id": "a56-gutter-list-rest-s1-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "list-rest",
      "scale": 1,
      "part": "title",
      "property": "width",
      "v138": 258.015625,
      "kit": 262.015625
    },
    {
      "id": "a56-gutter-list-hover-s1-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "list-hover",
      "scale": 1,
      "part": "title",
      "property": "width",
      "v138": 258.015625,
      "kit": 262.015625
    },
    {
      "id": "a56-gutter-list-focus-s1-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "list-focus",
      "scale": 1,
      "part": "title",
      "property": "width",
      "v138": 258.015625,
      "kit": 262.015625
    },
    {
      "id": "a56-gutter-list-rest-s1p15-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "list-rest",
      "scale": 1.15,
      "part": "title",
      "property": "width",
      "v138": 255.90625,
      "kit": 259.90625
    },
    {
      "id": "a56-gutter-list-hover-s1p15-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "list-hover",
      "scale": 1.15,
      "part": "title",
      "property": "width",
      "v138": 255.90625,
      "kit": 259.90625
    },
    {
      "id": "a56-gutter-list-focus-s1p15-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "list-focus",
      "scale": 1.15,
      "part": "title",
      "property": "width",
      "v138": 255.90625,
      "kit": 259.90625
    },
    {
      "id": "a56-gutter-list-rest-s1p3-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "list-rest",
      "scale": 1.3,
      "part": "title",
      "property": "width",
      "v138": 253.8125,
      "kit": 257.8125
    },
    {
      "id": "a56-gutter-list-hover-s1p3-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "list-hover",
      "scale": 1.3,
      "part": "title",
      "property": "width",
      "v138": 253.8125,
      "kit": 257.8125
    },
    {
      "id": "a56-gutter-list-focus-s1p3-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "list-focus",
      "scale": 1.3,
      "part": "title",
      "property": "width",
      "v138": 253.8125,
      "kit": 257.8125
    },
    {
      "id": "a56-gutter-list-rest-s2-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "list-rest",
      "scale": 2,
      "part": "title",
      "property": "width",
      "v138": 244.015625,
      "kit": 248.015625
    },
    {
      "id": "a56-gutter-list-hover-s2-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "list-hover",
      "scale": 2,
      "part": "title",
      "property": "width",
      "v138": 244.015625,
      "kit": 248.015625
    },
    {
      "id": "a56-gutter-list-focus-s2-title-width",
      "ruling": "Analyst A56 (A15): docs-page .scroll:has(>.gutter) adds 4 px padding-inline-end (12 px vs 8 px standalone)",
      "cause": "v1.38 wraps the docs article in .scroll.j3-scroll.main:has(>.gutter), adding 4 px padding-inline-end (12 px vs 8 px standalone) on rows inside J3List so title width differs by exactly +4 px.",
      "removalTrigger": "permanent",
      "state": "list-focus",
      "scale": 2,
      "part": "title",
      "property": "width",
      "v138": 244.015625,
      "kit": 248.015625
    },
    {
      "id": "a59a-s1-dpr1p25-active-title-width-rect-delta",
      "ruling": "Analyst A59(a) (A15/A56): fractional-DPR raster-only captures whose only rect difference is the declared +4 px gutter title.width",
      "cause": "At scale 1 and DPR 1.25, the only geometry difference is the docs-page .scroll:has(>.gutter) +4 px title.width, so the 5-10 changed edge pixels qualify as A48/A59(a) fractional-DPR raster-only.",
      "removalTrigger": "permanent",
      "state": "active",
      "dpr": 1.25,
      "scale": 1,
      "part": "title",
      "property": "width",
      "rectDelta": 4
    },
    {
      "id": "a59a-s1-dpr1p25-list-rest-title-width-rect-delta",
      "ruling": "Analyst A59(a) (A15/A56): fractional-DPR raster-only captures whose only rect difference is the declared +4 px gutter title.width",
      "cause": "At scale 1 and DPR 1.25, the only geometry difference is the docs-page .scroll:has(>.gutter) +4 px title.width, so the 5-10 changed edge pixels qualify as A48/A59(a) fractional-DPR raster-only.",
      "removalTrigger": "permanent",
      "state": "list-rest",
      "dpr": 1.25,
      "scale": 1,
      "part": "title",
      "property": "width",
      "rectDelta": 4
    },
    {
      "id": "a59a-s1-dpr1p25-list-hover-title-width-rect-delta",
      "ruling": "Analyst A59(a) (A15/A56): fractional-DPR raster-only captures whose only rect difference is the declared +4 px gutter title.width",
      "cause": "At scale 1 and DPR 1.25, the only geometry difference is the docs-page .scroll:has(>.gutter) +4 px title.width, so the 5-10 changed edge pixels qualify as A48/A59(a) fractional-DPR raster-only.",
      "removalTrigger": "permanent",
      "state": "list-hover",
      "dpr": 1.25,
      "scale": 1,
      "part": "title",
      "property": "width",
      "rectDelta": 4
    },
    {
      "id": "a59a-s1-dpr1p25-list-focus-title-width-rect-delta",
      "ruling": "Analyst A59(a) (A15/A56): fractional-DPR raster-only captures whose only rect difference is the declared +4 px gutter title.width",
      "cause": "At scale 1 and DPR 1.25, the only geometry difference is the docs-page .scroll:has(>.gutter) +4 px title.width, so the 5-10 changed edge pixels qualify as A48/A59(a) fractional-DPR raster-only.",
      "removalTrigger": "permanent",
      "state": "list-focus",
      "dpr": 1.25,
      "scale": 1,
      "part": "title",
      "property": "width",
      "rectDelta": 4
    },
    {
      "id": "a56-grip-height-list-rest-pixels",
      "ruling": "Analyst A56 (A15 / #357): inherited C1 J3Button fixed 24 px height on .j3-sort-grip at non-1.0 text scales",
      "cause": "Inherited shipped C1 J3Button keeps fixed 24 px control height on .j3-sort-grip while v1.38 .btn scales with text at s0.8, s1.15, s1.3, and s2 (tracked in #357).",
      "removalTrigger": 357,
      "state": "list-rest",
      "pixels": {
        "w1440-dpr1-s0.8": {
          "v138Size": "348x130",
          "kitSize": "348x130",
          "v138Sha256": "86679849e4a68b4468a838c7c53027cf9d48d67d693760bb74ba700748b22ba1",
          "kitSha256": "81184c7e6840b668a3f0a0ffff75c8f9b43b4ffaa9943345dc36774f6ad41b4c",
          "changed": 66
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "348x161",
          "kitSize": "348x161",
          "v138Sha256": "51a93cde0d0d4940e9db2a27adc7c9c5bb582dd50a191aa313a5be7615bc8bab",
          "kitSha256": "71f1280405ebcb6a65c073b607ec5626a34adff351ac508316af44299909ee53",
          "changed": 156
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "348x177",
          "kitSize": "348x177",
          "v138Sha256": "93c46753b7708b611821adbac38f08f17eb599eeadc81c5f18833da2b39b9bba",
          "kitSha256": "ca5c1ab35de38c32984b05ade27414494145794e86d280ab488de73c6d97d6c5",
          "changed": 64
        },
        "w1440-dpr1-s2": {
          "v138Size": "348x250",
          "kitSize": "348x250",
          "v138Sha256": "06ba141be620558847f1c29902796f28746c4f10f5dfdd30aa40f61c3bccb9c4",
          "kitSha256": "6b7ef4bc37b8e7a2bb105dcb95558f5f334187aa5f051199a27d089bd1d59797",
          "changed": 60
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "435x163",
          "kitSize": "435x163",
          "v138Sha256": "50bbb58ae3e671d1aba86dcbe43049996dd9b8361a624b3b1975e3cd333be291",
          "kitSha256": "31cf3d981190b612de2961db6f4eb8aa148130cf84a4db17ae0d7fef188039f3",
          "changed": 102
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "435x201",
          "kitSize": "435x201",
          "v138Sha256": "0ed4fc5249a1bbda6549693b8104b1e6fe6f40f0591318c851a630f3d984f5c1",
          "kitSha256": "4a63d0d2891dd1f7857543f2dcd12f1f151e3ce6dafc9974bb9f88ccabab25ad",
          "changed": 184
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "435x221",
          "kitSize": "435x221",
          "v138Sha256": "3a0193452a14b29edb795c5322d109bb7c619fa024496e5b13456912185df678",
          "kitSha256": "69c29050021758a07cb10e1d27f9b16aaca13162dda4e737fc89d561f95f2864",
          "changed": 108
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "435x313",
          "kitSize": "435x313",
          "v138Sha256": "c9fb6cc5be93f13361c99b8e8c65be0ffa469f32df7bda0ceff38b2eb5176844",
          "kitSha256": "d1c7b968d16c7ed8d834334dc40a0f3e582b30b5ce533b123b873b129e466a45",
          "changed": 88
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "522x195",
          "kitSize": "522x195",
          "v138Sha256": "dba111875c1fc8545582a10a08d6f452b7366ceeb248d2b39de4b81f54135d29",
          "kitSha256": "6eea0e4ed7c8538a2bc2af58476aa86816e0546d8d9543337d5a24559672213c",
          "changed": 153
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "522x242",
          "kitSize": "522x242",
          "v138Sha256": "47887a7e2bc1d5fca7e43c69aa9f579090eeef5e6a35a3c241a5c75ea0e12bb4",
          "kitSha256": "981d3177da088fc0364beb426394e1352f767e8e214c42bb375a3d968dbd25d6",
          "changed": 304
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "522x266",
          "kitSize": "522x266",
          "v138Sha256": "e9ac8325e3c6f0eeb5ee2589e44b6b46fc217dba2aba57ced61c5008dd0612b1",
          "kitSha256": "1d9cdc763922160997f6dd76acd3dbcd22f6458543e24e23b7bb0eefe03ebcc4",
          "changed": 156
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "522x375",
          "kitSize": "522x375",
          "v138Sha256": "672454e032338d64aabe4ea89932b54224f315088110d441a0113655d9a2b5de",
          "kitSha256": "42b7381e1b84bd87a630e367f6cae61fc9cee09d9d5a255da0fd56dc11fda997",
          "changed": 92
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "696x260",
          "kitSize": "696x260",
          "v138Sha256": "d31867d8ebd4ce13a40f81a739f04bde96babacd353008cce45edd64b571c52a",
          "kitSha256": "234dec618ffe513069676f29834b9b9ba7c0033b9a8a5f6af5c96c4222d8804c",
          "changed": 180
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "696x322",
          "kitSize": "696x322",
          "v138Sha256": "01719dedeee654b789d5e23e7bdeba865c5dd151b3d67ef8a8f651f884c500d5",
          "kitSha256": "771e386a4452bd04069d1ec9ffb855158c4395c7b26352b7bf86e6e0269561e1",
          "changed": 404
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "696x354",
          "kitSize": "696x354",
          "v138Sha256": "801bb9620f91b6c208ca396734e3ca86717e88b21967a79a289095ff1c53083c",
          "kitSha256": "ba4aec54345bcb4ca014374b6e84f4eb760cee12c9ee7ae31a7c3b15c595aaec",
          "changed": 226
        },
        "w1440-dpr2-s2": {
          "v138Size": "696x500",
          "kitSize": "696x500",
          "v138Sha256": "7df85d792790a0c773ec192157162ebb53bc2c93432d55b4262400a91e5af6f2",
          "kitSha256": "14f8b510048779268f711f79eb9fdae01699565a634d5ebd637727a605af0f41",
          "changed": 88
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "348x130",
          "kitSize": "348x130",
          "v138Sha256": "546024bffcaad317e9b24492b8bf075fdf08347b302ac61d7a5ba9b691482867",
          "kitSha256": "91f618d27903ed2c162e0196e9715144dafc48d2926a6c5a47cd275172652fe6",
          "changed": 66
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "348x161",
          "kitSize": "348x161",
          "v138Sha256": "96ef817b8970e590728fbfa7d210d34f7a67e0d9413e8d9cf0afe3e0b3ef37d6",
          "kitSha256": "c0231b99d5f5b1f623316de1ee5b611da96b125f1c52141122a3c42466088ce4",
          "changed": 156
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "348x177",
          "kitSize": "348x177",
          "v138Sha256": "e418d7c79c611cac9839f20c71e560ef41ac88c58ddb23967b4b3c77b0de7b2c",
          "kitSha256": "1090bac319aea009443d0517d9065fbdd1a5cc5726a11ac2eb85aacf0278f6d2",
          "changed": 64
        },
        "w1280-dpr1-s2": {
          "v138Size": "348x250",
          "kitSize": "348x250",
          "v138Sha256": "5d41ebd70e3e559334923389818a6bf987ddaab41a400a5eded482e43a520757",
          "kitSha256": "f6194f6e7d7cae742974404bc0f503dc9304344e47e0acd9898ed847aea84daa",
          "changed": 60
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "435x163",
          "kitSize": "435x163",
          "v138Sha256": "e6c054c4b93e23745807886dc3c93a578e83bbc3071e95f75ba9f430083f8685",
          "kitSha256": "f4820f197a4203f61534eaa68544685e06b728112575188284f400c69c248238",
          "changed": 102
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "435x201",
          "kitSize": "435x201",
          "v138Sha256": "e8127b9f3d95fca0a71dd37d56e75c190822213f56167a6ca808b8e3834ac5fe",
          "kitSha256": "d05f67c257fa533f1f1e2ec8f947bbdb47bf15b289de7d27ca0ef91939eb3b09",
          "changed": 184
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "435x221",
          "kitSize": "435x221",
          "v138Sha256": "079e2976207f2bc2f97952a8ec296e3df30572741ceb0a6cc2515d956d249ec1",
          "kitSha256": "a3c8760ca078f46d99380707ceec5ab96a2a4f2eca230a7199a0e94531f76dc6",
          "changed": 108
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "435x313",
          "kitSize": "435x313",
          "v138Sha256": "2ca4a442a6ed030324f0ec571c91aafd631262454965a0f11d8b897b6cdb9b25",
          "kitSha256": "3832c8a560717a3e75812b510b3b7d47fd3ed8ff8129a27efbd63b33e34845b4",
          "changed": 88
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "522x195",
          "kitSize": "522x195",
          "v138Sha256": "2f9a22667c9239fcee32dde3d8b4c6d78488565b3a37101835cc0fa91db63669",
          "kitSha256": "7d153a2708cb69e9ea0bfcea20e3f172e6478063235d7b8639327338fd3ee899",
          "changed": 153
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "522x242",
          "kitSize": "522x242",
          "v138Sha256": "47534656bb4ad55e39bd2a2a7b139009f1ac637053606313685162da301b6209",
          "kitSha256": "5320c72b6c94763ee0caf5193329c0b4dc402c989266a65668f5fec214dfe948",
          "changed": 304
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "522x266",
          "kitSize": "522x266",
          "v138Sha256": "20dfddaed86e11264770d0caf73ef3c79826b1cb41f574cf4d6fe167acb8a9ff",
          "kitSha256": "52c01b303082f6b6a77005380af561a244efb281dcf98a305feb3b5780e08b1c",
          "changed": 156
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "522x375",
          "kitSize": "522x375",
          "v138Sha256": "d2efcf476a93007d79be3ffe5d4288ce0b2c8f54c89aaebc23a6573d940feb3c",
          "kitSha256": "492380d876ad08712754db5335b614c7a5aaddbcbe16dda0b0c886fa2662354d",
          "changed": 92
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "696x260",
          "kitSize": "696x260",
          "v138Sha256": "deaf0d7fe31f57a2e1f28d109654b296e9a9f10e998b990d060634c9e2c3c92f",
          "kitSha256": "0fadbfd76e72fa2b929a5121dfcf54ff59f3070a7f21ced2d0c0ffe1618a9020",
          "changed": 180
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "696x322",
          "kitSize": "696x322",
          "v138Sha256": "e36baee92dfa7c124554049c25fc7e6dad042af5eddab184308f0094643f3ab8",
          "kitSha256": "867b4c0486e9a4c7f212cbf019cd1f0b724e7a90124d8c9dc66604afa8b8b939",
          "changed": 404
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "696x354",
          "kitSize": "696x354",
          "v138Sha256": "06234581ed169f264591e854c91992f9f19ea1a82008b8171d4ab210aa4b33f2",
          "kitSha256": "7082eb937587a3d13334f622b66297c22f8623104259a314a38deaf9527f3f1f",
          "changed": 226
        },
        "w1280-dpr2-s2": {
          "v138Size": "696x500",
          "kitSize": "696x500",
          "v138Sha256": "667cd28a03933bbc360490fef26eef3f80f2efe0b0f2eb9ba3cd08e15fd86197",
          "kitSha256": "98372f705f66d9163fbfcdbd22e3dfe65d1ae204753802cdfbf53a2039d6f115",
          "changed": 88
        },
        "w1024-dpr1-s0.8": {
          "v138Size": "348x130",
          "kitSize": "348x130",
          "v138Sha256": "5ec5e01bc5bbb6b611346dbb2dc6fa6908a88d459f08bf318c39d28dd73969c4",
          "kitSha256": "a73c5ae912959085e1577a65088e08de7961eaa1f7d98db4784a7a6afe9a33d8",
          "changed": 66
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "348x161",
          "kitSize": "348x161",
          "v138Sha256": "7327587eb267c0769ffdc13ad31178163cf6c634fba096512f638c80e26ec8c2",
          "kitSha256": "3f396cf5f737f4d750efbbab7ec84bfa1865a640f84e5cb46313d89532beef26",
          "changed": 156
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "348x177",
          "kitSize": "348x177",
          "v138Sha256": "389c13d057f0067796e3c8b1f2f86a0e4288367c8aac0d405a41f185fcde81da",
          "kitSha256": "106a5f4c86b3f2007ea4d60da463a859314957d55058fefd01bfc9f7bcd1c3ea",
          "changed": 64
        },
        "w1024-dpr1-s2": {
          "v138Size": "348x250",
          "kitSize": "348x250",
          "v138Sha256": "7c02c41e8e0cb859ff91001260c13483bef0e7a1220b4976eb4b0691d86f87e6",
          "kitSha256": "668cd81b00aae87099e2a080c6caa95ea269250022d5a77b7d890bebdb019eb6",
          "changed": 60
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "435x163",
          "kitSize": "435x163",
          "v138Sha256": "c70a42a1156f78aba52a388e002d688e101165d99b8e725a9584e2e218ab427d",
          "kitSha256": "31b05377a7ecb23a316e00fc5001e9c40914552e3b4979a859902d9c049f95a2",
          "changed": 102
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "435x201",
          "kitSize": "435x201",
          "v138Sha256": "1a3149df89cd74c9fa79908b4447349b7e099c623e7dfd6f8be243fbb4e7b3b1",
          "kitSha256": "6f842e1ea4e92c09717041a83cd1cd067b4ee6afc5aa1e83d13a6a06cbba2f1c",
          "changed": 184
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "435x221",
          "kitSize": "435x221",
          "v138Sha256": "cd603a592b7faa0368c43b24e3a516c2c75e3ffe6e80a2dc157e73001f8988ad",
          "kitSha256": "d9838877dcc0bde3160cdcd8f109483b41fd0d2bf570b5805d7798c11f1dc75a",
          "changed": 108
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "435x313",
          "kitSize": "435x313",
          "v138Sha256": "94d31ba06ab215d58a9966b3bb0588a4f8c67fa749d0349ab4ea7ed3d59a2dc3",
          "kitSha256": "87c1591dd033552757b853f370cc1d2a5ab709ef4344ff229a379fa3498d6f98",
          "changed": 88
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "522x195",
          "kitSize": "522x195",
          "v138Sha256": "b4ed3b3150358c846f5fa1ca6988e144763c5969f2efcbefa32983ed8c5fef0b",
          "kitSha256": "2aabd989690c5244a0fc8058ec576e2d2772f9f4eead425a40ab8d5a1faf2eff",
          "changed": 153
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "522x242",
          "kitSize": "522x242",
          "v138Sha256": "4892d4303b1dea5f5e45503db1bf7426a16032bd84f7292fc1532f62cca390b2",
          "kitSha256": "12bba3f88c8cd090c387596c88043c316d3d67bbf728cc9ac1cb2902e3ed4e12",
          "changed": 304
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "522x266",
          "kitSize": "522x266",
          "v138Sha256": "b577d4d4540f72591beb2c0233e9e260b5ac213ad5dfa313a87bc8638c22c08a",
          "kitSha256": "c57cec7ecd09c70e8d06fa2c2515e47f9d32c9132007fa0bdeef66bf44ceb7e9",
          "changed": 156
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "522x375",
          "kitSize": "522x375",
          "v138Sha256": "02bedbe6f6d60fb0b9c3a781de70225d42e2a51db0b4279b7dd731c065dce8a0",
          "kitSha256": "e531b1e264baf596c301a086969baed19b839309a7938d21474a40e2aa0dbc00",
          "changed": 92
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "696x260",
          "kitSize": "696x260",
          "v138Sha256": "55db7fd5636b514a75cfae056391ff64137577f66ae491a0e77adfc078edd389",
          "kitSha256": "d860398e31c40fd760699ff604668be250c9ce493a298198818a61cf87198974",
          "changed": 180
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "696x322",
          "kitSize": "696x322",
          "v138Sha256": "ce17914c4efcf88e8b4271e4465d3fb33ca61de07e8127385dfc938359462939",
          "kitSha256": "0e018678f77413e2b936f890d1cadd1538d0a30b96f42ed7ff2033a308392a93",
          "changed": 404
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "696x354",
          "kitSize": "696x354",
          "v138Sha256": "b9ece69b99434626f889de5ac0082eb4de3a51e6ab7f96b6356d56d196c25239",
          "kitSha256": "abb4d0dbf426c583d5f0ec62c075764cb175e3cf67f987fe3af89ddf6cd7cbdb",
          "changed": 226
        },
        "w1024-dpr2-s2": {
          "v138Size": "696x500",
          "kitSize": "696x500",
          "v138Sha256": "fca431bea4678c00bce415fd4909f9cd7f24b2b2ced6ee11075b8c10a185611f",
          "kitSha256": "b65dd6c87b2e76b3ac10e75ca4e878a3543b2bdf5117659c09fe4b9b4b5c4a51",
          "changed": 88
        },
        "w412-dpr1-s0.8": {
          "v138Size": "348x130",
          "kitSize": "348x130",
          "v138Sha256": "0d76269251df97f64d18e5dc2090d90c049e9f7f76c626afd3853aa85eedabde",
          "kitSha256": "faacb1664ad4d87e06ec5f0965393b6d0297c5d982936bc6201b69b70d03ad58",
          "changed": 66
        },
        "w412-dpr1-s1.15": {
          "v138Size": "348x161",
          "kitSize": "348x161",
          "v138Sha256": "3f5f56f82ae838bfa23a2fc25380a06c800dc62f12085fe5f3c2b794e733a170",
          "kitSha256": "05e45a8260aa36700ddde19ba91396fe968e63956f8042d204b71ce49110786d",
          "changed": 156
        },
        "w412-dpr1-s1.3": {
          "v138Size": "348x177",
          "kitSize": "348x177",
          "v138Sha256": "a74f2afb08c610494edbe55ef8a058f1fccd755f7fc831e0c2926cbb90fb8f12",
          "kitSha256": "77f95bb60858d4aaf0c925ffd29e712166719e99e528eeb6f53a343197d87496",
          "changed": 64
        },
        "w412-dpr1-s2": {
          "v138Size": "348x250",
          "kitSize": "348x250",
          "v138Sha256": "a8c933efaf4e97804e487c25a9b9fb2b700225e4ba2fd404235a80266c192dbe",
          "kitSha256": "8a3d810c1d8250beb6df3f59dd82093c78cad796bb2805ff560ce0d9c29b8c4e",
          "changed": 48
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "435x163",
          "kitSize": "435x163",
          "v138Sha256": "7084b8d4313852f8ec898e4dac29a7089a4adf7dac283d336c04044ab823b00b",
          "kitSha256": "5248368e03cb1a0813493c05b32e2d0825f5808936478198d4a2f45b0773627a",
          "changed": 102
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "435x201",
          "kitSize": "435x201",
          "v138Sha256": "d94ea7d23dd24cb2df9a25c413392f858ac333d7caf9c5c9d6a61072aa03fd25",
          "kitSha256": "2e703f30524e1255db8fb133be530166264ccda25481a72197d5b77a09010e0e",
          "changed": 184
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "435x221",
          "kitSize": "435x221",
          "v138Sha256": "3b45360d329b40ccb6cf1391e3225d7bcb20bd662a50cb66ec97a2f3cd6f77ef",
          "kitSha256": "d9732a303985fa884b3c0669d5182c334445f64173a05d949330fad7c91e93d1",
          "changed": 108
        },
        "w412-dpr1.25-s2": {
          "v138Size": "435x313",
          "kitSize": "435x313",
          "v138Sha256": "911421c81ce44a0353844ac1d8b2279449d9d296e255b7a723cf40b2dd99c82a",
          "kitSha256": "bc5d966d28cc85a1f15b580e4aed25d1b44632616cd697e659c24988c3ca9982",
          "changed": 88
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "522x195",
          "kitSize": "522x195",
          "v138Sha256": "58c6517376ab61af3460a93ceb623c61024aae0e8817d3c1fc062d014823592c",
          "kitSha256": "9af5057fa3f920e4f7029bacf25222ed126730fc584c8cb43f0400023eddaefe",
          "changed": 153
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "522x242",
          "kitSize": "522x242",
          "v138Sha256": "8e99276e5df35828fc0693d1ae265068981d6c0d5b8d4d5d39838fed5c381bd9",
          "kitSha256": "6222482a640db772100e2e116dd00292ee87de7838cf9fd9337fa737fbe4a12d",
          "changed": 304
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "522x266",
          "kitSize": "522x266",
          "v138Sha256": "a6215bd24ccd11a81d890cccf0cc5605b90cb983c662b0110f590ac7b7a94ada",
          "kitSha256": "295000e993569b01ef952250486e3bef30013fd21a2c8693a7d8d771086b49f3",
          "changed": 156
        },
        "w412-dpr1.5-s2": {
          "v138Size": "522x375",
          "kitSize": "522x375",
          "v138Sha256": "28d635e03fd7119ace20e88c6230f13326dff6eade22c3104f3d3c1b659954f4",
          "kitSha256": "3c1be5c46048da6d397e5f7220d0d7404cdbc01a1187a72c7cf8fd0e2c02d56c",
          "changed": 92
        },
        "w412-dpr2-s0.8": {
          "v138Size": "696x260",
          "kitSize": "696x260",
          "v138Sha256": "d24346425c7ab93d7936f49f32336da3b86a25b5b91f6a947a6ecd79ec7f8e32",
          "kitSha256": "07b350abfdec4c7b07f9fc6e4ee9b63b84244003c095ebdf837a39b55b82b758",
          "changed": 180
        },
        "w412-dpr2-s1.15": {
          "v138Size": "696x322",
          "kitSize": "696x322",
          "v138Sha256": "459393d20d73ce358b1c78102a8e64489a831ce72a98c05e4bbe035713176e9e",
          "kitSha256": "a364e32f09201ca65b8f6ccae8337811f49d8a992a53221c8e2f93765e8c8ce0",
          "changed": 404
        },
        "w412-dpr2-s1.3": {
          "v138Size": "696x354",
          "kitSize": "696x354",
          "v138Sha256": "8e51ca28aa2cb4ec15fb9e21e8c17cf2c6091dde897b0ea38562dbd713dabdfc",
          "kitSha256": "7b3042e2d71977fa5a6ed2b8466d809215c4661f007eac6657a7971a8e9c99bc",
          "changed": 226
        },
        "w412-dpr2-s2": {
          "v138Size": "696x500",
          "kitSize": "696x500",
          "v138Sha256": "e92c7a8011486483c10d197f85f322ad08d772e46163a14c5509bd7497adad27",
          "kitSha256": "2620f61b9fd9e9992656ab8c0acda1017fa065ae71081ae29bcf0f252aca42d4",
          "changed": 88
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "348x130",
          "kitSize": "348x130",
          "v138Sha256": "0d76269251df97f64d18e5dc2090d90c049e9f7f76c626afd3853aa85eedabde",
          "kitSha256": "faacb1664ad4d87e06ec5f0965393b6d0297c5d982936bc6201b69b70d03ad58",
          "changed": 66
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "348x161",
          "kitSize": "348x161",
          "v138Sha256": "5415403f8d092d247d8ff31996180d2a33e621448769bc7dd9614bf1725e97bb",
          "kitSha256": "d5092d6f938ee6b0939065e9b497f5fac44d13c373e3cad94c391f0635271cb5",
          "changed": 156
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "348x177",
          "kitSize": "348x177",
          "v138Sha256": "a74f2afb08c610494edbe55ef8a058f1fccd755f7fc831e0c2926cbb90fb8f12",
          "kitSha256": "77f95bb60858d4aaf0c925ffd29e712166719e99e528eeb6f53a343197d87496",
          "changed": 64
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "348x250",
          "kitSize": "348x250",
          "v138Sha256": "a8c933efaf4e97804e487c25a9b9fb2b700225e4ba2fd404235a80266c192dbe",
          "kitSha256": "8a3d810c1d8250beb6df3f59dd82093c78cad796bb2805ff560ce0d9c29b8c4e",
          "changed": 48
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "435x163",
          "kitSize": "435x163",
          "v138Sha256": "7084b8d4313852f8ec898e4dac29a7089a4adf7dac283d336c04044ab823b00b",
          "kitSha256": "5248368e03cb1a0813493c05b32e2d0825f5808936478198d4a2f45b0773627a",
          "changed": 102
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "435x201",
          "kitSize": "435x201",
          "v138Sha256": "040037dec4511304972003a9d53ce2d1ad6552d1b4abd7440120ffb262e8a832",
          "kitSha256": "a4dcc9c78c16b4cb1dc4c434d8021a73a4a684d38ae83163e06fc502cb35d5a1",
          "changed": 184
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "435x221",
          "kitSize": "435x221",
          "v138Sha256": "3b45360d329b40ccb6cf1391e3225d7bcb20bd662a50cb66ec97a2f3cd6f77ef",
          "kitSha256": "d9732a303985fa884b3c0669d5182c334445f64173a05d949330fad7c91e93d1",
          "changed": 108
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "435x313",
          "kitSize": "435x313",
          "v138Sha256": "911421c81ce44a0353844ac1d8b2279449d9d296e255b7a723cf40b2dd99c82a",
          "kitSha256": "bc5d966d28cc85a1f15b580e4aed25d1b44632616cd697e659c24988c3ca9982",
          "changed": 88
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "522x195",
          "kitSize": "522x195",
          "v138Sha256": "f8f21776e8278c526c32ce227149873fe1c24ac55607bd3343c788a3bf31157d",
          "kitSha256": "394ec0bb17f279964caa492bf58c51b5e00778b019d7691c531f7b756c599908",
          "changed": 153
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "522x242",
          "kitSize": "522x242",
          "v138Sha256": "8e99276e5df35828fc0693d1ae265068981d6c0d5b8d4d5d39838fed5c381bd9",
          "kitSha256": "6222482a640db772100e2e116dd00292ee87de7838cf9fd9337fa737fbe4a12d",
          "changed": 304
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "522x266",
          "kitSize": "522x266",
          "v138Sha256": "a6215bd24ccd11a81d890cccf0cc5605b90cb983c662b0110f590ac7b7a94ada",
          "kitSha256": "295000e993569b01ef952250486e3bef30013fd21a2c8693a7d8d771086b49f3",
          "changed": 156
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "522x375",
          "kitSize": "522x375",
          "v138Sha256": "8bb2eb8511352a4aaa6dbe8c3de5ca322552cffbbd5219d4e6e436a98389ee79",
          "kitSha256": "7d1c80f185be832d91cba58cb58debb0336cef87aaae5871b196f369f25ff436",
          "changed": 92
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "696x260",
          "kitSize": "696x260",
          "v138Sha256": "d24346425c7ab93d7936f49f32336da3b86a25b5b91f6a947a6ecd79ec7f8e32",
          "kitSha256": "07b350abfdec4c7b07f9fc6e4ee9b63b84244003c095ebdf837a39b55b82b758",
          "changed": 180
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "696x322",
          "kitSize": "696x322",
          "v138Sha256": "f76f038d40a25ba14a5cb11d83e9b353bac991ced871d7aa903a7bf5008205b7",
          "kitSha256": "1f21eef0a95c36e521865a3d68b731a232f0e738539c0c61848a17e5c6905d82",
          "changed": 404
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "696x354",
          "kitSize": "696x354",
          "v138Sha256": "8e51ca28aa2cb4ec15fb9e21e8c17cf2c6091dde897b0ea38562dbd713dabdfc",
          "kitSha256": "7b3042e2d71977fa5a6ed2b8466d809215c4661f007eac6657a7971a8e9c99bc",
          "changed": 226
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "696x500",
          "kitSize": "696x500",
          "v138Sha256": "0d8c71a81a81f3a1fc5ffa0d1858fe1bfe2dbb95ce1e27ffa0fdd9dc18bb10d5",
          "kitSha256": "b7f69521cab15f3615421459a271cac82c6b22c9632991aa6724e9f09ddd74e2",
          "changed": 88
        }
      }
    },
    {
      "id": "a56-grip-height-list-hover-pixels",
      "ruling": "Analyst A56 (A15 / #357): inherited C1 J3Button fixed 24 px height on .j3-sort-grip at non-1.0 text scales",
      "cause": "Inherited shipped C1 J3Button keeps fixed 24 px control height on .j3-sort-grip while v1.38 .btn scales with text at s0.8, s1.15, s1.3, and s2 (tracked in #357).",
      "removalTrigger": 357,
      "state": "list-hover",
      "pixels": {
        "w1440-dpr1-s0.8": {
          "v138Size": "348x130",
          "kitSize": "348x130",
          "v138Sha256": "a529b65127f2b7a50b97af12aacc5469e168139676271b19e1e27b24922600b4",
          "kitSha256": "3349b9f364a45ffb385f1f71d6660f2f89c4fea10b1a3311f7205b061722fa79",
          "changed": 66
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "348x161",
          "kitSize": "348x161",
          "v138Sha256": "dcafba643067691e08a66de01bce010f4bff224d2ee6b2368d8c1c04626aec42",
          "kitSha256": "b282c76a0452c33a68ca702fdc425d4cdb79bd84f42ea66aa76ba4b9cabdd48b",
          "changed": 156
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "348x177",
          "kitSize": "348x177",
          "v138Sha256": "a754e643c67afd51fb21db3a66cacfd098ee460819a21ba347ef5b1583cb9fd0",
          "kitSha256": "9b2e16b5b03e5599e8613e23e7890d10461dbb6ab63d360e1411db6e15651c8e",
          "changed": 64
        },
        "w1440-dpr1-s2": {
          "v138Size": "348x250",
          "kitSize": "348x250",
          "v138Sha256": "73f5869654788fa7914cc93ca183821fe0a6265d3c3655b8b4adcabf7db162dd",
          "kitSha256": "5320a6abc9026de29797218f00970d1b555eb4a0754f5e250a74ea424c0cc63f",
          "changed": 60
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "435x163",
          "kitSize": "435x163",
          "v138Sha256": "3b875bdcc69ab9f2721da8dc2a1da286d40ed284c20408b1910a1d6c95b27d22",
          "kitSha256": "4fc33694ca77977fa24dbc6ec65ee65f93f98012c3e530bc73f223111494d31b",
          "changed": 102
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "435x201",
          "kitSize": "435x201",
          "v138Sha256": "fb7def71c2e914d75f14dbb8e3b463eb9529a35245aba49c732308dc3ea32a02",
          "kitSha256": "a3985e1f43a3cfa8dfd35f843016af3aae1a12b03ff2fec419dabd3104abe864",
          "changed": 184
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "435x221",
          "kitSize": "435x221",
          "v138Sha256": "b78241922b6a03610e787f041425f190430ecfad19d8fa79bf10bf3025eb1955",
          "kitSha256": "52738ef37c8baa894430011125723827f0d22ce5f36f391819ce6d625c2fe073",
          "changed": 108
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "435x313",
          "kitSize": "435x313",
          "v138Sha256": "7e6c60fd154f470055b83b5caab322a0724cb03409258654694e5040e41087bc",
          "kitSha256": "780e2659f6d588a26bb00fe4918e92665fdf204e8c8b6bcf7c9590df9da0ca4a",
          "changed": 88
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "522x195",
          "kitSize": "522x195",
          "v138Sha256": "47eea4e866db1f5cb0d893cdb1f89d444f7020532f59541eda42fadfd9f11268",
          "kitSha256": "bb8f24c090e35f4367dc000fa6f6575baa64c74491a8ff278134b71989052a8c",
          "changed": 153
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "522x242",
          "kitSize": "522x242",
          "v138Sha256": "f660e95402e2a1ee0ae4c35824fe7dbb2ab8a80d4517e50d993177548c8c3707",
          "kitSha256": "4798e24e84245048a04e110e793da591dd1995a347b5f69966b91752a15c2968",
          "changed": 304
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "522x266",
          "kitSize": "522x266",
          "v138Sha256": "a94171def1ceca45e716aa527d4e3111cd55eadaecc2c9f14716fc5daf178178",
          "kitSha256": "6996c9eee4ea7c1a4cf1e2e292f00bcf94c3fe1a5eade56d55ca431010d8a937",
          "changed": 156
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "522x375",
          "kitSize": "522x375",
          "v138Sha256": "50fc76a1260885d75263a921fa25ef03f8509233306f5e00bb177b23d3076c51",
          "kitSha256": "c2b4443c469eaf9670c9d4d7760747393b1053ac5af764b814adb1dded16277d",
          "changed": 92
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "696x260",
          "kitSize": "696x260",
          "v138Sha256": "c9e29a8bcf5a16c31c13dd947c05faa82751e51d88cee317dce8271fefa1214d",
          "kitSha256": "898e1e7158aa913f0cfad41118c46989ade42503dec4cf76e7ac3d68fffa6f09",
          "changed": 180
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "696x322",
          "kitSize": "696x322",
          "v138Sha256": "a9ebd5cb3ef4f196004d1f7c93101b2171fc21d79881ff990c1434fb6b4732a4",
          "kitSha256": "ee310c381d5d258612d3e6d3f1c7e8a37fb9e7e98979050204c4c4687b4f906f",
          "changed": 404
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "696x354",
          "kitSize": "696x354",
          "v138Sha256": "30deaa14e05a0bd0a1a3b396863b483614975fb888991ce19d57bea7a0396529",
          "kitSha256": "096ab588727864ec13fbbdd5167fa1295fb28d54f2fc9560cdb4d6e68b9a535d",
          "changed": 226
        },
        "w1440-dpr2-s2": {
          "v138Size": "696x500",
          "kitSize": "696x500",
          "v138Sha256": "055fa68f51c22360007b0a93a454dc504d80ae4e777381c65957eb7a916dbc51",
          "kitSha256": "7abbff6ca963368ca0455b5067ee62f8a6afe6ff4503d1ecafee268fda232216",
          "changed": 88
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "348x130",
          "kitSize": "348x130",
          "v138Sha256": "9c0675e8c893a2273639f07cef7869ca534ec5891593ef4a452b7a4696f310d5",
          "kitSha256": "07234c0ad2806af882eb53c6c66c8525abec964867ecbc4b2f1d9a6aa8dd1864",
          "changed": 66
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "348x161",
          "kitSize": "348x161",
          "v138Sha256": "c60846c414fdd373663d669d0f175a5d0e4f8defc8526ce6f2c6a6c354941763",
          "kitSha256": "8c4ebd78c9719917f408cf587fdd603b5198d34cf6fadee744b546e5180153e3",
          "changed": 156
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "348x177",
          "kitSize": "348x177",
          "v138Sha256": "524884fda561f86934e228eda3bff2a3d6431b70ddd3b879b95f93975f451ca7",
          "kitSha256": "48b341192ed271bd4b0692f6df8476ffcc08931d4bbfcc1831cf70856e3b7403",
          "changed": 64
        },
        "w1280-dpr1-s2": {
          "v138Size": "348x250",
          "kitSize": "348x250",
          "v138Sha256": "ded012bc77018ed66f87fcde3be9dd0ac5b05702214ab02a4af35ee6d63b269d",
          "kitSha256": "e4891bd31a5197d2af7c933d4dd5bef3c62a49c5a9b0cdc8d96be7cb69a357c8",
          "changed": 60
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "435x163",
          "kitSize": "435x163",
          "v138Sha256": "62204158ebe4340195a51ba0a2e71866e1d1adb3b69b257582a12a60ab4c236f",
          "kitSha256": "3276ea88cd13f5b04cb688b2bcc9ee5d9ef1c65ed6362c7b96f15451a0ad0e09",
          "changed": 102
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "435x201",
          "kitSize": "435x201",
          "v138Sha256": "a96ef213b63690556486ad2083727e67c8035ab35f8ccfc9dcaf195be0cd5bac",
          "kitSha256": "b0d7476ab98e9d3ab1e7132339e3ba16198ddbbf8ce16eba9da24c9d3ad515fe",
          "changed": 184
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "435x221",
          "kitSize": "435x221",
          "v138Sha256": "12b3be324d7b5fb6bba530204f8fb7abb6a2b58d621dd854fa0af217a956ec94",
          "kitSha256": "0c61f903ea9de8b551edd7873bd90ec34dd7d3ec5382729601512ca23740ef03",
          "changed": 108
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "435x313",
          "kitSize": "435x313",
          "v138Sha256": "09122c17eab17e3d0d11268fafe1deb6d8e36659f149211f69d70dbd14ad2b56",
          "kitSha256": "08e40a347e2a345f96653b048807bcb85bc0d71fd25985415ece6a44895f4058",
          "changed": 88
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "522x195",
          "kitSize": "522x195",
          "v138Sha256": "383b1d41a003fdc53f0b63a080eb19909c356e7f661899cc04e7c959adbd8792",
          "kitSha256": "2178d784f534386faadb00619fc7689489bbc2db4df25e1f258334dd8b690c14",
          "changed": 153
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "522x242",
          "kitSize": "522x242",
          "v138Sha256": "949b09c62a8e20555ba372b8f818e9ec35529976866d2258ed9380d08eed61cf",
          "kitSha256": "e9e2ae9a33719e932e708bfe4b9dafbd788390460b6ffdd0ea16ada789b13616",
          "changed": 304
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "522x266",
          "kitSize": "522x266",
          "v138Sha256": "725fedb4aa835140645277966202b711fda7c56ccb0163fc118a10d395a66911",
          "kitSha256": "0beb7f346089762de844e88686c6c41ef58d3c8104c511868c1a7e40cd72314c",
          "changed": 156
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "522x375",
          "kitSize": "522x375",
          "v138Sha256": "a37eaaa0d7409821d7c9b23512966a4359f70c7e46eadce634b5d3a4dc7801ff",
          "kitSha256": "cd7d844287bd8f05ea99c00ffe2a7e37805ad452ce45596129995aa59a34efe8",
          "changed": 92
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "696x260",
          "kitSize": "696x260",
          "v138Sha256": "06bb6b38c30535eb259907beb19bb6b5e4d91c1a58e3e3a1802254104b128f3f",
          "kitSha256": "9ae8364eff4e5768b069fe3309350935eb824e24dd0d45c1a9488408ec1c6869",
          "changed": 180
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "696x322",
          "kitSize": "696x322",
          "v138Sha256": "1512d81b10c78b5af89359952b0ff9de660c360eff5fb9fbb446b3cf6a7bd16a",
          "kitSha256": "c1f828c74f45506c218cb5f901434f2d76c2551d29e1d5bd78363aa48dc0a6a3",
          "changed": 404
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "696x354",
          "kitSize": "696x354",
          "v138Sha256": "1e829877040d4a26a4feed6d4270b1c128f85bcfa19645fcb854ca83917e304b",
          "kitSha256": "f90d21ebd69d61cc26186ba594f79d692885bf7ad901098800bce2a1230b688e",
          "changed": 226
        },
        "w1280-dpr2-s2": {
          "v138Size": "696x500",
          "kitSize": "696x500",
          "v138Sha256": "cb66ecdfdf42c9ab5dd3db3f748398145fd79e40d4bc70f1f201fcf98a4773c0",
          "kitSha256": "6cfc0ad01802dff4fb9acf4fb1c2b2faea3e0186efdba57251e6ba8bf5ba11cb",
          "changed": 88
        },
        "w1024-dpr1-s0.8": {
          "v138Size": "348x130",
          "kitSize": "348x130",
          "v138Sha256": "07882c2f81db4897d73f0e50d41df9a2134e1f00b04c01b50f0d0855a175b6be",
          "kitSha256": "d081bbb94138e6367d1e9432b8c8008b70d3f5555d445df178ae19316fe83286",
          "changed": 66
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "348x161",
          "kitSize": "348x161",
          "v138Sha256": "49d107394a8e5b0f593aa3bb745e21ef0e05c6b035ee49cf5a7e8295595192d0",
          "kitSha256": "deab8a3fca4d2efcdbe583a421de46823a48b4d2041e4a11bae254bddbca4524",
          "changed": 156
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "348x177",
          "kitSize": "348x177",
          "v138Sha256": "b1615b2859f6b5875cc2f7bc096a161055bc5b4421455deabad3dfa377b4601f",
          "kitSha256": "bc2bb09a991d31d9b0008fa2fcd64f98e48b13c642abd326aa62ab5a7dbb7a56",
          "changed": 64
        },
        "w1024-dpr1-s2": {
          "v138Size": "348x250",
          "kitSize": "348x250",
          "v138Sha256": "7d578b5a090cccb901a907c50556b88db23024092e6d114693e00d210d540e8a",
          "kitSha256": "b09757dadf9193189e4e5fc3a9214bb34644a8a7332384d930068dfddd79933b",
          "changed": 60
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "435x163",
          "kitSize": "435x163",
          "v138Sha256": "98d0a248504d0bbc65c64fccf12bbb2115c7a042781b740b5a81005cfac04e8c",
          "kitSha256": "381efbbb8c164944a63bf7bd5188fc36b67a8af8ac6ff9031652bac0b7bcfc9f",
          "changed": 102
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "435x201",
          "kitSize": "435x201",
          "v138Sha256": "38d6971c92bd4be1a3e768d25520c9e0b34e20cdbc46730c80844079ba90eb05",
          "kitSha256": "409f87d114f3c81ee3d70c686bf586816b1721da1e259a94ded494b50009bf82",
          "changed": 184
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "435x221",
          "kitSize": "435x221",
          "v138Sha256": "8a011ae7a9880d6d620b5cb5b7a85a2896480a037346d593785b7e21a74315d9",
          "kitSha256": "d98ccc6e9739d6b661154f18e4adf2b0cc51c7b1a4a73ef31389e4dbd1d2fb6e",
          "changed": 108
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "435x313",
          "kitSize": "435x313",
          "v138Sha256": "637c337df4cf0f8d8bf3a40c8b5d7d7236bc3e720c1477c53ef79c77c7b2209b",
          "kitSha256": "9e3017958e6c10b3ea71d168e893c6e5b632db3c86ed2c44484e98b037a2c3a8",
          "changed": 88
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "522x195",
          "kitSize": "522x195",
          "v138Sha256": "9c6257da5dc0c5abc4ef92a50bfbc01521d7b1d6b965ebc07e98dd82c84771d9",
          "kitSha256": "e437cc78e9f91f827db43cb2f6e97a84a63089c25a3de80d182a63fe7d36c54a",
          "changed": 153
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "522x242",
          "kitSize": "522x242",
          "v138Sha256": "0b0eac8f81c8f256efc3fc69ab28345ef1e015ea718513df3c3962d50f42c39d",
          "kitSha256": "e5283f1762a49ac2932f2a74040a25d95409b43000d2f403766302313b0a00ed",
          "changed": 304
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "522x266",
          "kitSize": "522x266",
          "v138Sha256": "b98594c451f8db24c1767fd35e17f0db26fce157ef1bd8829f7875718d1c472c",
          "kitSha256": "1f0d217261257da39ea4dfbe0efc64d91bbb2ca172725379bf7658ef0a133959",
          "changed": 156
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "522x375",
          "kitSize": "522x375",
          "v138Sha256": "d6556949a82873fe787284820a5692f8edb043b2d899a61c1cbe53a1bf05fb45",
          "kitSha256": "a2982ab6499ae2c88568780e3c8d65edbf1cd390ef2427feb86e1012fd8db3eb",
          "changed": 92
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "696x260",
          "kitSize": "696x260",
          "v138Sha256": "adc9ef17513961d6dee209abed9a6a9de1c65a1fbbdd8265b9ce81eea5de4420",
          "kitSha256": "09294919d7f283401a291e87533cfa130941fab745f38462b40cd3370c03f2d3",
          "changed": 180
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "696x322",
          "kitSize": "696x322",
          "v138Sha256": "e08508c8ad0803d55795389f9f989b5c95a6e1b64496042f6689da8ccb6003ee",
          "kitSha256": "b02946534e5af00abbf8c246ff07e149a8c229fba189dc21d200ebce84267a14",
          "changed": 404
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "696x354",
          "kitSize": "696x354",
          "v138Sha256": "caabd50f844c61f9d3c8df45ac80ae7b50bcaf6544d1e46367482fe965aa4517",
          "kitSha256": "f1dd77faaad2b78b19bac15c0b00487f7802eac3aac6eaefc38e4920567fc220",
          "changed": 226
        },
        "w1024-dpr2-s2": {
          "v138Size": "696x500",
          "kitSize": "696x500",
          "v138Sha256": "eefda1b7e31cf6f1509cf6ebf76eb33394720e22892d77d11177aa3d24b753cc",
          "kitSha256": "6523085cc9e452fab81b30c22c5a5d9c5ba5a12d7e3d0aa7bbae1725ed0e3cd9",
          "changed": 88
        },
        "w412-dpr1-s0.8": {
          "v138Size": "348x130",
          "kitSize": "348x130",
          "v138Sha256": "f3217cd643d52c4d45d1eb802fbea5fa5deb2e8760ddc8d6502ea9135a3a9be3",
          "kitSha256": "68734cb092a9dffe254984c0681d2c2de1004048bb0416876885dcc74aa4a387",
          "changed": 66
        },
        "w412-dpr1-s1.15": {
          "v138Size": "348x161",
          "kitSize": "348x161",
          "v138Sha256": "c63475c9e5b24e7f06ef038ad7ac3d344531786220b70d5c5c79ae2f34636997",
          "kitSha256": "848c9bb1e747c45e602c8693084ee7ee7580a7b6a3883228f1b57efe654d49e4",
          "changed": 156
        },
        "w412-dpr1-s1.3": {
          "v138Size": "348x177",
          "kitSize": "348x177",
          "v138Sha256": "bd8d51aa7b8ffa2508879bad726ac8133cc0163fb8528a30971e78452ef4e6b7",
          "kitSha256": "f00884bdc0c897e480d52838cf01ceabda1c91aedebbf1b8a90e5fb5ee859805",
          "changed": 64
        },
        "w412-dpr1-s2": {
          "v138Size": "348x250",
          "kitSize": "348x250",
          "v138Sha256": "5d451b723c640b5060d79811fa3d60baa7e3e48a2e1dc79e2d389169c71e71c4",
          "kitSha256": "d87fb1c5173c5a6d8ddbc96a5b0b9609046149fc2cc3685b0fbeceea6a4d6f3b",
          "changed": 48
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "435x163",
          "kitSize": "435x163",
          "v138Sha256": "f6195d8567c31f6ef79ac9b9201672e3c36397e5982f698373b050db52983fe5",
          "kitSha256": "4568387ff3ce8f3a15d595dfa5102cd4c72ccddd842e9c706803d154534715f6",
          "changed": 102
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "435x201",
          "kitSize": "435x201",
          "v138Sha256": "2a8b788f0ff3899dd02abf41b811418b3e223730cdc126d47d053ee38382bd64",
          "kitSha256": "e38858d2cc2c140d14247852b09de6704b40426a7fb1f260a7a7216dddff3a19",
          "changed": 184
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "435x221",
          "kitSize": "435x221",
          "v138Sha256": "4e7bd97a0584424a2874dceaf5bbc0bf4b8c5abea95399a4beb37dbddd83f6cd",
          "kitSha256": "37b94440d6f743894f54af2a8ae18598d2407d1bdea26d4ef9abbc5b202fb86f",
          "changed": 108
        },
        "w412-dpr1.25-s2": {
          "v138Size": "435x313",
          "kitSize": "435x313",
          "v138Sha256": "f9b406e1b3682efba5a85cf5a37b686792b411e0ad6622fd9547aba488c2e802",
          "kitSha256": "0bc5580dd2ddbc64ddf00acfc51c8a38215a95f406e16852c193d3263c6386b9",
          "changed": 88
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "522x195",
          "kitSize": "522x195",
          "v138Sha256": "a038917de5f683661a74c124b7269aa609874b73ae60f815ea6674273b175e65",
          "kitSha256": "608afd1b8ed6f4598fb379949db5b514427f8d25c83de2aa8f3d1b9ef12aaae8",
          "changed": 153
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "522x242",
          "kitSize": "522x242",
          "v138Sha256": "57778c7c9eb1e6078c03e01c40e253fd05bed540b9ce1c0b34162889684ba7ce",
          "kitSha256": "575db064671886d5d8a9a2f8d9b32d1dfc484f03adc802c02415cd5c9ab651d0",
          "changed": 304
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "522x266",
          "kitSize": "522x266",
          "v138Sha256": "3fe038e0202fda456ee93099257a080d87faa9b9ec4aaa0f8ad1c7609fcda02a",
          "kitSha256": "fd9764c7934516889f0f7ed639bbb5d0986665f90ac4ed4af38fd34b0edd7bd5",
          "changed": 156
        },
        "w412-dpr1.5-s2": {
          "v138Size": "522x375",
          "kitSize": "522x375",
          "v138Sha256": "d6ce96993fedf1b08fd281cbf89baa52d20f3e254a4b08f571bc7f277de56612",
          "kitSha256": "83d6c5aca7bc3734690aedb9aa4f68ceb2fd8330d1facda7c410eb3bde5b363d",
          "changed": 92
        },
        "w412-dpr2-s0.8": {
          "v138Size": "696x260",
          "kitSize": "696x260",
          "v138Sha256": "20360a12c2142587d1223d38a245f9b1c74d73bd7b45a70544425fa89d3695d5",
          "kitSha256": "ebdcb4303b1ae831c82ade2aa66143a93469f91f2f5897e51d395695617418d0",
          "changed": 180
        },
        "w412-dpr2-s1.15": {
          "v138Size": "696x322",
          "kitSize": "696x322",
          "v138Sha256": "dc56e02da6243945146392b3c401573fedf9ce2fe7f3db898edbd1ae6432e919",
          "kitSha256": "9c2c28a2d8ba4aca08daa8fa9ad2fea0aac022ad4c66bd21f5e3949cc8fa5ace",
          "changed": 404
        },
        "w412-dpr2-s1.3": {
          "v138Size": "696x354",
          "kitSize": "696x354",
          "v138Sha256": "75e3a8e58e803f091e18cc5404b276b488c5899025e3777a741188e8e60189ca",
          "kitSha256": "00263e0ec86424db90ed7cccdd68cab9fa3afaaec7822fd03995767bc479bc77",
          "changed": 226
        },
        "w412-dpr2-s2": {
          "v138Size": "696x500",
          "kitSize": "696x500",
          "v138Sha256": "8ad283b3e6c9f1a3cc83dcf04f7c08d8f9912287c6e8c105d31cb1906b5569ff",
          "kitSha256": "eaa5bd85f610caa4dc23f370abb651f9088a54d307e4ed3a0dcb4ed85c5caf4b",
          "changed": 88
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "348x130",
          "kitSize": "348x130",
          "v138Sha256": "0d76269251df97f64d18e5dc2090d90c049e9f7f76c626afd3853aa85eedabde",
          "kitSha256": "faacb1664ad4d87e06ec5f0965393b6d0297c5d982936bc6201b69b70d03ad58",
          "changed": 66
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "348x161",
          "kitSize": "348x161",
          "v138Sha256": "5415403f8d092d247d8ff31996180d2a33e621448769bc7dd9614bf1725e97bb",
          "kitSha256": "d5092d6f938ee6b0939065e9b497f5fac44d13c373e3cad94c391f0635271cb5",
          "changed": 156
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "348x177",
          "kitSize": "348x177",
          "v138Sha256": "a74f2afb08c610494edbe55ef8a058f1fccd755f7fc831e0c2926cbb90fb8f12",
          "kitSha256": "77f95bb60858d4aaf0c925ffd29e712166719e99e528eeb6f53a343197d87496",
          "changed": 64
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "348x250",
          "kitSize": "348x250",
          "v138Sha256": "a8c933efaf4e97804e487c25a9b9fb2b700225e4ba2fd404235a80266c192dbe",
          "kitSha256": "8a3d810c1d8250beb6df3f59dd82093c78cad796bb2805ff560ce0d9c29b8c4e",
          "changed": 48
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "435x163",
          "kitSize": "435x163",
          "v138Sha256": "7084b8d4313852f8ec898e4dac29a7089a4adf7dac283d336c04044ab823b00b",
          "kitSha256": "5248368e03cb1a0813493c05b32e2d0825f5808936478198d4a2f45b0773627a",
          "changed": 102
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "435x201",
          "kitSize": "435x201",
          "v138Sha256": "040037dec4511304972003a9d53ce2d1ad6552d1b4abd7440120ffb262e8a832",
          "kitSha256": "a4dcc9c78c16b4cb1dc4c434d8021a73a4a684d38ae83163e06fc502cb35d5a1",
          "changed": 184
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "435x221",
          "kitSize": "435x221",
          "v138Sha256": "3b45360d329b40ccb6cf1391e3225d7bcb20bd662a50cb66ec97a2f3cd6f77ef",
          "kitSha256": "d9732a303985fa884b3c0669d5182c334445f64173a05d949330fad7c91e93d1",
          "changed": 108
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "435x313",
          "kitSize": "435x313",
          "v138Sha256": "911421c81ce44a0353844ac1d8b2279449d9d296e255b7a723cf40b2dd99c82a",
          "kitSha256": "bc5d966d28cc85a1f15b580e4aed25d1b44632616cd697e659c24988c3ca9982",
          "changed": 88
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "522x195",
          "kitSize": "522x195",
          "v138Sha256": "f8f21776e8278c526c32ce227149873fe1c24ac55607bd3343c788a3bf31157d",
          "kitSha256": "394ec0bb17f279964caa492bf58c51b5e00778b019d7691c531f7b756c599908",
          "changed": 153
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "522x242",
          "kitSize": "522x242",
          "v138Sha256": "8e99276e5df35828fc0693d1ae265068981d6c0d5b8d4d5d39838fed5c381bd9",
          "kitSha256": "6222482a640db772100e2e116dd00292ee87de7838cf9fd9337fa737fbe4a12d",
          "changed": 304
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "522x266",
          "kitSize": "522x266",
          "v138Sha256": "a6215bd24ccd11a81d890cccf0cc5605b90cb983c662b0110f590ac7b7a94ada",
          "kitSha256": "295000e993569b01ef952250486e3bef30013fd21a2c8693a7d8d771086b49f3",
          "changed": 156
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "522x375",
          "kitSize": "522x375",
          "v138Sha256": "8bb2eb8511352a4aaa6dbe8c3de5ca322552cffbbd5219d4e6e436a98389ee79",
          "kitSha256": "7d1c80f185be832d91cba58cb58debb0336cef87aaae5871b196f369f25ff436",
          "changed": 92
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "696x260",
          "kitSize": "696x260",
          "v138Sha256": "d24346425c7ab93d7936f49f32336da3b86a25b5b91f6a947a6ecd79ec7f8e32",
          "kitSha256": "07b350abfdec4c7b07f9fc6e4ee9b63b84244003c095ebdf837a39b55b82b758",
          "changed": 180
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "696x322",
          "kitSize": "696x322",
          "v138Sha256": "f76f038d40a25ba14a5cb11d83e9b353bac991ced871d7aa903a7bf5008205b7",
          "kitSha256": "1f21eef0a95c36e521865a3d68b731a232f0e738539c0c61848a17e5c6905d82",
          "changed": 404
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "696x354",
          "kitSize": "696x354",
          "v138Sha256": "8e51ca28aa2cb4ec15fb9e21e8c17cf2c6091dde897b0ea38562dbd713dabdfc",
          "kitSha256": "7b3042e2d71977fa5a6ed2b8466d809215c4661f007eac6657a7971a8e9c99bc",
          "changed": 226
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "696x500",
          "kitSize": "696x500",
          "v138Sha256": "0d8c71a81a81f3a1fc5ffa0d1858fe1bfe2dbb95ce1e27ffa0fdd9dc18bb10d5",
          "kitSha256": "b7f69521cab15f3615421459a271cac82c6b22c9632991aa6724e9f09ddd74e2",
          "changed": 88
        }
      }
    },
    {
      "id": "a56-grip-height-list-focus-pixels",
      "ruling": "Analyst A56 (A15 / #357): inherited C1 J3Button fixed 24 px height on .j3-sort-grip at non-1.0 text scales",
      "cause": "Inherited shipped C1 J3Button keeps fixed 24 px control height on .j3-sort-grip while v1.38 .btn scales with text at s0.8, s1.15, s1.3, and s2 (tracked in #357).",
      "removalTrigger": 357,
      "state": "list-focus",
      "pixels": {
        "w1440-dpr1-s0.8": {
          "v138Size": "348x130",
          "kitSize": "348x130",
          "v138Sha256": "0027f89e61fe829242a2b51bf802b7f9bb92dca30f2833cf0b94916d999c5326",
          "kitSha256": "005169e31bffd877934d024925f0f333d33618dbcd926e203728186ff3a9d840",
          "changed": 66
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "348x161",
          "kitSize": "348x161",
          "v138Sha256": "8d901dc344767f7c737921db622792c5331c0371f2a3e3c242756e9575fd1886",
          "kitSha256": "621520bd39897567e73227595d74dc6f0389bd4d5fa99b1021ba8a1247363c5d",
          "changed": 156
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "348x177",
          "kitSize": "348x177",
          "v138Sha256": "bc7f6bc3798d377077e85263961da6301ff60ebe9d7cde2dfbe35e621671090c",
          "kitSha256": "db7b889873764a23c5eea272ff4b6db2bc576578adfc16a384f147bf0359436b",
          "changed": 64
        },
        "w1440-dpr1-s2": {
          "v138Size": "348x250",
          "kitSize": "348x250",
          "v138Sha256": "d222369d6d4170cd5dc54ee9784aa7a024489202152fe80527ed2e597ca0c0aa",
          "kitSha256": "f2dc11a7799f00568d72e89b6f1b333753be665d1d392506a7bf1937023f77b6",
          "changed": 60
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "435x163",
          "kitSize": "435x163",
          "v138Sha256": "db0df7c90a4940500ad117d5d70108703e7b63181036d895fe04d3ca5b144779",
          "kitSha256": "6f705da7d44e9ee361cc1d521ca8cf5fafc9f5221a46c772d8997ef2cc655f7d",
          "changed": 102
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "435x201",
          "kitSize": "435x201",
          "v138Sha256": "037b265d661d7a8ea079368cd63e8025272995e80e7a74f0e233ede2d262b2ac",
          "kitSha256": "d724044f6f2ac4b6762ee310a4934ea9a5948a7bf16cf09f57318be35aec3efe",
          "changed": 184
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "435x221",
          "kitSize": "435x221",
          "v138Sha256": "cf0c39a87789ac8e2cedd9ce915fa800a335289689e308a6253091accee7e53b",
          "kitSha256": "40fc279fea1750d353dab99a62a3b68c29f1ce4d672d082f46c8b26aed166eaa",
          "changed": 108
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "435x313",
          "kitSize": "435x313",
          "v138Sha256": "6494d511a8b4703d43134f190d9594d9884760abd2abe86dbef4d7e49fe0977e",
          "kitSha256": "97348d5e22dfd9e46a785d2a00d0d64b962bea0d72478a74a3db74ebc00137dc",
          "changed": 88
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "522x195",
          "kitSize": "522x195",
          "v138Sha256": "a8a73a3e8f95608fb72e3e8f12fea4df1cd0387dda63d46d56b961f16ba1f673",
          "kitSha256": "defe7b6e102c6ca9a60b30a482638b4b311165314a9a84f7b5b253000600f53f",
          "changed": 153
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "522x242",
          "kitSize": "522x242",
          "v138Sha256": "8c0257d867aa1f367cb1e7c67daf8697ca9596bc686f49418b10dbb439270c42",
          "kitSha256": "b8ff095bf89e6cd88388d942bb849be0c26d4f940a6b9764e2da172646772899",
          "changed": 304
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "522x266",
          "kitSize": "522x266",
          "v138Sha256": "d4015f50f638f26946352bc17daeec3c80362a564feb17e0f6316c0ce74ad160",
          "kitSha256": "f2550c752e89c1fe2c086f3ebe89e7e8de154c5d60e30519ae97567360bb8c89",
          "changed": 156
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "522x375",
          "kitSize": "522x375",
          "v138Sha256": "3adcfb450d0bfd3a63596b5bc9ae3e598ce4582496f013e6397a20ec62efeb9c",
          "kitSha256": "cec12a4219835256e2a467c112ee90016a29d3cfdc65c040ab1019e4baa7bfef",
          "changed": 92
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "696x260",
          "kitSize": "696x260",
          "v138Sha256": "f93e92932f4da05639e9d1b6f64b38e411cbcab8cf1ec23b2ecee1fd2e398820",
          "kitSha256": "2566dc99df1fe2a67f23356bf9510c8b02bd1e3e98b4f8c7f46a07e66de5a38e",
          "changed": 180
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "696x322",
          "kitSize": "696x322",
          "v138Sha256": "8304dfbb4614a81e080d72f5f988834890cb378b11299342178436f3edd4f339",
          "kitSha256": "37e2c1a592b5b5e9dcc878741957e02f768b0440e58c85ebaa4e58037cfdc9bd",
          "changed": 404
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "696x354",
          "kitSize": "696x354",
          "v138Sha256": "a262331c38dd170fa3dc7aa1d39c6214e1888e8386d1cba9f3749d7b90284c1c",
          "kitSha256": "76b66f6efb6e5de21d9663c2f348d88ae1b1b685c6c1d36f7a5bb9b3b83ac704",
          "changed": 226
        },
        "w1440-dpr2-s2": {
          "v138Size": "696x500",
          "kitSize": "696x500",
          "v138Sha256": "d5a96c1c0512320c62dada8b2792f81d551d85c0df2bb27b39a30f7979370327",
          "kitSha256": "2346f0eeebd4e0057d45b3d2c557dc8d53a74e39124829bf7cf285dae1d112e7",
          "changed": 88
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "348x130",
          "kitSize": "348x130",
          "v138Sha256": "c3a53f9e68b5eaff0fdef6025287a2e810b036037695b4f7b323a09daa9bd1be",
          "kitSha256": "4f9068de1d19c71055e2e26fba37cb3f7024bb3e0817cef6e5fe1ded16bae044",
          "changed": 66
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "348x161",
          "kitSize": "348x161",
          "v138Sha256": "e0e0867850fad9c0eaf66ad374275fe7d3cb43ada9daae6608ec885374996d7d",
          "kitSha256": "f2e96f76e54de49c767fadf2ad83cc62582271715fa1998ec025a88bbb9fa0f5",
          "changed": 156
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "348x177",
          "kitSize": "348x177",
          "v138Sha256": "1aec781e4423e96aa9e2484debf98775d74a9eccf11c2eca1b54478e13902611",
          "kitSha256": "85cfce827d67272b4238f9ed1e2ef1955742eace3e812738ef179bc0f9b49866",
          "changed": 64
        },
        "w1280-dpr1-s2": {
          "v138Size": "348x250",
          "kitSize": "348x250",
          "v138Sha256": "b6cb92c5146bcd9cb72282c6b53a42a5c15ce4f2a214d8ade42900842acaec0a",
          "kitSha256": "23df23af7c5c3226488aeb9c18edf66a9fb9a2c07d801a4d797ae430b35854b5",
          "changed": 60
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "435x163",
          "kitSize": "435x163",
          "v138Sha256": "fc2b50c8c1f7fc7fdcb06b58d05c2489563c77463c06967e57a88e9a6aa49078",
          "kitSha256": "50eb42e52cb8357bf646f5a7d5c412efaa22c7f352442e5de1d37364220f7ef6",
          "changed": 102
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "435x201",
          "kitSize": "435x201",
          "v138Sha256": "f7798c6aaa0b9ad1f83408275cdbc2f30747f64845e48c939b89a4ebb72ce8a6",
          "kitSha256": "4f3d9f54329079619777ba10048d9083baec0f6fe256c26ab29fab3cd4e936ab",
          "changed": 184
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "435x221",
          "kitSize": "435x221",
          "v138Sha256": "fef667259578d155dac5abaebe0a314ca5b4982ee244f4d8f40c02e7ab227792",
          "kitSha256": "876c0fcaae0fafdfe82c11ca0f9e8199152fd1e28dfe0fc7f8f04911058c5b3a",
          "changed": 108
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "435x313",
          "kitSize": "435x313",
          "v138Sha256": "e26ba62fd6e3dae5b0de603f6e24de8ea0fb766f86337755ab7171a76bda93e6",
          "kitSha256": "ff143dd188f8ee3f4d5ca4cfe3be6bb0e9bfe4524d243d3e48288203021e28e9",
          "changed": 88
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "522x195",
          "kitSize": "522x195",
          "v138Sha256": "61eff1f6967c93ac20ace39530309200e6466b9c6188c50498eabc80ca0f44e8",
          "kitSha256": "29c88de97b9af05f285f23a920db0d7c1b4cb97d5a5b8a009f2383befdd4664e",
          "changed": 153
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "522x242",
          "kitSize": "522x242",
          "v138Sha256": "aa94307b767db1486f53e6b918e68289984fef5163845caab4265b5b177724b3",
          "kitSha256": "356f3903634b7b0b98a31d861d406c42dc8e4058f651df1e9f7b0b2b06d40fd8",
          "changed": 304
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "522x266",
          "kitSize": "522x266",
          "v138Sha256": "eeeacad8d858b63a4a81f4001911543c06eefaa0546fc3838a460c613f1f9e9b",
          "kitSha256": "d1c6dde4529f30eeece6989c828202238cf18252b537defb07407d7919af9245",
          "changed": 156
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "522x375",
          "kitSize": "522x375",
          "v138Sha256": "fb2792285b8fb9eb129b34e71727ba3d119b8355da32d79e4735ec2d6d6144c4",
          "kitSha256": "13bb989c8dca7fd04134a62afb2e0d7d5a003c7b0e0a957f73e9f7693fc4e9a8",
          "changed": 92
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "696x260",
          "kitSize": "696x260",
          "v138Sha256": "5e5c8d343be5c6194e074faa482e861e27dd8454fd34d47ba090fd9fec04e615",
          "kitSha256": "95ef90436b1027b68630e27d81abd7dd0dd11f14af4f46ebda3afb30b8454f5d",
          "changed": 180
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "696x322",
          "kitSize": "696x322",
          "v138Sha256": "864e3964f34c3e6fc0b585b58ee90f30d4b779eaf80ed333aa965cba4d170e3d",
          "kitSha256": "9a967669f7f3acdb25f94efbac9c966f9cbdf308ed43b3891e5b461e37381a64",
          "changed": 404
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "696x354",
          "kitSize": "696x354",
          "v138Sha256": "7007109892d17dfedcc130361d200b20d2a687120b9e7975a61703b10182cbe9",
          "kitSha256": "ae1967c31cf30bc586de9f56d5b0644dce429edf084787bb5fe7c657bcbad07b",
          "changed": 226
        },
        "w1280-dpr2-s2": {
          "v138Size": "696x500",
          "kitSize": "696x500",
          "v138Sha256": "2a22fd760bccef9866b08621ca490ac14494d54ead809e0219b78c5eb4793f09",
          "kitSha256": "27183fb9af8a9e176b448bda145bcf389f84797f1d04065d049caed941449f1f",
          "changed": 88
        },
        "w1024-dpr1-s0.8": {
          "v138Size": "348x130",
          "kitSize": "348x130",
          "v138Sha256": "0aa6386b32ab0d3c1d7e0b8907ed05160304c85d4cb59145ed650f2a726d554e",
          "kitSha256": "f00f474f0d715914417f539aaa7c667164f106b797fee68bf1ac67d527a42964",
          "changed": 66
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "348x161",
          "kitSize": "348x161",
          "v138Sha256": "8169a0eee93b14dbf339327a89a56cc5b54362c35adc3a2eb52e0866d052a390",
          "kitSha256": "39c3fe6700292d950ca8e3401b7ffbb04bf212713c0a7ac26444a63af142255e",
          "changed": 156
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "348x177",
          "kitSize": "348x177",
          "v138Sha256": "9751be472c9d0140cd45144fdd26d629674eda4a35851712d87f2ae7202b60b4",
          "kitSha256": "ff376252b5bfbc538227f27948a6ba0a7d35ad05d2ad9629193d5cf6151490a8",
          "changed": 64
        },
        "w1024-dpr1-s2": {
          "v138Size": "348x250",
          "kitSize": "348x250",
          "v138Sha256": "1403509f70364a15dc938cdcae4017f5d2fd077824ec3d02033b559fce0beaba",
          "kitSha256": "802b3c6778d31e98abd4f30b4a8f5a2652caef61213320e150367372a5390ea4",
          "changed": 60
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "435x163",
          "kitSize": "435x163",
          "v138Sha256": "5628a452703cbc9c29731732aaa6bad49a0125d6004630043e37d260d1de9914",
          "kitSha256": "a17e275d55e147b680ac073ea0e056b393b4a2a5f49853b66948daac09695785",
          "changed": 102
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "435x201",
          "kitSize": "435x201",
          "v138Sha256": "bda579fe58e8b5ae7b2eb7add893f339fd546387947ee4fe358a9c469a2c295d",
          "kitSha256": "179d0a1ec97d4417552e4e3cecc722784fcc357dc028178df7f54bafca917558",
          "changed": 184
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "435x221",
          "kitSize": "435x221",
          "v138Sha256": "82f680c4dfcc89b84ffcaedf3b9f6b0044d74deea452c16bda68305f952c51b6",
          "kitSha256": "1f518ea11b9c4316021364d5d4f792e385838acf3ba399db89ebe4ce350ce04e",
          "changed": 108
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "435x313",
          "kitSize": "435x313",
          "v138Sha256": "5a381a8bb27df443c3bc8f7e3327b87ec3310cde373c3ff119991eb3bee1a3ad",
          "kitSha256": "7dc5e478741453dda32a17423debbbe6b0d1d37e8e504ad18310fab071e05959",
          "changed": 88
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "522x195",
          "kitSize": "522x195",
          "v138Sha256": "06fa1ff325baf518c9bbfad1c3f9ed65b3fafba46c17a9d95d55708fd0bc0b96",
          "kitSha256": "c3dde8e1147021a5c8b69fcb51d4c6e72b4cef45458ca71d3214a1f7b6eafeaa",
          "changed": 153
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "522x242",
          "kitSize": "522x242",
          "v138Sha256": "a125fa493cd0d1aee7e44457e30542bddf0f3c5cf6e50cf28652c79d0a91d5ef",
          "kitSha256": "4b665903ab0874a4a4833d0ff2e425fbb01acd845c4700b10856825a685fca56",
          "changed": 304
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "522x266",
          "kitSize": "522x266",
          "v138Sha256": "fd825c8c5158e8c86d17759d131c2e26054a74b813e4fd4ac527c87473556a87",
          "kitSha256": "feda1d18c905571f633e8e532296eaa41afad5c851658974b087cca23ffbc317",
          "changed": 156
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "522x375",
          "kitSize": "522x375",
          "v138Sha256": "35e076e62cac63625d31e885161062b2e524dbfc3342cc14388dcc6119032f7d",
          "kitSha256": "505ba00161a77fec8c1a2d0c972bd4869ba440d1bd7d753f7d1193f09966ffbd",
          "changed": 92
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "696x260",
          "kitSize": "696x260",
          "v138Sha256": "f19c2c6fa5800edf90ec1b16ee9d01377bf6b4944ad8f22b9e135971ac37b5de",
          "kitSha256": "d7322b39a84a0b460e74445b4f8b31d4d431b25f5a6646471c8ab71c3b357daa",
          "changed": 180
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "696x322",
          "kitSize": "696x322",
          "v138Sha256": "b3feb8760dc7c77633fe2a1f79626b0788dd1fac3c7cd83aa2ebfcf36ced93f1",
          "kitSha256": "b2942e98024aac028aea7422a5080add92f1f0aafaf7165808259a78712e2101",
          "changed": 404
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "696x354",
          "kitSize": "696x354",
          "v138Sha256": "c2b3fddbb61630126e60363c5c32b7ce533ebff39ec73a108549f2870deac817",
          "kitSha256": "0ddd792283fa62ac8790476fbec69e2a42d4409a8021360a8536123da393d35a",
          "changed": 226
        },
        "w1024-dpr2-s2": {
          "v138Size": "696x500",
          "kitSize": "696x500",
          "v138Sha256": "5054dc77c66a77c37038412c354e0720b1e79e442b7fbc021039cedca441dc37",
          "kitSha256": "ce2a72867b4fc3f06a80222bc7b404f3b30337fae56aed2b3f8d7ed0319d218e",
          "changed": 88
        },
        "w412-dpr1-s0.8": {
          "v138Size": "348x130",
          "kitSize": "348x130",
          "v138Sha256": "24089769840c62238f783adb9f4a4d7f674332f66e16c1a42145e935f295ee9d",
          "kitSha256": "08bfafc4440aeeb65439d78061156069e791b6c0b57e4d8291c19f9b96525c7e",
          "changed": 66
        },
        "w412-dpr1-s1.15": {
          "v138Size": "348x161",
          "kitSize": "348x161",
          "v138Sha256": "09e13162a16ee88fde008ec2e5e71b09126d1ddb9b9bbf6e304c0f81ceaeb5f4",
          "kitSha256": "09d6e80fed5f23d8894bdca9ed06cebe7ca176b07dbadf05a6e8910ae619fc74",
          "changed": 156
        },
        "w412-dpr1-s1.3": {
          "v138Size": "348x177",
          "kitSize": "348x177",
          "v138Sha256": "d1511e0cf341060cb8107452de0e254a2ef4395ff8cf4eae5312fec67dbfc6fd",
          "kitSha256": "5e7ecb6e91b0bddbc323d5085ff75e34a78ff31b035f9278f799212069305373",
          "changed": 64
        },
        "w412-dpr1-s2": {
          "v138Size": "348x250",
          "kitSize": "348x250",
          "v138Sha256": "78c8d2c3a530091db7c47a14fd4af08702588a411549dcfe9aa3acd661deadc1",
          "kitSha256": "dc9e5aa87c7ebe8f97a4bf23d6c6d4f31960bfa21ced9d3a83a76fbf821077c8",
          "changed": 48
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "435x163",
          "kitSize": "435x163",
          "v138Sha256": "be03a302f6965ce4952c4c507b7d29631061fb8501c573bac6991abfd8bb4461",
          "kitSha256": "39ffb4c115a98508a1b26090bd0c9a08c2f7db2c37f774d80ece344edce89bf7",
          "changed": 102
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "435x201",
          "kitSize": "435x201",
          "v138Sha256": "f7a59e29c4b66eb4320ceb83eb98b32c693b5882571c809d5dbc768e2e23ccb1",
          "kitSha256": "8a4ab2db9370e0d991f4bbb4c118a54c890ce5ba4ab78a1fa7110e2a7643020e",
          "changed": 184
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "435x221",
          "kitSize": "435x221",
          "v138Sha256": "b71f7fd2b16b2665db3e35f7fdfe248182c4a47321cb3f8c6a42c9658cfcb24f",
          "kitSha256": "c415423db2d497fc12c43808f3a0d88bff7611c579a10f4e00d40a50d65bcc0c",
          "changed": 108
        },
        "w412-dpr1.25-s2": {
          "v138Size": "435x313",
          "kitSize": "435x313",
          "v138Sha256": "6127cc2855b0f01201d056e921ba2a526e8b7875cea4e10661d37afeead886c7",
          "kitSha256": "ef1f488370aa27375ce707f6dbb32a5b7800ffb63236d27e2f58b34cfd6349c7",
          "changed": 88
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "522x195",
          "kitSize": "522x195",
          "v138Sha256": "32ccbdcac9e319c51de1302f4b5c79b631796a8e4295263d73ab31751672372e",
          "kitSha256": "21d0d3af37b8436b60075d2f8ff874c702349ff70d1e52dedd5a3977e8cd323d",
          "changed": 153
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "522x242",
          "kitSize": "522x242",
          "v138Sha256": "adeb7c67f16060f76758d3fc3266b11dd2acce572e1c780bd3729625ace7d58f",
          "kitSha256": "7484e335d1c4275a257f996959073076fd5cf8a99d7ff66927bbff6bbae33f01",
          "changed": 304
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "522x266",
          "kitSize": "522x266",
          "v138Sha256": "9294155f9e3d91218a19e5f608d3867d602dc5438f3c8edd9c529eedb4eecf84",
          "kitSha256": "084992b51a29657396744683f8e5fcc868f2a362b1e3a43f27d40f0f04f29f3f",
          "changed": 156
        },
        "w412-dpr1.5-s2": {
          "v138Size": "522x375",
          "kitSize": "522x375",
          "v138Sha256": "a4dc575c7466e9fcaaf566b4de2c45583d2e39f387654ff94865ecbe9c1308d2",
          "kitSha256": "bb2f5e6d803058be281f877f791c8d3bb2d2b0e20d71da03fee94c15dfb6b404",
          "changed": 92
        },
        "w412-dpr2-s0.8": {
          "v138Size": "696x260",
          "kitSize": "696x260",
          "v138Sha256": "9c99966989c54a1dcbf0f44af360c218c19651cc5ccd01968011771cc79aa26d",
          "kitSha256": "f3535298442198b587b6ccaa9c8c5ae28d3a66e1bf5f40555fce8310434da6fa",
          "changed": 180
        },
        "w412-dpr2-s1.15": {
          "v138Size": "696x322",
          "kitSize": "696x322",
          "v138Sha256": "1a7ddc552326eee27dcda2e12714b87c985b300bffabba208082cfcc3a01e902",
          "kitSha256": "0232b13277c86a6efe0f92fb350fc7435d2410a7303271b17ceb7f51e45efb6d",
          "changed": 404
        },
        "w412-dpr2-s1.3": {
          "v138Size": "696x354",
          "kitSize": "696x354",
          "v138Sha256": "27a267130dbd8678319fce7b696f49b7955b90ec1ccee21cb26a7dde72e1635a",
          "kitSha256": "5b07b76fb307d914b414df4b0762bddf7c9aa780be8119ec5cb460e268494286",
          "changed": 226
        },
        "w412-dpr2-s2": {
          "v138Size": "696x500",
          "kitSize": "696x500",
          "v138Sha256": "a58c361a3e5690e83ca026951bcc2ba00df10757ef73da2fb34b33d4ee9f5d24",
          "kitSha256": "2661bebb3368bad2613cf87da301468326ba733943374dfe66fa67064a4b682c",
          "changed": 88
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "348x130",
          "kitSize": "348x130",
          "v138Sha256": "24089769840c62238f783adb9f4a4d7f674332f66e16c1a42145e935f295ee9d",
          "kitSha256": "08bfafc4440aeeb65439d78061156069e791b6c0b57e4d8291c19f9b96525c7e",
          "changed": 66
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "348x161",
          "kitSize": "348x161",
          "v138Sha256": "aeec2c36538fdb5ac697e1f6fab4ff5ca79b0b885afd7959e1f84797ecbc4d2b",
          "kitSha256": "a9dc4cbb2444ed66eeac6713f4ee3a471234daf7726eb1a45ef7c8aee614d01c",
          "changed": 156
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "348x177",
          "kitSize": "348x177",
          "v138Sha256": "d1511e0cf341060cb8107452de0e254a2ef4395ff8cf4eae5312fec67dbfc6fd",
          "kitSha256": "5e7ecb6e91b0bddbc323d5085ff75e34a78ff31b035f9278f799212069305373",
          "changed": 64
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "348x250",
          "kitSize": "348x250",
          "v138Sha256": "78c8d2c3a530091db7c47a14fd4af08702588a411549dcfe9aa3acd661deadc1",
          "kitSha256": "dc9e5aa87c7ebe8f97a4bf23d6c6d4f31960bfa21ced9d3a83a76fbf821077c8",
          "changed": 48
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "435x163",
          "kitSize": "435x163",
          "v138Sha256": "be03a302f6965ce4952c4c507b7d29631061fb8501c573bac6991abfd8bb4461",
          "kitSha256": "39ffb4c115a98508a1b26090bd0c9a08c2f7db2c37f774d80ece344edce89bf7",
          "changed": 102
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "435x201",
          "kitSize": "435x201",
          "v138Sha256": "f145e51f72504973e6ce0b4ece6eebcfa1c772577d9c3f3fdfc34839722d8189",
          "kitSha256": "7f774391311473614cbd150cc1a8fdba7f6e89ab62e0065d61c7820f1a342fac",
          "changed": 184
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "435x221",
          "kitSize": "435x221",
          "v138Sha256": "b71f7fd2b16b2665db3e35f7fdfe248182c4a47321cb3f8c6a42c9658cfcb24f",
          "kitSha256": "c415423db2d497fc12c43808f3a0d88bff7611c579a10f4e00d40a50d65bcc0c",
          "changed": 108
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "435x313",
          "kitSize": "435x313",
          "v138Sha256": "6127cc2855b0f01201d056e921ba2a526e8b7875cea4e10661d37afeead886c7",
          "kitSha256": "ef1f488370aa27375ce707f6dbb32a5b7800ffb63236d27e2f58b34cfd6349c7",
          "changed": 88
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "522x195",
          "kitSize": "522x195",
          "v138Sha256": "f6de071ef182f1e5d1b796817b6e6003045e5158819078b3cacb4405a8863d40",
          "kitSha256": "37a5b18e829e10690684e85484ea88617a871494608f9ed7720a3f36b2ec14c9",
          "changed": 153
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "522x242",
          "kitSize": "522x242",
          "v138Sha256": "adeb7c67f16060f76758d3fc3266b11dd2acce572e1c780bd3729625ace7d58f",
          "kitSha256": "7484e335d1c4275a257f996959073076fd5cf8a99d7ff66927bbff6bbae33f01",
          "changed": 304
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "522x266",
          "kitSize": "522x266",
          "v138Sha256": "9294155f9e3d91218a19e5f608d3867d602dc5438f3c8edd9c529eedb4eecf84",
          "kitSha256": "084992b51a29657396744683f8e5fcc868f2a362b1e3a43f27d40f0f04f29f3f",
          "changed": 156
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "522x375",
          "kitSize": "522x375",
          "v138Sha256": "8191dfb9970426140a48bd4c6a6759b925acd546722d65287acea2145c1654ef",
          "kitSha256": "9577f9edcd7d30aeda7793f1269895845f2c4054628a3b5564b29cc99c613b38",
          "changed": 92
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "696x260",
          "kitSize": "696x260",
          "v138Sha256": "9c99966989c54a1dcbf0f44af360c218c19651cc5ccd01968011771cc79aa26d",
          "kitSha256": "f3535298442198b587b6ccaa9c8c5ae28d3a66e1bf5f40555fce8310434da6fa",
          "changed": 180
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "696x322",
          "kitSize": "696x322",
          "v138Sha256": "624ee4545c2fc7b83049a7caeeb53543de98995139250af8dd4a9e8f8a04b6c4",
          "kitSha256": "3fc73b237f67f9f59fb356452ea434cb456a23501aa384b11ceae9ae07698dd5",
          "changed": 404
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "696x354",
          "kitSize": "696x354",
          "v138Sha256": "27a267130dbd8678319fce7b696f49b7955b90ec1ccee21cb26a7dde72e1635a",
          "kitSha256": "5b07b76fb307d914b414df4b0762bddf7c9aa780be8119ec5cb460e268494286",
          "changed": 226
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "696x500",
          "kitSize": "696x500",
          "v138Sha256": "e3dec371b21cc253e4d65bb50b0d49813ae21712aac68664417eb7438fb64c83",
          "kitSha256": "d8ef8e532c78e0fde5b51b3656b8503020da1a574a6252d83fb2464c0ffb1e94",
          "changed": 88
        }
      }
    },
    {
      "id": "a59c-disabled-s2-dpr1-pixels",
      "ruling": "Analyst A59(c) (permanent): exact integer-DPR pixel pin (opacity 0.38 1-channel rounding / subpixel AA under A15/A56 +4 px gutter)",
      "cause": "At DPR 1 and text scale 2, disabled opacity 0.38 under the A15/A56 +4 px gutter produces 1-channel rounding across 215-236 pixels (max channel delta 1).",
      "removalTrigger": "permanent",
      "state": "disabled",
      "pixels": {
        "w1440-dpr1-s2": {
          "v138Size": "242x90",
          "kitSize": "242x90",
          "v138Sha256": "1bd33dcd6355d3720a79b5df7351ab63751aa57af064f20df90e32fda0abe177",
          "kitSha256": "5cf66871c5ceecbe4e4a0b01e99e378f2788cf51493fce13262840ad065348f1",
          "changed": 236
        },
        "w1280-dpr1-s2": {
          "v138Size": "242x90",
          "kitSize": "242x90",
          "v138Sha256": "89a070d0ac0a04159bf232d0d1dd92f97ae40ed4ad68d88ef81f69e1c7112005",
          "kitSha256": "2aeec1cf4b8069af36d34ceac73ebc1d69d336daeb74bd1ba4044272da1d8e84",
          "changed": 215
        },
        "w1024-dpr1-s2": {
          "v138Size": "235x90",
          "kitSize": "235x90",
          "v138Sha256": "931d444c5493ac2b58a502da785a471396ad9c6bc9ec998a8bcb8b8fde1b6244",
          "kitSha256": "8908d91d753601383a9285333fe981b3f9718997789de32df3ceec8c2829b93e",
          "changed": 229
        }
      }
    },
    {
      "id": "a59c-active-w1024-dpr2-s0p8-pixels",
      "ruling": "Analyst A59(c) (permanent): exact integer-DPR pixel pin (opacity 0.38 1-channel rounding / subpixel AA under A15/A56 +4 px gutter)",
      "cause": "At w1024, DPR 2, and text scale 0.8, subpixel anti-aliasing under the A15/A56 +4 px gutter shifts 3 edge pixels.",
      "removalTrigger": "permanent",
      "state": "active",
      "pixels": {
        "w1024-dpr2-s0.8": {
          "v138Size": "470x68",
          "kitSize": "470x68",
          "v138Sha256": "4a5174cd018206a29ad63340a1456080641fba0a60da47b8eda455055101a154",
          "kitSha256": "68fd140e7f61865581f7b33fb9c14927b0ac50ac4ef1825d84e1b3d73a5fb618",
          "changed": 3
        }
      }
    }
  ],
};
