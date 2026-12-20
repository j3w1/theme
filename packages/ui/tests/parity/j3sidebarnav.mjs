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
// Ruling A54 (superseding A36(a) interim exact pins after #354 landed shift-compare): examples at DPR 1.5 scale 2
// (w1440, w1280, w1024; 3 captures): the kit image is v1.38's shifted exactly 1 device px down (0 changed pixels when
// compared with shift { dx: 0, dy: 1 }).
const A54 = "A54: the kit image is v1.38's shifted one device px down, 0 changed pixels under shift { dx: 0, dy: 1 } (3 captures at DPR 1.5 scale 2; removal trigger: sub-pixel snap fix)";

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
    // A54: declared 1-device-pixel shift for examples at w1440, w1280 and w1024, DPR 1.5, scale 2.
    ...[1440, 1280, 1024].map(width => ({
      ruling: A54,
      state: "examples",
      width,
      dpr: 1.5,
      scale: 2,
      shift: { dx: 0, dy: 1 },
    })),
  ],
};
