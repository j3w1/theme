// J3DataTable against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Compares the pure-prop J3DataTable in #examples (Examples.vue:291, "Shipping queue", stack: true, 3 rows) at rest.
// Analyst A113 / A114 / A116 confirms component-scoped 12 / 18 px table typography (html:794, D-061), J3Button bright
// sort header labels, and permanent value-only .j3-prose root line-height allowances (A50.1 / A53 / A82). Live row
// hover (#0d0707 fill + heading text on cells, plus A31 disabled no-hover) is verified directly in
// packages/ui/tests/browser/tables.spec.mjs (A114: v1.38 html:3340/3665 specificity reset shadowed live hover on
// #examples, so v1.38 only showed hover via #states .held-row-hover at html:6167).
const PERMANENT = "permanent";
const A113_LINE_HEIGHT = "Analyst A113 (A50.1 / A53 / A82): v1.38 wraps #examples .table-refresh > .j3-data-table inside .j3-prose, leaking 1.6 prose line-height (20.8 px at s1) onto .j3-data-table while the standalone kit uses body line-height (18 px at s1); inner table, cells and pixels match at 0 changed px.";
const A113_LINE_HEIGHT_CAUSE = "A113/A50.1: v1.38 .j3-prose leaks 1.6 line-height into .j3-data-table (docs page context, not component).";
const A116_STICKY_RULING = "Analyst A116 #3 (A115 sticky class, permanent; re-check on #451): w412 s2 sticky th:first-child ('Order') snaps 1 CSS px differently due to v1.38 div.viewport wholePixel() dy -0.203125; Items, State and all body rows match at 0 px.";
const A116_STICKY_CAUSE = "A116: sticky th:first-child snaps 1 CSS px differently because v1.38's docs viewport sits at dy -0.203125 (A15).";
const A366_STICKY_RULING = "Analyst A117 #3 / A366 (A116 #3, permanent): at w412 DPR 1.25 s2 only the sticky Order header snap differs (709 px); the 21 px at the toolbar switch are gone.";

const A447_TOUCH_RULING = "Analyst A447 (1) (A71 (2)+(3) / A116 #1, permanent): the kit hides its horizontal scrollbar at rest on touch; only the 4 px strip above the pager differs, values and boxes are equal.";
const A447_TOUCH_CAUSE = "decision 134: no touch scrollbar at rest; v1.38 forces it visible (html:5192).";
const A447_CHECKBOX_RULING = "Analyst A447 (3) (A116 #3, permanent): the top and bottom edge of the header checkbox, in the sticky first column, differ by 1 CSS px; its dash and all other cells match at 0 px.";
const A447_CHECKBOX_CAUSE = "A116: the sticky first column snaps 1 CSS px differently because v1.38's docs specimen sits at dy -0.453125 (A15).";
const A447_MARK_RULING = "Analyst A447 (4) (A115 class as A116 #2, permanent): 20 px, at most 8 of 255, all inside the check mark of the selected row; values and boxes are equal.";
const A447_MARK_CAUSE = "A115: raster phase of the check mark's SVG; v1.38's docs specimen sits at dy +0.421875 px at 1440 and 1280 and +0.140625 px at 1024 (A15), the kit at a whole pixel.";

const v138 = "#examples .table-refresh > .j3-data-table";
const kit = "#parity-data-table";

const columns = [
  { key: "label", label: "Order" },
  { key: "count", label: "Items", numeric: true },
  { key: "state", label: "State" },
];

const rows = [
  { id: "R14", label: "Red labels", count: 18, state: "review", date: "Dec 12" },
  { id: "R15", label: "Packing slips", count: 8, state: "queued", date: "Dec 12" },
  { id: "R16", label: "Shelf markers", count: 42, state: "ok", date: "Dec 11" },
];

// The page's main example (Usage.vue:439) has the inline filter row (A434): a text filter, a select and a column without
// one. v1.38 starts with "tab" typed in, so the empty text filter is reached by pressing its clear button.
const filterTable = "#example .j3-data-table";
const filterProps = {
  stack: false,
  label: "Component states",
  columns: [
    { key: "id", label: "Component", filter: "text" },
    { key: "group", label: "Group", filter: ["Navigation", "Data display", "Actions"] },
    { key: "states", label: "States", numeric: true },
  ],
  rows: [
    { id: "J3Tabs", group: "Navigation", states: 7 },
    { id: "J3Table", group: "Data display", states: 5 },
    { id: "J3DataTable", group: "Data display", states: 8 },
    { id: "J3Button", group: "Actions", states: 6 },
    { id: "J3Menu", group: "Navigation", states: 4 },
    { id: "J3IconButton", group: "Actions", states: 5 },
  ],
  filterable: true,
  selectRows: true,
  selected: ["J3Tabs"],
  pageSize: 2,
  sort: { key: "id", direction: "desc" },
};

const FILTER_PARTS = {
  filterCell: "table thead > tr:nth-child(2) > th:nth-child(2)",
  textFilter: "table thead > tr:nth-child(2) :is(.input-box, .j3-text-field-box)",
  selectFilter: "table thead > tr:nth-child(2) :is(.j3-picker, .j3-select-trigger)",
  bulkButton: ":is(div.j3-compact, .j3-data-table-bulk) > button:first-of-type",
  clearSelection: ":is(div.j3-compact, .j3-data-table-bulk) > button:last-of-type",
};

export default {
  id: "j3datatable",
  route: "/components/j3datatable/",
  v138: { hash: "j3datatable" },
  kit: {
    fixture: "/tests/browser/parity-table.ts",
    component: "J3DataTable",
    props: {
      id: "parity-data-table",
      stack: true,
      label: "Shipping queue",
      columns,
      rows,
    },
    width: "container",
  },
  parts: {
    root: ":scope",
    switchTrack: 'button[role="switch"] > span:first-child',
    table: "table",
    orderHeader: "table thead > tr:first-child > th:first-child",
    firstRow: "table tbody:first-of-type > tr:first-child",
    firstCell: "table tbody:first-of-type > tr:first-child > td:first-child",
  },
  states: {
    rest: {
      inventory: "Clickable rows (rest; live hover verified by spec per A114)",
      drive: "rest",
      v138,
      kit,
    },
    "filters-typed": {
      inventory: "Inline filter row, text typed in (A434)",
      drive: "rest",
      v138: filterTable,
      kit,
      parts: { ...FILTER_PARTS, clearFilter: "table thead > tr:nth-child(2) :is(.input-box > .btn, .j3-text-field-clear) svg" },
      props: { ...filterProps, filters: { id: "tab", group: "" } },
    },
    filters: {
      inventory: "Inline filter row, no text (A434)",
      drive: "rest",
      v138: filterTable,
      v138Open: { trigger: "#example .j3-filters .input-box > .btn.icon-only", whenHidden: false },
      kit,
      parts: FILTER_PARTS,
      props: { ...filterProps, filters: { id: "", group: "" } },
    },
  },
  allow: [
    { id: "a113-root-line-height-s0-8", ruling: A113_LINE_HEIGHT, cause: A113_LINE_HEIGHT_CAUSE, removalTrigger: PERMANENT, state: "rest", scale: 0.8, part: "root", property: "line-height", v138: "16.64px", kit: "14.4px" },
    { id: "a113-root-line-height-s1", ruling: A113_LINE_HEIGHT, cause: A113_LINE_HEIGHT_CAUSE, removalTrigger: PERMANENT, state: "rest", scale: 1, part: "root", property: "line-height", v138: "20.8px", kit: "18px" },
    { id: "a113-root-line-height-s1-15", ruling: A113_LINE_HEIGHT, cause: A113_LINE_HEIGHT_CAUSE, removalTrigger: PERMANENT, state: "rest", scale: 1.15, part: "root", property: "line-height", v138: "23.92px", kit: "20.7px" },
    { id: "a113-root-line-height-s1-3", ruling: A113_LINE_HEIGHT, cause: A113_LINE_HEIGHT_CAUSE, removalTrigger: PERMANENT, state: "rest", scale: 1.3, part: "root", property: "line-height", v138: "27.04px", kit: "23.4px" },
    { id: "a113-root-line-height-s2", ruling: A113_LINE_HEIGHT, cause: A113_LINE_HEIGHT_CAUSE, removalTrigger: PERMANENT, state: "rest", scale: 2, part: "root", property: "line-height", v138: "41.6px", kit: "36px" },
    ...[1024, 1280, 1440].map((width) => ({
      id: `a54-rest-w${width}-dpr1-5-s2-shift`,
      ruling:
        "Analyst A54 + A55.1 + A117 #4: 1-device-pixel vertical compositor shift at DPR 1.5 scale 2 (v1.38 div.viewport shifted to align on an even step; 0 changed pixels after dy +1 shift, enabled alongside permanent A113 root line-height by #483)",
      cause:
        "At DPR 1.5 scale 2, v1.38's scroll container shifts by a fractional CSS offset to align on an even step, rasterising the whole data table 1 device pixel lower than the unshifted kit crop; every unruled value, rect, and shifted overlap pixel matches (0 changed).",
      removalTrigger: PERMANENT,
      state: "rest",
      width,
      dpr: 1.5,
      scale: 2,
      touch: false,
      shift: { dx: 0, dy: 1 },
    })),
    {
      id: "a116-sticky-order-w412-s2",
      ruling: A116_STICKY_RULING,
      cause: A116_STICKY_CAUSE,
      removalTrigger: PERMANENT,
      state: "rest",
      pixels: {
        "w412-dpr1-s2": { v138Size: "366x245", kitSize: "366x245", v138Sha256: "f796f4f94e22c4615035c38f52fb7dcef9817328a6cf6bc85f5b5bcf7c64f788", kitSha256: "5afc2d0a95602612886b148d15439523c1ca7b51f933d49a5bc99899f1de5482", changed: 414 }, // maxChannelDelta: 255
        "w412-dpr1.5-s2": { v138Size: "549x368", kitSize: "549x368", v138Sha256: "2cb5569a9d21f07021564d3d2d2aa4b7b1909efc6c24b4e5906f2c48470d1d2e", kitSha256: "8bac60664df4d6b7ad367bc0ff7e9c69af4008867c4d65a4a0a1aec204c5220c", changed: 664 }, // maxChannelDelta: 255
        "w412-dpr2-s2": { v138Size: "732x490", kitSize: "732x490", v138Sha256: "49c0927fed11ef2ea2f74536033a215a6a81537c62416ec1ed1156dc3e68c586", kitSha256: "296c1c5438c4f9cdf2ced1a9ff5ef273c3166c7f05c07896773119276ff43b78", changed: 1240 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a117-a366-sticky-order-dpr1-25",
      ruling: A366_STICKY_RULING,
      cause: A116_STICKY_CAUSE,
      removalTrigger: PERMANENT,
      state: "rest",
      pixels: {
        "w412-dpr1.25-s2": { v138Size: "458x306", kitSize: "458x306", v138Sha256: "c846c69924c49dad963da05bf05b9866f3f06bc3112074658cbb449c7335e471", kitSha256: "532445fcf15c106d75b68a708488dafcb7f1e22cb53b6e502f7eea7e8c561769", changed: 709 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a447-touch-scrollbar-filters-typed-s2",
      ruling: A447_TOUCH_RULING,
      cause: A447_TOUCH_CAUSE,
      removalTrigger: PERMANENT,
      state: "filters-typed",
      pixels: {
        "w412-touch-dpr1-s2": { v138Size: "370x381", kitSize: "370x381", v138Sha256: "17ac468e59af2cf413da08a67318ea4281516b8df9b5998a763be57c7bba77ec", kitSha256: "6004f214917b77f7202d0e695f4b7e4ffa48eb0422ea20a842641d0efdb89490", changed: 980 }, // maxChannelDelta: 200
        "w412-touch-dpr1.5-s2": { v138Size: "555x572", kitSize: "555x572", v138Sha256: "d023bc01a72582c813801fda368f2bc90fada63008012ebf0444eedb371f49a0", kitSha256: "e20671e75fec8b9cf1c1c2ac6416c061ba874829b7d0b89fe9c4479409c1ba10", changed: 2206 }, // maxChannelDelta: 200
        "w412-touch-dpr2-s2": { v138Size: "740x762", kitSize: "740x762", v138Sha256: "ef1c695d76b1a655cd9146635d5cb592df7c185c389a9d1e2c1201d596513bd1", kitSha256: "07a2b78ff9f2f7294f697137e46b4ba7d28ae8f3dfb10393fa7d322f9dbb80c2", changed: 3916 }, // maxChannelDelta: 200
      },
    },
    {
      id: "a447-header-checkbox-filters-typed-s2",
      ruling: A447_CHECKBOX_RULING,
      cause: A447_CHECKBOX_CAUSE,
      removalTrigger: PERMANENT,
      state: "filters-typed",
      pixels: {
        "w412-dpr1-s2": { v138Size: "374x381", kitSize: "374x381", v138Sha256: "b71d6b5226b368da97caa8597ef63119f445957d2162ec6129ca49955283462f", kitSha256: "d1860cc80e1d782666ffed0ffcb75957907a35bfc236e7ac40b55dff62fc77ec", changed: 60 }, // maxChannelDelta: 200
      },
    },
    {
      id: "a447-check-mark-filters-typed-s2",
      ruling: A447_MARK_RULING,
      cause: A447_MARK_CAUSE,
      removalTrigger: PERMANENT,
      state: "filters-typed",
      pixels: {
        "w1024-dpr1-s2": { v138Size: "722x305", kitSize: "722x305", v138Sha256: "c33d85fee4106f7f8006bb82f6f6301a47496f586a1cf8691f2aed4a998c1715", kitSha256: "d69cac8b26e662a3982f1ff7582b48ec5eef54555baa08d948e2b5a6982e453b", changed: 20 }, // maxChannelDelta: 8
        "w1280-dpr1-s2": { v138Size: "742x305", kitSize: "742x305", v138Sha256: "cedd9e1077c5444d1ecfafdc951cfc6f3a5332cd63d6a3a6cba2f6d727ec1fa6", kitSha256: "1d5f5d9ed5ca9fa0438e86a7bca191cc03ca57e5a044371d00f85bc48394a8b7", changed: 20 }, // maxChannelDelta: 8
        "w1440-dpr1-s2": { v138Size: "742x305", kitSize: "742x305", v138Sha256: "cedd9e1077c5444d1ecfafdc951cfc6f3a5332cd63d6a3a6cba2f6d727ec1fa6", kitSha256: "1d5f5d9ed5ca9fa0438e86a7bca191cc03ca57e5a044371d00f85bc48394a8b7", changed: 20 }, // maxChannelDelta: 8
      },
    },
    {
      id: "a447-touch-scrollbar-filters-s2",
      ruling: A447_TOUCH_RULING,
      cause: A447_TOUCH_CAUSE,
      removalTrigger: PERMANENT,
      state: "filters",
      pixels: {
        "w412-touch-dpr1-s2": { v138Size: "370x381", kitSize: "370x381", v138Sha256: "cac7cdce4633879764a1489e14676e59da8a0eecf797e985e3b83ac7dc72858a", kitSha256: "5e6ae5eff53fdd88fdaca4be41bcac62629cf284236287e2ef395e4cdfbaae07", changed: 980 }, // maxChannelDelta: 200
        "w412-touch-dpr1.5-s2": { v138Size: "555x572", kitSize: "555x572", v138Sha256: "1b44bca3f70ac29e443d9e9ad3602c577263a11defd673d8b2a50b7987995386", kitSha256: "e5d9af994f2acab25aa510767589f18900997face55cd8fc03179a0d71c80cab", changed: 2206 }, // maxChannelDelta: 200
        "w412-touch-dpr2-s2": { v138Size: "740x762", kitSize: "740x762", v138Sha256: "5b94badfa33a6ee1b98b6b0bf989049613870ab1860ad77827d5457fcd8e7432", kitSha256: "fa0f360d9d2eda7cdaa77ff872e1ff4a9234085a6f21437ee9464d98eeb48944", changed: 3916 }, // maxChannelDelta: 200
      },
    },
    {
      id: "a447-header-checkbox-filters-s2",
      ruling: A447_CHECKBOX_RULING,
      cause: A447_CHECKBOX_CAUSE,
      removalTrigger: PERMANENT,
      state: "filters",
      pixels: {
        "w412-dpr1-s2": { v138Size: "374x381", kitSize: "374x381", v138Sha256: "2b00b99b37639a23a7386de117544ee40e43012f7f244ce1c420013761255cfb", kitSha256: "99bb9ab31b9d44414256536eff5f2cb9d7c14324f1f9c51dd6aa9b8b7ea7a210", changed: 60 }, // maxChannelDelta: 200
      },
    },
    {
      id: "a447-check-mark-filters-s2",
      ruling: A447_MARK_RULING,
      cause: A447_MARK_CAUSE,
      removalTrigger: PERMANENT,
      state: "filters",
      pixels: {
        "w1024-dpr1-s2": { v138Size: "722x305", kitSize: "722x305", v138Sha256: "a8ecdda515265865bcddc3a92685539d3080efa360eb8a14369780228a61152a", kitSha256: "c12acbd33ee47a5ace0066dae9cf010db469b321457627bc15e08ed94125237b", changed: 20 }, // maxChannelDelta: 8
        "w1280-dpr1-s2": { v138Size: "742x305", kitSize: "742x305", v138Sha256: "f15de5b81ca754e8d7537eed12c2d2640822c04d7b12d64cff46a3d29dc30fcc", kitSha256: "0fad3c7e09ba561d48400f31aaa8a727805304789386a9fe493d2835b7ec1360", changed: 20 }, // maxChannelDelta: 8
        "w1440-dpr1-s2": { v138Size: "742x305", kitSize: "742x305", v138Sha256: "f15de5b81ca754e8d7537eed12c2d2640822c04d7b12d64cff46a3d29dc30fcc", kitSha256: "0fad3c7e09ba561d48400f31aaa8a727805304789386a9fe493d2835b7ec1360", changed: 20 }, // maxChannelDelta: 8
      },
    },
  ],
};
