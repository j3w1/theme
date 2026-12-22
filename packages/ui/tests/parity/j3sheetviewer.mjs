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
      kit: "#pf-sheet-viewer",
      parts: {
        bar: ".dv-bar, .j3-sheet-viewer-bar",
        "copy-selection-icon": ":is(.dv-bar button[aria-label='Copy selection'], .j3-sheet-viewer-bar button[aria-label='Copy selection']) svg",
        "copy-sheet-icon": ":is(.dv-bar button[aria-label='Copy sheet'], .j3-sheet-viewer-bar button[aria-label='Copy sheet']) svg",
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
  allow: [],
};
