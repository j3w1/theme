// J3SheetViewer against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C5 row 8: Multi-sheet workbook, Loading, Error in #states.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-sheet-viewer`;

const sheets = [
  {
    name: "Container Goods",
    columns: ["SKU", "Description", "Supplier", "Cartons", "Unit (CNY)", "Total (CNY)", "Status"],
    rows: [
      ["NP-101", "Ceramic mug set 350 ml", "Tallowbox Packaging Co", 14, 420, 5880, "Confirmed"],
      ["NP-102", "Display tray matte black", "Tallowbox Packaging Co", 10, 615, 6150, "Confirmed"],
      ["NP-104", "Shelf bracket steel pair", "Larkspur Port Clearing", 18, 310.5, 5589, "Confirmed"],
      ["NP-108", "Thermal label roll 40 × 20", "North Pier Logistics", 24, 88, 2112, "Confirmed"],
      ["NP-112", "Reinforced export carton", "Tallowbox Packaging Co", 42, 46, 1932, "Checking"],
      ["NP-115", "Moisture silica pack 500 g", "Larkspur Port Clearing", 12, 64, 768, "Confirmed"],
      ["TOTAL", "All 6 line items", "Case HL-2026-14", 120, "—", 22431, "Ready"],
    ],
  },
  {
    name: "FX Splits",
    columns: ["Wire", "Date", "Sent (USD)", "Rate", "Received (CNY)", "Fee (USD)", "Match"],
    rows: [
      ["W12", "Dec 14", 18400, 7.2485, 133372.4, 0, "Matched · R12"],
      ["W14", "Dec 13", 4320.5, 7.241, 31284.74, 25, "Partial · R14"],
      ["W15", "Dec 14", 9200, 7.2485, 66686.2, 0, "Awaiting"],
    ],
  },
];

// PINS START: exact differences, generated from a hosted report
const A35_2 = {
  ruling: "A35.2 (A195, decision 287): the error group is centred with its glyph above the text; v1.38's centring rule targets .j3-error but the mockup renders .j3-notice.error, so it misses",
  cause: "v1.38's error misses its own centring rule and stays a row; the kit's centred group has another height (A35.2).",
  removalTrigger: "permanent",
};
const A5 = {
  ruling: "A5 (A195, A202): copy icons use the light heading colour",
  cause: "v1.38 draws the toolbar's copy icons rose; the kit's copy icons are light everywhere (A5).",
  removalTrigger: "permanent",
};
const A202 = {
  ruling: "A202: the row-number column stays 38 px",
  cause: "A202: v1.38's docs rule (html:4426) cancels the 38 px row-number width",
  removalTrigger: "permanent",
};
const A202_GAP = {
  ruling: "A202: the touch gap cover beside the sticky column, value only",
  cause: "The kit covers the gap beside the sticky column on touch with a shadow in the row's own colour; no pixel changes.",
  removalTrigger: "permanent",
};
const A216 = {
  ruling: "A216: the last text column keeps its own width",
  cause: "A216: v1.38's 10ch minimum for the last text column (html:3663) reaches the sheet only through .j3-prose",
  removalTrigger: "permanent",
};
const MISSING_SHORTCUTS = {
  ruling: "A195, A202, A226 (#581): v1.38's toolbar has a \"?\" button that opens the shortcuts sheet; the kit gets it with J3ShortcutsDialog (#394)",
  cause: "The \"?\" is missing until #581, so the toolbar's other buttons sit elsewhere or wrap.",
  removalTrigger: 581,
};
// PINS END

export default {
  id: "j3sheetviewer",
  route: "/components/j3sheetviewer/",
  v138: { hash: "j3sheetviewer" },
  kit: {
    fixture: "/tests/browser/parity-sheet-viewer.ts",
    component: "J3SheetViewer",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
  },
  states: {
    "multi-sheet-workbook": {
      inventory: "Multi-sheet workbook",
      drive: "rest",
      v138: unit(1),
      v138Remeasure: ".sv-scroll > .viewport",
      kit: "#pf-sheet-viewer",
      parts: {
        bar: ".dv-bar, .j3-sheet-viewer-bar",
        "copy-selection-icon": ":is(.dv-bar button[aria-label='Copy selection'], .j3-sheet-viewer-bar button[aria-label='Copy selection']) svg",
        "copy-sheet-icon": ":is(.dv-bar button[aria-label='Copy sheet'], .j3-sheet-viewer-bar button[aria-label='Copy sheet']) svg",
        help: ":is(.dv-bar, .j3-sheet-viewer-bar) button[aria-label='Keyboard shortcuts']",
        screen: ".dv-bar > .dv-group:nth-child(2) > :last-child, .j3-sheet-viewer-full",
        table: "table",
        corner: "thead th:first-child",
        heading: "thead th:nth-child(3)",
        "number-heading": "thead th:nth-child(5)",
        row: "tbody tr:nth-child(2)",
        "row-number": "tbody tr:nth-child(2) th",
        "first-column": "tbody tr:nth-child(2) td:nth-child(2)",
        cell: "tbody tr:nth-child(2) td:nth-child(3)",
        number: "tbody tr:nth-child(2) td:nth-child(5)",
      },
      props: { title: "December container goods workbook.xlsx", sheets },
    },
    loading: {
      inventory: "Loading",
      drive: "rest",
      v138: unit(2),
      kit: "#pf-sheet-viewer",
      props: { loading: true },
    },
    error: {
      inventory: "Error",
      drive: "rest",
      v138: unit(3),
      kit: "#pf-sheet-viewer",
      props: { error: "Spreadsheet preview failed." },
    },
  },
  allow: [
    { id: "a35-2-error-root-height-w412-s0-8", ...A35_2, state: "error", width: 412, scale: 0.8, part: "root", property: "height", v138: 92.40625, kit: 116.40625 },
    { id: "a35-2-error-root-height-w412-s1", ...A35_2, state: "error", width: 412, scale: 1, part: "root", property: "height", v138: 100, kit: 124 },
    { id: "a35-2-error-root-height-w412-s1-15", ...A35_2, state: "error", width: 412, scale: 1.15, part: "root", property: "height", v138: 105.703125, kit: 129.703125 },
    { id: "a35-2-error-root-height-w412-s1-3", ...A35_2, state: "error", width: 412, scale: 1.3, part: "root", property: "height", v138: 111.40625, kit: 135.40625 },
    { id: "a35-2-error-root-height-w412-s2", ...A35_2, state: "error", width: 412, scale: 2, part: "root", property: "height", v138: 214, kit: 198 },
    { id: "a35-2-error-root-height-w1024-s0-8", ...A35_2, state: "error", width: 1024, scale: 0.8, part: "root", property: "height", v138: 92.40625, kit: 116.40625 },
    { id: "a35-2-error-root-height-w1024-s1", ...A35_2, state: "error", width: 1024, scale: 1, part: "root", property: "height", v138: 100, kit: 124 },
    { id: "a35-2-error-root-height-w1024-s1-15", ...A35_2, state: "error", width: 1024, scale: 1.15, part: "root", property: "height", v138: 105.703125, kit: 129.703125 },
    { id: "a35-2-error-root-height-w1024-s1-3", ...A35_2, state: "error", width: 1024, scale: 1.3, part: "root", property: "height", v138: 111.40625, kit: 135.40625 },
    { id: "a35-2-error-root-height-w1024-s2", ...A35_2, state: "error", width: 1024, scale: 2, part: "root", property: "height", v138: 138, kit: 162 },
    { id: "a35-2-error-root-height-w1280-s0-8", ...A35_2, state: "error", width: 1280, scale: 0.8, part: "root", property: "height", v138: 92.40625, kit: 116.40625 },
    { id: "a35-2-error-root-height-w1280-s1", ...A35_2, state: "error", width: 1280, scale: 1, part: "root", property: "height", v138: 100, kit: 124 },
    { id: "a35-2-error-root-height-w1280-s1-15", ...A35_2, state: "error", width: 1280, scale: 1.15, part: "root", property: "height", v138: 105.703125, kit: 129.703125 },
    { id: "a35-2-error-root-height-w1280-s1-3", ...A35_2, state: "error", width: 1280, scale: 1.3, part: "root", property: "height", v138: 111.40625, kit: 135.40625 },
    { id: "a35-2-error-root-height-w1280-s2", ...A35_2, state: "error", width: 1280, scale: 2, part: "root", property: "height", v138: 138, kit: 162 },
    { id: "a35-2-error-root-height-w1440-s0-8", ...A35_2, state: "error", width: 1440, scale: 0.8, part: "root", property: "height", v138: 92.40625, kit: 116.40625 },
    { id: "a35-2-error-root-height-w1440-s1", ...A35_2, state: "error", width: 1440, scale: 1, part: "root", property: "height", v138: 100, kit: 124 },
    { id: "a35-2-error-root-height-w1440-s1-15", ...A35_2, state: "error", width: 1440, scale: 1.15, part: "root", property: "height", v138: 105.703125, kit: 129.703125 },
    { id: "a35-2-error-root-height-w1440-s1-3", ...A35_2, state: "error", width: 1440, scale: 1.3, part: "root", property: "height", v138: 111.40625, kit: 135.40625 },
    { id: "a35-2-error-root-height-w1440-s2", ...A35_2, state: "error", width: 1440, scale: 2, part: "root", property: "height", v138: 138, kit: 162 },
    { id: "a202-multi-sheet-workbook-cell-width-w1024-s0-8", ...A202, state: "multi-sheet-workbook", width: 1024, scale: 0.8, part: "cell", property: "width", v138: 181.78125, kit: 182.59375 },
    { id: "a202-multi-sheet-workbook-cell-width-w1280-s0-8", ...A202, state: "multi-sheet-workbook", width: 1280, scale: 0.8, part: "cell", property: "width", v138: 186.71875, kit: 187.8125 },
    { id: "a202-multi-sheet-workbook-cell-width-w1440-s0-8", ...A202, state: "multi-sheet-workbook", width: 1440, scale: 0.8, part: "cell", property: "width", v138: 186.71875, kit: 187.8125 },
    { id: "a202-multi-sheet-workbook-corner-width-w1024-s0-8", ...A202, state: "multi-sheet-workbook", width: 1024, scale: 0.8, part: "corner", property: "width", v138: 41.109375, kit: 38 },
    { id: "a202-multi-sheet-workbook-corner-width-w1280-s0-8", ...A202, state: "multi-sheet-workbook", width: 1280, scale: 0.8, part: "corner", property: "width", v138: 42.234375, kit: 38 },
    { id: "a202-multi-sheet-workbook-corner-width-w1440-s0-8", ...A202, state: "multi-sheet-workbook", width: 1440, scale: 0.8, part: "corner", property: "width", v138: 42.234375, kit: 38 },
    { id: "a202-multi-sheet-workbook-first-column-width-w1024-s0-8", ...A202, state: "multi-sheet-workbook", width: 1024, scale: 0.8, part: "first-column", property: "width", v138: 51.9375, kit: 52.171875 },
    { id: "a202-multi-sheet-workbook-first-column-width-w1280-s0-8", ...A202, state: "multi-sheet-workbook", width: 1280, scale: 0.8, part: "first-column", property: "width", v138: 53.34375, kit: 53.65625 },
    { id: "a202-multi-sheet-workbook-first-column-width-w1440-s0-8", ...A202, state: "multi-sheet-workbook", width: 1440, scale: 0.8, part: "first-column", property: "width", v138: 53.34375, kit: 53.65625 },
    { id: "a202-multi-sheet-workbook-heading-width-w1024-s0-8", ...A202, state: "multi-sheet-workbook", width: 1024, scale: 0.8, part: "heading", property: "width", v138: 181.78125, kit: 182.59375 },
    { id: "a202-multi-sheet-workbook-heading-width-w1280-s0-8", ...A202, state: "multi-sheet-workbook", width: 1280, scale: 0.8, part: "heading", property: "width", v138: 186.71875, kit: 187.8125 },
    { id: "a202-multi-sheet-workbook-heading-width-w1440-s0-8", ...A202, state: "multi-sheet-workbook", width: 1440, scale: 0.8, part: "heading", property: "width", v138: 186.71875, kit: 187.8125 },
    { id: "a202-multi-sheet-workbook-number-width-w1024-s0-8", ...A202, state: "multi-sheet-workbook", width: 1024, scale: 0.8, part: "number", property: "width", v138: 66, kit: 66.296875 },
    { id: "a202-multi-sheet-workbook-number-width-w1280-s0-8", ...A202, state: "multi-sheet-workbook", width: 1280, scale: 0.8, part: "number", property: "width", v138: 67.796875, kit: 68.1875 },
    { id: "a202-multi-sheet-workbook-number-width-w1440-s0-8", ...A202, state: "multi-sheet-workbook", width: 1440, scale: 0.8, part: "number", property: "width", v138: 67.796875, kit: 68.1875 },
    { id: "a202-multi-sheet-workbook-number-heading-width-w1024-s0-8", ...A202, state: "multi-sheet-workbook", width: 1024, scale: 0.8, part: "number-heading", property: "width", v138: 66, kit: 66.296875 },
    { id: "a202-multi-sheet-workbook-number-heading-width-w1280-s0-8", ...A202, state: "multi-sheet-workbook", width: 1280, scale: 0.8, part: "number-heading", property: "width", v138: 67.796875, kit: 68.1875 },
    { id: "a202-multi-sheet-workbook-number-heading-width-w1440-s0-8", ...A202, state: "multi-sheet-workbook", width: 1440, scale: 0.8, part: "number-heading", property: "width", v138: 67.796875, kit: 68.1875 },
    { id: "a202-multi-sheet-workbook-row-number-width-w1024-s0-8", ...A202, state: "multi-sheet-workbook", width: 1024, scale: 0.8, part: "row-number", property: "width", v138: 41.109375, kit: 38 },
    { id: "a202-multi-sheet-workbook-row-number-width-w1280-s0-8", ...A202, state: "multi-sheet-workbook", width: 1280, scale: 0.8, part: "row-number", property: "width", v138: 42.234375, kit: 38 },
    { id: "a202-multi-sheet-workbook-row-number-width-w1440-s0-8", ...A202, state: "multi-sheet-workbook", width: 1440, scale: 0.8, part: "row-number", property: "width", v138: 42.234375, kit: 38 },
    { id: "a202-gap-multi-sheet-workbook-first-column-box-shadow-w412-ttrue-s0-8", ...A202_GAP, state: "multi-sheet-workbook", width: 412, touch: true, scale: 0.8, part: "first-column", property: "box-shadow", v138: "none", kit: "rgb(13, 7, 7) -6px 0px 0px 0px" },
    { id: "a202-gap-multi-sheet-workbook-first-column-box-shadow-w412-ttrue-s1", ...A202_GAP, state: "multi-sheet-workbook", width: 412, touch: true, scale: 1, part: "first-column", property: "box-shadow", v138: "none", kit: "rgb(13, 7, 7) -6px 0px 0px 0px" },
    { id: "a202-gap-multi-sheet-workbook-first-column-box-shadow-w412-ttrue-s1-15", ...A202_GAP, state: "multi-sheet-workbook", width: 412, touch: true, scale: 1.15, part: "first-column", property: "box-shadow", v138: "none", kit: "rgb(13, 7, 7) -6px 0px 0px 0px" },
    { id: "a202-gap-multi-sheet-workbook-first-column-box-shadow-w412-ttrue-s1-3", ...A202_GAP, state: "multi-sheet-workbook", width: 412, touch: true, scale: 1.3, part: "first-column", property: "box-shadow", v138: "none", kit: "rgb(13, 7, 7) -6px 0px 0px 0px" },
    { id: "a202-gap-multi-sheet-workbook-first-column-box-shadow-w412-ttrue-s2", ...A202_GAP, state: "multi-sheet-workbook", width: 412, touch: true, scale: 2, part: "first-column", property: "box-shadow", v138: "none", kit: "rgb(13, 7, 7) -6px 0px 0px 0px" },
    { id: "a216-multi-sheet-workbook-row-width-w412-tfalse-s2", ...A216, state: "multi-sheet-workbook", width: 412, touch: false, scale: 2, part: "row", property: "width", v138: 1184, kit: 1182 },
    { id: "a216-multi-sheet-workbook-row-width-w412-ttrue-s2", ...A216, state: "multi-sheet-workbook", width: 412, touch: true, scale: 2, part: "row", property: "width", v138: 1462, kit: 1460 },
    { id: "a216-multi-sheet-workbook-row-width-w1024-tfalse-s2", ...A216, state: "multi-sheet-workbook", width: 1024, touch: false, scale: 2, part: "row", property: "width", v138: 1184, kit: 1182 },
    { id: "a216-multi-sheet-workbook-row-width-w1280-tfalse-s2", ...A216, state: "multi-sheet-workbook", width: 1280, touch: false, scale: 2, part: "row", property: "width", v138: 1184, kit: 1182 },
    { id: "a216-multi-sheet-workbook-row-width-w1440-tfalse-s2", ...A216, state: "multi-sheet-workbook", width: 1440, touch: false, scale: 2, part: "row", property: "width", v138: 1184, kit: 1182 },
    { id: "a216-multi-sheet-workbook-table-width-w412-tfalse-s2", ...A216, state: "multi-sheet-workbook", width: 412, touch: false, scale: 2, part: "table", property: "width", v138: 1184, kit: 1182 },
    { id: "a216-multi-sheet-workbook-table-width-w412-ttrue-s2", ...A216, state: "multi-sheet-workbook", width: 412, touch: true, scale: 2, part: "table", property: "width", v138: 1462, kit: 1460 },
    { id: "a216-multi-sheet-workbook-table-width-w1024-tfalse-s2", ...A216, state: "multi-sheet-workbook", width: 1024, touch: false, scale: 2, part: "table", property: "width", v138: 1184, kit: 1182 },
    { id: "a216-multi-sheet-workbook-table-width-w1280-tfalse-s2", ...A216, state: "multi-sheet-workbook", width: 1280, touch: false, scale: 2, part: "table", property: "width", v138: 1184, kit: 1182 },
    { id: "a216-multi-sheet-workbook-table-width-w1440-tfalse-s2", ...A216, state: "multi-sheet-workbook", width: 1440, touch: false, scale: 2, part: "table", property: "width", v138: 1184, kit: 1182 },
    { id: "a5-multi-sheet-workbook-copy-selection-icon-color", ...A5, state: "multi-sheet-workbook", part: "copy-selection-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-multi-sheet-workbook-copy-sheet-icon-color", ...A5, state: "multi-sheet-workbook", part: "copy-sheet-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "missing-shortcuts-multi-sheet-workbook-bar-height-w412-tfalse-s1", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", width: 412, touch: false, scale: 1, part: "bar", property: "height", v138: 91, kit: 63 },
    { id: "missing-shortcuts-multi-sheet-workbook-bar-height-w412-tfalse-s2", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", width: 412, touch: false, scale: 2, part: "bar", property: "height", v138: 173, kit: 145 },
    { id: "missing-shortcuts-multi-sheet-workbook-bar-height-w412-ttrue-s1", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", width: 412, touch: true, scale: 1, part: "bar", property: "height", v138: 91, kit: 63 },
    { id: "missing-shortcuts-multi-sheet-workbook-bar-height-w412-ttrue-s1-3", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", width: 412, touch: true, scale: 1.3, part: "bar", property: "height", v138: 119.8125, kit: 96.40625 },
    { id: "missing-shortcuts-multi-sheet-workbook-bar-height-w412-ttrue-s2", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", width: 412, touch: true, scale: 2, part: "bar", property: "height", v138: 173, kit: 145 },
    { id: "missing-shortcuts-multi-sheet-workbook-bar-height-w1280-tfalse-s1-15", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", width: 1280, touch: false, scale: 1.15, part: "bar", property: "height", v138: 65.703125, kit: 37 },
    { id: "missing-shortcuts-multi-sheet-workbook-bar-height-w1440-tfalse-s1-15", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", width: 1440, touch: false, scale: 1.15, part: "bar", property: "height", v138: 65.703125, kit: 37 },
    { id: "missing-shortcuts-multi-sheet-workbook-root-height-w412-tfalse-s1", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", width: 412, touch: false, scale: 1, part: "root", property: "height", v138: 420, kit: 392 },
    { id: "missing-shortcuts-multi-sheet-workbook-root-height-w412-tfalse-s2", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", width: 412, touch: false, scale: 2, part: "root", property: "height", v138: 534, kit: 506 },
    { id: "missing-shortcuts-multi-sheet-workbook-root-height-w412-ttrue-s1", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", width: 412, touch: true, scale: 1, part: "root", property: "height", v138: 420, kit: 392 },
    { id: "missing-shortcuts-multi-sheet-workbook-root-height-w412-ttrue-s1-3", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", width: 412, touch: true, scale: 1.3, part: "root", property: "height", v138: 455.625, kit: 432.21875 },
    { id: "missing-shortcuts-multi-sheet-workbook-root-height-w412-ttrue-s2", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", width: 412, touch: true, scale: 2, part: "root", property: "height", v138: 534, kit: 506 },
    { id: "missing-shortcuts-multi-sheet-workbook-root-height-w1280-tfalse-s1-15", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", width: 1280, touch: false, scale: 1.15, part: "root", property: "height", v138: 397.40625, kit: 368.703125 },
    { id: "missing-shortcuts-multi-sheet-workbook-root-height-w1440-tfalse-s1-15", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", width: 1440, touch: false, scale: 1.15, part: "root", property: "height", v138: 397.40625, kit: 368.703125 },
    { id: "a35-2-error-pixels", ...A35_2, state: "error", pixels: {
      "w1024-dpr1-s0.8": { v138Size: "748x100", kitSize: "748x124", v138Sha256: "fb76efa09f62447fd16aa29a22efe14858f5ad3902db486143040f1de5c1b49d", kitSha256: "cdd79f5e15d73c8e419a2a354b255bb0e75024608553254794dcf152397fb951" },
      "w1024-dpr1-s1": { v138Size: "748x108", kitSize: "748x132", v138Sha256: "263bd08d884ce9f4ce0b73b3fd78204005bc8a7d63bdb8c0e6f853c178edf541", kitSha256: "b79135be8eabb8bb4d536267d8df0e173f9fbd5ee3c26198139c9acc7ecf19ce" },
      "w1024-dpr1-s1.15": { v138Size: "748x113", kitSize: "748x137", v138Sha256: "7a7aac46a139003de37ba5aaa0fecc5370f211ec608c554c338390498e9f35c7", kitSha256: "22c392b6ccce99d2559680a2f422c1c23d98b8ef25419dc33b98bf5b3b712b06" },
      "w1024-dpr1-s1.3": { v138Size: "748x119", kitSize: "748x143", v138Sha256: "2eb2bc1b4f55a001dab345471e55b59c6d6adc6f10fb5636d0817b610b2d5ee4", kitSha256: "511b192ef1ced5185e3a5ede5519bbb6313f74ba5ff17efc4dbf52f8a55b28b5" },
      "w1024-dpr1-s2": { v138Size: "748x146", kitSize: "748x170", v138Sha256: "548e5b359c18e94d021332b24cf4e49b228fb615773b41985261d2dc5389da69", kitSha256: "dd432f8bf942b93744359122bde523cdd763de5dff2559cc9041c56da0f0d1e8" },
      "w1024-dpr1.25-s0.8": { v138Size: "935x125", kitSize: "935x155", v138Sha256: "936c244ded5a7bb785c6399c967ee09245ec8fce32271a25419bc6e90fa5d685", kitSha256: "8eef1fb67b329fd4c28b99dabc13d4657a66579544ec036b52b569a792e671af" },
      "w1024-dpr1.25-s1": { v138Size: "935x135", kitSize: "935x165", v138Sha256: "104be50e27e5507b7a3c0774324fe33ebe8df7fa161c6f64de102374b1953377", kitSha256: "cf489007ae4ca2140126a5f17bbd62b0edb894ba68bd9912a6a1c59908daad7d" },
      "w1024-dpr1.25-s1.15": { v138Size: "935x141", kitSize: "935x171", v138Sha256: "341ab8e8188a56c2406cb0a42c4f9a76d1f196a7cf328f82ba9ac2e353c50053", kitSha256: "e79017154892b8b62e60537c85632cbfc9b120448ea3dea72c8a07ec4bf45c8a" },
      "w1024-dpr1.25-s1.3": { v138Size: "935x149", kitSize: "935x179", v138Sha256: "c435b01f2f84f75c89e7abfe306e08316f3c8892e535b692f0657139134cf9b8", kitSha256: "11d0dc451f7ff694c671fa9d8874d76b223f4bedfc7eef3545bfe06a34573afe" },
      "w1024-dpr1.25-s2": { v138Size: "935x183", kitSize: "935x213", v138Sha256: "282f6d050f7e23dedbd1ce32f300279334394ed6ecc6348b59486888d5962a90", kitSha256: "23ed1b58c6a3357433c4f3706d1f0e5ae1f295d0a141d7ab26fca27bc7a2c5cc" },
      "w1024-dpr1.5-s0.8": { v138Size: "1122x150", kitSize: "1122x186", v138Sha256: "f081147bccf8811bd6482bf9d57bfefb29b72aee51c934abed539b5a5e416e9b", kitSha256: "ae5b75c439960987f033782372b93db036a06ec35fd0ec31bacbc0a0a5e9223b" },
      "w1024-dpr1.5-s1": { v138Size: "1122x162", kitSize: "1122x198", v138Sha256: "a3f8175e09a2b59ffb181bf1a6120e193c9a91cd0c799d775dcd23b6d9d6386d", kitSha256: "af3bf09d335f298b290ba8a64c46e625c965d9e76d4b947141bebcd9685b0ca9" },
      "w1024-dpr1.5-s1.15": { v138Size: "1122x170", kitSize: "1122x206", v138Sha256: "4c776908b3bbee3be8956416cba109148904871772d770c1b76f99196e88ff40", kitSha256: "440230e7fe24c890ac9fa3dc13cf4933c24bfd38967044997f4aa76130025cd4" },
      "w1024-dpr1.5-s1.3": { v138Size: "1122x179", kitSize: "1122x215", v138Sha256: "cd63db0c84ee471d43840df6899a60d772f6a3389d202e37770a10f67f60b008", kitSha256: "71d84e254705ddea24541107d46bfa25537cc61edf2179dd2935c776428e8bdf" },
      "w1024-dpr1.5-s2": { v138Size: "1122x219", kitSize: "1122x255", v138Sha256: "74af31b1e19b63e3cc9068c7a1183a0f6040232608c2dd6d6d0a78eb2e9ab618", kitSha256: "109770635700b7d883354780a1bc87d375aa036faf61834f4facb2df8b850d29" },
      "w1024-dpr2-s0.8": { v138Size: "1496x200", kitSize: "1496x248", v138Sha256: "35190a1662b9c81b1050fe3c32330c64fbe10b74702f8f2645cabca3d0c4560f", kitSha256: "b162f83532775c1aaf3d7df0bbf3ada94f51b39367fbe5435581640d9bea9418" },
      "w1024-dpr2-s1": { v138Size: "1496x216", kitSize: "1496x264", v138Sha256: "153959c39f0dd9703dc09a61276de5c332812cdab9ca25954e95c9950fe2c543", kitSha256: "20124a6c26655bbaa992fca705b966002b968aaa2c08f025a55511522f3d3066" },
      "w1024-dpr2-s1.15": { v138Size: "1496x226", kitSize: "1496x274", v138Sha256: "c78af73995ef4753716e48e70260f72a5c8f52d759946e1ec7dd8e49a487aed2", kitSha256: "293b4d46a914375f805d1d22170d694e4019b726cc3d4b87db5cc08608a1039e" },
      "w1024-dpr2-s1.3": { v138Size: "1496x238", kitSize: "1496x286", v138Sha256: "fefcee2922708046f37948375ac65548bd0fc5e01952978e8a542a9241dd55d5", kitSha256: "70fcb057d2019ed2c73c178225cfbb8ca3af435a94baea0c4b9a57fdc59065e6" },
      "w1024-dpr2-s2": { v138Size: "1496x292", kitSize: "1496x340", v138Sha256: "6a57eeb5d96626a0e350f63dd9103c5eaaa4b149a6ed8668b2385b596da4c836", kitSha256: "de6d321e306060af94b2e4bed66553dcfb61c4d3a01b9fe9a99640e0dcb5ec10" },
      "w1280-dpr1-s0.8": { v138Size: "768x100", kitSize: "768x124", v138Sha256: "b148a67a15243cd34c86af04ebb913eed070733b1dbdc7b67142b5e08b8149e5", kitSha256: "9769c4ef662876d397a44495a32423705908c1156aab46340429045f64962957" },
      "w1280-dpr1-s1": { v138Size: "768x108", kitSize: "768x132", v138Sha256: "782fe2d24bc90b118381171ebfec2875853ab3acdc68b91fa43b109cbd6ac189", kitSha256: "d1bad0343aab8dc9316a982102d04164814f2adf2e819c228a50d83fa3502d3a" },
      "w1280-dpr1-s1.15": { v138Size: "768x113", kitSize: "768x137", v138Sha256: "d47bd64fc6c58f44b65c8664c9fb5a45a50a682c63129ef00237fe8ba928ebef", kitSha256: "e810d7866e8e26eb5dbe2c9a5db2aa5a2a2a1bc00fe3bede913ebc70a60f50e7" },
      "w1280-dpr1-s1.3": { v138Size: "768x119", kitSize: "768x143", v138Sha256: "18a3c6ad54cb6fde5f06632ad34fcf70318acd75efb5e0d39ed292f03252b1b2", kitSha256: "a91d40e0759c2678033b045210d6cff1e9a8678291f3a2d6eb16b7d9e9e7fd15" },
      "w1280-dpr1-s2": { v138Size: "768x146", kitSize: "768x170", v138Sha256: "6b8b6ca415c0f9a11442642bb8854ad3b488b5406df870076dac21f5824be14e", kitSha256: "671d296021b640912a85ee42f3226a2808b1415b82d0040a5203b5fb834316a2" },
      "w1280-dpr1.25-s0.8": { v138Size: "960x125", kitSize: "960x155", v138Sha256: "89f71233a03337aaa1365438725881ef2b2e6c902fb91e8aaff3ca3407664b3f", kitSha256: "3d5bc63292e41095c3c1c1bb12ef8916f24e876b6302e20c7d105a479d43d11d" },
      "w1280-dpr1.25-s1": { v138Size: "960x135", kitSize: "960x165", v138Sha256: "a97d5822713564717c4eb990f157f03cd6cfd69c9ed60fb8c54b9ee3164a9a15", kitSha256: "ad94dc46a6955235f2d8610344150c05271054ec955c5fe1d67fdf2df423af1e" },
      "w1280-dpr1.25-s1.15": { v138Size: "960x141", kitSize: "960x171", v138Sha256: "3b38c8d2bf109e95642650398a8d2027169f45c352a9600ae980c2acf550bf63", kitSha256: "22df2ba6cc604d5dcecfd63bfc18cc9111560fff04905287bad3e07bebb098a9" },
      "w1280-dpr1.25-s1.3": { v138Size: "960x149", kitSize: "960x179", v138Sha256: "405c88fb9e741ae813f6f02ab471d23d29f48cfa47ef764b7b3546c6b3a88976", kitSha256: "ac1a04533124dacaedac42d13e45cc55a6c94e90c5330792efc5f240aab36002" },
      "w1280-dpr1.25-s2": { v138Size: "960x183", kitSize: "960x213", v138Sha256: "b63549fc44a85ad42422a7e7ff9278d23c6297566709bcbc3899080aec1a220f", kitSha256: "04ec30833e95868aead886d13b4ffaf332aa0ea4f0e2fa5d247633f189511970" },
      "w1280-dpr1.5-s0.8": { v138Size: "1152x150", kitSize: "1152x186", v138Sha256: "5e6709fa16e39d7a98ff745c5c473f3728721a343abefc829b0f5774e4f0e9a9", kitSha256: "27e56922215673c7e995f19919e689f7fb6e76b79c6bc54d28ec46eea1feaf47" },
      "w1280-dpr1.5-s1": { v138Size: "1152x162", kitSize: "1152x198", v138Sha256: "2d0b9bf6cc977fb1071f4466f55002ded9bdb6b51658a1e51d94728a23ef06fc", kitSha256: "73bb8e1d44981e974fcf81aa828cb13ff602f19bb7631752b2fd60bfc591606c" },
      "w1280-dpr1.5-s1.15": { v138Size: "1152x170", kitSize: "1152x206", v138Sha256: "507c30edb8cdbcc7134984ab53619aa9d60fc50502c527ce4bce82e55d4fc98a", kitSha256: "cfb1886068cdcf0912e8b695620c42e68c186f3a83af177e4c761f58d278f561" },
      "w1280-dpr1.5-s1.3": { v138Size: "1152x179", kitSize: "1152x215", v138Sha256: "4b25483b8cc7953799352393d2cb26cbd370d1935644326aee34f2d875d63e0c", kitSha256: "b258f4c4d9cd3d38fab7ed6d491142036ae204ec674ec017f180b438084adce9" },
      "w1280-dpr1.5-s2": { v138Size: "1152x219", kitSize: "1152x255", v138Sha256: "39bce18e05406ea8c8bdf9eb0c0ba44d232b32f6ab7017fbcbe3fecdc36ee7c3", kitSha256: "0421c802b307cdbdac0f9c4eb3644e6217543ef3932ca5255a3943c7f47153a9" },
      "w1280-dpr2-s0.8": { v138Size: "1536x200", kitSize: "1536x248", v138Sha256: "e723cbf7f79fa92fe597ae3c6de72d446d920b7ede67169dd7ce753ca864fe4a", kitSha256: "304fb63ac912715b3d48dbf66f56ca849260305051a3db6dd32412a79955e7cb" },
      "w1280-dpr2-s1": { v138Size: "1536x216", kitSize: "1536x264", v138Sha256: "cfef48a381b5eaf243c021aba1c63bdaf90c7e37b81c74f478048a4dd032dc44", kitSha256: "bbbc643fe3f8c099d63c8ae762a2c37fa706a9b62303546af050488b20f97745" },
      "w1280-dpr2-s1.15": { v138Size: "1536x226", kitSize: "1536x274", v138Sha256: "ab2fba76a022666ebf296ad6cf13eb90f413a21b89f3396e336dbc1b68c31cd8", kitSha256: "5dc989857a47529725dca6f760cd59c014c42820861834d66b737417a04f4a09" },
      "w1280-dpr2-s1.3": { v138Size: "1536x238", kitSize: "1536x286", v138Sha256: "44ac1113eb8eb1f2da2714c67bdce280a1509cb73b2536dabaa509020f98d491", kitSha256: "30dfd45039021f3e0687ff87038628450e1b0fcd05d0375e2b0fc88128533da4" },
      "w1280-dpr2-s2": { v138Size: "1536x292", kitSize: "1536x340", v138Sha256: "4676026a10ceaeee87388ea8c3e8d4cb9057340ef68d4211b6e3a7270328fe03", kitSha256: "85c950db82604f20eb632f5c226787296f4365803c0a10d8b67d3032788ca74a" },
      "w1440-dpr1-s0.8": { v138Size: "768x100", kitSize: "768x124", v138Sha256: "b148a67a15243cd34c86af04ebb913eed070733b1dbdc7b67142b5e08b8149e5", kitSha256: "9769c4ef662876d397a44495a32423705908c1156aab46340429045f64962957" },
      "w1440-dpr1-s1": { v138Size: "768x108", kitSize: "768x132", v138Sha256: "782fe2d24bc90b118381171ebfec2875853ab3acdc68b91fa43b109cbd6ac189", kitSha256: "d1bad0343aab8dc9316a982102d04164814f2adf2e819c228a50d83fa3502d3a" },
      "w1440-dpr1-s1.15": { v138Size: "768x113", kitSize: "768x137", v138Sha256: "d47bd64fc6c58f44b65c8664c9fb5a45a50a682c63129ef00237fe8ba928ebef", kitSha256: "e810d7866e8e26eb5dbe2c9a5db2aa5a2a2a1bc00fe3bede913ebc70a60f50e7" },
      "w1440-dpr1-s1.3": { v138Size: "768x119", kitSize: "768x143", v138Sha256: "18a3c6ad54cb6fde5f06632ad34fcf70318acd75efb5e0d39ed292f03252b1b2", kitSha256: "a91d40e0759c2678033b045210d6cff1e9a8678291f3a2d6eb16b7d9e9e7fd15" },
      "w1440-dpr1-s2": { v138Size: "768x146", kitSize: "768x170", v138Sha256: "6b8b6ca415c0f9a11442642bb8854ad3b488b5406df870076dac21f5824be14e", kitSha256: "671d296021b640912a85ee42f3226a2808b1415b82d0040a5203b5fb834316a2" },
      "w1440-dpr1.25-s0.8": { v138Size: "960x125", kitSize: "960x155", v138Sha256: "89f71233a03337aaa1365438725881ef2b2e6c902fb91e8aaff3ca3407664b3f", kitSha256: "3d5bc63292e41095c3c1c1bb12ef8916f24e876b6302e20c7d105a479d43d11d" },
      "w1440-dpr1.25-s1": { v138Size: "960x135", kitSize: "960x165", v138Sha256: "a97d5822713564717c4eb990f157f03cd6cfd69c9ed60fb8c54b9ee3164a9a15", kitSha256: "ad94dc46a6955235f2d8610344150c05271054ec955c5fe1d67fdf2df423af1e" },
      "w1440-dpr1.25-s1.15": { v138Size: "960x141", kitSize: "960x171", v138Sha256: "3b38c8d2bf109e95642650398a8d2027169f45c352a9600ae980c2acf550bf63", kitSha256: "22df2ba6cc604d5dcecfd63bfc18cc9111560fff04905287bad3e07bebb098a9" },
      "w1440-dpr1.25-s1.3": { v138Size: "960x149", kitSize: "960x179", v138Sha256: "405c88fb9e741ae813f6f02ab471d23d29f48cfa47ef764b7b3546c6b3a88976", kitSha256: "ac1a04533124dacaedac42d13e45cc55a6c94e90c5330792efc5f240aab36002" },
      "w1440-dpr1.25-s2": { v138Size: "960x183", kitSize: "960x213", v138Sha256: "b63549fc44a85ad42422a7e7ff9278d23c6297566709bcbc3899080aec1a220f", kitSha256: "04ec30833e95868aead886d13b4ffaf332aa0ea4f0e2fa5d247633f189511970" },
      "w1440-dpr1.5-s0.8": { v138Size: "1152x150", kitSize: "1152x186", v138Sha256: "5e6709fa16e39d7a98ff745c5c473f3728721a343abefc829b0f5774e4f0e9a9", kitSha256: "27e56922215673c7e995f19919e689f7fb6e76b79c6bc54d28ec46eea1feaf47" },
      "w1440-dpr1.5-s1": { v138Size: "1152x162", kitSize: "1152x198", v138Sha256: "2d0b9bf6cc977fb1071f4466f55002ded9bdb6b51658a1e51d94728a23ef06fc", kitSha256: "73bb8e1d44981e974fcf81aa828cb13ff602f19bb7631752b2fd60bfc591606c" },
      "w1440-dpr1.5-s1.15": { v138Size: "1152x170", kitSize: "1152x206", v138Sha256: "507c30edb8cdbcc7134984ab53619aa9d60fc50502c527ce4bce82e55d4fc98a", kitSha256: "cfb1886068cdcf0912e8b695620c42e68c186f3a83af177e4c761f58d278f561" },
      "w1440-dpr1.5-s1.3": { v138Size: "1152x179", kitSize: "1152x215", v138Sha256: "4b25483b8cc7953799352393d2cb26cbd370d1935644326aee34f2d875d63e0c", kitSha256: "b258f4c4d9cd3d38fab7ed6d491142036ae204ec674ec017f180b438084adce9" },
      "w1440-dpr1.5-s2": { v138Size: "1152x219", kitSize: "1152x255", v138Sha256: "39bce18e05406ea8c8bdf9eb0c0ba44d232b32f6ab7017fbcbe3fecdc36ee7c3", kitSha256: "0421c802b307cdbdac0f9c4eb3644e6217543ef3932ca5255a3943c7f47153a9" },
      "w1440-dpr2-s0.8": { v138Size: "1536x200", kitSize: "1536x248", v138Sha256: "e723cbf7f79fa92fe597ae3c6de72d446d920b7ede67169dd7ce753ca864fe4a", kitSha256: "304fb63ac912715b3d48dbf66f56ca849260305051a3db6dd32412a79955e7cb" },
      "w1440-dpr2-s1": { v138Size: "1536x216", kitSize: "1536x264", v138Sha256: "cfef48a381b5eaf243c021aba1c63bdaf90c7e37b81c74f478048a4dd032dc44", kitSha256: "bbbc643fe3f8c099d63c8ae762a2c37fa706a9b62303546af050488b20f97745" },
      "w1440-dpr2-s1.15": { v138Size: "1536x226", kitSize: "1536x274", v138Sha256: "ab2fba76a022666ebf296ad6cf13eb90f413a21b89f3396e336dbc1b68c31cd8", kitSha256: "5dc989857a47529725dca6f760cd59c014c42820861834d66b737417a04f4a09" },
      "w1440-dpr2-s1.3": { v138Size: "1536x238", kitSize: "1536x286", v138Sha256: "44ac1113eb8eb1f2da2714c67bdce280a1509cb73b2536dabaa509020f98d491", kitSha256: "30dfd45039021f3e0687ff87038628450e1b0fcd05d0375e2b0fc88128533da4" },
      "w1440-dpr2-s2": { v138Size: "1536x292", kitSize: "1536x340", v138Sha256: "4676026a10ceaeee87388ea8c3e8d4cb9057340ef68d4211b6e3a7270328fe03", kitSha256: "85c950db82604f20eb632f5c226787296f4365803c0a10d8b67d3032788ca74a" },
      "w412-dpr1-s0.8": { v138Size: "392x100", kitSize: "392x124", v138Sha256: "78bb1dd2b68d9e2982949c2c9d46bcabdd73ae5a9ceb82dff221835538971a86", kitSha256: "905918a55acc7db3e89b381ec386761915a3fc4476498f11f3b82bc2b8e1e8e3" },
      "w412-dpr1-s1": { v138Size: "392x108", kitSize: "392x132", v138Sha256: "a63d17ccc32e7fa6700eaafcc13d5d963617e06874aa81e3884b26b01c46e0e8", kitSha256: "6fcb9e789ca8f533917f92fe64cdfc19ffc15ce97916abf6e71f8d987470f5e6" },
      "w412-dpr1-s1.15": { v138Size: "392x113", kitSize: "392x137", v138Sha256: "b0e1b6befcbd67c40f67877df00f468c57ba264a5305e5d380d3ea7d0f4af7bd", kitSha256: "832e59cd6278edc08b932f9201711652dc4994ac6aed7fe087b20b42fd1f0311" },
      "w412-dpr1-s1.3": { v138Size: "392x119", kitSize: "392x143", v138Sha256: "a93231aa25f5811a275bccca07cea1ee79d9b25ef9cdd16ae52b090c2b87542d", kitSha256: "018cf09a53ef48ef87d38213a61112c32cd1c2cd9b254a57a0e830a4e31f3c8b" },
      "w412-dpr1-s2": { v138Size: "392x222", kitSize: "392x206", v138Sha256: "b02a8290b817a8031ce74b5befdbfbf8763cb24bba30e0c33fda97b854211e8b", kitSha256: "cfd74285e92f6c052054ed0344157450ddf7a4f0fc3965f08bb66b861068692a" },
      "w412-dpr1.25-s0.8": { v138Size: "490x125", kitSize: "490x155", v138Sha256: "3c502bcea950335f8bbf65efafd95de8545b79609bf39fca499820867e94ebbd", kitSha256: "57e1e53815211518a80affed52689e4cd0aea96b0d79e485eff11ad8a55c1e99" },
      "w412-dpr1.25-s1": { v138Size: "490x135", kitSize: "490x165", v138Sha256: "6222a77413fdb82eac205ba2aed3e6677e43883c9e633dd2e0ee38ef7dff2603", kitSha256: "bd44fa42756c79344936620d80b27844f5d45f26d7fe2376313dbf0c54fda303" },
      "w412-dpr1.25-s1.15": { v138Size: "490x141", kitSize: "490x171", v138Sha256: "2eb4ade8bc389cd083051925fcfc2f071e9290fd847e945debcaee52ad359463", kitSha256: "700643786c4b85069f86d14453a21d8a62eef7d1683d43e13048410bf043bd47" },
      "w412-dpr1.25-s1.3": { v138Size: "490x149", kitSize: "490x179", v138Sha256: "00d79f788864acbadc981c733f943bdb46765dc47342fd6c54287b3a881e9d48", kitSha256: "5a1d7296d98a35179a2c0b4cccfdc1093e0c28755456f4c8aa9c9b733c2fc3d9" },
      "w412-dpr1.25-s2": { v138Size: "490x278", kitSize: "490x258", v138Sha256: "4b19b3f11abae4f7567145d9878682e0b1bb3953216fafa2e59701348107ec7a", kitSha256: "13e7a21aac7abfb3c4ea76ba02aa99e51e0e6033d2dd71822974acef03a55a4e" },
      "w412-dpr1.5-s0.8": { v138Size: "588x150", kitSize: "588x186", v138Sha256: "47453660cce144cec95fb4d245c9f0dad0db4818478d18ba1387635bdf4caaf7", kitSha256: "774c0901deeacc0db7ffedaa84142b30ad0b386ff395bc1a872a82745f4038de" },
      "w412-dpr1.5-s1": { v138Size: "588x162", kitSize: "588x198", v138Sha256: "234b5f669a7fdf648a93493c1723eb1225ef1d550e3514989d1f82dd66b64cb3", kitSha256: "5503167a339d92c8ea2ed0ff46ad2408eb2da5a6ab3a4a73471e0e68543b091c" },
      "w412-dpr1.5-s1.15": { v138Size: "588x170", kitSize: "588x206", v138Sha256: "36007711904ac80e6233bbbddf4b288710f5c53d31dce01fe1410d3f480b0057", kitSha256: "784a247304abf34cf8732dd2cba9739aba28fe8280122ffa27f63dd295fe5a93" },
      "w412-dpr1.5-s1.3": { v138Size: "588x179", kitSize: "588x215", v138Sha256: "bd88f930c4e727bcff197297e15fe0c248344e50e335b99f65a33961f5b09b08", kitSha256: "2131099673f4936d84d064bf4bc5396a0bc185ff760f140ad3fd68ce2d9d72b8" },
      "w412-dpr1.5-s2": { v138Size: "588x333", kitSize: "588x309", v138Sha256: "46e5e864454d5ccfb40c99b7281d5306e333f257bb7f3a52049acb88f6290880", kitSha256: "8669528f8fd66e1601e4d86943d90b53ff1a9316842809d568cd873f8417a9c5" },
      "w412-dpr2-s0.8": { v138Size: "784x200", kitSize: "784x248", v138Sha256: "e8c3606e789399c9f5d35e32732aee2ff43fb437b4b9e7267077b9cd3e1b1d55", kitSha256: "59540cae8f668938975b94d088b0652210f79afe1c190c14b2ea763793ecf052" },
      "w412-dpr2-s1": { v138Size: "784x216", kitSize: "784x264", v138Sha256: "ac37f4e99a7c4acbf57525d9e12345717be774ee7d2ca18118640e00773ec019", kitSha256: "bf67e6058d72e06ee3d22facd5870c935431e4b153eccb3dc4c9d5bf4d8e3070" },
      "w412-dpr2-s1.15": { v138Size: "784x226", kitSize: "784x274", v138Sha256: "eef4ebbeea80bb57677f78ae10ab0c2f50f704e3a4f60e6fa682845963137412", kitSha256: "224dc7d79242d07b359c6080d2f541e9cff781248956987451ccdf9aa19cdd83" },
      "w412-dpr2-s1.3": { v138Size: "784x238", kitSize: "784x286", v138Sha256: "a86b0dc7d198adf8febaa04dac952b2e9763ae930cb36a80262fd1183e393214", kitSha256: "e16d5ef8c9d9360f457ddda616bcef6c62026f4a5d63fdad136c7cd72f7a8a81" },
      "w412-dpr2-s2": { v138Size: "784x444", kitSize: "784x412", v138Sha256: "d865da21f3be607ac1ddce6dcd34f507a6e2d7e181f17c8fa3c326d4486373b3", kitSha256: "f9031ec1796d0ddeaa07d1b192831d4355407201782db70be7899adcb6bc7cd9" },
      "w412-touch-dpr1-s0.8": { v138Size: "396x100", kitSize: "396x124", v138Sha256: "30354a0d39f4962da4eb84d7e3385b56cbb1afaff51025601dffeb189e4a7cf3", kitSha256: "b51a6b9b64ea8e3e5155f2613d3f88243091a05e081b7950d47192b5c71b4158" },
      "w412-touch-dpr1-s1": { v138Size: "396x108", kitSize: "396x132", v138Sha256: "74ef3b97623a69528c8b2d40e60599b001d3c8e4663f9321b84df87b40fc6c5e", kitSha256: "faa8ec0e423a530ac714558a6d40650d86ca2296033bd058ce52cc053bab6070" },
      "w412-touch-dpr1-s1.15": { v138Size: "396x113", kitSize: "396x137", v138Sha256: "be8a7371dfdfd8a4e2b575be6feee43bb4f301ba0f993cbd80fac455dcee1e19", kitSha256: "71eefa18bf5c61e3c2e05810946bb5fa67ba6c2653ded556e8abd9e7b6c38717" },
      "w412-touch-dpr1-s1.3": { v138Size: "396x119", kitSize: "396x143", v138Sha256: "58a6d2e0c7021cfbfb7afe42147d1aaac088600fa98b516a56707c46921f8ffb", kitSha256: "99f615d961fc96835c97ce0ab2834756bce973b1c0781fdbdd8a795e37d83ef7" },
      "w412-touch-dpr1-s2": { v138Size: "396x222", kitSize: "396x206", v138Sha256: "c52f9e82707d4fdba4e68b55406bf3d5ed31b6ad811b68f06cc31de239ccc699", kitSha256: "bc975149c7b72af47b8e37bb8f3d4c7c26df3894d2ad525cfa19387f6d8a46fa" },
      "w412-touch-dpr1.25-s0.8": { v138Size: "495x125", kitSize: "495x155", v138Sha256: "ae5045b3c778f7eb8c91d9c1eaaf27a5cde83116a9ab45eb858b17cc683ee1c3", kitSha256: "0288372a0ccf3fd011d4971d8762d43cbb6171658b03964762fd824fd6cb0fb7" },
      "w412-touch-dpr1.25-s1": { v138Size: "495x135", kitSize: "495x165", v138Sha256: "f1c6bcf8e0db7028e26e7baa4e728289df6525d13e3ea70a3061bacfa51a5af5", kitSha256: "856974b20dcf862424255ba0331d4a34fd9655e97fac3359a17abb91acd92f6e" },
      "w412-touch-dpr1.25-s1.15": { v138Size: "495x141", kitSize: "495x171", v138Sha256: "50a774dfcc2f023089f5c1855312485d10e6aae4a7944df37cb3270379bc5b16", kitSha256: "2efb5ba0a3595508de655621b5437261aedd5864fd676edbeb4180e94184cb7c" },
      "w412-touch-dpr1.25-s1.3": { v138Size: "495x149", kitSize: "495x179", v138Sha256: "56d5cbf2e2e302280ba67cd9affe08bfc425da9e11f2eb84a3167e928a173f03", kitSha256: "e02df55d3cb00512feb752ffd2b86b3d941c9e58e58f6528645f490d34398339" },
      "w412-touch-dpr1.25-s2": { v138Size: "495x278", kitSize: "495x258", v138Sha256: "68ddc79df6b4f6d7ee5733f26ca44a07172a5379056ce449f5275c78be7b44ea", kitSha256: "05dc0a9e14414d77ab2f983fff2a760664b8692e95fce76c33840c1b43151db5" },
      "w412-touch-dpr1.5-s0.8": { v138Size: "594x150", kitSize: "594x186", v138Sha256: "26c4d014f6f66f5076d17f5c49dd04de7b0022db7af2c38e716e602fd844311e", kitSha256: "9d0fc7d1755cac47116c4296aa6ac19978ea4ced6dce9213c2894a8cf5df80f6" },
      "w412-touch-dpr1.5-s1": { v138Size: "594x162", kitSize: "594x198", v138Sha256: "dede9c84e82b9e28537b9987b26fbb2c18e3983e29a75c32f1edc729bdf479ff", kitSha256: "ed5242b693f3a8fd77838ff84e20d7b7793cd675e1413812d87013154a10b36a" },
      "w412-touch-dpr1.5-s1.15": { v138Size: "594x170", kitSize: "594x206", v138Sha256: "f5d066b6608d65f9d0a3fc85aaacca92da51d9f05da9b8d243c6b573b3cb0038", kitSha256: "521e728277374c13771c9e36ff8088826595f2ed1ca1a801987fa1699e77fef0" },
      "w412-touch-dpr1.5-s1.3": { v138Size: "594x179", kitSize: "594x215", v138Sha256: "f02ff3570a9c64776df00b10e728e7638068fb456e6d22ef4c330349a9c9f388", kitSha256: "819f9eb3b807bb9678dbe70f253e0b0693965ab9cf597a3184f8fd506687745c" },
      "w412-touch-dpr1.5-s2": { v138Size: "594x333", kitSize: "594x309", v138Sha256: "566e199a7c95c48ba537171ee5754615ef233b216271394e1b4f43f79f74c319", kitSha256: "a9f5080ed89314393c5ff8e79a3e4969086e27b6f8dcf4ed444373629ea7f558" },
      "w412-touch-dpr2-s0.8": { v138Size: "792x200", kitSize: "792x248", v138Sha256: "7a54908ce38b9abfc08501c1f5d2c17dd970b71d2a46d076b0e3530ac024d758", kitSha256: "ab2b9f0bf74116e1676b62dfd557267fc85c96ae282b46596a790967a030d234" },
      "w412-touch-dpr2-s1": { v138Size: "792x216", kitSize: "792x264", v138Sha256: "65e5ade3a7be56939b9aa76cacb14f42c1242edcd453e72439c407866f5d9cb6", kitSha256: "9a281d4b692329a2c61c370e1ecc42201aaac88be3180fba1651e795ca53d44d" },
      "w412-touch-dpr2-s1.15": { v138Size: "792x226", kitSize: "792x274", v138Sha256: "eda201892221625ef8381641a9a1283b0e4760b4d7266468fbd2eb99984977c1", kitSha256: "298a48b8fd4fad5f8bfdb2abee55043243d4ccca4a6b5ba98f0b8b0fab9d9a5d" },
      "w412-touch-dpr2-s1.3": { v138Size: "792x238", kitSize: "792x286", v138Sha256: "e4fa73306c9caa2b67e3e5845e745647ff03a72dae4034bc0615a2a55bc27fc3", kitSha256: "7cd71d31eb44b6959f4c7f7cd91e1aa79f520d2a31279bae6aed7d2a2b4f7be8" },
      "w412-touch-dpr2-s2": { v138Size: "792x444", kitSize: "792x412", v138Sha256: "8b85ed659141139de18a0e68ad3719b51a62b8bdb67ef5aad8d1135b687c95ea", kitSha256: "41ec2bea68f689138523602ce95238b298c22fcf1c183f2dcd9374958ed63788" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-1", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 1,188 px; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 17,653 px together; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1-s0.8": { v138Size: "748x370", kitSize: "748x370", v138Sha256: "2634469e087cc95cd647d54ff2cca8bd7385e5b1c357bc0c49d1886615d3c457", kitSha256: "6e3a485f1f513ad89c6bfa0cd155e201c874e4199160e8a142e65136830e4eb8" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-2", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 1,523 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 94 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1-s1": { v138Size: "748x374", kitSize: "748x374", v138Sha256: "d2a88f65614d6ff09031c698f187e4cc27d5046c544fe817bab123303f31c920", kitSha256: "26d3b45a68aea1d12feff05f093ebbdc56cfd0d139e07abf8bfc43ce1ab2e4a2" },
      "w1280-dpr1-s1": { v138Size: "768x374", kitSize: "768x374", v138Sha256: "b1b481f166158ab709cb2e5b34a35675bcda9b01261465f3635ce17d5b374fe5", kitSha256: "fd7f2986274d74ac8e109b37a1794f142334af4621e51a812ac5567ddfe7438b" },
      "w1440-dpr1-s1": { v138Size: "768x374", kitSize: "768x374", v138Sha256: "b1b481f166158ab709cb2e5b34a35675bcda9b01261465f3635ce17d5b374fe5", kitSha256: "fd7f2986274d74ac8e109b37a1794f142334af4621e51a812ac5567ddfe7438b" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-3", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 655 px; copy icons light, not rose (A5): 218 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 486 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1-s1.15": { v138Size: "748x405", kitSize: "748x405", v138Sha256: "9b297c864ccd7f068f8440c31c418d26937479892b432086d151c3e79ec2d8af", kitSha256: "fd87ed5a9ffce3d137110e924a47d5c1cfe4ac2b0b0f18fc022667e6388d4456" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-4", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 673 px; copy icons light, not rose (A5): 218 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 545 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1-s1.3": { v138Size: "748x412", kitSize: "748x412", v138Sha256: "dd80133d8f150bf6244c1bbaba0a0c01bf7e31e7f0452db353afaece4b7ffa32", kitSha256: "220a1e59457cb4a8502a233b7c8eedfef349c3fe7de38679fc327792343563a8" },
      "w1280-dpr1-s1.3": { v138Size: "768x412", kitSize: "768x412", v138Sha256: "e6791a6dd6f99122dcbdec09208c22668ee343c7379b9eaa3dddfbb8e562ba97", kitSha256: "b37c9b85dc6b6f7b33dc556f158013b4fb6a95742923c801eab5a936092eee40" },
      "w1440-dpr1-s1.3": { v138Size: "768x412", kitSize: "768x412", v138Sha256: "e6791a6dd6f99122dcbdec09208c22668ee343c7379b9eaa3dddfbb8e562ba97", kitSha256: "b37c9b85dc6b6f7b33dc556f158013b4fb6a95742923c801eab5a936092eee40" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-5", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 1,480 px; copy icons light, not rose (A5): 218 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1-s2": { v138Size: "748x450", kitSize: "748x450", v138Sha256: "6a50685d4c44bb1078d489c78a4bbea181d634fceaa917c10ea2dfe80c8f82fe", kitSha256: "8a3da4e27c0ea2182bd247d9e70932befcfb3b92d500be7e0a1f842b5534feaa" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-6", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 1,793 px; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 24,077 px together; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.25-s0.8": { v138Size: "935x463", kitSize: "935x463", v138Sha256: "2597994b03711b98a22fd9a663a353305cc2c06ddd46d73cb6cf97c5d4f2def6", kitSha256: "27cc6f2181d0634e5dc03b17ef4a0df44157219de5d56c788b80d7d836439b39" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-7", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 2,047 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 312 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.25-s1": { v138Size: "935x468", kitSize: "935x468", v138Sha256: "283ace4e1d3de03581e33875a40dd1c6765f8d981fee08b571ed4c4075a80c9f", kitSha256: "cb850a00efe61b49346da28c7fd164b64709e343678a2ce36aabff5560917031" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-8", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 905 px; copy icons light, not rose (A5): 335 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,775 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.25-s1.15": { v138Size: "935x506", kitSize: "935x506", v138Sha256: "ec123fc4a030a1c0a30a188fbf16a3bf6f2985650340bf05e7dc852221396274", kitSha256: "b16079d205fdecb413e35dceceb178f343e090d955b6333c3cbd2e773c5e3756" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-9", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 1,141 px; copy icons light, not rose (A5): 336 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,038 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.25-s1.3": { v138Size: "935x515", kitSize: "935x515", v138Sha256: "c3a13835aa9e261b9a0444fea578f6f0798eece4c9ff55a74b4590bafcb55ef6", kitSha256: "e48953a1894b3adcc48880594006b67f676134e132026c25dd372619f9547590" },
      "w1280-dpr1.25-s1.3": { v138Size: "960x515", kitSize: "960x515", v138Sha256: "c393e31a72dd702e586bbc0cfb2a057d5a85c7044b0acf36dbda7c6f3ac017a7", kitSha256: "6a8f6e401bb718b3f8b8017aabd7a5d1296301b04c3f7941a775d217d973155d" },
      "w1440-dpr1.25-s1.3": { v138Size: "960x515", kitSize: "960x515", v138Sha256: "c393e31a72dd702e586bbc0cfb2a057d5a85c7044b0acf36dbda7c6f3ac017a7", kitSha256: "6a8f6e401bb718b3f8b8017aabd7a5d1296301b04c3f7941a775d217d973155d" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-10", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 2,242 px; copy icons light, not rose (A5): 320 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 295 px; the end of the sideways bar's thumb, as v1.38's table is 2 px wider (A216): 1 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.25-s2": { v138Size: "935x563", kitSize: "935x563", v138Sha256: "5f529fbc2fc82d4d9ba4b14cfbb48e5d4126975bd291ac0d4046b1d9bcc05824", kitSha256: "5782c53d0bd06cd242e92e94cb8c4b5a4c0ae74bf4e1c588301ed4f9533f1e72" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-11", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 2,361 px; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 30,972 px together; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.5-s0.8": { v138Size: "1122x555", kitSize: "1122x555", v138Sha256: "28bbcca5a7c47da7acd0fd8e2677bd371cc5f027df2a3fddf9bd4f5ab8dd58ae", kitSha256: "82628b866733263adad919361afd97c11848d7f99eecdf50a888be0c0ede6eae" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-12", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 3,013 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 290 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.5-s1": { v138Size: "1122x561", kitSize: "1122x561", v138Sha256: "faeed31e2e3bb6adabf2c1d4cc32e61358f271d3f818e4e8d0cd396d92d8eb58", kitSha256: "4bb7ac9ea182b7c4a20bb8a85ab7fa34eea0f958071ac3cda1f47572a9c86732" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-13", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 1,199 px; copy icons light, not rose (A5): 324 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 835 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.5-s1.15": { v138Size: "1122x608", kitSize: "1122x608", v138Sha256: "faeadc0527f033e2e3ab103de2b0f2cb33c15bdf4d6950b36543ddb7143976d5", kitSha256: "ccd3368ef1a526409bd14e13c94b3bf0545d9f14317904d5b419a2b5a342f906" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-14", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 1,451 px; copy icons light, not rose (A5): 324 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,068 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.5-s1.3": { v138Size: "1122x618", kitSize: "1122x618", v138Sha256: "e4ca95b2254b0945192e9b78c5de6aefa300f49a5f65496663fb684af27f5af1", kitSha256: "745a34ec5f6b683c64f03dcdb34a99cfdf3e1e8fbd63360cd7deb3e25783a561" },
      "w1280-dpr1.5-s1.3": { v138Size: "1152x618", kitSize: "1152x618", v138Sha256: "c6ef9cc061953d3f097491e31ec2c0d56be78a8e1f37320cc3aedcaecdcff925", kitSha256: "47b5030878f39ea6ad8c0f2d8c0d5584684c06dc0860f1f8b66b2e60e1318495" },
      "w1440-dpr1.5-s1.3": { v138Size: "1152x618", kitSize: "1152x618", v138Sha256: "c6ef9cc061953d3f097491e31ec2c0d56be78a8e1f37320cc3aedcaecdcff925", kitSha256: "47b5030878f39ea6ad8c0f2d8c0d5584684c06dc0860f1f8b66b2e60e1318495" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-15", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 2,967 px; copy icons light, not rose (A5): 324 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 2 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.5-s2": { v138Size: "1122x675", kitSize: "1122x675", v138Sha256: "3b6bad21848b490bbd8f1ad8c7dbe0ee6b88f335ce7313f4c97f7fbbeaaa6e67", kitSha256: "a050770e8f2ab1fd46cea24b879b069d0cd60c668dc720dea6ecfbd690a97cd3" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-16", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 4,541 px; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 55,733 px together; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr2-s0.8": { v138Size: "1496x740", kitSize: "1496x740", v138Sha256: "5ca126cbbc4a59d7776f5fd57ad23b82b30c0e0e6784d314e6f5821f860e4f44", kitSha256: "5ee3a3c82058559844f80b44ac27bf0e0770c032c60ac540700b9518f04b3b20" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-17", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 4,767 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr2-s1": { v138Size: "1496x748", kitSize: "1496x748", v138Sha256: "d400898daf0023f0edb086ec2629e1683a447fce0dc6f589506654efe7f50868", kitSha256: "ea7abbeef1bda4eb1708fb35b0fc6e8aa748512753960deb4538341190f2da09" },
      "w1280-dpr2-s1": { v138Size: "1536x748", kitSize: "1536x748", v138Sha256: "61fe621abc582b47450fde6781e6690ba7003c5d63d2927bf0d3c1437b8f6107", kitSha256: "d1decb5630d30b9b0e808516cf4a898e5266ac8c14bf80133f09191b768d50b4" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-18", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 1,926 px; copy icons light, not rose (A5): 750 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,442 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr2-s1.15": { v138Size: "1496x810", kitSize: "1496x810", v138Sha256: "dab799589c7cca5e5940a299607c5bfa32371664f0d917400d427be06e10ee90", kitSha256: "83e532891a288d7c3e9b10e20fce47860e0a1c66fc6cc19c14eff91596aa38d0" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-19", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 2,376 px; copy icons light, not rose (A5): 750 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,756 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr2-s1.3": { v138Size: "1496x824", kitSize: "1496x824", v138Sha256: "d8734ac49c3af5eb6b40f3c813afd1182a9526de69232b471162c8856d398afd", kitSha256: "1345f8f070a66a19bc43ce336a05e79646cb5ef7668a6d15898f8ae699520f55" },
      "w1280-dpr2-s1.3": { v138Size: "1536x824", kitSize: "1536x824", v138Sha256: "301db7520133e3db456bf688b8b868b76ee67e472b5a21fc4928cce9a50f401b", kitSha256: "4b6c62298aedfdc6997a3e1ad831015b2dd86652c1102df7de09092d831ae2fb" },
      "w1440-dpr2-s1.3": { v138Size: "1536x824", kitSize: "1536x824", v138Sha256: "90dd0d4c75e6a88542ecd0e6c28245d7a4a913ec4928c7fd51794d3d49fef63d", kitSha256: "486b115bd2c42d1eba338185158a2293821a9f1a2a676b52acf90b3283ebe44c" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-20", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 5,038 px; copy icons light, not rose (A5): 750 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr2-s2": { v138Size: "1496x900", kitSize: "1496x900", v138Sha256: "212466be33210ed4f776e0cf54ed6a246c73de422f0fc0bb51924216177c4fac", kitSha256: "fb17f5093d233483a504fdce9ad4b438dce25676b6ae94dd198654a71a4ea06e" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-21", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 1,188 px; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 18,070 px together; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1-s0.8": { v138Size: "768x370", kitSize: "768x370", v138Sha256: "73f947e92ec1638ffee90f4a00dcb57bf473ce0b053a1b957936002dd47d407f", kitSha256: "8be5fd241201d8794e3d4daa6b819c6bc10abe2e1d0460fe64f92a274afb7334" },
      "w1440-dpr1-s0.8": { v138Size: "768x370", kitSize: "768x370", v138Sha256: "73f947e92ec1638ffee90f4a00dcb57bf473ce0b053a1b957936002dd47d407f", kitSha256: "8be5fd241201d8794e3d4daa6b819c6bc10abe2e1d0460fe64f92a274afb7334" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-22", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 7,513 px in the toolbar; the table, moved up by that row: 180,313 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1-s1.15": { v138Size: "768x405", kitSize: "768x376", v138Sha256: "c63ee555138087da07664f33aeb81932026a4b57b891963f429723ae26473590", kitSha256: "2e94722de6b467ef3381d7785c362db1c494838a9abcaf70ae00bbe377ec451e" },
      "w1440-dpr1-s1.15": { v138Size: "768x405", kitSize: "768x376", v138Sha256: "c63ee555138087da07664f33aeb81932026a4b57b891963f429723ae26473590", kitSha256: "2e94722de6b467ef3381d7785c362db1c494838a9abcaf70ae00bbe377ec451e" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-23", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 1,480 px; copy icons light, not rose (A5): 218 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 864 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1-s2": { v138Size: "768x450", kitSize: "768x450", v138Sha256: "0286b188f9005856cf1c4c558d7d42279617a67ea9c004a9c13c2981165a947e", kitSha256: "8a20872a5c751b5ab48a6967719de9f8e4bed09c3d8aa2a0c8923a13463fedea" },
      "w1440-dpr1-s2": { v138Size: "768x450", kitSize: "768x450", v138Sha256: "0286b188f9005856cf1c4c558d7d42279617a67ea9c004a9c13c2981165a947e", kitSha256: "8a20872a5c751b5ab48a6967719de9f8e4bed09c3d8aa2a0c8923a13463fedea" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-24", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 1,793 px; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 30,103 px together; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.25-s0.8": { v138Size: "960x463", kitSize: "960x463", v138Sha256: "1633dfc93f7273c8a9dce6eddff8672083d134b6dd872ae83d19b3c591afccaf", kitSha256: "f244f2967bc38f321af16edbaa03a054ebf17ce6263a98bcffe0522e0a446e7c" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-25", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 2,047 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 335 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.25-s1": { v138Size: "960x468", kitSize: "960x468", v138Sha256: "758ed1f8385f56562b6cdc81d11a5bdce9b696f0bfc5ccf0c07b5dd7949edcaa", kitSha256: "0222cce5eaf22237dbd7a8efacf76479b8c5e0ef41149ee480b739d33f12c22c" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-26", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 11,133 px in the toolbar; the table, moved up by that row: 283,628 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.25-s1.15": { v138Size: "960x506", kitSize: "960x470", v138Sha256: "be8203d6cddb3d18809eccbdfd5437e0bbea5e5f76c1e3e534be023aa0d5d977", kitSha256: "4893905c1f31b5bcf68c43f88046f150e5e6c1ab65ff006e461540dbb3bfbb40" },
      "w1440-dpr1.25-s1.15": { v138Size: "960x506", kitSize: "960x470", v138Sha256: "be8203d6cddb3d18809eccbdfd5437e0bbea5e5f76c1e3e534be023aa0d5d977", kitSha256: "4893905c1f31b5bcf68c43f88046f150e5e6c1ab65ff006e461540dbb3bfbb40" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-27", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 2,242 px; copy icons light, not rose (A5): 320 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,420 px; the end of the sideways bar's thumb, as v1.38's table is 2 px wider (A216): 2 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.25-s2": { v138Size: "960x563", kitSize: "960x563", v138Sha256: "fa417f7653894a6f26f9dd0ed5ec85d6b2f8cb3b566c5f4b23c29a1d2e1d0ad6", kitSha256: "7b8145b2798696356c5bb3977164f8eaf7c721bb68ad8820da3a4c0c6c42df2b" },
      "w1440-dpr1.25-s2": { v138Size: "960x563", kitSize: "960x563", v138Sha256: "fa417f7653894a6f26f9dd0ed5ec85d6b2f8cb3b566c5f4b23c29a1d2e1d0ad6", kitSha256: "7b8145b2798696356c5bb3977164f8eaf7c721bb68ad8820da3a4c0c6c42df2b" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-28", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 2,361 px; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 32,975 px together; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.5-s0.8": { v138Size: "1152x555", kitSize: "1152x555", v138Sha256: "8fe5ee319d281e98139eb5dad3f4678f1addf2d98c8e9ef72701fbbb64e39c8c", kitSha256: "38ddd8e1c08b9e9ee55ad8cf4b6c873e64ae36f49fd0ddaae14ae4d60cd2192e" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-29", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 3,013 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 347 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.5-s1": { v138Size: "1152x561", kitSize: "1152x561", v138Sha256: "d31ca30e887d801076d4cd1bf9d86ff79990fb7b6c2173d2d21d7aa27507fd23", kitSha256: "2f47d36753315a4dc343a73ca7b3c95445cacf707e00e423df2a733c4e85722c" },
      "w1440-dpr1.5-s1": { v138Size: "1152x561", kitSize: "1152x561", v138Sha256: "8880fe1acf4bf35ae1037285d7b4f1b80bc746a28d40bf3497602344909b5af6", kitSha256: "2f47d36753315a4dc343a73ca7b3c95445cacf707e00e423df2a733c4e85722c" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-30", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 14,907 px in the toolbar; the table, moved up by that row: 405,039 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.5-s1.15": { v138Size: "1152x608", kitSize: "1152x564", v138Sha256: "c10eeedcbe04ced2f921b7b2c73c2d19c21376e2f54e3a22a87783aa796c6385", kitSha256: "8cd1bf83bd86c39bb8f51c781a46384d830e0aae014761969b171379962c236c" },
      "w1440-dpr1.5-s1.15": { v138Size: "1152x608", kitSize: "1152x564", v138Sha256: "c10eeedcbe04ced2f921b7b2c73c2d19c21376e2f54e3a22a87783aa796c6385", kitSha256: "3a8d000fc48fc526fbc38fb1fbf40ffb9ed8b7b0b0eb401e91b22ec7a2ed66de" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-31", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 2,967 px; copy icons light, not rose (A5): 324 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,614 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.5-s2": { v138Size: "1152x675", kitSize: "1152x675", v138Sha256: "0a2a06aac5322ec957ece898effc3ef1831973c02badd7b7667ed7a70a789e07", kitSha256: "e5e3f20e0bd48b90f62cd5683afc53cd8b4f1fc060305aac8d805ea100068994" },
      "w1440-dpr1.5-s2": { v138Size: "1152x675", kitSize: "1152x675", v138Sha256: "0a2a06aac5322ec957ece898effc3ef1831973c02badd7b7667ed7a70a789e07", kitSha256: "e5e3f20e0bd48b90f62cd5683afc53cd8b4f1fc060305aac8d805ea100068994" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-32", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 4,541 px; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 57,477 px together; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr2-s0.8": { v138Size: "1536x740", kitSize: "1536x740", v138Sha256: "1db035e1204d8229e5f591ac1ac726e9bed77e02f21e67be7ee9e8a7e73ce022", kitSha256: "5743d39400b4c10dd84c6a5a8dc3e2df6ac0acf3991ee5fdc30920517e360db2" },
      "w1440-dpr2-s0.8": { v138Size: "1536x740", kitSize: "1536x740", v138Sha256: "1db035e1204d8229e5f591ac1ac726e9bed77e02f21e67be7ee9e8a7e73ce022", kitSha256: "5743d39400b4c10dd84c6a5a8dc3e2df6ac0acf3991ee5fdc30920517e360db2" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-33", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 23,677 px in the toolbar; the table, moved up by that row: 713,093 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr2-s1.15": { v138Size: "1536x810", kitSize: "1536x752", v138Sha256: "d3d262c63e960089463f9d02e125295d34c8a666c49f2372dbaf2e091059a911", kitSha256: "8a26c1202a61108be6007d90d615db991aa6c79bed5b1036ee2bba70cd9aeb1d" },
      "w1440-dpr2-s1.15": { v138Size: "1536x810", kitSize: "1536x752", v138Sha256: "d3d262c63e960089463f9d02e125295d34c8a666c49f2372dbaf2e091059a911", kitSha256: "27f3348708fa6e55e6ef1dfab8e937505c504abfdd92538931f315e35e981846" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-34", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 5,038 px; copy icons light, not rose (A5): 750 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 2,518 px; the end of the sideways bar's thumb, as v1.38's table is 2 px wider (A216): 28 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr2-s2": { v138Size: "1536x900", kitSize: "1536x900", v138Sha256: "a77cc9943f891b3e4a002da0788348d934f9818634336ac8c49df2eb7f7da9b3", kitSha256: "df1d4d9d04dcc2188d9a7ff73ebbf3b372fe57f7adc6104927c3c7d79e9934fb" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-35", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 1,793 px; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 30,124 px together; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1440-dpr1.25-s0.8": { v138Size: "960x463", kitSize: "960x463", v138Sha256: "5d8b7a09982dfbe98fd5a8b0f453cf793143af1a2be900cc588072a7accfa909", kitSha256: "2d4af3b050e7d0017abf1a7efd8ad19ae5989d19beec928ece282760171154f8" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-36", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 2,047 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 385 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1440-dpr1.25-s1": { v138Size: "960x468", kitSize: "960x468", v138Sha256: "6f579d2b4447dfaa5aab1bac20b072ed8467b9d9ce052c64424b3f515e15b4ad", kitSha256: "0222cce5eaf22237dbd7a8efacf76479b8c5e0ef41149ee480b739d33f12c22c" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-37", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 2,361 px; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 33,000 px together; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1440-dpr1.5-s0.8": { v138Size: "1152x555", kitSize: "1152x555", v138Sha256: "495db8b5ebafa4a407210debdcce0f380a9ddbda804aae5d6bc7d0dc8ad8f7b7", kitSha256: "ad168d1deec812bd5c7873a10ba29611786bd30d43c44fa9e8148e13e2a472f4" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-38", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 4,767 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 76 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1440-dpr2-s1": { v138Size: "1536x748", kitSize: "1536x748", v138Sha256: "8d6fe5d59fb27d5cc23fc278391f173509cce359315fd4490f0df50c2725b066", kitSha256: "6c653b006aa62e8888cefb2e6a81d040a8eafbf80a66353cfa69aa44cc4c3f1a" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-39", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 5,038 px; copy icons light, not rose (A5): 750 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 2,518 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1440-dpr2-s2": { v138Size: "1536x900", kitSize: "1536x900", v138Sha256: "16162db473f84d8e25d754cf6976ff9c3a40ff12ea7fb8a4d33b4224222fbab9", kitSha256: "df1d4d9d04dcc2188d9a7ff73ebbf3b372fe57f7adc6104927c3c7d79e9934fb" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-40", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 319 px; copy icons light, not rose (A5): 218 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 326 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1-s0.8": { v138Size: "392x392", kitSize: "392x392", v138Sha256: "8607e3d5a67422f2de6de5351186adb6c3595d58445b940dea7453940e0771b0", kitSha256: "9802a999f4bbfb7b916c4be4ec81912f44b7c4ef33c1e4cbeb2559f8d7925e12" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-41", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 2,101 px in the toolbar; copy icons light, not rose (A5): 218 px; the table, moved up by that row: 88,617 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1-s1": { v138Size: "392x428", kitSize: "392x400", v138Sha256: "24a019d78278418fbeb0e7bde1e9d620ba97480f8751541c5ab238ed1be07072", kitSha256: "7d867a980fe5b5136e5eb55159407be7170440296c13ce8ab293610c771d2467" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-42", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 383 px; copy icons light, not rose (A5): 218 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1-s1.15": { v138Size: "392x433", kitSize: "392x433", v138Sha256: "1aa5611d531ea24fa6d2837e5ed940dba4eca835ddf04f4c3c2d68af5b22ae53", kitSha256: "5a21f0f1608e6b1bfca48c398c89d6779a5ab1f60975f61be289a5c23cf3a756" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-43", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 426 px; copy icons light, not rose (A5): 218 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 614 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1-s1.3": { v138Size: "392x463", kitSize: "392x463", v138Sha256: "01ff534bd400749cabf8cd2aa620d2eaec50c0c412dbeb535c0784a883fa7fd3", kitSha256: "2d5e310f8dbab89a4696dfa93def06d371030886cbd0d3487a66a7fee481ccb4" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-44", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 6,597 px in the toolbar; copy icons light, not rose (A5): 218 px; the table, moved up by that row and 2 px narrower (A216): 76,876 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1-s2": { v138Size: "392x542", kitSize: "392x514", v138Sha256: "b13a3607b04b5c1ecd91b4f2dbb6b4e103f35cb8cb5cbf5bef56502a7166790e", kitSha256: "9d1aa31f1b279eefb5464c94b17a20d0e12967927e77aedff6bfa188430fc0ba" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-45", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 519 px; copy icons light, not rose (A5): 307 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 4,192 px; with sticky off on both sides 465 px of 4,192 stay, 460 of them in the header's bottom line; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.25-s0.8": { v138Size: "490x490", kitSize: "490x490", v138Sha256: "c646a65c31c6fd91ad9ecd1994dcb622a01ff6329ae3e5373b050db0663eef5f", kitSha256: "e0e098d2ef069b6f16a52f7c08cefbaa6cd8060049e484c39af9ad6718f56124" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-46", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 3,861 px in the toolbar; copy icons light, not rose (A5): 338 px; the table, moved up by that row: 140,082 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.25-s1": { v138Size: "490x535", kitSize: "490x500", v138Sha256: "1e5651b9a0e34783fc244f0abf87e526e2a30218706bc8819b47451d51b7e48b", kitSha256: "e4b44e73d6f231abc006f75100d097f9f2e0313466ee08856cc52326d43f8ca2" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-47", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 627 px; copy icons light, not rose (A5): 336 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,124 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.25-s1.3": { v138Size: "490x579", kitSize: "490x579", v138Sha256: "d8afe737855ff3da625d4dc731465194d21815dcd95edb05cd8e0a10d97b7d55", kitSha256: "f13cea45fd6722891c15f1c446ec58c03f4dd8082cd2d2b305992b78caf528fe" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-48", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 10,485 px in the toolbar; copy icons light, not rose (A5): 350 px; the table, moved up by that row and 2 px narrower (A216): 121,742 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.25-s2": { v138Size: "490x678", kitSize: "490x643", v138Sha256: "098ae988e5076a60d96049c5d7f8e37aede5b407f8cc8c9dea990242ebc5667c", kitSha256: "0b813d409da16494f300b46640f41242198235234303a569e9c085a2a79d8913" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-49", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 707 px; copy icons light, not rose (A5): 404 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,556 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.5-s0.8": { v138Size: "588x588", kitSize: "588x588", v138Sha256: "5cc9d5a4a6c4fca906056ecc9dfc5c7d35783ff9904cf08b73ec7f234f64f3e7", kitSha256: "b992c94bc0065fda362c5b0b3cadf2547d167df63b5a5b35ac09754925cfaed3" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-50", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 5,080 px in the toolbar; copy icons light, not rose (A5): 404 px; the table, moved up by that row: 199,439 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.5-s1": { v138Size: "588x642", kitSize: "588x600", v138Sha256: "be02b55d6ae7a6b622638d786fb27749fb0c225fb8d44bf12dd9ce9e97f4c1d7", kitSha256: "6175dd4a4ad81c88ae90c5494a59893b9c88420cdff54fb7c151b497f649a5a1" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-51", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 952 px; copy icons light, not rose (A5): 324 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,768 px; with sticky off on both sides 556 px of 1,768 stay, all in the header's bottom line; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.5-s1.3": { v138Size: "588x695", kitSize: "588x695", v138Sha256: "ccfbd18367e4152d5d348b1debe35540ff1091b17da09a9b51d6e5705b84306b", kitSha256: "ee24f24c6dd0ca1152508a813512af02179cb3cea080c851544c6984f4dd1ea6" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-52", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 14,050 px in the toolbar; copy icons light, not rose (A5): 404 px; the table, moved up by that row and 2 px narrower (A216): 173,299 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.5-s2": { v138Size: "588x813", kitSize: "588x771", v138Sha256: "224bff532646f0d71cba64beb5be9205f9e950e29cb25a530eb8c1fd943f098a", kitSha256: "9afc2cc93fa3b67e9dd21c122a2034ef9f4230d01aa9c8fb9f3441160ede8487" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-53", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 1,032 px; copy icons light, not rose (A5): 750 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 358 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr2-s0.8": { v138Size: "784x784", kitSize: "784x784", v138Sha256: "91f4015627cbc21814cf33d5e58d35e20cef892e4e4bd4578bc65b0b26b11074", kitSha256: "c601a7d831dae48e67e7b53ec69d803feb4f92085ba7833618725f3c19070a27" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-54", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 7,661 px in the toolbar; copy icons light, not rose (A5): 750 px; the table, moved up by that row: 347,408 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr2-s1": { v138Size: "784x856", kitSize: "784x800", v138Sha256: "63a70400e616a42d0bab28591443e50bc4024cd067eb8059dc63e1ca49c9e98a", kitSha256: "a708d42126f104c386eae3352c611ef9e45de2d4bbb2f8e05894b18a86fb90e4" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-55", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 1,161 px; copy icons light, not rose (A5): 750 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr2-s1.15": { v138Size: "784x866", kitSize: "784x866", v138Sha256: "fa754f07e4eb5d413e68bd74d39526b024c952a3586b85da7e71f3329a5c7ca7", kitSha256: "db41029ab0bf42f733b16550f69fb009aaf08062c102664f23b0dac633f90cd0" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-56", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 1,397 px; copy icons light, not rose (A5): 750 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 2,011 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr2-s1.3": { v138Size: "784x926", kitSize: "784x926", v138Sha256: "ffa078c1dd0f9fc7de27b6a4b06a0172ee3fb9e02d0cc1391d851d3d1ff93aa7", kitSha256: "d6f4f9547aa592ebf5a5bc5cd8a620743f24a116eb3eaec177292475e7dc29dc" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-57", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 22,933 px in the toolbar; copy icons light, not rose (A5): 750 px; the table, moved up by that row and 2 px narrower (A216): 302,623 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr2-s2": { v138Size: "784x1084", kitSize: "784x1028", v138Sha256: "648ec442818f72b8054c0fa88b112b53c0d81c6ace58a7170865b3b1b366c490", kitSha256: "d1d158f1513569f4dbdd19b3eabb67c48ca22cbcf6b28cde74a11b3d31e1e97b" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-58", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 319 px; copy icons light, not rose (A5): 218 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 351 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1-s0.8": { v138Size: "396x392", kitSize: "396x392", v138Sha256: "a54e3772c8535bbeed996231f1a67f019c65267777fcf8077c933bf9b4a970cf", kitSha256: "036b5144e1e597fe11c1a1638be7d5b2dbc3c88d4c53648c3914f22a9a2a2722" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-59", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 2,109 px in the toolbar; copy icons light, not rose (A5): 218 px; the table, moved up by that row: 102,311 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1-s1": { v138Size: "396x428", kitSize: "396x400", v138Sha256: "d4fe2e0372765b926499108208c0fa1e3defd5cbd2a30d8e05dcd09f4a80611c", kitSha256: "ff94ed55a099a7e3723be828e68374ead5d21862d0cffab459715a8af120a08b" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-60", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 383 px; copy icons light, not rose (A5): 218 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 200 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1-s1.15": { v138Size: "396x433", kitSize: "396x433", v138Sha256: "1166ff00f410be6bb69ea33176d5ac91c674dd885b205aa5f83652281c8101f5", kitSha256: "4fb1b92d1b8f0af27877ab4c9f5877d694def61226e6fe02f08a25fe71ed167a" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-61", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 6,276 px in the toolbar; the table, moved up by that row: 84,554 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1-s1.3": { v138Size: "396x463", kitSize: "396x440", v138Sha256: "d6391a951a8843b9facd3a335fdd72d118c8ed2bc54738608bf95dd3ed68fd89", kitSha256: "f6a5ee86a6f2e5a0299fb2d353400399a7d2d6d1ef6375c3e9fa653951085b71" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-62", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 3,404 px in the toolbar; copy icons light, not rose (A5): 218 px; the table, moved up by that row and 2 px narrower (A216): 85,994 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1-s2": { v138Size: "396x542", kitSize: "396x514", v138Sha256: "719a3157f9ad18dd2985e1b11928a30ef821c6abcff2d5894cc7fcd98cbd680e", kitSha256: "86b6d49b225a293f234a6e1021bc30a2e567b2ada573d07386e07cb8310f69c1" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-63", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 519 px; copy icons light, not rose (A5): 307 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,319 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.25-s0.8": { v138Size: "495x490", kitSize: "495x490", v138Sha256: "1afe14251b9273653695f5347b6c4581d538506f1daad9cba2eea7a929c6cb6b", kitSha256: "6f620476ce8799390c0a2094175c2e0e7bc7734dd809807019b7b8fae8464ed5" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-64", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 3,881 px in the toolbar; copy icons light, not rose (A5): 338 px; the table, moved up by that row: 162,783 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.25-s1": { v138Size: "495x535", kitSize: "495x500", v138Sha256: "5e8b504f2709296bebf551c2319de9ecfa577de6eca8864a16eef568ef33c374", kitSha256: "94830c3a248edfdd2fbbb7ad1fd8ce0877d000d6f7939b2cca08ba1b93e0f363" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-65", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 503 px; copy icons light, not rose (A5): 335 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,351 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.25-s1.15": { v138Size: "495x541", kitSize: "495x541", v138Sha256: "8394e0caa6078cab1c9b9a8397b74c39fd584fa003f5bccbc47103aaa4c27582", kitSha256: "c9a42ee6d9db08354ab4cc65325d4ecc2e6a8fd0b13e1072ce0446ee2ee21ca7" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-66", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 9,705 px in the toolbar; the table, moved up by that row: 138,015 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.25-s1.3": { v138Size: "495x579", kitSize: "495x550", v138Sha256: "ac6ba7ee4e788012df574f7ad274e878ed83c968a4ec504162133917b8462852", kitSha256: "87628f52d485231bd0c9cba647453053b3341eb90c3aff24e1ee85474d70cb30" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-67", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 5,959 px in the toolbar; copy icons light, not rose (A5): 350 px; the table, moved up by that row and 2 px narrower (A216): 137,051 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.25-s2": { v138Size: "495x678", kitSize: "495x643", v138Sha256: "ab850232b0f744d88011b77acd9cc16d74e00bd3f7c33150a90dd484de1a9418", kitSha256: "fbf099394bb8cd2ee176794b09fb9df6cb649a63f04a4b50b1478a54dc9bd294" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-68", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 707 px; copy icons light, not rose (A5): 404 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,676 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.5-s0.8": { v138Size: "594x588", kitSize: "594x588", v138Sha256: "2f5381d95d5d706b33a86ff11facf492ee187fda1f1a15a502ea6e0d817fa8d5", kitSha256: "3de94e44e41f2ce9bb59ce6d93b95bacb03ef71c326bfaeadf609249f5094cb2" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-69", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 5,104 px in the toolbar; copy icons light, not rose (A5): 404 px; the table, moved up by that row: 231,907 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.5-s1": { v138Size: "594x642", kitSize: "594x600", v138Sha256: "1d4c472bd8da87beab948cf2d27fec4fc6a7ff7870165de176386697b2f2bab4", kitSha256: "9182a7e3cfbd1cc83f35e8e3b3202d4929bee661902f0863e5f6ba6432ffb3bc" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-70", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 13,022 px in the toolbar; the table, moved up by that row: 195,282 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.5-s1.3": { v138Size: "594x695", kitSize: "594x660", v138Sha256: "d542450ccdd95037204e61f6dad20b47c475b2ebe804d528eee6aa6d3aa55e87", kitSha256: "9d4ec858028ed3abe3d6ff5e9b22e93164cbecd670b89d97d4d3a7273e827ba7" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-71", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 7,722 px in the toolbar; copy icons light, not rose (A5): 404 px; the table, moved up by that row and 2 px narrower (A216): 194,614 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.5-s2": { v138Size: "594x813", kitSize: "594x771", v138Sha256: "7ce6521b05296433548a52c5d3d7276c99e4d34488910c163bdcca6d65b323e7", kitSha256: "cdbe77006cb6d14f0fc7fa24244baae9d576a0d2c791a7f9d1477a0a8b0831dd" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-72", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 1,032 px; copy icons light, not rose (A5): 750 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 772 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr2-s0.8": { v138Size: "792x784", kitSize: "792x784", v138Sha256: "01292c2bfbc045bba7e5b1232bdab3d859d9e4dea8c061b7e9917cc61386367b", kitSha256: "6dcab86864ece8425f163543dca36c10d0508e972bd2acb9a58b4e8b1473350a" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-73", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 7,693 px in the toolbar; copy icons light, not rose (A5): 750 px; the table, moved up by that row: 406,141 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr2-s1": { v138Size: "792x856", kitSize: "792x800", v138Sha256: "3f45f7a28ab199cad7168c238254bf0862556fe377147972bf8e1518ab53ed34", kitSha256: "f4abdf13419107c6668e7046afd8c8961dbd4a60fb244c164603006a99210d52" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-74", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "The missing \"?\" and the buttons it moves (#581): 1,161 px; copy icons light, not rose (A5): 750 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 736 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr2-s1.15": { v138Size: "792x866", kitSize: "792x866", v138Sha256: "3b7be1410c4e3a8f224f11931079728166c0a448868ac4ddf1588c71a709ad89", kitSha256: "a3a9824aa1da6c21d3d0f6f52f5746db33fa677488d972f3b62aaa15110c5950" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-75", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 22,395 px in the toolbar; the table, moved up by that row: 336,186 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr2-s1.3": { v138Size: "792x926", kitSize: "792x880", v138Sha256: "516bd6ac30edb9fd90ba99080cfe7636d93be2d43e10aab78d78d9d6733cc5b2", kitSha256: "cc216060a3c9e74919c58be1bef82fea114a4755ad63de34534481fae9e0c6fb" },
    } },
    { id: "missing-shortcuts-multi-sheet-workbook-pixels-76", ...MISSING_SHORTCUTS, state: "multi-sheet-workbook", cause: "Without the \"?\" (#581) the toolbar has one row less: 12,433 px in the toolbar; copy icons light, not rose (A5): 750 px; the table, moved up by that row and 2 px narrower (A216): 340,667 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr2-s2": { v138Size: "792x1084", kitSize: "792x1028", v138Sha256: "ccb38d0fe318d75317d4bd054904a3751cd1389fd59fdc1bea76685b564b61dc", kitSha256: "7c957d65d512e386d188ac764b55032ce73e25877c0a2b73af9b3695a1f305b0" },
    } },
  ],
};
