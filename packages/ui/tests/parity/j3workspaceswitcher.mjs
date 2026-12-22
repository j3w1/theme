// J3WorkspaceSwitcher against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 10. The page has one state, the live Example (Workboard current of two workspaces); Examples and
// States repeat it disabled. Closed and hover read the example, open presses its real trigger and compares the list
// (a bottom sheet on touch), and disabled reads Examples. The phone filter needs five workspaces, which this page
// never shows, so filtered has no v1.38 specimen here; workspace-switcher.spec.mjs covers it.
const example = "#example .usage-spec > .j3-choice";
const disabled = "#examples .usage-spec > .j3-choice";
const kit = ".j3-workspace-switcher";
const list = ".j3-workspace-switcher .j3-popover-panel";

// The trigger is J3Select's, whose own description (j3select.mjs) carries the same ruling. The pins are every pointer
// hover crop (48 profiles) of hosted parity 50973087360: equal boxes, the fill the only value that differs, every
// changed pixel inside the trigger, at most 13 per channel.
const hoverFill = {
  ruling: "A70.1 field hover brightens the border only",
  cause: "The v1.38 picker inherits a row hover fill. The select keeps its canvas fill and the same active border.",
  removalTrigger: "permanent",
};

export default {
  id: "j3workspaceswitcher",
  route: "/components/j3workspaceswitcher/",
  v138: { hash: "j3workspaceswitcher" },
  kit: {
    fixture: "/tests/browser/parity-workspace-switcher.ts",
    component: "J3WorkspaceSwitcher",
    props: {
      label: "Workspace", modelValue: "work",
      items: [{ id: "work", label: "Workboard" }, { id: "trade", label: "Trade · /trade" }],
    },
  },
  parts: {
    root: ":scope",
    // The trigger of a closed switcher, the current workspace of an open list.
    current: ':scope button:is([aria-haspopup="listbox"], [aria-selected="true"])',
  },
  states: {
    closed: { inventory: "Closed, current workspace (Example)", drive: "rest", v138: example, kit },
    hover: { inventory: "Closed, under the pointer (Example)", drive: "hover", target: "current", v138: example, kit },
    focus: { inventory: "Closed, keyboard focus (Example)", drive: "focus", target: "current", v138: example, kit },
    open: {
      inventory: "Open, current workspace checked (Example)", drive: "rest", scrollLayer: true,
      v138: `${example} .j3-fly`,
      v138Open: { trigger: `${example} button.j3-picker`, selector: `${example} .j3-fly:popover-open`, whenHidden: true },
      kit: list, props: { open: true },
    },
    disabled: { inventory: "Disabled (Examples)", drive: "rest", v138: disabled, kit, props: { disabled: true } },
  },
  allow: [
    {
      id: "a12-touch-sheet-scrim",
      ruling: "Analyst A12 (accepted D-055): phone sheets dim the page at 65 % like every dialog and drawer; compared by value under A168",
      cause: "v1.38's popover sheet alone carried a local #0009 (60 %) backdrop; D-055 gives every scrim the one v5 backdrop role, rgb(0 0 0 / 65%).",
      removalTrigger: "permanent",
      state: "open", touch: true, part: "::backdrop", property: "background-color",
      v138: "rgba(0, 0, 0, 0.6)", kit: "rgba(0, 0, 0, 0.65)",
    },
    {
      ...hoverFill, id: "a70-1-trigger-hover-fill", state: "hover", touch: false,
      part: "current", property: "background-color", v138: "rgb(13, 7, 7)", kit: "rgb(0, 0, 0)",
    },
    {
      ...hoverFill, id: "a70-1-trigger-hover-fill-pixels", state: "hover",
      pixels: {
        "w1024-dpr1-s0.8": {"v138Size": "120x49", "kitSize": "120x49", "v138Sha256": "87facee30806c5bf0a736d0162c3a72fbfd5250d342400034b4b3c7e953f714c", "kitSha256": "935fddfa3fb80542777a26ec967ed38f936a589c74c18cf9949a4372fe486e66", "changed": 2412},
        "w1024-dpr1-s1": {"v138Size": "120x53", "kitSize": "120x53", "v138Sha256": "c382a5a3effd74ebe548d82065b4f7f8e1dc7338a70b2d36b9bb54e695aa4132", "kitSha256": "5882148e3e99124ce465e3038bc813af8c49dc43b04cf973bcd5ab54bca16425", "changed": 2367},
        "w1024-dpr1-s2": {"v138Size": "168x70", "kitSize": "168x70", "v138Sha256": "9d33b8376c9d88e7358e00900daf070cb86003159dcd8a1ee3e95c63795f05cc", "kitSha256": "b05a5c26f73f5409ef3c9ff7f226dbdf2b5adef4628d5ba44949370c2db85561", "changed": 3131},
        "w1024-dpr1.25-s0.8": {"v138Size": "150x61", "kitSize": "150x61", "v138Sha256": "353f7b85f1b15488f118916d58532feb6cf4b1c317e30efe0bd5cea1aae6ef4c", "kitSha256": "9eb50ba83ac3d68ab9320241401816f05ea16e175193c499f9f637d32851eac3", "changed": 4223},
        "w1024-dpr1.25-s1": {"v138Size": "150x66", "kitSize": "150x66", "v138Sha256": "f8565495c8f43b5363803fc0a7c2c768bab0d2cdaa07eefa194035e85969e235", "kitSha256": "d088dd07967109d15c820c0bf33ce40a58750d01db18b06a1e27a6218d6929bf", "changed": 4041},
        "w1024-dpr1.25-s2": {"v138Size": "210x88", "kitSize": "210x88", "v138Sha256": "82b4d1b29159b8df60809c41c45ac349a88d9347f19d5552c291047d3c351e2e", "kitSha256": "36db26d288998fe73ffc36fc4345c4c55e23bf1ede5500a99028a44cd751b82a", "changed": 5323},
        "w1024-dpr1.5-s0.8": {"v138Size": "180x74", "kitSize": "180x74", "v138Sha256": "fb9919b436b742d50b643f54ba1c6f2ea1837392e744d78e9404f628aa2c570b", "kitSha256": "efa9529bb6d9f7bfe9e8610b53e793511c9836efd04963e98e86d34c9034ca76", "changed": 5528},
        "w1024-dpr1.5-s1": {"v138Size": "180x80", "kitSize": "180x80", "v138Sha256": "19221d3a5bce42df38f8d37689ff498a6c5447e96d66fa5ae79fcfbf50b1e823", "kitSha256": "a4117e053e8a2a94b9ef45d602d3dcb40c22e539f195a8b0fbc3f28636cacebe", "changed": 5633},
        "w1024-dpr1.5-s2": {"v138Size": "252x105", "kitSize": "252x105", "v138Sha256": "58dcafbc1a5d5fe7415b4ff40b48848adda99da1931d66af8e47be5e5371794d", "kitSha256": "404b3d51cce7eb2bed91b2391c2c1416d0c032f5ecf46c0352959159c981e2ad", "changed": 7076},
        "w1024-dpr2-s0.8": {"v138Size": "240x98", "kitSize": "240x98", "v138Sha256": "1226a0ed3bd6911e60f0d61d9265122d1fa614cbed4dd67d3a0e83ec2fcbbdef", "kitSha256": "9d01b4f170684e29b0ca8b5106a30110e13686defe70dbdd29e9906cdacbbf60", "changed": 9449},
        "w1024-dpr2-s1": {"v138Size": "240x106", "kitSize": "240x106", "v138Sha256": "bd10722aadf507d0b7eab5dd29ef894bb127f888554e8a4ee567e89fb8079466", "kitSha256": "3ae47dd287d755c4fe7aeed608d03de2b737ad20c074774554ff5b29e35a8353", "changed": 9300},
        "w1024-dpr2-s2": {"v138Size": "336x140", "kitSize": "336x140", "v138Sha256": "56ed52a780c2f1259e5166f42e44d5715412708a8569fa53807d4fd27f3a1e9f", "kitSha256": "be3c9eaab183a06758beafe80ff620587aeb16e932b05455ad4b6672bf7d2436", "changed": 11868},
        "w1280-dpr1-s0.8": {"v138Size": "120x49", "kitSize": "120x49", "v138Sha256": "87facee30806c5bf0a736d0162c3a72fbfd5250d342400034b4b3c7e953f714c", "kitSha256": "935fddfa3fb80542777a26ec967ed38f936a589c74c18cf9949a4372fe486e66", "changed": 2412},
        "w1280-dpr1-s1": {"v138Size": "120x53", "kitSize": "120x53", "v138Sha256": "c382a5a3effd74ebe548d82065b4f7f8e1dc7338a70b2d36b9bb54e695aa4132", "kitSha256": "5882148e3e99124ce465e3038bc813af8c49dc43b04cf973bcd5ab54bca16425", "changed": 2367},
        "w1280-dpr1-s2": {"v138Size": "168x70", "kitSize": "168x70", "v138Sha256": "9d33b8376c9d88e7358e00900daf070cb86003159dcd8a1ee3e95c63795f05cc", "kitSha256": "b05a5c26f73f5409ef3c9ff7f226dbdf2b5adef4628d5ba44949370c2db85561", "changed": 3131},
        "w1280-dpr1.25-s0.8": {"v138Size": "150x61", "kitSize": "150x61", "v138Sha256": "353f7b85f1b15488f118916d58532feb6cf4b1c317e30efe0bd5cea1aae6ef4c", "kitSha256": "9eb50ba83ac3d68ab9320241401816f05ea16e175193c499f9f637d32851eac3", "changed": 4223},
        "w1280-dpr1.25-s1": {"v138Size": "150x66", "kitSize": "150x66", "v138Sha256": "f8565495c8f43b5363803fc0a7c2c768bab0d2cdaa07eefa194035e85969e235", "kitSha256": "d088dd07967109d15c820c0bf33ce40a58750d01db18b06a1e27a6218d6929bf", "changed": 4041},
        "w1280-dpr1.25-s2": {"v138Size": "210x88", "kitSize": "210x88", "v138Sha256": "82b4d1b29159b8df60809c41c45ac349a88d9347f19d5552c291047d3c351e2e", "kitSha256": "36db26d288998fe73ffc36fc4345c4c55e23bf1ede5500a99028a44cd751b82a", "changed": 5323},
        "w1280-dpr1.5-s0.8": {"v138Size": "180x74", "kitSize": "180x74", "v138Sha256": "fb9919b436b742d50b643f54ba1c6f2ea1837392e744d78e9404f628aa2c570b", "kitSha256": "efa9529bb6d9f7bfe9e8610b53e793511c9836efd04963e98e86d34c9034ca76", "changed": 5528},
        "w1280-dpr1.5-s1": {"v138Size": "180x80", "kitSize": "180x80", "v138Sha256": "19221d3a5bce42df38f8d37689ff498a6c5447e96d66fa5ae79fcfbf50b1e823", "kitSha256": "a4117e053e8a2a94b9ef45d602d3dcb40c22e539f195a8b0fbc3f28636cacebe", "changed": 5633},
        "w1280-dpr1.5-s2": {"v138Size": "252x105", "kitSize": "252x105", "v138Sha256": "58dcafbc1a5d5fe7415b4ff40b48848adda99da1931d66af8e47be5e5371794d", "kitSha256": "404b3d51cce7eb2bed91b2391c2c1416d0c032f5ecf46c0352959159c981e2ad", "changed": 7076},
        "w1280-dpr2-s0.8": {"v138Size": "240x98", "kitSize": "240x98", "v138Sha256": "1226a0ed3bd6911e60f0d61d9265122d1fa614cbed4dd67d3a0e83ec2fcbbdef", "kitSha256": "9d01b4f170684e29b0ca8b5106a30110e13686defe70dbdd29e9906cdacbbf60", "changed": 9449},
        "w1280-dpr2-s1": {"v138Size": "240x106", "kitSize": "240x106", "v138Sha256": "bd10722aadf507d0b7eab5dd29ef894bb127f888554e8a4ee567e89fb8079466", "kitSha256": "3ae47dd287d755c4fe7aeed608d03de2b737ad20c074774554ff5b29e35a8353", "changed": 9300},
        "w1280-dpr2-s2": {"v138Size": "336x140", "kitSize": "336x140", "v138Sha256": "947f926b01363aa66eb421bb2d6709dc743ff4b196943ea1c88aeffb8647a2e5", "kitSha256": "08b74b4e6fb585f8cbbee83caafa0981833e7b0bb19e733a4c31ff2f9858f704", "changed": 11868},
        "w1440-dpr1-s0.8": {"v138Size": "120x49", "kitSize": "120x49", "v138Sha256": "87facee30806c5bf0a736d0162c3a72fbfd5250d342400034b4b3c7e953f714c", "kitSha256": "935fddfa3fb80542777a26ec967ed38f936a589c74c18cf9949a4372fe486e66", "changed": 2412},
        "w1440-dpr1-s1": {"v138Size": "120x53", "kitSize": "120x53", "v138Sha256": "c382a5a3effd74ebe548d82065b4f7f8e1dc7338a70b2d36b9bb54e695aa4132", "kitSha256": "5882148e3e99124ce465e3038bc813af8c49dc43b04cf973bcd5ab54bca16425", "changed": 2367},
        "w1440-dpr1-s2": {"v138Size": "168x70", "kitSize": "168x70", "v138Sha256": "9d33b8376c9d88e7358e00900daf070cb86003159dcd8a1ee3e95c63795f05cc", "kitSha256": "b05a5c26f73f5409ef3c9ff7f226dbdf2b5adef4628d5ba44949370c2db85561", "changed": 3131},
        "w1440-dpr1.25-s0.8": {"v138Size": "150x61", "kitSize": "150x61", "v138Sha256": "353f7b85f1b15488f118916d58532feb6cf4b1c317e30efe0bd5cea1aae6ef4c", "kitSha256": "9eb50ba83ac3d68ab9320241401816f05ea16e175193c499f9f637d32851eac3", "changed": 4223},
        "w1440-dpr1.25-s1": {"v138Size": "150x66", "kitSize": "150x66", "v138Sha256": "f8565495c8f43b5363803fc0a7c2c768bab0d2cdaa07eefa194035e85969e235", "kitSha256": "d088dd07967109d15c820c0bf33ce40a58750d01db18b06a1e27a6218d6929bf", "changed": 4041},
        "w1440-dpr1.25-s2": {"v138Size": "210x88", "kitSize": "210x88", "v138Sha256": "82b4d1b29159b8df60809c41c45ac349a88d9347f19d5552c291047d3c351e2e", "kitSha256": "36db26d288998fe73ffc36fc4345c4c55e23bf1ede5500a99028a44cd751b82a", "changed": 5323},
        "w1440-dpr1.5-s0.8": {"v138Size": "180x74", "kitSize": "180x74", "v138Sha256": "fb9919b436b742d50b643f54ba1c6f2ea1837392e744d78e9404f628aa2c570b", "kitSha256": "efa9529bb6d9f7bfe9e8610b53e793511c9836efd04963e98e86d34c9034ca76", "changed": 5528},
        "w1440-dpr1.5-s1": {"v138Size": "180x80", "kitSize": "180x80", "v138Sha256": "19221d3a5bce42df38f8d37689ff498a6c5447e96d66fa5ae79fcfbf50b1e823", "kitSha256": "a4117e053e8a2a94b9ef45d602d3dcb40c22e539f195a8b0fbc3f28636cacebe", "changed": 5633},
        "w1440-dpr1.5-s2": {"v138Size": "252x105", "kitSize": "252x105", "v138Sha256": "58dcafbc1a5d5fe7415b4ff40b48848adda99da1931d66af8e47be5e5371794d", "kitSha256": "404b3d51cce7eb2bed91b2391c2c1416d0c032f5ecf46c0352959159c981e2ad", "changed": 7076},
        "w1440-dpr2-s0.8": {"v138Size": "240x98", "kitSize": "240x98", "v138Sha256": "1226a0ed3bd6911e60f0d61d9265122d1fa614cbed4dd67d3a0e83ec2fcbbdef", "kitSha256": "9d01b4f170684e29b0ca8b5106a30110e13686defe70dbdd29e9906cdacbbf60", "changed": 9449},
        "w1440-dpr2-s1": {"v138Size": "240x106", "kitSize": "240x106", "v138Sha256": "bd10722aadf507d0b7eab5dd29ef894bb127f888554e8a4ee567e89fb8079466", "kitSha256": "3ae47dd287d755c4fe7aeed608d03de2b737ad20c074774554ff5b29e35a8353", "changed": 9300},
        "w1440-dpr2-s2": {"v138Size": "336x140", "kitSize": "336x140", "v138Sha256": "947f926b01363aa66eb421bb2d6709dc743ff4b196943ea1c88aeffb8647a2e5", "kitSha256": "08b74b4e6fb585f8cbbee83caafa0981833e7b0bb19e733a4c31ff2f9858f704", "changed": 11868},
        "w412-dpr1-s0.8": {"v138Size": "120x49", "kitSize": "120x49", "v138Sha256": "87facee30806c5bf0a736d0162c3a72fbfd5250d342400034b4b3c7e953f714c", "kitSha256": "935fddfa3fb80542777a26ec967ed38f936a589c74c18cf9949a4372fe486e66", "changed": 2412},
        "w412-dpr1-s1": {"v138Size": "120x53", "kitSize": "120x53", "v138Sha256": "c382a5a3effd74ebe548d82065b4f7f8e1dc7338a70b2d36b9bb54e695aa4132", "kitSha256": "5882148e3e99124ce465e3038bc813af8c49dc43b04cf973bcd5ab54bca16425", "changed": 2367},
        "w412-dpr1-s2": {"v138Size": "168x70", "kitSize": "168x70", "v138Sha256": "9d33b8376c9d88e7358e00900daf070cb86003159dcd8a1ee3e95c63795f05cc", "kitSha256": "b05a5c26f73f5409ef3c9ff7f226dbdf2b5adef4628d5ba44949370c2db85561", "changed": 3131},
        "w412-dpr1.25-s0.8": {"v138Size": "150x61", "kitSize": "150x61", "v138Sha256": "353f7b85f1b15488f118916d58532feb6cf4b1c317e30efe0bd5cea1aae6ef4c", "kitSha256": "9eb50ba83ac3d68ab9320241401816f05ea16e175193c499f9f637d32851eac3", "changed": 4223},
        "w412-dpr1.25-s1": {"v138Size": "150x66", "kitSize": "150x66", "v138Sha256": "f8565495c8f43b5363803fc0a7c2c768bab0d2cdaa07eefa194035e85969e235", "kitSha256": "d088dd07967109d15c820c0bf33ce40a58750d01db18b06a1e27a6218d6929bf", "changed": 4041},
        "w412-dpr1.25-s2": {"v138Size": "210x88", "kitSize": "210x88", "v138Sha256": "82b4d1b29159b8df60809c41c45ac349a88d9347f19d5552c291047d3c351e2e", "kitSha256": "36db26d288998fe73ffc36fc4345c4c55e23bf1ede5500a99028a44cd751b82a", "changed": 5323},
        "w412-dpr1.5-s0.8": {"v138Size": "180x74", "kitSize": "180x74", "v138Sha256": "fb9919b436b742d50b643f54ba1c6f2ea1837392e744d78e9404f628aa2c570b", "kitSha256": "efa9529bb6d9f7bfe9e8610b53e793511c9836efd04963e98e86d34c9034ca76", "changed": 5528},
        "w412-dpr1.5-s1": {"v138Size": "180x80", "kitSize": "180x80", "v138Sha256": "19221d3a5bce42df38f8d37689ff498a6c5447e96d66fa5ae79fcfbf50b1e823", "kitSha256": "a4117e053e8a2a94b9ef45d602d3dcb40c22e539f195a8b0fbc3f28636cacebe", "changed": 5633},
        "w412-dpr1.5-s2": {"v138Size": "252x105", "kitSize": "252x105", "v138Sha256": "d4c88429512fe9c526e4d9e2bfdeacc78f331b70a79c9117cd0f9d9c71062458", "kitSha256": "aaf806fc0faabee17dff065fbcf63b0f3bc8f671d66ca8158c1c41589580a0d3", "changed": 7323},
        "w412-dpr2-s0.8": {"v138Size": "240x98", "kitSize": "240x98", "v138Sha256": "81daa5a693fd20f8551b114ce01c813b828dbc3d97f7267c3bf5516eab1a66f6", "kitSha256": "681fbc577c51946f0ecdb04249ea7fa3af5f956848f3651a17cf1a0281d65b94", "changed": 9449},
        "w412-dpr2-s1": {"v138Size": "240x106", "kitSize": "240x106", "v138Sha256": "477e43d3a38653bd03989f199f22e44771837cd541769856a7edee6835152954", "kitSha256": "0a0f04bf5be38d90116b277e6bfd5f9e08fbc5b06a74dfb3bda6a623566234fd", "changed": 9300},
        "w412-dpr2-s2": {"v138Size": "336x140", "kitSize": "336x140", "v138Sha256": "947f926b01363aa66eb421bb2d6709dc743ff4b196943ea1c88aeffb8647a2e5", "kitSha256": "08b74b4e6fb585f8cbbee83caafa0981833e7b0bb19e733a4c31ff2f9858f704", "changed": 11868},
      },
    },
  ],
};
