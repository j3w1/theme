// J3Chip against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 2: Default, Selected, Focus, Disabled (38%) from #states (driving live hover/focus/pressed on the
// real specimens rather than the held .hold-focus copy, per A15), plus #examples filter chips with nested J3Badge
// counts, removable chip with 7 px cross, and #example violet/bright static chips.
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-chip`;
// On touch v1.38 puts a row of chips into a swipe rail, so these rows aren't always a direct child.
const countRow = "#examples .case-example .j3-cluster:not(.active-filters)";
const remRow = "#examples .case-example > .j3-cluster.active-filters";
const usageRow = "#example .usage-spec[data-example=J3Chip] .j3-cluster";

const RULING = "Analyst A511 (permanent)";
const A26_RULING = "Analyst A511 / A26.2 (permanent)";
const PLACE =
  "A59(b): v1.38's swipe rail puts the chip on part of a device pixel, so an edge row or the letters land one pixel over";
const BAR = "A511: v1.38's rail scroll bar under the chip";
const FADE = "A511: v1.38's rail fade lies over the chip's end";
const FADE_AND_BAR = `${FADE}; ${BAR}`;
const SUBPIXEL = "A26.2: v1.38's rail stands on part of a device pixel; 8 px differ by 2 steps at most";

export default {
  id: "j3chip",
  route: "/components/j3chip/",
  v138: { hash: "j3chip" },
  kit: {
    fixture: "/tests/browser/parity-labels.ts",
    component: "J3Chip",
    props: {},
  },
  parts: { root: ":scope" },
  states: {
    "default-rest": { inventory: "Default", drive: "rest", v138: stateUnit(1), kit: "#pl-chip-default" },
    "default-hover": { inventory: "Default (hover)", drive: "hover", v138: stateUnit(1), kit: "#pl-chip-default" },
    "default-focus": { inventory: "Focus", drive: "focus", v138: stateUnit(1), kit: "#pl-chip-default" },
    "selected-rest": { inventory: "Selected", drive: "rest", v138: stateUnit(2), kit: "#pl-chip-selected" },
    "selected-hover": { inventory: "Selected (D-062 hover)", drive: "hover", v138: stateUnit(2), kit: "#pl-chip-selected" },
    "selected-pressed": { inventory: "Selected (D-062 pressed)", drive: "pressed", v138: stateUnit(2), kit: "#pl-chip-selected" },
    "selected-focus": { inventory: "Selected (focus)", drive: "focus", v138: stateUnit(2), kit: "#pl-chip-selected" },
    "disabled-rest": { inventory: "Disabled (38%)", drive: "rest", v138: stateUnit(4), kit: "#pl-chip-disabled" },
    "disabled-hover": { inventory: "Disabled (38%) under pointer", drive: "hover", v138: stateUnit(4), kit: "#pl-chip-disabled" },
    "count-selected": { inventory: "Filter chip with count (selected)", drive: "rest", v138: `${countRow} > .j3-chip:nth-child(1)`, kit: "#pl-chip-count-on" },
    "count-unselected": { inventory: "Filter chip with count (unselected)", drive: "rest", v138: `${countRow} > .j3-chip:nth-child(2)`, kit: "#pl-chip-count-off" },
    removable: { inventory: "Removable chip", drive: "rest", v138: `${remRow} > .j3-chip:nth-child(1)`, kit: "#pl-chip-removable" },
    violet: { inventory: "Static chip (violet tone)", drive: "rest", v138: `${usageRow} > .j3-chip.violet`, kit: "#pl-chip-violet" },
    bright: { inventory: "Static chip (bright tone)", drive: "rest", v138: `${usageRow} > .j3-chip.bright`, kit: "#pl-chip-bright" },
  },
  // Touch only: v1.38's docs page puts these rows into a swipe rail. Hosted runs 51664551486 and 51668682697 gave the same
  // bytes.
  allow: [
    {
      id: "a511-bright-dpr1-s2-pixels", ruling: RULING, cause: FADE, removalTrigger: "permanent", state: "bright",
      pixels: { "w412-touch-dpr1-s2": { v138Size: "102x30", kitSize: "102x30", v138Sha256: "10c91e637f48684cba5cc78198a1133711433ad3ed4e1048128718654dd59d0a", kitSha256: "1731d708ef68f2daa34792adea2465db24723ee72a4fc70543a858a58266a94e", changed: 56, maxChannelDelta: 69 } },
    },
    {
      id: "a511-count-selected-dpr1-25-s0-8-pixels", ruling: RULING, cause: `${PLACE}: dx -1, dy -1.21875`, removalTrigger: "permanent", state: "count-selected",
      pixels: { "w412-touch-dpr1.25-s0.8": { v138Size: "84x38", kitSize: "84x38", v138Sha256: "d6b4ca747d588d4b3cbb5fa405efbf288108b9d3573d3ab9a1d6e129cca68e0e", kitSha256: "9b1dafa05abb0a0123811117a595fd33a60c7b792b08022b75965a4d18ca52ca", changed: 80, maxChannelDelta: 21 } },
    },
    {
      id: "a511-count-unselected-dpr1-25-s0-8-pixels", ruling: RULING, cause: `${PLACE}: dx 0, dy -1.21875`, removalTrigger: "permanent", state: "count-unselected",
      pixels: { "w412-touch-dpr1.25-s0.8": { v138Size: "84x38", kitSize: "84x38", v138Sha256: "291721070845773301a90580e0e7c2c5051e38b63aefc6c62c21bb4e2a0dade8", kitSha256: "f7c12c75eb55e61501d143baefb2813b2342229f2b03387754069dc9b66aff34", changed: 299, maxChannelDelta: 214 } },
    },
    {
      id: "a511-violet-dpr1-25-s0-8-pixels", ruling: RULING, cause: `${PLACE}: dx 0, dy -0.90625`, removalTrigger: "permanent", state: "violet",
      pixels: { "w412-touch-dpr1.25-s0.8": { v138Size: "68x38", kitSize: "68x38", v138Sha256: "10c8c3f84d534939dda6f1e4202dd8b67e37d3ac26f75bdab2d4b72493f64a73", kitSha256: "1d88f2de00d608e257b9a5cbe3edefb2cf09d05ffb45341f56be90f43a991ce8", changed: 202, maxChannelDelta: 228 } },
    },
    {
      id: "a511-bright-dpr1-25-s0-8-pixels", ruling: RULING, cause: `${PLACE}: dx 2, dy -0.90625`, removalTrigger: "permanent", state: "bright",
      pixels: { "w412-touch-dpr1.25-s0.8": { v138Size: "68x38", kitSize: "68x38", v138Sha256: "23383719e0def00ac8cd19ecca24eade1d9a9b9a382edf5e6bbbfed1b569a1ae", kitSha256: "24d6a687ee2acefc5d8ea0d50805fe51ec3ed370106e20295bcf0748509c2e37", changed: 218, maxChannelDelta: 186 } },
    },
    {
      id: "a511-count-selected-dpr1-25-s1-pixels", ruling: RULING, cause: `${PLACE}: dx -1, dy 1.296875`, removalTrigger: "permanent", state: "count-selected",
      pixels: { "w412-touch-dpr1.25-s1": { v138Size: "94x38", kitSize: "94x38", v138Sha256: "c5671d3fb4c78fbe9d1f41dd9fbbd7e83f0456ebf7b2ec6a708002c2bbd5a5bb", kitSha256: "c2f836699310ca5c09f2c4f13c7eff17a288dfa1641a0fe0021d9ff622205b10", changed: 86, maxChannelDelta: 21 } },
    },
    {
      id: "a511-count-unselected-dpr1-25-s1-pixels", ruling: RULING, cause: `${PLACE}: dx 0, dy 1.296875`, removalTrigger: "permanent", state: "count-unselected",
      pixels: { "w412-touch-dpr1.25-s1": { v138Size: "94x38", kitSize: "94x38", v138Sha256: "525e916c01852a45ba990bee3ad8a08e44e7eb4a71ba6aa13c2b3a0c863f7cbb", kitSha256: "4669351d425abe5ff821e72e93c1a0d04a292d9fdbbe05651fac5821dd6ccd7e", changed: 369, maxChannelDelta: 223 } },
    },
    {
      id: "a511-violet-dpr1-25-s1-pixels", ruling: RULING, cause: BAR, removalTrigger: "permanent", state: "violet",
      pixels: { "w412-touch-dpr1.25-s1": { v138Size: "83x38", kitSize: "83x38", v138Sha256: "d38b8b46fd475b352e7f0ef1e3effa0f80e9f41a0ef943997857c671f36c4ca0", kitSha256: "2fafabfaf9ac6754b21cb3269a6a9d7093fe956dd7114b5872442b92bc9401c8", changed: 83, maxChannelDelta: 100 } },
    },
    {
      id: "a511-bright-dpr1-25-s1-pixels", ruling: RULING, cause: BAR, removalTrigger: "permanent", state: "bright",
      pixels: { "w412-touch-dpr1.25-s1": { v138Size: "83x38", kitSize: "83x38", v138Sha256: "f33ca93e742f7420634f4700448ba0ea2915b02de3fb3627d0d95c4201c65d5f", kitSha256: "e142e791d8c00ef2a90859f7687d54043494a8c620cb37e8f747ddda973d7e93", changed: 83, maxChannelDelta: 100 } },
    },
    {
      id: "a511-count-selected-dpr1-25-s1-15-pixels", ruling: RULING, cause: `${PLACE}: dx -1, dy -0.171875`, removalTrigger: "permanent", state: "count-selected",
      pixels: { "w412-touch-dpr1.25-s1.15": { v138Size: "100x38", kitSize: "100x38", v138Sha256: "8e4ea50fe62c416917e7154e1be356519cee97d1caeedeaea69cd30f2d8d4a03", kitSha256: "c9a89cecaee4d6454f4b8dfe21c0c43937dc334b8d7cd3acf4e68f911645f5eb", changed: 99, maxChannelDelta: 21 } },
    },
    {
      id: "a511-count-unselected-dpr1-25-s1-15-pixels", ruling: RULING, cause: `${PLACE}: dx -1, dy -0.171875`, removalTrigger: "permanent", state: "count-unselected",
      pixels: { "w412-touch-dpr1.25-s1.15": { v138Size: "100x38", kitSize: "100x38", v138Sha256: "b226a47077db2885084c092c4e2b08c332be4b0e6ced7754845ef11efef09a04", kitSha256: "4f927f34f849ddaa00faf12a4a37393c3e7d7efef0fffa9ca6c969d3393be19e", changed: 92, maxChannelDelta: 38 } },
    },
    {
      id: "a511-violet-dpr1-25-s1-15-pixels", ruling: RULING, cause: BAR, removalTrigger: "permanent", state: "violet",
      pixels: { "w412-touch-dpr1.25-s1.15": { v138Size: "90x38", kitSize: "90x38", v138Sha256: "9d2ff635ea6449584f42360fca73720bc7840fee15ff8e63c121ef30a8b78002", kitSha256: "59024805b98871b01898b57b32c076799da51d3ce81b1d1c1282fcd7f58cdd40", changed: 90, maxChannelDelta: 100 } },
    },
    {
      id: "a511-bright-dpr1-25-s1-15-pixels", ruling: RULING, cause: BAR, removalTrigger: "permanent", state: "bright",
      pixels: { "w412-touch-dpr1.25-s1.15": { v138Size: "90x38", kitSize: "90x38", v138Sha256: "4c4752d71bcbf584320d278f86e033a556b2de2b74c9fc34c4d30952f859aa68", kitSha256: "8ba5191307c4a2d6146fb16f30d233b17b393e6923686a459e355d08ef362b6f", changed: 78, maxChannelDelta: 100 } },
    },
    {
      id: "a511-count-selected-dpr1-25-s1-3-pixels", ruling: RULING, cause: `${PLACE}: dx -1, dy 1.859375`, removalTrigger: "permanent", state: "count-selected",
      pixels: { "w412-touch-dpr1.25-s1.3": { v138Size: "106x38", kitSize: "106x38", v138Sha256: "8a650cdffc7a4ac41bd703c0a85562d914120d3b134f68d0add53465e93929be", kitSha256: "593d178da6c68bb3842f17eb7fccd9036e61d981186ec2831f68096ba124bcfa", changed: 97, maxChannelDelta: 21 } },
    },
    {
      id: "a511-count-unselected-dpr1-25-s1-3-pixels", ruling: RULING, cause: `${PLACE}: dx 2, dy 1.859375`, removalTrigger: "permanent", state: "count-unselected",
      pixels: { "w412-touch-dpr1.25-s1.3": { v138Size: "106x38", kitSize: "106x38", v138Sha256: "a4115554461b2146ffa1dd83b65c72e8a7e2e7c3f93dc861b2466409d38f758b", kitSha256: "8f39fae7548de614e375c913cfaf5580fe6504cecbb029aa4e1a253664407417", changed: 350, maxChannelDelta: 216 } },
    },
    {
      id: "a511-violet-dpr1-25-s1-3-pixels", ruling: RULING, cause: BAR, removalTrigger: "permanent", state: "violet",
      pixels: { "w412-touch-dpr1.25-s1.3": { v138Size: "98x38", kitSize: "98x38", v138Sha256: "ae3006cd5063eea155baf4f78397e20a09fbd3ba88604480ea7d9f028a197fbd", kitSha256: "72580a69d251806589a6d7e0c1b78f36c19c398e979c1214d40ae6e4ece5fcf5", changed: 98, maxChannelDelta: 100 } },
    },
    {
      id: "a511-count-selected-dpr1-25-s2-pixels", ruling: RULING, cause: `${PLACE}: dx -1, dy -0.015625`, removalTrigger: "permanent", state: "count-selected",
      pixels: { "w412-touch-dpr1.25-s2": { v138Size: "131x38", kitSize: "131x38", v138Sha256: "befd8612c952d874a04ace44eea6c08d8d5a04db42ba049d469ef686b85fdce4", kitSha256: "725be273107fe6e796f9a0917a91401ad60b8b4bc2e78c5bcc9a4c35ae1ce3b5", changed: 136, maxChannelDelta: 21 } },
    },
    {
      id: "a511-count-unselected-dpr1-25-s2-pixels", ruling: RULING, cause: `${PLACE}: dx 2, dy -0.015625`, removalTrigger: "permanent", state: "count-unselected",
      pixels: { "w412-touch-dpr1.25-s2": { v138Size: "131x38", kitSize: "131x38", v138Sha256: "c0c73d0c6286e9cc03f67d1911842c6dc8aec4a8f3f1ceeec40c897d24741189", kitSha256: "5f38165865d5d0e94cdbe5dcf8aac21e8051286e847cd4bac6921abe03c212a1", changed: 422, maxChannelDelta: 227 } },
    },
    {
      id: "a511-bright-dpr1-25-s2-pixels", ruling: RULING, cause: FADE_AND_BAR, removalTrigger: "permanent", state: "bright",
      pixels: { "w412-touch-dpr1.25-s2": { v138Size: "128x38", kitSize: "128x38", v138Sha256: "6f7f6ffebf669d5d7d715597ebb439b6b14d9be011fa25005c4c05caac9a205b", kitSha256: "0a30f7bf2319350cb1011756d6cbc50fb0d9ffedd923430f924343aff40090e2", changed: 98, maxChannelDelta: 100 } },
    },
    {
      id: "a511-count-unselected-dpr1-5-s0-8-pixels", ruling: RULING, cause: `${PLACE}: dx 0, dy 0.78125`, removalTrigger: "permanent", state: "count-unselected",
      pixels: { "w412-touch-dpr1.5-s0.8": { v138Size: "101x45", kitSize: "101x45", v138Sha256: "4a387ab90164cfa90607a18d335ce76c87a98c3e31833e4db66cb523ff9ee736", kitSha256: "f005dcad48194be0e8225545c3d8a0c3b6e90931c86c35b957ab084a771ed4d8", changed: 352, maxChannelDelta: 223 } },
    },
    {
      id: "a511-violet-dpr1-5-s0-8-pixels", ruling: RULING, cause: `${PLACE}: dx 0, dy -0.90625`, removalTrigger: "permanent", state: "violet",
      pixels: { "w412-touch-dpr1.5-s0.8": { v138Size: "81x45", kitSize: "81x45", v138Sha256: "d97f22966f6785f6ef2179f38fef773baae0d854de77218df67bc3627f679c45", kitSha256: "bc8c58db1b799f92d0b526e402db16b3ca4fef4bf35947c0eecbb4cc2000fa87", changed: 234, maxChannelDelta: 251 } },
    },
    {
      id: "a511-bright-dpr1-5-s0-8-pixels", ruling: RULING, cause: `${PLACE}: dx 0, dy -0.90625`, removalTrigger: "permanent", state: "bright",
      pixels: { "w412-touch-dpr1.5-s0.8": { v138Size: "81x45", kitSize: "81x45", v138Sha256: "9f1a6ce4eebdd4db020492a3938eaac1798093a1ae1fdafa4b0bac94116a1601", kitSha256: "10ef0fd00bc6227db2a5cbfc5a2ec64529f7695cf7a5b110ddde6e8278dd979a", changed: 276, maxChannelDelta: 240 } },
    },
    {
      id: "a511-count-unselected-dpr1-5-s1-pixels", ruling: RULING, cause: `${PLACE}: dx 0, dy -0.703125`, removalTrigger: "permanent", state: "count-unselected",
      pixels: { "w412-touch-dpr1.5-s1": { v138Size: "113x45", kitSize: "113x45", v138Sha256: "b9161d0d931000ecdcf351a1887b000afa14db4564a7f694e135f9aefbc098c7", kitSha256: "f492bfc0bddd7c90f7d2060b2b2b5cfce9900bfbb2afd512198e09cd7ca31e40", changed: 293, maxChannelDelta: 226 } },
    },
    {
      id: "a511-count-unselected-dpr1-5-s1-3-pixels", ruling: RULING, cause: `${PLACE}: dx 0, dy -0.140625`, removalTrigger: "permanent", state: "count-unselected",
      pixels: { "w412-touch-dpr1.5-s1.3": { v138Size: "128x45", kitSize: "128x45", v138Sha256: "5910aeacc63918500bae1cf9fbdb1e04e0811a025eb2c0626e39a8f888f782d9", kitSha256: "5835ec418273235faf6789ffb8cfef4371c3cc3a9b557d72fcd41fcad2d301b6", changed: 323, maxChannelDelta: 201 } },
    },
    {
      id: "a511-count-unselected-dpr1-5-s2-pixels", ruling: RULING, cause: `${PLACE}: dx 0, dy -0.015625`, removalTrigger: "permanent", state: "count-unselected",
      pixels: { "w412-touch-dpr1.5-s2": { v138Size: "158x45", kitSize: "158x45", v138Sha256: "815fdc11335a607b4e46a31f330e42aab507b586772fc3ddcac67087f689c932", kitSha256: "8ce65f083dc833ac429dc5d410d073e8a04260e87d608066f2f2da0962ef3080", changed: 377, maxChannelDelta: 226 } },
    },
    {
      id: "a511-bright-dpr1-5-s2-pixels", ruling: RULING, cause: FADE, removalTrigger: "permanent", state: "bright",
      pixels: { "w412-touch-dpr1.5-s2": { v138Size: "153x45", kitSize: "153x45", v138Sha256: "7eab4b550c3006bfdbac72e1ff00bc336e4a37c007ead89530f3bb47ee1acf8f", kitSha256: "b46d425dc8538631b2114c49628f403f2f645d98d186851806897af9a10edb89", changed: 128, maxChannelDelta: 60 } },
    },
    {
      id: "a511-count-unselected-dpr2-s1-pixels", ruling: A26_RULING, cause: SUBPIXEL, removalTrigger: "permanent", state: "count-unselected",
      pixels: { "w412-touch-dpr2-s1": { v138Size: "150x60", kitSize: "150x60", v138Sha256: "3f205209097b04561c628267dfdd9e72428135bc2b7a969adb03c8884fe1eee7", kitSha256: "99b85ce1d7f5e1c81d96c1f8d5b68b9fd78345e0fb273ad6a1efba55d27fa510", changed: 8, maxChannelDelta: 2 } },
    },
    {
      id: "a511-bright-dpr2-s2-pixels", ruling: RULING, cause: FADE, removalTrigger: "permanent", state: "bright",
      pixels: { "w412-touch-dpr2-s2": { v138Size: "204x60", kitSize: "204x60", v138Sha256: "e3a287a3ee1fb6689756fac55d2af557c0bc0b454c55a809002e37ab4467d25d", kitSha256: "6c9f6e4e24402536c711bc37ed09787ada81afdb39cccfd005e14e261ecf9018", changed: 216, maxChannelDelta: 71 } },
    },
  ],
};
