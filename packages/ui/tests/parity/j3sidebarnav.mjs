// J3SidebarNav against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 11 (j3w1/theme#231): Active row; Hover (#0d0707 lift); Disabled (38%). Specimens are the real navs of
// the v1.38 j3sidebarnav page (#j3sidebarnav), in their own contexts (A15):
// - States card: the Active row list (Overview current) and the Disabled list (Overview disabled, Tasks current), each
//   in its .state-render cell, whose rules are layout only. The Hover card is a held copy (.state-render.hold-hover),
//   never compared: hover is driven by a real pointer on the Active row list's rows instead.
// - Examples: the Labels, Orders, Receipts list (#examples is not a docs-page container).
// - Usage: the list of groups (Usage.vue) inside .usage-spec > .side-usage, a docs-page cell of width max-content, so
//   the nav shrinks to its content (127 px at scale 1); the kit fixture shrinks it the same way and sets nothing else.
// Each state compares a nav or one of its rows as the root. Touch profiles do not hover (A25 F): a hover state there
// is reported as not reachable, never as a pass.
const active = "#states .state-unit:nth-child(1) > .state-render > nav.j3-side";
const disabled = "#states .state-unit:nth-child(3) > .state-render > nav.j3-side";
const usage = ".usage-spec .side-usage > nav.docnav";
// Ruling A31: 48 non-touch captures (4 widths x 4 DPRs x 3 scales); removal trigger: none: permanent.
const A31 = "v1.38 lifts a disabled row under the pointer; A31: a disabled row keeps its rest look (48 captures; removal trigger: none: permanent)";
// Ruling A26 (lead-approved msg_e2a48e9c7f87): 50 captures total (groups 16, groups-title-hover 14, groups-item-hover 20)
// where valuesEqual and rectsEqual are true and maxChannelDelta <= 3 on fractional-DPR scroll-container layers.
const A26 = count => `A26: equal values and rects, raster within 3 per channel (${count} captures; removal trigger: P5 or later scroll-container fractional-DPR raster fix)`;
// Ruling A36(b): 2 captures (groups-title-hover at DPR 1.5 scale 2, w1440 and w1280, maxChannelDelta 162): hover fill
// edge rows 1 device px apart plus folder/caret edges, text identical.
const A36B = "A36(b): hover fill edge rows 1 device px apart plus folder/caret edges, text identical (2 captures; removal trigger: P5 or later scroll-container fractional-DPR raster fix)";
// Ruling A36(c) / A32: 20 captures total (groups 10: 9 delta-4 + 1 delta-17 at w1280 DPR 1.5 s0.8; groups-title-hover
// 10: delta-4): folder/caret glyph edges only under A32's round-mark edge exception as extended by A36.
const A36C = detail => `A36(c) / A32: folder/caret glyph edges only (${detail}; removal trigger: P5 or later scroll-container fractional-DPR raster fix)`;
// Ruling A36(a) / A54: examples at DPR 1.5 scale 2 (w1440, w1280, w1024; 5,324 of 37,224 px changed, maxChannelDelta 233;
// 3 captures). The kit's image is v1.38's moved exactly one device pixel down: shifting it back gives 0 changed pixels
// (a4's shift proof, /home/j3w1/evidence/theme/c2-07-sidebar-nav/a4/report.md). P5 cannot assert a shifted compare yet,
// so A54 allows interim exact pins until it can (issue #354).
const A36A = "A36(a) / A54: the kit image is v1.38's shifted one device px down, 0 changed pixels when shifted back (a4 shift proof); interim exact pins (3 captures; removal trigger: P5 shift-compare assertion, issue #354)";

export default {
  id: "j3sidebarnav",
  route: "/components/j3sidebarnav/",
  v138: { hash: "j3sidebarnav" },
  kit: {
    fixture: "/tests/browser/parity-sidebar-nav.ts",
    component: "J3SidebarNav",
  },
  parts: { root: ":scope" },
  states: {
    "active-row": { inventory: "Active row", drive: "rest", v138: active, kit: "#ps-active" },
    "active-row-current": { inventory: "Active row (the current row)", drive: "rest", v138: `${active} > button:nth-child(1)`, kit: "#ps-active > button:nth-child(1)" },
    hover: { inventory: "Hover (#0d0707 lift)", drive: "hover", v138: `${active} > button:nth-child(2)`, kit: "#ps-active > button:nth-child(2)" },
    "hover-current": { inventory: "Hover (#0d0707 lift), the current row", drive: "hover", v138: `${active} > button:nth-child(1)`, kit: "#ps-active > button:nth-child(1)" },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: disabled, kit: "#ps-disabled" },
    "disabled-row": { inventory: "Disabled (38%), the row", drive: "rest", v138: `${disabled} > button:nth-child(1)`, kit: "#ps-disabled > button:nth-child(1)" },
    "disabled-row-hover": { inventory: "Disabled (38%), under the pointer", drive: "hover", v138: `${disabled} > button:nth-child(1)`, kit: "#ps-disabled > button:nth-child(1)" },
    examples: { inventory: "Active row (Examples)", drive: "rest", v138: "#examples nav.j3-side", kit: "#ps-examples" },
    groups: { inventory: "Active row (groups)", drive: "rest", v138: usage, kit: "#ps-groups" },
    "groups-title-hover": { inventory: "Hover (#0d0707 lift), a group title", drive: "hover", v138: `${usage} > .navgroup:nth-child(1) > .group-title`, kit: "#ps-groups > .j3-sidebar-nav-group:nth-child(1) > .j3-sidebar-nav-title" },
    "groups-item-hover": { inventory: "Hover (#0d0707 lift), a grouped item", drive: "hover", v138: `${usage} > .navgroup:nth-child(1) > .group-rows > button:nth-of-type(2)`, kit: "#ps-groups > .j3-sidebar-nav-group:nth-child(1) > .j3-sidebar-nav-rows > button:nth-of-type(2)" },
  },
  // A31: v1.38's .j3-side > :is(a, button):hover lifts a disabled flat row under the pointer (a mockup leak); the kit
  // keeps its rest look. Exact capture count: 48 non-touch captures (touch has no hover). Removal trigger: none: permanent.
  allow: [
    ...["color", "border-top-color", "border-right-color", "border-bottom-color", "border-left-color"].map(property => (
      { ruling: A31, state: "disabled-row-hover", part: "root", property, v138: "rgb(244, 238, 238)", kit: "rgb(233, 148, 153)" })),
    { ruling: A31, state: "disabled-row-hover", part: "root", property: "background-color", v138: "rgb(13, 7, 7)", kit: "rgba(0, 0, 0, 0)" },
    {
      ruling: A31,
      state: "disabled-row-hover",
      touch: false,
      pixels: {
        "w1440-dpr1-s0.8": { v138Size: "174x32", kitSize: "174x32", kitSha256: "c343af01c0e862f3ba41615223218ddd3251377a28c3ee79d5e87cebe1c3db49", changed: 3984 },
        "w1440-dpr1-s1": { v138Size: "174x32", kitSize: "174x32", kitSha256: "02805d6fad7417ff239ee754092191a21127bf1eea6031cffa59a29de04e2e1d", changed: 3984 },
        "w1440-dpr1-s2": { v138Size: "174x32", kitSize: "174x32", kitSha256: "e69830e2c6952ee7798081851f0faf06c10b8ddc0e4d0844d3b1954daf5175e2", changed: 3984 },
        "w1440-dpr1.25-s0.8": { v138Size: "218x40", kitSize: "218x40", kitSha256: "7762b5949a46614d0ba57a9771dd798835650a96d1d3e259c33b8d58ad5b39ef", changed: 6240 },
        "w1440-dpr1.25-s1": { v138Size: "218x40", kitSize: "218x40", kitSha256: "bd1d25ba5c4ab1ff440c1cff632938810a63854b49bb484354708d86c425216b", changed: 6240 },
        "w1440-dpr1.25-s2": { v138Size: "218x40", kitSize: "218x40", kitSha256: "b7ee609f0d6dc8b9e6cf71187b5265652f0a6c2a9a4a0b1431ff85385b8d108a", changed: 6240 },
        "w1440-dpr1.5-s0.8": { v138Size: "261x48", kitSize: "261x48", kitSha256: "d5f3c31f4ab989987d564d9422a40a04464fc29c3bd5d64586ba79ae813e88af", changed: 8964 },
        "w1440-dpr1.5-s1": { v138Size: "261x48", kitSize: "261x48", kitSha256: "dbf9fe1249809707d92525bf69d6e054264dd65927976e5014c7fffc2493d868", changed: 8964 },
        "w1440-dpr1.5-s2": { v138Size: "261x48", kitSize: "261x48", kitSha256: "e0d21016e1a0bc5cd8cd27ebc791100a869c87122609a1b4343458bdf398d36d", changed: 9213 },
        "w1440-dpr2-s0.8": { v138Size: "348x64", kitSize: "348x64", kitSha256: "fb1c87bd194bfecbdafbc2653c9706bf13d54229be96b083936f8ff3b07b6b1d", changed: 15936 },
        "w1440-dpr2-s1": { v138Size: "348x64", kitSize: "348x64", kitSha256: "5c090b19660811b343fb144c19e9c068498422e89f5411123ab3cdfb565a2727", changed: 15936 },
        "w1440-dpr2-s2": { v138Size: "348x64", kitSize: "348x64", kitSha256: "c42399bcbd37f2c5b71c7f293018c72c43d35035536734faaeb1fb47e7bf5a6a", changed: 15936 },
        "w1280-dpr1-s0.8": { v138Size: "174x32", kitSize: "174x32", kitSha256: "c343af01c0e862f3ba41615223218ddd3251377a28c3ee79d5e87cebe1c3db49", changed: 3984 },
        "w1280-dpr1-s1": { v138Size: "174x32", kitSize: "174x32", kitSha256: "02805d6fad7417ff239ee754092191a21127bf1eea6031cffa59a29de04e2e1d", changed: 3984 },
        "w1280-dpr1-s2": { v138Size: "174x32", kitSize: "174x32", kitSha256: "e69830e2c6952ee7798081851f0faf06c10b8ddc0e4d0844d3b1954daf5175e2", changed: 3984 },
        "w1280-dpr1.25-s0.8": { v138Size: "218x40", kitSize: "218x40", kitSha256: "7762b5949a46614d0ba57a9771dd798835650a96d1d3e259c33b8d58ad5b39ef", changed: 6240 },
        "w1280-dpr1.25-s1": { v138Size: "218x40", kitSize: "218x40", kitSha256: "bd1d25ba5c4ab1ff440c1cff632938810a63854b49bb484354708d86c425216b", changed: 6240 },
        "w1280-dpr1.25-s2": { v138Size: "218x40", kitSize: "218x40", kitSha256: "b7ee609f0d6dc8b9e6cf71187b5265652f0a6c2a9a4a0b1431ff85385b8d108a", changed: 6240 },
        "w1280-dpr1.5-s0.8": { v138Size: "261x48", kitSize: "261x48", kitSha256: "d5f3c31f4ab989987d564d9422a40a04464fc29c3bd5d64586ba79ae813e88af", changed: 8964 },
        "w1280-dpr1.5-s1": { v138Size: "261x48", kitSize: "261x48", kitSha256: "dbf9fe1249809707d92525bf69d6e054264dd65927976e5014c7fffc2493d868", changed: 8964 },
        "w1280-dpr1.5-s2": { v138Size: "261x48", kitSize: "261x48", kitSha256: "e0d21016e1a0bc5cd8cd27ebc791100a869c87122609a1b4343458bdf398d36d", changed: 9213 },
        "w1280-dpr2-s0.8": { v138Size: "348x64", kitSize: "348x64", kitSha256: "fb1c87bd194bfecbdafbc2653c9706bf13d54229be96b083936f8ff3b07b6b1d", changed: 15936 },
        "w1280-dpr2-s1": { v138Size: "348x64", kitSize: "348x64", kitSha256: "5c090b19660811b343fb144c19e9c068498422e89f5411123ab3cdfb565a2727", changed: 15936 },
        "w1280-dpr2-s2": { v138Size: "348x64", kitSize: "348x64", kitSha256: "c42399bcbd37f2c5b71c7f293018c72c43d35035536734faaeb1fb47e7bf5a6a", changed: 15936 },
        "w1024-dpr1-s0.8": { v138Size: "174x32", kitSize: "174x32", kitSha256: "c343af01c0e862f3ba41615223218ddd3251377a28c3ee79d5e87cebe1c3db49", changed: 3984 },
        "w1024-dpr1-s1": { v138Size: "174x32", kitSize: "174x32", kitSha256: "02805d6fad7417ff239ee754092191a21127bf1eea6031cffa59a29de04e2e1d", changed: 3984 },
        "w1024-dpr1-s2": { v138Size: "174x32", kitSize: "174x32", kitSha256: "e69830e2c6952ee7798081851f0faf06c10b8ddc0e4d0844d3b1954daf5175e2", changed: 3984 },
        "w1024-dpr1.25-s0.8": { v138Size: "218x40", kitSize: "218x40", kitSha256: "7762b5949a46614d0ba57a9771dd798835650a96d1d3e259c33b8d58ad5b39ef", changed: 6240 },
        "w1024-dpr1.25-s1": { v138Size: "218x40", kitSize: "218x40", kitSha256: "bd1d25ba5c4ab1ff440c1cff632938810a63854b49bb484354708d86c425216b", changed: 6240 },
        "w1024-dpr1.25-s2": { v138Size: "218x40", kitSize: "218x40", kitSha256: "b7ee609f0d6dc8b9e6cf71187b5265652f0a6c2a9a4a0b1431ff85385b8d108a", changed: 6240 },
        "w1024-dpr1.5-s0.8": { v138Size: "261x48", kitSize: "261x48", kitSha256: "d5f3c31f4ab989987d564d9422a40a04464fc29c3bd5d64586ba79ae813e88af", changed: 8964 },
        "w1024-dpr1.5-s1": { v138Size: "261x48", kitSize: "261x48", kitSha256: "dbf9fe1249809707d92525bf69d6e054264dd65927976e5014c7fffc2493d868", changed: 8964 },
        "w1024-dpr1.5-s2": { v138Size: "261x48", kitSize: "261x48", kitSha256: "e0d21016e1a0bc5cd8cd27ebc791100a869c87122609a1b4343458bdf398d36d", changed: 9183 },
        "w1024-dpr2-s0.8": { v138Size: "348x64", kitSize: "348x64", kitSha256: "50880514067a834d3ebfafd14c36be718e3a75fdeefd5ecb084b5ddc87322b5e", changed: 15936 },
        "w1024-dpr2-s1": { v138Size: "348x64", kitSize: "348x64", kitSha256: "510a13d0aa9eb3c349a7e7a3d87453e6bb25bff4727be5fb1bad085865aca2a3", changed: 15936 },
        "w1024-dpr2-s2": { v138Size: "348x64", kitSize: "348x64", kitSha256: "0af4607c197984ce6c9eda55bac4d39d419e0c8b131910aa1bf4c57316b5d4df", changed: 15936 },
        "w412-dpr1-s0.8": { v138Size: "174x32", kitSize: "174x32", kitSha256: "c343af01c0e862f3ba41615223218ddd3251377a28c3ee79d5e87cebe1c3db49", changed: 3984 },
        "w412-dpr1-s1": { v138Size: "174x32", kitSize: "174x32", kitSha256: "02805d6fad7417ff239ee754092191a21127bf1eea6031cffa59a29de04e2e1d", changed: 3984 },
        "w412-dpr1-s2": { v138Size: "174x32", kitSize: "174x32", kitSha256: "e69830e2c6952ee7798081851f0faf06c10b8ddc0e4d0844d3b1954daf5175e2", changed: 3984 },
        "w412-dpr1.25-s0.8": { v138Size: "218x40", kitSize: "218x40", kitSha256: "7762b5949a46614d0ba57a9771dd798835650a96d1d3e259c33b8d58ad5b39ef", changed: 6240 },
        "w412-dpr1.25-s1": { v138Size: "218x40", kitSize: "218x40", kitSha256: "bd1d25ba5c4ab1ff440c1cff632938810a63854b49bb484354708d86c425216b", changed: 6240 },
        "w412-dpr1.25-s2": { v138Size: "218x40", kitSize: "218x40", kitSha256: "b7ee609f0d6dc8b9e6cf71187b5265652f0a6c2a9a4a0b1431ff85385b8d108a", changed: 6240 },
        "w412-dpr1.5-s0.8": { v138Size: "261x48", kitSize: "261x48", kitSha256: "d5f3c31f4ab989987d564d9422a40a04464fc29c3bd5d64586ba79ae813e88af", changed: 8964 },
        "w412-dpr1.5-s1": { v138Size: "261x48", kitSize: "261x48", kitSha256: "dbf9fe1249809707d92525bf69d6e054264dd65927976e5014c7fffc2493d868", changed: 8964 },
        "w412-dpr1.5-s2": { v138Size: "261x48", kitSize: "261x48", kitSha256: "ec8a05326749da895293b199aced41ec5f7473ee49ac2b512cba71f71fbc26f0", changed: 8964 },
        "w412-dpr2-s0.8": { v138Size: "348x64", kitSize: "348x64", kitSha256: "29664dbd5016cca538ab88059591edbbb0e258d2df77ba5fca8637c37cfb4682", changed: 15936 },
        "w412-dpr2-s1": { v138Size: "348x64", kitSize: "348x64", kitSha256: "78935d53027c121a784f4ff0ff61a9ebb1dd75d4dd0319e9a683b71902e30bb1", changed: 15936 },
        "w412-dpr2-s2": { v138Size: "348x64", kitSize: "348x64", kitSha256: "77238efb9f1d1cfe75e2c1c15209952f6a1e108d59493f603e6d56e95063def8", changed: 15936 },
      },
    },
    // A26: groups (16 captures; valuesEqual and rectsEqual true, maxChannelDelta <= 3).
    {
      ruling: A26(16),
      state: "groups",
      pixels: {
        "w1440-dpr1.25-s0.8": { v138Size: "158x249", kitSize: "158x249", v138Sha256: "dacfaa564857f083f395f0436c908f6cc47a6cb1e1a0af3b2246e4b817557208", kitSha256: "0077acef02c0c18e71f8363413b01d8946e8f5ba357886ea0601f6e76cf880e2", changed: 62, maxChannelDelta: 3 },
        "w1440-dpr1.25-s1": { v138Size: "169x253", kitSize: "169x253", v138Sha256: "fc720b30b98cc8522ad3ae3c0262c7ca9e5e9db861bea4a06c998750058599e5", kitSha256: "1f27c1de5d443c4307450f091f6e96e3c19ae707b9d36bbf6c40c31503338d2a", changed: 62, maxChannelDelta: 2 },
        "w1440-dpr1.25-s2": { v138Size: "248x295", kitSize: "248x295", v138Sha256: "e209e5b27bdb01ab943295ea94486f27de4a6e9bf7efaa3e335ed75354d98a25", kitSha256: "e0989ba46f7b022c37b1da46c38a94068cafc2448515baa45291313f88be71dc", changed: 40, maxChannelDelta: 3 },
        "w1280-dpr1.25-s0.8": { v138Size: "158x249", kitSize: "158x249", v138Sha256: "4e03177f23a3461ad51b88bcedb74b0e0fddf7e97c50656bb1f8c94f960d45d7", kitSha256: "0dee1a80535b7abce7dbc6aa7de648d18dd09126aa8a2e26b6640a2edaec0d00", changed: 60, maxChannelDelta: 3 },
        "w1280-dpr1.25-s1": { v138Size: "169x253", kitSize: "169x253", v138Sha256: "0718794074a2db62f92bd997132ac2b5940d373daa22893d43e5f4fc8b9251f0", kitSha256: "c5830a810d5b7c1ac491a7aa65e6c2363644bb690817fddadd20ace676afd8a7", changed: 60, maxChannelDelta: 2 },
        "w1280-dpr1.25-s2": { v138Size: "248x295", kitSize: "248x295", v138Sha256: "cc7adc2fc901c855b1e3a1d1ee465873a1eb6688adab729193adb8b4480eb6b4", kitSha256: "f6cd95c046b18327f41c68bff0f4a967f6073eab2c1d401df4b2c8a49c3f6a91", changed: 40, maxChannelDelta: 3 },
        "w1024-dpr1.25-s0.8": { v138Size: "158x249", kitSize: "158x249", v138Sha256: "4e03177f23a3461ad51b88bcedb74b0e0fddf7e97c50656bb1f8c94f960d45d7", kitSha256: "0dee1a80535b7abce7dbc6aa7de648d18dd09126aa8a2e26b6640a2edaec0d00", changed: 60, maxChannelDelta: 3 },
        "w1024-dpr1.25-s1": { v138Size: "169x253", kitSize: "169x253", v138Sha256: "0718794074a2db62f92bd997132ac2b5940d373daa22893d43e5f4fc8b9251f0", kitSha256: "c5830a810d5b7c1ac491a7aa65e6c2363644bb690817fddadd20ace676afd8a7", changed: 60, maxChannelDelta: 2 },
        "w1024-dpr1.25-s2": { v138Size: "248x295", kitSize: "248x295", v138Sha256: "cc7adc2fc901c855b1e3a1d1ee465873a1eb6688adab729193adb8b4480eb6b4", kitSha256: "f6cd95c046b18327f41c68bff0f4a967f6073eab2c1d401df4b2c8a49c3f6a91", changed: 40, maxChannelDelta: 3 },
        "w412-dpr1.25-s0.8": { v138Size: "158x249", kitSize: "158x249", v138Sha256: "4e03177f23a3461ad51b88bcedb74b0e0fddf7e97c50656bb1f8c94f960d45d7", kitSha256: "0dee1a80535b7abce7dbc6aa7de648d18dd09126aa8a2e26b6640a2edaec0d00", changed: 60, maxChannelDelta: 3 },
        "w412-dpr1.25-s1": { v138Size: "169x253", kitSize: "169x253", v138Sha256: "0718794074a2db62f92bd997132ac2b5940d373daa22893d43e5f4fc8b9251f0", kitSha256: "c5830a810d5b7c1ac491a7aa65e6c2363644bb690817fddadd20ace676afd8a7", changed: 60, maxChannelDelta: 2 },
        "w412-dpr1.25-s2": { v138Size: "248x295", kitSize: "248x295", v138Sha256: "987a18ef7c94002a4bfbcef2ec14670876e5adcb6eebea5dce4a5e65df9b4b1c", kitSha256: "0a84f0b0085c26abebacf0ac47265f7a4de893897805a2f9b49e03192075a395", changed: 40, maxChannelDelta: 3 },
        "w412-touch-dpr1.25-s0.8": { v138Size: "158x249", kitSize: "158x249", v138Sha256: "4e03177f23a3461ad51b88bcedb74b0e0fddf7e97c50656bb1f8c94f960d45d7", kitSha256: "0dee1a80535b7abce7dbc6aa7de648d18dd09126aa8a2e26b6640a2edaec0d00", changed: 60, maxChannelDelta: 3 },
        "w412-touch-dpr1.25-s1": { v138Size: "169x253", kitSize: "169x253", v138Sha256: "0718794074a2db62f92bd997132ac2b5940d373daa22893d43e5f4fc8b9251f0", kitSha256: "c5830a810d5b7c1ac491a7aa65e6c2363644bb690817fddadd20ace676afd8a7", changed: 60, maxChannelDelta: 2 },
        "w412-touch-dpr1.25-s2": { v138Size: "248x295", kitSize: "248x295", v138Sha256: "987a18ef7c94002a4bfbcef2ec14670876e5adcb6eebea5dce4a5e65df9b4b1c", kitSha256: "0a84f0b0085c26abebacf0ac47265f7a4de893897805a2f9b49e03192075a395", changed: 40, maxChannelDelta: 3 },
        "w412-touch-dpr2-s0.8": { v138Size: "252x398", kitSize: "252x398", v138Sha256: "b6fee5aa220769e551bc7f4f723eda135428a39ca6548c8c7acc6e408b4744d6", kitSha256: "0d07fe9a890306384f7ab306e1e659b8d9743ec0b57ea9f9c77c0f5f2dd7f6da", changed: 1, maxChannelDelta: 3 },
      },
    },
    // A26: groups-title-hover (14 captures; valuesEqual and rectsEqual true, maxChannelDelta <= 3).
    {
      ruling: A26(14),
      state: "groups-title-hover",
      dpr: 1.25,
      pixels: {
        "w1440-dpr1.25-s0.8": { v138Size: "158x45", kitSize: "158x45", v138Sha256: "09486b582ef558ef7ad354810245037b268ba441e6f1b27cae02b0a1978f9264", kitSha256: "43ec517555b649a2df4aca39b9b46eda8c38eec0a2953cb03273785a302f743a", changed: 61, maxChannelDelta: 3 },
        "w1440-dpr1.25-s1": { v138Size: "169x45", kitSize: "169x45", v138Sha256: "f144c18ab4f5f3b729b3add4c808297fa089556cec3d303d0e69b0731f74a482", kitSha256: "8df0b4c9919dff4f7ecb0c07e1afda3dda77e215fa5ca695b43fd0f67ca4aad5", changed: 61, maxChannelDelta: 2 },
        "w1440-dpr1.25-s2": { v138Size: "248x50", kitSize: "248x50", v138Sha256: "56171c39c6b33332336dff7bed9e3eb4534bbdb1286b1cf86e7888a0123d2e32", kitSha256: "b277b02d3e86b434e3d9fe6ec6f4a61cd5d7136673bc73a79a953bfbf92b82be", changed: 40, maxChannelDelta: 3 },
        "w1280-dpr1.25-s0.8": { v138Size: "158x45", kitSize: "158x45", v138Sha256: "163fe5a062f4b6904ef9f8405ca634a2841f605e53b53934f370b00dcd0976c2", kitSha256: "6825def1a8a35cbac4a444f2de3c439ad4dc8a480bc3647fa83faec91dba6b03", changed: 59, maxChannelDelta: 3 },
        "w1280-dpr1.25-s1": { v138Size: "169x45", kitSize: "169x45", v138Sha256: "b7c939b637372edceb73f675a580281ba4e6c3c6dce5cbedac88069b86bbdffb", kitSha256: "de049ff3b8bf8b2d1655fb4383fae3c767d3616ec1b95631e35f567104f9c028", changed: 59, maxChannelDelta: 2 },
        "w1280-dpr1.25-s2": { v138Size: "248x50", kitSize: "248x50", v138Sha256: "ed180e46b40f72d7690a6a7eb679a17c62942e32a0be46bf9e6de12714b1f4b0", kitSha256: "8a641bccd60ee1d5abeb11399ef82538723a5b8bdf7a6daeb546b7ae741fbc6d", changed: 40, maxChannelDelta: 3 },
        "w1024-dpr1.25-s0.8": { v138Size: "158x45", kitSize: "158x45", v138Sha256: "163fe5a062f4b6904ef9f8405ca634a2841f605e53b53934f370b00dcd0976c2", kitSha256: "6825def1a8a35cbac4a444f2de3c439ad4dc8a480bc3647fa83faec91dba6b03", changed: 59, maxChannelDelta: 3 },
        "w1024-dpr1.25-s1": { v138Size: "169x45", kitSize: "169x45", v138Sha256: "b7c939b637372edceb73f675a580281ba4e6c3c6dce5cbedac88069b86bbdffb", kitSha256: "de049ff3b8bf8b2d1655fb4383fae3c767d3616ec1b95631e35f567104f9c028", changed: 59, maxChannelDelta: 2 },
        "w1024-dpr1.25-s2": { v138Size: "248x50", kitSize: "248x50", v138Sha256: "ed180e46b40f72d7690a6a7eb679a17c62942e32a0be46bf9e6de12714b1f4b0", kitSha256: "8a641bccd60ee1d5abeb11399ef82538723a5b8bdf7a6daeb546b7ae741fbc6d", changed: 40, maxChannelDelta: 3 },
        "w412-dpr1.25-s0.8": { v138Size: "158x45", kitSize: "158x45", v138Sha256: "163fe5a062f4b6904ef9f8405ca634a2841f605e53b53934f370b00dcd0976c2", kitSha256: "6825def1a8a35cbac4a444f2de3c439ad4dc8a480bc3647fa83faec91dba6b03", changed: 59, maxChannelDelta: 3 },
        "w412-dpr1.25-s1": { v138Size: "169x45", kitSize: "169x45", v138Sha256: "b7c939b637372edceb73f675a580281ba4e6c3c6dce5cbedac88069b86bbdffb", kitSha256: "de049ff3b8bf8b2d1655fb4383fae3c767d3616ec1b95631e35f567104f9c028", changed: 59, maxChannelDelta: 2 },
        "w412-dpr1.25-s2": { v138Size: "248x50", kitSize: "248x50", v138Sha256: "ed180e46b40f72d7690a6a7eb679a17c62942e32a0be46bf9e6de12714b1f4b0", kitSha256: "8a641bccd60ee1d5abeb11399ef82538723a5b8bdf7a6daeb546b7ae741fbc6d", changed: 40, maxChannelDelta: 3 },
        "w412-touch-dpr1.25-s0.8": { v138Size: "158x45", kitSize: "158x45", v138Sha256: "552da954f7f6a72f78a95392199947ee4fe355bb0b2ff578219777c57eead7ca", kitSha256: "610d4f636267500d26e84ef34497f2e32e1727d038e96a173ca8f47576f78c74", changed: 24, maxChannelDelta: 1 },
        "w412-touch-dpr1.25-s1": { v138Size: "169x45", kitSize: "169x45", v138Sha256: "759dde026baff1e03cf642eb5fd1d126d42b6347e72ed7dade2053e5b691db23", kitSha256: "01cd592925072746631b9a81f93f535fee0ada6828158cb1b84aa7bb1c8e9399", changed: 24, maxChannelDelta: 1 },
      },
    },
    // A26: groups-item-hover (20 captures; valuesEqual and rectsEqual true, maxChannelDelta <= 3).
    {
      ruling: A26(20),
      state: "groups-item-hover",
      pixels: {
        "w1440-dpr1.25-s0.8": { v138Size: "158x45", kitSize: "158x45", v138Sha256: "05755d70839e1dd32476923735ca742c86e77c182f57bee2801fae9e80f16668", kitSha256: "743f840bccbde7903601a3c5d3cd5040d6f3396f35c5b8f0b78461789ba58950", changed: 40, maxChannelDelta: 3 },
        "w1440-dpr1.25-s1": { v138Size: "169x45", kitSize: "169x45", v138Sha256: "9215f230cea86d1fb5447093ccc58d7a1b6f06c2029b96aa4e7e3cf684a53e1d", kitSha256: "057b49989f500718b190431a3ffa152c28193b320f5dfa1f0410b89a0a59bf73", changed: 40, maxChannelDelta: 2 },
        "w1440-dpr1.25-s2": { v138Size: "248x50", kitSize: "248x50", v138Sha256: "7e41a6ed459bb3db444589c28a99ac37d0d397fb6413f8c21bf6661f6acfe946", kitSha256: "e9a2cbce3ce0679e2495d1dacfe1c0a21b9bf5bc5890b83bc74f2e441f653dbe", changed: 45, maxChannelDelta: 3 },
        "w1440-dpr1.5-s1": { v138Size: "203x54", kitSize: "203x54", v138Sha256: "7ecbad6eeb1ed0c06767ed999d74fbd68f96b4610370bdcf55d12a28d8ad5db9", kitSha256: "065b317e5f4b1a81f49c03b4f83b01d5a13d1ca3f8f54fe3e5e4cc21aa3b9be6", changed: 48, maxChannelDelta: 3 },
        "w1280-dpr1.25-s0.8": { v138Size: "158x45", kitSize: "158x45", v138Sha256: "05755d70839e1dd32476923735ca742c86e77c182f57bee2801fae9e80f16668", kitSha256: "743f840bccbde7903601a3c5d3cd5040d6f3396f35c5b8f0b78461789ba58950", changed: 40, maxChannelDelta: 3 },
        "w1280-dpr1.25-s1": { v138Size: "169x45", kitSize: "169x45", v138Sha256: "9215f230cea86d1fb5447093ccc58d7a1b6f06c2029b96aa4e7e3cf684a53e1d", kitSha256: "057b49989f500718b190431a3ffa152c28193b320f5dfa1f0410b89a0a59bf73", changed: 40, maxChannelDelta: 2 },
        "w1280-dpr1.25-s2": { v138Size: "248x50", kitSize: "248x50", v138Sha256: "7e41a6ed459bb3db444589c28a99ac37d0d397fb6413f8c21bf6661f6acfe946", kitSha256: "e9a2cbce3ce0679e2495d1dacfe1c0a21b9bf5bc5890b83bc74f2e441f653dbe", changed: 45, maxChannelDelta: 3 },
        "w1280-dpr1.5-s1": { v138Size: "203x54", kitSize: "203x54", v138Sha256: "7ecbad6eeb1ed0c06767ed999d74fbd68f96b4610370bdcf55d12a28d8ad5db9", kitSha256: "065b317e5f4b1a81f49c03b4f83b01d5a13d1ca3f8f54fe3e5e4cc21aa3b9be6", changed: 48, maxChannelDelta: 3 },
        "w1024-dpr1.25-s0.8": { v138Size: "158x45", kitSize: "158x45", v138Sha256: "05755d70839e1dd32476923735ca742c86e77c182f57bee2801fae9e80f16668", kitSha256: "743f840bccbde7903601a3c5d3cd5040d6f3396f35c5b8f0b78461789ba58950", changed: 40, maxChannelDelta: 3 },
        "w1024-dpr1.25-s1": { v138Size: "169x45", kitSize: "169x45", v138Sha256: "9215f230cea86d1fb5447093ccc58d7a1b6f06c2029b96aa4e7e3cf684a53e1d", kitSha256: "057b49989f500718b190431a3ffa152c28193b320f5dfa1f0410b89a0a59bf73", changed: 40, maxChannelDelta: 2 },
        "w1024-dpr1.25-s2": { v138Size: "248x50", kitSize: "248x50", v138Sha256: "7e41a6ed459bb3db444589c28a99ac37d0d397fb6413f8c21bf6661f6acfe946", kitSha256: "e9a2cbce3ce0679e2495d1dacfe1c0a21b9bf5bc5890b83bc74f2e441f653dbe", changed: 45, maxChannelDelta: 3 },
        "w1024-dpr1.5-s1": { v138Size: "203x54", kitSize: "203x54", v138Sha256: "7ecbad6eeb1ed0c06767ed999d74fbd68f96b4610370bdcf55d12a28d8ad5db9", kitSha256: "065b317e5f4b1a81f49c03b4f83b01d5a13d1ca3f8f54fe3e5e4cc21aa3b9be6", changed: 48, maxChannelDelta: 3 },
        "w412-dpr1.25-s0.8": { v138Size: "158x45", kitSize: "158x45", v138Sha256: "05755d70839e1dd32476923735ca742c86e77c182f57bee2801fae9e80f16668", kitSha256: "743f840bccbde7903601a3c5d3cd5040d6f3396f35c5b8f0b78461789ba58950", changed: 40, maxChannelDelta: 3 },
        "w412-dpr1.25-s1": { v138Size: "169x45", kitSize: "169x45", v138Sha256: "9215f230cea86d1fb5447093ccc58d7a1b6f06c2029b96aa4e7e3cf684a53e1d", kitSha256: "057b49989f500718b190431a3ffa152c28193b320f5dfa1f0410b89a0a59bf73", changed: 40, maxChannelDelta: 2 },
        "w412-dpr1.25-s2": { v138Size: "248x50", kitSize: "248x50", v138Sha256: "7e41a6ed459bb3db444589c28a99ac37d0d397fb6413f8c21bf6661f6acfe946", kitSha256: "e9a2cbce3ce0679e2495d1dacfe1c0a21b9bf5bc5890b83bc74f2e441f653dbe", changed: 45, maxChannelDelta: 3 },
        "w412-dpr1.5-s1": { v138Size: "203x54", kitSize: "203x54", v138Sha256: "7ecbad6eeb1ed0c06767ed999d74fbd68f96b4610370bdcf55d12a28d8ad5db9", kitSha256: "065b317e5f4b1a81f49c03b4f83b01d5a13d1ca3f8f54fe3e5e4cc21aa3b9be6", changed: 48, maxChannelDelta: 3 },
        "w412-touch-dpr1.25-s0.8": { v138Size: "158x45", kitSize: "158x45", v138Sha256: "1d30d5b4ce6d544dad7dbeff2ab80ef564d4e26e69150640728ae6441edac09b", kitSha256: "fe2bbf77ac605ebff51936896427cf8a4f195ee8c880fb13ff801443d4b7215e", changed: 5, maxChannelDelta: 3 },
        "w412-touch-dpr1.25-s1": { v138Size: "169x45", kitSize: "169x45", v138Sha256: "b097b175bff9f16c25bd8aeb61f7723a7d7e74fbed5e63ced08b9cd3caf32dc6", kitSha256: "a23a1ee5c6077ea31645b865d8790a215a3b72d511dc0bb8df618d4bb15878b7", changed: 5, maxChannelDelta: 2 },
        "w412-touch-dpr1.25-s2": { v138Size: "248x50", kitSize: "248x50", v138Sha256: "3d43feaa9570645b91194a2ce26da67dd37a33a1c9f83222d59446719e397377", kitSha256: "af4aee313496640b3f9524d569feae08beb5eaf0d6e117eeeb3e72c312c59072", changed: 5, maxChannelDelta: 3 },
        "w412-touch-dpr1.5-s1": { v138Size: "203x54", kitSize: "203x54", v138Sha256: "8bf854982fe8750e01b35822434cb7297e4e93299e8c779f73525166407d041b", kitSha256: "667e0c8b86cf401fdfc4be3c16f63af271674bf0e9d06df83d179ac1d6a87975", changed: 6, maxChannelDelta: 3 },
      },
    },
    // A36(a) / A54: examples at DPR 1.5 scale 2 (w1440, w1280, w1024; 3 captures; 5,324 changed, maxChannelDelta 233).
    {
      ruling: A36A,
      state: "examples",
      dpr: 1.5,
      scale: 2,
      touch: false,
      pixels: {
        "w1440-dpr1.5-s2": { v138Size: "264x141", kitSize: "264x141", v138Sha256: "e1e803ac2de56c80a2f32b12ec739edf80bc9db22c360ef0011be7d194bfc8a6", kitSha256: "6387746dbdb33d5a03bd9619286d6d8e31748f009c96f2107abeab8cb35fc759", changed: 5324 },
        "w1280-dpr1.5-s2": { v138Size: "264x141", kitSize: "264x141", v138Sha256: "e1e803ac2de56c80a2f32b12ec739edf80bc9db22c360ef0011be7d194bfc8a6", kitSha256: "6387746dbdb33d5a03bd9619286d6d8e31748f009c96f2107abeab8cb35fc759", changed: 5324 },
        "w1024-dpr1.5-s2": { v138Size: "264x141", kitSize: "264x141", v138Sha256: "e1e803ac2de56c80a2f32b12ec739edf80bc9db22c360ef0011be7d194bfc8a6", kitSha256: "6387746dbdb33d5a03bd9619286d6d8e31748f009c96f2107abeab8cb35fc759", changed: 5324 },
      },
    },
    // A36(b): groups-title-hover at DPR 1.5 scale 2 (w1440, w1280; 2 captures; maxChannelDelta 162).
    {
      ruling: A36B,
      state: "groups-title-hover",
      dpr: 1.5,
      scale: 2,
      touch: false,
      pixels: {
        "w1440-dpr1.5-s2": { v138Size: "297x60", kitSize: "297x60", v138Sha256: "e36b5724a756e8192a745b95dfd29e2829d921b3d29e89472c3ab95ebf2a4749", kitSha256: "d28f33c061da4ceee601d5a48211baac68467e061fc773b0cf1091b6c8f8aea1", changed: 726, maxChannelDelta: 162 },
        "w1280-dpr1.5-s2": { v138Size: "297x60", kitSize: "297x60", v138Sha256: "69778426892b29c4a2495c3e95cd7694fdf061703966fc77b1cc93d90df695f0", kitSha256: "d28f33c061da4ceee601d5a48211baac68467e061fc773b0cf1091b6c8f8aea1", changed: 726, maxChannelDelta: 162 },
      },
    },
    // A36(c) / A32: groups at DPR 1.5 (10 captures: 9 delta-4 + 1 delta-17 at w1280 s0.8).
    {
      ruling: A36C("10 captures: 9 delta-4, 1 delta-17 at w1280 DPR 1.5 s0.8"),
      state: "groups",
      dpr: 1.5,
      pixels: {
        "w1440-dpr1.5-s0.8": { v138Size: "189x299", kitSize: "189x299", v138Sha256: "6b10cf4514fbf1e0b82110fef77ad840302c96986f5bd1d10eb050e0a7fb47b9", kitSha256: "a0ca18d18a4a5f3350ccd0a68ee6ed63b26d2ee3091586a8246f3dd85c80dd76", changed: 25, maxChannelDelta: 4 },
        "w1440-dpr1.5-s1": { v138Size: "203x303", kitSize: "203x303", v138Sha256: "38369dfc0b6af5f4500ec6da4d666d8ec7e4c35ba94901a6a115ea58229f0b4e", kitSha256: "0bceb448f02de47082378daf80d3d4857ca9068f178bb4aa30cd4dc59926d675", changed: 67, maxChannelDelta: 4 },
        "w1280-dpr1.5-s0.8": { v138Size: "189x299", kitSize: "189x299", v138Sha256: "9ff189b2fbed1bbaa1f2853cd245cae52b6682d78841b61e4cdb24b72574ebab", kitSha256: "a0ca18d18a4a5f3350ccd0a68ee6ed63b26d2ee3091586a8246f3dd85c80dd76", changed: 52, maxChannelDelta: 17 },
        "w1280-dpr1.5-s1": { v138Size: "203x303", kitSize: "203x303", v138Sha256: "38369dfc0b6af5f4500ec6da4d666d8ec7e4c35ba94901a6a115ea58229f0b4e", kitSha256: "0bceb448f02de47082378daf80d3d4857ca9068f178bb4aa30cd4dc59926d675", changed: 67, maxChannelDelta: 4 },
        "w1024-dpr1.5-s0.8": { v138Size: "189x299", kitSize: "189x299", v138Sha256: "6b10cf4514fbf1e0b82110fef77ad840302c96986f5bd1d10eb050e0a7fb47b9", kitSha256: "a0ca18d18a4a5f3350ccd0a68ee6ed63b26d2ee3091586a8246f3dd85c80dd76", changed: 25, maxChannelDelta: 4 },
        "w1024-dpr1.5-s1": { v138Size: "203x303", kitSize: "203x303", v138Sha256: "38369dfc0b6af5f4500ec6da4d666d8ec7e4c35ba94901a6a115ea58229f0b4e", kitSha256: "0bceb448f02de47082378daf80d3d4857ca9068f178bb4aa30cd4dc59926d675", changed: 67, maxChannelDelta: 4 },
        "w412-dpr1.5-s0.8": { v138Size: "189x299", kitSize: "189x299", v138Sha256: "6b10cf4514fbf1e0b82110fef77ad840302c96986f5bd1d10eb050e0a7fb47b9", kitSha256: "a0ca18d18a4a5f3350ccd0a68ee6ed63b26d2ee3091586a8246f3dd85c80dd76", changed: 25, maxChannelDelta: 4 },
        "w412-dpr1.5-s1": { v138Size: "203x303", kitSize: "203x303", v138Sha256: "38369dfc0b6af5f4500ec6da4d666d8ec7e4c35ba94901a6a115ea58229f0b4e", kitSha256: "0bceb448f02de47082378daf80d3d4857ca9068f178bb4aa30cd4dc59926d675", changed: 67, maxChannelDelta: 4 },
        "w412-touch-dpr1.5-s0.8": { v138Size: "189x299", kitSize: "189x299", v138Sha256: "6b10cf4514fbf1e0b82110fef77ad840302c96986f5bd1d10eb050e0a7fb47b9", kitSha256: "a0ca18d18a4a5f3350ccd0a68ee6ed63b26d2ee3091586a8246f3dd85c80dd76", changed: 25, maxChannelDelta: 4 },
        "w412-touch-dpr1.5-s1": { v138Size: "203x303", kitSize: "203x303", v138Sha256: "38369dfc0b6af5f4500ec6da4d666d8ec7e4c35ba94901a6a115ea58229f0b4e", kitSha256: "0bceb448f02de47082378daf80d3d4857ca9068f178bb4aa30cd4dc59926d675", changed: 67, maxChannelDelta: 4 },
      },
    },
    // A36(c) / A32: groups-title-hover at DPR 1.5 (9 captures, delta-4). w412-dpr1.5-s1 is not pinned: its raster varies
    // between runs (74 or 61 changed, delta 4, equal values), so under A54 it passes only under A48 raster-only (#347).
    {
      ruling: A36C("9 captures, delta-4"),
      state: "groups-title-hover",
      dpr: 1.5,
      pixels: {
        "w1440-dpr1.5-s0.8": { v138Size: "189x54", kitSize: "189x54", v138Sha256: "20235d280fea35e87d3e95ec9d2f68c9192e732f45411649b8711de83ee329e0", kitSha256: "9b123138f586b549fe2abdafc2143d4b85bca95a6e39bad7db89b2ae51dbe5a1", changed: 32, maxChannelDelta: 4 },
        "w1440-dpr1.5-s1": { v138Size: "203x54", kitSize: "203x54", v138Sha256: "057d71b7a9ba3a636fb7a4cf2dd544b65440190c4a9aae01bc57f9e881dfc646", kitSha256: "205fa25d9cbecff9efe71626c2636cacd631e1b602e5c687efdf876cc2e09261", changed: 74, maxChannelDelta: 4 },
        "w1280-dpr1.5-s0.8": { v138Size: "189x54", kitSize: "189x54", v138Sha256: "20235d280fea35e87d3e95ec9d2f68c9192e732f45411649b8711de83ee329e0", kitSha256: "9b123138f586b549fe2abdafc2143d4b85bca95a6e39bad7db89b2ae51dbe5a1", changed: 32, maxChannelDelta: 4 },
        "w1280-dpr1.5-s1": { v138Size: "203x54", kitSize: "203x54", v138Sha256: "057d71b7a9ba3a636fb7a4cf2dd544b65440190c4a9aae01bc57f9e881dfc646", kitSha256: "205fa25d9cbecff9efe71626c2636cacd631e1b602e5c687efdf876cc2e09261", changed: 74, maxChannelDelta: 4 },
        "w1024-dpr1.5-s0.8": { v138Size: "189x54", kitSize: "189x54", v138Sha256: "20235d280fea35e87d3e95ec9d2f68c9192e732f45411649b8711de83ee329e0", kitSha256: "9b123138f586b549fe2abdafc2143d4b85bca95a6e39bad7db89b2ae51dbe5a1", changed: 32, maxChannelDelta: 4 },
        "w1024-dpr1.5-s1": { v138Size: "203x54", kitSize: "203x54", v138Sha256: "057d71b7a9ba3a636fb7a4cf2dd544b65440190c4a9aae01bc57f9e881dfc646", kitSha256: "205fa25d9cbecff9efe71626c2636cacd631e1b602e5c687efdf876cc2e09261", changed: 74, maxChannelDelta: 4 },
        "w412-dpr1.5-s0.8": { v138Size: "189x54", kitSize: "189x54", v138Sha256: "20235d280fea35e87d3e95ec9d2f68c9192e732f45411649b8711de83ee329e0", kitSha256: "9b123138f586b549fe2abdafc2143d4b85bca95a6e39bad7db89b2ae51dbe5a1", changed: 32, maxChannelDelta: 4 },
        "w412-touch-dpr1.5-s0.8": { v138Size: "189x54", kitSize: "189x54", v138Sha256: "c0b2046ac442aea4ae23443d68011ff418cd4ff6830ca6cd052247fe85174b17", kitSha256: "a9ea7c8479f99f03f94cb0e6abe297fd104f907277233c24234f95b8a64b798e", changed: 25, maxChannelDelta: 4 },
        "w412-touch-dpr1.5-s1": { v138Size: "203x54", kitSize: "203x54", v138Sha256: "f160a332bec9736f08536b5c1f2999f9ea50620f927c984802206c1ce4356144", kitSha256: "0fa7c8992e5fdeea16c4cafa2427427ea0035ae6939e869f0ee3f88d5bcfe2fb", changed: 15, maxChannelDelta: 4 },
      },
    },
  ],
};
