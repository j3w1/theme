// J3BarcodeLabel against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C5 row 11 draws four states in the page's States card:
//   1. Product barcode · Chinese category (40 × 20 mm)
//   2. Product barcode · Spanish (40 × 20 mm)
//   3. Carton mark (base code, 148.5 × 105 mm)
//   4. Pattern mismatch · restricted to digits (role="alert" error caption, canvas hidden)
// Note: D-064 color.v5.print-surface (#ffffff) lands on v5 via parallel PR #313 (c5-00-roles).
// Until #313 is merged into this branch, --color-v5-print-surface is unset in exports/tokens.css so
// computed background-color on <canvas> is transparent while painted canvas pixels remain white (#fff).
// No allow-list entry is added to hide that difference; it resolves automatically once #313 merges.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-barcode-label`;
const kit = "#parity-barcode";

export default {
  id: "j3barcodelabel",
  route: "/components/j3barcodelabel/",
  v138: { hash: "j3barcodelabel" },
  kit: {
    fixture: "/tests/browser/parity-barcode.ts",
    component: "J3BarcodeLabel",
    props: { id: "parity-barcode" },
    width: "container",
  },
  parts: {
    root: ":scope",
    canvas: ":scope > canvas",
    caption: ":scope > figcaption",
  },
  states: {
    barcodeZh: {
      inventory: "Product barcode · Chinese category",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { kind: "barcode", code: "NP00012345A", name: "Taza de cerámica roja 350 ml", category: "陶瓷杯", language: "zh" },
    },
    barcodeEs: {
      inventory: "Product barcode · Spanish",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { kind: "barcode", code: "NP00012345A", name: "Taza de cerámica roja 350 ml", category: "Tazas", language: "es" },
    },
    cartonMark: {
      inventory: "Carton mark (base code)",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { kind: "mark", code: "NP00012345", name: "Taza de cerámica roja 350 ml", category: "陶瓷杯", language: "es" },
    },
    patternMismatch: {
      inventory: "Pattern mismatch · restricted to digits",
      drive: "rest",
      v138: unit(4),
      kit,
      props: { kind: "barcode", code: "NP123", pattern: "[0-9]+", name: "Taza", language: "es" },
    },
  },
  allow: [],
};
