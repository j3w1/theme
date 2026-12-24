// J3Table against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Analyst A113 / A114 / A116 (A15): compares both un-hugged full-width #example .table-sample specimens from
// ComponentSample.vue ("Today's pickups" 4-row hairline table and "Weekly dispatches" 8-row zebra table) through
// parity-table.ts (rendering J3Status size="sm" in the state #cell slot). #states .hug-table (html:6168) and
// #examples .table-states (html:6123, Examples.vue:290, 240 px CSS Grid) are docs-page layout (not comparable: docs
// grid, A15; tracked in #451); empty and loading computed values are verified directly in
// packages/ui/tests/browser/tables.spec.mjs (A47.2 / A53 route).
const PERMANENT = "permanent";
const A71_RULING = "Analyst A116 #1 / A71 (2)+(3) / decision 134: J3ScrollArea hides its coarse-pointer horizontal scroll indicator at rest instead of v1.38's red rest thumb (html:5192); scrollbar-strip pixels only (bottom 4 px).";
const A71_CAUSE = "decision 134: no touch scrollbar at rest; v1.38 drew desktop scrollbars under touch emulation.";
const A117_ZEBRA_COMPOSITE_RULING = "Analyst A117 #2 / A112 composite (permanent; verified via packages/ui/tests/parity/tools/table-mask-attribution.mjs): zebra-8 w412-touch fractional DPR combines decision 134/A71 bottom scrollbar strip + A48 fractional-DPR sticky first-column zebra row-edge seams (valuesEqual and rectsEqual; DPR 1.25: 1896 scrollbar + 671 sticky zebra edge = 2567 px, 0 unassigned; DPR 1.5: 2728 scrollbar + 675 sticky zebra edge = 3403 px, 0 unassigned).";
const A117_ZEBRA_COMPOSITE_CAUSE = "A117 #2 composite: decision 134 touch scrollbar strip (1896 px at DPR 1.25, 2728 px at DPR 1.5) plus A48 fractional-DPR sticky first-column zebra row-edge seams (671 px at DPR 1.25, 675 px at DPR 1.5); mask sums match totals with 0 unassigned.";
const A116_SVG_S4_RULING = "Analyst A116 #2 (A115 class, permanent; re-check on #451 placement pass-through): J3Status failed SVG icon raster phase on static-4 at DPR 1 s2 from v1.38 div.viewport wholePixel() dy +0.34375 px offset; values and rects equal, all changed pixels inside that one SVG.";
const A116_SVG_S4_CAUSE = "A116/A115: J3Status SVG icon raster phase on static-4 at DPR 1 s2; v1.38 div.viewport sits at wholePixel() dy +0.34375 px (A15) while kit renders at a whole pixel.";
const A116_SVG_Z8_RULING = "Analyst A116 #2 (A115 class, permanent; re-check on #451 placement pass-through): J3Status queued SVG icon raster phase on zebra-8 at DPR 1 s2 from v1.38 div.viewport wholePixel() dy -0.453125 px offset; values and rects equal, all changed pixels inside that one SVG.";
const A116_SVG_Z8_CAUSE = "A116/A115: J3Status SVG icon raster phase on zebra-8 at DPR 1 s2; v1.38 div.viewport sits at wholePixel() dy -0.453125 px (A15) while kit renders at a whole pixel.";

const sample1 = "#example .table-sample:nth-of-type(1) > .j3-table-wrap";
const sample2 = "#example .table-sample:nth-of-type(2) > .j3-table-wrap";
const kit = "#parity-table";

const columns = [
  { key: "id", label: "Order" },
  { key: "city", label: "City" },
  { key: "state", label: "State" },
  { key: "boxes", label: "Boxes", numeric: true },
];

const rows = [
  { id: "R14", city: "Arequipa", boxes: 18, state: "working" },
  { id: "R15", city: "Lima", boxes: 6, state: "review" },
  { id: "R16", city: "Cusco", boxes: 25, state: "failed" },
  { id: "R17", city: "Piura", boxes: 12, state: "ok" },
  { id: "R18", city: "Tacna", boxes: 4, state: "queued" },
  { id: "R19", city: "Iquitos", boxes: 16, state: "idle" },
  { id: "R20", city: "Trujillo", boxes: 9, state: "working" },
  { id: "R21", city: "Chiclayo", boxes: 21, state: "ok" },
];

const A456_ROW_RULING = "Analyst A456 (1) (permanent): a disabled table row stays dimmed as a whole; only that row's title and amount differ, all boxes are equal.";
const A456_ROW_CAUSE = "A456: v1.38's table dims only the amount of a disabled row; ours dims the whole row once, as v1.38's list rows do (html:999, 1817).";
const A456_TEXT_RULING = "Analyst A456 (2) (A368, A82; permanent): the wrapper takes the docs text's size and line height in v1.38; no box and no pixel moves.";
const A456_TEXT_CAUSE = "A368/A82: v1.38's docs text style reaches the table's wrapper (docs page context, not component).";

export default {
  id: "j3table",
  route: "/components/j3table/",
  v138: { hash: "j3table" },
  kit: {
    fixture: "/tests/browser/parity-table.ts",
    component: "J3Table",
    props: {
      id: "parity-table",
      columns,
    },
    width: "container",
  },
  parts: {
    root: ":scope",
    table: "table",
    firstRow: "table tbody:first-of-type > tr:first-child",
    firstCell: "table tbody:first-of-type > tr:first-child > td:first-child",
  },
  states: {
    "static-4": {
      inventory: "Static rows (4 rows, hairline dividers, un-hugged #example per A113 / A114)",
      drive: "rest",
      v138: sample1,
      kit,
      props: {
        label: "Today",
        rows: rows.slice(0, 4),
      },
    },
    "zebra-8": {
      inventory: "Static rows (8 rows, zebra stripes from 6 rows, un-hugged #example per A113 / A114)",
      drive: "rest",
      v138: sample2,
      kit,
      props: {
        label: "This week",
        rows,
      },
    },
    money: {
      inventory: "Amounts drawn by the table itself, in and out, one row disabled (A450)",
      drive: "rest",
      v138Hash: "j3money",
      v138: "#examples .movement-list ~ .j3-table-wrap",
      kit,
      parts: {
        amount: "table tbody:first-of-type > tr:first-child .j3-money",
        disabledAmount: "table tbody:first-of-type > tr:nth-child(4) .j3-money",
      },
      props: {
        label: "Statement",
        columns: [
          { key: "title", label: "Entry" },
          { key: "amount", label: "Amount (USD)", numeric: true },
        ],
        rows: [
          { id: 1, title: "Loan", amount: 1800, kind: "loan" },
          { id: 2, title: "Fee", amount: 20, kind: "fee", direction: "out" },
          { id: 3, title: "Refund", amount: 80, kind: "refund", direction: "in" },
          { id: 4, title: "Unavailable", amount: 420, disabled: true },
        ],
      },
    },
  },
  allow: [
    ...[
      ["static-4", 1024],
      ["zebra-8", 1024],
      ["zebra-8", 1280],
      ["zebra-8", 1440],
    ].map(([state, width]) => ({
      id: `a54-${state}-w${width}-dpr1-5-s2-shift`,
      ruling:
        "Analyst A54 + A55.1: 1-device-pixel vertical compositor shift at DPR 1.5 scale 2 (v1.38 div.viewport shifted to align on an even step; 0 changed pixels after dy +1 shift)",
      cause:
        "At DPR 1.5 scale 2, v1.38's scroll container shifts by a fractional CSS offset to align on an even step, rasterising the whole table 1 device pixel lower than the unshifted kit crop; every value, rect, and shifted overlap pixel matches (0 changed).",
      removalTrigger: PERMANENT,
      state,
      width,
      dpr: 1.5,
      scale: 2,
      touch: false,
      shift: { dx: 0, dy: 1 },
    })),
    {
      id: "a116-a71-static-4-touch-scrollbar-s2",
      ruling: A71_RULING,
      cause: A71_CAUSE,
      removalTrigger: PERMANENT,
      state: "static-4",
      pixels: {
        "w412-touch-dpr1-s2": { v138Size: "396x251", kitSize: "396x251", v138Sha256: "96706f5b27392661dc8d687f66393141b49a4831fe9d1631043d400edd2bb7c3", kitSha256: "c7fe1de3c0d7576a0d16bd97997222aed84b42c7cd51ccde9d14073730dfed8b", changed: 1212 }, // maxChannelDelta: 200
        "w412-touch-dpr1.25-s2": { v138Size: "495x314", kitSize: "495x314", v138Sha256: "2cbddda22ea991ccbf324415fc70f61d9d3ede3b7f1cb094885dc8e81ef7d1fb", kitSha256: "6e0c45247781e2328a8b8f7a3047ac7583d4e12c7b6c46c01e0354f5fe8d8d0d", changed: 2275 }, // maxChannelDelta: 200
        "w412-touch-dpr1.5-s2": { v138Size: "594x377", kitSize: "594x377", v138Sha256: "9873a0d1e6ce1f12207b867788a2c4d917c66b1537e18fe7a4877a060cf97720", kitSha256: "1ce9a0eddcbf8c67ba4a51d561a55f74b7f09f6d7a91636381495f5fd94478e3", changed: 3183 }, // maxChannelDelta: 200
        "w412-touch-dpr2-s2": { v138Size: "792x502", kitSize: "792x502", v138Sha256: "45af081aa9359ce37da6b772b2c7c2295cf4fdc4e557045895985d8a10ae7fe9", kitSha256: "276ec59fc6cbe365cd5090fc4dc23999b784fdf64f1cf25ecfae8f9b395fa36c", changed: 4844 }, // maxChannelDelta: 200
      },
    },
    {
      id: "a116-a71-zebra-8-touch-scrollbar-s2",
      ruling: A71_RULING,
      cause: A71_CAUSE,
      removalTrigger: PERMANENT,
      state: "zebra-8",
      pixels: {
        "w412-touch-dpr1-s2": { v138Size: "396x437", kitSize: "396x437", v138Sha256: "20a22833b6e5b1f8b50140b79ef005f55866ca3f5543c43b0e85f7a44a652f13", kitSha256: "9fc656c604fb40faa16d6c2577919b50d12fbacd46218cd76a9be4a51c018303", changed: 1301 }, // maxChannelDelta: 200
        "w412-touch-dpr2-s2": { v138Size: "792x874", kitSize: "792x874", v138Sha256: "57ff991364f6131158783d013c99df7e5e6c38e91a0439fcb11a142e8d602bde", kitSha256: "89fc972c1d60c551b5339159f3b3e7e667885d21473f8f96de70d0f177cf161f", changed: 5200 }, // maxChannelDelta: 200
      },
    },
    {
      id: "a117-a112-zebra-8-touch-composite-s2",
      ruling: A117_ZEBRA_COMPOSITE_RULING,
      cause: A117_ZEBRA_COMPOSITE_CAUSE,
      removalTrigger: PERMANENT,
      state: "zebra-8",
      pixels: {
        "w412-touch-dpr1.25-s2": { v138Size: "495x546", kitSize: "495x546", v138Sha256: "f6ef924696ccb86cd702b0ec58562234d2f4978f7cf30beda63486c10647d602", kitSha256: "1746d52d27d9551eab0f98f1a06777d9b7736b86aaa5b2b0b8b52c97f14e7329", changed: 2567 }, // maxChannelDelta: 200 (1896 scrollbar + 671 sticky zebra edge = 2567)
        "w412-touch-dpr1.5-s2": { v138Size: "594x656", kitSize: "594x656", v138Sha256: "7cd3e267b0a423da761cacb97667bb21ffafb7975320cd9b6ef906ecf8119367", kitSha256: "4210265f8e24c80338841eb600e421743d8fe4c70798e15a2389d70aff5e2b9d", changed: 3403 }, // maxChannelDelta: 200 (2728 scrollbar + 675 sticky zebra edge = 3403)
      },
    },
    {
      id: "a116-a115-static-4-status-svg-dpr1-s2",
      ruling: A116_SVG_S4_RULING,
      cause: A116_SVG_S4_CAUSE,
      removalTrigger: PERMANENT,
      state: "static-4",
      pixels: {
        "w1024-dpr1-s2": { v138Size: "748x239", kitSize: "748x239", v138Sha256: "18d2d04ffd09f787f3d1dcdc84e603a56216c63c3516a0dde6772c6468ce7e1b", kitSha256: "61a60d3044a492a04ce7056b6abecbc97e251ba91139038b02bce87b14ee6688", changed: 43 }, // maxChannelDelta: 14
        "w1280-dpr1-s2": { v138Size: "768x239", kitSize: "768x239", v138Sha256: "6234a3c17a8c2e4c6f7662abcfa16eb7755277ba0b6115d85d9592596c636e98", kitSha256: "f6a4de0715c0c845c4d39d9a3dd06a78dc62eaf6fef1f9146dbf08509201e888", changed: 46 }, // maxChannelDelta: 14
        "w1440-dpr1-s2": { v138Size: "768x239", kitSize: "768x239", v138Sha256: "6234a3c17a8c2e4c6f7662abcfa16eb7755277ba0b6115d85d9592596c636e98", kitSha256: "f6a4de0715c0c845c4d39d9a3dd06a78dc62eaf6fef1f9146dbf08509201e888", changed: 46 }, // maxChannelDelta: 14
      },
    },
    {
      id: "a116-a115-zebra-8-status-svg-dpr1-s2",
      ruling: A116_SVG_Z8_RULING,
      cause: A116_SVG_Z8_CAUSE,
      removalTrigger: PERMANENT,
      state: "zebra-8",
      pixels: {
        "w1024-dpr1-s2": { v138Size: "748x425", kitSize: "748x425", v138Sha256: "7fe9b9b0cf5e18dc346a1dd99219683f19cfd8a26059a5da07f85280b8de37f9", kitSha256: "4977728aeb2643dbc455fa5fd8f531f8116587a45a8c006fe8f722cede253a60", changed: 18 }, // maxChannelDelta: 17
        "w1280-dpr1-s2": { v138Size: "768x425", kitSize: "768x425", v138Sha256: "92cacf72315add9e8858f211b495f5b77efcf686d5554411faab5cb42253aee5", kitSha256: "2d9fcfb1a17f374afdf9978ca9bd991230fb632fd1dec05febec1eee376cef8b", changed: 18 }, // maxChannelDelta: 17
        "w1440-dpr1-s2": { v138Size: "768x425", kitSize: "768x425", v138Sha256: "92cacf72315add9e8858f211b495f5b77efcf686d5554411faab5cb42253aee5", kitSha256: "2d9fcfb1a17f374afdf9978ca9bd991230fb632fd1dec05febec1eee376cef8b", changed: 18 }, // maxChannelDelta: 17
      },
    },
    { id: "a456-money-disabled-opacity", ruling: A456_ROW_RULING, cause: A456_ROW_CAUSE, removalTrigger: PERMANENT, state: "money", part: "disabledAmount", property: "opacity", v138: "0.38", kit: "1" },
    ...[
      [0.8, "10.4px", "9.2px", "16.64px", "13.8px"], [1, "13px", "11.5px", "20.8px", "17.25px"], [1.15, "14.95px", "13.225px", "23.92px", "19.8375px"],
      [1.3, "16.9px", "14.95px", "27.04px", "22.425px"], [2, "26px", "23px", "41.6px", "34.5px"],
    ].flatMap(([scale, v138Size, kitSize, v138Leading, kitLeading]) => [["font-size", v138Size, kitSize], ["line-height", v138Leading, kitLeading]].map(([property, v138Value, kitValue]) => ({
      id: `a456-money-root-${property}-s${String(scale).replace(".", "-")}`,
      ruling: A456_TEXT_RULING, cause: A456_TEXT_CAUSE, removalTrigger: PERMANENT, state: "money", scale, part: "root", property, v138: v138Value, kit: kitValue,
    }))),
  ],
};
