// J3DocumentGallery against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C5 row 3: Grid view · multi-select, List view, Loading, Error in #states.
const A113_BULK_RULING = "Analyst A63(b) / A113 #4 / A116, permanent. Bulk action buttons keep J3Button tertiary/secondary unstyled (A86.2 / A87.1), so their 22 px*scale line box vs v1.38 bulk button 18 px*scale inside the same 24 px button rounds label centring 1 px differently at s0.8/s1.15/s1.3 (all values/rects equal; every changed pixel strictly inside bulk bar buttons).";
const A113_BULK_CAUSE = "A113: bulk bar J3Button label centring rounds 1 px differently; v1.38 .btn line box 18 px*scale vs kit J3Button 22 px*scale inside the same 24 px button.";
const A115_SVG_RULING = "Analyst A115 / A116 / A59(b) (A94 class, permanent): DPR 1 SVG stroke raster phase on J3SearchField lens / eye-off icon from v1.38 specimen subpixel placement; equal values and rects, <= 45 px with maxChannelDelta <= 40.";
const A115_SVG_CAUSE = "A115 / A59(b): SVG icon stroke raster phase at DPR 1 with equal computed values and rects (maxChannelDelta <= 40).";
const A35 = "Analyst A35 / decision 287: non-inline J3ErrorState inside J3DocumentGallery is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error";
const A35_CAUSE = "J3DocumentGallery delegates its error state to J3ErrorState, which is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.";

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
  <rect x="28" y="24" width="584" height="372" fill="#0d0707" stroke="#482b2b" stroke-width="2"/>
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
  allow: [
    { id: "a35-error-root-height-s0-8", ruling: A35, cause: A35_CAUSE, removalTrigger: "permanent", state: "error", scale: 0.8, part: "root", property: "height", v138: 116.40625, kit: 154.8125 },
    { id: "a35-error-root-height-s1", ruling: A35, cause: A35_CAUSE, removalTrigger: "permanent", state: "error", scale: 1, part: "root", property: "height", v138: 124, kit: 166 },
    { id: "a35-error-root-height-w1440-s1-15", ruling: A35, cause: A35_CAUSE, removalTrigger: "permanent", state: "error", width: 1440, scale: 1.15, part: "root", property: "height", v138: 129.703125, kit: 174.40625 },
    { id: "a35-error-root-height-w1280-s1-15", ruling: A35, cause: A35_CAUSE, removalTrigger: "permanent", state: "error", width: 1280, scale: 1.15, part: "root", property: "height", v138: 129.703125, kit: 174.40625 },
    { id: "a35-error-root-height-w1024-s1-15", ruling: A35, cause: A35_CAUSE, removalTrigger: "permanent", state: "error", width: 1024, scale: 1.15, part: "root", property: "height", v138: 129.703125, kit: 174.40625 },
    { id: "a35-error-root-height-w1440-s1-3", ruling: A35, cause: A35_CAUSE, removalTrigger: "permanent", state: "error", width: 1440, scale: 1.3, part: "root", property: "height", v138: 135.40625, kit: 182.8125 },
    { id: "a35-error-root-height-w1280-s1-3", ruling: A35, cause: A35_CAUSE, removalTrigger: "permanent", state: "error", width: 1280, scale: 1.3, part: "root", property: "height", v138: 135.40625, kit: 182.8125 },
    { id: "a35-error-root-height-w1024-s1-3", ruling: A35, cause: A35_CAUSE, removalTrigger: "permanent", state: "error", width: 1024, scale: 1.3, part: "root", property: "height", v138: 135.40625, kit: 182.8125 },
    { id: "a35-error-root-height-w1440-s2", ruling: A35, cause: A35_CAUSE, removalTrigger: "permanent", state: "error", width: 1440, scale: 2, part: "root", property: "height", v138: 162, kit: 222 },
    { id: "a35-error-root-height-w1280-s2", ruling: A35, cause: A35_CAUSE, removalTrigger: "permanent", state: "error", width: 1280, scale: 2, part: "root", property: "height", v138: 162, kit: 222 },
    { id: "a35-error-root-height-w1024-s2", ruling: A35, cause: A35_CAUSE, removalTrigger: "permanent", state: "error", width: 1024, scale: 2, part: "root", property: "height", v138: 162, kit: 222 },
    { id: "a35-error-root-height-w412-s1-15", ruling: A35, cause: A35_CAUSE, removalTrigger: "permanent", state: "error", width: 412, scale: 1.15, part: "root", property: "height", v138: 150.40625, kit: 174.40625 },
    { id: "a35-error-root-height-w412-s1-3", ruling: A35, cause: A35_CAUSE, removalTrigger: "permanent", state: "error", width: 412, scale: 1.3, part: "root", property: "height", v138: 158.8125, kit: 182.8125 },
    { id: "a35-error-root-height-w412-s2", ruling: A35, cause: A35_CAUSE, removalTrigger: "permanent", state: "error", width: 412, scale: 2, part: "root", property: "height", v138: 238, kit: 262 },
    {
      id: "a35-error-pixels",
      ruling: A35,
      cause: A35_CAUSE,
      removalTrigger: "permanent",
      state: "error",
      pixels: {
        "w1440-dpr1-s0.8": {"v138Size":"768x124","kitSize":"768x162","v138Sha256":"ad523d385b99cc77bbcb13b6c8b0c8dcf031a884de5b1485255905271c08c1ad","kitSha256":"eee2e04e844aac5439c541670aac4f127d29ce8dc38f845a8c67fa54676f38f6","changed":36422},
        "w1440-dpr1-s1": {"v138Size":"768x132","kitSize":"768x174","v138Sha256":"d65893a21811f3017a3c20ba5d3f997e32f406faea850df0a5baef6356cb8550","kitSha256":"cc7f3454eef1cbb5130ec77af60b3c11dcfd536dcd8f9aee85460368e9a1dae2","changed":40385},
        "w1440-dpr1-s1.15": {"v138Size":"768x137","kitSize":"768x182","v138Sha256":"2f00e13f5597f0f6c7a6eadd5dd081a6e77925a049323baac9c19c6fa489e29f","kitSha256":"5c90a6073cbef19384b2756052b3b6c66132672c5506ba78f7f197daee4fb771","changed":43466},
        "w1440-dpr1-s1.3": {"v138Size":"768x143","kitSize":"768x190","v138Sha256":"9af7674e3f994efbcbde992694de706bcc6e04494d03452477801c5a8c3df79f","kitSha256":"4f885d62764a24448d32bf107114d9988c7ad0e2a3aff899c0bae1f2d23f0904","changed":46499},
        "w1440-dpr1-s2": {"v138Size":"768x170","kitSize":"768x230","v138Sha256":"e754d94d1a27ef2610d077e9fca2d6042777efaa84665410d094473339190bfd","kitSha256":"b0349ffef293b56716aabb421b34a0161a85a95483bf9229c225b7fe4ed60d1e","changed":63140},
        "w1440-dpr1.25-s0.8": {"v138Size":"960x155","kitSize":"960x203","v138Sha256":"a9889d503cddd18baa4271a41403339e11ccdae5692643978936d03509b294cd","kitSha256":"77e4c0a87978ede9292e4c7d3b80b367ea35fd8fea5485ddffbec724c8d31bf8","changed":58038},
        "w1440-dpr1.25-s1": {"v138Size":"960x165","kitSize":"960x218","v138Sha256":"6edc389b90bc2db3781c01d26b1d51df7e1a932e7da2f9e34ba6782ca14a8086","kitSha256":"19ef2d8994e520222d4e22b5c481a7bc8f0582020e0b1e4cac9c5f9949644ab5","changed":64547},
        "w1440-dpr1.25-s1.15": {"v138Size":"960x171","kitSize":"960x228","v138Sha256":"8bc7da5e7ad1da1df56c2aa3fc8780df76e629143f74cdb3c449d28a81bfb48e","kitSha256":"f7863c9ac7b6c1d9d2929071be06874a69e4f42b9c16879506b5492e8f45703e","changed":70222},
        "w1440-dpr1.25-s1.3": {"v138Size":"960x179","kitSize":"960x238","v138Sha256":"935d4a4a51a14c15f7d8492247a78f9f86198cf9a9546c7214b03662d6dbc0ad","kitSha256":"eebb9f486528adde37a321a3e5c7dad93236bfd46477678db38cbd467d6a4f1d","changed":73237},
        "w1440-dpr1.25-s2": {"v138Size":"960x213","kitSize":"960x288","v138Sha256":"d74d2159aa5e5d11780f9b240fd828b10cadbdf17472dd6bc003689ce4f03322","kitSha256":"4106ece5b9511e2f512db4d9bcf8dba51c1ee73ca0a28add9ffc339b8e22eea4","changed":98432},
        "w1440-dpr1.5-s0.8": {"v138Size":"1152x186","kitSize":"1152x243","v138Sha256":"cb913ad08e663b8ca0d2e24b41c6a152f129ac084d28230201ca3facf5a74589","kitSha256":"4b4ba3137829a812ca374fc8117dbf7e39117c5d4231300b64b22792047b07c0","changed":81804},
        "w1440-dpr1.5-s1": {"v138Size":"1152x198","kitSize":"1152x261","v138Sha256":"b325c87a2e7c1bed6d1f77be403c8f6ba8b7d6f6b919646034e49e523c0c8fb3","kitSha256":"6f24a95e47e4974221d117d7ff823b7928604dd6e06fd35c5ccee2015781a605","changed":91065},
        "w1440-dpr1.5-s1.15": {"v138Size":"1152x206","kitSize":"1152x273","v138Sha256":"55e85f05db75ca4c3bda0a9f3813ebb28d476b7fff8d568425cd617eb8b8e5e7","kitSha256":"ff35b7d45a65fea9f4420b2d4e46438ee8d03c580d20d132f8891d1ff6a83d8b","changed":97739},
        "w1440-dpr1.5-s1.3": {"v138Size":"1152x215","kitSize":"1152x285","v138Sha256":"155e0fe3d67c946b9b2a0e46ea9b1aa4eae157a274783ca74de4140bf204a053","kitSha256":"d20398928b3749c38fbc5c6d7a430790c48fcd4e43ceab6ae4cc2431ec2d7a4a","changed":103097},
        "w1440-dpr1.5-s2": {"v138Size":"1152x255","kitSize":"1152x345","v138Sha256":"90c11df2e4b7269743d3b2b8fe772e5a1b7c8406c55bbb38d748fd9355d75335","kitSha256":"91a5b91a7a2a9f20fac3963cfa5eb4e51d21acb3bc102939eaa285ab62d086b1","changed":140722},
        "w1440-dpr2-s0.8": {"v138Size":"1536x248","kitSize":"1536x324","v138Sha256":"1d31d389fe30e33ca219015ad7ddf4d273355c830491786163f98e979339ead6","kitSha256":"710d4d51fb5e722c4cac09afcd24593e795d44ba02cc35c817c8eefbbc488dc8","changed":142664},
        "w1440-dpr2-s1": {"v138Size":"1536x264","kitSize":"1536x348","v138Sha256":"462d564a5c99242e69bf4f32777a28f42da9c53a0f1b88cf362b3b18db0427c4","kitSha256":"00652afab3099ab20ad7b1ee21ce4a1c01a7d9883405186e96382fe92d142ec1","changed":158900},
        "w1440-dpr2-s1.15": {"v138Size":"1536x274","kitSize":"1536x364","v138Sha256":"1fb04963aae86360ded0caa7b4721cd992b07bdbb19ab672704f9a5685b7d392","kitSha256":"41335951cd27f542120e19bffd4e111a9e91f35efe24dbef71f859eaf28d3e4d","changed":171443},
        "w1440-dpr2-s1.3": {"v138Size":"1536x286","kitSize":"1536x380","v138Sha256":"f66eeff8c019bb86b00ec7458eb7b4cc016d117a30cb85204c753f5dc19f2f16","kitSha256":"1580000428ae1943846e682bf861c6b6a0edcd5ee051b1be8ab0b167adb74f31","changed":181087},
        "w1440-dpr2-s2": {"v138Size":"1536x340","kitSize":"1536x460","v138Sha256":"22167136d6d6989dc09f148ec7035fb9525cf1fe769591aa16c63aa2fccc08f9","kitSha256":"b76f22fd8a60dc89896dff244f9b52211631bf66de603008fc14e850395e5ea7","changed":245051},
        "w1280-dpr1-s0.8": {"v138Size":"768x124","kitSize":"768x162","v138Sha256":"ad523d385b99cc77bbcb13b6c8b0c8dcf031a884de5b1485255905271c08c1ad","kitSha256":"eee2e04e844aac5439c541670aac4f127d29ce8dc38f845a8c67fa54676f38f6","changed":36422},
        "w1280-dpr1-s1": {"v138Size":"768x132","kitSize":"768x174","v138Sha256":"d65893a21811f3017a3c20ba5d3f997e32f406faea850df0a5baef6356cb8550","kitSha256":"cc7f3454eef1cbb5130ec77af60b3c11dcfd536dcd8f9aee85460368e9a1dae2","changed":40385},
        "w1280-dpr1-s1.15": {"v138Size":"768x137","kitSize":"768x182","v138Sha256":"2f00e13f5597f0f6c7a6eadd5dd081a6e77925a049323baac9c19c6fa489e29f","kitSha256":"5c90a6073cbef19384b2756052b3b6c66132672c5506ba78f7f197daee4fb771","changed":43466},
        "w1280-dpr1-s1.3": {"v138Size":"768x143","kitSize":"768x190","v138Sha256":"9af7674e3f994efbcbde992694de706bcc6e04494d03452477801c5a8c3df79f","kitSha256":"4f885d62764a24448d32bf107114d9988c7ad0e2a3aff899c0bae1f2d23f0904","changed":46499},
        "w1280-dpr1-s2": {"v138Size":"768x170","kitSize":"768x230","v138Sha256":"e754d94d1a27ef2610d077e9fca2d6042777efaa84665410d094473339190bfd","kitSha256":"b0349ffef293b56716aabb421b34a0161a85a95483bf9229c225b7fe4ed60d1e","changed":63140},
        "w1280-dpr1.25-s0.8": {"v138Size":"960x155","kitSize":"960x203","v138Sha256":"a9889d503cddd18baa4271a41403339e11ccdae5692643978936d03509b294cd","kitSha256":"77e4c0a87978ede9292e4c7d3b80b367ea35fd8fea5485ddffbec724c8d31bf8","changed":58038},
        "w1280-dpr1.25-s1": {"v138Size":"960x165","kitSize":"960x218","v138Sha256":"6edc389b90bc2db3781c01d26b1d51df7e1a932e7da2f9e34ba6782ca14a8086","kitSha256":"19ef2d8994e520222d4e22b5c481a7bc8f0582020e0b1e4cac9c5f9949644ab5","changed":64547},
        "w1280-dpr1.25-s1.15": {"v138Size":"960x171","kitSize":"960x228","v138Sha256":"8bc7da5e7ad1da1df56c2aa3fc8780df76e629143f74cdb3c449d28a81bfb48e","kitSha256":"f7863c9ac7b6c1d9d2929071be06874a69e4f42b9c16879506b5492e8f45703e","changed":70222},
        "w1280-dpr1.25-s1.3": {"v138Size":"960x179","kitSize":"960x238","v138Sha256":"935d4a4a51a14c15f7d8492247a78f9f86198cf9a9546c7214b03662d6dbc0ad","kitSha256":"eebb9f486528adde37a321a3e5c7dad93236bfd46477678db38cbd467d6a4f1d","changed":73237},
        "w1280-dpr1.25-s2": {"v138Size":"960x213","kitSize":"960x288","v138Sha256":"d74d2159aa5e5d11780f9b240fd828b10cadbdf17472dd6bc003689ce4f03322","kitSha256":"4106ece5b9511e2f512db4d9bcf8dba51c1ee73ca0a28add9ffc339b8e22eea4","changed":98432},
        "w1280-dpr1.5-s0.8": {"v138Size":"1152x186","kitSize":"1152x243","v138Sha256":"9d30e318dc536dde9ef43420c4b9a4f815ee0a7c88dfe9ddb677f3881a6438d5","kitSha256":"4b4ba3137829a812ca374fc8117dbf7e39117c5d4231300b64b22792047b07c0","changed":81804},
        "w1280-dpr1.5-s1": {"v138Size":"1152x198","kitSize":"1152x261","v138Sha256":"a00e3d2fbcf64646aae7ac2812959e841b1a099c4ec4b969d2b008ee2a7279b9","kitSha256":"6f24a95e47e4974221d117d7ff823b7928604dd6e06fd35c5ccee2015781a605","changed":91065},
        "w1280-dpr1.5-s1.15": {"v138Size":"1152x206","kitSize":"1152x273","v138Sha256":"d3aadfe9eaf6299a6fe67a8aa69c0b405146eb4d34c683e6342ab88da2b709cd","kitSha256":"ff35b7d45a65fea9f4420b2d4e46438ee8d03c580d20d132f8891d1ff6a83d8b","changed":97739},
        "w1280-dpr1.5-s1.3": {"v138Size":"1152x215","kitSize":"1152x285","v138Sha256":"6def21c2dfbd8665af3fd66e566d344ace5319f6c2ced9d2d1658ff35ce724f7","kitSha256":"d20398928b3749c38fbc5c6d7a430790c48fcd4e43ceab6ae4cc2431ec2d7a4a","changed":103097},
        "w1280-dpr1.5-s2": {"v138Size":"1152x255","kitSize":"1152x345","v138Sha256":"3d156793b17075c26d1d4316e5ccf8a673469670a237a04dbb26f28cee8eb10e","kitSha256":"91a5b91a7a2a9f20fac3963cfa5eb4e51d21acb3bc102939eaa285ab62d086b1","changed":140722},
        "w1280-dpr2-s0.8": {"v138Size":"1536x248","kitSize":"1536x324","v138Sha256":"1d31d389fe30e33ca219015ad7ddf4d273355c830491786163f98e979339ead6","kitSha256":"710d4d51fb5e722c4cac09afcd24593e795d44ba02cc35c817c8eefbbc488dc8","changed":142664},
        "w1280-dpr2-s1": {"v138Size":"1536x264","kitSize":"1536x348","v138Sha256":"462d564a5c99242e69bf4f32777a28f42da9c53a0f1b88cf362b3b18db0427c4","kitSha256":"00652afab3099ab20ad7b1ee21ce4a1c01a7d9883405186e96382fe92d142ec1","changed":158900},
        "w1280-dpr2-s1.15": {"v138Size":"1536x274","kitSize":"1536x364","v138Sha256":"1fb04963aae86360ded0caa7b4721cd992b07bdbb19ab672704f9a5685b7d392","kitSha256":"41335951cd27f542120e19bffd4e111a9e91f35efe24dbef71f859eaf28d3e4d","changed":171443},
        "w1280-dpr2-s1.3": {"v138Size":"1536x286","kitSize":"1536x380","v138Sha256":"f66eeff8c019bb86b00ec7458eb7b4cc016d117a30cb85204c753f5dc19f2f16","kitSha256":"1580000428ae1943846e682bf861c6b6a0edcd5ee051b1be8ab0b167adb74f31","changed":181087},
        "w1280-dpr2-s2": {"v138Size":"1536x340","kitSize":"1536x460","v138Sha256":"22167136d6d6989dc09f148ec7035fb9525cf1fe769591aa16c63aa2fccc08f9","kitSha256":"b76f22fd8a60dc89896dff244f9b52211631bf66de603008fc14e850395e5ea7","changed":245051},
        "w1024-dpr1-s0.8": {"v138Size":"748x124","kitSize":"748x162","v138Sha256":"83621794a61c6e0dc989f67d6cf3bbb657212534f8157a02c774376ddf497dc7","kitSha256":"99e211b1a05e40abad87195949a5ffb5ff79e9d39e8d9adea47c422c2a29eecc","changed":35622},
        "w1024-dpr1-s1": {"v138Size":"748x132","kitSize":"748x174","v138Sha256":"03705d50b023b8504cb0e7f04107e256084128a9701249ff7330736638b3575d","kitSha256":"283675a65ccd7f70b5261f7b19989986dc12446fe41b0df4714b09f0c98b8004","changed":39476},
        "w1024-dpr1-s1.15": {"v138Size":"748x137","kitSize":"748x182","v138Sha256":"f7b1611b481f6ec7bc9126bc6cc8b4a6f2bd77f9a935e3e0df49ab8184957726","kitSha256":"be5c1181f2fd2795590d3ba9d0d191c92b341e8aabd23f25de0e849cc9167104","changed":42531},
        "w1024-dpr1-s1.3": {"v138Size":"748x143","kitSize":"748x190","v138Sha256":"58c6b02befc08abd52f9d65833d8f08a11d8f3e3b73efa2fc8e3a7f55c8fc7cc","kitSha256":"e2541c54096fffc0a4e6292c5855dc94e5b3eceff586ec0f07e9c4515f8a30ab","changed":45485},
        "w1024-dpr1-s2": {"v138Size":"748x170","kitSize":"748x230","v138Sha256":"8d04b89ea3affb1cd2d5836b43172d498ea99cf0767ac9f510e70538bf7d193f","kitSha256":"5395a6169ee0c8b339f6b1fd4348706cf6573016d203963576170d3e52c70599","changed":61917},
        "w1024-dpr1.25-s0.8": {"v138Size":"935x155","kitSize":"935x203","v138Sha256":"44a006e9311ec18e8c099691578ff3755f05b2a325784aaaa7e6610e749e9a2e","kitSha256":"45c18f73bdd8f830b4699cf76ab71f0b02fae3dafa7f3a3ad32744a962f19a3c","changed":56755},
        "w1024-dpr1.25-s1": {"v138Size":"935x165","kitSize":"935x218","v138Sha256":"f433c7cde59cf98dc706de60d9511f4fe42f5503b3dbb0af440b91283c07c6e9","kitSha256":"cdc30d829abef7f94095767e3159cd2fac3fe20d10e5e6db7274b0ea646ca569","changed":63078},
        "w1024-dpr1.25-s1.15": {"v138Size":"935x171","kitSize":"935x228","v138Sha256":"f3a7733f898500c93ecebc7a51d8688deb8ff2a25da797fe40b1868464715d86","kitSha256":"1b5ab8718e5297af10a1cc8e108f9b42a6951ff2e081265f58e21e99262f99e8","changed":68663},
        "w1024-dpr1.25-s1.3": {"v138Size":"935x179","kitSize":"935x238","v138Sha256":"b927c1d763e7a2c05c1e1e07392ed46810e4f8da07e369a25f5dc6bc3dce1f5a","kitSha256":"b88b1df91d2ad0c73731934f705a5cf844b1bdeb178bfa8ea87b36d9a9a7e148","changed":71625},
        "w1024-dpr1.25-s2": {"v138Size":"935x213","kitSize":"935x288","v138Sha256":"729174078918c7efd7c9b8d2554103066fe93098875d92aaf782862f4ae07e8a","kitSha256":"30a3afa5047b4738b5a64b42ee44f22e58c1e76318c04ea94a0c1510e8617dc8","changed":96476},
        "w1024-dpr1.5-s0.8": {"v138Size":"1122x186","kitSize":"1122x243","v138Sha256":"2056e04f9d963543b07220305e5ea63a32e7ad1b1f5b82fed1c2fb14d9b5115f","kitSha256":"dad62f53a755884174231c27d6e294786268f1e8e180285d59d9d9cd64cdeb6a","changed":79974},
        "w1024-dpr1.5-s1": {"v138Size":"1122x198","kitSize":"1122x261","v138Sha256":"8af84f75e950c7066b91a561314a88e9b053fd1a81be6b2b3ac557d46712dd9c","kitSha256":"5f76c218c03d4855ddd38712a9ab1b7ef79767177769456d9fb4176baca78cc5","changed":88994},
        "w1024-dpr1.5-s1.15": {"v138Size":"1122x206","kitSize":"1122x273","v138Sha256":"9ffdbbd2744d0deabf30885d8452715454069a090f0b1ee4b90173452da36f7d","kitSha256":"b9ec96eafbefcc2450f8310c30a7f3f64f596ceb75fb7100d26ce1478911a43e","changed":95550},
        "w1024-dpr1.5-s1.3": {"v138Size":"1122x215","kitSize":"1122x285","v138Sha256":"f0a3a1c1bd6be02d692c78544a038e2a7fbc9e064d654a171996d5d2080bb5f1","kitSha256":"6c1072699664cb785161ba61f66ac16f91b7d4f368d6a1b8362bb7f8ca83b2cd","changed":100802},
        "w1024-dpr1.5-s2": {"v138Size":"1122x255","kitSize":"1122x345","v138Sha256":"620c90c5b372b62e9a5d9120c0d11cba9077e15ef9100ce84dd4b31ef058bc71","kitSha256":"309b414d5130eadc721a3d085a130d7098c3c7b72616d81e404cfe40d7a44342","changed":137929},
        "w1024-dpr2-s0.8": {"v138Size":"1496x248","kitSize":"1496x324","v138Sha256":"fcd569fa9c3a273c24d3960bb188994351d679a75b15e976f6aa5783b82e3c74","kitSha256":"75da810189eda7592f28135638c48cf5ff6bc9dcd3a8aff7d20177376e0c62ff","changed":139464},
        "w1024-dpr2-s1": {"v138Size":"1496x264","kitSize":"1496x348","v138Sha256":"f9278599b824a46cd6cefa266ad7b6da9017e505dd07f255f889985e1d0187c6","kitSha256":"25e8b8870938bd88850cdd652f67b1ba51f0136caf192ce7c72d3534137355c5","changed":155293},
        "w1024-dpr2-s1.15": {"v138Size":"1496x274","kitSize":"1496x364","v138Sha256":"b781e92bcc16a31e2bb43e627e1b7e1a3b0daf2c17e9d28d5e176e39b1893f75","kitSha256":"488db0df3f55600ca82f195204d68ab16a4db8c0908b99de676f11177f5be869","changed":167626},
        "w1024-dpr2-s1.3": {"v138Size":"1496x286","kitSize":"1496x380","v138Sha256":"98ff2ee02993010e27ce46a3f272b48a3b2475c254f7e2728193dd1ad7722408","kitSha256":"df527e9d7338fae2391f0631439f2c9a7a0cc60c9800c7247428ede3810c1622","changed":177067},
        "w1024-dpr2-s2": {"v138Size":"1496x340","kitSize":"1496x460","v138Sha256":"d3141374213704e7680c3ce976051f493da8720c08103398ed460df066ff36f7","kitSha256":"534b38399bf6be72f9d42c50b2e6e1aba44aa90b6498a29c57638029fa4527ce","changed":240154},
        "w412-dpr1-s0.8": {"v138Size":"392x124","kitSize":"392x162","v138Sha256":"cf09d7be89253dee50b03f3db0f03d9a4304215109426f354043f5aa48e670b7","kitSha256":"4f78f0032cf2f627066ffb099da9aa416c140097aa396859aa9109e0cd925c04","changed":21267},
        "w412-dpr1-s1": {"v138Size":"392x132","kitSize":"392x174","v138Sha256":"b79712f0e936044ddeafe6c41b380f591adad6a55ee7e5468bc443da545e4b21","kitSha256":"a8fcb14bfb7dc2765bcaf019b4b2aa349ebe1561bdf42ea133cb5745780fc706","changed":23329},
        "w412-dpr1-s1.15": {"v138Size":"392x158","kitSize":"392x182","v138Sha256":"58901e87ca0d911ebe4af51044a4d352eaf415dcaaac9d421ef656b57b98e85f","kitSha256":"1b69df715477afb92a1df9d59bd42e75148a8e062c5fdde7a255066c4d0efb44","changed":18017},
        "w412-dpr1-s1.3": {"v138Size":"392x166","kitSize":"392x190","v138Sha256":"435684e280a6c758ecf0598548dc5a3a2624a4d51dfc69fc2f4748e6929aa86f","kitSha256":"5fae379d598d86b1388c622fc12e562f8874a6f49ac6e4c86ddf696728b8c2e3","changed":19623},
        "w412-dpr1-s2": {"v138Size":"392x246","kitSize":"392x270","v138Sha256":"2a825011e8b1156d3578952364e4359e5453a8d74c2ed73b35bfb86c0369ee51","kitSha256":"a0fe4d0a981170fcd6a1155c20e7702adca41da3def9a9be8b75e3c7d052d810","changed":27041},
        "w412-dpr1.25-s0.8": {"v138Size":"490x155","kitSize":"490x203","v138Sha256":"cfe76971abaee4ad1219c4de7c9fe4f29189e0fb1f3c396fc49c8ca24668faff","kitSha256":"4cbb543e90fa02bfd4d5e3c98265e8ec45e35c981f55d37a0ad63f58247925bf","changed":33518},
        "w412-dpr1.25-s1": {"v138Size":"490x165","kitSize":"490x218","v138Sha256":"f8505574d88d406512cc810633ff38807479b12b6e41a6ca067d4e2e56bae6fd","kitSha256":"8164a78684fc7e03dc0b141f4ba183b245a7ea9ae7439dbbc501fd11f0c30c40","changed":37067},
        "w412-dpr1.25-s1.15": {"v138Size":"490x198","kitSize":"490x228","v138Sha256":"c878e35555a43580cca065ff2e2a4b41220b7eedad64edc6cf45f7d3d78a67d3","kitSha256":"3162ceacf4c44ad6ea97037eb736b6abc650b8bfaae9df4e173fbe9b7e1693f1","changed":29065},
        "w412-dpr1.25-s1.3": {"v138Size":"490x208","kitSize":"490x238","v138Sha256":"717573bebd9c3492c4dbf705a138c2e8e0cd2d2e99d6329c3a85884271ab52be","kitSha256":"ebafda55261db335b07b579db1482d714daa984f7aa53161b303f3d9c690c5e7","changed":30537},
        "w412-dpr1.25-s2": {"v138Size":"490x308","kitSize":"490x338","v138Sha256":"bcb931fd14332c6772605311fe5b943be3ac5293e8755cfb60cd4e23ed46c74c","kitSha256":"43a68ea3cedb38e9709daff23ceca37b2404d115f874931c2b337738e947e59b","changed":41384},
        "w412-dpr1.5-s0.8": {"v138Size":"588x186","kitSize":"588x243","v138Sha256":"1d4dcd6678651ec2408755482289fa53c6efdee5cf2d883d675a80bf0560de58","kitSha256":"34c6e7f317e34bc6342cdd7daafa0f5d326d6e8bad4368cafaacaf9b1385facf","changed":47164},
        "w412-dpr1.5-s1": {"v138Size":"588x198","kitSize":"588x261","v138Sha256":"43489f750522a4b7db97586777c3798a467233c5db9f90092384e078d873a2d2","kitSha256":"07c5997340dede5ddd7dbf6df83e628f873a744b75db1256a1f2b3b0eebe9468","changed":52358},
        "w412-dpr1.5-s1.15": {"v138Size":"588x237","kitSize":"588x273","v138Sha256":"3006047ee215a3678b2b4cd4a04d934136dad449a8dcfc1996d73fe842e10651","kitSha256":"4ee3d48a0973e5b6ca04491b6fea0c844c4983aa04813f15ef71ffc4675f7737","changed":40604},
        "w412-dpr1.5-s1.3": {"v138Size":"588x249","kitSize":"588x285","v138Sha256":"716a2cf0219a75392d49ad37525aa8c74409dc83355121a2c27b473c055093c4","kitSha256":"1036aa874002db922265194b81381e4c995057e085e7e31fea5c0326944a11fb","changed":42899},
        "w412-dpr1.5-s2": {"v138Size":"588x369","kitSize":"588x405","v138Sha256":"cb6c6a60ac66e58748703169730c477fed677329220f7979e1d369e91ba3b361","kitSha256":"ba914fa32d1053d871578a74ba7403839f913b1ddc097e6b743f61c2c83beb93","changed":58830},
        "w412-dpr2-s0.8": {"v138Size":"784x248","kitSize":"784x324","v138Sha256":"747964046ee148a3f0712f633c984be489edb375ef4cf0c47fd047028426d77c","kitSha256":"5042b6c2a5efdf8facbc1386e7b0739f4b219539e0eca927b597fa638621b4f1","changed":82116},
        "w412-dpr2-s1": {"v138Size":"784x264","kitSize":"784x348","v138Sha256":"70586b73926cd6cb71a03425e8f03febfbac3b24b92d6ed3857fa0221d36f68b","kitSha256":"6e4994d548bac0df9868a768a28cd5d6d6377e65ca419f243af265a52a6e191a","changed":91229},
        "w412-dpr2-s1.15": {"v138Size":"784x316","kitSize":"784x364","v138Sha256":"7e361bb93fe994c2219206bc87f0d51e4c0f417ad28af202087884c659ede3fe","kitSha256":"11b586c081eeb34af37d9f6c2e429869f30d28f26ddf9a3055b720519f3980fc","changed":69948},
        "w412-dpr2-s1.3": {"v138Size":"784x332","kitSize":"784x380","v138Sha256":"f05cb49a7cc5fe41154fca6557f08fc071728492cc7518b921a1012eec626630","kitSha256":"17048f5448909267d4b9b971ebcaf20f1d243b2cab107d533e36f049f2939969","changed":74171},
        "w412-dpr2-s2": {"v138Size":"784x492","kitSize":"784x540","v138Sha256":"e83d5e851a362ed8637ae6de8df22c426839f2dcf9af24cc8311da8e339621eb","kitSha256":"b9b0c460f8ee41afa3e0c795e57862b4100a096abbf9d325e119309b39b1f8a2","changed":100925},
        "w412-touch-dpr1-s0.8": {"v138Size":"396x124","kitSize":"396x162","v138Sha256":"7e5c1e306798eea9dd9655c47cef202f23d5ecd64c8ed1c56e992f58b343c374","kitSha256":"309fc8e8284145091aa9bb130eaacfd1c5481a7e4b28dbdce09364af6b5e30ca","changed":21436},
        "w412-touch-dpr1-s1": {"v138Size":"396x132","kitSize":"396x174","v138Sha256":"76fbf23d74d49459abad399c676ee93b9d146ccdb22e7fd6ce8a99938f44866e","kitSha256":"cdab3179e6c4719bd537c3212bf72c6051edc77cfc36188ca16c98c51d3fc7d8","changed":23499},
        "w412-touch-dpr1-s1.15": {"v138Size":"396x158","kitSize":"396x182","v138Sha256":"7bf810ffd3b7676fb5f218029b692249703401f62fa39ddd8de7c8cb9d52914d","kitSha256":"4bb8eac366a3d8f43cf49470073afb7da1b4298d5c121bfc10fa60c2f2f34b49","changed":18167},
        "w412-touch-dpr1-s1.3": {"v138Size":"396x166","kitSize":"396x190","v138Sha256":"5148d23cf0b1d753941dbe9587cf7b4b7bda421c55640c37959388ed853413f8","kitSha256":"555d9a507c1ab615d8dbd386152582b28c368de9638588c73ff656504dfc3169","changed":19728},
        "w412-touch-dpr1-s2": {"v138Size":"396x246","kitSize":"396x270","v138Sha256":"c86512a2161a013cbc70424e94567e67d31b811807eee69509b82b9242ce66a9","kitSha256":"df23c34d7137fc9a70c31bcd758560f45abe3653ecc7916fa52cb3864b05bc65","changed":27126},
        "w412-touch-dpr1.25-s0.8": {"v138Size":"495x155","kitSize":"495x203","v138Sha256":"6aa89ad9a4c4ab31625d834286eddd2a5dab15cd3234b1cdb4b91755a34473d3","kitSha256":"47855674885b5b063566b14f9648ed81e5e937bae47ce6f3caffdda05b84d604","changed":33808},
        "w412-touch-dpr1.25-s1": {"v138Size":"495x165","kitSize":"495x218","v138Sha256":"c500de2a6abbc2acfca55b89ea86bc9c43ab55d8a54f1dd8b8324d9fbf7af4ea","kitSha256":"614656208e190fd7535598c255230797593eb4bc6b6bce3ad5cb98ddf5a5c0a9","changed":37327},
        "w412-touch-dpr1.25-s1.15": {"v138Size":"495x198","kitSize":"495x228","v138Sha256":"77abccf889acf8edd9c5ea91d27f932cd2fd3118ec17a848929b7043423a4ca0","kitSha256":"0d77f235b17a8c08225fae3363d15e708435f57ff31301d24c8559fd0b68e6b3","changed":29219},
        "w412-touch-dpr1.25-s1.3": {"v138Size":"495x208","kitSize":"495x238","v138Sha256":"c21c346dc181e816a0a8f385d2a96346276e363027d24fc28d7516412b110f08","kitSha256":"c71934f9644ad1764df78a47f265a5ff8c11cf4255d1607d3efcb2302e3a15a5","changed":30682},
        "w412-touch-dpr1.25-s2": {"v138Size":"495x308","kitSize":"495x338","v138Sha256":"4a213f7eec6429f8b794b3b87f85e609a927f35497c13dceb92f12543346792c","kitSha256":"4824150eafc30c199efeaaba1e3934446893a28e02e40f4ec3433a81a392c460","changed":41578},
        "w412-touch-dpr1.5-s0.8": {"v138Size":"594x186","kitSize":"594x243","v138Sha256":"12a8cc17f9360bcba9265c7703b56c4f70ae05a989e00362fb7b60319923bd41","kitSha256":"ad88ec81aee1c5d2a93327b1cbb00ea3a4b593af682ca0fd8e7e00e325b44970","changed":47550},
        "w412-touch-dpr1.5-s1": {"v138Size":"594x198","kitSize":"594x261","v138Sha256":"741970464177a306a02c05b9497f5ad1b05c5c1f985f8b5e553b0eb5dc54d9d7","kitSha256":"9b6e5663c44672f09a09fe8f82d379726250988e01c8b3458ad6efcaa0fb2124","changed":52661},
        "w412-touch-dpr1.5-s1.15": {"v138Size":"594x237","kitSize":"594x273","v138Sha256":"ce9b06fb15c0802cedd951aabd98672172951987aadaefd685f860149904970d","kitSha256":"98a1629f6201383b2f24651b8df81211967d218bebcc3e2449a5841a6a682337","changed":40785},
        "w412-touch-dpr1.5-s1.3": {"v138Size":"594x249","kitSize":"594x285","v138Sha256":"cdf7d33c169c56794568b58071979bf95ae722f5015e6efc4387aae90aa11801","kitSha256":"3d7effaa15a810f1a8627a7b12d28aa5b316a5afe5497d9df47e9d4deee0e41c","changed":43242},
        "w412-touch-dpr1.5-s2": {"v138Size":"594x369","kitSize":"594x405","v138Sha256":"bdf9246681754e541829bfd6345692997bfe781a4d8efbdf52b05cca804ce4fe","kitSha256":"a4a5cdb4566568bf31a9a6438c217e83ea0996b4b63d0e2062c34a60ce28fc5e","changed":59069},
        "w412-touch-dpr2-s0.8": {"v138Size":"792x248","kitSize":"792x324","v138Sha256":"8698685b2066f837c1ae998b34aecc4d7f2855953530eba98a1f6562e7c9c494","kitSha256":"a6335b008dc92331690a39d2c9a9d18aa3818da9f00e1339031da01c33b8b5f8","changed":82775},
        "w412-touch-dpr2-s1": {"v138Size":"792x264","kitSize":"792x348","v138Sha256":"d70b68481ef12f5c696497cf3c1e87e183e94162b708c01d546f3b6a9dacc5be","kitSha256":"a5c7344779550a157587e71205db99361a1a2645ed0fa78c5fd80374f281950e","changed":91762},
        "w412-touch-dpr2-s1.15": {"v138Size":"792x316","kitSize":"792x364","v138Sha256":"54422b52660f74e61dd7774d26f846eea5f56310a8a9d645e263fe8d7a241a90","kitSha256":"9c23ecad04295a92875e5fc94c6a2d1edf08311838d867d96a4c91c64630c511","changed":70447},
        "w412-touch-dpr2-s1.3": {"v138Size":"792x332","kitSize":"792x380","v138Sha256":"b43435a756a4d4fac7dc92d71031e39e3bf97c0000fdcaddd8b584dd55a22829","kitSha256":"96e1d77deace9914a3ab5e0f2bae4fb9656100f6c0897d3dc6f44098201b2b8f","changed":74589},
        "w412-touch-dpr2-s2": {"v138Size":"792x492","kitSize":"792x540","v138Sha256":"010077f88f093e4b95465ea73542ee6da959fb29a9bfec004707862a356c4640","kitSha256":"158824d9c2dc1292eacbff82def6b138372556b3cd99a5fa463cc4a23efdcac0","changed":101373},
      },
    },
    {
      id: "a113-bulk-buttons-label-centring-pixels",
      ruling: A113_BULK_RULING,
      cause: A113_BULK_CAUSE,
      removalTrigger: "permanent",
      state: "grid-multi-select",
      pixels: {
        "w1440-dpr1-s1.15": {"v138Size":"768x472","kitSize":"768x472","v138Sha256":"e29eef8b285925244a16c1370028aba84825e8df19fe5318015b0540008ca901","kitSha256":"ac3d42b8a35fdffa067535b4691eb105433bbec83717ad310bf8bb96ba47c5d2","changed":206,"maxChannelDelta":226},
        "w1440-dpr2-s1.15": {"v138Size":"1536x944","kitSize":"1536x944","v138Sha256":"16c171cea3bd75d137b8a478f8bd0191617583471e1038de62456b0855a879ec","kitSha256":"68741625921368b4d2cf95a743d7fd2e84d74952a6fa8da011eee1d62a3ef220","changed":1109,"maxChannelDelta":226},
        "w1440-dpr2-s1.3": {"v138Size":"1536x954","kitSize":"1536x954","v138Sha256":"86b4cf743e40bdc8acbdd9adf28fc243b8a3b8336cbcf1afa3b4eb8181a140b0","kitSha256":"2cf5e7085e44db67e1f79aa1d92f52cdc62c636e45aa966d0064ce24774287e1","changed":1345,"maxChannelDelta":226},
        "w1280-dpr1-s1.15": {"v138Size":"768x472","kitSize":"768x472","v138Sha256":"e29eef8b285925244a16c1370028aba84825e8df19fe5318015b0540008ca901","kitSha256":"ac3d42b8a35fdffa067535b4691eb105433bbec83717ad310bf8bb96ba47c5d2","changed":206,"maxChannelDelta":226},
        "w1280-dpr2-s1.15": {"v138Size":"1536x944","kitSize":"1536x944","v138Sha256":"38e34ed613898103ccabaa1dc6f19dc6f40592ad313d516daa7d55d5f64c47f1","kitSha256":"2b2062c1f7b451e8b89e037bf1b4f15b8ee1f68b6f0a5cbaa3ba02e2671ea465","changed":1109,"maxChannelDelta":226},
        "w1280-dpr2-s1.3": {"v138Size":"1536x954","kitSize":"1536x954","v138Sha256":"86b4cf743e40bdc8acbdd9adf28fc243b8a3b8336cbcf1afa3b4eb8181a140b0","kitSha256":"2cf5e7085e44db67e1f79aa1d92f52cdc62c636e45aa966d0064ce24774287e1","changed":1345,"maxChannelDelta":226},
        "w1024-dpr1-s1.15": {"v138Size":"748x472","kitSize":"748x472","v138Sha256":"f1794946546c09e5e2511bdc4193298f1a1b25716d3317d1667dd6ed8b91273a","kitSha256":"daa02397df9148e30291b9b30ded6fe60ab6a2cdb4510872728fc21fb8ca0c9d","changed":206,"maxChannelDelta":226},
        "w1024-dpr2-s1.15": {"v138Size":"1496x944","kitSize":"1496x944","v138Sha256":"703d07c165c31c6bf342a71bb652edc5c3a7534ac18ebd11d1025fdb40c02e0b","kitSha256":"cbee68e817e574dccba89c62395ddaf95d51093621722afcf5e06cdb3df03313","changed":1109,"maxChannelDelta":226},
        "w1024-dpr2-s1.3": {"v138Size":"1496x954","kitSize":"1496x954","v138Sha256":"b31000bbbadfc73de7e6e0986854ed8bd1ce40291a3892db6e4e09b5155f9eb5","kitSha256":"1e174b43283ee74c5ecf365255d82f4f3da698af777992a7efe9e6ff2f3bb0a9","changed":1345,"maxChannelDelta":226},
        "w412-dpr1-s0.8": {"v138Size":"392x520","kitSize":"392x520","v138Sha256":"227ba6f29fbaa7b8f20f21a3613dbe6833be6866076e3adb2e6663d760dd4044","kitSha256":"b410896c6ca044c823b9d1a85a705c4d966ef6637e60fa92ddf00db9ac5984a2","changed":114,"maxChannelDelta":210},
        "w412-dpr1-s1.15": {"v138Size":"392x582","kitSize":"392x582","v138Sha256":"dc01d2b2980e0e3a7bc5a1d86a110770fe15231b0a31d0d72855a4d12a8f15e7","kitSha256":"17967d3ffaeaf125caf80a1f778ab0ac23c0e615498fa4e7e477d1da1e1d15ba","changed":206,"maxChannelDelta":226},
        "w412-dpr1-s1.3": {"v138Size":"392x595","kitSize":"392x595","v138Sha256":"be1182ed73ccb72fbbefe5c0dd4b6f8e59e244197a0326a0310de9b3d4abf70c","kitSha256":"56c0dae46d007b5b8fb181973bf815cef51add4f749e6b7c733687f630f79461","changed":222,"maxChannelDelta":226},
        "w412-dpr2-s0.8": {"v138Size":"784x1040","kitSize":"784x1040","v138Sha256":"f0f32f05f1ff6ac8b99049fdf13db7ad06e9eba30a9496afd0490f0d8213943f","kitSha256":"4694bc951405c3d4c712e63e69f0aa7088eb89a04385c934b57bb04ceb624711","changed":730,"maxChannelDelta":226},
        "w412-dpr2-s1.15": {"v138Size":"784x1164","kitSize":"784x1164","v138Sha256":"9dbc739ed4ddbc090d3229be39ef07f0af2288335cdcb039db59fb0240d23936","kitSha256":"c658f24b974658d56a638012a3f7299c24df5c3da06e954067065eddb6ace964","changed":1109,"maxChannelDelta":226},
        "w412-touch-dpr1-s0.8": {"v138Size":"396x520","kitSize":"396x520","v138Sha256":"3f6e61807206d92e2e7073879d3724622927877469860eeea62b374812256f0e","kitSha256":"6d6c66cf801592565379cafbce5ee6689d3cb03fa9476a92160b870e86082221","changed":306,"maxChannelDelta":210},
        "w412-touch-dpr1-s1.15": {"v138Size":"396x582","kitSize":"396x582","v138Sha256":"0cf01b4d81f72ef6bf62d100636ad207b274ad4299e01f46b052ae4143ee08e5","kitSha256":"ba333ebc2229ed5da2fbcef74e0a88966f7e00bbcb270e2e0712d593b36e72ab","changed":489,"maxChannelDelta":226},
        "w412-touch-dpr1-s1.3": {"v138Size":"396x595","kitSize":"396x595","v138Sha256":"ca2e69428ae90dae474b5c0b260d17b244e61efa04dc2a2e27571cc1e1b22dbb","kitSha256":"6b0beb78087622095eac56598f27335eba3410575c962edc4f7eb4a6a6fc1d70","changed":485,"maxChannelDelta":226},
        "w412-touch-dpr2-s0.8": {"v138Size":"792x1040","kitSize":"792x1040","v138Sha256":"f2254c812b45cca430ce2440403d2c488023f5c67284a6b88cf3751af7255c25","kitSha256":"b12f388847cea734a26ee439683e7c0a80160ef6b44c08db24cc6aa269369f6e","changed":730,"maxChannelDelta":226},
        "w412-touch-dpr2-s1.15": {"v138Size":"792x1164","kitSize":"792x1164","v138Sha256":"cacbcb396ff7c39d4168109f8c6b58eafe52d4890a1ead1c0efc8a9de006c38d","kitSha256":"6300fac5fe6877d8ae7b2260605809b776788577667c664f7a8db52e762ff0f5","changed":1109,"maxChannelDelta":226},
        "w412-touch-dpr2-s1.3": {"v138Size":"792x1190","kitSize":"792x1190","v138Sha256":"8c33e8f82d863cb58beb6df56fd22b12278c33522119a07b6fe756ab63b470b6","kitSha256":"037c33a7ece3fb61e4a026c3a87ca728651e6c5bb4e01edbdc90a9a1996d8660","changed":1345,"maxChannelDelta":226},
      },
    },
    {
      id: "a115-svg-icon-raster-phase-grid-pixels",
      ruling: A115_SVG_RULING,
      cause: A115_SVG_CAUSE,
      removalTrigger: "permanent",
      state: "grid-multi-select",
      pixels: {
        "w1440-dpr1-s1": {"v138Size":"768x467","kitSize":"768x467","v138Sha256":"31c5d4d2c2eea1eaf8f81f9e2473f9046d4100c23b7527b1118651417ecd68d1","kitSha256":"09b84c47732340629a39d5be394a9047b9cb6ab6306e8768eb49e19b6a732e29","changed":19,"maxChannelDelta":40},
        "w1440-dpr1-s2": {"v138Size":"768x584","kitSize":"768x584","v138Sha256":"f93fd609a7a84c4ae64497a45839aac140be6ed4f2fe63316b6535bd5d969459","kitSha256":"3c30c7b5d84349b8c558409ab7e7f343106d32bf5827ebe31eda93aa72ef2724","changed":8,"maxChannelDelta":8},
        "w1280-dpr1-s1": {"v138Size":"768x467","kitSize":"768x467","v138Sha256":"0932b4c6631d251ccf2b4ac34827933505f0bdfa62cfc7a985a691228830e611","kitSha256":"6adf39dc52e453adfec31422c3a84eb7fe25181fda639a819471ac5b799bfd08","changed":19,"maxChannelDelta":40},
        "w1280-dpr1-s2": {"v138Size":"768x584","kitSize":"768x584","v138Sha256":"f93fd609a7a84c4ae64497a45839aac140be6ed4f2fe63316b6535bd5d969459","kitSha256":"3c30c7b5d84349b8c558409ab7e7f343106d32bf5827ebe31eda93aa72ef2724","changed":8,"maxChannelDelta":8},
        "w1024-dpr1-s2": {"v138Size":"748x584","kitSize":"748x584","v138Sha256":"c9a3580d2fd8ba84ac81693e4e969e9799e6c1abcc495ee3303b96a89bbf8400","kitSha256":"91ae7c51c9b04ccb3f9f330e7122303af9e9483472aff0746ad628210bcfbd1a","changed":5,"maxChannelDelta":7},
      },
    },
    {
      id: "a115-svg-icon-raster-phase-grid-pixels-two-forms",
      ruling: A115_SVG_RULING,
      cause: `${A115_SVG_CAUSE} A515 (A386): the browser draws the kit's lens in two forms between runs.`,
      removalTrigger: "permanent",
      state: "grid-multi-select",
      // 19 px in hosted run 51669879887 and before, 12 px in 51664555488.
      pixels: {
        "w1024-dpr1-s1": {"v138Size":"748x467","kitSize":"748x467","v138Sha256":"7eb8f230665552ba8b078086cd776aa80e3799cb465892c1342d88084b7b391a","kitSha256":["706314c8b84cbbd2b4a39a33d1967b5737d373f80c224aa22cb603cb5cc4dc90","52cd2d719690f728a3827b49bf8deeee87e3118cc3754c59bf27111599cfceed"],"changed":[19,12],"maxChannelDelta":40},
      },
    },
    {
      id: "a115-svg-icon-raster-phase-list-pixels",
      ruling: A115_SVG_RULING,
      cause: A115_SVG_CAUSE,
      removalTrigger: "permanent",
      state: "list-view",
      pixels: {
        "w1280-dpr1-s1": {"v138Size":"768x381","kitSize":"768x381","v138Sha256":"612e82e6d7f3b55faa8105d7bd9f892ca6b5d9dca5d0eb7e61df53f25cdc5eda","kitSha256":"020debf252888e17686d0e039ac41ff204aa038dd5150daa5b384210c80a7434","changed":19,"maxChannelDelta":40},
        "w1440-dpr1-s1": {"v138Size":"768x381","kitSize":"768x381","v138Sha256":"612e82e6d7f3b55faa8105d7bd9f892ca6b5d9dca5d0eb7e61df53f25cdc5eda","kitSha256":"020debf252888e17686d0e039ac41ff204aa038dd5150daa5b384210c80a7434","changed":19,"maxChannelDelta":40},
        "w1024-dpr1-s1": {"v138Size":"748x381","kitSize":"748x381","v138Sha256":"40e8a2973145e65463ad7f71a18a9e94ed26082ad27e1c0d00b0197ed92c5ea4","kitSha256":"155877e0a20037fdcd88b740a76cd1de5d1bfcead558d87b5081a9e331e2d38a","changed":19,"maxChannelDelta":40},
      },
    },
  ],
};
