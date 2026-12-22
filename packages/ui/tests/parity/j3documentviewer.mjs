// J3DocumentViewer against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C5 row 5: Ready · multi-page PDF, Loading, Error in #states.
// The sample document is v1.38's docPdfPages and docPdfPagesV1, unchanged.
const docPdfPages = [
  {
    page:1,label:'Settlement cover & wire summary',
    header:'BRAMBLEQUAY FREIGHT LTD · COMMERCIAL SETTLEMENT PACK',
    ref:'CASE HL-2026-14 · REV 2 · DEC 14, 2026',
    blocks:[
      {title:'Parties & accounts',lines:[
        'Sender: North Pier Trading LLC · Alderstone Sample Bank · Acct •••• 4812',
        'Beneficiary: Bramblequay Freight Ltd · Coralbay Sample Bank · Acct •••• 9034',
        'Reference: MT-8821 · Ocean Container Batch HL-Alpha (42 cartons)'
      ]},
      {title:'Amount breakdown',lines:[
        'Container deposit wire (W12): $18,400.00 USD · Matched to Receipt R12',
        'Customs prepayment (W15): $9,200.00 USD · Awaiting beneficiary slip',
        'Total confirmed to date: $64,200.00 USD (FX reference 7.2485 CNY/USD)'
      ]}
    ],
    footer:'Page 1 of 3 · Invented sample document · j3w1/theme 5.0'
  },
  {
    page:2,label:'Wire MT103 fields & bank stamp',
    header:'ALDERSTONE SAMPLE BANK · OUTGOING WIRE ACKNOWLEDGMENT (W12)',
    ref:'MT103-8821 · VALUE DATE DEC 14, 2026',
    blocks:[
      {title:'SWIFT field extract',lines:[
        ':20: Sender Reference: HL20261214-W12',
        ':32A: Value Date / Currency / Amount: Dec 14 · USD 18,400.00',
        ':50K: Ordering Customer: NORTH PIER TRADING LLC · ACCT •••• 4812',
        ':59: Beneficiary: BRAMBLEQUAY FREIGHT LTD · ACCT •••• 9034',
        ':71A: Details of Charges: OUR (sender covers lifting fee)'
      ]},
      {title:'Verification check',lines:[
        'Beneficiary credit confirmed 14:08 local time (Receipt RCPT-4409).',
        'Zero variance between wire debit and credited settlement.'
      ]}
    ],
    footer:'Page 2 of 3 · Invented sample document · j3w1/theme 5.0'
  },
  {
    page:3,label:'Container manifest & sign-off',
    header:'NORTH PIER LOGISTICS · PACKING & CLEARANCE ANNEX',
    ref:'MANIFEST HL-14 · 42 CARTONS · 1,480 KG',
    blocks:[
      {title:'Carton lot summary',lines:[
        'Lot A (Cartons 01–24): Ceramic display ware · Tallowbox Packaging Co',
        'Lot B (Cartons 25–42): Retail shelving hardware · Larkspur Port Clearing',
        'Inspection note: Seals intact at Bay 4 intake check, 14:02.'
      ]},
      {title:'Sign-off',lines:[
        'Prepared by: M. Soto · Reviewed by: D. Paredes · Status: Ready for dispatch'
      ]}
    ],
    footer:'Page 3 of 3 · Invented sample document · j3w1/theme 5.0'
  }
]

const docPdfPagesV1 = [
  {
    page:1,label:'Settlement cover (rev 1 · superseded)',
    header:'BRAMBLEQUAY FREIGHT LTD · COMMERCIAL SETTLEMENT PACK (REV 1)',
    ref:'CASE HL-2026-14 · REV 1 · DEC 11, 2026 · SUPERSEDED',
    blocks:[
      {title:'Parties & accounts',lines:[
        'Sender: North Pier Trading LLC · Alderstone Sample Bank · Acct •••• 4812',
        'Beneficiary: Bramblequay Freight Ltd · Coralbay Sample Bank · Acct •••• 9034',
        'Reference: MT-8821 · Ocean Container Batch HL-Alpha (40 cartons)'
      ]},
      {title:'Amount breakdown (rev 1)',lines:[
        'Container deposit wire (W12): $18,000.00 USD (updated +$400 in rev 2)',
        'Customs prepayment (W15): $9,200.00 USD · Pending',
        'Total stated in rev 1: $63,800.00 USD'
      ]}
    ],
    footer:'Page 1 of 3 · Superseded draft · j3w1/theme 5.0'
  },
  docPdfPages[1],
  docPdfPages[2]
];

const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-doc-viewer`;

export default {
  id: "j3documentviewer",
  route: "/components/j3documentviewer/",
  v138: { hash: "j3documentviewer" },
  kit: {
    fixture: "/tests/browser/parity-document-viewer.ts",
    component: "J3DocumentViewer",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
  },
  states: {
    ready: {
      inventory: "Ready · multi-page PDF",
      drive: "rest",
      v138: unit(1),
      kit: "#pf-doc-viewer",
      parts: {
        bar: ".dv-bar, .j3-doc-viewer-bar",
        "copy-text-icon": ":is(.dv-bar button[aria-label='Copy page text'], .j3-doc-viewer-bar button[aria-label='Copy page text']) svg",
        "copy-link-icon": ":is(.dv-bar button[aria-label='Copy link'], .j3-doc-viewer-bar button[aria-label='Copy link']) svg",
        page: ".pdf-sheet, .j3-doc-viewer-sheet",
        paragraph: ":is(.pdf-sheet, .j3-doc-viewer-sheet) section:nth-of-type(1) p:nth-of-type(1)",
      },
      props: {
        docId: "doc-w12",
        title: "W12 · Commercial settlement pack.pdf",
        pages: docPdfPages,
        comparePages: docPdfPagesV1,
      },
    },
    loading: {
      inventory: "Loading",
      drive: "rest",
      v138: unit(2),
      kit: "#pf-doc-viewer",
      props: { loading: true },
    },
    error: {
      inventory: "Error",
      drive: "rest",
      v138: unit(3),
      kit: "#pf-doc-viewer",
      props: { error: "PDF file stream interrupted." },
    },
  },
  allow: [],
};
