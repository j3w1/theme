// J3DocumentGallery against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C5 row 3: Grid view · multi-select, List view, Loading, Error in #states.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-doc-gallery`;
const svgUri = (w, h, body) =>
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);

const docThumbPdf = svgUri(320, 200, `
  <rect width="320" height="200" fill="#0d0707"/>
  <rect x="34" y="16" width="252" height="168" fill="#160b0b" stroke="#482b2b" stroke-width="1"/>
  <rect x="50" y="30" width="96" height="8" rx="1" fill="#f4eeee"/>
  <rect x="210" y="30" width="58" height="8" rx="1" fill="#f73f35" opacity="0.75"/>
  <rect x="50" y="48" width="218" height="2" fill="#482b2b"/>
  <rect x="50" y="60" width="140" height="6" rx="1" fill="#ffa2a7" opacity="0.7"/>
  <rect x="50" y="74" width="180" height="5" rx="1" fill="#b06f73" opacity="0.6"/>
  <rect x="50" y="92" width="218" height="28" fill="#0d0707" stroke="#241414"/>
  <rect x="60" y="102" width="84" height="6" rx="1" fill="#82d9a0" opacity="0.8"/>
  <rect x="196" y="102" width="60" height="6" rx="1" fill="#f4eeee" opacity="0.85"/>
  <rect x="50" y="132" width="120" height="5" rx="1" fill="#b06f73" opacity="0.5"/>
  <rect x="50" y="146" width="160" height="5" rx="1" fill="#b06f73" opacity="0.4"/>
  <rect x="50" y="160" width="92" height="5" rx="1" fill="#b06f73" opacity="0.4"/>
`);

const docThumbReceipt = svgUri(320, 200, `
  <rect width="320" height="200" fill="#0d0707"/>
  <rect x="26" y="14" width="268" height="172" fill="#140b0b" stroke="#482b2b"/>
  <rect x="40" y="28" width="110" height="7" fill="#f4eeee"/>
  <rect x="40" y="44" width="240" height="1" fill="#241414"/>
  <g fill="#241414">
    <rect x="40" y="56" width="76" height="16"/><rect x="122" y="56" width="158" height="16"/>
    <rect x="40" y="78" width="76" height="16"/><rect x="122" y="78" width="158" height="16"/>
    <rect x="40" y="100" width="76" height="16"/><rect x="122" y="100" width="158" height="16"/>
  </g>
  <rect x="130" y="61" width="90" height="5" fill="#ffa2a7" opacity="0.75"/>
  <rect x="130" y="83" width="118" height="5" fill="#82d9a0" opacity="0.85"/>
  <rect x="130" y="105" width="72" height="5" fill="#f4eeee" opacity="0.7"/>
  <circle cx="242" cy="148" r="20" fill="none" stroke="#82d9a0" stroke-width="1.5" opacity="0.75"/>
  <path d="M234 148l5 5 11-11" fill="none" stroke="#82d9a0" stroke-width="2" stroke-linecap="round"/>
`);

const docThumbSheet = svgUri(320, 200, `
  <rect width="320" height="200" fill="#0d0707"/>
  <g stroke="#241414" stroke-width="1" fill="none">
    <rect x="24" y="20" width="272" height="160"/>
    <path d="M24 46H296M24 72H296M24 98H296M24 124H296M24 150H296"/>
    <path d="M84 20V180M162 20V180M230 20V180"/>
  </g>
  <rect x="25" y="21" width="270" height="24" fill="#160b0b"/>
  <rect x="34" y="30" width="38" height="5" fill="#ffa2a7"/>
  <rect x="94" y="30" width="52" height="5" fill="#ffa2a7"/>
  <rect x="172" y="30" width="44" height="5" fill="#ffa2a7"/>
  <rect x="240" y="30" width="42" height="5" fill="#ffa2a7"/>
  <rect x="240" y="56" width="40" height="5" fill="#82d9a0" opacity="0.8"/>
  <rect x="240" y="82" width="34" height="5" fill="#82d9a0" opacity="0.8"/>
  <rect x="240" y="108" width="44" height="5" fill="#f07178" opacity="0.8"/>
  <rect x="240" y="134" width="38" height="5" fill="#82d9a0" opacity="0.8"/>
  <rect x="240" y="160" width="46" height="6" fill="#f4eeee"/>
`);

const docThumbText = svgUri(320, 200, `
  <rect width="320" height="200" fill="#0d0707"/>
  <rect x="28" y="22" width="264" height="156" fill="#120909" stroke="#241414"/>
  <rect x="44" y="40" width="112" height="6" fill="#f4eeee" opacity="0.85"/>
  <rect x="44" y="58" width="196" height="5" fill="#b06f73" opacity="0.65"/>
  <rect x="44" y="72" width="170" height="5" fill="#b06f73" opacity="0.65"/>
  <rect x="44" y="92" width="144" height="18" fill="#420f0c" stroke="#7d1310"/>
  <rect x="52" y="98" width="102" height="5" fill="#ffa2a7"/>
  <rect x="44" y="124" width="212" height="5" fill="#b06f73" opacity="0.5"/>
  <rect x="44" y="138" width="154" height="5" fill="#b06f73" opacity="0.5"/>
  <rect x="44" y="152" width="90" height="5" fill="#82d9a0" opacity="0.7"/>
`);

const docThumbPhoto = svgUri(640, 420, `
  <rect width="640" height="420" fill="#0d0707"/>
  <rect x="28" y="24" width="584" height="372" fill="#140b0b" stroke="#482b2b" stroke-width="2"/>
  <g stroke="#e99499" stroke-width="2" fill="none" stroke-linejoin="round">
    <path d="M120 140L320 68L520 140L320 212Z"/>
    <path d="M120 140V304L320 376V212"/>
    <path d="M520 140V304L320 376"/>
    <path d="M220 104L420 176V250" stroke="#b06f73"/>
  </g>
  <rect x="148" y="218" width="110" height="54" fill="#000" stroke="#f73f35" stroke-width="1.5"/>
  <text x="160" y="240" fill="#f4eeee" font-family="monospace" font-size="13" font-weight="700">LOT HL-14</text>
  <text x="160" y="258" fill="#82d9a0" font-family="monospace" font-size="11">42 CARTONS</text>
  <text x="48" y="54" fill="#ffa2a7" font-family="monospace" font-size="12">WAREHOUSE INTAKE · BAY 4 · 14:02</text>
`);

const docSampleCards = [
  { id: "doc-w12", type: "PDF", kind: "wire", title: "W12 · SWIFT transfer acknowledgment", parties: "Alderstone Sample Bank · Bramblequay Freight Ltd", date: "Dec 14", account: "•••• 4812", amount: 18400, currency: "USD", status: "ok", statusLabel: "Matched · R12", thumb: docThumbPdf, redacted: true, version: "v1", pages: 3 },
  { id: "doc-r12", type: "PNG", kind: "receipt", title: "R12 · Incoming bank credit slip", parties: "Coralbay Sample Bank · Bramblequay Freight Ltd", date: "Dec 14", account: "•••• 9034", amount: 18400, currency: "USD", status: "ok", statusLabel: "Linked to W12", thumb: docThumbReceipt, redacted: true, version: "v1" },
  { id: "doc-w15", type: "PDF", kind: "wire", title: "W15 · Customs prepayment debit advice", parties: "Alderstone Sample Bank · Larkspur Port Clearing", date: "Dec 14", account: "•••• 4812", amount: 9200, currency: "USD", status: "waiting", statusLabel: "Awaiting receipt", thumb: docThumbPdf, redacted: true, version: "v1", pages: 2 },
  { id: "doc-st2", type: "JPG", kind: "statement", title: "Bramblequay settlement statement (rev 2)", parties: "M. Soto · Bramblequay · Case HL-2026-14", date: "Dec 13", account: "•••• 4812", amount: 64200, currency: "USD", status: "ok", statusLabel: "Consistent · 4 wires", thumb: docThumbReceipt, redacted: true, version: "v2" },
  { id: "doc-st1", type: "PNG", kind: "statement", title: "Bramblequay settlement statement (rev 1)", parties: "M. Soto · Bramblequay · Case HL-2026-14", date: "Dec 11", account: "•••• 4812", amount: 63800, currency: "USD", status: "idle", statusLabel: "Superseded by rev 2", supersededBy: "rev 2 (doc-st2)", thumb: docThumbReceipt, redacted: true, version: "v1" },
  { id: "doc-xl1", type: "XLSX", kind: "sheet", title: "December container goods workbook", parties: "Tallowbox Packaging Co · Case HL-2026-14", date: "Dec 13", account: "•••• 7710", amount: 226350, currency: "CNY", status: "ok", statusLabel: "Goods base confirmed", thumb: docThumbSheet, redacted: true, version: "v1" },
  { id: "doc-tx1", type: "TEXT", kind: "note", title: "Supplier payment instruction · Tallowbox", parties: "Tallowbox Packaging Co · R. Chen", date: "Dec 12", account: "•••• 7710", amount: 4320.5, currency: "USD", status: "warning", statusLabel: "Partial · $25 fee", thumb: docThumbText, redacted: true, version: "v1" },
  { id: "doc-im1", type: "JPG", kind: "photo", title: "Carton lot HL-14 warehouse intake photo", parties: "North Pier Logistics · Bay 4", date: "Dec 14", account: "•••• 4812", amount: 0, currency: "USD", status: "ok", statusLabel: "42 cartons verified", thumb: docThumbPhoto, redacted: false, version: "v1" },
];

export default {
  id: "j3documentgallery",
  route: "/components/j3documentgallery/",
  v138: { hash: "j3documentgallery" },
  kit: {
    fixture: "/tests/browser/parity-document-gallery.ts",
    component: "J3DocumentGallery",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
  },
  states: {
    "grid-multi-select": {
      inventory: "Grid view · multi-select",
      drive: "rest",
      v138: unit(1),
      kit: "#pf-doc-gallery",
      props: {
        items: docSampleCards,
        selected: ["doc-w12"],
        height: 300,
      },
    },
    "list-view": {
      inventory: "List view",
      drive: "rest",
      v138: unit(2),
      kit: "#pf-doc-gallery",
      props: {
        items: docSampleCards,
        view: "list",
        height: 260,
      },
    },
    loading: {
      inventory: "Loading",
      drive: "rest",
      v138: unit(3),
      kit: "#pf-doc-gallery",
      props: {
        loading: true,
      },
    },
    error: {
      inventory: "Error",
      drive: "rest",
      v138: unit(4),
      kit: "#pf-doc-gallery",
      props: {
        error: "Could not reach document archive.",
      },
    },
  },
  allow: [],
};
