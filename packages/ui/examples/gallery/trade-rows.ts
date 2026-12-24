// The rows of the trade operations scene. The component samples keep their own copy, so that each can be copied whole.
import type { J3AllocationSplitItem, J3DocumentGalleryItem, J3DocumentViewerPage, J3LedgerItem, J3ReconcileRecord } from "@j3w1/ui";
import photo from "../assets/carton-photo.svg";
import pdf from "../assets/document-pdf.svg";
import receiptPicture from "../assets/document-receipt.svg";
import sheet from "../assets/document-sheet.svg";
import text from "../assets/document-text.svg";

export const costs: readonly J3AllocationSplitItem[] = [
  { id: "goods", label: "Inventory goods", amount: 64200, color: "money-in" },
  { id: "freight", label: "Ocean freight", amount: 18400, color: "gold" },
  { id: "customs", label: "Duties & customs", amount: 9850, color: "violet" },
  { id: "fx", label: "FX reserve buffer", amount: 6100, color: "rose" },
  { id: "fees", label: "Bank & desk fees", amount: 1450, color: "accent" },
];

export const documents: readonly J3DocumentGalleryItem[] = [
  { id: "doc-w12", type: "PDF", kind: "wire", title: "W12 · SWIFT transfer acknowledgment", parties: "Alderstone Sample Bank · Bramblequay Freight Ltd", date: "Dec 14", account: "•••• 4812", amount: 18400, currency: "USD", status: "ok", statusLabel: "Matched · R12", thumb: pdf, redacted: true, version: "v1", pages: 3 },
  { id: "doc-r12", type: "PNG", kind: "receipt", title: "R12 · Incoming bank credit slip", parties: "Coralbay Sample Bank · Bramblequay Freight Ltd", date: "Dec 14", account: "•••• 9034", amount: 18400, currency: "USD", status: "ok", statusLabel: "Linked to W12", thumb: receiptPicture, redacted: true, version: "v1" },
  { id: "doc-w15", type: "PDF", kind: "wire", title: "W15 · Customs prepayment debit advice", parties: "Alderstone Sample Bank · Larkspur Port Clearing", date: "Dec 14", account: "•••• 4812", amount: 9200, currency: "USD", status: "waiting", statusLabel: "Awaiting receipt", thumb: pdf, redacted: true, version: "v1", pages: 2 },
  { id: "doc-st2", type: "JPG", kind: "statement", title: "Bramblequay settlement statement (rev 2)", parties: "M. Soto · Bramblequay · Case HL-2026-14", date: "Dec 13", account: "•••• 4812", amount: 64200, currency: "USD", status: "ok", statusLabel: "Consistent · 4 wires", thumb: receiptPicture, redacted: true, version: "v2" },
  { id: "doc-st1", type: "PNG", kind: "statement", title: "Bramblequay settlement statement (rev 1)", parties: "M. Soto · Bramblequay · Case HL-2026-14", date: "Dec 11", account: "•••• 4812", amount: 63800, currency: "USD", status: "idle", statusLabel: "Superseded by rev 2", supersededBy: "rev 2 (doc-st2)", thumb: receiptPicture, redacted: true, version: "v1" },
  { id: "doc-xl1", type: "XLSX", kind: "sheet", title: "December container goods workbook", parties: "Tallowbox Packaging Co · Case HL-2026-14", date: "Dec 13", account: "•••• 7710", amount: 226350, currency: "CNY", status: "ok", statusLabel: "Goods base confirmed", thumb: sheet, redacted: true, version: "v1" },
  { id: "doc-tx1", type: "TEXT", kind: "note", title: "Supplier payment instruction · Tallowbox", parties: "Tallowbox Packaging Co · R. Chen", date: "Dec 12", account: "•••• 7710", amount: 4320.5, currency: "USD", status: "warning", statusLabel: "Partial · $25 fee", thumb: text, redacted: true, version: "v1" },
  { id: "doc-im1", type: "JPG", kind: "photo", title: "Carton lot HL-14 warehouse intake photo", parties: "North Pier Logistics · Bay 4", date: "Dec 14", account: "•••• 4812", amount: 0, currency: "USD", status: "ok", statusLabel: "42 cartons verified", thumb: photo, redacted: false, version: "v1" },
];

export const pages: readonly J3DocumentViewerPage[] = [
  {
    page: 1, label: "Settlement cover & wire summary",
    header: "BRAMBLEQUAY FREIGHT LTD · COMMERCIAL SETTLEMENT PACK",
    ref: "CASE HL-2026-14 · REV 2 · DEC 14, 2026",
    blocks: [
      { title: "Parties & accounts", lines: [
        "Sender: North Pier Trading LLC · Alderstone Sample Bank · Acct •••• 4812",
        "Beneficiary: Bramblequay Freight Ltd · Coralbay Sample Bank · Acct •••• 9034",
        "Reference: MT-8821 · Ocean Container Batch HL-Alpha (42 cartons)",
      ] },
      { title: "Amount breakdown", lines: [
        "Container deposit wire (W12): $18,400.00 USD · Matched to Receipt R12",
        "Customs prepayment (W15): $9,200.00 USD · Awaiting beneficiary slip",
        "Total confirmed to date: $64,200.00 USD (FX reference 7.2485 CNY/USD)",
      ] },
    ],
    footer: "Page 1 of 3 · Invented sample document · j3w1/theme 5.0",
  },
  {
    page: 2, label: "Wire MT103 fields & bank stamp",
    header: "ALDERSTONE SAMPLE BANK · OUTGOING WIRE ACKNOWLEDGMENT (W12)",
    ref: "MT103-8821 · VALUE DATE DEC 14, 2026",
    blocks: [
      { title: "SWIFT field extract", lines: [
        ":20: Sender Reference: HL20261214-W12",
        ":32A: Value Date / Currency / Amount: Dec 14 · USD 18,400.00",
        ":50K: Ordering Customer: NORTH PIER TRADING LLC · ACCT •••• 4812",
        ":59: Beneficiary: BRAMBLEQUAY FREIGHT LTD · ACCT •••• 9034",
        ":71A: Details of Charges: OUR (sender covers lifting fee)",
      ] },
      { title: "Verification check", lines: [
        "Beneficiary credit confirmed 14:08 local time (Receipt RCPT-4409).",
        "Zero variance between wire debit and credited settlement.",
      ] },
    ],
    footer: "Page 2 of 3 · Invented sample document · j3w1/theme 5.0",
  },
  {
    page: 3, label: "Container manifest & sign-off",
    header: "NORTH PIER LOGISTICS · PACKING & CLEARANCE ANNEX",
    ref: "MANIFEST HL-14 · 42 CARTONS · 1,480 KG",
    blocks: [
      { title: "Carton lot summary", lines: [
        "Lot A (Cartons 01–24): Ceramic display ware · Tallowbox Packaging Co",
        "Lot B (Cartons 25–42): Retail shelving hardware · Larkspur Port Clearing",
        "Inspection note: Seals intact at Bay 4 intake check, 14:02.",
      ] },
      { title: "Sign-off", lines: [
        "Prepared by: M. Soto · Reviewed by: D. Paredes · Status: Ready for dispatch",
      ] },
    ],
    footer: "Page 3 of 3 · Invented sample document · j3w1/theme 5.0",
  },
];

export const earlierPages: readonly J3DocumentViewerPage[] = [
  {
    page: 1, label: "Settlement cover (rev 1 · superseded)",
    header: "BRAMBLEQUAY FREIGHT LTD · COMMERCIAL SETTLEMENT PACK (REV 1)",
    ref: "CASE HL-2026-14 · REV 1 · DEC 11, 2026 · SUPERSEDED",
    blocks: [
      { title: "Parties & accounts", lines: [
        "Sender: North Pier Trading LLC · Alderstone Sample Bank · Acct •••• 4812",
        "Beneficiary: Bramblequay Freight Ltd · Coralbay Sample Bank · Acct •••• 9034",
        "Reference: MT-8821 · Ocean Container Batch HL-Alpha (40 cartons)",
      ] },
      { title: "Amount breakdown (rev 1)", lines: [
        "Container deposit wire (W12): $18,000.00 USD (updated +$400 in rev 2)",
        "Customs prepayment (W15): $9,200.00 USD · Pending",
        "Total stated in rev 1: $63,800.00 USD",
      ] },
    ],
    footer: "Page 1 of 3 · Superseded draft · j3w1/theme 5.0",
  },
  pages[1],
  pages[2],
];

export const wire: J3ReconcileRecord = {
  kind: "Wire W12",
  ref: "MT103-8821",
  title: "Bramblequay deposit wire",
  party: "Alderstone Sample Bank · •••• 4812",
  date: "Dec 14",
  amount: 18400,
  currency: "USD",
};

export const receipt: J3ReconcileRecord = {
  kind: "Receipt R12",
  ref: "RCPT-4409",
  title: "Bramblequay incoming credit",
  party: "Coralbay Sample Bank · •••• 9034",
  date: "Dec 14",
  amount: 18400,
  currency: "USD",
};

export const movements: readonly J3LedgerItem[] = [
  { id: "mv-1", day: "Today · Dec 14", title: "Container deposit settlement", counterparty: "Bramblequay Freight Ltd", time: "14:08", kind: "out", amount: 18400, currency: "USD", status: "matched", statusLabel: "Matched · R12", evidence: "Wire #W12", evidenceHref: "#main", showCode: false },
  { id: "mv-2", day: "Today · Dec 14", title: "Inbound retail sweep", counterparty: "Larkspur Port Clearing", time: "11:42", kind: "in", amount: 26500, currency: "USD", status: "settled", statusLabel: "Settled", evidence: "Receipt #R09", evidenceHref: "#main", showCode: false },
  { id: "mv-3", day: "Today · Dec 14", title: "FX conversion USD → CNY", counterparty: "Alderstone Treasury Desk", time: "09:15", kind: "exchange", amount: 10000, currency: "USD", status: "pending", statusLabel: "Pending", initials: "MT", showCode: true },
  { id: "mv-4", day: "Yesterday · Dec 13", title: "Carton printing balance", counterparty: "Tallowbox Packaging Co", time: "17:20", kind: "out", amount: 4320.5, currency: "USD", status: "matched", statusLabel: "Matched", evidence: "Inv #SP-441", evidenceHref: "#main", showCode: false },
  { id: "mv-5", day: "Yesterday · Dec 13", title: "Customs brokerage hold", counterparty: "Pacific Basin Agency", time: "15:05", kind: "fee", amount: 640, currency: "USD", status: "declined", statusLabel: "Declined", initials: "PB", showCode: false },
  { id: "mv-6", day: "Yesterday · Dec 13", title: "Distributor invoice settle", counterparty: "L. Morales · West Coast", time: "10:30", kind: "in", amount: 12950, currency: "USD", status: "settled", statusLabel: "Settled", initials: "LM", showCode: false },
];
