import type { J3DocumentViewerPage } from "../../src/index";

// Invented sample document for the J3DocumentViewer browser fixtures.
export const PAGES: J3DocumentViewerPage[] = [
  {
    page: 1, label: "Settlement cover & wire summary", header: "BRAMBLEQUAY FREIGHT LTD · COMMERCIAL SETTLEMENT PACK", ref: "CASE HL-2026-14 · REV 2",
    blocks: [
      { title: "Parties & accounts", lines: ["Sender: North Pier Trading LLC · Acct •••• 4812", "Beneficiary: Bramblequay Freight Ltd · Acct •••• 9034"] },
      { title: "Amount breakdown", lines: Array.from({ length: 14 }, (_, index) => `Wire W${index + 1}: $18,400.00 USD · Matched to Receipt R${index + 1}`) },
    ],
    footer: "Page 1 of 3 · Invented sample document",
  },
  {
    page: 2, label: "Wire MT103 fields & bank stamp", header: "ALDERSTONE SAMPLE BANK · OUTGOING WIRE", ref: "MT103-8821",
    blocks: [{ title: "SWIFT field extract", lines: [":59: Beneficiary: BRAMBLEQUAY FREIGHT LTD", ":71A: Details of Charges: OUR"] }],
    footer: "Page 2 of 3 · Invented sample document",
  },
  {
    page: 3, label: "Container manifest & sign-off", header: "NORTH PIER LOGISTICS · PACKING ANNEX", ref: "MANIFEST HL-14",
    blocks: [{ title: "Carton lot summary", lines: ["Lot A (Cartons 01–24): Ceramic display ware"] }],
    footer: "Page 3 of 3 · Invented sample document",
  },
];
export const EARLIER: J3DocumentViewerPage[] = [{ ...PAGES[0]!, ref: "CASE HL-2026-14 · REV 1" }];
