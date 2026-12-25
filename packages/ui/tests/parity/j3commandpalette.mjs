// J3CommandPalette against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 20 (Navigation > Commands): Active match and Empty results in #states.
// All 120/120 captures have equal computed values and equal part rects on all declared common parts (whole-crop
// pixels cover the active option and empty status; a67-glyph-rects.json verifies full-precision glyph/keycap rects):
// 90/120 exact 0 changed px, 15/120 fractional-DPR A48 raster-only, 8/120 permanent A26.2 pins (1-2 px at
// maxChannelDelta 1 <= 3 on DPR-2 rounded <kbd> corners), and 7/120 permanent A67 pins (integer-DPR Skia
// antialiasing of identical SVG/border geometry; full-precision rects equal in both builds, a67-glyph-rects.json).
const A26_2 = "A26.2 (permanent): 1-2 antialiased <kbd> border-radius corner pixels (maxChannelDelta 1 <= 3) at DPR 2 with equal computed values and rects";
const A26_2_CAUSE = "Skia antialiasing of identical <kbd> border-radius corners at DPR 2 (maxChannelDelta 1 <= 3)";
const A67 = "A67 (permanent): Skia antialiasing of identical SVG or border geometry at integer DPR; glyph/kbd-corner pixels only (measured full-precision rects equal in both builds, a67-glyph-rects.json)";
const A67_CAUSE = "Skia antialiasing of identical SVG or border geometry at integer DPR";
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .open-sample.palette-state > .j3-command`;
const kit = "#parity-command-palette";

const ACTIVE_ITEMS = [
  {
    label: "Open tokens",
    group: "Foundations",
    icon: "arrow",
    details: "Foundations › Tokens",
    shortcut: ["↵"],
  },
];

export default {
  id: "j3commandpalette",
  route: "/components/j3commandpalette/",
  v138: { hash: "j3commandpalette" },
  kit: {
    fixture: "/tests/browser/parity-command-palette.ts",
    component: "J3CommandPalette",
    width: "container",
    props: {
      id: "parity-command-palette",
      open: true,
      title: "Commands",
    },
  },
  parts: {
    root: ":scope",
    content: ":scope > div",
    header: ":scope > div > header",
    title: ":scope > div > header > h3",
    close: ":scope > div > header > button",
    inputBox: ":is(.input-box, .j3-command-palette-input-box)",
    combobox: "input[role=combobox]",
    count: ":is(.count, .j3-command-palette-count)",
    resultsScroll: ":is(.j3-command-scroll, .j3-command-palette-scroll)",
    results: "[role=listbox]",
    footer: ":scope > div > footer",
    keys: ":is(.j3-keys, .j3-command-palette-keys)",
    footerKbd: ":scope > div > footer kbd:first-of-type",
  },
  states: {
    activeMatch: {
      inventory: "Active match",
      drive: "rest",
      v138: stateUnit(1),
      kit,
      props: { items: ACTIVE_ITEMS },
    },
    emptyResults: {
      inventory: "Empty results",
      drive: "rest",
      v138: stateUnit(2),
      kit,
      props: { items: [] },
    },
  },
  allow: [
    {
      id: "a26-2-active-match-kbd-corners",
      ruling: A26_2,
      cause: A26_2_CAUSE,
      removalTrigger: "permanent",
      state: "activeMatch",
      pixels: {
        "w412-dpr2-s0.8": { v138Size: "732x418", kitSize: "732x418", v138Sha256: "899c3f60074a1145f5e25297c350bc1b6ca85e4afe74da22d2d50e1e045a5432", kitSha256: "795f71d4783ca75af4aefed4f1df0d85fcd2416a46773ef8bfd78d25f3047896", changed: 1, maxChannelDelta: 1 },
        "w412-dpr2-s2": { v138Size: "732x458", kitSize: "732x458", v138Sha256: "043ce908baf6188961abb918a4d40fc38a91c8235e24e534389d10f28f9a78b5", kitSha256: "12ab2f73bb3160998633ce09744561d5f972acf097b734539b264c0cb4957046", changed: 1, maxChannelDelta: 1 },
      },
    },
    {
      id: "a26-2-empty-results-kbd-corners",
      ruling: A26_2,
      cause: A26_2_CAUSE,
      removalTrigger: "permanent",
      state: "emptyResults",
      pixels: {
        "w1440-dpr2-s2": { v138Size: "734x482", kitSize: "734x482", v138Sha256: "e5b77e4198c37d0b13c969de67c4440cc22cd4d8c82ddde855b71ab00eb8ef12", kitSha256: "693ac43a777341fb74445f6f3797f11c75fca186962bb8ef7db053a8b2ed677a", changed: 2, maxChannelDelta: 1 },
        "w1280-dpr2-s1": { v138Size: "734x362", kitSize: "734x362", v138Sha256: "5c1d1e58ffa506d424dc38b6118c84b664f6873c48bb1041b83270230311191f", kitSha256: "3dc93d579cd84afe421a921d6a97c6e93998f292d26dcf2904b05c8daa706ab7", changed: 1, maxChannelDelta: 1 },
        "w1280-dpr2-s2": { v138Size: "734x482", kitSize: "734x482", v138Sha256: "8edfbcef059ef45aa94e0b8da52ba93d1787e4dced413587e84c00444e02eba9", kitSha256: "5ba7295ff1e55c1bd5ad608830b61bc458d44bfcc500e7ba706416d597e17cae", changed: 2, maxChannelDelta: 1 },
        "w1024-dpr2-s0.8": { v138Size: "714x354", kitSize: "714x354", v138Sha256: "9b85d12d06264898eb2f72851bd70afb29c649bcdf7d5c586ee11858191029ed", kitSha256: "a30f19d1beea0fcca3eaeffc56c42175aade03743be4040e8b99cfadf5ae9898", changed: 1, maxChannelDelta: 1 },
        "w1024-dpr2-s1": { v138Size: "714x362", kitSize: "714x362", v138Sha256: "3b4ac20ce5a32a7bcc329c3a7f193066f220166172d72064a24eac06ca67bfe8", kitSha256: "7634aaad0e4214a20c2a4182bc6cc65514a9d884f90b7326d3f5cce4c324df9a", changed: 2, maxChannelDelta: 1 },
        "w1024-dpr2-s2": { v138Size: "714x482", kitSize: "714x482", v138Sha256: "dcaf52e1c5ad53a481d62e12bbe3a011f0b1270ce3d5de01966e06dd9533e984", kitSha256: "cdb83e4dc5175c4795c5389be601434a5916cbf7962959700e2bd79c538a86a8", changed: 2, maxChannelDelta: 1 },
      },
    },
    {
      id: "a67-active-match-skia-aa",
      ruling: A67,
      cause: A67_CAUSE,
      removalTrigger: "permanent",
      state: "activeMatch",
      pixels: {
        "w1440-dpr1-s2": { v138Size: "367x237", kitSize: "367x237", v138Sha256: "4e730e8ae003ff8931827d8cc8a635a72ca49d742955cbfe59bc1c4e271b3fb2", kitSha256: "ce7cdf16cc1a4ee42cb779fb17f02680f41b132a79dc8df103548bea34569119", changed: 11, maxChannelDelta: 33 },
        "w1280-dpr1-s2": { v138Size: "367x237", kitSize: "367x237", v138Sha256: "2f4744d308a017066b867fd5d77a9eea71fda382f653a4144707189f4f305ffc", kitSha256: "d51eb3bdbba6231e1ad19c0f0955dd5db43443aa3f8e99cefb9c0f0e52c3fadf", changed: 11, maxChannelDelta: 33 },
        "w1024-dpr1-s2": { v138Size: "357x237", kitSize: "357x237", v138Sha256: "1541b57ffa2a82def892f2a6c123bd21a54dc13d2df396a6ee006ab69c38f138", kitSha256: "1dcac1e5bf6df3dfd32a8fa02d96b1d7d2a84ac7c5b15535eabc80201336bdfd", changed: 7, maxChannelDelta: 29 },
        "w412-touch-dpr2-s0.8": { v138Size: "740x418", kitSize: "740x418", v138Sha256: "fcb36c1dbb4b405a51ca408125fecae273b3ad47deaf5941878e8ecbd80794d3", kitSha256: "13df25ec182cad436ac39fb7e6fb764ee8959d4e8aa3d43fc603fd2ed7177026", changed: 20, maxChannelDelta: 11 },
      },
    },
    {
      id: "a67-empty-results-skia-aa",
      ruling: A67,
      cause: A67_CAUSE,
      removalTrigger: "permanent",
      state: "emptyResults",
      pixels: {
        "w1440-dpr2-s0.8": { v138Size: "734x354", kitSize: "734x354", v138Sha256: "2801faceffea9c31e86d03835b0209d904b375c19b982af178985859eae61d8b", kitSha256: "65aa7579f73fdefa43abe6d46446bfa53f76301a078d4bfadb0b15024763d340", changed: 19, maxChannelDelta: 11 },
        "w1280-dpr2-s0.8": { v138Size: "734x354", kitSize: "734x354", v138Sha256: "2801faceffea9c31e86d03835b0209d904b375c19b982af178985859eae61d8b", kitSha256: "65aa7579f73fdefa43abe6d46446bfa53f76301a078d4bfadb0b15024763d340", changed: 19, maxChannelDelta: 11 },
        "w412-dpr2-s2": { v138Size: "732x466", kitSize: "732x466", v138Sha256: "eaf6af903594ddd43ae8a836932f39d787e685ca3a07071792348882f45a78e7", kitSha256: "e9b22dd4f1590a3b8b81fe222efc0f7368bc74721325cfb92a0f6438d97a7b7e", changed: 81, maxChannelDelta: 13 },
      },
    },
  ],
};
