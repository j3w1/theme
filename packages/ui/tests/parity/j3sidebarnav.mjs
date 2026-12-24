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
const A31 = "A31: v1.38 lifts a disabled flat row under a hovering pointer; the kit keeps the rest look (non-touch profiles; permanent).";
const A31_CAUSE = "v1.38's .j3-side > :is(a, button):hover rule lifts a disabled flat row under the pointer (a mockup leak); the kit keeps the rest look.";
const A36_A54 = "A36(a) / A54.1: examples at DPR 1.5 scale 2 match v1.38 shifted one device pixel down (0 changed pixels under shift { dx: 0, dy: 1 }; permanent per A36 — overflow-y stays and shift-compare has landed).";
const A54_SHIFT_PROFILES = [
  { width: 1440, hostDy: 0.953125 },
  { width: 1280, hostDy: 0.953125 },
  { width: 1024, hostDy: 0.671875 },
];
const a54Cause = (width, hostDy) =>
  `The groups root is a scroll container (v-j3-scroll, A7) that rasterises on its own layer at DPR 1.5 (observed v1.38 host adjustment dy ${hostDy} at w${width}), and the whole kit image equals v1.38's moved by exactly one device pixel (0 changed pixels under shift { dx: 0, dy: 1 }).`;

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
    // Only the gallery page draws a flat list with a count (A308). Its row is the root: the list also holds a disabled row
    // that a disclosure rule of that page frames, which A308 keeps out of the kit.
    "count-row": { inventory: "Active row (a flat row with a count)", drive: "rest", v138Hash: "gallery-shell", v138: '[data-example="J3SidebarNav"] nav.j3-side > button:nth-child(2)', kit: "#ps-count > button:nth-child(2)" },
    groups: { inventory: "Active row (groups)", drive: "rest", v138: usage, kit: "#ps-groups" },
    "groups-title-hover": { inventory: "Hover (#0d0707 lift), a group title", drive: "hover", v138: `${usage} > .navgroup:nth-child(1) > .group-title`, kit: "#ps-groups > .j3-sidebar-nav-group:nth-child(1) > .j3-sidebar-nav-title" },
    "groups-item-hover": { inventory: "Hover (#0d0707 lift), a grouped item", drive: "hover", v138: `${usage} > .navgroup:nth-child(1) > .group-rows > button:nth-of-type(2)`, kit: "#ps-groups > .j3-sidebar-nav-group:nth-child(1) > .j3-sidebar-nav-rows > button:nth-of-type(2)" },
  },
  allow: [
    { id: "a31-disabled-hover-color", ruling: A31, cause: A31_CAUSE, removalTrigger: "permanent", state: "disabled-row-hover", touch: false, part: "root", property: "color", v138: "rgb(244, 238, 238)", kit: "rgb(233, 148, 153)" },
    { id: "a31-disabled-hover-background-color", ruling: A31, cause: A31_CAUSE, removalTrigger: "permanent", state: "disabled-row-hover", touch: false, part: "root", property: "background-color", v138: "rgb(13, 7, 7)", kit: "rgba(0, 0, 0, 0)" },
    {
      id: "a31-disabled-hover-pixels",
      ruling: A31,
      cause: A31_CAUSE,
      removalTrigger: "permanent",
      state: "disabled-row-hover",
      touch: false,
      pixels: {
        "w1440-dpr1-s0.8": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "3498d42f483512cd033dd36d89ec9ffa8542c658fb1fd064dbccf87023ee2baf", kitSha256: "c343af01c0e862f3ba41615223218ddd3251377a28c3ee79d5e87cebe1c3db49", changed: 3984 },
        "w1440-dpr1-s1": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "b361caeaecdb01202049a4a2becab2b334bcdd72261faf4e10800e0c95073996", kitSha256: "02805d6fad7417ff239ee754092191a21127bf1eea6031cffa59a29de04e2e1d", changed: 3984 },
        "w1440-dpr1-s1.15": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "521ce8368007075242f5d16da5d413da2942e204ab3a4cac9f91a00c52bac3ed", kitSha256: "be93426645e14e4b8052b813ae6fcfe9ba39b93bc2d6d07ca13fdebe1d3941e3", changed: 3984 },
        "w1440-dpr1-s1.3": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "74614d8bf51c8baa667eec6c4430d2ae0d2cefcb78dd9fca7db438451de82137", kitSha256: "ee8fb52b8f35e0709485a52ea5cddbdbfbad2d905c01b375378dd1b6ece39e96", changed: 3984 },
        "w1440-dpr1-s2": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "0d680fc2b33aee66aaa6f705efd0bd017671a0d23204686481e734a4c02a9d13", kitSha256: "e69830e2c6952ee7798081851f0faf06c10b8ddc0e4d0844d3b1954daf5175e2", changed: 3984 },
        "w1440-dpr1.25-s0.8": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "47883a3633d690f23c9b72d864bd35f3dbbad1b3b085cdad4f07e484e823f996", kitSha256: "7762b5949a46614d0ba57a9771dd798835650a96d1d3e259c33b8d58ad5b39ef", changed: 6240 },
        "w1440-dpr1.25-s1": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "a618cad9496031292ce841acbe61975157a0329d0818dce174dd8b26001f2f44", kitSha256: "bd1d25ba5c4ab1ff440c1cff632938810a63854b49bb484354708d86c425216b", changed: 6240 },
        "w1440-dpr1.25-s1.15": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "f5aee085ec77aca9cb6a5fc73d3b205dadeb70a5ca55cf84def6d40a93b23954", kitSha256: "677193aac85e9e5a88af2a8b2e3d955c340f7be6f89d238848cc7cda0eff34ac", changed: 6240 },
        "w1440-dpr1.25-s1.3": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "77180a27ff40583efe70ee365f6d1edd06b1e8ee309ade934af086d591ce396d", kitSha256: "0b33f8b7426312c428917c59ff1bb89a2338757bf0f630df324ef33a675bbe75", changed: 6240 },
        "w1440-dpr1.25-s2": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "eb8bef795d15a9d0574d0e7708f15bae725acbedbc44e780f96e4eb585d13b16", kitSha256: "b7ee609f0d6dc8b9e6cf71187b5265652f0a6c2a9a4a0b1431ff85385b8d108a", changed: 6240 },
        "w1440-dpr1.5-s0.8": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "d0f1946ee333f09cddf6161c66fb1f1936a9d424ad00516596d31ccb7e3eefc0", kitSha256: "d5f3c31f4ab989987d564d9422a40a04464fc29c3bd5d64586ba79ae813e88af", changed: 8964 },
        "w1440-dpr1.5-s1": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "fde15367aa4cd47379b7d083e31c39950706d0603028ff70c8578caea06a3af0", kitSha256: "dbf9fe1249809707d92525bf69d6e054264dd65927976e5014c7fffc2493d868", changed: 8964 },
        "w1440-dpr1.5-s1.15": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "9636438014a9a6cc7e3177bb6065a888177bdcf2eb5336f4978f8977b0ee7a87", kitSha256: "b7d947c3f95a311f79dbc40616d413ea7bba5ec1e9dd229c3664bcedbfd4d936", changed: 8964 },
        "w1440-dpr1.5-s1.3": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "3db18e36d258f736927b3512b13f3a87496ae88ad01c2afaf307e52b283cbe00", kitSha256: "3b006bb9ae8d4346aeb899291f64f9e61165991f80ba85085721ea740d8720ee", changed: 8964 },
        "w1440-dpr1.5-s2": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "4248ca3f0ab402ca9f6c0bd75ae8608d4b6aa09461c2e4eacf91caa779e107c2", kitSha256: "e0d21016e1a0bc5cd8cd27ebc791100a869c87122609a1b4343458bdf398d36d", changed: 9213 },
        "w1440-dpr2-s0.8": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "41ceef4afa125f7657f53410cecd91ee2b16073871fdea7c7de6a0b7857e6058", kitSha256: "fb1c87bd194bfecbdafbc2653c9706bf13d54229be96b083936f8ff3b07b6b1d", changed: 15936 },
        "w1440-dpr2-s1": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "1f95a3d2f9268475aa5f5652e3d014b429829c1ddd607e4a86154f7d017a20f0", kitSha256: "5c090b19660811b343fb144c19e9c068498422e89f5411123ab3cdfb565a2727", changed: 15936 },
        "w1440-dpr2-s1.15": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "268d799a72fcd57d3fe86e63d63d6ac0d0b95d06c9ebd0d6e41da7cec96927f0", kitSha256: "e6b94fea43f3b68c9cf66f9aa1f841fb27ef33cfce917bcf4628cc98ba2eac83", changed: 15936 },
        "w1440-dpr2-s1.3": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "b69e7a4c0b21ba3cbad3d0db986cc468fa034f4003ff6d50f2f8ad492fc5e120", kitSha256: "0c7ef9f040305163081c30c704ff6f89a6d82492abdeb46b273b5df955b32752", changed: 15936 },
        "w1440-dpr2-s2": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "29483802c00183c788cca596593d6633581a0cd3976741c0af2aa0485a3306a7", kitSha256: "c42399bcbd37f2c5b71c7f293018c72c43d35035536734faaeb1fb47e7bf5a6a", changed: 15936 },
        "w1280-dpr1-s0.8": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "0c54702375f91d889bda381790e9a595bf0c0c7bd63de0d4a2058c2d091baea2", kitSha256: "c343af01c0e862f3ba41615223218ddd3251377a28c3ee79d5e87cebe1c3db49", changed: 3984 },
        "w1280-dpr1-s1": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "ff4378466dc6afe1a386cb248786e9533c7fc4d31470e0a51f5a899e4b140e08", kitSha256: "02805d6fad7417ff239ee754092191a21127bf1eea6031cffa59a29de04e2e1d", changed: 3984 },
        "w1280-dpr1-s1.15": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "cf3d5b0fa8b3bedf0b68475b13663945c6d9a2de14d306660c28fa279dd7a915", kitSha256: "be93426645e14e4b8052b813ae6fcfe9ba39b93bc2d6d07ca13fdebe1d3941e3", changed: 3984 },
        "w1280-dpr1-s1.3": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "359ea48d6404f007c1ff49923c2eb570c41bcdd18803593e6aa27437870ebab2", kitSha256: "ee8fb52b8f35e0709485a52ea5cddbdbfbad2d905c01b375378dd1b6ece39e96", changed: 3984 },
        "w1280-dpr1-s2": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "0d680fc2b33aee66aaa6f705efd0bd017671a0d23204686481e734a4c02a9d13", kitSha256: "e69830e2c6952ee7798081851f0faf06c10b8ddc0e4d0844d3b1954daf5175e2", changed: 3984 },
        "w1280-dpr1.25-s0.8": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "0c4e99b75798d98a450b1e58b679dc6ab488817fd7a28f7dcd1a6b6d333ca2d8", kitSha256: "7762b5949a46614d0ba57a9771dd798835650a96d1d3e259c33b8d58ad5b39ef", changed: 6240 },
        "w1280-dpr1.25-s1": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "48b5fd5165666b7c9a1a91c8f05beafe2a37966fd04864a54e6f2b8afc2042b5", kitSha256: "bd1d25ba5c4ab1ff440c1cff632938810a63854b49bb484354708d86c425216b", changed: 6240 },
        "w1280-dpr1.25-s1.15": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "fb85a2dfd602c23877bf6adfb6c6c9cf41aa822998c07e4a3752f09898cc293a", kitSha256: "677193aac85e9e5a88af2a8b2e3d955c340f7be6f89d238848cc7cda0eff34ac", changed: 6240 },
        "w1280-dpr1.25-s1.3": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "5ad8af5d48d018f393f6d9bdacac18beabb819549bc86d5c21bf6b9a675de23a", kitSha256: "0b33f8b7426312c428917c59ff1bb89a2338757bf0f630df324ef33a675bbe75", changed: 6240 },
        "w1280-dpr1.25-s2": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "ffa68e6a0ccdf8b041f643c5b925c4332daf9931afdf191902039d78db2bdd4d", kitSha256: "b7ee609f0d6dc8b9e6cf71187b5265652f0a6c2a9a4a0b1431ff85385b8d108a", changed: 6240 },
        "w1280-dpr1.5-s0.8": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "848d6ebf5a5029e2be627feac51af98ea962eb00d06296aabf182164877b7f60", kitSha256: "d5f3c31f4ab989987d564d9422a40a04464fc29c3bd5d64586ba79ae813e88af", changed: 8964 },
        "w1280-dpr1.5-s1": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "f3c6cd7309832400d8b72254732361870935fb2401db742aaf242eeb2bb40d14", kitSha256: "dbf9fe1249809707d92525bf69d6e054264dd65927976e5014c7fffc2493d868", changed: 8964 },
        "w1280-dpr1.5-s1.15": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "543d3bee35aa12ba1360aa3cc05ca88219012b3aa947e443a09f5187443cf8d3", kitSha256: "b7d947c3f95a311f79dbc40616d413ea7bba5ec1e9dd229c3664bcedbfd4d936", changed: 8964 },
        "w1280-dpr1.5-s1.3": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "a02211dca2a510650d89ab6d6da7b62ebc119dfe08e1bd8342d5407a9477f832", kitSha256: "3b006bb9ae8d4346aeb899291f64f9e61165991f80ba85085721ea740d8720ee", changed: 8964 },
        "w1280-dpr1.5-s2": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "4248ca3f0ab402ca9f6c0bd75ae8608d4b6aa09461c2e4eacf91caa779e107c2", kitSha256: "e0d21016e1a0bc5cd8cd27ebc791100a869c87122609a1b4343458bdf398d36d", changed: 9213 },
        "w1280-dpr2-s0.8": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "d846e25111cd0ddaa0dc3de4cf3a0ada68943ba641cdf89fe31ccd662d3c4873", kitSha256: "fb1c87bd194bfecbdafbc2653c9706bf13d54229be96b083936f8ff3b07b6b1d", changed: 15936 },
        "w1280-dpr2-s1": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "02f1ae28e10bc4d96635e0383e24deb61c2264a46224670c37fdc1abdbd4163a", kitSha256: "5c090b19660811b343fb144c19e9c068498422e89f5411123ab3cdfb565a2727", changed: 15936 },
        "w1280-dpr2-s1.15": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "1b7360cabea940429fd041a194de95cf3fdbe29986d582ac18afe0f0988ae0cc", kitSha256: "e6b94fea43f3b68c9cf66f9aa1f841fb27ef33cfce917bcf4628cc98ba2eac83", changed: 15936 },
        "w1280-dpr2-s1.3": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "86dc132628e4a87006734680f96603a5646d17b1bae46c6a4401c8cd94ba105c", kitSha256: "0c7ef9f040305163081c30c704ff6f89a6d82492abdeb46b273b5df955b32752", changed: 15936 },
        "w1280-dpr2-s2": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "29483802c00183c788cca596593d6633581a0cd3976741c0af2aa0485a3306a7", kitSha256: "c42399bcbd37f2c5b71c7f293018c72c43d35035536734faaeb1fb47e7bf5a6a", changed: 15936 },
        "w1024-dpr1-s0.8": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "0c54702375f91d889bda381790e9a595bf0c0c7bd63de0d4a2058c2d091baea2", kitSha256: "c343af01c0e862f3ba41615223218ddd3251377a28c3ee79d5e87cebe1c3db49", changed: 3984 },
        "w1024-dpr1-s1": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "ff4378466dc6afe1a386cb248786e9533c7fc4d31470e0a51f5a899e4b140e08", kitSha256: "02805d6fad7417ff239ee754092191a21127bf1eea6031cffa59a29de04e2e1d", changed: 3984 },
        "w1024-dpr1-s1.15": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "cf3d5b0fa8b3bedf0b68475b13663945c6d9a2de14d306660c28fa279dd7a915", kitSha256: "be93426645e14e4b8052b813ae6fcfe9ba39b93bc2d6d07ca13fdebe1d3941e3", changed: 3984 },
        "w1024-dpr1-s1.3": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "359ea48d6404f007c1ff49923c2eb570c41bcdd18803593e6aa27437870ebab2", kitSha256: "ee8fb52b8f35e0709485a52ea5cddbdbfbad2d905c01b375378dd1b6ece39e96", changed: 3984 },
        "w1024-dpr1-s2": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "0d680fc2b33aee66aaa6f705efd0bd017671a0d23204686481e734a4c02a9d13", kitSha256: "e69830e2c6952ee7798081851f0faf06c10b8ddc0e4d0844d3b1954daf5175e2", changed: 3984 },
        "w1024-dpr1.25-s0.8": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "b462dbb5d6a846c2ea100aae72fce229aef318a7995667a885c25a7b767e9e90", kitSha256: "7762b5949a46614d0ba57a9771dd798835650a96d1d3e259c33b8d58ad5b39ef", changed: 6240 },
        "w1024-dpr1.25-s1": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "d327851775a1f8c7e89d9eb0d270b3e9223e398e15a1c45d5b3d1054f3015da1", kitSha256: "bd1d25ba5c4ab1ff440c1cff632938810a63854b49bb484354708d86c425216b", changed: 6240 },
        "w1024-dpr1.25-s1.15": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "e3c39cd907c3075fb327be1247d2504ab6fb6f569e5a7007dcf3d75658e242e7", kitSha256: "677193aac85e9e5a88af2a8b2e3d955c340f7be6f89d238848cc7cda0eff34ac", changed: 6240 },
        "w1024-dpr1.25-s1.3": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "5aab263d300ccfbd1de678434fffee252f89138bf986491184aaabc47498cbab", kitSha256: "0b33f8b7426312c428917c59ff1bb89a2338757bf0f630df324ef33a675bbe75", changed: 6240 },
        "w1024-dpr1.25-s2": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "eb8bef795d15a9d0574d0e7708f15bae725acbedbc44e780f96e4eb585d13b16", kitSha256: "b7ee609f0d6dc8b9e6cf71187b5265652f0a6c2a9a4a0b1431ff85385b8d108a", changed: 6240 },
        "w1024-dpr1.5-s0.8": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "310b3ab226ca4967ee5f2bc41556b2de9e028e991b42f93a13e01f977ad95758", kitSha256: "d5f3c31f4ab989987d564d9422a40a04464fc29c3bd5d64586ba79ae813e88af", changed: 8964 },
        "w1024-dpr1.5-s1": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "ee9e4811606eaebb14d7ff15fc34b670a6a22159584f449c27f043672842ce85", kitSha256: "dbf9fe1249809707d92525bf69d6e054264dd65927976e5014c7fffc2493d868", changed: 8964 },
        "w1024-dpr1.5-s1.15": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "98e6a430b14216b0abeabace9895910786e78501d2d52756a2f81d9445bb00f6", kitSha256: "b7d947c3f95a311f79dbc40616d413ea7bba5ec1e9dd229c3664bcedbfd4d936", changed: 8964 },
        "w1024-dpr1.5-s1.3": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "5cd773ca95cb97f62424ed2aa57597ce34797b7580c2f7f8481a79889b60ce04", kitSha256: "3b006bb9ae8d4346aeb899291f64f9e61165991f80ba85085721ea740d8720ee", changed: 8964 },
        "w1024-dpr1.5-s2": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "09efb08d5823c732a41f0e41fd3bfbc88401b9efbe28cb9b90bc973bc98f2397", kitSha256: "e0d21016e1a0bc5cd8cd27ebc791100a869c87122609a1b4343458bdf398d36d", changed: 9183 },
        "w1024-dpr2-s0.8": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "0449123b2121ddffad8fb9a3595d78ec20efeefe5a9ff4d9fcfeeebcb9efa82e", kitSha256: "50880514067a834d3ebfafd14c36be718e3a75fdeefd5ecb084b5ddc87322b5e", changed: 15936 },
        "w1024-dpr2-s1": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "b1a579f2681859aa8c2d826184fdb29a14bccd7ffd1f1b9ef53865c4e0c5971d", kitSha256: "510a13d0aa9eb3c349a7e7a3d87453e6bb25bff4727be5fb1bad085865aca2a3", changed: 15936 },
        "w1024-dpr2-s1.15": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "5fcfe45f61f8c8e490c135297663fb2237f2e59fafdd8ebca7c6b472c791c819", kitSha256: "e92dc26fc34d0aa8e51747eb6e3d621fcc93f5f6de5a55edeefc3c041afa74ac", changed: 15936 },
        "w1024-dpr2-s1.3": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "1a91d670d54d4a6d9b6eea79a87a644b82f6dc723e5a8c503e74f03707b66c81", kitSha256: "f5c6e3dd62b2ca3a9e095a295dcdf343e4278f443dac80de2648498384edb082", changed: 15936 },
        "w1024-dpr2-s2": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "c9e32d95a92dce602ae775f48b8558a98b16657ae2cb20d3743ca276b04c9387", kitSha256: "0af4607c197984ce6c9eda55bac4d39d419e0c8b131910aa1bf4c57316b5d4df", changed: 15936 },
        "w412-dpr1-s0.8": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "0c54702375f91d889bda381790e9a595bf0c0c7bd63de0d4a2058c2d091baea2", kitSha256: "c343af01c0e862f3ba41615223218ddd3251377a28c3ee79d5e87cebe1c3db49", changed: 3984 },
        "w412-dpr1-s1": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "ff4378466dc6afe1a386cb248786e9533c7fc4d31470e0a51f5a899e4b140e08", kitSha256: "02805d6fad7417ff239ee754092191a21127bf1eea6031cffa59a29de04e2e1d", changed: 3984 },
        "w412-dpr1-s1.15": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "cf3d5b0fa8b3bedf0b68475b13663945c6d9a2de14d306660c28fa279dd7a915", kitSha256: "be93426645e14e4b8052b813ae6fcfe9ba39b93bc2d6d07ca13fdebe1d3941e3", changed: 3984 },
        "w412-dpr1-s1.3": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "359ea48d6404f007c1ff49923c2eb570c41bcdd18803593e6aa27437870ebab2", kitSha256: "ee8fb52b8f35e0709485a52ea5cddbdbfbad2d905c01b375378dd1b6ece39e96", changed: 3984 },
        "w412-dpr1-s2": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "0d680fc2b33aee66aaa6f705efd0bd017671a0d23204686481e734a4c02a9d13", kitSha256: "e69830e2c6952ee7798081851f0faf06c10b8ddc0e4d0844d3b1954daf5175e2", changed: 3984 },
        "w412-dpr1.25-s0.8": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "b462dbb5d6a846c2ea100aae72fce229aef318a7995667a885c25a7b767e9e90", kitSha256: "7762b5949a46614d0ba57a9771dd798835650a96d1d3e259c33b8d58ad5b39ef", changed: 6240 },
        "w412-dpr1.25-s1": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "d327851775a1f8c7e89d9eb0d270b3e9223e398e15a1c45d5b3d1054f3015da1", kitSha256: "bd1d25ba5c4ab1ff440c1cff632938810a63854b49bb484354708d86c425216b", changed: 6240 },
        "w412-dpr1.25-s1.15": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "e3c39cd907c3075fb327be1247d2504ab6fb6f569e5a7007dcf3d75658e242e7", kitSha256: "677193aac85e9e5a88af2a8b2e3d955c340f7be6f89d238848cc7cda0eff34ac", changed: 6240 },
        "w412-dpr1.25-s1.3": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "5aab263d300ccfbd1de678434fffee252f89138bf986491184aaabc47498cbab", kitSha256: "0b33f8b7426312c428917c59ff1bb89a2338757bf0f630df324ef33a675bbe75", changed: 6240 },
        "w412-dpr1.25-s2": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "eb8bef795d15a9d0574d0e7708f15bae725acbedbc44e780f96e4eb585d13b16", kitSha256: "b7ee609f0d6dc8b9e6cf71187b5265652f0a6c2a9a4a0b1431ff85385b8d108a", changed: 6240 },
        "w412-dpr1.5-s0.8": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "a1e3919e4b431df04f1681c5f661fe8b9f8c467c8c62468e677e89ce47ae3125", kitSha256: "d5f3c31f4ab989987d564d9422a40a04464fc29c3bd5d64586ba79ae813e88af", changed: 8964 },
        "w412-dpr1.5-s1": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "3955d73ee228f421ecc931e6d8d7a1c525b712ccf0a2225e71e2fea350a005c0", kitSha256: "dbf9fe1249809707d92525bf69d6e054264dd65927976e5014c7fffc2493d868", changed: 8964 },
        "w412-dpr1.5-s1.15": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "1969973592f26998f201540e7ae8dd3111d5b486cc7d3f492b5ec202d7624070", kitSha256: "b7d947c3f95a311f79dbc40616d413ea7bba5ec1e9dd229c3664bcedbfd4d936", changed: 8964 },
        "w412-dpr1.5-s1.3": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "1acfb995b25a9bdef79317a93dcad791d39cfcb81c0791114b7677ab1b496af6", kitSha256: "3b006bb9ae8d4346aeb899291f64f9e61165991f80ba85085721ea740d8720ee", changed: 8964 },
        "w412-dpr1.5-s2": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "897ce35469acd45dcdcdab7115c80945f2a8b51b9dd79d23239f68a602f80010", kitSha256: "ec8a05326749da895293b199aced41ec5f7473ee49ac2b512cba71f71fbc26f0", changed: 8964 },
        "w412-dpr2-s0.8": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "c2ed1870831936aba18b46056c25029753bd4170b3b109ee5e49356e374a5d9d", kitSha256: "29664dbd5016cca538ab88059591edbbb0e258d2df77ba5fca8637c37cfb4682", changed: 15936 },
        "w412-dpr2-s1": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "0c4d51c9ce163adbff4e463c889320a3e0e367b06780d0ade2e630f4ccd48fb5", kitSha256: "78935d53027c121a784f4ff0ff61a9ebb1dd75d4dd0319e9a683b71902e30bb1", changed: 15936 },
        "w412-dpr2-s1.15": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "8e2c1eae52cace4523a2db0cc6e2c386f64ef508f48839a55fed02a9d2784d38", kitSha256: "e6b94fea43f3b68c9cf66f9aa1f841fb27ef33cfce917bcf4628cc98ba2eac83", changed: 15936 },
        "w412-dpr2-s1.3": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "caebc1b82d36fc7df6b2ef8c8633876d3a830cd0e1451f6eab4aec4febf40401", kitSha256: "558bf492483ef9f774ca8256721fb1039bb7af46ed1127100dcecb1e04f67fac", changed: 15936 },
        "w412-dpr2-s2": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "2cce64c2884a3e6ac25104c2ae5a90b441e5da3e698a865cab313d4294b2d315", kitSha256: "77238efb9f1d1cfe75e2c1c15209952f6a1e108d59493f603e6d56e95063def8", changed: 15936 },
      },
    },
    ...A54_SHIFT_PROFILES.map(({ width, hostDy }) => ({
      id: `a54-examples-shift-w${width}`,
      ruling: A36_A54,
      cause: a54Cause(width, hostDy),
      removalTrigger: "permanent",
      state: "examples",
      width,
      dpr: 1.5,
      scale: 2,
      shift: { dx: 0, dy: 1 },
    })),
  ],
};
