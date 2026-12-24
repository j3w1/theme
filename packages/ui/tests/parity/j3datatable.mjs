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

const A460_RULING = "Analyst A460 (A246, A65; permanent): only the letters of the two text buttons beside the selection count sit one device pixel apart at text 1.15 and 1.3; with v1.38's line height on both buttons those captures match (hosted run 51622049594).";
const A460_CAUSE = "A460: v1.38's ghost buttons inherit the body line height (18 px at scale 1); J3Button tertiary has its own (22 px). The buttons stay 24 px tall.";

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
    ...["filters-typed", "filters"].flatMap((state) => ["bulkButton", "clearSelection"].flatMap((part) => [
      [0.8, "14.4px", "17.6px"], [1, "18px", "22px"], [1.15, "20.7px", "25.3px"], [1.3, "23.4px", "28.6px"], [2, "36px", "44px"],
    ].map(([scale, v138Value, kitValue]) => ({
      id: `a460-${state}-${part === "bulkButton" ? "bulk-button" : "clear-selection"}-line-height-s${String(scale).replace(".", "-")}`,
      ruling: A460_RULING, cause: A460_CAUSE, removalTrigger: PERMANENT, state, scale, part, property: "line-height", v138: v138Value, kit: kitValue,
    })))),
    {
      id: "a460-button-text-filters-typed",
      ruling: A460_RULING,
      cause: A460_CAUSE,
      removalTrigger: PERMANENT,
      state: "filters-typed",
      pixels: {
        "w1024-dpr1-s1.3": { v138Size: "722x258", kitSize: "722x258", v138Sha256: "61b7f73fcba9707b2eab86714ce74ba7241b4cddb9708c2de10b9579e491d78a", kitSha256: "eb46b90dadf28a31e5189645fddb24cda85bdc5ec720d210d4a45bc9b4e1196e", changed: 1081 }, // maxChannelDelta: 233
        "w1024-dpr1.5-s1.3": { v138Size: "1083x387", kitSize: "1083x387", v138Sha256: "5c2108932fd474c38367c936d5e9f3e9c840c47694be6ab44336a6ed157f106b", kitSha256: "bf16c59799f16f3918d650e039a52e8946fbacfe739fff53875a9ea28e4eab4e", changed: 2437 }, // maxChannelDelta: 233
        "w1024-dpr2-s1.3": { v138Size: "1444x516", kitSize: "1444x516", v138Sha256: "6647582fb0ddc491202ec06b1ade9745f64427f350e2dbc1ac776bba90a5c0e6", kitSha256: "9fa9cb7d4c06e8da82f7f60c1edb28135ee5a08f4d5635688e62285ada0244a0", changed: 3513 }, // maxChannelDelta: 233
        "w1280-dpr1-s1.3": { v138Size: "742x258", kitSize: "742x258", v138Sha256: "0b24393a2728d8c24d607c9663c407768e9e72e0f12af51399e85197e82b032c", kitSha256: "986a7213efff05dde3e076243fd060c7fc1ac766eb6275de9ea01597e3afc593", changed: 1081 }, // maxChannelDelta: 233
        "w1280-dpr1.5-s1.3": { v138Size: "1113x387", kitSize: "1113x387", v138Sha256: "7db0321e268d09152767380fd5922aa2a0423ea5b1305f41f36acfd765ca08cd", kitSha256: "4a30eb6a7ebe7253d8d5cc35c82307c9e26558ffe4a475494a194f3d104fedb8", changed: 2437 }, // maxChannelDelta: 233
        "w1280-dpr2-s1.3": { v138Size: "1484x516", kitSize: "1484x516", v138Sha256: "4c4ea3199a0cf83f3ffec6367b2f4ccd1ab00b73bd6dd9d0ae1a750f00fcae7f", kitSha256: "7c0baa68f0ffcc0fc4eb638c4b9cb7d96c3c719e76a4653f87fa7e431251322e", changed: 3513 }, // maxChannelDelta: 233
        "w1440-dpr1-s1.3": { v138Size: "742x258", kitSize: "742x258", v138Sha256: "6e56d6a93f46552e17791925a221f7206ce0ce5b56f9dd47dee45fa2a623b308", kitSha256: "1f1c120e3254e39800202c48ef33ef83be920abb184f867ebb545e44c019f4c0", changed: 1081 }, // maxChannelDelta: 233
        "w1440-dpr1.5-s1.3": { v138Size: "1113x387", kitSize: "1113x387", v138Sha256: "e56775e8dcad24c0eaa0b4c7aae3ef0a4ae4259a59ad96b93fff90b8e4e6495a", kitSha256: "e280738fef4a90bb2f2d4ccaffcb5b51498abf39e38cd2ea9608952a89956bbb", changed: 2437 }, // maxChannelDelta: 233
        "w1440-dpr2-s1.3": { v138Size: "1484x516", kitSize: "1484x516", v138Sha256: "ad513525869fc9a5d5bc1520b76fa4a7a9477dd379ded073e8c7b351775ec82c", kitSha256: "33ac875561bb83b6b881fee434805d67cac6da57be12765e16d86139df107753", changed: 3513 }, // maxChannelDelta: 233
        "w412-dpr1-s1.3": { v138Size: "374x290", kitSize: "374x290", v138Sha256: "9a10077829efdf83890606b1f4dfc807b43fe418fec9439f8139894a9089c253", kitSha256: "555bc0b1f794a18181c9f5f7ace6f6d047cb3fd8d9207f257d4018a442a7471b", changed: 1081 }, // maxChannelDelta: 233
        "w412-dpr1.5-s1.3": { v138Size: "561x435", kitSize: "561x435", v138Sha256: "60fd66d2d8002aa57c09844bc55d092ad2e04ba5e12d51504134eeb818d24dae", kitSha256: "44ad46c59d69d2673fa5770229f91fa42c74795a2431e7c229d2797589cbd322", changed: 2437 }, // maxChannelDelta: 233
        "w412-touch-dpr2-s1.15": { v138Size: "740x570", kitSize: "740x570", v138Sha256: "a9e9ddd8d57c17b0d82500659519693c120b7339220504648c08d7ce28202385", kitSha256: "8174fdd0379578446e87f0f9f6625a4049045e3d9f9b18afe5d9024781d98708", changed: 3004 }, // maxChannelDelta: 233
        "w412-touch-dpr2-s1.3": { v138Size: "740x576", kitSize: "740x576", v138Sha256: "fc17ded36424c282a21896fd27809dcbf3a549cfcb2b91df956f0d73b345030d", kitSha256: "724814ecac784b1a0515d949256a567ff501c32c4dc36a2826f47d912ba8e052", changed: 3513 }, // maxChannelDelta: 233
      },
    },
    {
      id: "a460-button-text-filters-typed-switch",
      ruling: A460_RULING,
      cause: `${A460_CAUSE} 5 px at the switch track, A48.`,
      removalTrigger: PERMANENT,
      state: "filters-typed",
      pixels: {
        "w412-touch-dpr1-s1.15": { v138Size: "370x285", kitSize: "370x285", v138Sha256: "0753d94d89a5ac428b8f0387e0a4088d4a8e50c09173a99d7f36be121a931a12", kitSha256: "461f57f113404ed83d5e7669939d290b0f55cf524c1dd9c14065c2ed968fd902", changed: 994 }, // maxChannelDelta: 233
      },
    },
    {
      id: "a460-button-text-filters",
      ruling: A460_RULING,
      cause: A460_CAUSE,
      removalTrigger: PERMANENT,
      state: "filters",
      pixels: {
        "w1024-dpr1-s1.3": { v138Size: "722x258", kitSize: "722x258", v138Sha256: "1fcbff28754b78b9b501257ce0d806ac19385e0d4cc62f98c6249254120fe3dd", kitSha256: "63de153da9159c07eb622d66c6d0c516f761e9acc8359f06364898a13eae22f2", changed: 1081 }, // maxChannelDelta: 233
        "w1024-dpr1.5-s1.3": { v138Size: "1083x387", kitSize: "1083x387", v138Sha256: "0a1fafe78c90db02ae4d9594cb6861d8fc92da01dbe632d699b8bd9707a60ef2", kitSha256: "e7bc3c305405053f2c98bc061a7a1a8efe6943ab251f4e9ee6b0e7700c2e4fb8", changed: 2437 }, // maxChannelDelta: 233
        "w1024-dpr2-s1.3": { v138Size: "1444x516", kitSize: "1444x516", v138Sha256: "6a709b31ce7766546749a90a15ad1b202e9df129c77e92c5becfddd2f835b7fa", kitSha256: "3cbd85b704f7b7d325080993e34a157a1f7d7deadbc96108eaa68f340dfa43a5", changed: 3513 }, // maxChannelDelta: 233
        "w1280-dpr1-s1.3": { v138Size: "742x258", kitSize: "742x258", v138Sha256: "10c643e0962cb903ab47fca4f60800c4f7903d7ab1b20678e79cebb66c4ff37d", kitSha256: "9745a9e94c3e118e64c5a297657f82bbba1dd80e61c7ae2ae7287c48d662186e", changed: 1081 }, // maxChannelDelta: 233
        "w1280-dpr1.5-s1.3": { v138Size: "1113x387", kitSize: "1113x387", v138Sha256: "ad2428b5d955a0fafb0935ae3fa2512509b43a97086f80798b5bbc8155f48d1e", kitSha256: "4859616d24a96debd86cc62bbf2807a4bce504157acf59a754b9e693eb5883cc", changed: 2437 }, // maxChannelDelta: 233
        "w1280-dpr2-s1.3": { v138Size: "1484x516", kitSize: "1484x516", v138Sha256: "fe3f7ee1eb8c251fbf5ae1fb96639225d44821739b2d9c41bc5d23272c54a9b1", kitSha256: "a60590f73c864404a7234d3c7cd74bb934fbb4ffb158c1a136b24e0a69928e6f", changed: 3513 }, // maxChannelDelta: 233
        "w1440-dpr1-s1.3": { v138Size: "742x258", kitSize: "742x258", v138Sha256: "10c643e0962cb903ab47fca4f60800c4f7903d7ab1b20678e79cebb66c4ff37d", kitSha256: "9745a9e94c3e118e64c5a297657f82bbba1dd80e61c7ae2ae7287c48d662186e", changed: 1081 }, // maxChannelDelta: 233
        "w1440-dpr1.5-s1.3": { v138Size: "1113x387", kitSize: "1113x387", v138Sha256: "0929f86985670383190acb7647669e1d9243088f5fc98a50c8c6e29755ad2685", kitSha256: "65f66a2ada96000d7f444cdef6508bfb457e9e4ab2f34e879a00ddc1b4f6e637", changed: 2437 }, // maxChannelDelta: 233
        "w1440-dpr2-s1.3": { v138Size: "1484x516", kitSize: "1484x516", v138Sha256: "a24a5041b458e80dfb3c4bbf2e54ce686effdd2193e49926001e7717c7182584", kitSha256: "1bb6c0cd9624ec4aae0956c863a17ce60767d6378c2b7478d3f29dbf99ae0cda", changed: 3513 }, // maxChannelDelta: 233
        "w412-dpr1-s1.3": { v138Size: "374x290", kitSize: "374x290", v138Sha256: "6c0c01ad8ad88b8806ebb0478bc1d188e30dba0cdf398a181c4f1a80bfc85021", kitSha256: "4e907af7decebdf727aa3e9c7d4af4deec71ba3baf0e0336a4715a46dbc49480", changed: 1081 }, // maxChannelDelta: 233
        "w412-dpr1.5-s1.3": { v138Size: "561x435", kitSize: "561x435", v138Sha256: "8a35ae3908b24bc591f5eb33c657d640afd0fa195ff691ef5d377ead0ae7b44f", kitSha256: "3d90ae562528452d3f63d6b5c304271c6343f40ecf68c3c9dd4df8e13dcd799b", changed: 2437 }, // maxChannelDelta: 233
        "w412-touch-dpr2-s1.15": { v138Size: "740x570", kitSize: "740x570", v138Sha256: "6516fe83b315271c8824861b07879fdf8a503bd94ddc8567f69595d12d717a60", kitSha256: "901288584dd1ae50f09acc98e186ec6d0675c276c8bae1f1a587d9d6f8890c3a", changed: 3004 }, // maxChannelDelta: 233
        "w412-touch-dpr2-s1.3": { v138Size: "740x576", kitSize: "740x576", v138Sha256: "58b65575bc3508e8d1f48c954e89886949e954508348bfab4687448a090c34a8", kitSha256: "50ff47d60083baa645b4eac5a267bf0f5cce1d040c5c061fa824c43007ed4107", changed: 3513 }, // maxChannelDelta: 233
      },
    },
    {
      id: "a460-button-text-filters-switch",
      ruling: A460_RULING,
      cause: `${A460_CAUSE} 5 px at the switch track, A48.`,
      removalTrigger: PERMANENT,
      state: "filters",
      pixels: {
        "w412-touch-dpr1-s1.15": { v138Size: "370x285", kitSize: "370x285", v138Sha256: "faa1fc03e3f5b825c6401a7b80dce4ea6b3e330bf2730d629e59c8c2c01cbf29", kitSha256: "050200bf4101fafcbfba8b8314e8e99bb18ea17efa8538a59d4764c02f6be093", changed: 994 }, // maxChannelDelta: 233
      },
    },
  ],
};
