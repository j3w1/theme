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
const A474 = {
  ruling: "A474 (decisions 162 and 121): value columns rest rose",
  cause: "A474 (decisions 162 and 121): value columns rest rose; v1.38 draws the sheet's numbers light (html:4435)",
  removalTrigger: "permanent",
};
const A202 = {
  ruling: "A202: the row-number column stays 38 px",
  cause: "A202: v1.38's docs rule (html:4426) cancels the 38 px row-number width",
  removalTrigger: "permanent",
};
const A202_GAP = {
  ruling: "A202: the touch gap cover beside the sticky column, value only",
  cause: "The kit covers the gap beside the sticky column on touch with a shadow in the row's own colour. No pixel changes at zoom 1 and 2; at 1.25 and 1.5 its edge can land one device pixel over the row numbers and change single row lines in the gap and the first column (A275).",
  removalTrigger: "permanent",
};
const A216 = {
  ruling: "A216: the last text column keeps its own width",
  cause: "A216: v1.38's 10ch minimum for the last text column (html:3663) reaches the sheet only through .j3-prose",
  removalTrigger: "permanent",
};
const A246 = {
  ruling: "A246: text buttons in the viewer bars keep the one J3Button look",
  cause: "A246: v1.38's ghost buttons take button{line-height:1.384615rem} (html:281), the kit's tertiary button 1.692308rem (html:692), so the label sits elsewhere. With v1.38's line height both labels reach 0 px.",
  removalTrigger: "permanent",
};
const SHEET = {
  ruling: "A202, A216, A226, A233, A246, A275, A474: the workbook's approved differences, counted per capture",
  cause: "Each capture names its causes with their own pixel counts.",
  removalTrigger: "permanent",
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
    { id: "a474-multi-sheet-workbook-number-color", ...A474, state: "multi-sheet-workbook", part: "number", property: "color", v138: "rgb(244, 238, 238)", kit: "rgb(233, 148, 153)" },
    { id: "a246-multi-sheet-workbook-help-line-height-s0-8", ...A246, state: "multi-sheet-workbook", scale: 0.8, part: "help", property: "line-height", v138: "14.4px", kit: "17.6px" },
    { id: "a246-multi-sheet-workbook-help-line-height-s1", ...A246, state: "multi-sheet-workbook", scale: 1, part: "help", property: "line-height", v138: "18px", kit: "22px" },
    { id: "a246-multi-sheet-workbook-help-line-height-s1-15", ...A246, state: "multi-sheet-workbook", scale: 1.15, part: "help", property: "line-height", v138: "20.7px", kit: "25.3px" },
    { id: "a246-multi-sheet-workbook-help-line-height-s1-3", ...A246, state: "multi-sheet-workbook", scale: 1.3, part: "help", property: "line-height", v138: "23.4px", kit: "28.6px" },
    { id: "a246-multi-sheet-workbook-help-line-height-s2", ...A246, state: "multi-sheet-workbook", scale: 2, part: "help", property: "line-height", v138: "36px", kit: "44px" },
    { id: "a246-multi-sheet-workbook-screen-line-height-s0-8", ...A246, state: "multi-sheet-workbook", scale: 0.8, part: "screen", property: "line-height", v138: "14.4px", kit: "17.6px" },
    { id: "a246-multi-sheet-workbook-screen-line-height-s1", ...A246, state: "multi-sheet-workbook", scale: 1, part: "screen", property: "line-height", v138: "18px", kit: "22px" },
    { id: "a246-multi-sheet-workbook-screen-line-height-s1-15", ...A246, state: "multi-sheet-workbook", scale: 1.15, part: "screen", property: "line-height", v138: "20.7px", kit: "25.3px" },
    { id: "a246-multi-sheet-workbook-screen-line-height-s1-3", ...A246, state: "multi-sheet-workbook", scale: 1.3, part: "screen", property: "line-height", v138: "23.4px", kit: "28.6px" },
    { id: "a246-multi-sheet-workbook-screen-line-height-s2", ...A246, state: "multi-sheet-workbook", scale: 2, part: "screen", property: "line-height", v138: "36px", kit: "44px" },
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
    { id: "sheet-multi-sheet-workbook-pixels-1", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 27 px; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 17,653 px together; 0 px unassigned.", pixels: {
      "w1024-dpr1-s0.8": { v138Size: "748x370", kitSize: "748x370", v138Sha256: "2634469e087cc95cd647d54ff2cca8bd7385e5b1c357bc0c49d1886615d3c457", kitSha256: "633405236d601592f6d047957d8b5f1a5aa1a21710c0b15f629feadb7963711d", changed: 17680 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-2", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 2,751 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 94 px; 0 px unassigned.", pixels: {
      "w1024-dpr1-s1": { v138Size: "748x374", kitSize: "748x374", v138Sha256: "d2a88f65614d6ff09031c698f187e4cc27d5046c544fe817bab123303f31c920", kitSha256: "82bfdac961cb35c8e3d536890ad754ad389495b0ac758edf1eea8d7baf27d26a", changed: 2845 },
      "w1280-dpr1-s1": { v138Size: "768x374", kitSize: "768x374", v138Sha256: "b1b481f166158ab709cb2e5b34a35675bcda9b01261465f3635ce17d5b374fe5", kitSha256: "500e2b1d859319b395c814d581fc0b6d1cfdffae22f1f49f7cfc09c954ebca0e", changed: 2845 },
      "w1440-dpr1-s1": { v138Size: "768x374", kitSize: "768x374", v138Sha256: "b1b481f166158ab709cb2e5b34a35675bcda9b01261465f3635ce17d5b374fe5", kitSha256: "500e2b1d859319b395c814d581fc0b6d1cfdffae22f1f49f7cfc09c954ebca0e", changed: 2845 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-3", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 2,902 px; the ? label, whose line height is taller than v1.38's (A246): 39 px; the Full screen label, same cause (A246): 353 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 486 px; 0 px unassigned.", pixels: {
      "w1024-dpr1-s1.15": { v138Size: "748x405", kitSize: "748x405", v138Sha256: "9b297c864ccd7f068f8440c31c418d26937479892b432086d151c3e79ec2d8af", kitSha256: "7b724894981785778e3724129d5078f848d037046c233a3e4f4dd106c7be8457", changed: 3780 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-4", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 2,765 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 545 px; 0 px unassigned.", pixels: {
      "w1024-dpr1-s1.3": { v138Size: "748x412", kitSize: "748x412", v138Sha256: "dd80133d8f150bf6244c1bbaba0a0c01bf7e31e7f0452db353afaece4b7ffa32", kitSha256: "caa3aa08bc86b5d653ab8d3c53b8f23847036f11eae03b41e76205e5f7dda533", changed: 3310 },
      "w1280-dpr1-s1.3": { v138Size: "768x412", kitSize: "768x412", v138Sha256: "e6791a6dd6f99122dcbdec09208c22668ee343c7379b9eaa3dddfbb8e562ba97", kitSha256: "0155dcaebc3d447031d62925451b7d8f9390526f084b7d595db52409dc31f2a8", changed: 3310 },
      "w1440-dpr1-s1.3": { v138Size: "768x412", kitSize: "768x412", v138Sha256: "e6791a6dd6f99122dcbdec09208c22668ee343c7379b9eaa3dddfbb8e562ba97", kitSha256: "0155dcaebc3d447031d62925451b7d8f9390526f084b7d595db52409dc31f2a8", changed: 3310 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-5", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 407 px; 0 px unassigned.", pixels: {
      "w1024-dpr1-s2": { v138Size: "748x450", kitSize: "748x450", v138Sha256: "6a50685d4c44bb1078d489c78a4bbea181d634fceaa917c10ea2dfe80c8f82fe", kitSha256: "1d3398ef4f535ac8ad7b22c9534c9e4ff4faa349973ad85c028e9d03f25777f8", changed: 407 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-6", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 1,930 px; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 24,077 px together; 0 px unassigned.", pixels: {
      "w1024-dpr1.25-s0.8": { v138Size: "935x463", kitSize: "935x463", v138Sha256: "2597994b03711b98a22fd9a663a353305cc2c06ddd46d73cb6cf97c5d4f2def6", kitSha256: "c27f6500a92909c52484e9e7f1ad30c340786789bcf614ba5d5627719336e62d", changed: 26007 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-7", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 3,538 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 312 px; 0 px unassigned.", pixels: {
      "w1024-dpr1.25-s1": { v138Size: "935x468", kitSize: "935x468", v138Sha256: "283ace4e1d3de03581e33875a40dd1c6765f8d981fee08b571ed4c4075a80c9f", kitSha256: "0c44af15e4ef3514f819a46c76b91636fe4fdba9e4b7a01cf301fb3fe83fce54", changed: 3850 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-8", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 3,754 px; the ? label, whose line height is taller than v1.38's (A246): 55 px; the Full screen label, same cause (A246): 458 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,775 px; 0 px unassigned.", pixels: {
      "w1024-dpr1.25-s1.15": { v138Size: "935x506", kitSize: "935x506", v138Sha256: "ec123fc4a030a1c0a30a188fbf16a3bf6f2985650340bf05e7dc852221396274", kitSha256: "cc5cf4702bd009fee22c9b6448669eb60960b509ba2ac51d4bdf923ebad60796", changed: 6042 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-9", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 4,573 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,038 px; 0 px unassigned.", pixels: {
      "w1024-dpr1.25-s1.3": { v138Size: "935x515", kitSize: "935x515", v138Sha256: "c3a13835aa9e261b9a0444fea578f6f0798eece4c9ff55a74b4590bafcb55ef6", kitSha256: "b10a8a36f12f4e0f3b81b428d858856dc4afa34ba1552c1a7e8e87dc129fc73d", changed: 5611 },
      "w1280-dpr1.25-s1.3": { v138Size: "960x515", kitSize: "960x515", v138Sha256: "c393e31a72dd702e586bbc0cfb2a057d5a85c7044b0acf36dbda7c6f3ac017a7", kitSha256: "d17955e88cc36b26c35c7faeab1e15f96c1d402a77623aa0c6e422da543f6ae0", changed: 5611 },
      "w1440-dpr1.25-s1.3": { v138Size: "960x515", kitSize: "960x515", v138Sha256: "c393e31a72dd702e586bbc0cfb2a057d5a85c7044b0acf36dbda7c6f3ac017a7", kitSha256: "d17955e88cc36b26c35c7faeab1e15f96c1d402a77623aa0c6e422da543f6ae0", changed: 5611 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-10", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 601 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 295 px; the end of the sideways bar's thumb, as v1.38's table is 2 px wider (A216): 1 px; 0 px unassigned.", pixels: {
      "w1024-dpr1.25-s2": { v138Size: "935x563", kitSize: "935x563", v138Sha256: "5f529fbc2fc82d4d9ba4b14cfbb48e5d4126975bd291ac0d4046b1d9bcc05824", kitSha256: "d0e3503d539c9d0f63cf00295aaaac8c5226ebeab0b31333647fd8fec8c82dac", changed: 897 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-11", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 2,554 px; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 30,972 px together; 0 px unassigned.", pixels: {
      "w1024-dpr1.5-s0.8": { v138Size: "1122x555", kitSize: "1122x555", v138Sha256: "28bbcca5a7c47da7acd0fd8e2677bd371cc5f027df2a3fddf9bd4f5ab8dd58ae", kitSha256: "f1ce16d9590775d2bc096417a21ce19826876a617d69b4bf6decf2704f3cc176", changed: 33526 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-12", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 4,946 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 290 px; 0 px unassigned.", pixels: {
      "w1024-dpr1.5-s1": { v138Size: "1122x561", kitSize: "1122x561", v138Sha256: "faeed31e2e3bb6adabf2c1d4cc32e61358f271d3f818e4e8d0cd396d92d8eb58", kitSha256: "0d137500a387d2191bcd2e236cd4e8bb7634eff3f41af2e3eff8f4a531eba97f", changed: 5236 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-13", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 4,775 px; the ? label, whose line height is taller than v1.38's (A246): 71 px; the Full screen label, same cause (A246): 566 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 835 px; 0 px unassigned.", pixels: {
      "w1024-dpr1.5-s1.15": { v138Size: "1122x608", kitSize: "1122x608", v138Sha256: "faeadc0527f033e2e3ab103de2b0f2cb33c15bdf4d6950b36543ddb7143976d5", kitSha256: "5efc92cfe31cd087c840021f83c095e16e3abe6497fb35bb34d44daa3fbfd6f2", changed: 6247 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-14", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 5,983 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,068 px; 0 px unassigned.", pixels: {
      "w1024-dpr1.5-s1.3": { v138Size: "1122x618", kitSize: "1122x618", v138Sha256: "e4ca95b2254b0945192e9b78c5de6aefa300f49a5f65496663fb684af27f5af1", kitSha256: "8307fd415ebceffe3e521b57c78c289dca3a1682fec9a850d570eac9c33159dc", changed: 7051 },
      "w1280-dpr1.5-s1.3": { v138Size: "1152x618", kitSize: "1152x618", v138Sha256: "c6ef9cc061953d3f097491e31ec2c0d56be78a8e1f37320cc3aedcaecdcff925", kitSha256: "4b615cc3726f3c56990a01aec960fee7cfa40eb37d74538edcedfaf504a6de00", changed: 7051 },
      "w1440-dpr1.5-s1.3": { v138Size: "1152x618", kitSize: "1152x618", v138Sha256: "c6ef9cc061953d3f097491e31ec2c0d56be78a8e1f37320cc3aedcaecdcff925", kitSha256: "4b615cc3726f3c56990a01aec960fee7cfa40eb37d74538edcedfaf504a6de00", changed: 7051 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-15", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 853 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 2 px; 0 px unassigned.", pixels: {
      "w1024-dpr1.5-s2": { v138Size: "1122x675", kitSize: "1122x675", v138Sha256: "3b6bad21848b490bbd8f1ad8c7dbe0ee6b88f335ce7313f4c97f7fbbeaaa6e67", kitSha256: "14763603bb2c309cee6bd26cde8555e863d7f2c8285d271b8d77b27749070557", changed: 855 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-16", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 327 px more, 8 px fewer; the ? label, whose line height is taller than v1.38's (A246): 71 px; the Full screen label, same cause (A246): 665 px; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 55,733 px together; 0 px unassigned.", pixels: {
      "w1024-dpr2-s0.8": { v138Size: "1496x740", kitSize: "1496x740", v138Sha256: "5ca126cbbc4a59d7776f5fd57ad23b82b30c0e0e6784d314e6f5821f860e4f44", kitSha256: "45fc1d500e86b7302dd458f987037935b968d7aec47758004c3789299dbbda35", changed: 56788 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-17", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 7,949 px; 0 px unassigned.", pixels: {
      "w1024-dpr2-s1": { v138Size: "1496x748", kitSize: "1496x748", v138Sha256: "d400898daf0023f0edb086ec2629e1683a447fce0dc6f589506654efe7f50868", kitSha256: "46ec98e81cea9cc564ae61c76fb9597f8355aa0127ea3324a3fdf758f672b826", changed: 7949 },
      "w1280-dpr2-s1": { v138Size: "1536x748", kitSize: "1536x748", v138Sha256: "61fe621abc582b47450fde6781e6690ba7003c5d63d2927bf0d3c1437b8f6107", kitSha256: "a3d36af4b66ac0d2cc069b63f82e815680cd64b80571d8fa81843c37658d3b56", changed: 7949 },
      "w1440-dpr2-s1": { v138Size: "1536x748", kitSize: "1536x748", v138Sha256: "8d6fe5d59fb27d5cc23fc278391f173509cce359315fd4490f0df50c2725b066", kitSha256: "27d0f65c0581cf6b7f13ef96c71eab05b8f89f5696512d152e01cc2ebcf310fa", changed: 7949 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-17-b", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 1,430 px; 0 px unassigned.", pixels: {
      "w1024-dpr2-s2": { v138Size: "1496x900", kitSize: "1496x900", v138Sha256: "212466be33210ed4f776e0cf54ed6a246c73de422f0fc0bb51924216177c4fac", kitSha256: "b72a1a5a9866c7808dd8cf61ac0667320ddc246328803831276ad185976561ff", changed: 1430 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-18", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 8,557 px; the ? label, whose line height is taller than v1.38's (A246): 128 px; the Full screen label, same cause (A246): 1,067 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,442 px; 0 px unassigned.", pixels: {
      "w1024-dpr2-s1.15": { v138Size: "1496x810", kitSize: "1496x810", v138Sha256: "dab799589c7cca5e5940a299607c5bfa32371664f0d917400d427be06e10ee90", kitSha256: "8589d821633bf7db26c2614ec1b6447b2ae6e28adda503c865ade7a4a018e26c", changed: 11194 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-19", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 9,910 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,756 px; 0 px unassigned.", pixels: {
      "w1024-dpr2-s1.3": { v138Size: "1496x824", kitSize: "1496x824", v138Sha256: "d8734ac49c3af5eb6b40f3c813afd1182a9526de69232b471162c8856d398afd", kitSha256: "41ad341a78bcdb481cf883e1cac2bff00a11e4106f92b769e44dd896535a7f00", changed: 11666 },
      "w1280-dpr2-s1.3": { v138Size: "1536x824", kitSize: "1536x824", v138Sha256: "301db7520133e3db456bf688b8b868b76ee67e472b5a21fc4928cce9a50f401b", kitSha256: "2d4b2e71568c614eab6bb963875a77c01c4edec086b4e73437d51ab15ff95731", changed: 11666 },
      "w1440-dpr2-s1.3": { v138Size: "1536x824", kitSize: "1536x824", v138Sha256: "90dd0d4c75e6a88542ecd0e6c28245d7a4a913ec4928c7fd51794d3d49fef63d", kitSha256: "d624f79e53c38e07d986564141e0484aa526b9dfa687bfeaf7b5a3d90cc6609d", changed: 11666 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-20", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 27 px; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 18,070 px together; 0 px unassigned.", pixels: {
      "w1280-dpr1-s0.8": { v138Size: "768x370", kitSize: "768x370", v138Sha256: "73f947e92ec1638ffee90f4a00dcb57bf473ce0b053a1b957936002dd47d407f", kitSha256: "47b56e1bcaa25e6d0394b0f236c7a1c17675160be1c65261aea28793be5d6285", changed: 18097 },
      "w1440-dpr1-s0.8": { v138Size: "768x370", kitSize: "768x370", v138Sha256: "73f947e92ec1638ffee90f4a00dcb57bf473ce0b053a1b957936002dd47d407f", kitSha256: "47b56e1bcaa25e6d0394b0f236c7a1c17675160be1c65261aea28793be5d6285", changed: 18097 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-21", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 2,902 px; the ? label, whose line height is taller than v1.38's (A246): 39 px; the Full screen label, same cause (A246): 353 px; 0 px unassigned.", pixels: {
      "w1280-dpr1-s1.15": { v138Size: "768x405", kitSize: "768x405", v138Sha256: "c63ee555138087da07664f33aeb81932026a4b57b891963f429723ae26473590", kitSha256: "107777eb796ee13da4648ff5868062737f5f98cefc7bcde556721330f77ce1d7", changed: 3294 },
      "w1440-dpr1-s1.15": { v138Size: "768x405", kitSize: "768x405", v138Sha256: "c63ee555138087da07664f33aeb81932026a4b57b891963f429723ae26473590", kitSha256: "107777eb796ee13da4648ff5868062737f5f98cefc7bcde556721330f77ce1d7", changed: 3294 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-21-b", ...SHEET, state: "multi-sheet-workbook", cause: "The ? label, whose line height is taller than v1.38's (A246): 39 px; the Full screen label, same cause (A246): 353 px; 0 px unassigned.", pixels: {
      "w412-dpr1-s1.15": { v138Size: "392x433", kitSize: "392x433", v138Sha256: "1aa5611d531ea24fa6d2837e5ed940dba4eca835ddf04f4c3c2d68af5b22ae53", kitSha256: "52cb15944ed46ee3b2f06924acd7d375737ca65ac65cdc74563a577946815c50", changed: 392 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-22", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 407 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 864 px; the end of the sideways bar's thumb, as v1.38's table is 2 px wider (A216): 10 px; 0 px unassigned.", pixels: {
      "w1280-dpr1-s2": { v138Size: "768x450", kitSize: "768x450", v138Sha256: "f59733841d04ed9f121476532b03b6405f63b1917d039e889ee466f9c6618b71", kitSha256: "6cd849fa3b5245d2fa0f05dba0d2ae81f8f047b8c54b5bcfad60dfa425ec5ac3", changed: 1281 },
      "w1440-dpr1-s2": { v138Size: "768x450", kitSize: "768x450", v138Sha256: "f59733841d04ed9f121476532b03b6405f63b1917d039e889ee466f9c6618b71", kitSha256: "6cd849fa3b5245d2fa0f05dba0d2ae81f8f047b8c54b5bcfad60dfa425ec5ac3", changed: 1281 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-23", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 111 px; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 30,103 px together; 0 px unassigned.", pixels: {
      "w1280-dpr1.25-s0.8": { v138Size: "960x463", kitSize: "960x463", v138Sha256: "1633dfc93f7273c8a9dce6eddff8672083d134b6dd872ae83d19b3c591afccaf", kitSha256: "1448667077ec0de2eee74ffd1a378dc8597d549215b8e26b6821a08aa54f35c5", changed: 30214 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-24", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 3,538 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 335 px; 0 px unassigned.", pixels: {
      "w1280-dpr1.25-s1": { v138Size: "960x468", kitSize: "960x468", v138Sha256: "758ed1f8385f56562b6cdc81d11a5bdce9b696f0bfc5ccf0c07b5dd7949edcaa", kitSha256: "ab968f26133323a00d3ed5164110cfd25779f3afae1ea2179edca2edab33ad3a", changed: 3873 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-25", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 3,754 px; the ? label, whose line height is taller than v1.38's (A246): 55 px; the Full screen label, same cause (A246): 458 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,037 px; 0 px unassigned.", pixels: {
      "w1280-dpr1.25-s1.15": { v138Size: "960x506", kitSize: "960x506", v138Sha256: "be8203d6cddb3d18809eccbdfd5437e0bbea5e5f76c1e3e534be023aa0d5d977", kitSha256: "78002068dce93dfe7fa6aad50fdaab79b75ed377eb83f68c08fa8dde98a20dd0", changed: 5304 },
      "w1440-dpr1.25-s1.15": { v138Size: "960x506", kitSize: "960x506", v138Sha256: "be8203d6cddb3d18809eccbdfd5437e0bbea5e5f76c1e3e534be023aa0d5d977", kitSha256: "78002068dce93dfe7fa6aad50fdaab79b75ed377eb83f68c08fa8dde98a20dd0", changed: 5304 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-26", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 601 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,420 px; the end of the sideways bar's thumb, as v1.38's table is 2 px wider (A216): 17 px; 0 px unassigned.", pixels: {
      "w1280-dpr1.25-s2": { v138Size: "960x563", kitSize: "960x563", v138Sha256: "4d79b7114f588010fcb6530fea0a6bd780e86be34f72e23ced14e2f1f6531cc9", kitSha256: "7fe3a162f3b75dde06927a6e891772dbd4010b3ebfbf4d609939431eba045ac4", changed: 2038 },
      "w1440-dpr1.25-s2": { v138Size: "960x563", kitSize: "960x563", v138Sha256: "4d79b7114f588010fcb6530fea0a6bd780e86be34f72e23ced14e2f1f6531cc9", kitSha256: "7fe3a162f3b75dde06927a6e891772dbd4010b3ebfbf4d609939431eba045ac4", changed: 2038 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-27", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 2,523 px more, 3 px fewer; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 32,975 px together; 0 px unassigned.", pixels: {
      "w1280-dpr1.5-s0.8": { v138Size: "1152x555", kitSize: "1152x555", v138Sha256: "8fe5ee319d281e98139eb5dad3f4678f1addf2d98c8e9ef72701fbbb64e39c8c", kitSha256: "6c7abe1ac93af69b292c26ee0be92702166d38a004933a0c69392a71024f2ba7", changed: 35495 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-28", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 4,946 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 347 px; 0 px unassigned.", pixels: {
      "w1280-dpr1.5-s1": { v138Size: "1152x561", kitSize: "1152x561", v138Sha256: "d31ca30e887d801076d4cd1bf9d86ff79990fb7b6c2173d2d21d7aa27507fd23", kitSha256: "aa2b523003c6fd37c77bcf4ae18f53f666eb2d028024bab05681e93392f17df0", changed: 5293 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-29", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 4,775 px; the ? label, whose line height is taller than v1.38's (A246): 71 px; the Full screen label, same cause (A246): 566 px; 0 px unassigned.", pixels: {
      "w1280-dpr1.5-s1.15": { v138Size: "1152x608", kitSize: "1152x608", v138Sha256: "c10eeedcbe04ced2f921b7b2c73c2d19c21376e2f54e3a22a87783aa796c6385", kitSha256: "9f972f824ab9c6cfd71ffac25167ff06acd0b91425e6a8e1a46ebafc4b964aff", changed: 5412 },
      "w1440-dpr1.5-s1.15": { v138Size: "1152x608", kitSize: "1152x608", v138Sha256: "c10eeedcbe04ced2f921b7b2c73c2d19c21376e2f54e3a22a87783aa796c6385", kitSha256: "9f972f824ab9c6cfd71ffac25167ff06acd0b91425e6a8e1a46ebafc4b964aff", changed: 5412 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-29-b", ...SHEET, state: "multi-sheet-workbook", cause: "The ? label, whose line height is taller than v1.38's (A246): 71 px; the Full screen label, same cause (A246): 566 px; 0 px unassigned.", pixels: {
      "w412-dpr1.5-s1.15": { v138Size: "588x650", kitSize: "588x650", v138Sha256: "36286ff7ff772a03b352bc1f98b191a4193dae303a74be272ec3003a018fe326", kitSha256: "8c876d95b94a1140e7b88ebaa863a7eec0a23a86ee9f0d1b503634aba95b3c3a", changed: 637 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-30", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 853 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,614 px; the end of the sideways bar's thumb, as v1.38's table is 2 px wider (A216): 16 px; 0 px unassigned.", pixels: {
      "w1280-dpr1.5-s2": { v138Size: "1152x675", kitSize: "1152x675", v138Sha256: "fac43ce81f9d5d79502d304a0525a770c094b92c4119c2c8f387d7fe6f76f81d", kitSha256: "08041bb6f03eb347a5c1c7eb1bc34ef022deb699cd67bb9381a104899336425d", changed: 2483 },
      "w1440-dpr1.5-s2": { v138Size: "1152x675", kitSize: "1152x675", v138Sha256: "fac43ce81f9d5d79502d304a0525a770c094b92c4119c2c8f387d7fe6f76f81d", kitSha256: "08041bb6f03eb347a5c1c7eb1bc34ef022deb699cd67bb9381a104899336425d", changed: 2483 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-31", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 321 px more, 9 px fewer; the ? label, whose line height is taller than v1.38's (A246): 71 px; the Full screen label, same cause (A246): 665 px; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 57,477 px together; 0 px unassigned.", pixels: {
      "w1280-dpr2-s0.8": { v138Size: "1536x740", kitSize: "1536x740", v138Sha256: "1db035e1204d8229e5f591ac1ac726e9bed77e02f21e67be7ee9e8a7e73ce022", kitSha256: "7d95287d7c87aca775b62f6e0a0a97e3a655a04bc94a99ff88ac7485de751bc8", changed: 58525 },
      "w1440-dpr2-s0.8": { v138Size: "1536x740", kitSize: "1536x740", v138Sha256: "1db035e1204d8229e5f591ac1ac726e9bed77e02f21e67be7ee9e8a7e73ce022", kitSha256: "7d95287d7c87aca775b62f6e0a0a97e3a655a04bc94a99ff88ac7485de751bc8", changed: 58525 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-32", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 8,557 px; the ? label, whose line height is taller than v1.38's (A246): 128 px; the Full screen label, same cause (A246): 1,067 px; 0 px unassigned.", pixels: {
      "w1280-dpr2-s1.15": { v138Size: "1536x810", kitSize: "1536x810", v138Sha256: "d3d262c63e960089463f9d02e125295d34c8a666c49f2372dbaf2e091059a911", kitSha256: "9696dc13d7331dde61c7ffe5465300910a002a97960494257f87a2a06522a4a7", changed: 9752 },
      "w1440-dpr2-s1.15": { v138Size: "1536x810", kitSize: "1536x810", v138Sha256: "d3d262c63e960089463f9d02e125295d34c8a666c49f2372dbaf2e091059a911", kitSha256: "9696dc13d7331dde61c7ffe5465300910a002a97960494257f87a2a06522a4a7", changed: 9752 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-32-b", ...SHEET, state: "multi-sheet-workbook", cause: "The ? label, whose line height is taller than v1.38's (A246): 128 px; the Full screen label, same cause (A246): 1,067 px; 0 px unassigned.", pixels: {
      "w412-dpr2-s1.15": { v138Size: "784x866", kitSize: "784x866", v138Sha256: "fa754f07e4eb5d413e68bd74d39526b024c952a3586b85da7e71f3329a5c7ca7", kitSha256: "75fa3697989712a76ef75249a984fd35a9a17c87ffebe13b5f994ab6fbef8c07", changed: 1195 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-33", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 1,430 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 2,518 px; the end of the sideways bar's thumb, as v1.38's table is 2 px wider (A216): 28 px; 0 px unassigned.", pixels: {
      "w1280-dpr2-s2": { v138Size: "1536x900", kitSize: "1536x900", v138Sha256: "a77cc9943f891b3e4a002da0788348d934f9818634336ac8c49df2eb7f7da9b3", kitSha256: "b8e0015fd3e7816a4a6f07d126cbfd6f47406f6975bf6a174efdb4b4ea71c5c6", changed: 3976 },
      "w1440-dpr2-s2": { v138Size: "1536x900", kitSize: "1536x900", v138Sha256: "a77cc9943f891b3e4a002da0788348d934f9818634336ac8c49df2eb7f7da9b3", kitSha256: "b8e0015fd3e7816a4a6f07d126cbfd6f47406f6975bf6a174efdb4b4ea71c5c6", changed: 3976 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-34", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 111 px; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 30,124 px together; 0 px unassigned.", pixels: {
      "w1440-dpr1.25-s0.8": { v138Size: "960x463", kitSize: "960x463", v138Sha256: "5d8b7a09982dfbe98fd5a8b0f453cf793143af1a2be900cc588072a7accfa909", kitSha256: "fe8ff2cb5e6809f944365191baeb1400a50d288bb41f1f0f6401376748a579ed", changed: 30235 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-35", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 3,538 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 385 px; 0 px unassigned.", pixels: {
      "w1440-dpr1.25-s1": { v138Size: "960x468", kitSize: "960x468", v138Sha256: "6f579d2b4447dfaa5aab1bac20b072ed8467b9d9ce052c64424b3f515e15b4ad", kitSha256: "6328447dd63125006902bd0ef017a83d4d7d4427b828cae4f10ac48f1bf835f4", changed: 3923 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-36", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 2,523 px more, 3 px fewer; the 38 px row-number column (A202) and v1.38's sticky cells drawn at another device position (A226), which overlap: 33,000 px together; 0 px unassigned.", pixels: {
      "w1440-dpr1.5-s0.8": { v138Size: "1152x555", kitSize: "1152x555", v138Sha256: "495db8b5ebafa4a407210debdcce0f380a9ddbda804aae5d6bc7d0dc8ad8f7b7", kitSha256: "0608f6d8eda212d48f4efb0760faa4706804693622a8c45016b9a152ee1131ce", changed: 35520 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-37", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 396 px; the ? label, whose line height is taller than v1.38's (A246): 23 px; the Full screen label, same cause (A246): 200 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 326 px; 0 px unassigned.", pixels: {
      "w412-dpr1-s0.8": { v138Size: "392x392", kitSize: "392x392", v138Sha256: "8607e3d5a67422f2de6de5351186adb6c3595d58445b940dea7453940e0771b0", kitSha256: "e29f6e416bf74d27c9284b90b40becaf19c570287117970266e94eebcbcd2d85", changed: 945 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-38", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 160 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 551 px; 0 px unassigned.", pixels: {
      "w412-dpr1-s1": { v138Size: "392x428", kitSize: "392x428", v138Sha256: "24a019d78278418fbeb0e7bde1e9d620ba97480f8751541c5ab238ed1be07072", kitSha256: "efa784adca918f20ca41ee4aa2ee335ce3b70f955ecd80b3e23b67d092229a31", changed: 711 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-39", ...SHEET, state: "multi-sheet-workbook", cause: "The ? label, whose line height is taller than v1.38's (A246): 47 px; the Full screen label, same cause (A246): 390 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 614 px; 0 px unassigned.", pixels: {
      "w412-dpr1-s1.3": { v138Size: "392x463", kitSize: "392x463", v138Sha256: "01ff534bd400749cabf8cd2aa620d2eaec50c0c412dbeb535c0784a883fa7fd3", kitSha256: "963af388b10796aaf3423864fea76efba6d5b8d4f2fef91bb2d592403ddc5a77", changed: 1051 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-40", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 572 px; the ? label, whose line height is taller than v1.38's (A246): 36 px; the Full screen label, same cause (A246): 280 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 4,192 px; with sticky off on both sides 465 px of 4,192 stay, 460 of them in the header's bottom line; 0 px unassigned.", pixels: {
      "w412-dpr1.25-s0.8": { v138Size: "490x490", kitSize: "490x490", v138Sha256: "c646a65c31c6fd91ad9ecd1994dcb622a01ff6329ae3e5373b050db0663eef5f", kitSha256: "9a928a5b4e2c934da0247b4bbac4c15501b9fbdfdb96d9b374d40caa24775019", changed: 5080 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-41", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 221 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,172 px; 0 px unassigned.", pixels: {
      "w412-dpr1.25-s1": { v138Size: "490x535", kitSize: "490x535", v138Sha256: "1e5651b9a0e34783fc244f0abf87e526e2a30218706bc8819b47451d51b7e48b", kitSha256: "ca17cb3bc7b3e47e6064207c88b082a2091395796a0622a3c29147cc87dd4c0a", changed: 1393 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-42", ...SHEET, state: "multi-sheet-workbook", cause: "The ? label, whose line height is taller than v1.38's (A246): 55 px; the Full screen label, same cause (A246): 458 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 775 px; 0 px unassigned.", pixels: {
      "w412-dpr1.25-s1.15": { v138Size: "490x541", kitSize: "490x541", v138Sha256: "9325afc2ffedc08c1d962d21b5e168a32e397ea3f7102fb8c0833c9914774748", kitSha256: "d816ceeb7bc4e73b67b186415cc7792421162ceb259f91f0844573332a9576b7", changed: 1288 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-43", ...SHEET, state: "multi-sheet-workbook", cause: "The ? label, whose line height is taller than v1.38's (A246): 65 px; the Full screen label, same cause (A246): 574 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,124 px; v1.38's own picture has two forms (A255, A264), which differ in 4 px at its frozen corner cell, so the frozen cells count 1,122 or 1,124 px and the whole 1,761 or 1,763; the kit's is always the same; 0 px unassigned.", pixels: {
      "w412-dpr1.25-s1.3": { v138Size: "490x579", kitSize: "490x579", v138Sha256: ["124bad2d2c062796ab58925dc03edc32f2d4dba3336b2dcce1d15f6f349c373c", "d8afe737855ff3da625d4dc731465194d21815dcd95edb05cd8e0a10d97b7d55"], kitSha256: "17bd3b01dad2557aa7bd70f4c39e1d552a9c094ea452049507ca1790972d4ec1", changed: [1761, 1763] },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-44", ...SHEET, state: "multi-sheet-workbook", cause: "The browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 390 px; 0 px unassigned.", pixels: {
      "w412-dpr1.25-s2": { v138Size: "490x678", kitSize: "490x678", v138Sha256: "098ae988e5076a60d96049c5d7f8e37aede5b407f8cc8c9dea990242ebc5667c", kitSha256: "259b16d8c219e3ff6bb292d2b615c783541453fb5b46c5799c842b86d83e4c51", changed: 390 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-45", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 753 px; the ? label, whose line height is taller than v1.38's (A246): 45 px; the Full screen label, same cause (A246): 458 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,556 px; 0 px unassigned.", pixels: {
      "w412-dpr1.5-s0.8": { v138Size: "588x588", kitSize: "588x588", v138Sha256: "5cc9d5a4a6c4fca906056ecc9dfc5c7d35783ff9904cf08b73ec7f234f64f3e7", kitSha256: "81f126db095d0d2a27931b9b2c0e2567af4c739d7445538949b006e522bb9a99", changed: 2812 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-46", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 305 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,320 px; 0 px unassigned.", pixels: {
      "w412-dpr1.5-s1": { v138Size: "588x642", kitSize: "588x642", v138Sha256: "be02b55d6ae7a6b622638d786fb27749fb0c225fb8d44bf12dd9ce9e97f4c1d7", kitSha256: "cde099b29b3b9c8361163ab44a659f04753e2d2e5f50108cd41bb174a3f79299", changed: 1625 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-47", ...SHEET, state: "multi-sheet-workbook", cause: "The ? label, whose line height is taller than v1.38's (A246): 104 px; the Full screen label, same cause (A246): 881 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,768 px; with sticky off on both sides 556 px of 1,768 stay, all in the header's bottom line; 0 px unassigned.", pixels: {
      "w412-dpr1.5-s1.3": { v138Size: "588x695", kitSize: "588x695", v138Sha256: "ccfbd18367e4152d5d348b1debe35540ff1091b17da09a9b51d6e5705b84306b", kitSha256: "5043b9aa53599ae25f94f83a27c6c973ab1da1d221fa99c2e7295c4dec0c749f", changed: 2753 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-49", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 1,152 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 358 px; 0 px unassigned.", pixels: {
      "w412-dpr2-s0.8": { v138Size: "784x784", kitSize: "784x784", v138Sha256: "91f4015627cbc21814cf33d5e58d35e20cef892e4e4bd4578bc65b0b26b11074", kitSha256: "ae2c2d539741a509e7be875b176c5e13f6f22db1181f46846e66262e97856243", changed: 1510 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-50", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 449 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 1,770 px; 0 px unassigned.", pixels: {
      "w412-dpr2-s1": { v138Size: "784x856", kitSize: "784x856", v138Sha256: "63a70400e616a42d0bab28591443e50bc4024cd067eb8059dc63e1ca49c9e98a", kitSha256: "ba8cef4ba383deddef8dd11a35e1002d463155acd51a4203fd06a2060ea9986e", changed: 2219 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-51", ...SHEET, state: "multi-sheet-workbook", cause: "The ? label, whose line height is taller than v1.38's (A246): 144 px; the Full screen label, same cause (A246): 1,290 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 2,011 px; 0 px unassigned.", pixels: {
      "w412-dpr2-s1.3": { v138Size: "784x926", kitSize: "784x926", v138Sha256: "ffa078c1dd0f9fc7de27b6a4b06a0172ee3fb9e02d0cc1391d851d3d1ff93aa7", kitSha256: "7ff3c863ed3e7c86c64e48dc9eba416ffbf3cae2cb3bfc078fb930167db32c8b", changed: 3445 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-52", ...SHEET, state: "multi-sheet-workbook", cause: "The ? label, whose line height is taller than v1.38's (A246): 23 px; the Full screen label, same cause (A246): 200 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 351 px; 0 px unassigned.", pixels: {
      "w412-touch-dpr1-s0.8": { v138Size: "396x392", kitSize: "396x392", v138Sha256: "a54e3772c8535bbeed996231f1a67f019c65267777fcf8077c933bf9b4a970cf", kitSha256: "f8db49520e64a5d9aa8650db1a59c62b2f3402ee6b8caef527de8e23986e5456", changed: 574 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-53", ...SHEET, state: "multi-sheet-workbook", cause: "The browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 213 px; 0 px unassigned.", pixels: {
      "w412-touch-dpr1-s1": { v138Size: "396x428", kitSize: "396x428", v138Sha256: "13c9a4dab324b5704891db9afaa51226658bdc28369a9a86a275f9ae07fa9e57", kitSha256: "766d325543c8dd92ae6c1e41fc266e71474ffc53f753ecdbbd3085087acd0427", changed: 213 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-54", ...SHEET, state: "multi-sheet-workbook", cause: "The ? label, whose line height is taller than v1.38's (A246): 39 px; the Full screen label, same cause (A246): 353 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 200 px; 0 px unassigned.", pixels: {
      "w412-touch-dpr1-s1.15": { v138Size: "396x433", kitSize: "396x433", v138Sha256: "1166ff00f410be6bb69ea33176d5ac91c674dd885b205aa5f83652281c8101f5", kitSha256: "001219f9da58dc9d8f9a535fe64cd8183305bd9722d04947b60f8d738bfee610", changed: 592 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-55", ...SHEET, state: "multi-sheet-workbook", cause: "The ? label, whose line height is taller than v1.38's (A246): 47 px; the Full screen label, same cause (A246): 390 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 562 px; 0 px unassigned.", pixels: {
      "w412-touch-dpr1-s1.3": { v138Size: "396x463", kitSize: "396x463", v138Sha256: "d6391a951a8843b9facd3a335fdd72d118c8ed2bc54738608bf95dd3ed68fd89", kitSha256: "7773d69b578a1142ea735c4cc9e740e27be09f7443f35d0660aacc95ea855c77", changed: 999 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-56", ...SHEET, state: "multi-sheet-workbook", cause: "The browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 16 px; 0 px unassigned.", pixels: {
      "w412-touch-dpr1-s2": { v138Size: "396x542", kitSize: "396x542", v138Sha256: "8b5e5adcead7cfb73a56bb3adb8002e5a0d466a6d1549dbda2e466868cf304a1", kitSha256: "a9e597e96e419a3b0a3e62955b5e82e710a6bf3b68982a7ebd86adb067bcff81", changed: 16 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-57", ...SHEET, state: "multi-sheet-workbook", cause: "The ? label, whose line height is taller than v1.38's (A246): 36 px; the Full screen label, same cause (A246): 280 px; the touch gap cover's edge, one device pixel over the row numbers (A202, A275): 236 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226); the touch gap cover changes single row lines beside them (A202, A275): 1,083 px together; 0 px unassigned.", pixels: {
      "w412-touch-dpr1.25-s0.8": { v138Size: "495x490", kitSize: "495x490", v138Sha256: "1afe14251b9273653695f5347b6c4581d538506f1daad9cba2eea7a929c6cb6b", kitSha256: "a3f7d8d3d1e140f2ad128a11e69929346f0841347464b567e27148c19883c771", changed: 1635 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-58", ...SHEET, state: "multi-sheet-workbook", cause: "The touch gap cover's edge, one device pixel over the row numbers (A202, A275): 270 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226); the touch gap cover changes single row lines beside them (A202, A275): 744 px together; 0 px unassigned.", pixels: {
      "w412-touch-dpr1.25-s1": { v138Size: "495x535", kitSize: "495x535", v138Sha256: "22749961d7c8277fef9c31a92821f90a81021503839d649fd0f603cb39aff908", kitSha256: "0c66e470a7ec0c49af737d7829df148d61e3407accc3356c2933e175200098c6", changed: 1014 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-59", ...SHEET, state: "multi-sheet-workbook", cause: "The ? label, whose line height is taller than v1.38's (A246): 55 px; the Full screen label, same cause (A246): 458 px; the touch gap cover's edge, one device pixel over the row numbers (A202, A275): 284 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226); the touch gap cover changes single row lines beside them (A202, A275): 1,067 px together; 0 px unassigned.", pixels: {
      "w412-touch-dpr1.25-s1.15": { v138Size: "495x541", kitSize: "495x541", v138Sha256: "8394e0caa6078cab1c9b9a8397b74c39fd584fa003f5bccbc47103aaa4c27582", kitSha256: "94d2b0ab3dc3162e7561b28b54a9d89bcb71e58148900f1838130abbe885fd0b", changed: 1864 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-60", ...SHEET, state: "multi-sheet-workbook", cause: "The ? label, whose line height is taller than v1.38's (A246): 65 px; the Full screen label, same cause (A246): 574 px; the touch gap cover's edge, one device pixel over the row numbers (A202, A275): 284 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226); the touch gap cover changes single row lines beside them (A202, A275): 1,754 px together; with freezing and the cover off, the header's bottom line and the selected cell's bottom edge stay (A275): 518 and 83 px, with 3 single edge pixels; 0 px unassigned.", pixels: {
      "w412-touch-dpr1.25-s1.3": { v138Size: "495x579", kitSize: "495x579", v138Sha256: "ac6ba7ee4e788012df574f7ad274e878ed83c968a4ec504162133917b8462852", kitSha256: "39ac8e373fcd247eaa9475255e2f94e3d4801bd3c4a4ed97847bc789861c8262", changed: 2677 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-61", ...SHEET, state: "multi-sheet-workbook", cause: "The touch gap cover's edge, one device pixel over the row numbers (A202, A275): 284 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226); the touch gap cover changes single row lines beside them (A202, A275): 420 px together; 0 px unassigned.", pixels: {
      "w412-touch-dpr1.25-s2": { v138Size: "495x678", kitSize: "495x678", v138Sha256: "ab850232b0f744d88011b77acd9cc16d74e00bd3f7c33150a90dd484de1a9418", kitSha256: "708edb0ea2674c52f8b583f4085979ff7c2e692db1f105381b733e637c510559", changed: 704 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-62", ...SHEET, state: "multi-sheet-workbook", cause: "The ? label, whose line height is taller than v1.38's (A246): 45 px; the Full screen label, same cause (A246): 458 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226); the touch gap cover changes single row lines beside them (A202, A275): 1,676 px together; 0 px unassigned.", pixels: {
      "w412-touch-dpr1.5-s0.8": { v138Size: "594x588", kitSize: "594x588", v138Sha256: "2f5381d95d5d706b33a86ff11facf492ee187fda1f1a15a502ea6e0d817fa8d5", kitSha256: "629d516186cfdf94609285308552118fb6daf4b9b49e5244e09fe63de0565fd6", changed: 2179 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-63", ...SHEET, state: "multi-sheet-workbook", cause: "The browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226); the touch gap cover changes single row lines beside them (A202, A275): 948 px together; 0 px unassigned.", pixels: {
      "w412-touch-dpr1.5-s1": { v138Size: "594x642", kitSize: "594x642", v138Sha256: "b13e0b795d489b965afc435fe5f9406a0950f83d17d27d6c1583467a75b75cae", kitSha256: "bf71741b0986762ec0d59e1a64cc686d29ebac6c49acb498f909bd203fb99ba2", changed: 948 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-64", ...SHEET, state: "multi-sheet-workbook", cause: "The ? label, whose line height is taller than v1.38's (A246): 71 px; the Full screen label, same cause (A246): 566 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226); the touch gap cover changes single row lines beside them (A202, A275): 848 px together; 0 px unassigned.", pixels: {
      "w412-touch-dpr1.5-s1.15": { v138Size: "594x650", kitSize: "594x650", v138Sha256: "0e3a584ec913b3e968958184c73735fe79d2646ecfde0d18a1222ba67195d473", kitSha256: "cfbd22bd70355cb769f8fc5b37cf25a9ee19b959a99baf03e346da42e96b79fe", changed: 1485 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-65", ...SHEET, state: "multi-sheet-workbook", cause: "The ? label, whose line height is taller than v1.38's (A246): 104 px; the Full screen label, same cause (A246): 881 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226); the touch gap cover changes single row lines beside them (A202, A275): 2,244 px together; with freezing and the cover off, the header's bottom line and the selected cell's bottom edge stay (A275): 675 and 99 px; 0 px unassigned.", pixels: {
      "w412-touch-dpr1.5-s1.3": { v138Size: "594x695", kitSize: "594x695", v138Sha256: "d542450ccdd95037204e61f6dad20b47c475b2ebe804d528eee6aa6d3aa55e87", kitSha256: "f14ca58020ef2d71c401535a3eb9ff998471bb00a18a3632eadfc61a4abe2baf", changed: 3229 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-66", ...SHEET, state: "multi-sheet-workbook", cause: "The browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226); the touch gap cover changes single row lines beside them (A202, A275): 340 px together; 0 px unassigned.", pixels: {
      "w412-touch-dpr1.5-s2": { v138Size: "594x813", kitSize: "594x813", v138Sha256: "7ce6521b05296433548a52c5d3d7276c99e4d34488910c163bdcca6d65b323e7", kitSha256: "0366643289e19c2f75ca9863651db5c8250f9c4f1f7286286c332e5b797ad764", changed: 340 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-67", ...SHEET, state: "multi-sheet-workbook", cause: "The browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 772 px; 0 px unassigned.", pixels: {
      "w412-touch-dpr2-s0.8": { v138Size: "792x784", kitSize: "792x784", v138Sha256: "01292c2bfbc045bba7e5b1232bdab3d859d9e4dea8c061b7e9917cc61386367b", kitSha256: "9b91583d2d0b4670b6112c9a4f3505c73cf8f55497ab1715ec58645398713332", changed: 772 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-68", ...SHEET, state: "multi-sheet-workbook", cause: "The browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 813 px; 0 px unassigned.", pixels: {
      "w412-touch-dpr2-s1": { v138Size: "792x856", kitSize: "792x856", v138Sha256: "fd0fe135bcae4d82555f807647666463b829e4afbcb4c72efcd44d7613873bd9", kitSha256: "4469ba8506508c6506a8f187f120076bf935c240161bd455d80a400604183ace", changed: 813 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-69", ...SHEET, state: "multi-sheet-workbook", cause: "The ? label, whose line height is taller than v1.38's (A246): 128 px; the Full screen label, same cause (A246): 1,067 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 736 px; 0 px unassigned.", pixels: {
      "w412-touch-dpr2-s1.15": { v138Size: "792x866", kitSize: "792x866", v138Sha256: "3b7be1410c4e3a8f224f11931079728166c0a448868ac4ddf1588c71a709ad89", kitSha256: "d855bdc89a4926f0ac18c335548296511757046b69fa4901983df603e7348d10", changed: 1931 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-70", ...SHEET, state: "multi-sheet-workbook", cause: "The browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 631 px; 0 px unassigned.", pixels: {
      "w412-touch-dpr2-s1.3": { v138Size: "792x926", kitSize: "792x926", v138Sha256: "516bd6ac30edb9fd90ba99080cfe7636d93be2d43e10aab78d78d9d6733cc5b2", kitSha256: "e46c4aee5d36c7d1e2ee87c6dcf3cbbbf3967054724a11d9d5781b7505c3b92c", changed: 631 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-71", ...SHEET, state: "multi-sheet-workbook", cause: "The browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 52 px; 0 px unassigned.", pixels: {
      "w412-touch-dpr2-s2": { v138Size: "792x1084", kitSize: "792x1084", v138Sha256: "b67d90c3ef959aa5fe9e239817d9d090b9aef899568c0fc61af4edb252f53218", kitSha256: "fe69706a8011f62790d80917b6859d5ed4f60f39fcff247023c7d5b810f831af", changed: 52 },
    } },
    { id: "sheet-multi-sheet-workbook-pixels-w1440-dpr1-5-s1", ...SHEET, state: "multi-sheet-workbook", cause: "Number cells in the text colour, not light (A474): 4,946 px; the browser draws v1.38's sticky sheet cells at another device position; values and boxes equal (A226): 347 px; 0 px unassigned.", pixels: {
      "w1440-dpr1.5-s1": { v138Size: "1152x561", kitSize: "1152x561", v138Sha256: "8880fe1acf4bf35ae1037285d7b4f1b80bc746a28d40bf3497602344909b5af6", kitSha256: "3c2a7bc6b4158777734eeaadbae21dd0f5ba223bdd3824416ea9cb400f3cb4d3", changed: 5293 },
    } },
  ],
};
