// J3ActivityRow against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 8: rest and hover states of the real #example J3ActivityRow specimen (failed state with Retry button).
//
// Rulings (Analyst A47 & A56):
// - A47: temporary C0 J3Status glyph allowance removed after j3w1/theme#324 landed on v5 (613314a3).
//   Standalone unread has no v1.38 specimen and is verified in lists.test.ts and lists.spec.mjs.
// - A56 (2a, permanent, WCAG 1.4.4 / A44): at scale 2 on narrow widths (w412 and w412-touch), title wraps instead of
//   clipping to one line (scales 0.8 and 1 stay exact).
// - A56 (2b, temporary, removal trigger j3w1/theme#357): inherited shipped C1 J3Button fixed 24 px height on slotted
//   Retry button vs v1.38 .btn 34.5 px height at s2. C3-07 does not restyle J3Button.
// - A59 (b, interim, removal trigger j3w1/theme#354): 8 integer-DPR (dpr=2 s0.8) captures carry interim exact pins
//   until #354 snaps both sides to the whole-device-pixel grid.
// - A56 (1, A48 #267): remaining 14 fractional-DPR (1.25/1.5) equal-value/equal-rect captures (<= 9 px) stay unpinned.
const v138Row = "#example .usage-spec[data-example=J3ActivityRow] > .j3-data-row";
const kitRow = "#pl-activity-failed";
const narrowWrapRuling = "Analyst A56 (permanent, WCAG 1.4.4 / A44): narrow s2 title wraps instead of clipping at 1 line";
const retryHeightRuling = "Analyst A56 (temporary, removal trigger j3w1/theme#357): inherited C1 J3Button fixed 24 px height on slotted Retry at s2";
const placementRuling = "Analyst A59(b) (interim, removal trigger j3w1/theme#354): v1.38 specimen lands off device-pixel grid (dy 0.09375 at DPR 2 s0.8) with bit-identical values and rects";

export default {
  id: "j3activityrow",
  route: "/components/j3activityrow/",
  v138: { hash: "j3activityrow" },
  kit: {
    fixture: "/tests/browser/parity-lists.ts",
    component: "J3ActivityRow",
    props: {},
    width: "container",
  },
  parts: {
    root: ":scope",
    title: ".j3-row-content > strong",
    meta: ".j3-row-content > small",
    end: ".j3-end",
    time: ".j3-end > small",
  },
  states: {
    rest: { inventory: "rest", drive: "rest", v138: v138Row, kit: kitRow },
    hover: { inventory: "hover", drive: "hover", v138: v138Row, kit: kitRow },
  },
  allow: [
    { ruling: narrowWrapRuling, width: 412, touch: false, scale: 2, part: "root", property: "height", v138: 109.5, kit: 178.5 },
    { ruling: narrowWrapRuling, width: 412, touch: false, scale: 2, part: "title", property: "height", v138: 34.5, kit: 103.5 },
    { ruling: narrowWrapRuling, width: 412, touch: true, scale: 2, part: "root", property: "height", v138: 109.5, kit: 144 },
    { ruling: narrowWrapRuling, width: 412, touch: true, scale: 2, part: "title", property: "height", v138: 34.5, kit: 69 },
    {
      ruling: narrowWrapRuling,
      state: "rest",
      scale: 2,
      width: 412,
      pixels: {
        "w412-dpr1-s2": {"v138Size":"374x117","kitSize":"374x186","v138Sha256":"1260c8c28d4c34718e58e05fd9040c2af62a1acb544aa272711aaa6ff4ba3624","kitSha256":"de3189a02c2ba4309f374f6cae02420a105fd388b8d2160a11b113b5ca723bba","changed":33397},
        "w412-dpr1.25-s2": {"v138Size":"468x146","kitSize":"468x233","v138Sha256":"35a920af0809509024e8436cb2bbc32638778c1ae6695dda7e4c11b41aa30079","kitSha256":"5ccda6f1d8d8062cb366371cc8019fe8dbb256347f198fd1023c70e5b7094432","changed":53410},
        "w412-dpr1.5-s2": {"v138Size":"561x176","kitSize":"561x279","v138Sha256":"e512585cbf6a302b6257789af370dac1f00d075126506cde7373f2de0a22b008","kitSha256":"3b09a0d31e023deae0aa94b888e0dea3faf2ffb187829f66df2ec6edc4d7ad44","changed":74928},
        "w412-dpr2-s2": {"v138Size":"748x234","kitSize":"748x372","v138Sha256":"12579162bf06f820d9d37d9a36e979b96e1513a76787f6cba8b157575aafeb93","kitSha256":"3f202426ad7816e5bc5f944ff43f2bd3a342fffe21df44f9bb831648a9fd23c0","changed":131937},
        "w412-touch-dpr1-s2": {"v138Size":"370x117","kitSize":"370x152","v138Sha256":"c03407e67b88c3e24623f90a21e5701e7475b6131e7764d334ea523fe3775ff6","kitSha256":"f2f0cf33249e0bd17082ffede0e2f082b33f9c7b0d60b06474291a1f2b243769","changed":19175},
        "w412-touch-dpr1.25-s2": {"v138Size":"463x146","kitSize":"463x190","v138Sha256":"e26061d08fb95277ed120d202417e1b044480d862bbd23d294fa187ff99ea2fc","kitSha256":"c8e7744257ef7754f6dd4ab6f355ca8719a57447e74bc0a69a2971c2068f081c","changed":30509},
        "w412-touch-dpr1.5-s2": {"v138Size":"555x176","kitSize":"555x228","v138Sha256":"1669eba96c11672fadf1b340bf8aa6f60b36679ba30ece120e881a5e2eb3a1c9","kitSha256":"b53e1c3df2b5b8d4a063895b5b91a285cf190a903257198b975d91fecde473d3","changed":42725},
        "w412-touch-dpr2-s2": {"v138Size":"740x234","kitSize":"740x304","v138Sha256":"b8425ce337d6444d6b531037779bc9fd3d8b55976e87ee765caa3379e723a4e6","kitSha256":"6fe9916ddbf84666db1ee47f5fb6a7ac2aa98f36b23412ed6469af68457ff52d","changed":75621},
      },
    },
    {
      ruling: narrowWrapRuling,
      state: "hover",
      scale: 2,
      width: 412,
      pixels: {
        "w412-dpr1-s2": {"v138Size":"374x117","kitSize":"374x186","v138Sha256":"1260c8c28d4c34718e58e05fd9040c2af62a1acb544aa272711aaa6ff4ba3624","kitSha256":"de3189a02c2ba4309f374f6cae02420a105fd388b8d2160a11b113b5ca723bba","changed":33397},
        "w412-dpr1.25-s2": {"v138Size":"468x146","kitSize":"468x233","v138Sha256":"35a920af0809509024e8436cb2bbc32638778c1ae6695dda7e4c11b41aa30079","kitSha256":"5ccda6f1d8d8062cb366371cc8019fe8dbb256347f198fd1023c70e5b7094432","changed":53410},
        "w412-dpr1.5-s2": {"v138Size":"561x176","kitSize":"561x279","v138Sha256":"e512585cbf6a302b6257789af370dac1f00d075126506cde7373f2de0a22b008","kitSha256":"3b09a0d31e023deae0aa94b888e0dea3faf2ffb187829f66df2ec6edc4d7ad44","changed":74928},
        "w412-dpr2-s2": {"v138Size":"748x234","kitSize":"748x372","v138Sha256":"12579162bf06f820d9d37d9a36e979b96e1513a76787f6cba8b157575aafeb93","kitSha256":"3f202426ad7816e5bc5f944ff43f2bd3a342fffe21df44f9bb831648a9fd23c0","changed":131937},
        "w412-touch-dpr1-s2": {"v138Size":"370x117","kitSize":"370x152","v138Sha256":"c03407e67b88c3e24623f90a21e5701e7475b6131e7764d334ea523fe3775ff6","kitSha256":"f2f0cf33249e0bd17082ffede0e2f082b33f9c7b0d60b06474291a1f2b243769","changed":19175},
        "w412-touch-dpr1.25-s2": {"v138Size":"463x146","kitSize":"463x190","v138Sha256":"e26061d08fb95277ed120d202417e1b044480d862bbd23d294fa187ff99ea2fc","kitSha256":"c8e7744257ef7754f6dd4ab6f355ca8719a57447e74bc0a69a2971c2068f081c","changed":30509},
        "w412-touch-dpr1.5-s2": {"v138Size":"555x176","kitSize":"555x228","v138Sha256":"1669eba96c11672fadf1b340bf8aa6f60b36679ba30ece120e881a5e2eb3a1c9","kitSha256":"b53e1c3df2b5b8d4a063895b5b91a285cf190a903257198b975d91fecde473d3","changed":42725},
        "w412-touch-dpr2-s2": {"v138Size":"740x234","kitSize":"740x304","v138Sha256":"b8425ce337d6444d6b531037779bc9fd3d8b55976e87ee765caa3379e723a4e6","kitSha256":"6fe9916ddbf84666db1ee47f5fb6a7ac2aa98f36b23412ed6469af68457ff52d","changed":75621},
      },
    },
    {
      ruling: retryHeightRuling,
      state: "rest",
      scale: 2,
      pixels: {
        "w1440-dpr1-s2": {"v138Size":"742x85","kitSize":"742x85","v138Sha256":"ffebf037b8655d88c020b1212e8bffda8ea619d0b2fb08c90fb73567fb9aa69f","kitSha256":"c3539f175a8bbb73f12db30a1910a860ce314b1b397c52ad6322722ae4cb8a37","changed":875},
        "w1440-dpr1.25-s2": {"v138Size":"928x106","kitSize":"928x106","v138Sha256":"c158d59f91dfd21466a6dcdd89204da0758ee890b09758910a03b2a51261f34d","kitSha256":"a2ee045f0263a6b709e55dcb94f7ae0e74fc2cb0f2e3627c0249cccd2cb5a9d6","changed":1583},
        "w1440-dpr1.5-s2": {"v138Size":"1113x128","kitSize":"1113x128","v138Sha256":"bc75ad54f01d209aa7e3d75a90e5cfbc0a86c61b1ab629a3181aee123c5fb14f","kitSha256":"448dc24ee9e7301a2bc806f74b7456615433fa94c0aed13eff0792fa5f2e7b32","changed":6302},
        "w1440-dpr2-s2": {"v138Size":"1484x170","kitSize":"1484x170","v138Sha256":"cd797216a47a4972e00048c451bfcad90d79ccc1df88756b4a763d1fb68af5cd","kitSha256":"3caa734d4f0b9cefeec4dc1cae43da05f5ad78e54daaf424d1b65bc21f9e1456","changed":2567},
        "w1280-dpr1-s2": {"v138Size":"742x85","kitSize":"742x85","v138Sha256":"ffebf037b8655d88c020b1212e8bffda8ea619d0b2fb08c90fb73567fb9aa69f","kitSha256":"c3539f175a8bbb73f12db30a1910a860ce314b1b397c52ad6322722ae4cb8a37","changed":875},
        "w1280-dpr1.25-s2": {"v138Size":"928x106","kitSize":"928x106","v138Sha256":"516cbaa4ee26dc48af8a6eba2ba7f9301a29d51673c6d89500cbe6eca518c6c4","kitSha256":"e410b08db516bcdfcf402f9b68fb5a37098b927d01c9cd19475643f1b517c48b","changed":1583},
        "w1280-dpr1.5-s2": {"v138Size":"1113x128","kitSize":"1113x128","v138Sha256":"928737d7f00d5ff102ab307bd88874ec1c09cf77cb7149dd5206636a8bab75d2","kitSha256":"448dc24ee9e7301a2bc806f74b7456615433fa94c0aed13eff0792fa5f2e7b32","changed":6302},
        "w1280-dpr2-s2": {"v138Size":"1484x170","kitSize":"1484x170","v138Sha256":"cd797216a47a4972e00048c451bfcad90d79ccc1df88756b4a763d1fb68af5cd","kitSha256":"3caa734d4f0b9cefeec4dc1cae43da05f5ad78e54daaf424d1b65bc21f9e1456","changed":2567},
        "w1024-dpr1-s2": {"v138Size":"722x85","kitSize":"722x85","v138Sha256":"65b143fe1166459c7d38143ad305f32c5f0d7d77eb246e1c98b49263e881df53","kitSha256":"3ce01889b43b92962017854e05bc629efe8d7f1a233d3161709754bf6994ce28","changed":875},
        "w1024-dpr1.25-s2": {"v138Size":"903x106","kitSize":"903x106","v138Sha256":"c1422d1f0aaaef2dd727501182548f15cd45849c4d85d2d97628f740b3554b4a","kitSha256":"14182a5d49d7a1d1d939a95a69b243a790e8493e96068405c2cbfcdf3a16a53e","changed":1583},
        "w1024-dpr1.5-s2": {"v138Size":"1083x128","kitSize":"1083x128","v138Sha256":"1a50d56769b328189b61291007713ab78f17f21fa848f475fc18e531263c6c14","kitSha256":"dec033ed8583c82c1878186e876b1216b53971ede38240d226d02cbeff3b0438","changed":2073},
        "w1024-dpr2-s2": {"v138Size":"1444x170","kitSize":"1444x170","v138Sha256":"74ed8fd18d615c985f4c387bf6ec95ebefdfa885415963856bfbbdbf10250472","kitSha256":"2a27a82d9153e7cac6d28c3a6db773e3ed38a38450e896d91870e16e16e8dc2e","changed":3135},
        "w1600-dpr1-s2": {"v138Size":"742x85","kitSize":"742x85","v138Sha256":"ffebf037b8655d88c020b1212e8bffda8ea619d0b2fb08c90fb73567fb9aa69f","kitSha256":"c3539f175a8bbb73f12db30a1910a860ce314b1b397c52ad6322722ae4cb8a37","changed":875},
        "w1600-dpr1.25-s2": {"v138Size":"928x106","kitSize":"928x106","v138Sha256":"516cbaa4ee26dc48af8a6eba2ba7f9301a29d51673c6d89500cbe6eca518c6c4","kitSha256":"e410b08db516bcdfcf402f9b68fb5a37098b927d01c9cd19475643f1b517c48b","changed":1583},
        "w1600-dpr1.5-s2": {"v138Size":"1113x128","kitSize":"1113x128","v138Sha256":"bc75ad54f01d209aa7e3d75a90e5cfbc0a86c61b1ab629a3181aee123c5fb14f","kitSha256":"448dc24ee9e7301a2bc806f74b7456615433fa94c0aed13eff0792fa5f2e7b32","changed":6302},
        "w1600-dpr2-s2": {"v138Size":"1484x170","kitSize":"1484x170","v138Sha256":"cd797216a47a4972e00048c451bfcad90d79ccc1df88756b4a763d1fb68af5cd","kitSha256":"3caa734d4f0b9cefeec4dc1cae43da05f5ad78e54daaf424d1b65bc21f9e1456","changed":2567},
      },
    },
    {
      ruling: retryHeightRuling,
      state: "hover",
      scale: 2,
      pixels: {
        "w1440-dpr1-s2": {"v138Size":"742x85","kitSize":"742x85","v138Sha256":"ffebf037b8655d88c020b1212e8bffda8ea619d0b2fb08c90fb73567fb9aa69f","kitSha256":"c3539f175a8bbb73f12db30a1910a860ce314b1b397c52ad6322722ae4cb8a37","changed":875},
        "w1440-dpr1.25-s2": {"v138Size":"928x106","kitSize":"928x106","v138Sha256":"c158d59f91dfd21466a6dcdd89204da0758ee890b09758910a03b2a51261f34d","kitSha256":"a2ee045f0263a6b709e55dcb94f7ae0e74fc2cb0f2e3627c0249cccd2cb5a9d6","changed":1583},
        "w1440-dpr1.5-s2": {"v138Size":"1113x128","kitSize":"1113x128","v138Sha256":"bc75ad54f01d209aa7e3d75a90e5cfbc0a86c61b1ab629a3181aee123c5fb14f","kitSha256":"448dc24ee9e7301a2bc806f74b7456615433fa94c0aed13eff0792fa5f2e7b32","changed":6302},
        "w1440-dpr2-s2": {"v138Size":"1484x170","kitSize":"1484x170","v138Sha256":"cd797216a47a4972e00048c451bfcad90d79ccc1df88756b4a763d1fb68af5cd","kitSha256":"3caa734d4f0b9cefeec4dc1cae43da05f5ad78e54daaf424d1b65bc21f9e1456","changed":2567},
        "w1280-dpr1-s2": {"v138Size":"742x85","kitSize":"742x85","v138Sha256":"ffebf037b8655d88c020b1212e8bffda8ea619d0b2fb08c90fb73567fb9aa69f","kitSha256":"c3539f175a8bbb73f12db30a1910a860ce314b1b397c52ad6322722ae4cb8a37","changed":875},
        "w1280-dpr1.25-s2": {"v138Size":"928x106","kitSize":"928x106","v138Sha256":"516cbaa4ee26dc48af8a6eba2ba7f9301a29d51673c6d89500cbe6eca518c6c4","kitSha256":"e410b08db516bcdfcf402f9b68fb5a37098b927d01c9cd19475643f1b517c48b","changed":1583},
        "w1280-dpr1.5-s2": {"v138Size":"1113x128","kitSize":"1113x128","v138Sha256":"928737d7f00d5ff102ab307bd88874ec1c09cf77cb7149dd5206636a8bab75d2","kitSha256":"448dc24ee9e7301a2bc806f74b7456615433fa94c0aed13eff0792fa5f2e7b32","changed":6302},
        "w1280-dpr2-s2": {"v138Size":"1484x170","kitSize":"1484x170","v138Sha256":"cd797216a47a4972e00048c451bfcad90d79ccc1df88756b4a763d1fb68af5cd","kitSha256":"3caa734d4f0b9cefeec4dc1cae43da05f5ad78e54daaf424d1b65bc21f9e1456","changed":2567},
        "w1024-dpr1-s2": {"v138Size":"722x85","kitSize":"722x85","v138Sha256":"65b143fe1166459c7d38143ad305f32c5f0d7d77eb246e1c98b49263e881df53","kitSha256":"3ce01889b43b92962017854e05bc629efe8d7f1a233d3161709754bf6994ce28","changed":875},
        "w1024-dpr1.25-s2": {"v138Size":"903x106","kitSize":"903x106","v138Sha256":"c1422d1f0aaaef2dd727501182548f15cd45849c4d85d2d97628f740b3554b4a","kitSha256":"14182a5d49d7a1d1d939a95a69b243a790e8493e96068405c2cbfcdf3a16a53e","changed":1583},
        "w1024-dpr1.5-s2": {"v138Size":"1083x128","kitSize":"1083x128","v138Sha256":"1a50d56769b328189b61291007713ab78f17f21fa848f475fc18e531263c6c14","kitSha256":"dec033ed8583c82c1878186e876b1216b53971ede38240d226d02cbeff3b0438","changed":2073},
        "w1024-dpr2-s2": {"v138Size":"1444x170","kitSize":"1444x170","v138Sha256":"74ed8fd18d615c985f4c387bf6ec95ebefdfa885415963856bfbbdbf10250472","kitSha256":"2a27a82d9153e7cac6d28c3a6db773e3ed38a38450e896d91870e16e16e8dc2e","changed":3135},
        "w1600-dpr1-s2": {"v138Size":"742x85","kitSize":"742x85","v138Sha256":"ffebf037b8655d88c020b1212e8bffda8ea619d0b2fb08c90fb73567fb9aa69f","kitSha256":"c3539f175a8bbb73f12db30a1910a860ce314b1b397c52ad6322722ae4cb8a37","changed":875},
        "w1600-dpr1.25-s2": {"v138Size":"928x106","kitSize":"928x106","v138Sha256":"516cbaa4ee26dc48af8a6eba2ba7f9301a29d51673c6d89500cbe6eca518c6c4","kitSha256":"e410b08db516bcdfcf402f9b68fb5a37098b927d01c9cd19475643f1b517c48b","changed":1583},
        "w1600-dpr1.5-s2": {"v138Size":"1113x128","kitSize":"1113x128","v138Sha256":"bc75ad54f01d209aa7e3d75a90e5cfbc0a86c61b1ab629a3181aee123c5fb14f","kitSha256":"448dc24ee9e7301a2bc806f74b7456615433fa94c0aed13eff0792fa5f2e7b32","changed":6302},
        "w1600-dpr2-s2": {"v138Size":"1484x170","kitSize":"1484x170","v138Sha256":"cd797216a47a4972e00048c451bfcad90d79ccc1df88756b4a763d1fb68af5cd","kitSha256":"3caa734d4f0b9cefeec4dc1cae43da05f5ad78e54daaf424d1b65bc21f9e1456","changed":2567},
      },
    },
    {
      ruling: placementRuling,
      state: "rest",
      dpr: 2,
      scale: 0.8,
      pixels: {
        "w1440-dpr2-s0.8": {"v138Size":"1484x90","kitSize":"1484x90","v138Sha256":"9cff0a43f10a370ae7fea1e7ef3a7d9363e69683f9b14ae32583351afb55dafd","kitSha256":"2d024b67b4025d2c1aa80e0e12eed9d0818bc9768b8cda1186b73b41c685af67","changed":2},
        "w1280-dpr2-s0.8": {"v138Size":"1484x90","kitSize":"1484x90","v138Sha256":"9cff0a43f10a370ae7fea1e7ef3a7d9363e69683f9b14ae32583351afb55dafd","kitSha256":"2d024b67b4025d2c1aa80e0e12eed9d0818bc9768b8cda1186b73b41c685af67","changed":2},
        "w1024-dpr2-s0.8": {"v138Size":"1444x90","kitSize":"1444x90","v138Sha256":"81096dbb9e5f282029dcf2c160ce775f708a5061eef5ec77dc77386d3c96005c","kitSha256":"2b2cefd2fb5038a3d75eac807ff45bb38572325f06990b1cf8e3168c8cb225c1","changed":42},
        "w1600-dpr2-s0.8": {"v138Size":"1484x90","kitSize":"1484x90","v138Sha256":"9cff0a43f10a370ae7fea1e7ef3a7d9363e69683f9b14ae32583351afb55dafd","kitSha256":"2d024b67b4025d2c1aa80e0e12eed9d0818bc9768b8cda1186b73b41c685af67","changed":2},
      },
    },
    {
      ruling: placementRuling,
      state: "hover",
      dpr: 2,
      scale: 0.8,
      pixels: {
        "w1440-dpr2-s0.8": {"v138Size":"1484x90","kitSize":"1484x90","v138Sha256":"9cff0a43f10a370ae7fea1e7ef3a7d9363e69683f9b14ae32583351afb55dafd","kitSha256":"2d024b67b4025d2c1aa80e0e12eed9d0818bc9768b8cda1186b73b41c685af67","changed":2},
        "w1280-dpr2-s0.8": {"v138Size":"1484x90","kitSize":"1484x90","v138Sha256":"9cff0a43f10a370ae7fea1e7ef3a7d9363e69683f9b14ae32583351afb55dafd","kitSha256":"2d024b67b4025d2c1aa80e0e12eed9d0818bc9768b8cda1186b73b41c685af67","changed":2},
        "w1024-dpr2-s0.8": {"v138Size":"1444x90","kitSize":"1444x90","v138Sha256":"81096dbb9e5f282029dcf2c160ce775f708a5061eef5ec77dc77386d3c96005c","kitSha256":"2b2cefd2fb5038a3d75eac807ff45bb38572325f06990b1cf8e3168c8cb225c1","changed":42},
        "w1600-dpr2-s0.8": {"v138Size":"1484x90","kitSize":"1484x90","v138Sha256":"9cff0a43f10a370ae7fea1e7ef3a7d9363e69683f9b14ae32583351afb55dafd","kitSha256":"2d024b67b4025d2c1aa80e0e12eed9d0818bc9768b8cda1186b73b41c685af67","changed":2},
      },
    },
  ],
};
