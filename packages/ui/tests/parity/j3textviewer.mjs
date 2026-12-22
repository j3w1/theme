// J3TextViewer against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C5 row 9: Wrapped with line numbers, Loading, Empty and Error in #states.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-text-viewer`;

// v1.38's docTextSample (documents-samples.js:205).
const text = [
  "SUPPLIER PAYMENT INSTRUCTION · CASE HL-2026-14",
  "Date: Dec 12, 2026 · 16:40 local time",
  "Supplier: Tallowbox Packaging Co (contact: R. Chen)",
  "Invoice: INV-SP-441 · Carton printing & export box balance",
  "------------------------------------------------------------",
  "Beneficiary Bank: East Bay Bank · Branch 042",
  "Account (masked): •••• 7710",
  "Amount due: $4,320.50 USD",
  "Expected intermediary lifting fee: $25.00 USD",
  "------------------------------------------------------------",
  "Verification log:",
  '1. Verified invoice line count against workbook sheet "Container Goods".',
  "2. Wire W14 initiated Dec 13 via Alderstone Sample Bank (MT103-8910).",
  "3. Receipt R14 credited $4,295.50 USD — flagged Partial ($25.00 fee).",
].join("\n");

export default {
  id: "j3textviewer",
  route: "/components/j3textviewer/",
  v138: { hash: "j3textviewer" },
  kit: {
    fixture: "/tests/browser/parity-text-viewer.ts",
    component: "J3TextViewer",
    width: "container",
    props: {},
  },
  parts: { root: ":scope" },
  states: {
    wrapped: {
      inventory: "Wrapped with line numbers",
      drive: "rest",
      v138: unit(1),
      kit: "#pf-text-viewer",
      parts: {
        bar: ".dv-bar, .j3-text-viewer-bar",
        "copy-icon": ":is(.dv-bar button[aria-label='Copy text'], .j3-text-viewer-bar button[aria-label='Copy text']) svg",
        body: ".tv-body, .j3-text-viewer-body",
        "line-number": ":is(.tv-line, .j3-text-viewer-line):first-child > :is(.tv-ln, .j3-text-viewer-number)",
        line: ":is(.tv-line, .j3-text-viewer-line):first-child > :is(.tv-txt, .j3-text-viewer-text)",
      },
      props: { title: "tallowbox-payment-instruction.txt", text },
    },
    loading: {
      inventory: "Loading",
      drive: "rest",
      v138: unit(2),
      kit: "#pf-text-viewer",
      props: { loading: true },
    },
    empty: {
      inventory: "Empty",
      drive: "rest",
      v138: unit(3),
      kit: "#pf-text-viewer",
      props: { title: "empty.txt", text: "" },
    },
    error: {
      inventory: "Error",
      drive: "rest",
      v138: unit(4),
      kit: "#pf-text-viewer",
      props: { error: "Unable to load text file." },
    },
  },
  allow: [],
};
