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
const A308 = "A308.3 / A334: the framed disabled row under the count row in v1.38's gallery (permanent; identical bytes in hosted runs 51511732217 and 51517731528, A54.2; text sizes 1.15 and 1.3 by A469, identical bytes in 51619716082, 51625278052 and 51629416446).";
const A308_CAUSE = "A308.3: the crop's margin shows the next row; v1.38 draws a leaked 1 px frame on the disabled Billing row (html:658), which also moves its label by 1 px; the kit doesn't copy it. The count row itself is equal.";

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
    {
      id: "a308-count-row-next-row-frame",
      ruling: A308,
      cause: A308_CAUSE,
      removalTrigger: "permanent",
      state: "count-row",
      pixels: {
        "w1440-dpr1-s0.8": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "bbecc13f4d9cd7a25405778f045e0ef91062257ae56dff592aa0a12e018e2a67", kitSha256: "ab42c159746adc9301ee5aa4ca7e9ef4cf97503b81f953ed370647d536c1d914", changed: 172 }, // maxChannelDelta: 16
        "w1440-dpr1-s1": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "8f85111917c77cdb05e553192ed79057d1de075d32fdf136dd8ee85d11c7b169", kitSha256: "c7d005abe17e0e8a5ae0aba1a109d0d76f69fe418ea5eb7a6674b86cffc7c9b2", changed: 172 }, // maxChannelDelta: 16
        "w1440-dpr1-s1.15": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "8eba9d2ae737b26f830292d6dde607620968aa5b536d5e82b3c3fa80ba293f72", kitSha256: "0b437406e8c3ec0b26b02d18e41ad918e423a089d35d6baf2ee4047395505b27", changed: 172 }, // maxChannelDelta: 16
        "w1440-dpr1-s1.3": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "0cae9f59b0aaafe5d2954bb4b11b7f2910ebbdbc8b18d8c4672c66efc8232357", kitSha256: "c41411cf6afd20efda917a1f10a0d579976b6d15ae4dec36a7e5f79ce20822b2", changed: 172 }, // maxChannelDelta: 16
        "w1440-dpr1-s2": { v138Size: "179x32", kitSize: "179x32", v138Sha256: "984815032ddf1bb2b110bf696d5c22d85ac5e572852da227460068548e367b63", kitSha256: "d4ec1354a8e7cee2dd16b12004c79838c6a2b53c47a2e4c81c072c2b8f588abc", changed: 238 }, // maxChannelDelta: 85
        "w1440-dpr1.25-s0.8": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "d3f4513af9a4fe4b1ba4ee24ecd825d13c1345e5300ec8b6ac1bab02769512a0", kitSha256: "4f00fed55fb599e1bc55450fbe43271639d789341a27363b5e5fd9f084482a84", changed: 428 }, // maxChannelDelta: 16
        "w1440-dpr1.25-s1": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "7c9de3fd1f5c42a298f32d30bb75a26c34ffa391be51b3c53d5ec8c54a1c26d7", kitSha256: "2d94066967c895a9e3b7b89da5d091d3c4902314b96dfd46eb2fb45c4e6e19c1", changed: 428 }, // maxChannelDelta: 16
        "w1440-dpr1.25-s1.15": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "55877b78d8040bbfc75fa3936be24eb74487ea595d91ec0b652dbd7bb27168ce", kitSha256: "d83627a2b5101147dccba8e3ba53c69460f7b65e5599114f6a7557301d315946", changed: 428 }, // maxChannelDelta: 16
        "w1440-dpr1.25-s1.3": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "dc97a832fa6fbc0a39d2f119bf1ff86e0ca95d929216bebd8169490af903484e", kitSha256: "14e7a652af8d513eb259956228bf9703b5be3cb452a3008bdf8c13773c9886d7", changed: 428 }, // maxChannelDelta: 16
        "w1440-dpr1.25-s2": { v138Size: "224x40", kitSize: "224x40", v138Sha256: "4cebbddbc6f453660db692181175ba18432d7df26c610a5e656d4fd2832ff0c1", kitSha256: "076e82f96719c137d19b21ce8ebb45add95543e00d11ac8f0959e67ed07a722c", changed: 508 }, // maxChannelDelta: 82
        "w1440-dpr1.5-s0.8": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "f5f9555ff025003728893ee302bef87dc7e2f6238512365a20c6653b6ed51a42", kitSha256: "c509b6568581b1cf97d490355049031b8e19886c0ad8962713735d95e4d0c6cd", changed: 514 }, // maxChannelDelta: 16
        "w1440-dpr1.5-s1": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "e1d790c2c9d855aad11463ea0086df14c87ec3829104f1ae094a40665885f280", kitSha256: "cbbf5603fc24b81797f8234ac478fc2b432526d3ea51c2a9383c43e99460e7a0", changed: 514 }, // maxChannelDelta: 16
        "w1440-dpr1.5-s1.15": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "b1cbf51650b28af434497b4b5d4c0b08c30ba975a8cc5d4f4254ef61f8be0a4a", kitSha256: "98bbbde300660349f8a137a4af96b7305a616cd52e0b42fbbfd5ad901eba34f5", changed: 514 }, // maxChannelDelta: 16
        "w1440-dpr1.5-s1.3": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "2e9cb7e883dcdbb9b9ff039efd9f17510c0e4c86f310d4d60a239c5cde09f0ca", kitSha256: "9f809556ab2de01cceed67c420c18dff983cb77dc1130693e41a9a43a2aeb44e", changed: 514 }, // maxChannelDelta: 16
        "w1440-dpr1.5-s2": { v138Size: "269x48", kitSize: "269x48", v138Sha256: "bbcb629bf68ca90b11457c4c0052e4e9ef39fab107e6298dfdbaeec29fa30f32", kitSha256: "0a772e76695f495f41bb557330a2e7e5c8908cf06d3cd1d683b8f5431cd8cfe8", changed: 631 }, // maxChannelDelta: 89
        "w1440-dpr2-s0.8": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "3a379ff073cc0a2e387357b993bcae94d504f2080d3baa569973af752edaed5d", kitSha256: "7e0f1117e8a004f653977e2320834f982a4646a56a76fc1b8022fa5a8c7b2188", changed: 684 }, // maxChannelDelta: 16
        "w1440-dpr2-s1": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "9600f1f33c294b771c91b3b09e718d58d45907500d92b986cf8693834b03fd73", kitSha256: "0c67321812f39c27a2ac2c0fdd17b9a9ce29feee6b8bdae1e9406bcf42d9b5b5", changed: 688 }, // maxChannelDelta: 16
        "w1440-dpr2-s1.15": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "0a482cb7e41e43f779fed9b0a58e1c3220f45540f9043877ff073b87bcebd8d2", kitSha256: "7d35197ceeddb413a596d6826cbdd40efc5f1fff80fd6e43c6bcacadddbb2aa3", changed: 684 }, // maxChannelDelta: 16
        "w1440-dpr2-s1.3": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "85fc68d8a4d7e37c471ebfde2854e3ea012007cd457ae0efc8841af83a8466a3", kitSha256: "85d1606c0c253ff6e94b0d81d2671f7b44370a6ceb792faebfd72853331bf507", changed: 684 }, // maxChannelDelta: 16
        "w1440-dpr2-s2": { v138Size: "358x64", kitSize: "358x64", v138Sha256: "231c509d2df49f68a735d37dab9c0f5aa4c669609a3e94f7cd116148b5c69f1c", kitSha256: "ed23b9f7711a1279b9e6f61282c9c48072c9feac4edb375b2c2fea9d8a6c5515", changed: 828 }, // maxChannelDelta: 89
        "w1280-dpr1-s0.8": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "bbecc13f4d9cd7a25405778f045e0ef91062257ae56dff592aa0a12e018e2a67", kitSha256: "ab42c159746adc9301ee5aa4ca7e9ef4cf97503b81f953ed370647d536c1d914", changed: 172 }, // maxChannelDelta: 16
        "w1280-dpr1-s1": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "8f85111917c77cdb05e553192ed79057d1de075d32fdf136dd8ee85d11c7b169", kitSha256: "c7d005abe17e0e8a5ae0aba1a109d0d76f69fe418ea5eb7a6674b86cffc7c9b2", changed: 172 }, // maxChannelDelta: 16
        "w1280-dpr1-s1.15": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "8eba9d2ae737b26f830292d6dde607620968aa5b536d5e82b3c3fa80ba293f72", kitSha256: "0b437406e8c3ec0b26b02d18e41ad918e423a089d35d6baf2ee4047395505b27", changed: 172 }, // maxChannelDelta: 16
        "w1280-dpr1-s1.3": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "0cae9f59b0aaafe5d2954bb4b11b7f2910ebbdbc8b18d8c4672c66efc8232357", kitSha256: "c41411cf6afd20efda917a1f10a0d579976b6d15ae4dec36a7e5f79ce20822b2", changed: 172 }, // maxChannelDelta: 16
        "w1280-dpr1-s2": { v138Size: "179x32", kitSize: "179x32", v138Sha256: "984815032ddf1bb2b110bf696d5c22d85ac5e572852da227460068548e367b63", kitSha256: "d4ec1354a8e7cee2dd16b12004c79838c6a2b53c47a2e4c81c072c2b8f588abc", changed: 238 }, // maxChannelDelta: 85
        "w1280-dpr1.25-s0.8": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "d3f4513af9a4fe4b1ba4ee24ecd825d13c1345e5300ec8b6ac1bab02769512a0", kitSha256: "4f00fed55fb599e1bc55450fbe43271639d789341a27363b5e5fd9f084482a84", changed: 428 }, // maxChannelDelta: 16
        "w1280-dpr1.25-s1": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "7c9de3fd1f5c42a298f32d30bb75a26c34ffa391be51b3c53d5ec8c54a1c26d7", kitSha256: "2d94066967c895a9e3b7b89da5d091d3c4902314b96dfd46eb2fb45c4e6e19c1", changed: 428 }, // maxChannelDelta: 16
        "w1280-dpr1.25-s1.15": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "55877b78d8040bbfc75fa3936be24eb74487ea595d91ec0b652dbd7bb27168ce", kitSha256: "d83627a2b5101147dccba8e3ba53c69460f7b65e5599114f6a7557301d315946", changed: 428 }, // maxChannelDelta: 16
        "w1280-dpr1.25-s1.3": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "dc97a832fa6fbc0a39d2f119bf1ff86e0ca95d929216bebd8169490af903484e", kitSha256: "14e7a652af8d513eb259956228bf9703b5be3cb452a3008bdf8c13773c9886d7", changed: 428 }, // maxChannelDelta: 16
        "w1280-dpr1.25-s2": { v138Size: "224x40", kitSize: "224x40", v138Sha256: "4cebbddbc6f453660db692181175ba18432d7df26c610a5e656d4fd2832ff0c1", kitSha256: "076e82f96719c137d19b21ce8ebb45add95543e00d11ac8f0959e67ed07a722c", changed: 508 }, // maxChannelDelta: 82
        "w1280-dpr1.5-s0.8": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "f5f9555ff025003728893ee302bef87dc7e2f6238512365a20c6653b6ed51a42", kitSha256: "c509b6568581b1cf97d490355049031b8e19886c0ad8962713735d95e4d0c6cd", changed: 514 }, // maxChannelDelta: 16
        "w1280-dpr1.5-s1": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "e1d790c2c9d855aad11463ea0086df14c87ec3829104f1ae094a40665885f280", kitSha256: "cbbf5603fc24b81797f8234ac478fc2b432526d3ea51c2a9383c43e99460e7a0", changed: 514 }, // maxChannelDelta: 16
        "w1280-dpr1.5-s1.15": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "b1cbf51650b28af434497b4b5d4c0b08c30ba975a8cc5d4f4254ef61f8be0a4a", kitSha256: "98bbbde300660349f8a137a4af96b7305a616cd52e0b42fbbfd5ad901eba34f5", changed: 514 }, // maxChannelDelta: 16
        "w1280-dpr1.5-s1.3": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "2e9cb7e883dcdbb9b9ff039efd9f17510c0e4c86f310d4d60a239c5cde09f0ca", kitSha256: "9f809556ab2de01cceed67c420c18dff983cb77dc1130693e41a9a43a2aeb44e", changed: 514 }, // maxChannelDelta: 16
        "w1280-dpr1.5-s2": { v138Size: "269x48", kitSize: "269x48", v138Sha256: "bbcb629bf68ca90b11457c4c0052e4e9ef39fab107e6298dfdbaeec29fa30f32", kitSha256: "0a772e76695f495f41bb557330a2e7e5c8908cf06d3cd1d683b8f5431cd8cfe8", changed: 631 }, // maxChannelDelta: 89
        "w1280-dpr2-s0.8": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "3a379ff073cc0a2e387357b993bcae94d504f2080d3baa569973af752edaed5d", kitSha256: "7e0f1117e8a004f653977e2320834f982a4646a56a76fc1b8022fa5a8c7b2188", changed: 684 }, // maxChannelDelta: 16
        "w1280-dpr2-s1": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "9600f1f33c294b771c91b3b09e718d58d45907500d92b986cf8693834b03fd73", kitSha256: "0c67321812f39c27a2ac2c0fdd17b9a9ce29feee6b8bdae1e9406bcf42d9b5b5", changed: 688 }, // maxChannelDelta: 16
        "w1280-dpr2-s1.15": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "0a482cb7e41e43f779fed9b0a58e1c3220f45540f9043877ff073b87bcebd8d2", kitSha256: "7d35197ceeddb413a596d6826cbdd40efc5f1fff80fd6e43c6bcacadddbb2aa3", changed: 684 }, // maxChannelDelta: 16
        "w1280-dpr2-s1.3": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "85fc68d8a4d7e37c471ebfde2854e3ea012007cd457ae0efc8841af83a8466a3", kitSha256: "85d1606c0c253ff6e94b0d81d2671f7b44370a6ceb792faebfd72853331bf507", changed: 684 }, // maxChannelDelta: 16
        "w1280-dpr2-s2": { v138Size: "358x64", kitSize: "358x64", v138Sha256: "231c509d2df49f68a735d37dab9c0f5aa4c669609a3e94f7cd116148b5c69f1c", kitSha256: "ed23b9f7711a1279b9e6f61282c9c48072c9feac4edb375b2c2fea9d8a6c5515", changed: 828 }, // maxChannelDelta: 89
        "w1024-dpr1-s0.8": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "bbecc13f4d9cd7a25405778f045e0ef91062257ae56dff592aa0a12e018e2a67", kitSha256: "ab42c159746adc9301ee5aa4ca7e9ef4cf97503b81f953ed370647d536c1d914", changed: 172 }, // maxChannelDelta: 16
        "w1024-dpr1-s1": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "8f85111917c77cdb05e553192ed79057d1de075d32fdf136dd8ee85d11c7b169", kitSha256: "c7d005abe17e0e8a5ae0aba1a109d0d76f69fe418ea5eb7a6674b86cffc7c9b2", changed: 172 }, // maxChannelDelta: 16
        "w1024-dpr1-s1.15": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "8eba9d2ae737b26f830292d6dde607620968aa5b536d5e82b3c3fa80ba293f72", kitSha256: "0b437406e8c3ec0b26b02d18e41ad918e423a089d35d6baf2ee4047395505b27", changed: 172 }, // maxChannelDelta: 16
        "w1024-dpr1-s1.3": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "0cae9f59b0aaafe5d2954bb4b11b7f2910ebbdbc8b18d8c4672c66efc8232357", kitSha256: "c41411cf6afd20efda917a1f10a0d579976b6d15ae4dec36a7e5f79ce20822b2", changed: 172 }, // maxChannelDelta: 16
        "w1024-dpr1-s2": { v138Size: "179x32", kitSize: "179x32", v138Sha256: "984815032ddf1bb2b110bf696d5c22d85ac5e572852da227460068548e367b63", kitSha256: "d4ec1354a8e7cee2dd16b12004c79838c6a2b53c47a2e4c81c072c2b8f588abc", changed: 238 }, // maxChannelDelta: 85
        "w1024-dpr1.25-s0.8": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "d3f4513af9a4fe4b1ba4ee24ecd825d13c1345e5300ec8b6ac1bab02769512a0", kitSha256: "4f00fed55fb599e1bc55450fbe43271639d789341a27363b5e5fd9f084482a84", changed: 428 }, // maxChannelDelta: 16
        "w1024-dpr1.25-s1": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "7c9de3fd1f5c42a298f32d30bb75a26c34ffa391be51b3c53d5ec8c54a1c26d7", kitSha256: "2d94066967c895a9e3b7b89da5d091d3c4902314b96dfd46eb2fb45c4e6e19c1", changed: 428 }, // maxChannelDelta: 16
        "w1024-dpr1.25-s1.15": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "55877b78d8040bbfc75fa3936be24eb74487ea595d91ec0b652dbd7bb27168ce", kitSha256: "d83627a2b5101147dccba8e3ba53c69460f7b65e5599114f6a7557301d315946", changed: 428 }, // maxChannelDelta: 16
        "w1024-dpr1.25-s1.3": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "dc97a832fa6fbc0a39d2f119bf1ff86e0ca95d929216bebd8169490af903484e", kitSha256: "14e7a652af8d513eb259956228bf9703b5be3cb452a3008bdf8c13773c9886d7", changed: 428 }, // maxChannelDelta: 16
        "w1024-dpr1.25-s2": { v138Size: "224x40", kitSize: "224x40", v138Sha256: "4cebbddbc6f453660db692181175ba18432d7df26c610a5e656d4fd2832ff0c1", kitSha256: "076e82f96719c137d19b21ce8ebb45add95543e00d11ac8f0959e67ed07a722c", changed: 508 }, // maxChannelDelta: 82
        "w1024-dpr1.5-s0.8": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "f5f9555ff025003728893ee302bef87dc7e2f6238512365a20c6653b6ed51a42", kitSha256: "c509b6568581b1cf97d490355049031b8e19886c0ad8962713735d95e4d0c6cd", changed: 514 }, // maxChannelDelta: 16
        "w1024-dpr1.5-s1": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "e1d790c2c9d855aad11463ea0086df14c87ec3829104f1ae094a40665885f280", kitSha256: "cbbf5603fc24b81797f8234ac478fc2b432526d3ea51c2a9383c43e99460e7a0", changed: 514 }, // maxChannelDelta: 16
        "w1024-dpr1.5-s1.15": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "b1cbf51650b28af434497b4b5d4c0b08c30ba975a8cc5d4f4254ef61f8be0a4a", kitSha256: "98bbbde300660349f8a137a4af96b7305a616cd52e0b42fbbfd5ad901eba34f5", changed: 514 }, // maxChannelDelta: 16
        "w1024-dpr1.5-s1.3": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "2e9cb7e883dcdbb9b9ff039efd9f17510c0e4c86f310d4d60a239c5cde09f0ca", kitSha256: "9f809556ab2de01cceed67c420c18dff983cb77dc1130693e41a9a43a2aeb44e", changed: 514 }, // maxChannelDelta: 16
        "w1024-dpr1.5-s2": { v138Size: "269x48", kitSize: "269x48", v138Sha256: "738ad429cebff0d1fb09f4d3d384a7a004ace8e30ed555913a564f63d7d3371f", kitSha256: "0771f5685575f3eb245f4c902ab3863405bec4d272ea7ad07589544d73d8cb79", changed: 631 }, // maxChannelDelta: 89
        "w1024-dpr2-s0.8": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "3a379ff073cc0a2e387357b993bcae94d504f2080d3baa569973af752edaed5d", kitSha256: "7e0f1117e8a004f653977e2320834f982a4646a56a76fc1b8022fa5a8c7b2188", changed: 684 }, // maxChannelDelta: 16
        "w1024-dpr2-s1": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "9600f1f33c294b771c91b3b09e718d58d45907500d92b986cf8693834b03fd73", kitSha256: "0c67321812f39c27a2ac2c0fdd17b9a9ce29feee6b8bdae1e9406bcf42d9b5b5", changed: 688 }, // maxChannelDelta: 16
        "w1024-dpr2-s1.15": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "0a482cb7e41e43f779fed9b0a58e1c3220f45540f9043877ff073b87bcebd8d2", kitSha256: "7d35197ceeddb413a596d6826cbdd40efc5f1fff80fd6e43c6bcacadddbb2aa3", changed: 684 }, // maxChannelDelta: 16
        "w1024-dpr2-s1.3": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "85fc68d8a4d7e37c471ebfde2854e3ea012007cd457ae0efc8841af83a8466a3", kitSha256: "85d1606c0c253ff6e94b0d81d2671f7b44370a6ceb792faebfd72853331bf507", changed: 684 }, // maxChannelDelta: 16
        "w1024-dpr2-s2": { v138Size: "358x64", kitSize: "358x64", v138Sha256: "231c509d2df49f68a735d37dab9c0f5aa4c669609a3e94f7cd116148b5c69f1c", kitSha256: "ed23b9f7711a1279b9e6f61282c9c48072c9feac4edb375b2c2fea9d8a6c5515", changed: 828 }, // maxChannelDelta: 89
        "w412-dpr1-s0.8": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "bbecc13f4d9cd7a25405778f045e0ef91062257ae56dff592aa0a12e018e2a67", kitSha256: "ab42c159746adc9301ee5aa4ca7e9ef4cf97503b81f953ed370647d536c1d914", changed: 172 }, // maxChannelDelta: 16
        "w412-dpr1-s1": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "8f85111917c77cdb05e553192ed79057d1de075d32fdf136dd8ee85d11c7b169", kitSha256: "c7d005abe17e0e8a5ae0aba1a109d0d76f69fe418ea5eb7a6674b86cffc7c9b2", changed: 172 }, // maxChannelDelta: 16
        "w412-dpr1-s1.15": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "8eba9d2ae737b26f830292d6dde607620968aa5b536d5e82b3c3fa80ba293f72", kitSha256: "0b437406e8c3ec0b26b02d18e41ad918e423a089d35d6baf2ee4047395505b27", changed: 172 }, // maxChannelDelta: 16
        "w412-dpr1-s1.3": { v138Size: "174x32", kitSize: "174x32", v138Sha256: "0cae9f59b0aaafe5d2954bb4b11b7f2910ebbdbc8b18d8c4672c66efc8232357", kitSha256: "c41411cf6afd20efda917a1f10a0d579976b6d15ae4dec36a7e5f79ce20822b2", changed: 172 }, // maxChannelDelta: 16
        "w412-dpr1-s2": { v138Size: "179x32", kitSize: "179x32", v138Sha256: "984815032ddf1bb2b110bf696d5c22d85ac5e572852da227460068548e367b63", kitSha256: "d4ec1354a8e7cee2dd16b12004c79838c6a2b53c47a2e4c81c072c2b8f588abc", changed: 238 }, // maxChannelDelta: 85
        "w412-dpr1.25-s0.8": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "17bb885eb032e53083319b4690f5063cbeeba2584331a24cff64c89942f9e30b", kitSha256: "08dc844431f137bf3e29a9cc43b3ba1c5be56e47498e93acbbdd2221f66f84c4", changed: 428 }, // maxChannelDelta: 16
        "w412-dpr1.25-s1": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "a4068e6421b0fa3e9e2222ab350821f91d91808475e9dd205c642fd91aac4b23", kitSha256: "ea414689fc6f4a20349f9a1eb4d005a0ca781e775f2a16cd23b3d87eac15e965", changed: 428 }, // maxChannelDelta: 16
        "w412-dpr1.25-s1.15": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "31dd8442ebbdf893309b0dba4c779c75d4b0fd152e45998730e46932cd2c7b01", kitSha256: "822054b0e1c8cff433d92ac5a1090ccc147f21dcd458eff520e0116c95f75e05", changed: 428 }, // maxChannelDelta: 16
        "w412-dpr1.25-s1.3": { v138Size: "218x40", kitSize: "218x40", v138Sha256: "3ea93433b958123e782d793f47efa39ce56bde1e8f67ea73c9b76f941eaf59a6", kitSha256: "cbd2618c73e7c8921dc38512f2e2a8fc48c0b362aff0b9c5f930cfd05d5c8377", changed: 428 }, // maxChannelDelta: 16
        "w412-dpr1.25-s2": { v138Size: "224x40", kitSize: "224x40", v138Sha256: "3697ad3b8acefb01fa341d7dc29f3637f5a5f7028e401821041705eb59302d2f", kitSha256: "076e82f96719c137d19b21ce8ebb45add95543e00d11ac8f0959e67ed07a722c", changed: 508 }, // maxChannelDelta: 82
        "w412-dpr1.5-s0.8": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "fb3aec7feef10dedda663e723ab836ac129f8e9d34d0b5aa1034eef40e43fd63", kitSha256: "c509b6568581b1cf97d490355049031b8e19886c0ad8962713735d95e4d0c6cd", changed: 514 }, // maxChannelDelta: 16
        "w412-dpr1.5-s1": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "a8b0e967e3994155075b4ea79e0475d184c0b8fba791309e252eef8750b306fc", kitSha256: "cbbf5603fc24b81797f8234ac478fc2b432526d3ea51c2a9383c43e99460e7a0", changed: 514 }, // maxChannelDelta: 16
        "w412-dpr1.5-s1.15": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "2e670c57f24e3f54bc425c4a40a0ed30a3ba519a7cdffd2a3110b74ab0b09414", kitSha256: "98bbbde300660349f8a137a4af96b7305a616cd52e0b42fbbfd5ad901eba34f5", changed: 514 }, // maxChannelDelta: 16
        "w412-dpr1.5-s1.3": { v138Size: "261x48", kitSize: "261x48", v138Sha256: "48f1f91969d439715a23fa50801a8e77403e3e39e56ed3fa7b12f56e7c910f25", kitSha256: "9f809556ab2de01cceed67c420c18dff983cb77dc1130693e41a9a43a2aeb44e", changed: 514 }, // maxChannelDelta: 16
        "w412-dpr1.5-s2": { v138Size: "269x48", kitSize: "269x48", v138Sha256: "c75d73e5f18a8dd2d7d590d029d6eae7de614a2d7e01fa736030fc71fcfdbe1d", kitSha256: "ffac0f7a710300fa025f25ad3df0904fe94aa2c2285c5d9a49ae651bb0b120e6", changed: 627 }, // maxChannelDelta: 89
        "w412-dpr2-s0.8": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "02e9b00324edb8f3c91c92fd6e14cb6b9c378260fbb351040dc4bf4a194e89ee", kitSha256: "7e0f1117e8a004f653977e2320834f982a4646a56a76fc1b8022fa5a8c7b2188", changed: 684 }, // maxChannelDelta: 16
        "w412-dpr2-s1": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "fbd671a6fa182893e412efa650c0358cc4c24fd8adba5cfd4570d89d87940174", kitSha256: "cbd77a3c208c747911a9c904d6489894ed38c16655db32817efb5ac57da09c3b", changed: 684 }, // maxChannelDelta: 16
        "w412-dpr2-s1.15": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "0e4c628c788eea8be43077f46ff505313fff7ee8c7649c14f5bc79b486b53120", kitSha256: "6f2fd055774a5b022e4e9c86aeb60d6fb70573ecdfd4dc7af64f4636f8bfb1df", changed: 688 }, // maxChannelDelta: 16
        "w412-dpr2-s1.3": { v138Size: "348x64", kitSize: "348x64", v138Sha256: "8898dc06231a9ab9cdd4cafc49331a01cb65e2872fb7c91fb7add45862d5a2a0", kitSha256: "0f33cc9439c2c23d9a8e1f271e84689e8cfecef6275b375f8cfc341ed7644411", changed: 688 }, // maxChannelDelta: 16
        "w412-dpr2-s2": { v138Size: "358x64", kitSize: "358x64", v138Sha256: "3a104f0bcb5e8d0c2a5c96e8934633fde38e6886adfc0470acfafea6df81a9f1", kitSha256: "f33c5660a6ac83b2047e59d3a40c34be6793faa4a51d55906dfd6c5a78b59ffc", changed: 867 }, // maxChannelDelta: 89
      },
    },
  ],
};
