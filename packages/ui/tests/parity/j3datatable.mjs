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
// one. Its table is captured without the toolbar and the pager. v1.38 starts with "tab" typed in, so the empty text
// filter is reached by pressing its clear button.
const filterTable = "#example .j3-data-table > .j3-table-wrap";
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
};

export default {
  id: "j3datatable",
  route: "/components/j3datatable/",
  v138: { hash: "j3datatable" },
  kit: {
    fixture: "/tests/browser/parity.ts",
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
      parts: { switchTrack: 'button[role="switch"] > span:first-child' },
    },
    "filters-typed": {
      inventory: "Inline filter row, text typed in (A434)",
      drive: "rest",
      v138: filterTable,
      kit: `${kit} > .j3-table-wrap`,
      parts: { ...FILTER_PARTS, clearFilter: "table thead > tr:nth-child(2) :is(.input-box > .btn, .j3-text-field-clear)" },
      props: { ...filterProps, filters: { id: "tab", group: "" } },
    },
    filters: {
      inventory: "Inline filter row, no text (A434)",
      drive: "rest",
      v138: filterTable,
      v138Open: { trigger: "#example .j3-filters .input-box > .btn.icon-only", whenHidden: false },
      kit: `${kit} > .j3-table-wrap`,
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
  ],
};
