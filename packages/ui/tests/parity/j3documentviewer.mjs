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
const A197 = {
  ruling: "A197: the document's paragraphs stay 11.5/17 px, the component's own rule",
  cause: "A197: v1.38's docs page rule (html:5643) draws the viewer's paragraphs at 13/20; the component's own rule (html:4348) is 11.5/17",
  removalTrigger: "permanent",
};
const MISSING_SHORTCUTS = {
  ruling: "A195, A202 (#581): v1.38's toolbar has a \"?\" button that opens the shortcuts sheet; the kit gets it with J3ShortcutsDialog (#394)",
  cause: "The \"?\" is missing until #581, so the toolbar's other buttons sit elsewhere or wrap.",
  removalTrigger: 581,
};
const FOOTER_HINT = "v1.38's footer also says \"Press ? for shortcuts\", so it wraps to more lines; the kit's says it with #581.";
// PINS END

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
      // At 412 px and double text size the crop is 888 px tall and starts too low for the default 900 px window.
      viewportHeight: { 2: 1200 },
      v138: unit(1),
      kit: "#pf-doc-viewer",
      parts: {
        bar: ".dv-bar, .j3-doc-viewer-bar",
        previous: ":is(.dv-bar, .j3-doc-viewer-bar) button[aria-label='Previous page']",
        actual: ".dv-bar > .dv-group:nth-child(2) > :nth-child(6), .j3-doc-viewer-actual",
        fit: ".dv-bar > .dv-group:nth-child(2) > :nth-child(7), .j3-doc-viewer-fit",
        help: ":is(.dv-bar, .j3-doc-viewer-bar) button[aria-label='Keyboard shortcuts']",
        screen: ".dv-bar > .dv-group:nth-child(2) > :last-child, .j3-doc-viewer-screen",
        "copy-link": ":is(.dv-bar, .j3-doc-viewer-bar) button[aria-label='Copy link']",
        "previous-icon": ":is(.dv-bar button[aria-label='Previous page'], .j3-doc-viewer-bar button[aria-label='Previous page']) svg",
        "copy-text-icon": ":is(.dv-bar button[aria-label='Copy page text'], .j3-doc-viewer-bar button[aria-label='Copy page text']) svg",
        "copy-link-icon": ":is(.dv-bar button[aria-label='Copy link'], .j3-doc-viewer-bar button[aria-label='Copy link']) svg",
        "current-number": ".dv-thumb-btn[aria-current] .dv-thumb-num, .j3-doc-viewer-thumb[aria-current] .j3-doc-viewer-thumb-number",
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
  allow: [
    { id: "a35-2-error-root-height-w412-s0-8", ...A35_2, state: "error", width: 412, scale: 0.8, part: "root", property: "height", v138: 92.40625, kit: 116.40625 },
    { id: "a35-2-error-root-height-w412-s1", ...A35_2, state: "error", width: 412, scale: 1, part: "root", property: "height", v138: 100, kit: 124 },
    { id: "a35-2-error-root-height-w412-s1-15", ...A35_2, state: "error", width: 412, scale: 1.15, part: "root", property: "height", v138: 105.703125, kit: 129.703125 },
    { id: "a35-2-error-root-height-w412-s1-3", ...A35_2, state: "error", width: 412, scale: 1.3, part: "root", property: "height", v138: 111.40625, kit: 135.40625 },
    { id: "a35-2-error-root-height-w412-s2", ...A35_2, state: "error", width: 412, scale: 2, part: "root", property: "height", v138: 214, kit: 238 },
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
    { id: "a197-ready-page-height-w412-s0-8", ...A197, state: "ready", width: 412, scale: 0.8, part: "page", property: "height", v138: 389.859375, kit: 360.984375 },
    { id: "a197-ready-page-height-w412-s1", ...A197, state: "ready", width: 412, scale: 1, part: "page", property: "height", v138: 535.59375, kit: 439.59375 },
    { id: "a197-ready-page-height-w412-s1-15", ...A197, state: "ready", width: 412, scale: 1.15, part: "page", property: "height", v138: 667.125, kit: 546.328125 },
    { id: "a197-ready-page-height-w412-s1-3", ...A197, state: "ready", width: 412, scale: 1.3, part: "page", property: "height", v138: 759.375, kit: 689.0625 },
    { id: "a197-ready-page-height-w412-s2", ...A197, state: "ready", width: 412, scale: 2, part: "page", property: "height", v138: 1576.1875, kit: 1272.1875 },
    { id: "a197-ready-page-height-w1024-s0-8", ...A197, state: "ready", width: 1024, scale: 0.8, part: "page", property: "height", v138: 279.453125, kit: 265.015625 },
    { id: "a197-ready-page-height-w1024-s1", ...A197, state: "ready", width: 1024, scale: 1, part: "page", property: "height", v138: 439.59375, kit: 369.59375 },
    { id: "a197-ready-page-height-w1024-s1-15", ...A197, state: "ready", width: 1024, scale: 1.15, part: "page", property: "height", v138: 487.71875, kit: 446.28125 },
    { id: "a197-ready-page-height-w1024-s1-3", ...A197, state: "ready", width: 1024, scale: 1.3, part: "page", property: "height", v138: 559.171875, kit: 512.296875 },
    { id: "a197-ready-page-height-w1024-s2", ...A197, state: "ready", width: 1024, scale: 2, part: "page", property: "height", v138: 1104.1875, kit: 996.1875 },
    { id: "a197-ready-page-height-w1280-s0-8", ...A197, state: "ready", width: 1280, scale: 0.8, part: "page", property: "height", v138: 279.453125, kit: 265.015625 },
    { id: "a197-ready-page-height-w1280-s1", ...A197, state: "ready", width: 1280, scale: 1, part: "page", property: "height", v138: 439.59375, kit: 369.59375 },
    { id: "a197-ready-page-height-w1280-s1-15", ...A197, state: "ready", width: 1280, scale: 1.15, part: "page", property: "height", v138: 487.71875, kit: 446.28125 },
    { id: "a197-ready-page-height-w1280-s1-3", ...A197, state: "ready", width: 1280, scale: 1.3, part: "page", property: "height", v138: 559.171875, kit: 512.296875 },
    { id: "a197-ready-page-height-w1280-s2", ...A197, state: "ready", width: 1280, scale: 2, part: "page", property: "height", v138: 1104.1875, kit: 996.1875 },
    { id: "a197-ready-page-height-w1440-s0-8", ...A197, state: "ready", width: 1440, scale: 0.8, part: "page", property: "height", v138: 279.453125, kit: 265.015625 },
    { id: "a197-ready-page-height-w1440-s1", ...A197, state: "ready", width: 1440, scale: 1, part: "page", property: "height", v138: 439.59375, kit: 369.59375 },
    { id: "a197-ready-page-height-w1440-s1-15", ...A197, state: "ready", width: 1440, scale: 1.15, part: "page", property: "height", v138: 487.71875, kit: 446.28125 },
    { id: "a197-ready-page-height-w1440-s1-3", ...A197, state: "ready", width: 1440, scale: 1.3, part: "page", property: "height", v138: 559.171875, kit: 512.296875 },
    { id: "a197-ready-page-height-w1440-s2", ...A197, state: "ready", width: 1440, scale: 2, part: "page", property: "height", v138: 1104.1875, kit: 996.1875 },
    { id: "a197-ready-paragraph-font-size-w412-s0-8", ...A197, state: "ready", width: 412, scale: 0.8, part: "paragraph", property: "font-size", v138: "10.4px", kit: "9.2px" },
    { id: "a197-ready-paragraph-font-size-w412-s1", ...A197, state: "ready", width: 412, scale: 1, part: "paragraph", property: "font-size", v138: "13px", kit: "11.5px" },
    { id: "a197-ready-paragraph-font-size-w412-s1-15", ...A197, state: "ready", width: 412, scale: 1.15, part: "paragraph", property: "font-size", v138: "14.95px", kit: "13.225px" },
    { id: "a197-ready-paragraph-font-size-w412-s1-3", ...A197, state: "ready", width: 412, scale: 1.3, part: "paragraph", property: "font-size", v138: "16.9px", kit: "14.95px" },
    { id: "a197-ready-paragraph-font-size-w412-s2", ...A197, state: "ready", width: 412, scale: 2, part: "paragraph", property: "font-size", v138: "26px", kit: "23px" },
    { id: "a197-ready-paragraph-font-size-w1024-s0-8", ...A197, state: "ready", width: 1024, scale: 0.8, part: "paragraph", property: "font-size", v138: "10.4px", kit: "9.2px" },
    { id: "a197-ready-paragraph-font-size-w1024-s1", ...A197, state: "ready", width: 1024, scale: 1, part: "paragraph", property: "font-size", v138: "13px", kit: "11.5px" },
    { id: "a197-ready-paragraph-font-size-w1024-s1-15", ...A197, state: "ready", width: 1024, scale: 1.15, part: "paragraph", property: "font-size", v138: "14.95px", kit: "13.225px" },
    { id: "a197-ready-paragraph-font-size-w1024-s1-3", ...A197, state: "ready", width: 1024, scale: 1.3, part: "paragraph", property: "font-size", v138: "16.9px", kit: "14.95px" },
    { id: "a197-ready-paragraph-font-size-w1024-s2", ...A197, state: "ready", width: 1024, scale: 2, part: "paragraph", property: "font-size", v138: "26px", kit: "23px" },
    { id: "a197-ready-paragraph-font-size-w1280-s0-8", ...A197, state: "ready", width: 1280, scale: 0.8, part: "paragraph", property: "font-size", v138: "10.4px", kit: "9.2px" },
    { id: "a197-ready-paragraph-font-size-w1280-s1", ...A197, state: "ready", width: 1280, scale: 1, part: "paragraph", property: "font-size", v138: "13px", kit: "11.5px" },
    { id: "a197-ready-paragraph-font-size-w1280-s1-15", ...A197, state: "ready", width: 1280, scale: 1.15, part: "paragraph", property: "font-size", v138: "14.95px", kit: "13.225px" },
    { id: "a197-ready-paragraph-font-size-w1280-s1-3", ...A197, state: "ready", width: 1280, scale: 1.3, part: "paragraph", property: "font-size", v138: "16.9px", kit: "14.95px" },
    { id: "a197-ready-paragraph-font-size-w1280-s2", ...A197, state: "ready", width: 1280, scale: 2, part: "paragraph", property: "font-size", v138: "26px", kit: "23px" },
    { id: "a197-ready-paragraph-font-size-w1440-s0-8", ...A197, state: "ready", width: 1440, scale: 0.8, part: "paragraph", property: "font-size", v138: "10.4px", kit: "9.2px" },
    { id: "a197-ready-paragraph-font-size-w1440-s1", ...A197, state: "ready", width: 1440, scale: 1, part: "paragraph", property: "font-size", v138: "13px", kit: "11.5px" },
    { id: "a197-ready-paragraph-font-size-w1440-s1-15", ...A197, state: "ready", width: 1440, scale: 1.15, part: "paragraph", property: "font-size", v138: "14.95px", kit: "13.225px" },
    { id: "a197-ready-paragraph-font-size-w1440-s1-3", ...A197, state: "ready", width: 1440, scale: 1.3, part: "paragraph", property: "font-size", v138: "16.9px", kit: "14.95px" },
    { id: "a197-ready-paragraph-font-size-w1440-s2", ...A197, state: "ready", width: 1440, scale: 2, part: "paragraph", property: "font-size", v138: "26px", kit: "23px" },
    { id: "a197-ready-paragraph-height-w412-s0-8", ...A197, state: "ready", width: 412, scale: 0.8, part: "paragraph", property: "height", v138: 32, kit: 27.1875 },
    { id: "a197-ready-paragraph-height-w412-s1", ...A197, state: "ready", width: 412, scale: 1, part: "paragraph", property: "height", v138: 60, kit: 34 },
    { id: "a197-ready-paragraph-height-w412-s1-15", ...A197, state: "ready", width: 412, scale: 1.15, part: "paragraph", property: "height", v138: 69, kit: 58.640625 },
    { id: "a197-ready-paragraph-height-w412-s1-3", ...A197, state: "ready", width: 412, scale: 1.3, part: "paragraph", property: "height", v138: 78, kit: 66.28125 },
    { id: "a197-ready-paragraph-height-w412-s2", ...A197, state: "ready", width: 412, scale: 2, part: "paragraph", property: "height", v138: 200, kit: 136 },
    { id: "a197-ready-paragraph-height-w1024-s0-8", ...A197, state: "ready", width: 1024, scale: 0.8, part: "paragraph", property: "height", v138: 16, kit: 13.59375 },
    { id: "a197-ready-paragraph-height-w1024-s1", ...A197, state: "ready", width: 1024, scale: 1, part: "paragraph", property: "height", v138: 40, kit: 34 },
    { id: "a197-ready-paragraph-height-w1024-s1-15", ...A197, state: "ready", width: 1024, scale: 1.15, part: "paragraph", property: "height", v138: 46, kit: 39.09375 },
    { id: "a197-ready-paragraph-height-w1024-s1-3", ...A197, state: "ready", width: 1024, scale: 1.3, part: "paragraph", property: "height", v138: 52, kit: 44.1875 },
    { id: "a197-ready-paragraph-height-w1024-s2", ...A197, state: "ready", width: 1024, scale: 2, part: "paragraph", property: "height", v138: 120, kit: 102 },
    { id: "a197-ready-paragraph-height-w1280-s0-8", ...A197, state: "ready", width: 1280, scale: 0.8, part: "paragraph", property: "height", v138: 16, kit: 13.59375 },
    { id: "a197-ready-paragraph-height-w1280-s1", ...A197, state: "ready", width: 1280, scale: 1, part: "paragraph", property: "height", v138: 40, kit: 34 },
    { id: "a197-ready-paragraph-height-w1280-s1-15", ...A197, state: "ready", width: 1280, scale: 1.15, part: "paragraph", property: "height", v138: 46, kit: 39.09375 },
    { id: "a197-ready-paragraph-height-w1280-s1-3", ...A197, state: "ready", width: 1280, scale: 1.3, part: "paragraph", property: "height", v138: 52, kit: 44.1875 },
    { id: "a197-ready-paragraph-height-w1280-s2", ...A197, state: "ready", width: 1280, scale: 2, part: "paragraph", property: "height", v138: 120, kit: 102 },
    { id: "a197-ready-paragraph-height-w1440-s0-8", ...A197, state: "ready", width: 1440, scale: 0.8, part: "paragraph", property: "height", v138: 16, kit: 13.59375 },
    { id: "a197-ready-paragraph-height-w1440-s1", ...A197, state: "ready", width: 1440, scale: 1, part: "paragraph", property: "height", v138: 40, kit: 34 },
    { id: "a197-ready-paragraph-height-w1440-s1-15", ...A197, state: "ready", width: 1440, scale: 1.15, part: "paragraph", property: "height", v138: 46, kit: 39.09375 },
    { id: "a197-ready-paragraph-height-w1440-s1-3", ...A197, state: "ready", width: 1440, scale: 1.3, part: "paragraph", property: "height", v138: 52, kit: 44.1875 },
    { id: "a197-ready-paragraph-height-w1440-s2", ...A197, state: "ready", width: 1440, scale: 2, part: "paragraph", property: "height", v138: 120, kit: 102 },
    { id: "a197-ready-paragraph-line-height-w412-s0-8", ...A197, state: "ready", width: 412, scale: 0.8, part: "paragraph", property: "line-height", v138: "16px", kit: "13.6px" },
    { id: "a197-ready-paragraph-line-height-w412-s1", ...A197, state: "ready", width: 412, scale: 1, part: "paragraph", property: "line-height", v138: "20px", kit: "17px" },
    { id: "a197-ready-paragraph-line-height-w412-s1-15", ...A197, state: "ready", width: 412, scale: 1.15, part: "paragraph", property: "line-height", v138: "23px", kit: "19.55px" },
    { id: "a197-ready-paragraph-line-height-w412-s1-3", ...A197, state: "ready", width: 412, scale: 1.3, part: "paragraph", property: "line-height", v138: "26px", kit: "22.1px" },
    { id: "a197-ready-paragraph-line-height-w412-s2", ...A197, state: "ready", width: 412, scale: 2, part: "paragraph", property: "line-height", v138: "40px", kit: "34px" },
    { id: "a197-ready-paragraph-line-height-w1024-s0-8", ...A197, state: "ready", width: 1024, scale: 0.8, part: "paragraph", property: "line-height", v138: "16px", kit: "13.6px" },
    { id: "a197-ready-paragraph-line-height-w1024-s1", ...A197, state: "ready", width: 1024, scale: 1, part: "paragraph", property: "line-height", v138: "20px", kit: "17px" },
    { id: "a197-ready-paragraph-line-height-w1024-s1-15", ...A197, state: "ready", width: 1024, scale: 1.15, part: "paragraph", property: "line-height", v138: "23px", kit: "19.55px" },
    { id: "a197-ready-paragraph-line-height-w1024-s1-3", ...A197, state: "ready", width: 1024, scale: 1.3, part: "paragraph", property: "line-height", v138: "26px", kit: "22.1px" },
    { id: "a197-ready-paragraph-line-height-w1024-s2", ...A197, state: "ready", width: 1024, scale: 2, part: "paragraph", property: "line-height", v138: "40px", kit: "34px" },
    { id: "a197-ready-paragraph-line-height-w1280-s0-8", ...A197, state: "ready", width: 1280, scale: 0.8, part: "paragraph", property: "line-height", v138: "16px", kit: "13.6px" },
    { id: "a197-ready-paragraph-line-height-w1280-s1", ...A197, state: "ready", width: 1280, scale: 1, part: "paragraph", property: "line-height", v138: "20px", kit: "17px" },
    { id: "a197-ready-paragraph-line-height-w1280-s1-15", ...A197, state: "ready", width: 1280, scale: 1.15, part: "paragraph", property: "line-height", v138: "23px", kit: "19.55px" },
    { id: "a197-ready-paragraph-line-height-w1280-s1-3", ...A197, state: "ready", width: 1280, scale: 1.3, part: "paragraph", property: "line-height", v138: "26px", kit: "22.1px" },
    { id: "a197-ready-paragraph-line-height-w1280-s2", ...A197, state: "ready", width: 1280, scale: 2, part: "paragraph", property: "line-height", v138: "40px", kit: "34px" },
    { id: "a197-ready-paragraph-line-height-w1440-s0-8", ...A197, state: "ready", width: 1440, scale: 0.8, part: "paragraph", property: "line-height", v138: "16px", kit: "13.6px" },
    { id: "a197-ready-paragraph-line-height-w1440-s1", ...A197, state: "ready", width: 1440, scale: 1, part: "paragraph", property: "line-height", v138: "20px", kit: "17px" },
    { id: "a197-ready-paragraph-line-height-w1440-s1-15", ...A197, state: "ready", width: 1440, scale: 1.15, part: "paragraph", property: "line-height", v138: "23px", kit: "19.55px" },
    { id: "a197-ready-paragraph-line-height-w1440-s1-3", ...A197, state: "ready", width: 1440, scale: 1.3, part: "paragraph", property: "line-height", v138: "26px", kit: "22.1px" },
    { id: "a197-ready-paragraph-line-height-w1440-s2", ...A197, state: "ready", width: 1440, scale: 2, part: "paragraph", property: "line-height", v138: "40px", kit: "34px" },
    { id: "a5-ready-copy-link-icon-color-w412-s0-8", ...A5, state: "ready", width: 412, scale: 0.8, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-link-icon-color-w412-s1", ...A5, state: "ready", width: 412, scale: 1, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-link-icon-color-w412-s1-15", ...A5, state: "ready", width: 412, scale: 1.15, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-link-icon-color-w412-s1-3", ...A5, state: "ready", width: 412, scale: 1.3, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-link-icon-color-w412-s2", ...A5, state: "ready", width: 412, scale: 2, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-link-icon-color-w1024-s0-8", ...A5, state: "ready", width: 1024, scale: 0.8, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-link-icon-color-w1024-s1", ...A5, state: "ready", width: 1024, scale: 1, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-link-icon-color-w1024-s1-15", ...A5, state: "ready", width: 1024, scale: 1.15, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-link-icon-color-w1024-s1-3", ...A5, state: "ready", width: 1024, scale: 1.3, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-link-icon-color-w1024-s2", ...A5, state: "ready", width: 1024, scale: 2, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-link-icon-color-w1280-s0-8", ...A5, state: "ready", width: 1280, scale: 0.8, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-link-icon-color-w1280-s1", ...A5, state: "ready", width: 1280, scale: 1, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-link-icon-color-w1280-s1-15", ...A5, state: "ready", width: 1280, scale: 1.15, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-link-icon-color-w1280-s1-3", ...A5, state: "ready", width: 1280, scale: 1.3, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-link-icon-color-w1280-s2", ...A5, state: "ready", width: 1280, scale: 2, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-link-icon-color-w1440-s0-8", ...A5, state: "ready", width: 1440, scale: 0.8, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-link-icon-color-w1440-s1", ...A5, state: "ready", width: 1440, scale: 1, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-link-icon-color-w1440-s1-15", ...A5, state: "ready", width: 1440, scale: 1.15, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-link-icon-color-w1440-s1-3", ...A5, state: "ready", width: 1440, scale: 1.3, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-link-icon-color-w1440-s2", ...A5, state: "ready", width: 1440, scale: 2, part: "copy-link-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w412-s0-8", ...A5, state: "ready", width: 412, scale: 0.8, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w412-s1", ...A5, state: "ready", width: 412, scale: 1, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w412-s1-15", ...A5, state: "ready", width: 412, scale: 1.15, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w412-s1-3", ...A5, state: "ready", width: 412, scale: 1.3, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w412-s2", ...A5, state: "ready", width: 412, scale: 2, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w1024-s0-8", ...A5, state: "ready", width: 1024, scale: 0.8, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w1024-s1", ...A5, state: "ready", width: 1024, scale: 1, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w1024-s1-15", ...A5, state: "ready", width: 1024, scale: 1.15, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w1024-s1-3", ...A5, state: "ready", width: 1024, scale: 1.3, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w1024-s2", ...A5, state: "ready", width: 1024, scale: 2, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w1280-s0-8", ...A5, state: "ready", width: 1280, scale: 0.8, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w1280-s1", ...A5, state: "ready", width: 1280, scale: 1, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w1280-s1-15", ...A5, state: "ready", width: 1280, scale: 1.15, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w1280-s1-3", ...A5, state: "ready", width: 1280, scale: 1.3, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w1280-s2", ...A5, state: "ready", width: 1280, scale: 2, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w1440-s0-8", ...A5, state: "ready", width: 1440, scale: 0.8, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w1440-s1", ...A5, state: "ready", width: 1440, scale: 1, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w1440-s1-15", ...A5, state: "ready", width: 1440, scale: 1.15, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w1440-s1-3", ...A5, state: "ready", width: 1440, scale: 1.3, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "a5-ready-copy-text-icon-color-w1440-s2", ...A5, state: "ready", width: 1440, scale: 2, part: "copy-text-icon", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(244, 238, 238)" },
    { id: "missing-shortcuts-ready-bar-height-w412-s1", ...MISSING_SHORTCUTS, state: "ready", width: 412, scale: 1, part: "bar", property: "height", v138: 153, kit: 125 },
    { id: "missing-shortcuts-ready-bar-height-w1024-s1", ...MISSING_SHORTCUTS, state: "ready", width: 1024, scale: 1, part: "bar", property: "height", v138: 99, kit: 71 },
    { id: "missing-shortcuts-ready-bar-height-w1280-s1-15", ...MISSING_SHORTCUTS, state: "ready", width: 1280, scale: 1.15, part: "bar", property: "height", v138: 101.703125, kit: 73.703125 },
    { id: "missing-shortcuts-ready-bar-height-w1440-s1-15", ...MISSING_SHORTCUTS, state: "ready", width: 1440, scale: 1.15, part: "bar", property: "height", v138: 101.703125, kit: 73.703125 },
    { id: "missing-shortcuts-ready-root-height-w412-s0-8", ...MISSING_SHORTCUTS, state: "ready", cause: FOOTER_HINT, width: 412, scale: 0.8, part: "root", property: "height", v138: 576, kit: 553.203125 },
    { id: "missing-shortcuts-ready-root-height-w412-s1", ...MISSING_SHORTCUTS, state: "ready", width: 412, scale: 1, part: "root", property: "height", v138: 648, kit: 604 },
    { id: "missing-shortcuts-ready-root-height-w412-s1-15", ...MISSING_SHORTCUTS, state: "ready", cause: FOOTER_HINT, width: 412, scale: 1.15, part: "root", property: "height", v138: 660.625, kit: 642.21875 },
    { id: "missing-shortcuts-ready-root-height-w412-s1-3", ...MISSING_SHORTCUTS, state: "ready", cause: FOOTER_HINT, width: 412, scale: 1.3, part: "root", property: "height", v138: 673.203125, kit: 652.40625 },
    { id: "missing-shortcuts-ready-root-height-w412-s2", ...MISSING_SHORTCUTS, state: "ready", cause: FOOTER_HINT, width: 412, scale: 2, part: "root", property: "height", v138: 880, kit: 848 },
    { id: "missing-shortcuts-ready-root-height-w1024-s1", ...MISSING_SHORTCUTS, state: "ready", width: 1024, scale: 1, part: "root", property: "height", v138: 528, kit: 500 },
    { id: "missing-shortcuts-ready-root-height-w1024-s1-3", ...MISSING_SHORTCUTS, state: "ready", cause: FOOTER_HINT, width: 1024, scale: 1.3, part: "root", property: "height", v138: 569, kit: 538.203125 },
    { id: "missing-shortcuts-ready-root-height-w1280-s1-15", ...MISSING_SHORTCUTS, state: "ready", width: 1280, scale: 1.15, part: "root", property: "height", v138: 533.109375, kit: 505.109375 },
    { id: "missing-shortcuts-ready-root-height-w1280-s1-3", ...MISSING_SHORTCUTS, state: "ready", cause: FOOTER_HINT, width: 1280, scale: 1.3, part: "root", property: "height", v138: 569, kit: 538.203125 },
    { id: "missing-shortcuts-ready-root-height-w1440-s1-15", ...MISSING_SHORTCUTS, state: "ready", width: 1440, scale: 1.15, part: "root", property: "height", v138: 533.109375, kit: 505.109375 },
    { id: "missing-shortcuts-ready-root-height-w1440-s1-3", ...MISSING_SHORTCUTS, state: "ready", cause: FOOTER_HINT, width: 1440, scale: 1.3, part: "root", property: "height", v138: 569, kit: 538.203125 },
    { id: "a35-2-error-pixels", ...A35_2, state: "error", pixels: {
      "w1024-dpr1-s0.8": { v138Size: "748x100", kitSize: "748x124", v138Sha256: "4a2ec8c354f97eef104324242df63ee9df0f92aaccf6ba9936ebd14fd2293db8", kitSha256: "991e4fd1a6e40abdeee725965b83a3110b244754c905dc930ac38246a67d7fe5" },
      "w1024-dpr1-s1": { v138Size: "748x108", kitSize: "748x132", v138Sha256: "2ff1e0c81cd3a66b26fab2a31eaa2d7e00dbee23cefc2eeda936ad33b09806bb", kitSha256: "91afb38d6a7a06b2132220318ca5d60159e1a6250374316f78b0f2c3fbe97a02" },
      "w1024-dpr1-s1.15": { v138Size: "748x113", kitSize: "748x137", v138Sha256: "06f27291f4b966be253881f64620a329aac661c2fc216ad40a64ac7dec8b691a", kitSha256: "42151e6520ef63dfe3cda1420bf757a6e5c44131dd85109915b26fa1f9f369d4" },
      "w1024-dpr1-s1.3": { v138Size: "748x119", kitSize: "748x143", v138Sha256: "879dee1bd89f5650c49d1d3e7847f73fe1131e39acf48ab8ca085e859faa5652", kitSha256: "372dc559cb613da3a34a2dc714ed6f21624143d5698ca05561b391f3440d32ad" },
      "w1024-dpr1-s2": { v138Size: "748x146", kitSize: "748x170", v138Sha256: "45f193b47495a4521398193c332f6846fbc3e07fb422d3b037c2ab1dea54bd62", kitSha256: "0eebf220fd5a211718406cdd1d9d7d5373447a68e93484428453b4e5832586b7" },
      "w1024-dpr1.25-s0.8": { v138Size: "935x125", kitSize: "935x155", v138Sha256: "61a5a8c4930bd729424508943eaadd4cb2000363069f89b819d1319bdccc5027", kitSha256: "538dbcb292334b7ab856f7af960e1eb378f1fdd5ab11ccd86d11ef433e6bc14f" },
      "w1024-dpr1.25-s1": { v138Size: "935x135", kitSize: "935x165", v138Sha256: "d18a043e76831019e6fce44574e0afc813655507cf9f1f9c270ef5ccda685d0b", kitSha256: "0298c21a669a04a07ab1e09857205295de5056509134fd7438a4de69b08f04a0" },
      "w1024-dpr1.25-s1.15": { v138Size: "935x141", kitSize: "935x171", v138Sha256: "109a846bb1a011eed4292b29dda5685ead1bc85b15b28c18c0c6a5a3500202c4", kitSha256: "13e07f926626a7d3df102abb35df7f64bfbc39a18d15cf227d1ccd6d1582e7c7" },
      "w1024-dpr1.25-s1.3": { v138Size: "935x149", kitSize: "935x179", v138Sha256: "59e8ebb4bf4eeb2d78863e94adf83764ec5268607ec4c9e8b639d465d3d17d2b", kitSha256: "54b0b8984ece8bf5031001bd5084fda752271beafb4c5bca2050e1c210ce4f5c" },
      "w1024-dpr1.25-s2": { v138Size: "935x183", kitSize: "935x213", v138Sha256: "73e05ca24ba29d6f6c7aabc98a4a0653a3b48ce7ee194fb681a0f909eca21af3", kitSha256: "0955c8e8c3c6364461a0fa33810594e7c2060b868a914c6ae93e0cfdd6f1b374" },
      "w1024-dpr1.5-s0.8": { v138Size: "1122x150", kitSize: "1122x186", v138Sha256: "4b50aa32e0f1c0363396ef6f5cca0e90b15485d502bdd528854760e6fff7cdf0", kitSha256: "1dcf18f9fa9e63be6b0cbe0741b6bce8985d8761903d9312cd80961eb6d75b23" },
      "w1024-dpr1.5-s1": { v138Size: "1122x162", kitSize: "1122x198", v138Sha256: "73d9b7d96555680b0862e182f8cbce2cc7cbf5c40d87341b8c0187209ef283cc", kitSha256: "3e001d3b3313f0b618fa87121c4e8bdb740f4ea01a3959f3be28ae16f5a6979e" },
      "w1024-dpr1.5-s1.15": { v138Size: "1122x170", kitSize: "1122x206", v138Sha256: "c4e6f8129d2546eb915a15458aae13f037489bed682d186fa44c92296d09eb16", kitSha256: "3adbd285046a084705ba2613e3ebf6c3e76b493500bf77cbb878a628a00c770f" },
      "w1024-dpr1.5-s1.3": { v138Size: "1122x179", kitSize: "1122x215", v138Sha256: "556a73843f14abfde41bd6259ec0a42882f5682e529a4274691985eded4396ce", kitSha256: "6af2f4090fd3ce696441f6d9b696f16935e2595aab1c12b124105b6c94bb98fc" },
      "w1024-dpr1.5-s2": { v138Size: "1122x219", kitSize: "1122x255", v138Sha256: "01f7e9d276064cf31e5a56a32786447aafe948bef19b81b21d4fcc328ce56019", kitSha256: "14786ae67fe15706fa05ef5ea1be9dd463825ae6a58c00f7f4d990fb32c00380" },
      "w1024-dpr2-s0.8": { v138Size: "1496x200", kitSize: "1496x248", v138Sha256: "e36a6e31fb5ba88659c7a2a5648016312675de0e203fab736110a1291deaeaf9", kitSha256: "ab6d653d0c48ff954f08d811d73172b83f28bb452b5377531325dcc2e58af5a0" },
      "w1024-dpr2-s1": { v138Size: "1496x216", kitSize: "1496x264", v138Sha256: "3cf463d4e399dfc051d4bd40d35c155d3861bc049a9cfe3224f97b5439a197c6", kitSha256: "02e00839d32a4bb3118715b8e5b6ab475e55a1048e32d115365e51780f221ff2" },
      "w1024-dpr2-s1.15": { v138Size: "1496x226", kitSize: "1496x274", v138Sha256: "24d949381c0c3a14cd00f7236be30c69d0247a936528acb092acf72d108e52ca", kitSha256: "8c70f93ca610ede9455d6ce36ef2a597d1624eb940c5fa33ea7d0f07dc66755c" },
      "w1024-dpr2-s1.3": { v138Size: "1496x238", kitSize: "1496x286", v138Sha256: "897ec88a2ac670cc685ebdc8466304367e2209ecda0000db4b2d5b7c307a06e8", kitSha256: "5442c2fe533cd834e91c23b05fb9fe21ed245d5ae4645297f3e3aec6ac1db27a" },
      "w1024-dpr2-s2": { v138Size: "1496x292", kitSize: "1496x340", v138Sha256: "b3f5c27535e622dd0dff2084f7cbe3aca5a2e2437bdf890493549cdd64aeca45", kitSha256: "ed53373a2eda80ccf58a59f459354ab93a21edc96f7f08419870dd21acf9f358" },
      "w1280-dpr1-s0.8": { v138Size: "768x100", kitSize: "768x124", v138Sha256: "118b0439bdc870a20ce0d8b226021ba07ba3d0c31d8f4e1bd5f9ef17d8819119", kitSha256: "2708346fd2a7168da50898b387412526b8e5e22354a3c7ca28eb0867d5ff30c4" },
      "w1280-dpr1-s1": { v138Size: "768x108", kitSize: "768x132", v138Sha256: "5fc6afdeaad8da3aba36b8b7d80179863ad9914129ae34953121fdcf146a41bf", kitSha256: "ed6ad411b8b547b99e39a9182b03d5814912545b1a3d5d7836b053827a3d44dc" },
      "w1280-dpr1-s1.15": { v138Size: "768x113", kitSize: "768x137", v138Sha256: "3fa563a760de29a8bb01eca9727f9094a9adbb2005b2a72a347a667f031701e3", kitSha256: "dc6021000f84cbf30f7ebae7b1505cc6a3822e2d4e45c83a760467be8c90d110" },
      "w1280-dpr1-s1.3": { v138Size: "768x119", kitSize: "768x143", v138Sha256: "db2178416fdf4d9ed2316b5a589eff35d5658cc2ba7608fe6886391ce59f1395", kitSha256: "7942c34742c00e729ce19700a9376175e4acb45362bc6703c4d305adaef6167f" },
      "w1280-dpr1-s2": { v138Size: "768x146", kitSize: "768x170", v138Sha256: "5a9217a6107c5d48b2455fb173dc7b002726928a25eb846ab26555d24dda36be", kitSha256: "fdf42170613fd49d61caa0495c08a19d2ffaf84c061998eefae4dcec078f81d3" },
      "w1280-dpr1.25-s0.8": { v138Size: "960x125", kitSize: "960x155", v138Sha256: "491f684f11f6b79a791c1aa246025ac9bdb1f86cdc1974f8454c36b701ed0341", kitSha256: "8418a620c895da1ab3eeb4a22183ea28b6c01226965ecfce0e10e9f7fc027a0a" },
      "w1280-dpr1.25-s1": { v138Size: "960x135", kitSize: "960x165", v138Sha256: "68cb87239653db5bb975fe4a9db362e05ce41132e53733088f14367a0c78a29b", kitSha256: "39e8c0b00440fbd77891dacdc627fa8aa1af1fcf18ea54253885bb3f67ce509f" },
      "w1280-dpr1.25-s1.15": { v138Size: "960x141", kitSize: "960x171", v138Sha256: "8f450088324551e9721a46d3fa9f0277ee7c3d4856ab7011814163f4adb2faab", kitSha256: "2cb00c12ed2a0695a8c054c0abc532165722010aa958a001521cba6bbb7eb033" },
      "w1280-dpr1.25-s1.3": { v138Size: "960x149", kitSize: "960x179", v138Sha256: "95d628c0172c6da07401f759fe054db79ab7bc3b4222df33aaccb47c8ca9b6ee", kitSha256: "000f3f99f05a84ece9f152e89e39818979cb760f0c1abff5f564beaa82ca6278" },
      "w1280-dpr1.25-s2": { v138Size: "960x183", kitSize: "960x213", v138Sha256: "bda19f01bb822616dfb0bc07e38f35a5426faaab81d8e10b2b38bb87f37eb40f", kitSha256: "ff0a6e4f1496a59aa2ca7c7b98eda41939c96f291ac18b57b56b1206742b7296" },
      "w1280-dpr1.5-s0.8": { v138Size: "1152x150", kitSize: "1152x186", v138Sha256: "d7c18bbbdf86c93c555126ee136bbfb13447f8246e43285c2d6b7c6e7d6d2f64", kitSha256: "16d96bd874bc3b4f42b1a760f03d7cee2b3e55a38fd1d9431fc3071521d185b6" },
      "w1280-dpr1.5-s1": { v138Size: "1152x162", kitSize: "1152x198", v138Sha256: "849994fe5bab08bd40c972c95981a94d810150076ba1768ffa9eac29e8ef65ca", kitSha256: "0d4cea9b1696f6296270582c8725af7a7db04baaa30703a5b225e304dd2cfcab" },
      "w1280-dpr1.5-s1.15": { v138Size: "1152x170", kitSize: "1152x206", v138Sha256: "bc5e5f8f84958e4c23aebc8513ee8df5e7df6562405eb6692ad272ab4c9098ea", kitSha256: "da1525f6ee655d3a7db3beeb535ff9d56915518621f7d07d951fece4da61aa6f" },
      "w1280-dpr1.5-s1.3": { v138Size: "1152x179", kitSize: "1152x215", v138Sha256: "729eef7e071da6e894a52b083134653de7a320c8263932bd1d3c1bb5d68900ff", kitSha256: "b52c68977d15a9eaeff969b299b75f4a33431d9f84691ee95026e9d62f75c1f2" },
      "w1280-dpr1.5-s2": { v138Size: "1152x219", kitSize: "1152x255", v138Sha256: "5022a5bcfb6a64f633cce969dae1f8fcfd098235830963d097c43b40e455e603", kitSha256: "f26b7123cba0a789ddfa8c481de17b0b7296d887b727044b3e1265a94e292df5" },
      "w1280-dpr2-s0.8": { v138Size: "1536x200", kitSize: "1536x248", v138Sha256: "ab279cf0e2672fb19a2459723da4150db54e52ffa7d306ffd2f36ee738c027c2", kitSha256: "6a582db1bb1be4cd119f43bcccb1d20a8c1a3960f10f766c786afc48cc676c47" },
      "w1280-dpr2-s1": { v138Size: "1536x216", kitSize: "1536x264", v138Sha256: "9c0ec856fad4f24798de994b8918714cd2c6650062c17499ec9f0c067d73d31c", kitSha256: "90096d7a6d8fd47315404c846c973f30dd15866f134fe85191653479a871757e" },
      "w1280-dpr2-s1.15": { v138Size: "1536x226", kitSize: "1536x274", v138Sha256: "c97ec76b003388c1c4ec47f0ec8ffa982cca679248a58933d9e5b8a3a6beddbe", kitSha256: "3d0bbea45fa6c6ef1bacdcc85b04f986c11e855057a2ecc9fc5702002381dc6e" },
      "w1280-dpr2-s1.3": { v138Size: "1536x238", kitSize: "1536x286", v138Sha256: "466b05efc2ff2306e495360b68d439304f508c4544919c4f3651fe39aaf77546", kitSha256: "8940a315b979a96ee9c9b10e0a8ea770f326e57290573257a7bb3ea97b86c1de" },
      "w1280-dpr2-s2": { v138Size: "1536x292", kitSize: "1536x340", v138Sha256: "1111d953f66833d4b1c1e08ce787f265de0b0ccbc79113050f4a588c2fb5eab6", kitSha256: "9af18481d1f3ce749e9efed131cc0d81fb5d4e83c923448cb2303328d48a6694" },
      "w1440-dpr1-s0.8": { v138Size: "768x100", kitSize: "768x124", v138Sha256: "118b0439bdc870a20ce0d8b226021ba07ba3d0c31d8f4e1bd5f9ef17d8819119", kitSha256: "2708346fd2a7168da50898b387412526b8e5e22354a3c7ca28eb0867d5ff30c4" },
      "w1440-dpr1-s1": { v138Size: "768x108", kitSize: "768x132", v138Sha256: "5fc6afdeaad8da3aba36b8b7d80179863ad9914129ae34953121fdcf146a41bf", kitSha256: "ed6ad411b8b547b99e39a9182b03d5814912545b1a3d5d7836b053827a3d44dc" },
      "w1440-dpr1-s1.15": { v138Size: "768x113", kitSize: "768x137", v138Sha256: "3fa563a760de29a8bb01eca9727f9094a9adbb2005b2a72a347a667f031701e3", kitSha256: "dc6021000f84cbf30f7ebae7b1505cc6a3822e2d4e45c83a760467be8c90d110" },
      "w1440-dpr1-s1.3": { v138Size: "768x119", kitSize: "768x143", v138Sha256: "db2178416fdf4d9ed2316b5a589eff35d5658cc2ba7608fe6886391ce59f1395", kitSha256: "7942c34742c00e729ce19700a9376175e4acb45362bc6703c4d305adaef6167f" },
      "w1440-dpr1-s2": { v138Size: "768x146", kitSize: "768x170", v138Sha256: "5a9217a6107c5d48b2455fb173dc7b002726928a25eb846ab26555d24dda36be", kitSha256: "fdf42170613fd49d61caa0495c08a19d2ffaf84c061998eefae4dcec078f81d3" },
      "w1440-dpr1.25-s0.8": { v138Size: "960x125", kitSize: "960x155", v138Sha256: "491f684f11f6b79a791c1aa246025ac9bdb1f86cdc1974f8454c36b701ed0341", kitSha256: "8418a620c895da1ab3eeb4a22183ea28b6c01226965ecfce0e10e9f7fc027a0a" },
      "w1440-dpr1.25-s1": { v138Size: "960x135", kitSize: "960x165", v138Sha256: "68cb87239653db5bb975fe4a9db362e05ce41132e53733088f14367a0c78a29b", kitSha256: "39e8c0b00440fbd77891dacdc627fa8aa1af1fcf18ea54253885bb3f67ce509f" },
      "w1440-dpr1.25-s1.15": { v138Size: "960x141", kitSize: "960x171", v138Sha256: "8f450088324551e9721a46d3fa9f0277ee7c3d4856ab7011814163f4adb2faab", kitSha256: "2cb00c12ed2a0695a8c054c0abc532165722010aa958a001521cba6bbb7eb033" },
      "w1440-dpr1.25-s1.3": { v138Size: "960x149", kitSize: "960x179", v138Sha256: "95d628c0172c6da07401f759fe054db79ab7bc3b4222df33aaccb47c8ca9b6ee", kitSha256: "000f3f99f05a84ece9f152e89e39818979cb760f0c1abff5f564beaa82ca6278" },
      "w1440-dpr1.25-s2": { v138Size: "960x183", kitSize: "960x213", v138Sha256: "bda19f01bb822616dfb0bc07e38f35a5426faaab81d8e10b2b38bb87f37eb40f", kitSha256: "ff0a6e4f1496a59aa2ca7c7b98eda41939c96f291ac18b57b56b1206742b7296" },
      "w1440-dpr1.5-s0.8": { v138Size: "1152x150", kitSize: "1152x186", v138Sha256: "d7c18bbbdf86c93c555126ee136bbfb13447f8246e43285c2d6b7c6e7d6d2f64", kitSha256: "16d96bd874bc3b4f42b1a760f03d7cee2b3e55a38fd1d9431fc3071521d185b6" },
      "w1440-dpr1.5-s1": { v138Size: "1152x162", kitSize: "1152x198", v138Sha256: "849994fe5bab08bd40c972c95981a94d810150076ba1768ffa9eac29e8ef65ca", kitSha256: "0d4cea9b1696f6296270582c8725af7a7db04baaa30703a5b225e304dd2cfcab" },
      "w1440-dpr1.5-s1.15": { v138Size: "1152x170", kitSize: "1152x206", v138Sha256: "bc5e5f8f84958e4c23aebc8513ee8df5e7df6562405eb6692ad272ab4c9098ea", kitSha256: "da1525f6ee655d3a7db3beeb535ff9d56915518621f7d07d951fece4da61aa6f" },
      "w1440-dpr1.5-s1.3": { v138Size: "1152x179", kitSize: "1152x215", v138Sha256: "729eef7e071da6e894a52b083134653de7a320c8263932bd1d3c1bb5d68900ff", kitSha256: "b52c68977d15a9eaeff969b299b75f4a33431d9f84691ee95026e9d62f75c1f2" },
      "w1440-dpr1.5-s2": { v138Size: "1152x219", kitSize: "1152x255", v138Sha256: "5022a5bcfb6a64f633cce969dae1f8fcfd098235830963d097c43b40e455e603", kitSha256: "f26b7123cba0a789ddfa8c481de17b0b7296d887b727044b3e1265a94e292df5" },
      "w1440-dpr2-s0.8": { v138Size: "1536x200", kitSize: "1536x248", v138Sha256: "ab279cf0e2672fb19a2459723da4150db54e52ffa7d306ffd2f36ee738c027c2", kitSha256: "6a582db1bb1be4cd119f43bcccb1d20a8c1a3960f10f766c786afc48cc676c47" },
      "w1440-dpr2-s1": { v138Size: "1536x216", kitSize: "1536x264", v138Sha256: "9c0ec856fad4f24798de994b8918714cd2c6650062c17499ec9f0c067d73d31c", kitSha256: "90096d7a6d8fd47315404c846c973f30dd15866f134fe85191653479a871757e" },
      "w1440-dpr2-s1.15": { v138Size: "1536x226", kitSize: "1536x274", v138Sha256: "c97ec76b003388c1c4ec47f0ec8ffa982cca679248a58933d9e5b8a3a6beddbe", kitSha256: "3d0bbea45fa6c6ef1bacdcc85b04f986c11e855057a2ecc9fc5702002381dc6e" },
      "w1440-dpr2-s1.3": { v138Size: "1536x238", kitSize: "1536x286", v138Sha256: "466b05efc2ff2306e495360b68d439304f508c4544919c4f3651fe39aaf77546", kitSha256: "8940a315b979a96ee9c9b10e0a8ea770f326e57290573257a7bb3ea97b86c1de" },
      "w1440-dpr2-s2": { v138Size: "1536x292", kitSize: "1536x340", v138Sha256: "1111d953f66833d4b1c1e08ce787f265de0b0ccbc79113050f4a588c2fb5eab6", kitSha256: "9af18481d1f3ce749e9efed131cc0d81fb5d4e83c923448cb2303328d48a6694" },
      "w412-dpr1-s0.8": { v138Size: "392x100", kitSize: "392x124", v138Sha256: "ac3c430988adfeb6f74570166a9a320c39ea847ecb7d68d4b4af86ab7cfc0fc7", kitSha256: "8c7aa8e2f54eb1b5caf7c27dfdd409c91b6fd702201fa60bd37ddb617c9be761" },
      "w412-dpr1-s1": { v138Size: "392x108", kitSize: "392x132", v138Sha256: "27aa556d02e49edc6707fed200595a768044056fed3742345d49ae6766a1537e", kitSha256: "4de801641001f21143f24e3a5166301c6375e97f989fb088dcf0a9a2e1d425b4" },
      "w412-dpr1-s1.15": { v138Size: "392x113", kitSize: "392x137", v138Sha256: "1b753db31cf17431c7fb9ca357257c5865a68d23253a8733b772dab09f614d70", kitSha256: "9844efeef395f96615cecad37ad8d204921617e1f83b9f3bbc16c61a649c9eaf" },
      "w412-dpr1-s1.3": { v138Size: "392x119", kitSize: "392x143", v138Sha256: "5b8aecc71902c1586b89a3cad3a332b7aa6c24ed547bf6ca8ffdc4d0fc8a848f", kitSha256: "8d060cb53723854d675a413c182548b36aa5942465317b8dbdeeb6062a4fe037" },
      "w412-dpr1-s2": { v138Size: "392x222", kitSize: "392x246", v138Sha256: "f24d015161b8cc8db1a4846569d7071dd1c7ea83d07563cb873e044f919abda9", kitSha256: "3bd1bed5b209cf6f00647eb9b104a8e980e7009efb794cda12636d83f4ffb116" },
      "w412-dpr1.25-s0.8": { v138Size: "490x125", kitSize: "490x155", v138Sha256: "6ad0fa789e711cef832e5b9fd661c00c4a1c14866a05f45f5a836781c9072979", kitSha256: "e71621e3a2d9ff31894f119b0ab80efbf59d9df58375247d0b170a3007c1a996" },
      "w412-dpr1.25-s1": { v138Size: "490x135", kitSize: "490x165", v138Sha256: "72885bd35df8083c20dc8b0fbcc421b68fc551c4854055dd8c04377bef7bca48", kitSha256: "453e02113194cf445a9474e381b2967e4c25390ed3084ee596674f735d52befa" },
      "w412-dpr1.25-s1.15": { v138Size: "490x141", kitSize: "490x171", v138Sha256: "114745f760901fff828decfbf4a82faa53e385e638f7b5f7b55c41611c85f753", kitSha256: "5e03880dd02e2bb0ceded9041e3c8151753baab410181aa4b8b9d49e805701e7" },
      "w412-dpr1.25-s1.3": { v138Size: "490x149", kitSize: "490x179", v138Sha256: "92179ca6fd74c2ac5f1b5f0895176836ff18a5ca742f78895501add1151d9471", kitSha256: "671a238a1f368e62beb595ed4a466048373a4c113cc799f48f882f3c2016ba77" },
      "w412-dpr1.25-s2": { v138Size: "490x278", kitSize: "490x308", v138Sha256: "18d445da4fc9c980865a143d7172c686e3abfa93f0406f1cd0681157cca81e8f", kitSha256: "d0a8d1862452f7ef56372377be626fad53660222c3991ef6ed1002af0b9009da" },
      "w412-dpr1.5-s0.8": { v138Size: "588x150", kitSize: "588x186", v138Sha256: "b3a396aed99d346e2a4ea6c5dcce0e25a457c8f3a119be5b80ef04419d10525e", kitSha256: "6f163f287f2d8d07e5df6ad53ba90579258277b2ad9263c2a283d7e279861397" },
      "w412-dpr1.5-s1": { v138Size: "588x162", kitSize: "588x198", v138Sha256: "8eae245cb396218005fcd77e3cd9addf06019557ee6a0af63c94369a52ba1151", kitSha256: "64cea400136dd5833040a03049081803497f59db27b97a4ab23f4d23c5e65dcc" },
      "w412-dpr1.5-s1.15": { v138Size: "588x170", kitSize: "588x206", v138Sha256: "bad948f875d7f17380dff6164c758b72fc4a3666e771d066df35863e610c68b7", kitSha256: "d8319449ceb08fcab8eeafae7dd050862c942a144e7b1ae25d3aa97d0bdbf564" },
      "w412-dpr1.5-s1.3": { v138Size: "588x179", kitSize: "588x215", v138Sha256: "e1727e00392a37f50801d9520f5cc16829e0cf389d401b93d6736e313bd00742", kitSha256: "fa8cfee293e2acd6b93e685652e7e8a8fda7268ec6bb8b239633a9543559d806" },
      "w412-dpr1.5-s2": { v138Size: "588x333", kitSize: "588x369", v138Sha256: "aa9ef3ec02b5818fd8285b1a830207f9b34a259dc7c2265ff8d3927213ac3b2e", kitSha256: "1efe32456be9aa2422604de3146a5d9277c1fa11ffee9c0ea4697b83ce4e4561" },
      "w412-dpr2-s0.8": { v138Size: "784x200", kitSize: "784x248", v138Sha256: "cb9b8944349e8dfd90cf739d041d20782cb7b07daae7b2d47dbb2316ed8f4e72", kitSha256: "0cde1a906cb56b2aa5df0d84d97ca9f3a8439803ba072f1993637e4ecb6817e4" },
      "w412-dpr2-s1": { v138Size: "784x216", kitSize: "784x264", v138Sha256: "f8744e0621472fc946d3f0e4e518b98a0978fa5e11aba03bea57c4515d1f02c4", kitSha256: "1a2a0647e049770b598cee41b577d1949d5c0163c2e715f1913e1d341873617e" },
      "w412-dpr2-s1.15": { v138Size: "784x226", kitSize: "784x274", v138Sha256: "e304f3059e0df20a6e984f694baef6797c99f5e7d1ce9b17443cb32dfd0978d4", kitSha256: "5cd219068c4336b2323ab596782ebb83b25f37d23e5ddf98175e1ffdc36429d8" },
      "w412-dpr2-s1.3": { v138Size: "784x238", kitSize: "784x286", v138Sha256: "a7a9094d3d72bb30eb0ade35245293ad58ab309a0bcdf7a49eff35206c7bdded", kitSha256: "b5d302168231cb876150bdf5cb7e7964582dfe1c0273d237c5025013b307014d" },
      "w412-dpr2-s2": { v138Size: "784x444", kitSize: "784x492", v138Sha256: "b5cdf41c4d11daf8d18e206cb6a810fd5328a3e188df6f8c101f1df17ee3b4bb", kitSha256: "a95a8b99963337e5b2f1f5f1682fadef69b4036b3fef0855ef56c87a3e4e1a41" },
      "w412-touch-dpr1-s0.8": { v138Size: "396x100", kitSize: "396x124", v138Sha256: "a926f026490bdbcfa86c5937c34d38044268bb883c32998a5633d3e077f8eef3", kitSha256: "68b50d70352a6c75a1b47164d31541846bce4f2130bd010e4803000aab734df3" },
      "w412-touch-dpr1-s1": { v138Size: "396x108", kitSize: "396x132", v138Sha256: "c7973c52d4915a1ecad715f5545d56b4077063b6710995c1baf9747d4b46f7fc", kitSha256: "ffb4aa2da0356f654c40f6f2b598327797026f14da96931050efc26057895251" },
      "w412-touch-dpr1-s1.15": { v138Size: "396x113", kitSize: "396x137", v138Sha256: "fd95de5724265e8e18be0bfe989a6cbd3b3ec66952fb130257d2e52104f5ed36", kitSha256: "b8dd2f1a908a1712a0d3d73526a9c6e59cc61384efc2524bbb3ddba781592f0f" },
      "w412-touch-dpr1-s1.3": { v138Size: "396x119", kitSize: "396x143", v138Sha256: "6a98f5077dd15e12586bb7b3c8fbb9efaa540ff59ed160443081deba2f768582", kitSha256: "7a9cb37f5c2e018d1ba5e8a62d012be8b1be8014a43a7f63877edd24af426fd8" },
      "w412-touch-dpr1-s2": { v138Size: "396x222", kitSize: "396x246", v138Sha256: "e08c40d935485be63b18b8275485e37462c9dd0b41232ea1cab55dc1a7156b3e", kitSha256: "58a28453e9395990ec9f83a4769562621f4850badb41e287b3ab7cff4ca635a7" },
      "w412-touch-dpr1.25-s0.8": { v138Size: "495x125", kitSize: "495x155", v138Sha256: "a68db5da1f8068c4b8341ec877ef873c92b6214cc81c14f0954581d7e23538a1", kitSha256: "c19c281a36d64e0c7fe7e914d20d1ebe29c1ea27de5761e4bc52e2790ef7a27f" },
      "w412-touch-dpr1.25-s1": { v138Size: "495x135", kitSize: "495x165", v138Sha256: "4829424edf34f6c8fea5949fa1068794adc3f8393732ae310046085022d29590", kitSha256: "0fc3f7fba5630d895ee9554c046506864579dc705c07971556cb81fe615da22e" },
      "w412-touch-dpr1.25-s1.15": { v138Size: "495x141", kitSize: "495x171", v138Sha256: "3d2d6c82a27caa1837cc9072b7f3231d0b6552fe3848348f89647c5a1653be77", kitSha256: "5f5a99f663bd0413369d887be668342b204f6642f98bd733f7ecec8f3872014c" },
      "w412-touch-dpr1.25-s1.3": { v138Size: "495x149", kitSize: "495x179", v138Sha256: "a2e5a09f67a192ccefc0a1a8f689d65a6dcaaf036e03da3f1343bf30a5294db6", kitSha256: "15db318912b920654761a8a294a561313d11534a334f7a0749213420095c563a" },
      "w412-touch-dpr1.25-s2": { v138Size: "495x278", kitSize: "495x308", v138Sha256: "14d8641d2f0cfb45d188e2981f6ec66973559e0bb7106fca05c79296fdce9296", kitSha256: "570efedc142f20bd4abcef79122d3833ede71d03a673dbd58a8389d04069faf7" },
      "w412-touch-dpr1.5-s0.8": { v138Size: "594x150", kitSize: "594x186", v138Sha256: "f2f4698ffe46152aad48eee1a60bd74202d48bd810b6ff7305fa521f45fc4b7f", kitSha256: "47381a26fbd8a96b3208d2c0f5e5a58b33f7b1f84e492e020003bdc2c3fbb485" },
      "w412-touch-dpr1.5-s1": { v138Size: "594x162", kitSize: "594x198", v138Sha256: "2a79aa213544d8f00f351c08e6d00f808fa732c60841531cd9e28d61c6b11acd", kitSha256: "9464954cc46caf82a0eb1345328e22d20063229bdeaa91808f1b3969d2b6a224" },
      "w412-touch-dpr1.5-s1.15": { v138Size: "594x170", kitSize: "594x206", v138Sha256: "a8e93eb2bdb6e71200b244bd2264194a2f1bf88d16ba25f1c49a15ab91c76905", kitSha256: "0adbdf7207daa9e165f619bc9af97dbd2b8df14b327f12ec763b9a77f2966380" },
      "w412-touch-dpr1.5-s1.3": { v138Size: "594x179", kitSize: "594x215", v138Sha256: "d6780de46c8947865a89b4a8cbba21b3dc5130835120f56734a6718c0b16198e", kitSha256: "e4f44f1e05ce27151163fca3c1918a4c7b80c179e35b54deec1d92c0083e791d" },
      "w412-touch-dpr1.5-s2": { v138Size: "594x333", kitSize: "594x369", v138Sha256: "be4916113e02a422237e8524bcbaedede69862feadf71cadc433c37b76f0a7f4", kitSha256: "da2182576f1475347fcf2feeccbc80dbf5689379a732b6ba85dd815827e6b10e" },
      "w412-touch-dpr2-s0.8": { v138Size: "792x200", kitSize: "792x248", v138Sha256: "aeaa64e2188b091e7c42081cb3be399311bbc27ee660104e2e03d6dcb4955d36", kitSha256: "9c8847d6980c657fcf382663246af4ee08928072308924af259b0b7d2f4343d8" },
      "w412-touch-dpr2-s1": { v138Size: "792x216", kitSize: "792x264", v138Sha256: "a946ac1845ba085ddd5b535da240642e90d737a6b7c5bb9709fabb817ae776f9", kitSha256: "7163fb44be9fa57e3c1e9fe66ff8d14a7f5c24f9201443cc60a5538d970171a8" },
      "w412-touch-dpr2-s1.15": { v138Size: "792x226", kitSize: "792x274", v138Sha256: "2b47ab83d3dd097ac7b360493830ee3ecc4b93e9c5e8d98356730d4d570b115b", kitSha256: "911c610d3a1fe0e5d10b2c8100f8e92e3dd54ad09f5aacb4ca270aad86b2a835" },
      "w412-touch-dpr2-s1.3": { v138Size: "792x238", kitSize: "792x286", v138Sha256: "797fc18e9fbabab6704c8483c1121debbffa798e51a67b4746541e7a6b4aae38", kitSha256: "9d09126de1e9017809fa77f56f43e846408b6b5a31a810e7dcb01e5163dd0ed1" },
      "w412-touch-dpr2-s2": { v138Size: "792x444", kitSize: "792x492", v138Sha256: "2612a37c146240842be8d0510c23ce91edd788529c5c39d72bf0c1e56aef1f64", kitSha256: "0127b68ed20feeb1fad578b1f4d4539f60a016f44d1214afc12d8b61c9b0e213" },
    } },
    { id: "missing-shortcuts-ready-pixels-1", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 426 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 18 px; copy icons light, not rose (A5): 235 px; the page, its paragraphs at 11.5/17 px (A197): 27,187 px; the footer, without \"Press ? for shortcuts\" (#581): 354 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1-s0.8": { v138Size: "748x501", kitSize: "748x501", v138Sha256: "3a226308a967404d50491121eb60e045733bd0932653d34c54b3df05da57a829", kitSha256: "a0b6690f32a08699e2d9b2208eb68aeb8a53407502ba69cd6dfcf6265e695085" },
      "w1280-dpr1-s0.8": { v138Size: "768x501", kitSize: "768x501", v138Sha256: "9c22dc78499b9620f119ea463b945271cc63175906f6159585c35b5d4f28062a", kitSha256: "59ba155a6eb4f51f6bb44c8b6e601881f2df4a06bfe22100473ff537852360ea" },
      "w1440-dpr1-s0.8": { v138Size: "768x501", kitSize: "768x501", v138Sha256: "b282939fcab2b159b905513b6b12b2b99fcf9dcba7e0b1162bd9d95146a953f1", kitSha256: "0f324be23ba9354ce38b827246fe083d142fa7f5bc5e064cf1f0cfd2235515b9" },
    } },
    { id: "missing-shortcuts-ready-pixels-2", ...MISSING_SHORTCUTS, state: "ready", cause: "Without the \"?\" (#581) the toolbar has one row less: 9,872 px in the toolbar; left arrow edges (A87(3), D-076 at DPR 1 and 2): 21 px; copy icons light, not rose (A5): 235 px; the thumbnails, moved up by that row: 8,021 px; the page, moved up by that row and with its paragraphs at 11.5/17 px (A197): 45,958 px; the footer, moved up and without \"Press ? for shortcuts\" (#581): 39,517 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1-s1": { v138Size: "748x536", kitSize: "748x508", v138Sha256: "252c9ffeeb2ec86f8730d33f7b7888034d8b891e8a130a0bf8494a53f7882116", kitSha256: "f51fd37debaba04527f3e8df9509cd4605e00a0ed8f0e850d1aa0a0e1ad06cb1" },
    } },
    { id: "missing-shortcuts-ready-pixels-3", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 570 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; copy icons light, not rose (A5): 235 px; the page, its paragraphs at 11.5/17 px (A197): 26,526 px; the footer, without \"Press ? for shortcuts\" (#581): 573 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1-s1.15": { v138Size: "748x541", kitSize: "748x541", v138Sha256: "3f8b13f9235a901a64aa647b29804d472182f8f358984634694b7868757e9aa5", kitSha256: "f811cd02c46570d4749df35ab172c3d53fb322eb796021e58e1aa3562677e89d" },
    } },
    { id: "missing-shortcuts-ready-pixels-4", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 36 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 18 px; copy icons light, not rose (A5): 235 px; the page, its paragraphs at 11.5/17 px (A197): 25,305 px; the footer, without \"Press ? for shortcuts\" (#581): 27,986 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1-s1.3": { v138Size: "748x577", kitSize: "748x546", v138Sha256: "29f9a242b83e11802b2fbb2eeca1ff6d9c5df6ff4dfded329585ee93e8b2daa0", kitSha256: "f684c5666a0c1837357751bdb20f34ad7c5e2b3958fc0b5dc2606f348fee8318" },
    } },
    { id: "missing-shortcuts-ready-pixels-5", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 1,480 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 18 px; copy icons light, not rose (A5): 235 px; the page, its paragraphs at 11.5/17 px (A197): 18,409 px; the footer, without \"Press ? for shortcuts\" (#581): 4,892 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1-s2": { v138Size: "748x624", kitSize: "748x624", v138Sha256: "751154b81899942a4192cd9d27c2a76786c1acfe03b2a933e6f197cad7030ca5", kitSha256: "6365ec7a2f029f867f7544367222ef7a2e5f59bd6d8cb38ed66ff3740fa7ae91" },
      "w1280-dpr1-s2": { v138Size: "768x616", kitSize: "768x616", v138Sha256: "a7e59834509651ae10d185b9d2b872d6500a578e474d2e30c7ea4458e533baa1", kitSha256: "84f36069a2b898561da273d246dc86ec4e2370a613f879fd0c801fa136b8cd9e" },
      "w1440-dpr1-s2": { v138Size: "768x616", kitSize: "768x616", v138Sha256: "109308aee7c25a0578d6207fc8d47ba4c4b58302c5c2f2e54ab2a3aa59a5bf22", kitSha256: "a792468b1ad9f0708992ca237868c20ecfb76795a4019ed8234749c06f6fd5a3" },
    } },
    { id: "missing-shortcuts-ready-pixels-6", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 766 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; copy icons light, not rose (A5): 368 px; the page, its paragraphs at 11.5/17 px (A197): 40,681 px; the footer, without \"Press ? for shortcuts\" (#581): 446 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.25-s0.8": { v138Size: "935x626", kitSize: "935x626", v138Sha256: "790f812ee50045a4df14534385954fc6652d56df9539563e8562f96e7176098f", kitSha256: "3c1e44ba199d7b3097b5fc10b7641687b10f0b95bc3564b05404b29331af5d99" },
    } },
    { id: "missing-shortcuts-ready-pixels-7", ...MISSING_SHORTCUTS, state: "ready", cause: "Without the \"?\" (#581) the toolbar has one row less: 16,294 px in the toolbar; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; copy icons light, not rose (A5): 339 px; the thumbnails, moved up by that row: 12,669 px; the page, moved up by that row and with its paragraphs at 11.5/17 px (A197): 69,370 px; the footer, moved up and without \"Press ? for shortcuts\" (#581): 62,293 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.25-s1": { v138Size: "935x670", kitSize: "935x635", v138Sha256: "10c7d05d42a761d8d435062f76423e629edd7f630979f9b1e333fa128d108925", kitSha256: "42ea94029c76cede892f151ee021ffb5cd071d26fc49415441b6d45b4a5b2b5c" },
    } },
    { id: "missing-shortcuts-ready-pixels-8", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 827 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 17 px; copy icons light, not rose (A5): 383 px; the page, its paragraphs at 11.5/17 px (A197): 39,422 px; the footer, without \"Press ? for shortcuts\" (#581): 821 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.25-s1.15": { v138Size: "935x676", kitSize: "935x676", v138Sha256: "c13ba4aea4cf40d8a2ed8add986a901cda8ed5cc17a5aafd8fc5815ef9d46863", kitSha256: "5269e8ba71a7e9ac9babb5adb08b9568cd7fb60aec291f6953c4b721e75c6e57" },
    } },
    { id: "missing-shortcuts-ready-pixels-9", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 96 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 15 px; copy icons light, not rose (A5): 316 px; the page, its paragraphs at 11.5/17 px (A197): 38,032 px; the footer, without \"Press ? for shortcuts\" (#581): 43,702 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.25-s1.3": { v138Size: "935x721", kitSize: "935x683", v138Sha256: "c2e37a10977fb17787988dfe2e027f1ce0d286620dd8fc46d2c27304cfb36332", kitSha256: "2417d9096e5b336e0ea56586d4bad5107d0e6574fb7413556ae84490cbe643a0" },
    } },
    { id: "missing-shortcuts-ready-pixels-10", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 2,320 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; copy icons light, not rose (A5): 368 px; the page, its paragraphs at 11.5/17 px (A197): 26,664 px; the footer, without \"Press ? for shortcuts\" (#581): 7,702 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.25-s2": { v138Size: "935x780", kitSize: "935x780", v138Sha256: "6d20008dabc7d6c28409c170becf249bc6371b8e18cc9d5f937f9532fe6de5c5", kitSha256: "1ce250820529befad974010b0a6eeb2c82c66573d3c543df305bc526a97407e2" },
    } },
    { id: "missing-shortcuts-ready-pixels-11", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 981 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 21 px; copy icons light, not rose (A5): 466 px; the page, its paragraphs at 11.5/17 px (A197): 55,765 px; the footer, without \"Press ? for shortcuts\" (#581): 659 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.5-s0.8": { v138Size: "1122x752", kitSize: "1122x752", v138Sha256: "9a2a74b18a995de5f257b2a4c1d1e29d4d88fa9ad7cfaca612e4e7844d4414ba", kitSha256: "b54a5ed4d18743992203ef62e04cae9c258b82d342a3dc4abad164358640e071" },
    } },
    { id: "missing-shortcuts-ready-pixels-12", ...MISSING_SHORTCUTS, state: "ready", cause: "Without the \"?\" (#581) the toolbar has one row less: 22,813 px in the toolbar; left arrow edges (A87(3), D-076 at DPR 1 and 2): 21 px; copy icons light, not rose (A5): 466 px; the thumbnails, moved up by that row: 17,178 px; the page, moved up by that row and with its paragraphs at 11.5/17 px (A197): 97,358 px; the footer, moved up and without \"Press ? for shortcuts\" (#581): 89,218 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.5-s1": { v138Size: "1122x804", kitSize: "1122x762", v138Sha256: "80b404791f5955d01fc640a667cc8c2f7e80ba35ba50c7cad2165e4a12d891e0", kitSha256: "52324189629c450156c46a1c1b4e7aaa0b0d08b4fae02f583d06bf66c8c001f1" },
    } },
    { id: "missing-shortcuts-ready-pixels-13", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 902 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 49 px; copy icons light, not rose (A5): 423 px; the page, its paragraphs at 11.5/17 px (A197): 51,943 px; the footer, without \"Press ? for shortcuts\" (#581): 1,180 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.5-s1.15": { v138Size: "1122x812", kitSize: "1122x812", v138Sha256: "7d5ee66ea3d2e7690a43185d41882e4a6abdf94f6d0e790f69ab1e434c7fde46", kitSha256: "558ce64426c9b130f43ee03b3d5cdb6786484efd34001389f789174ca02bcf03" },
    } },
    { id: "missing-shortcuts-ready-pixels-14", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 71 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 49 px; copy icons light, not rose (A5): 423 px; the page, its paragraphs at 11.5/17 px (A197): 50,727 px; the footer, without \"Press ? for shortcuts\" (#581): 63,741 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.5-s1.3": { v138Size: "1122x866", kitSize: "1122x819", v138Sha256: "7e16d3e7367ec7d2d9e114c8bf56f2fa81a1770787517f2e8eadaa7fda5a8ca1", kitSha256: "238734ed7bf5719137fe049af0a6660f85e80141b9a783c9b4639e905d8070ce" },
    } },
    { id: "missing-shortcuts-ready-pixels-15", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 2,967 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 49 px; copy icons light, not rose (A5): 423 px; the page, its paragraphs at 11.5/17 px (A197): 36,581 px; the footer, without \"Press ? for shortcuts\" (#581): 10,088 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.5-s2": { v138Size: "1122x936", kitSize: "1122x936", v138Sha256: "2536480188f3a62c139c2b66c42d06c86786192363b80f46e0cb4390db98b872", kitSha256: "2359deeb3ba250b0f1a72b12f1e0e3eb205878f8162f0e6890ba09d47094cba7" },
    } },
    { id: "missing-shortcuts-ready-pixels-16", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 1,032 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 53 px; copy icons light, not rose (A5): 799 px; the page, its paragraphs at 11.5/17 px (A197): 89,345 px; the footer, without \"Press ? for shortcuts\" (#581): 1,023 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr2-s0.8": { v138Size: "1496x1002", kitSize: "1496x1002", v138Sha256: "c81c069f38a804f5d29f043ce01b01d791fac3137bf37d7e11c762d6a7273de6", kitSha256: "be49f994231165d7d1e5a17a7e940e919732699ff71ad56f49eac3ab8134a3ba" },
    } },
    { id: "missing-shortcuts-ready-pixels-17", ...MISSING_SHORTCUTS, state: "ready", cause: "Without the \"?\" (#581) the toolbar has one row less: 37,565 px in the toolbar; left arrow edges (A87(3), D-076 at DPR 1 and 2): 80 px; copy icons light, not rose (A5): 799 px; the thumbnails, moved up by that row: 29,441 px; the page, moved up by that row and with its paragraphs at 11.5/17 px (A197): 162,662 px; the footer, moved up and without \"Press ? for shortcuts\" (#581): 157,126 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr2-s1": { v138Size: "1496x1072", kitSize: "1496x1016", v138Sha256: "f5777947f4580212e08f829049310cb9c1405b5d0561089f8f293a4ee817242b", kitSha256: "531d2c48d7b9c7fe3db8bc5a7cc78760b133f0bdde714a65050efc0bb3c9da9f" },
    } },
    { id: "missing-shortcuts-ready-pixels-18", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 1,696 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 80 px; copy icons light, not rose (A5): 799 px; the page, its paragraphs at 11.5/17 px (A197): 86,207 px; the footer, without \"Press ? for shortcuts\" (#581): 1,793 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr2-s1.15": { v138Size: "1496x1082", kitSize: "1496x1082", v138Sha256: "cd4f46f963ebe6b9d5fa8564fa7575ef2bb02fe829763666df7f543917660865", kitSha256: "10c5dfa135296d4d6ff46efca87cf11678caf69f065d21fbc36c29937bb39342" },
    } },
    { id: "missing-shortcuts-ready-pixels-19", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 107 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 80 px; copy icons light, not rose (A5): 799 px; the page, its paragraphs at 11.5/17 px (A197): 84,228 px; the footer, without \"Press ? for shortcuts\" (#581): 111,194 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr2-s1.3": { v138Size: "1496x1154", kitSize: "1496x1092", v138Sha256: "7852d6d633f4849840ca021c82b25dcabae56a76f0d5d0ff462070bd7775c029", kitSha256: "d8f4b023444a4101bef0f09abc69fb9553b2189ef7504e0a5ba4dc5063f17618" },
    } },
    { id: "missing-shortcuts-ready-pixels-20", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 5,038 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 80 px; copy icons light, not rose (A5): 799 px; the page, its paragraphs at 11.5/17 px (A197): 62,318 px; the footer, without \"Press ? for shortcuts\" (#581): 16,692 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr2-s2": { v138Size: "1496x1248", kitSize: "1496x1248", v138Sha256: "aac6fd0e6e67bee2e12a7e783bb475af944d81b64cb94050d942fe6d58956ec0", kitSha256: "6f891afa24f243937c68c3224ba46d81f03ad19415cbfc7400f68dea65c14c6f" },
    } },
    { id: "missing-shortcuts-ready-pixels-21", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 488 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 18 px; copy icons light, not rose (A5): 235 px; the page, its paragraphs at 11.5/17 px (A197): 32,332 px; the footer, without \"Press ? for shortcuts\" (#581): 446 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1-s1": { v138Size: "768x508", kitSize: "768x508", v138Sha256: "92351d4a8d1e986e071496d6dfc0acae55d9f79600ad0772704dfcdc47e143b4", kitSha256: "ce5f5c143a897705b500bae8f43a009487f91733857c7376cca1253614a3e9bc" },
      "w1440-dpr1-s1": { v138Size: "768x508", kitSize: "768x508", v138Sha256: "92351d4a8d1e986e071496d6dfc0acae55d9f79600ad0772704dfcdc47e143b4", kitSha256: "ce5f5c143a897705b500bae8f43a009487f91733857c7376cca1253614a3e9bc" },
    } },
    { id: "missing-shortcuts-ready-pixels-22", ...MISSING_SHORTCUTS, state: "ready", cause: "Without the \"?\" (#581) the toolbar has one row less: 10,283 px in the toolbar; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; copy icons light, not rose (A5): 235 px; the thumbnails, moved up by that row: 9,610 px; the page, moved up by that row and with its paragraphs at 11.5/17 px (A197): 43,371 px; the footer, moved up and without \"Press ? for shortcuts\" (#581): 41,634 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1-s1.15": { v138Size: "768x541", kitSize: "768x513", v138Sha256: "7a41e066d92422df0286f85d748feb74fd2642e202a962a7939c59bc958eb4f3", kitSha256: "1a00cbfa08657c458ce699f20fd8ce8f754f32110e89fa4925b419fe404e0af2" },
      "w1440-dpr1-s1.15": { v138Size: "768x541", kitSize: "768x513", v138Sha256: "7a41e066d92422df0286f85d748feb74fd2642e202a962a7939c59bc958eb4f3", kitSha256: "1a00cbfa08657c458ce699f20fd8ce8f754f32110e89fa4925b419fe404e0af2" },
    } },
    { id: "missing-shortcuts-ready-pixels-23", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 36 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 18 px; copy icons light, not rose (A5): 235 px; the page, its paragraphs at 11.5/17 px (A197): 25,305 px; the footer, without \"Press ? for shortcuts\" (#581): 28,706 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1-s1.3": { v138Size: "768x577", kitSize: "768x546", v138Sha256: "e23e6c73f44904ba8eaaff1deb8788662530a349c03af13df432623179de73f0", kitSha256: "71e284b8a499cd71328482c880cf872dbd53789de83059924763ce2f066fb231" },
      "w1440-dpr1-s1.3": { v138Size: "768x577", kitSize: "768x546", v138Sha256: "e23e6c73f44904ba8eaaff1deb8788662530a349c03af13df432623179de73f0", kitSha256: "71e284b8a499cd71328482c880cf872dbd53789de83059924763ce2f066fb231" },
    } },
    { id: "missing-shortcuts-ready-pixels-24", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 766 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; copy icons light, not rose (A5): 368 px; the page, its paragraphs at 11.5/17 px (A197): 40,642 px; the footer, without \"Press ? for shortcuts\" (#581): 446 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.25-s0.8": { v138Size: "960x626", kitSize: "960x626", v138Sha256: "941c28b2e2c963a72428701426ed79d7ba1aa2ec45447dcf7f2bc215ab97a149", kitSha256: "7924b4b7b3c1bedb212e9c83e9e18321bb730adb39d206f68ca2fa1c066ee630" },
    } },
    { id: "missing-shortcuts-ready-pixels-25", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 745 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; copy icons light, not rose (A5): 339 px; the page, its paragraphs at 11.5/17 px (A197): 47,171 px; the footer, without \"Press ? for shortcuts\" (#581): 673 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.25-s1": { v138Size: "960x635", kitSize: "960x635", v138Sha256: "0bd5da3e47f5c04aa624d2f69eaa529d9d3604c15d584ff9ae21abc5206fc2d2", kitSha256: "745eb2c980a1e07c2f2ece48b309c3f004d97de74f15891aad0fb1101d515a50" },
    } },
    { id: "missing-shortcuts-ready-pixels-26", ...MISSING_SHORTCUTS, state: "ready", cause: "Without the \"?\" (#581) the toolbar has one row less: 17,010 px in the toolbar; left arrow edges (A87(3), D-076 at DPR 1 and 2): 17 px; copy icons light, not rose (A5): 383 px; the thumbnails, moved up by that row: 15,011 px; the page, moved up by that row and with its paragraphs at 11.5/17 px (A197): 67,087 px; the footer, moved up and without \"Press ? for shortcuts\" (#581): 64,729 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.25-s1.15": { v138Size: "960x676", kitSize: "960x641", v138Sha256: "9c0a3d3ec08792c6e6f17c60f360b820be948675ec0cf7d9702c9384a414c4d3", kitSha256: "0068751c227551db938bccd4822294cd5a47790148f118703da94fc54dd96193" },
    } },
    { id: "missing-shortcuts-ready-pixels-27", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 96 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 15 px; copy icons light, not rose (A5): 316 px; the page, its paragraphs at 11.5/17 px (A197): 38,151 px; the footer, without \"Press ? for shortcuts\" (#581): 44,827 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.25-s1.3": { v138Size: "960x721", kitSize: "960x683", v138Sha256: "9d1abae884b41daa9387fcd40151f3f2f42c7f80b15991357fd3c4e27b864b99", kitSha256: "551b06801e86d923d34429b35cdb9e977bdebb449c08d640c2c96c4f82d952fd" },
    } },
    { id: "missing-shortcuts-ready-pixels-28", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 2,320 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; copy icons light, not rose (A5): 368 px; the page, its paragraphs at 11.5/17 px (A197): 26,679 px; the footer, without \"Press ? for shortcuts\" (#581): 7,702 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.25-s2": { v138Size: "960x770", kitSize: "960x770", v138Sha256: "373a42fc31fafdee25de546c0e196d8e5be115e9e45a5a605b5f75444985e874", kitSha256: "a50411c488d25deb5d5edccc708da3a07729f495893a98e4d156fd147d89cf36" },
    } },
    { id: "missing-shortcuts-ready-pixels-29", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 979 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 21 px; copy icons light, not rose (A5): 466 px; the page, its paragraphs at 11.5/17 px (A197): 55,765 px; the footer, without \"Press ? for shortcuts\" (#581): 659 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.5-s0.8": { v138Size: "1152x752", kitSize: "1152x752", v138Sha256: "d75d76ad50e32f6ac9e97830d61451029ac93fbcada20f79e6ec6e55d9b592a9", kitSha256: "cf079d482efd7243ad3eeeefffb7294e2329381347272c2e0d9f74813768be31" },
    } },
    { id: "missing-shortcuts-ready-pixels-30", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 977 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 21 px; copy icons light, not rose (A5): 466 px; the page, its paragraphs at 11.5/17 px (A197): 66,401 px; the footer, without \"Press ? for shortcuts\" (#581): 875 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.5-s1": { v138Size: "1152x762", kitSize: "1152x762", v138Sha256: "3ecb635ce4c70031d54758b821b4415fda850a96f7b14ac6c99e485252296bd3", kitSha256: "bd2cce79b5b3899a9b97f0930910cd64694a88573d8223b5a3129dd7507c22b0" },
    } },
    { id: "missing-shortcuts-ready-pixels-31", ...MISSING_SHORTCUTS, state: "ready", cause: "Without the \"?\" (#581) the toolbar has one row less: 23,641 px in the toolbar; left arrow edges (A87(3), D-076 at DPR 1 and 2): 49 px; copy icons light, not rose (A5): 423 px; the thumbnails, moved up by that row: 20,895 px; the page, moved up by that row and with its paragraphs at 11.5/17 px (A197): 89,567 px; the footer, moved up and without \"Press ? for shortcuts\" (#581): 93,870 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.5-s1.15": { v138Size: "1152x812", kitSize: "1152x770", v138Sha256: "30ab7b52d3cb83a520949b98b3a36273023028822846e238d2611fd806729fa7", kitSha256: "684e278607fb5c33be835cc9a1af9317c55b2236d2ddfea6b86bded179f6cdf2" },
      "w1440-dpr1.5-s1.15": { v138Size: "1152x812", kitSize: "1152x770", v138Sha256: "30ab7b52d3cb83a520949b98b3a36273023028822846e238d2611fd806729fa7", kitSha256: "684e278607fb5c33be835cc9a1af9317c55b2236d2ddfea6b86bded179f6cdf2" },
    } },
    { id: "missing-shortcuts-ready-pixels-32", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 71 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 41 px; copy icons light, not rose (A5): 423 px; the page, its paragraphs at 11.5/17 px (A197): 50,727 px; the footer, without \"Press ? for shortcuts\" (#581): 65,391 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.5-s1.3": { v138Size: "1152x866", kitSize: "1152x819", v138Sha256: "c78f871227d6d7728d8f5f4be8dcab6b1ee07c786e4b6b6a023a40d12a1359bf", kitSha256: "24ef5df6df1bc720a47b636009ff8f98811738a3bafd93271197a1e7bf59bb25" },
      "w1440-dpr1.5-s1.3": { v138Size: "1152x866", kitSize: "1152x819", v138Sha256: "b8918459f161215a15e0474b71d8713408fe60eccdd277db311a7b9ce0914620", kitSha256: "c9c34d82407e71792a969e8b90fd0825881d5061714ab319ca260dedaefc83cf" },
    } },
    { id: "missing-shortcuts-ready-pixels-33", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 2,967 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 48 px; copy icons light, not rose (A5): 423 px; the page, its paragraphs at 11.5/17 px (A197): 36,581 px; the footer, without \"Press ? for shortcuts\" (#581): 10,088 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.5-s2": { v138Size: "1152x924", kitSize: "1152x924", v138Sha256: "80f633f609d5477a6d1c74e7953056546f0a46993397b56de5f7b04b2d628866", kitSha256: "37851d5f0de77662983ef16bf55687410c433479d9fccb8368bcd69709c7f1a0" },
      "w1440-dpr1.5-s2": { v138Size: "1152x924", kitSize: "1152x924", v138Sha256: "13cd2baab2898c2e25e7e5717325c0d24628adb4fad087feda7937bb04f5edf6", kitSha256: "257fb0e4796d05fc780c9fe3890bd4a8f66112e77529934fd3e2e21e868b4375" },
    } },
    { id: "missing-shortcuts-ready-pixels-34", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 1,032 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 80 px; copy icons light, not rose (A5): 799 px; the page, its paragraphs at 11.5/17 px (A197): 89,345 px; the footer, without \"Press ? for shortcuts\" (#581): 1,023 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr2-s0.8": { v138Size: "1536x1002", kitSize: "1536x1002", v138Sha256: "ac873acd88727ed0438b14f01b19d9803394fdcb8bcd4ca609d6d6b2f2c1a991", kitSha256: "7202a89ae20835138e3fee658ebee086400e199a24884065267e5f72d2544549" },
      "w1440-dpr2-s0.8": { v138Size: "1536x1002", kitSize: "1536x1002", v138Sha256: "ac873acd88727ed0438b14f01b19d9803394fdcb8bcd4ca609d6d6b2f2c1a991", kitSha256: "7202a89ae20835138e3fee658ebee086400e199a24884065267e5f72d2544549" },
    } },
    { id: "missing-shortcuts-ready-pixels-35", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 1,486 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 80 px; copy icons light, not rose (A5): 799 px; the page, its paragraphs at 11.5/17 px (A197): 110,146 px; the footer, without \"Press ? for shortcuts\" (#581): 2,425 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr2-s1": { v138Size: "1536x1016", kitSize: "1536x1016", v138Sha256: "e415732951fa60a85dc18bc89d2abda184cab2576a19cb2d0c772948d7c36e3a", kitSha256: "c97722fd78b21e6a59ad5ea76da2a3e49f908f81208923c7a1103a89de4f5129" },
      "w1440-dpr2-s1": { v138Size: "1536x1016", kitSize: "1536x1016", v138Sha256: "12f4cba0742893ffc8f837dba9a917cfc4733ac1c970ce34b12182be5b923efc", kitSha256: "a3c9af2dfd3f61b9af8673ef28c3e344f2436d805dd2f4eb07da14c341f1ee40" },
    } },
    { id: "missing-shortcuts-ready-pixels-36", ...MISSING_SHORTCUTS, state: "ready", cause: "Without the \"?\" (#581) the toolbar has one row less: 40,262 px in the toolbar; left arrow edges (A87(3), D-076 at DPR 1 and 2): 80 px; copy icons light, not rose (A5): 799 px; the thumbnails, moved up by that row: 34,124 px; the page, moved up by that row and with its paragraphs at 11.5/17 px (A197): 149,138 px; the footer, moved up and without \"Press ? for shortcuts\" (#581): 165,884 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr2-s1.15": { v138Size: "1536x1082", kitSize: "1536x1026", v138Sha256: "e5ef9c5e6db34ae066d482887bfb938d263934d16ef9c50857cd3ec28acc594a", kitSha256: "bf7c37b97846877aa1cf6bd3f67643bf9a17af15e5def38f54b57371c19f9aaa" },
      "w1440-dpr2-s1.15": { v138Size: "1536x1082", kitSize: "1536x1026", v138Sha256: "1535b0ea936cc5680ab52268fa064fb7a36c896ac8857936df4a53744da34e77", kitSha256: "7a217ce77c25e3b89797db27dfb2c681d92827cba31118ba1aa65a0086155c50" },
    } },
    { id: "missing-shortcuts-ready-pixels-37", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 107 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 80 px; copy icons light, not rose (A5): 799 px; the page, its paragraphs at 11.5/17 px (A197): 84,228 px; the footer, without \"Press ? for shortcuts\" (#581): 114,074 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr2-s1.3": { v138Size: "1536x1154", kitSize: "1536x1092", v138Sha256: "4118a320aeaf45b42b6474a15fa1d367cbb8e106ba9a299a405457d127757ff9", kitSha256: "ef129feade5c63d63fbef046dcd0cb45bdf74283d7e6741cc3573554ed616a5b" },
      "w1440-dpr2-s1.3": { v138Size: "1536x1154", kitSize: "1536x1092", v138Sha256: "b15e1eae870d256e0b3a14bf72e23f07afa9d66e1c92fa2b3764f442e24c7f30", kitSha256: "4f9d389efaf3940d5d43f56b48659e82a5684b01de460b9de4165b82ddbfcd5c" },
    } },
    { id: "missing-shortcuts-ready-pixels-38", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 5,038 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 53 px; copy icons light, not rose (A5): 799 px; the page, its paragraphs at 11.5/17 px (A197): 62,318 px; the footer, without \"Press ? for shortcuts\" (#581): 16,692 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr2-s2": { v138Size: "1536x1232", kitSize: "1536x1232", v138Sha256: "9b4a09171ac1315197baf8cc5914b5b1d944bfe3ec68c485016976eff8da19b7", kitSha256: "a742462d360e35d983b5b25074d023a9c0fb55a07b6b51d653a953bc753194ee" },
      "w1440-dpr2-s2": { v138Size: "1536x1232", kitSize: "1536x1232", v138Sha256: "342e0b8a32a980f9b7da624607d24d59de2804769c0a3bc149370c5902f86fc9", kitSha256: "d9d361e87b40305837e9252a0f75140b8724bf5aebe1d0ed0fa46436e34a6067" },
    } },
    { id: "missing-shortcuts-ready-pixels-39", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 757 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; copy icons light, not rose (A5): 368 px; the page, its paragraphs at 11.5/17 px (A197): 40,642 px; the footer, without \"Press ? for shortcuts\" (#581): 446 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1440-dpr1.25-s0.8": { v138Size: "960x626", kitSize: "960x626", v138Sha256: "8ee1567a234c223b1310761d1d0052456aa89d2debadafbc61c3b2668aad7e48", kitSha256: "068a547a5125b30d63284a80bd6a34fdea1a7ca15502717e71a2cbcb552051a7" },
    } },
    { id: "missing-shortcuts-ready-pixels-40", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 736 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; copy icons light, not rose (A5): 339 px; the page, its paragraphs at 11.5/17 px (A197): 47,171 px; the footer, without \"Press ? for shortcuts\" (#581): 673 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1440-dpr1.25-s1": { v138Size: "960x635", kitSize: "960x635", v138Sha256: "8cd656c0f0575d6584d97f7e2544ee60fa94fb9198860f28ad1575726790321b", kitSha256: "77eb2b66cfe2088e956ad6bcc98c045f23b2ae0c748782df2408bbde5124acf1" },
    } },
    { id: "missing-shortcuts-ready-pixels-41", ...MISSING_SHORTCUTS, state: "ready", cause: "Without the \"?\" (#581) the toolbar has one row less: 16,994 px in the toolbar; left arrow edges (A87(3), D-076 at DPR 1 and 2): 17 px; copy icons light, not rose (A5): 383 px; the thumbnails, moved up by that row: 15,011 px; the page, moved up by that row and with its paragraphs at 11.5/17 px (A197): 67,087 px; the footer, moved up and without \"Press ? for shortcuts\" (#581): 64,729 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1440-dpr1.25-s1.15": { v138Size: "960x676", kitSize: "960x641", v138Sha256: "91c4601589c4a03e3137b09033b83110595adf7b983dd9b19112abbf788bd3da", kitSha256: "9c09c99c947aa7348a718e0d7d97366f93368bc9cdb7f2c2d05c55316f4292bf" },
    } },
    { id: "missing-shortcuts-ready-pixels-42", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 94 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 15 px; copy icons light, not rose (A5): 316 px; the page, its paragraphs at 11.5/17 px (A197): 38,151 px; the footer, without \"Press ? for shortcuts\" (#581): 44,827 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1440-dpr1.25-s1.3": { v138Size: "960x721", kitSize: "960x683", v138Sha256: "dae674ed74b870f513c8b658526de927ddc53a83ff4bbb92f5ae042364910781", kitSha256: "d139521c32034f1eead51979801ca0597026c02ace86779c55c3c9c2f93eed5a" },
    } },
    { id: "missing-shortcuts-ready-pixels-43", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 2,311 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; copy icons light, not rose (A5): 368 px; the page, its paragraphs at 11.5/17 px (A197): 26,679 px; the footer, without \"Press ? for shortcuts\" (#581): 7,702 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1440-dpr1.25-s2": { v138Size: "960x770", kitSize: "960x770", v138Sha256: "8f83bd1a88587be4ddced9932443ba88c8c10bd953420bf0b29a98577b5a808a", kitSha256: "4080167525e50e8bcc991bea2ed30135ce3720c453ca12da0972d1cc42f5b295" },
    } },
    { id: "missing-shortcuts-ready-pixels-44", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 978 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 21 px; copy icons light, not rose (A5): 466 px; the page, its paragraphs at 11.5/17 px (A197): 55,765 px; the footer, without \"Press ? for shortcuts\" (#581): 659 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1440-dpr1.5-s0.8": { v138Size: "1152x752", kitSize: "1152x752", v138Sha256: "95c8ce754fc343039324e2eef4d86fe34b8243d939da0152b7bd5ec1ad1d7fd9", kitSha256: "080f5372aabc2f1924034ef61836c53bb3e12bd14ffc4960dc9346011356fc5a" },
    } },
    { id: "missing-shortcuts-ready-pixels-45", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 975 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 21 px; copy icons light, not rose (A5): 466 px; the page, its paragraphs at 11.5/17 px (A197): 66,401 px; the footer, without \"Press ? for shortcuts\" (#581): 875 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1440-dpr1.5-s1": { v138Size: "1152x762", kitSize: "1152x762", v138Sha256: "c5ce7bf8f6ce18409e2f4cd08156cb303eae9537bcf3b1efafa627e881c9d5e5", kitSha256: "ee31b22f06a67c179af4b8b2c27991ee9099460726c2868a4bdee31fc2453942" },
    } },
    { id: "missing-shortcuts-ready-pixels-46", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 426 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 18 px; copy icons light, not rose (A5): 235 px; the page, its paragraphs at 11.5/17 px (A197): 15,993 px; the footer, without \"Press ? for shortcuts\" (#581): 11,474 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1-s0.8": { v138Size: "392x584", kitSize: "392x561", v138Sha256: "4d97e6332a07dabf409e5c7d298864b97b522cb499571691502aebfd2f847b67", kitSha256: "39a4e896942bb636c9704fa5b394e2aaa5b0f5c67ba118c6482f9c0fc3a4a0ef" },
    } },
    { id: "missing-shortcuts-ready-pixels-47", ...MISSING_SHORTCUTS, state: "ready", cause: "Without the \"?\" (#581) the toolbar has one row less: 5,503 px in the toolbar; left arrow edges (A87(3), D-076 at DPR 1 and 2): 18 px; copy icons light, not rose (A5): 235 px; the thumbnails, moved up by that row: 14,498 px; the page, moved up by that row and with its paragraphs at 11.5/17 px (A197): 27,178 px; the footer, moved up and without \"Press ? for shortcuts\" (#581): 30,215 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1-s1": { v138Size: "392x656", kitSize: "392x612", v138Sha256: "afaa0c6fa9bc7148e5e81e71f25e268fb6ecf112de966a6b66a1d66958410bed", kitSha256: "48d04490e0fcc3a4c61d07c0e6365510495f561c85077b58420963e238f7e22b" },
    } },
    { id: "missing-shortcuts-ready-pixels-48", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 570 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 18 px; copy icons light, not rose (A5): 235 px; the page, its paragraphs at 11.5/17 px (A197): 13,378 px; the footer, without \"Press ? for shortcuts\" (#581): 10,526 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1-s1.15": { v138Size: "392x668", kitSize: "392x650", v138Sha256: "103eaeb29288fbe67b69f43c0a9f9fac9bc613b527543dee77d7086273a525d6", kitSha256: "07c6a88d741896f9f9936d6de3d64ce07a191594c17f601ed8e946fc37c4aa87" },
    } },
    { id: "missing-shortcuts-ready-pixels-49", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 634 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 18 px; copy icons light, not rose (A5): 235 px; the page, its paragraphs at 11.5/17 px (A197): 12,028 px; the footer, without \"Press ? for shortcuts\" (#581): 12,041 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1-s1.3": { v138Size: "392x681", kitSize: "392x660", v138Sha256: "71b05816792bb90e025ad544a40489c7de79383ded9922cce935963bfb28f04c", kitSha256: "3d882b86c74d3e2c9de8af2b64f4479860c03bdf2c01fdeedaabea47655a69d6" },
    } },
    { id: "missing-shortcuts-ready-pixels-50", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 1,480 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 18 px; copy icons light, not rose (A5): 235 px; the page, its paragraphs at 11.5/17 px (A197): 4,685 px; the footer, without \"Press ? for shortcuts\" (#581): 18,816 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1-s2": { v138Size: "392x888", kitSize: "392x856", v138Sha256: "26ce6441b327653a1ff88fd701c3fe28149393cad182342f1e7212c4cd565291", kitSha256: "7a763694a04d87697c85ad8be3896be41c2d7c3846a5688312dcb088cd2274bf" },
    } },
    { id: "missing-shortcuts-ready-pixels-51", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 766 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; copy icons light, not rose (A5): 368 px; the page, its paragraphs at 11.5/17 px (A197): 22,966 px; the footer, without \"Press ? for shortcuts\" (#581): 17,792 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.25-s0.8": { v138Size: "490x730", kitSize: "490x701", v138Sha256: "291d95f23ac0148dc60192488b1789df5f949bc2c93adc86f0cb241cb28edabc", kitSha256: "3a379c1f1426f33370f45a2c1c82e0f7bd18f1918323e0cb158a8e50063ad028" },
    } },
    { id: "missing-shortcuts-ready-pixels-52", ...MISSING_SHORTCUTS, state: "ready", cause: "Without the \"?\" (#581) the toolbar has one row less: 9,101 px in the toolbar; left arrow edges (A87(3), D-076 at DPR 1 and 2): 22 px; copy icons light, not rose (A5): 364 px; the thumbnails, moved up by that row: 23,353 px; the page, moved up by that row and with its paragraphs at 11.5/17 px (A197): 40,122 px; the footer, moved up and without \"Press ? for shortcuts\" (#581): 47,593 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.25-s1": { v138Size: "490x820", kitSize: "490x765", v138Sha256: "db942143aff6631bdec67b85086a18bf75b8bb927745e8c8fd4aaa35bc287e90", kitSha256: "a83d6a4b3fe81f85ce9e77d934ba24dddab3b0752851f748f50964d921661852" },
    } },
    { id: "missing-shortcuts-ready-pixels-53", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 827 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 18 px; copy icons light, not rose (A5): 383 px; the page, its paragraphs at 11.5/17 px (A197): 20,269 px; the footer, without \"Press ? for shortcuts\" (#581): 16,492 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.25-s1.15": { v138Size: "490x835", kitSize: "490x813", v138Sha256: "1316036d240f342098eed386017b3dc9791995bf9c7dd714d117c963f6589591", kitSha256: "5def55fa57832fc2a1fe97196b9134099b6a46250a3ae52c941eeddf9e468536" },
    } },
    { id: "missing-shortcuts-ready-pixels-54", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 932 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 15 px; copy icons light, not rose (A5): 345 px; the page, its paragraphs at 11.5/17 px (A197): 18,236 px; the footer, without \"Press ? for shortcuts\" (#581): 18,954 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.25-s1.3": { v138Size: "490x851", kitSize: "490x825", v138Sha256: "29d64d12afc689aa4a281dcf9fc6afc7a24bcd95f56763b03f56706c31a61112", kitSha256: "a441b9f4ef89eb05cc3b53c3f7dc0a4cdb04e69e65cec9d23a020ad386101e7e" },
    } },
    { id: "missing-shortcuts-ready-pixels-55", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 2,320 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; copy icons light, not rose (A5): 364 px; the page, its paragraphs at 11.5/17 px (A197): 6,711 px; the footer, without \"Press ? for shortcuts\" (#581): 29,776 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.25-s2": { v138Size: "490x1110", kitSize: "490x1070", v138Sha256: "6d5ebe1ec97e510adad68245043b5f5307d499d2dc559f58d3e5babfa722daec", kitSha256: "7a8a051a9f8192c38a545dfa360eeb2b9d4a6b63f515aca59994df64166a8324" },
    } },
    { id: "missing-shortcuts-ready-pixels-56", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 981 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; copy icons light, not rose (A5): 466 px; the page, its paragraphs at 11.5/17 px (A197): 31,457 px; the footer, without \"Press ? for shortcuts\" (#581): 25,677 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.5-s0.8": { v138Size: "588x876", kitSize: "588x842", v138Sha256: "6899194b52118086df848115834a242e1537f1a29085572e3b8bbf0c613c8b97", kitSha256: "da5c2713afadac610a00ce736dfab85b97e985126087531d7ceb3d12eed391e0" },
    } },
    { id: "missing-shortcuts-ready-pixels-57", ...MISSING_SHORTCUTS, state: "ready", cause: "Without the \"?\" (#581) the toolbar has one row less: 12,706 px in the toolbar; left arrow edges (A87(3), D-076 at DPR 1 and 2): 21 px; copy icons light, not rose (A5): 466 px; the thumbnails, moved up by that row: 32,565 px; the page, moved up by that row and with its paragraphs at 11.5/17 px (A197): 55,795 px; the footer, moved up and without \"Press ? for shortcuts\" (#581): 68,404 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.5-s1": { v138Size: "588x984", kitSize: "588x918", v138Sha256: "17841b8d9e87182622774fb56f894f82d85d3a3838704adcb233f91c9ab264d5", kitSha256: "7177fcbb3a6b762b000bcd41c00772456b8e82fc9cd24d27da60a9218853e016" },
    } },
    { id: "missing-shortcuts-ready-pixels-58", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 1,189 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 49 px; copy icons light, not rose (A5): 423 px; the page, its paragraphs at 11.5/17 px (A197): 26,581 px; the footer, without \"Press ? for shortcuts\" (#581): 23,735 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.5-s1.15": { v138Size: "588x1002", kitSize: "588x975", v138Sha256: "de596bcf76e586e592fc8d9d9747b4d576d4fc74afe1429a0cb2b4d057029a05", kitSha256: "5cd83ad79fd00843a72ecf00f14adf0d760842cfcbe624bccf4e959aa1c1c43b" },
    } },
    { id: "missing-shortcuts-ready-pixels-59", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 1,412 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 49 px; copy icons light, not rose (A5): 423 px; the page, its paragraphs at 11.5/17 px (A197): 24,079 px; the footer, without \"Press ? for shortcuts\" (#581): 27,088 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.5-s1.3": { v138Size: "588x1022", kitSize: "588x990", v138Sha256: "d1a9d3c302af93d60b660d8d2848b49e6aa255b3ae9124d03cc83f83f5c7685b", kitSha256: "61f0d43e176e1e0a3f0589d579b2f6b50cbcfac861496424dbd386f5686d4ce8" },
    } },
    { id: "missing-shortcuts-ready-pixels-60", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 2,971 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 21 px; copy icons light, not rose (A5): 466 px; the page, its paragraphs at 11.5/17 px (A197): 9,258 px; the footer, without \"Press ? for shortcuts\" (#581): 41,777 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.5-s2": { v138Size: "588x1332", kitSize: "588x1284", v138Sha256: "b6eaad253f5658b0ca33fb317caee735f408fbdfaf88ca768a08486464cad389", kitSha256: "f8858b209da5181e5334dd44277f21aaa5fe6da18dc14a0f0275afb435319abe" },
    } },
    { id: "missing-shortcuts-ready-pixels-61", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 1,032 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 80 px; copy icons light, not rose (A5): 799 px; the page, its paragraphs at 11.5/17 px (A197): 49,420 px; the footer, without \"Press ? for shortcuts\" (#581): 44,633 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr2-s0.8": { v138Size: "784x1168", kitSize: "784x1122", v138Sha256: "c26ea293e2f73f5bfd505f51b8bb3e0f48768341f302149fb209b1f42798cf27", kitSha256: "27f3acc7057d5350bb7433c762ec900c5c938380e9b3babd8034a94bdf8ef562" },
    } },
    { id: "missing-shortcuts-ready-pixels-62", ...MISSING_SHORTCUTS, state: "ready", cause: "Without the \"?\" (#581) the toolbar has one row less: 20,768 px in the toolbar; left arrow edges (A87(3), D-076 at DPR 1 and 2): 80 px; copy icons light, not rose (A5): 799 px; the thumbnails, moved up by that row: 56,572 px; the page, moved up by that row and with its paragraphs at 11.5/17 px (A197): 91,697 px; the footer, moved up and without \"Press ? for shortcuts\" (#581): 119,276 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr2-s1": { v138Size: "784x1312", kitSize: "784x1224", v138Sha256: "c67e631a1d59f64168d5578a917ea9973eabb03223a79225655ef8f2caf8af34", kitSha256: "7234fb6c63dfe9cbefde29d59c4b214840905a37b06cb15b33a1b0cf2f9add10" },
    } },
    { id: "missing-shortcuts-ready-pixels-63", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 1,696 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 80 px; copy icons light, not rose (A5): 799 px; the page, its paragraphs at 11.5/17 px (A197): 44,087 px; the footer, without \"Press ? for shortcuts\" (#581): 40,800 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr2-s1.15": { v138Size: "784x1336", kitSize: "784x1300", v138Sha256: "e2ca43daa51117e111a9282afb8a6eb41a01710ae631ec8cfd78e2d36569947e", kitSha256: "5a03b500e79bc9bfadb5360596ec68dd0710dd0ed00087a5a89569d754299044" },
    } },
    { id: "missing-shortcuts-ready-pixels-64", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 107 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 67 px; copy icons light, not rose (A5): 799 px; the page, its paragraphs at 11.5/17 px (A197): 39,966 px; the footer, without \"Press ? for shortcuts\" (#581): 45,997 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr2-s1.3": { v138Size: "784x1362", kitSize: "784x1320", v138Sha256: "df932031aec51e8db8054e93c861fb568cc98d43ea4d7090a3b48e014a1acbda", kitSha256: "bb38bfe0fa6c1377f358f196b7adb18c5e7728f1b1791d26ce5e8159fe691efe" },
    } },
    { id: "missing-shortcuts-ready-pixels-65", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 5,038 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 80 px; copy icons light, not rose (A5): 799 px; the page, its paragraphs at 11.5/17 px (A197): 15,881 px; the footer, without \"Press ? for shortcuts\" (#581): 71,917 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr2-s2": { v138Size: "784x1776", kitSize: "784x1712", v138Sha256: "ebabf80fda703e6441fc93be93a5832d6abb28ec587833bd7d45e7b827f8e5c3", kitSha256: "185fe14c2900465414e8424eb5ee2f45819009fd00b0d790e01061dccba9c49b" },
    } },
    { id: "missing-shortcuts-ready-pixels-66", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 426 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 18 px; copy icons light, not rose (A5): 235 px; the page, its paragraphs at 11.5/17 px (A197): 15,975 px; the footer, without \"Press ? for shortcuts\" (#581): 11,586 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1-s0.8": { v138Size: "396x584", kitSize: "396x561", v138Sha256: "368efa4c68fd470b0af2389e8bf671fd929bc1bca5cf2263f6935c6af4cf038a", kitSha256: "a61e686cb50d5403e3434b4004383d8603d0639a885abfd820e0b23ca42238ce" },
    } },
    { id: "missing-shortcuts-ready-pixels-67", ...MISSING_SHORTCUTS, state: "ready", cause: "Without the \"?\" (#581) the toolbar has one row less: 5,511 px in the toolbar; left arrow edges (A87(3), D-076 at DPR 1 and 2): 18 px; copy icons light, not rose (A5): 235 px; the thumbnails, moved up by that row: 14,550 px; the page, moved up by that row and with its paragraphs at 11.5/17 px (A197): 27,254 px; the footer, moved up and without \"Press ? for shortcuts\" (#581): 30,527 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1-s1": { v138Size: "396x656", kitSize: "396x612", v138Sha256: "cc80b9ccd7ab138dfce7e8aca42995cbb030b5b5f31dd78e89baa7ed969ece60", kitSha256: "d43f7be37ad27a6d297575c4755aa7c0ac5025154acc051c2827dbe0fdffe446" },
    } },
    { id: "missing-shortcuts-ready-pixels-68", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 570 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 18 px; copy icons light, not rose (A5): 235 px; the page, its paragraphs at 11.5/17 px (A197): 13,454 px; the footer, without \"Press ? for shortcuts\" (#581): 10,618 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1-s1.15": { v138Size: "396x668", kitSize: "396x650", v138Sha256: "8f083131d2335c762ffdf57ec3284552db6d3d1e7184d5b3b020bdf56f9481d2", kitSha256: "a08b902e1bfce6648e7f044fa15ae185b1161c2613399f8e660060aa32d1e5fa" },
    } },
    { id: "missing-shortcuts-ready-pixels-69", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 634 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 18 px; copy icons light, not rose (A5): 235 px; the page, its paragraphs at 11.5/17 px (A197): 12,070 px; the footer, without \"Press ? for shortcuts\" (#581): 12,145 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1-s1.3": { v138Size: "396x681", kitSize: "396x660", v138Sha256: "fabaf654255918ab340a6f524984e08d8f640c74a3ce5d66ad1686bc9fdf2191", kitSha256: "c5c63634544f63ecf4f9071b58fa313e203589ed3a85646dc93a08fef9c7bb71" },
    } },
    { id: "missing-shortcuts-ready-pixels-70", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 766 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; copy icons light, not rose (A5): 368 px; the page, its paragraphs at 11.5/17 px (A197): 22,958 px; the footer, without \"Press ? for shortcuts\" (#581): 17,967 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.25-s0.8": { v138Size: "495x730", kitSize: "495x701", v138Sha256: "ac125d8da1cc8f16db49e3c8f517c2d73af3df71fb6f3f79e01b43f7ade418b4", kitSha256: "bb0b24d2bed6fbdf6369738974136aa41eb4055e1164f380247d7449d9ba8708" },
    } },
    { id: "missing-shortcuts-ready-pixels-71", ...MISSING_SHORTCUTS, state: "ready", cause: "Without the \"?\" (#581) the toolbar has one row less: 9,166 px in the toolbar; left arrow edges (A87(3), D-076 at DPR 1 and 2): 22 px; copy icons light, not rose (A5): 364 px; the thumbnails, moved up by that row: 23,438 px; the page, moved up by that row and with its paragraphs at 11.5/17 px (A197): 39,923 px; the footer, moved up and without \"Press ? for shortcuts\" (#581): 48,083 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.25-s1": { v138Size: "495x820", kitSize: "495x765", v138Sha256: "d37e963726a4a174a854ba0fc96f710ddf69cc4d571dad1cadab5b61609147a6", kitSha256: "975494de60330386c3a4db82d033c56dc227fe8ef34cb70b50f0b60c460bb6aa" },
    } },
    { id: "missing-shortcuts-ready-pixels-72", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 827 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 17 px; copy icons light, not rose (A5): 383 px; the page, its paragraphs at 11.5/17 px (A197): 20,366 px; the footer, without \"Press ? for shortcuts\" (#581): 16,637 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.25-s1.15": { v138Size: "495x835", kitSize: "495x813", v138Sha256: "591c271ea779f9bcd8fc5fcb00b1d66608c88f8b17a6aec242ba592153e4968a", kitSha256: "4a586414a53ad88f1640b017e90c78dad091876111190c46f1d7b2479d33a7b9" },
    } },
    { id: "missing-shortcuts-ready-pixels-73", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 932 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 13 px; copy icons light, not rose (A5): 345 px; the page, its paragraphs at 11.5/17 px (A197): 18,491 px; the footer, without \"Press ? for shortcuts\" (#581): 19,119 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.25-s1.3": { v138Size: "495x851", kitSize: "495x825", v138Sha256: "10b7c3b4b2509196d9aab85bece9c4f0795debcfe3319001f33db8231ec304d1", kitSha256: "93d31826a448e4b3b4ca040e61fa183c2fdbabfd9fd77ff550c5e9840a45d915" },
    } },
    { id: "missing-shortcuts-ready-pixels-74", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 979 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 21 px; copy icons light, not rose (A5): 466 px; the page, its paragraphs at 11.5/17 px (A197): 31,430 px; the footer, without \"Press ? for shortcuts\" (#581): 25,929 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.5-s0.8": { v138Size: "594x876", kitSize: "594x842", v138Sha256: "ef04458ee249988b1877bb30962a3029dae89504383a1f6d21b8a4ad694ae543", kitSha256: "7864cc652716458edd1cd9a2364b5b2211c6acddae8cc70dc54b0c2816b2f55c" },
    } },
    { id: "missing-shortcuts-ready-pixels-75", ...MISSING_SHORTCUTS, state: "ready", cause: "Without the \"?\" (#581) the toolbar has one row less: 12,732 px in the toolbar; left arrow edges (A87(3), D-076 at DPR 1 and 2): 21 px; copy icons light, not rose (A5): 466 px; the thumbnails, moved up by that row: 32,685 px; the page, moved up by that row and with its paragraphs at 11.5/17 px (A197): 55,975 px; the footer, moved up and without \"Press ? for shortcuts\" (#581): 69,112 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.5-s1": { v138Size: "594x984", kitSize: "594x918", v138Sha256: "0c771e70490beb4b4bd5108df73b097b2fbcf4328d2a57d647e84673db2e52bf", kitSha256: "560eb775bf285df86b23daa54f0d2bd22f3d1ab081d8d7a0c0125edc19f9c08e" },
    } },
    { id: "missing-shortcuts-ready-pixels-76", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 1,189 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 49 px; copy icons light, not rose (A5): 423 px; the page, its paragraphs at 11.5/17 px (A197): 26,711 px; the footer, without \"Press ? for shortcuts\" (#581): 23,945 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.5-s1.15": { v138Size: "594x1002", kitSize: "594x975", v138Sha256: "3d58ff439bae665f85062d2b19b400a3abf5b9e8c28411fb090af73d46218720", kitSha256: "77cba68eec75ca32e82074852c85e6c18dca78a7b4256b60a159d79e3c61ba7f" },
    } },
    { id: "missing-shortcuts-ready-pixels-77", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 1,412 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 49 px; copy icons light, not rose (A5): 423 px; the page, its paragraphs at 11.5/17 px (A197): 24,173 px; the footer, without \"Press ? for shortcuts\" (#581): 27,328 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.5-s1.3": { v138Size: "594x1022", kitSize: "594x990", v138Sha256: "3241b670d7ef7eb01af32e2c5b69e2898b403fd33cd9e0a7225ad324ee66b82d", kitSha256: "a8d476bb7edfcaaedf039fc76b2da330b78ceddba093b87c14e8b75316b519e4" },
    } },
    { id: "missing-shortcuts-ready-pixels-78", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 1,032 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 80 px; copy icons light, not rose (A5): 799 px; the page, its paragraphs at 11.5/17 px (A197): 49,397 px; the footer, without \"Press ? for shortcuts\" (#581): 45,073 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr2-s0.8": { v138Size: "792x1168", kitSize: "792x1122", v138Sha256: "231f3f5e2d6335acbf5ae5fef5cafdc09b5584c40bcf6e2abc2f67456418d270", kitSha256: "5f0d19e5457d3ad14a88e92adcee8fca23c87cdf2d10e5484541bd689dccaf8a" },
    } },
    { id: "missing-shortcuts-ready-pixels-79", ...MISSING_SHORTCUTS, state: "ready", cause: "Without the \"?\" (#581) the toolbar has one row less: 20,792 px in the toolbar; left arrow edges (A87(3), D-076 at DPR 1 and 2): 80 px; copy icons light, not rose (A5): 799 px; the thumbnails, moved up by that row: 56,780 px; the page, moved up by that row and with its paragraphs at 11.5/17 px (A197): 92,009 px; the footer, moved up and without \"Press ? for shortcuts\" (#581): 120,516 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr2-s1": { v138Size: "792x1312", kitSize: "792x1224", v138Sha256: "4df3a333fe9e852a34127990a460045b766b0262ae1ac3fc3606051cc5a70f56", kitSha256: "5acc7541d0debb5a314e9c4f7aac8f2881675805ba102c9dff92144e7a273e53" },
    } },
    { id: "missing-shortcuts-ready-pixels-80", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 1,696 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 80 px; copy icons light, not rose (A5): 799 px; the page, its paragraphs at 11.5/17 px (A197): 44,295 px; the footer, without \"Press ? for shortcuts\" (#581): 41,168 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr2-s1.15": { v138Size: "792x1336", kitSize: "792x1300", v138Sha256: "5a9410f3917503fb365178fca8ea522c6009bef6121c12bbd680c47d159b437e", kitSha256: "6b3b728ebc3d3122f3e8be31389a6722b369f698d3af11a8720cc8b9b99fddc4" },
    } },
    { id: "missing-shortcuts-ready-pixels-81", ...MISSING_SHORTCUTS, state: "ready", cause: "The missing \"?\" and the buttons it moves (#581): 2,042 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 80 px; copy icons light, not rose (A5): 799 px; the page, its paragraphs at 11.5/17 px (A197): 40,080 px; the footer, without \"Press ? for shortcuts\" (#581): 47,181 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr2-s1.3": { v138Size: "792x1362", kitSize: "792x1320", v138Sha256: "9b1d89bbe33a2409b0566457bdf0a81bf7f9a5862d61abd1bd72ba18d65973f8", kitSha256: "3a92af688f2d8103e7a9d18137989547ac38043d14b2efd9f710375bac217859" },
    } },
  ],
};
