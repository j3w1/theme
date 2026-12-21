// J3FilterBar against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 14 draws one default state in #states via Usage.vue + catalog.js:93.
// Clear reuses J3Button tertiary without outside restyling (A63(b) / A113 / A115).
const PERMANENT = "permanent";
const A63B_RULING = "Analyst A63(b) / A113, permanent. J3Button tertiary keeps its 22 px line-height at scale 1 (17.6 / 25.3 / 28.6 / 44 px across scales) without outside restyling (A86.2 / A87.1) while v1.38 ghost Clear inherits body 18 px (14.4 / 20.7 / 23.4 / 36 px); both stay 24 px tall at every scale.";
const A63B_CAUSE = "J3Button tertiary keeps its 22 px line-height at scale 1 while v1.38 ghost Clear inherits body 18 px (A63(b) / A113).";
const A113_CLEAR_RULING = "Analyst A113 #4 / A116, permanent. Clear button keeps J3Button tertiary unstyled (A86.2 / A87.1), so its 22 px*scale line box vs v1.38 ghost 18 px*scale inside the same 24 px button rounds label centring 1 px differently on s1.3 and DPR 2 s1.15 captures (every changed pixel strictly inside Clear).";
const A113_CLEAR_CAUSE = "A113: Clear label centring rounds 1 px differently; v1.38 ghost .btn line box 18 px*scale vs kit J3Button tertiary 22 px*scale inside the same 24 px button.";
const A115_LENS_RULING = "Analyst A115 / A116 (A94 class, permanent; re-check on #451 placement pass-through): w412 DPR 1 s1 lens SVG arc raster phase from v1.38 div.usage-spec wholePixel() dy -0.09375 px offset; equal values/rects, all 12 px inside lens.";
const A115_LENS_CAUSE = "A115: lens SVG arc raster phase; v1.38's docs specimen sits at a fractional y (437.09375), and wholePixel() moves it with a -0.09375 px relative offset on div.usage-spec (A15 page layout); the kit renders at a whole pixel.";

const v138 = "#states .usage-spec[data-example=J3FilterBar] > .j3-filter";
const kit = "#parity-filter-bar";

export default {
  id: "j3filterbar",
  route: "/components/j3filterbar/",
  v138: { hash: "j3filterbar" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3FilterBar",
    props: {
      id: "parity-filter-bar",
      modelValue: "",
      filters: ["All", "Open", "Failed"],
      active: "All",
      label: "Find a shipment",
    },
    width: "container",
  },
  parts: {
    root: ":scope",
    control: "input",
    clear: ":scope > button",
  },
  states: {
    default: {
      inventory: "Default (empty query, All active)",
      drive: "rest",
      v138,
      kit,
    },
  },
  allow: [
    { id: "a63b-clear-line-height-s0-8", ruling: A63B_RULING, cause: A63B_CAUSE, removalTrigger: PERMANENT, scale: 0.8, part: "clear", property: "line-height", v138: "14.4px", kit: "17.6px" },
    { id: "a63b-clear-line-height-s1", ruling: A63B_RULING, cause: A63B_CAUSE, removalTrigger: PERMANENT, scale: 1, part: "clear", property: "line-height", v138: "18px", kit: "22px" },
    { id: "a63b-clear-line-height-s1-15", ruling: A63B_RULING, cause: A63B_CAUSE, removalTrigger: PERMANENT, scale: 1.15, part: "clear", property: "line-height", v138: "20.7px", kit: "25.3px" },
    { id: "a63b-clear-line-height-s1-3", ruling: A63B_RULING, cause: A63B_CAUSE, removalTrigger: PERMANENT, scale: 1.3, part: "clear", property: "line-height", v138: "23.4px", kit: "28.6px" },
    { id: "a63b-clear-line-height-s2", ruling: A63B_RULING, cause: A63B_CAUSE, removalTrigger: PERMANENT, scale: 2, part: "clear", property: "line-height", v138: "36px", kit: "44px" },
    {
      id: "a113-clear-label-centring-pixels",
      ruling: A113_CLEAR_RULING,
      cause: A113_CLEAR_CAUSE,
      removalTrigger: PERMANENT,
      state: "default",
      pixels: {
        "w1024-dpr1-s1.3": { v138Size: "722x42", kitSize: "722x42", v138Sha256: "b657483dc1d3f8663f83721c6cc8eb47c66b01d8a5b7ae927159673293e92b41", kitSha256: "7e42a6d8881f0908819c58a54b04f48cf57ae05dd9390fb3a1a28ce64c4edb5d", changed: 223 }, // maxChannelDelta: 233
        "w1024-dpr1.25-s1.3": { v138Size: "903x53", kitSize: "903x53", v138Sha256: "fc539dba18bd4bed01115b4b9d0c1fa4e468934a25fac08e346ceabaadcaf6b9", kitSha256: "a908db536b0f15770b9897d9d1248d5c08ddb4825aa423ab925ad1bbe2b380a1", changed: 392 }, // maxChannelDelta: 233
        "w1024-dpr1.5-s1.3": { v138Size: "1083x63", kitSize: "1083x63", v138Sha256: "ae861213f1ca106ec8084fe1280ce59167c2ca2144e76331d7b7d9f2962da494", kitSha256: "117f01477cbc1b787075f1e986cba4a4df0efb3f1b514c2a250b7195a4b752d7", changed: 405 }, // maxChannelDelta: 233
        "w1024-dpr2-s1.15": { v138Size: "1444x84", kitSize: "1444x84", v138Sha256: "f911fdcd197d6f5054962619bb1e695c5247323cc59b66cda4891b14c0b131da", kitSha256: "21ed090f85c8faf03e3e092cc1d9aa556f3c00caff96e61c3b89ff5478ac041c", changed: 635 }, // maxChannelDelta: 233
        "w1024-dpr2-s1.3": { v138Size: "1444x84", kitSize: "1444x84", v138Sha256: "f45ffbb8f22a97bf83208f3a8ed314d1501563cd5bf3ecd2e8d3c377a136ce04", kitSha256: "b786ffb7a91eadeb2d85ff2cc614ac868f349077c926be677ddf7d7152488e57", changed: 736 }, // maxChannelDelta: 233
        "w1280-dpr1-s1.3": { v138Size: "742x42", kitSize: "742x42", v138Sha256: "b3447c5659660d664ab7309fde38e18537c707b39bb4e43ce77d45a6714b7bff", kitSha256: "2f1448973b5814e02ceb74cc2d15cb1cd728a265d695373a15c48db8d1b61abd", changed: 223 }, // maxChannelDelta: 233
        "w1280-dpr1.25-s1.3": { v138Size: "928x53", kitSize: "928x53", v138Sha256: "dc9358e01413422d70018915ebae9e23ee5612b106857a2eb38ff70ecee085cc", kitSha256: "3ea8a28025ac8d1b86b05c5c31300e9168c99ac2f7d46ddea54061980cca19e4", changed: 392 }, // maxChannelDelta: 233
        "w1280-dpr1.5-s1.3": { v138Size: "1113x63", kitSize: "1113x63", v138Sha256: "17f0c578535ffac59d7844529762d97c27fb6020732a066cbd8cf1deaa412d04", kitSha256: "9d7413ba213bf2a0e857a91cbf039be24292e52d030997a3f138531c61abda7c", changed: 405 }, // maxChannelDelta: 233
        "w1280-dpr2-s1.15": { v138Size: "1484x84", kitSize: "1484x84", v138Sha256: "ed1ebd1ca1088b186cc56ee6cc177c7e859c43c61ebbdb1a11a984bd40e4e7db", kitSha256: "83b303ed8ba2b2e78463110cec55efac9793fb5e31c9c61625a349263af7c7b5", changed: 635 }, // maxChannelDelta: 233
        "w1280-dpr2-s1.3": { v138Size: "1484x84", kitSize: "1484x84", v138Sha256: "c9890955bd289bf79a5d98f333bb617159c069eeadbd6949441dda2d39044afe", kitSha256: "a3fa5b8b292da3920347e752723aac082fdb19315a57a29b1682e15d8a9186eb", changed: 736 }, // maxChannelDelta: 233
        "w1440-dpr1-s1.3": { v138Size: "742x42", kitSize: "742x42", v138Sha256: "b3447c5659660d664ab7309fde38e18537c707b39bb4e43ce77d45a6714b7bff", kitSha256: "2f1448973b5814e02ceb74cc2d15cb1cd728a265d695373a15c48db8d1b61abd", changed: 223 }, // maxChannelDelta: 233
        "w1440-dpr1.25-s1.3": { v138Size: "928x53", kitSize: "928x53", v138Sha256: "3230737e6c3270d458f51175784127a484b50c68e86a53380a56d048867152f0", kitSha256: "be86d7e737e738ab8c6fd19e0a7157f1e8344d0cdb3330ecd435e0f7e7b54d5f", changed: 392 }, // maxChannelDelta: 233
        "w1440-dpr1.5-s1.3": { v138Size: "1113x63", kitSize: "1113x63", v138Sha256: "17f0c578535ffac59d7844529762d97c27fb6020732a066cbd8cf1deaa412d04", kitSha256: "9d7413ba213bf2a0e857a91cbf039be24292e52d030997a3f138531c61abda7c", changed: 405 }, // maxChannelDelta: 233
        "w1440-dpr2-s1.15": { v138Size: "1484x84", kitSize: "1484x84", v138Sha256: "ed1ebd1ca1088b186cc56ee6cc177c7e859c43c61ebbdb1a11a984bd40e4e7db", kitSha256: "83b303ed8ba2b2e78463110cec55efac9793fb5e31c9c61625a349263af7c7b5", changed: 635 }, // maxChannelDelta: 233
        "w1440-dpr2-s1.3": { v138Size: "1484x84", kitSize: "1484x84", v138Sha256: "c9890955bd289bf79a5d98f333bb617159c069eeadbd6949441dda2d39044afe", kitSha256: "a3fa5b8b292da3920347e752723aac082fdb19315a57a29b1682e15d8a9186eb", changed: 736 }, // maxChannelDelta: 233
        "w412-dpr1-s1.3": { v138Size: "370x74", kitSize: "370x74", v138Sha256: "8fd2011b2a1fad90eacfc040ddd670404773f52b46724f37ec2f7c0cf06ddab2", kitSha256: "fe136cb0ccd93e9f98323ed37511d0255fcf9a48bd988ac980998157bf4e76dc", changed: 223 }, // maxChannelDelta: 233
        "w412-dpr1.25-s1.3": { v138Size: "463x93", kitSize: "463x93", v138Sha256: "f34815c7de31b3c8606f4ff68a5e386fb9ffc8da9abb9a556b60aef2139ba84a", kitSha256: "8c51637df5a8320d965964cbc9c70e30a94cbb30f2cf69555f242deac7214b0a", changed: 326 }, // maxChannelDelta: 233
        "w412-dpr1.5-s1.3": { v138Size: "555x111", kitSize: "555x111", v138Sha256: "6c24275099339cafc5e79dfc1bbd8f0977864a4c01a9982470de5b0c10638854", kitSha256: "5bac61aacc076e27315b6ef0c0f7ed877c38807cc5a2cede643fe07e80ec1a55", changed: 508 }, // maxChannelDelta: 233
        "w412-touch-dpr1-s1.3": { v138Size: "374x74", kitSize: "374x74", v138Sha256: "0ee1b1666cd819291ea1d84e170650b2ca4880eeb6ce92ba05972e14b2a8e514", kitSha256: "0cee27a1ceb687d67013503912786c3b9b5c98a48cafcd89ff72eb578deefd2e", changed: 223 }, // maxChannelDelta: 233
        "w412-touch-dpr1.25-s1.3": { v138Size: "468x93", kitSize: "468x93", v138Sha256: "3e2cfec2f335ccbcc3e3393da4763c1d53df267230708fc22968147d2ce6f379", kitSha256: "28f1b3c2037d24f13110f87cb071480b2a3ad9b0deee659a014a7c07ddd6aef5", changed: 326 }, // maxChannelDelta: 233
        "w412-touch-dpr1.5-s1.3": { v138Size: "561x111", kitSize: "561x111", v138Sha256: "5dd022f067b38e8b9f8ecde98d275f4accd8a80efd1aba294fa1299f44993060", kitSha256: "175eb04c968cbb52281160d09073de7b16e808907f6c850e1f5289fb9bf79e8f", changed: 508 }, // maxChannelDelta: 233
      },
    },
    {
      id: "a115-lens-svg-w412-dpr1-s1",
      ruling: A115_LENS_RULING,
      cause: A115_LENS_CAUSE,
      removalTrigger: PERMANENT,
      state: "default",
      pixels: {
        "w412-dpr1-s1": { v138Size: "370x74", kitSize: "370x74", v138Sha256: "55e8caee5afdef5369feedfba29fd7350e508ddd07769d6a65473245093eaa62", kitSha256: "9ced11b79bee213c407440b2d78b516f47b7bb2a452b9e551ebb4440833e7184", changed: 12 }, // maxChannelDelta: 40
      },
    },
  ],
};
