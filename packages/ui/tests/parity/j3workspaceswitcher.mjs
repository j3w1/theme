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
// hover crop, 80 profiles: 48 from hosted parity 50973087360 and the 32 at text sizes 1.15 and 1.3, matched by hosted
// parity 50989763066. Equal boxes, the fill the only value that differs, at most 13 per channel.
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
        "w1024-dpr1-s1.15": {"v138Size": "120x55", "kitSize": "120x55", "v138Sha256": "3b3b87361377fb06d1d8e1b1ecc71514113c6bd9a41e0a5a09841b6548603048", "kitSha256": "6c57c545d3e164b29d58171d33fc23e927a2c457a0261505593e0daafe84258f", "changed": 2344},
        "w1024-dpr1-s1.3": {"v138Size": "123x58", "kitSize": "123x58", "v138Sha256": "11268b6a184cd48b1c7614305bc05e948382209d20d26342db61f59266656047", "kitSha256": "cccaa362b80a5fb7e6044b86e42aed764ec1e23e5458b012711f3b2af6deab46", "changed": 2391},
        "w1024-dpr1.25-s1.15": {"v138Size": "150x69", "kitSize": "150x69", "v138Sha256": "dcfd5e4fda91b959fb9077d66e2bb59a3fdd4d5f02d4592fa12e5c811e11c011", "kitSha256": "b4c11fffdab67ac57f4a9dcffc22f1e1c7bdba1ab66f913de184483283f27faf", "changed": 3730},
        "w1024-dpr1.25-s1.3": {"v138Size": "154x73", "kitSize": "154x73", "v138Sha256": "0d74effc0ef1337831d8226aae1da21500d2d979f67260af90d4f73fccd5d4e5", "kitSha256": "de6da83d5aff85f39acf97e79a277b8295ce88db930080a77ab70e6afee3cf2d", "changed": 4216},
        "w1024-dpr1.5-s1.15": {"v138Size": "180x83", "kitSize": "180x83", "v138Sha256": "18b064a4f4bc87c901b6243d7306e8f0a67d1624df1f94a572e7cf368784f2c0", "kitSha256": "2787fc839a8573db997e8478049bf35e1dd243399d254ff73dd35c8fa7ff84d8", "changed": 5383},
        "w1024-dpr1.5-s1.3": {"v138Size": "185x87", "kitSize": "185x87", "v138Sha256": "5e82e8d1700895f1afb0dd536c0a6512f60c7fdbfed3c45ac072d3c50aaca62a", "kitSha256": "1415c6a1205824457c7aec6ac6ccbec57a2bf1b1b1d87259a1145551d2f5af5f", "changed": 5469},
        "w1024-dpr2-s1.15": {"v138Size": "240x110", "kitSize": "240x110", "v138Sha256": "c1250f177365d774e0010e214bb42d8c8aed8e30ec5acabb95607f2451850e08", "kitSha256": "f4abe1fa16b28f1cfba1802616a481a3cbceb8f0a8e264bc72219ae881be24bc", "changed": 9090},
        "w1024-dpr2-s1.3": {"v138Size": "246x116", "kitSize": "246x116", "v138Sha256": "2712ea389254c27a01ecf3d2e81ac33f571dcbd9ad1c31b10a4814fe343b0fb3", "kitSha256": "17387c582211f2a7bd102b7093ed71f7067b1ce53265b5f8c250cf511690ff14", "changed": 9185},
        "w1280-dpr1-s1.15": {"v138Size": "120x55", "kitSize": "120x55", "v138Sha256": "3b3b87361377fb06d1d8e1b1ecc71514113c6bd9a41e0a5a09841b6548603048", "kitSha256": "6c57c545d3e164b29d58171d33fc23e927a2c457a0261505593e0daafe84258f", "changed": 2344},
        "w1280-dpr1-s1.3": {"v138Size": "123x58", "kitSize": "123x58", "v138Sha256": "11268b6a184cd48b1c7614305bc05e948382209d20d26342db61f59266656047", "kitSha256": "cccaa362b80a5fb7e6044b86e42aed764ec1e23e5458b012711f3b2af6deab46", "changed": 2391},
        "w1280-dpr1.25-s1.15": {"v138Size": "150x69", "kitSize": "150x69", "v138Sha256": "dcfd5e4fda91b959fb9077d66e2bb59a3fdd4d5f02d4592fa12e5c811e11c011", "kitSha256": "b4c11fffdab67ac57f4a9dcffc22f1e1c7bdba1ab66f913de184483283f27faf", "changed": 3730},
        "w1280-dpr1.25-s1.3": {"v138Size": "154x73", "kitSize": "154x73", "v138Sha256": "e7b454199bd4e6ef6af7bf7d4bfe4bb6877d43da134bebadc0a2714aeedac47a", "kitSha256": "a0b1a8aedcfa3aaf66733e171437ba9beca0c81b93b249ec091a37a515e4a0b6", "changed": 4216},
        "w1280-dpr1.5-s1.15": {"v138Size": "180x83", "kitSize": "180x83", "v138Sha256": "18b064a4f4bc87c901b6243d7306e8f0a67d1624df1f94a572e7cf368784f2c0", "kitSha256": "2787fc839a8573db997e8478049bf35e1dd243399d254ff73dd35c8fa7ff84d8", "changed": 5383},
        "w1280-dpr1.5-s1.3": {"v138Size": "185x87", "kitSize": "185x87", "v138Sha256": "5e82e8d1700895f1afb0dd536c0a6512f60c7fdbfed3c45ac072d3c50aaca62a", "kitSha256": "1415c6a1205824457c7aec6ac6ccbec57a2bf1b1b1d87259a1145551d2f5af5f", "changed": 5469},
        "w1280-dpr2-s1.15": {"v138Size": "240x110", "kitSize": "240x110", "v138Sha256": "c1250f177365d774e0010e214bb42d8c8aed8e30ec5acabb95607f2451850e08", "kitSha256": "f4abe1fa16b28f1cfba1802616a481a3cbceb8f0a8e264bc72219ae881be24bc", "changed": 9090},
        "w1280-dpr2-s1.3": {"v138Size": "246x116", "kitSize": "246x116", "v138Sha256": "40e7e4b9a12384006c782fa9081630806e0d74ec5fce3420243c7c76efa5092f", "kitSha256": "9c263f57146d7b4ce81e747ebb816223079a04aa9ff7fde026b698a0889e702a", "changed": 9185},
        "w1440-dpr1-s1.15": {"v138Size": "120x55", "kitSize": "120x55", "v138Sha256": "3b3b87361377fb06d1d8e1b1ecc71514113c6bd9a41e0a5a09841b6548603048", "kitSha256": "6c57c545d3e164b29d58171d33fc23e927a2c457a0261505593e0daafe84258f", "changed": 2344},
        "w1440-dpr1-s1.3": {"v138Size": "123x58", "kitSize": "123x58", "v138Sha256": "11268b6a184cd48b1c7614305bc05e948382209d20d26342db61f59266656047", "kitSha256": "cccaa362b80a5fb7e6044b86e42aed764ec1e23e5458b012711f3b2af6deab46", "changed": 2391},
        "w1440-dpr1.25-s1.15": {"v138Size": "150x69", "kitSize": "150x69", "v138Sha256": "dcfd5e4fda91b959fb9077d66e2bb59a3fdd4d5f02d4592fa12e5c811e11c011", "kitSha256": "b4c11fffdab67ac57f4a9dcffc22f1e1c7bdba1ab66f913de184483283f27faf", "changed": 3730},
        "w1440-dpr1.25-s1.3": {"v138Size": "154x73", "kitSize": "154x73", "v138Sha256": "0d74effc0ef1337831d8226aae1da21500d2d979f67260af90d4f73fccd5d4e5", "kitSha256": "de6da83d5aff85f39acf97e79a277b8295ce88db930080a77ab70e6afee3cf2d", "changed": 4216},
        "w1440-dpr1.5-s1.15": {"v138Size": "180x83", "kitSize": "180x83", "v138Sha256": "18b064a4f4bc87c901b6243d7306e8f0a67d1624df1f94a572e7cf368784f2c0", "kitSha256": "2787fc839a8573db997e8478049bf35e1dd243399d254ff73dd35c8fa7ff84d8", "changed": 5383},
        "w1440-dpr1.5-s1.3": {"v138Size": "185x87", "kitSize": "185x87", "v138Sha256": "5e82e8d1700895f1afb0dd536c0a6512f60c7fdbfed3c45ac072d3c50aaca62a", "kitSha256": "1415c6a1205824457c7aec6ac6ccbec57a2bf1b1b1d87259a1145551d2f5af5f", "changed": 5469},
        "w1440-dpr2-s1.15": {"v138Size": "240x110", "kitSize": "240x110", "v138Sha256": "c1250f177365d774e0010e214bb42d8c8aed8e30ec5acabb95607f2451850e08", "kitSha256": "f4abe1fa16b28f1cfba1802616a481a3cbceb8f0a8e264bc72219ae881be24bc", "changed": 9090},
        "w1440-dpr2-s1.3": {"v138Size": "246x116", "kitSize": "246x116", "v138Sha256": "40e7e4b9a12384006c782fa9081630806e0d74ec5fce3420243c7c76efa5092f", "kitSha256": "9c263f57146d7b4ce81e747ebb816223079a04aa9ff7fde026b698a0889e702a", "changed": 9185},
        "w412-dpr1-s1.15": {"v138Size": "120x55", "kitSize": "120x55", "v138Sha256": "3b3b87361377fb06d1d8e1b1ecc71514113c6bd9a41e0a5a09841b6548603048", "kitSha256": "6c57c545d3e164b29d58171d33fc23e927a2c457a0261505593e0daafe84258f", "changed": 2344},
        "w412-dpr1-s1.3": {"v138Size": "123x58", "kitSize": "123x58", "v138Sha256": "11268b6a184cd48b1c7614305bc05e948382209d20d26342db61f59266656047", "kitSha256": "cccaa362b80a5fb7e6044b86e42aed764ec1e23e5458b012711f3b2af6deab46", "changed": 2391},
        "w412-dpr1.25-s1.15": {"v138Size": "150x69", "kitSize": "150x69", "v138Sha256": "dcfd5e4fda91b959fb9077d66e2bb59a3fdd4d5f02d4592fa12e5c811e11c011", "kitSha256": "b4c11fffdab67ac57f4a9dcffc22f1e1c7bdba1ab66f913de184483283f27faf", "changed": 3730},
        "w412-dpr1.25-s1.3": {"v138Size": "154x73", "kitSize": "154x73", "v138Sha256": "0d74effc0ef1337831d8226aae1da21500d2d979f67260af90d4f73fccd5d4e5", "kitSha256": "de6da83d5aff85f39acf97e79a277b8295ce88db930080a77ab70e6afee3cf2d", "changed": 4216},
        "w412-dpr1.5-s1.15": {"v138Size": "180x83", "kitSize": "180x83", "v138Sha256": "18b064a4f4bc87c901b6243d7306e8f0a67d1624df1f94a572e7cf368784f2c0", "kitSha256": "2787fc839a8573db997e8478049bf35e1dd243399d254ff73dd35c8fa7ff84d8", "changed": 5383},
        "w412-dpr1.5-s1.3": {"v138Size": "185x87", "kitSize": "185x87", "v138Sha256": "5e82e8d1700895f1afb0dd536c0a6512f60c7fdbfed3c45ac072d3c50aaca62a", "kitSha256": "1415c6a1205824457c7aec6ac6ccbec57a2bf1b1b1d87259a1145551d2f5af5f", "changed": 5469},
        "w412-dpr2-s1.15": {"v138Size": "240x110", "kitSize": "240x110", "v138Sha256": "ef2bae8bd21f4b5f9a48a3e0f80605f622d9bc691323deffa429f53025a07f99", "kitSha256": "fedfb088c095ab463bbb0536a3e72b308f2ddb2cd6e520f4790a2803aed3ea04", "changed": 9090},
        "w412-dpr2-s1.3": {"v138Size": "246x116", "kitSize": "246x116", "v138Sha256": "6e3d5e78bdeaf04732a393d3af5af6eda29d9fc6abed897d0cbd2e23337c3f71", "kitSha256": "bf68f3aea1647a0345b1bdfc0518a0d2872248c379890b4c5fbbc71a5ccb0592", "changed": 9185},
      },
    },
    {
      id: "a210-check-soft-edge", state: "open",
      ruling: "Analyst A210 (#383)",
      cause: "A210: the check icon's soft edge is drawn in two ways at zoom 1; the kit equals v1.38 at 1024 and 412",
      removalTrigger: "permanent",
      pixels: {
        "w1280-dpr1-s2": {"v138Size": "238x54", "kitSize": "238x54", "v138Sha256": "ce035acc1ef8a90b782e39d75c972bbfce8a52b47683cb0b5e897834d1881c5d", "kitSha256": "162ee2bb7581a88230d0e44b29182acf64e81f1302d5548f124044500505f274", "changed": 13},
        "w1440-dpr1-s2": {"v138Size": "238x54", "kitSize": "238x54", "v138Sha256": "ce035acc1ef8a90b782e39d75c972bbfce8a52b47683cb0b5e897834d1881c5d", "kitSha256": "162ee2bb7581a88230d0e44b29182acf64e81f1302d5548f124044500505f274", "changed": 13},
      },
    },
  ],
};
