// J3DocumentCard against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C5 row 4: Redacted default · matched, Selected · awaiting, Superseded version, List layout, Loading in #states.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-doc-card`;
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
  <rect x="26" y="14" width="268" height="172" fill="#0d0707" stroke="#482b2b"/>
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

export default {
  id: "j3documentcard",
  route: "/components/j3documentcard/",
  v138: { hash: "j3documentcard" },
  kit: {
    fixture: "/tests/browser/parity-document-card.ts",
    component: "J3DocumentCard",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
  },
  states: {
    "redacted-default": {
      inventory: "Redacted default · matched",
      drive: "rest",
      v138: unit(1),
      kit: "#parity-at > .j3-doc-card",
      props: {
        id: "doc-w12",
        type: "PDF",
        title: "W12 · SWIFT transfer acknowledgment",
        parties: "Alderstone Sample Bank · Bramblequay Freight Ltd",
        date: "Dec 14",
        account: "•••• 4812",
        amount: 18400,
        currency: "USD",
        status: "ok",
        statusLabel: "Matched · R12",
        thumb: docThumbPdf,
        redacted: true,
      },
    },
    "selected-awaiting": {
      inventory: "Selected · awaiting",
      drive: "rest",
      v138: unit(2),
      kit: "#parity-at > .j3-doc-card",
      props: {
        id: "doc-w15",
        type: "PDF",
        title: "W15 · Customs prepayment debit advice",
        parties: "Alderstone Sample Bank · Larkspur Port Clearing",
        date: "Dec 14",
        account: "•••• 4812",
        amount: 9200,
        currency: "USD",
        status: "waiting",
        statusLabel: "Awaiting receipt",
        thumb: docThumbPdf,
        redacted: true,
        selected: true,
      },
    },
    "superseded-version": {
      inventory: "Superseded version",
      drive: "rest",
      v138: unit(3),
      kit: "#parity-at > .j3-doc-card",
      props: {
        id: "doc-st1",
        type: "PNG",
        title: "Bramblequay settlement statement (rev 1)",
        parties: "M. Soto · Bramblequay · Case HL-2026-14",
        date: "Dec 11",
        account: "•••• 4812",
        amount: 63800,
        currency: "USD",
        status: "idle",
        statusLabel: "Superseded by rev 2",
        supersededBy: "rev 2 (doc-st2)",
        thumb: docThumbReceipt,
        redacted: true,
      },
    },
    "list-layout": {
      inventory: "List layout",
      drive: "rest",
      v138: unit(4),
      kit: "#parity-at > .j3-doc-card",
      props: {
        id: "doc-xl1",
        type: "XLSX",
        title: "December container goods workbook",
        parties: "Tallowbox Packaging Co · Case HL-2026-14",
        date: "Dec 13",
        account: "•••• 7710",
        amount: 226350,
        currency: "CNY",
        status: "ok",
        statusLabel: "Goods base confirmed",
        thumb: docThumbSheet,
        redacted: true,
        view: "list",
      },
    },
    loading: {
      inventory: "Loading",
      drive: "rest",
      v138: unit(5),
      kit: "#parity-at > .j3-doc-card",
      props: {
        loading: true,
      },
    },
  },
  allow: [
    {
      id: "a272-comma-tail-superseded-version-s0-8",
      ruling: "Analyst A272; the channel difference above 3 is a named exception to A26.2 for these five captures only",
      cause: "A272: J3Money's scroll box (#504) cuts the lowest device pixel of the comma at text size 0.8 and zoom 2",
      removalTrigger: "permanent",
      state: "superseded-version",
      pixels: {
        "w1024-dpr2-s0.8": { v138Size: "740x416", kitSize: "740x416", v138Sha256: "802204715eecd07cc600a2927419f6da97d574fbdb0d9f77c13dcbc965fdc308", kitSha256: "c75f4c8311fd323f2e7cc62c9ad1e8f2e42725c2afa032431979e5a0cefc3549", changed: 1, maxChannelDelta: 9 },
        "w412-dpr2-s0.8": { v138Size: "784x416", kitSize: "784x416", v138Sha256: "1e6bffd45fb513c3d2b4bb07acfee832880cbf8d6a7588f4dbe871a409248238", kitSha256: "4d69664e834214276fcfb067c8c41b6572ed8b351910094927cad77a221ef075", changed: 1, maxChannelDelta: 9 },
        "w412-touch-dpr2-s0.8": { v138Size: "792x416", kitSize: "792x416", v138Sha256: "24e6b497d35594ace5c8132ed1fa765a54eba0d3a924e564816e40bca7d772dc", kitSha256: "998743c16b68bd7934fbf7bf99958495faf677d8b53b4738f485a5fa7a9c5548", changed: 1, maxChannelDelta: 9 },
      },
    },
    {
      id: "a272-comma-tail-selected-awaiting-s0-8",
      ruling: "Analyst A272; the channel difference above 3 is a named exception to A26.2 for these five captures only",
      cause: "A272: J3Money's scroll box (#504) cuts the lowest device pixel of the comma at text size 0.8 and zoom 2",
      removalTrigger: "permanent",
      state: "selected-awaiting",
      pixels: {
        "w412-dpr2-s0.8": { v138Size: "784x416", kitSize: "784x416", v138Sha256: "0c185c8ac7b76226e1b6a4d5f17802d24211d2b38e6dd2a3714a4945821f7386", kitSha256: "8270c5d1f777a94f29cc3111a1fc5bec9c0c868441ada1fca2a5d8dd559bb88d", changed: 1, maxChannelDelta: 43 },
        "w412-touch-dpr2-s0.8": { v138Size: "792x416", kitSize: "792x416", v138Sha256: "2bd8a6313dae9b581af2340158c4979aa4db69f30f05606103df71161921fe76", kitSha256: "3373cf0e2948986fa8dbb4e8d51f84b6bae6a62d705eed67bc4f4c12050930c3", changed: 1, maxChannelDelta: 43 },
      },
    },
  ],
};
