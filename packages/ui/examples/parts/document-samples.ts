/* v1.38's invented settlement pack and workbook, shared by the document and sheet viewers' Examples and States sections. */
import type { J3DocumentGalleryItem, J3DocumentViewerPage, J3Sheet } from "@j3w1/ui";
import photo from "../assets/carton-photo.svg";
import pdf from "../assets/document-pdf.svg";
import receipt from "../assets/document-receipt.svg";
import sheet from "../assets/document-sheet.svg";
import text from "../assets/document-text.svg";

export const settlementPages: readonly J3DocumentViewerPage[] = [
  {
    page: 1,
    label: "Settlement cover & wire summary",
    header: "BRAMBLEQUAY FREIGHT LTD · COMMERCIAL SETTLEMENT PACK",
    ref: "CASE HL-2026-14 · REV 2 · DEC 14, 2026",
    blocks: [
      {
        title: "Parties & accounts",
        lines: [
          "Sender: North Pier Trading LLC · Alderstone Sample Bank · Acct •••• 4812",
          "Beneficiary: Bramblequay Freight Ltd · Coralbay Sample Bank · Acct •••• 9034",
          "Reference: MT-8821 · Ocean Container Batch HL-Alpha (42 cartons)",
        ],
      },
      {
        title: "Amount breakdown",
        lines: [
          "Container deposit wire (W12): $18,400.00 USD · Matched to Receipt R12",
          "Customs prepayment (W15): $9,200.00 USD · Awaiting beneficiary slip",
          "Total confirmed to date: $64,200.00 USD (FX reference 7.2485 CNY/USD)",
        ],
      },
    ],
    footer: "Page 1 of 3 · Invented sample document · j3w1/theme 5.0",
  },
  {
    page: 2,
    label: "Wire MT103 fields & bank stamp",
    header: "ALDERSTONE SAMPLE BANK · OUTGOING WIRE ACKNOWLEDGMENT (W12)",
    ref: "MT103-8821 · VALUE DATE DEC 14, 2026",
    blocks: [
      {
        title: "SWIFT field extract",
        lines: [
          ":20: Sender Reference: HL20261214-W12",
          ":32A: Value Date / Currency / Amount: Dec 14 · USD 18,400.00",
          ":50K: Ordering Customer: NORTH PIER TRADING LLC · ACCT •••• 4812",
          ":59: Beneficiary: BRAMBLEQUAY FREIGHT LTD · ACCT •••• 9034",
          ":71A: Details of Charges: OUR (sender covers lifting fee)",
        ],
      },
      {
        title: "Verification check",
        lines: [
          "Beneficiary credit confirmed 14:08 local time (Receipt RCPT-4409).",
          "Zero variance between wire debit and credited settlement.",
        ],
      },
    ],
    footer: "Page 2 of 3 · Invented sample document · j3w1/theme 5.0",
  },
  {
    page: 3,
    label: "Container manifest & sign-off",
    header: "NORTH PIER LOGISTICS · PACKING & CLEARANCE ANNEX",
    ref: "MANIFEST HL-14 · 42 CARTONS · 1,480 KG",
    blocks: [
      {
        title: "Carton lot summary",
        lines: [
          "Lot A (Cartons 01–24): Ceramic display ware · Tallowbox Packaging Co",
          "Lot B (Cartons 25–42): Retail shelving hardware · Larkspur Port Clearing",
          "Inspection note: Seals intact at Bay 4 intake check, 14:02.",
        ],
      },
      {
        title: "Sign-off",
        lines: [
          "Prepared by: M. Soto · Reviewed by: D. Paredes · Status: Ready for dispatch",
        ],
      },
    ],
    footer: "Page 3 of 3 · Invented sample document · j3w1/theme 5.0",
  },
];

/* The superseded revision: only its first page differs. */
export const earlierSettlementPages: readonly J3DocumentViewerPage[] = [
  {
    page: 1,
    label: "Settlement cover (rev 1 · superseded)",
    header: "BRAMBLEQUAY FREIGHT LTD · COMMERCIAL SETTLEMENT PACK (REV 1)",
    ref: "CASE HL-2026-14 · REV 1 · DEC 11, 2026 · SUPERSEDED",
    blocks: [
      {
        title: "Parties & accounts",
        lines: [
          "Sender: North Pier Trading LLC · Alderstone Sample Bank · Acct •••• 4812",
          "Beneficiary: Bramblequay Freight Ltd · Coralbay Sample Bank · Acct •••• 9034",
          "Reference: MT-8821 · Ocean Container Batch HL-Alpha (40 cartons)",
        ],
      },
      {
        title: "Amount breakdown (rev 1)",
        lines: [
          "Container deposit wire (W12): $18,000.00 USD (updated +$400 in rev 2)",
          "Customs prepayment (W15): $9,200.00 USD · Pending",
          "Total stated in rev 1: $63,800.00 USD",
        ],
      },
    ],
    footer: "Page 1 of 3 · Superseded draft · j3w1/theme 5.0",
  },
  ...settlementPages.slice(1),
];

/* The workbook of the sheet viewer's Examples and States, as in v1.38. */
export const goodsWorkbook: readonly J3Sheet[] = [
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

/* The documents shown by the gallery and the card, as in v1.38. */
export const documents: readonly J3DocumentGalleryItem[] = [
  { id: "doc-w12", type: "PDF", kind: "wire", title: "W12 · SWIFT transfer acknowledgment", parties: "Alderstone Sample Bank · Bramblequay Freight Ltd", date: "Dec 14", account: "•••• 4812", amount: 18400, currency: "USD", status: "ok", statusLabel: "Matched · R12", thumb: pdf, redacted: true, version: "v1", pages: 3 },
  { id: "doc-r12", type: "PNG", kind: "receipt", title: "R12 · Incoming bank credit slip", parties: "Coralbay Sample Bank · Bramblequay Freight Ltd", date: "Dec 14", account: "•••• 9034", amount: 18400, currency: "USD", status: "ok", statusLabel: "Linked to W12", thumb: receipt, redacted: true, version: "v1" },
  { id: "doc-w15", type: "PDF", kind: "wire", title: "W15 · Customs prepayment debit advice", parties: "Alderstone Sample Bank · Larkspur Port Clearing", date: "Dec 14", account: "•••• 4812", amount: 9200, currency: "USD", status: "waiting", statusLabel: "Awaiting receipt", thumb: pdf, redacted: true, version: "v1", pages: 2 },
  { id: "doc-st2", type: "JPG", kind: "statement", title: "Bramblequay settlement statement (rev 2)", parties: "M. Soto · Bramblequay · Case HL-2026-14", date: "Dec 13", account: "•••• 4812", amount: 64200, currency: "USD", status: "ok", statusLabel: "Consistent · 4 wires", thumb: receipt, redacted: true, version: "v2" },
  { id: "doc-st1", type: "PNG", kind: "statement", title: "Bramblequay settlement statement (rev 1)", parties: "M. Soto · Bramblequay · Case HL-2026-14", date: "Dec 11", account: "•••• 4812", amount: 63800, currency: "USD", status: "idle", statusLabel: "Superseded by rev 2", supersededBy: "rev 2 (doc-st2)", thumb: receipt, redacted: true, version: "v1" },
  { id: "doc-xl1", type: "XLSX", kind: "sheet", title: "December container goods workbook", parties: "Tallowbox Packaging Co · Case HL-2026-14", date: "Dec 13", account: "•••• 7710", amount: 226350, currency: "CNY", status: "ok", statusLabel: "Goods base confirmed", thumb: sheet, redacted: true, version: "v1" },
  { id: "doc-tx1", type: "TEXT", kind: "note", title: "Supplier payment instruction · Tallowbox", parties: "Tallowbox Packaging Co · R. Chen", date: "Dec 12", account: "•••• 7710", amount: 4320.5, currency: "USD", status: "warning", statusLabel: "Partial · $25 fee", thumb: text, redacted: true, version: "v1" },
  { id: "doc-im1", type: "JPG", kind: "photo", title: "Carton lot HL-14 warehouse intake photo", parties: "North Pier Logistics · Bay 4", date: "Dec 14", account: "•••• 4812", amount: 0, currency: "USD", status: "ok", statusLabel: "42 cartons verified", thumb: photo, redacted: false, version: "v1" },
];

/* The same documents with only the properties J3DocumentCard has. */
export const documentCards = documents.map(({ kind: _kind, version: _version, pages: _pages, ...card }) => card);
