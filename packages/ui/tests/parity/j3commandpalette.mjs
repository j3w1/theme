// J3CommandPalette against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 20 (Navigation > Commands): Active match and Empty results in #states.
// All 120/120 captures have equal computed values and equal part rects (0 value or rect differences):
// 86/120 exact 0 changed px, 16/120 fractional-DPR A48 raster-only, and 18/120 integer-DPR B6 raster-noise pins
// (11 at maxChannelDelta 1 on rounded <kbd> corners; 7 on 14 px arrow-right / 12 px close SVG stroke edges and
// rounded <kbd> corners under v1.38 div.state-render subpixel placement shift).
const B6_A26 = "B6 / A26.2 (A61.1): equal computed values and rects; 1-2 antialiased <kbd> border-radius corner pixels (maxChannelDelta 1 <= 3) at DPR 2; removal trigger: Chromium Skia/raster alignment or P5 harness update";
const B6_A44 = "B6 / A44 (A61.1): equal computed values and rects; subpixel anti-aliasing on 14 px arrow-right SVG (7-11 px at dpr1-s2), 12 px close SVG (73-81 px at dpr2-s2, kit crop bit-identical to 0-diff close at w1440-dpr2-s2), and <kbd>Enter</kbd> corners (19 px at dpr2-s0.8) under v1.38 state-render placement shift; removal trigger: Chromium Skia/raster alignment or P5 harness update";
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .open-sample.palette-state > .j3-command`;

export default {
  id: "j3commandpalette",
  route: "/components/j3commandpalette/",
  v138: { hash: "j3commandpalette" },
  kit: {
    fixture: "/tests/browser/parity-command-palette.ts",
    component: "J3CommandPalette",
    width: "container",
    props: {},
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
      kit: "#pcp-active",
    },
    emptyResults: {
      inventory: "Empty results",
      drive: "rest",
      v138: stateUnit(2),
      kit: "#pcp-empty",
    },
  },
  allow: [
    {
      ruling: B6_A26,
      state: "activeMatch",
      pixels: {
        "w1440-dpr2-s0.8": { v138Size: "734x434", kitSize: "734x434", v138Sha256: "e27c3aa2befd50377b5ec1cb6c19b28b8b71e4c4142244e0f9a31324a22fb76c", kitSha256: "9cceeaed1b35e306e8e635a1ec05685d4a3a6fd61c0f29cee3d1ba83e27dc902", changed: 1, maxChannelDelta: 1 },
        "w1440-dpr2-s2": { v138Size: "734x474", kitSize: "734x474", v138Sha256: "abd52c15c15d8f47ca30933ace4073e4934a7f91412659e7b57bf0f3d801cecf", kitSha256: "0ba9507724f8ec28b340b4a33eb8088099b282b608ae276715d4346b49459d4c", changed: 1, maxChannelDelta: 1 },
        "w1280-dpr2-s0.8": { v138Size: "734x434", kitSize: "734x434", v138Sha256: "e27c3aa2befd50377b5ec1cb6c19b28b8b71e4c4142244e0f9a31324a22fb76c", kitSha256: "9cceeaed1b35e306e8e635a1ec05685d4a3a6fd61c0f29cee3d1ba83e27dc902", changed: 1, maxChannelDelta: 1 },
        "w1280-dpr2-s2": { v138Size: "734x474", kitSize: "734x474", v138Sha256: "abd52c15c15d8f47ca30933ace4073e4934a7f91412659e7b57bf0f3d801cecf", kitSha256: "0ba9507724f8ec28b340b4a33eb8088099b282b608ae276715d4346b49459d4c", changed: 1, maxChannelDelta: 1 },
        "w1024-dpr2-s0.8": { v138Size: "714x434", kitSize: "714x434", v138Sha256: "d6cb6d5462a216c40e17d8e98aaead996d955f7d0a49e563cb51f3f04caf2ed1", kitSha256: "07cb266920e8a30bd7ae73564f97e0ae75287769ac2e561929f72d98a1d57a41", changed: 1, maxChannelDelta: 1 },
        "w1024-dpr2-s2": { v138Size: "714x474", kitSize: "714x474", v138Sha256: "1271c51864d600909f6b584e0f90cd19ae7cc68cf82ac90dc65feb75a5480794", kitSha256: "8b45e86ea6015c2e60552adfe04224c5fbc25b1e6a2a5a67337602cd84a80449", changed: 1, maxChannelDelta: 1 },
      },
    },
    {
      ruling: B6_A44,
      state: "activeMatch",
      pixels: {
        "w1440-dpr1-s2": { v138Size: "367x237", kitSize: "367x237", v138Sha256: "4e730e8ae003ff8931827d8cc8a635a72ca49d742955cbfe59bc1c4e271b3fb2", kitSha256: "ce7cdf16cc1a4ee42cb779fb17f02680f41b132a79dc8df103548bea34569119", changed: 11, maxChannelDelta: 33 },
        "w1280-dpr1-s2": { v138Size: "367x237", kitSize: "367x237", v138Sha256: "2f4744d308a017066b867fd5d77a9eea71fda382f653a4144707189f4f305ffc", kitSha256: "d51eb3bdbba6231e1ad19c0f0955dd5db43443aa3f8e99cefb9c0f0e52c3fadf", changed: 11, maxChannelDelta: 33 },
        "w1024-dpr1-s2": { v138Size: "357x237", kitSize: "357x237", v138Sha256: "1541b57ffa2a82def892f2a6c123bd21a54dc13d2df396a6ee006ab69c38f138", kitSha256: "1dcac1e5bf6df3dfd32a8fa02d96b1d7d2a84ac7c5b15535eabc80201336bdfd", changed: 7, maxChannelDelta: 29 },
      },
    },
    {
      ruling: B6_A26,
      state: "emptyResults",
      pixels: {
        "w1440-dpr2-s2": { v138Size: "734x482", kitSize: "734x482", v138Sha256: "e5b77e4198c37d0b13c969de67c4440cc22cd4d8c82ddde855b71ab00eb8ef12", kitSha256: "693ac43a777341fb74445f6f3797f11c75fca186962bb8ef7db053a8b2ed677a", changed: 2, maxChannelDelta: 1 },
        "w1280-dpr2-s1": { v138Size: "734x362", kitSize: "734x362", v138Sha256: "5c1d1e58ffa506d424dc38b6118c84b664f6873c48bb1041b83270230311191f", kitSha256: "3dc93d579cd84afe421a921d6a97c6e93998f292d26dcf2904b05c8daa706ab7", changed: 1, maxChannelDelta: 1 },
        "w1024-dpr2-s0.8": { v138Size: "714x354", kitSize: "714x354", v138Sha256: "9b85d12d06264898eb2f72851bd70afb29c649bcdf7d5c586ee11858191029ed", kitSha256: "a30f19d1beea0fcca3eaeffc56c42175aade03743be4040e8b99cfadf5ae9898", changed: 1, maxChannelDelta: 1 },
        "w1024-dpr2-s1": { v138Size: "714x362", kitSize: "714x362", v138Sha256: "3b4ac20ce5a32a7bcc329c3a7f193066f220166172d72064a24eac06ca67bfe8", kitSha256: "7634aaad0e4214a20c2a4182bc6cc65514a9d884f90b7326d3f5cce4c324df9a", changed: 2, maxChannelDelta: 1 },
        "w1024-dpr2-s2": { v138Size: "714x482", kitSize: "714x482", v138Sha256: "dcaf52e1c5ad53a481d62e12bbe3a011f0b1270ce3d5de01966e06dd9533e984", kitSha256: "cdb83e4dc5175c4795c5389be601434a5916cbf7962959700e2bd79c538a86a8", changed: 2, maxChannelDelta: 1 },
      },
    },
    {
      ruling: B6_A44,
      state: "emptyResults",
      pixels: {
        "w1440-dpr2-s0.8": { v138Size: "734x354", kitSize: "734x354", v138Sha256: "2801faceffea9c31e86d03835b0209d904b375c19b982af178985859eae61d8b", kitSha256: "65aa7579f73fdefa43abe6d46446bfa53f76301a078d4bfadb0b15024763d340", changed: 19, maxChannelDelta: 11 },
        "w1280-dpr2-s0.8": { v138Size: "734x354", kitSize: "734x354", v138Sha256: "2801faceffea9c31e86d03835b0209d904b375c19b982af178985859eae61d8b", kitSha256: "65aa7579f73fdefa43abe6d46446bfa53f76301a078d4bfadb0b15024763d340", changed: 19, maxChannelDelta: 11 },
        "w1280-dpr2-s2": { v138Size: "734x482", kitSize: "734x482", v138Sha256: "8edfbcef059ef45aa94e0b8da52ba93d1787e4dced413587e84c00444e02eba9", kitSha256: "693ac43a777341fb74445f6f3797f11c75fca186962bb8ef7db053a8b2ed677a", changed: 73, maxChannelDelta: 14 },
        "w412-dpr2-s2": { v138Size: "732x466", kitSize: "732x466", v138Sha256: "eaf6af903594ddd43ae8a836932f39d787e685ca3a07071792348882f45a78e7", kitSha256: "e9b22dd4f1590a3b8b81fe222efc0f7368bc74721325cfb92a0f6438d97a7b7e", changed: 81, maxChannelDelta: 13 },
      },
    },
  ],
};
