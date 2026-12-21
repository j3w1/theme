// J3DataTable against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Compares the pure-prop J3DataTable in #examples (Examples.vue:291, "Shipping queue", stack: true, 3 rows) at rest.
// Analyst A113 / A114 / A116 confirms component-scoped 12 / 18 px table typography (html:794, D-061), J3Button bright
// sort header labels, and permanent value-only .j3-prose root line-height allowances (A50.1 / A53 / A82). Live row
// hover (#0d0707 fill + heading text on cells, plus A31 disabled no-hover) is verified directly in
// packages/ui/tests/browser/tables.spec.mjs (A114: v1.38 html:3340/3665 specificity reset shadowed live hover on
// #examples, so v1.38 only showed hover via #states .held-row-hover at html:6167).
const PERMANENT = "permanent";
const A113_LINE_HEIGHT = "Analyst A113 (A50.1 / A53 / A82): v1.38 wraps #examples .table-refresh > .j3-data-table inside .j3-prose, leaking 1.6 prose line-height (20.8 px at s1) onto .j3-data-table while the standalone kit uses body line-height (18 px at s1); inner table, cells and pixels match at 0 changed px.";
const A113_LINE_HEIGHT_CAUSE = "A113/A50.1: v1.38 .j3-prose leaks 1.6 line-height into .j3-data-table (docs page context, not component).";
const A116_STICKY_RULING = "Analyst A116 #3 (A115 sticky class, permanent; re-check on #451): w412 s2 sticky th:first-child ('Order') snaps 1 CSS px differently due to v1.38 div.viewport wholePixel() dy -0.203125; Items, State and all body rows match at 0 px.";
const A116_STICKY_CAUSE = "A116: sticky th:first-child snaps 1 CSS px differently because v1.38's docs viewport sits at dy -0.203125 (A15).";
const A117_STICKY_COMPOSITE_RULING = "Analyst A117 #3 / A112 composite (permanent; re-check on #451): w412 DPR 1.25 s2 combines A116 #3 sticky Order header snap (709 px, y=63..87) + A48 fractional-DPR toolbar switch anti-aliasing (21 px, y=15..24, x=7..45) = 730 px, 0 unassigned.";
const A117_STICKY_COMPOSITE_CAUSE = "A117 #3 composite: A116 #3 sticky Order header snap (709 px) plus A48 fractional-DPR toolbar switch anti-aliasing (21 px); mask sums match 730 px with 0 unassigned.";
const A116_NOISE_RULING = "Analyst A116 #4 / A117 #4 (temporary, wait on #451): 5 A48 fractional-DPR captures (<=1 %, <=2000 px, maxD 1-7), 2 deterministic D-076 integer-DPR delta-1 captures, and 3 A54 DPR 1.5 s2 1-device-pixel vertical shifts (dy +1, shiftedChanged 0, maxChannelDelta 0) blocked from automatic pass only because A113's ruled root line-height sets facts.valuesEqual=false; drops once #451 makes valuesEqual ignore ruled value-only allowances. Nondeterministic w412-touch-dpr1-s1.3 (0 px vs 13 delta-1 px) is unpinned per A54.2 / A117 #4 and reported apart as pending A117 gate fix.";
const A116_NOISE_CAUSE = "A116 #4: A48 fractional-DPR, deterministic D-076 integer-DPR delta-1, and A54 dy +1 (shiftedChanged 0) captures blocked by A113 allowed root line-height (tracked in #451).";

const v138 = "#examples .table-refresh > .j3-data-table";
const kit = "#parity-data-table";

const columns = [
  { key: "label", label: "Order" },
  { key: "count", label: "Items", numeric: true },
  { key: "state", label: "State" },
];

const rows = [
  { id: "R14", label: "Red labels", count: 18, state: "review", date: "Dec 12" },
  { id: "R15", label: "Packing slips", count: 8, state: "queued", date: "Dec 12" },
  { id: "R16", label: "Shelf markers", count: 42, state: "ok", date: "Dec 11" },
];

export default {
  id: "j3datatable",
  route: "/components/j3datatable/",
  v138: { hash: "j3datatable" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3DataTable",
    props: {
      id: "parity-data-table",
      stack: true,
      label: "Shipping queue",
      columns,
      rows,
    },
    width: "container",
  },
  parts: {
    root: ":scope",
    firstRow: "table tbody:first-of-type > tr:first-child",
    firstCell: "table tbody:first-of-type > tr:first-child > td:first-child",
  },
  states: {
    rest: {
      inventory: "Clickable rows (rest; live hover verified by spec per A114)",
      drive: "rest",
      v138,
      kit,
    },
  },
  allow: [
    { id: "a113-root-line-height-s0-8", ruling: A113_LINE_HEIGHT, cause: A113_LINE_HEIGHT_CAUSE, removalTrigger: PERMANENT, scale: 0.8, part: "root", property: "line-height", v138: "16.64px", kit: "14.4px" },
    { id: "a113-root-line-height-s1", ruling: A113_LINE_HEIGHT, cause: A113_LINE_HEIGHT_CAUSE, removalTrigger: PERMANENT, scale: 1, part: "root", property: "line-height", v138: "20.8px", kit: "18px" },
    { id: "a113-root-line-height-s1-15", ruling: A113_LINE_HEIGHT, cause: A113_LINE_HEIGHT_CAUSE, removalTrigger: PERMANENT, scale: 1.15, part: "root", property: "line-height", v138: "23.92px", kit: "20.7px" },
    { id: "a113-root-line-height-s1-3", ruling: A113_LINE_HEIGHT, cause: A113_LINE_HEIGHT_CAUSE, removalTrigger: PERMANENT, scale: 1.3, part: "root", property: "line-height", v138: "27.04px", kit: "23.4px" },
    { id: "a113-root-line-height-s2", ruling: A113_LINE_HEIGHT, cause: A113_LINE_HEIGHT_CAUSE, removalTrigger: PERMANENT, scale: 2, part: "root", property: "line-height", v138: "41.6px", kit: "36px" },
    {
      id: "a116-sticky-order-w412-s2",
      ruling: A116_STICKY_RULING,
      cause: A116_STICKY_CAUSE,
      removalTrigger: PERMANENT,
      state: "rest",
      pixels: {
        "w412-dpr1-s2": { v138Size: "366x245", kitSize: "366x245", v138Sha256: "f796f4f94e22c4615035c38f52fb7dcef9817328a6cf6bc85f5b5bcf7c64f788", kitSha256: "5afc2d0a95602612886b148d15439523c1ca7b51f933d49a5bc99899f1de5482", changed: 414 }, // maxChannelDelta: 255
        "w412-dpr1.5-s2": { v138Size: "549x368", kitSize: "549x368", v138Sha256: "2cb5569a9d21f07021564d3d2d2aa4b7b1909efc6c24b4e5906f2c48470d1d2e", kitSha256: "8bac60664df4d6b7ad367bc0ff7e9c69af4008867c4d65a4a0a1aec204c5220c", changed: 664 }, // maxChannelDelta: 255
        "w412-dpr2-s2": { v138Size: "732x490", kitSize: "732x490", v138Sha256: "49c0927fed11ef2ea2f74536033a215a6a81537c62416ec1ed1156dc3e68c586", kitSha256: "296c1c5438c4f9cdf2ced1a9ff5ef273c3166c7f05c07896773119276ff43b78", changed: 1240 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a117-a112-sticky-order-dpr1-25-composite",
      ruling: A117_STICKY_COMPOSITE_RULING,
      cause: A117_STICKY_COMPOSITE_CAUSE,
      removalTrigger: PERMANENT,
      state: "rest",
      pixels: {
        "w412-dpr1.25-s2": { v138Size: "458x306", kitSize: "458x306", v138Sha256: "c846c69924c49dad963da05bf05b9866f3f06bc3112074658cbb449c7335e471", kitSha256: "7ca95ea63d9982287cf866f67efeaf45fac0fbfb45b0208ff973397c7de9d4c3", changed: 730 }, // maxChannelDelta: 255 (709 sticky Order + 21 toolbar switch = 730)
      },
    },
    {
      id: "a116-raster-noise-under-a113",
      ruling: A116_NOISE_RULING,
      cause: A116_NOISE_CAUSE,
      removalTrigger: 451,
      state: "rest",
      pixels: {
        "w1024-dpr1.25-s2": { v138Size: "903x291", kitSize: "903x291", v138Sha256: "714ddc8b5adc0f35908a604223a16fc12205d83b64d0c9e9b8c2524e323f0f96", kitSha256: "130fd7831aabe81a04d4004c05a35891dc2529fc68a6bd2ee9611ae076717037", changed: 2 }, // maxChannelDelta: 1
        "w1024-dpr1.5-s2": { v138Size: "1083x350", kitSize: "1083x350", v138Sha256: "9b1f69428e51bc24ad4a4d259f1f7656fbccfab8dec7ed73dd8b444f716bd8a9", kitSha256: "f7a08fe6a0da00191137d4e7b7ce54c419f80c82c95ac7bbd727bfabf576aab1", changed: 20903 }, // A54 dy +1 shiftedChanged: 0, maxChannelDelta: 255
        "w1280-dpr1.5-s2": { v138Size: "1113x350", kitSize: "1113x350", v138Sha256: "c8801eb998d50972d549fcc5cf9ddf5f08cc193f0f0da3a0e0f448625a973689", kitSha256: "68fcd4d1dfd353375860fd7d7a7c078f2054e329bb5b57d8cdf9202cd3b7c903", changed: 21173 }, // A54 dy +1 shiftedChanged: 0, maxChannelDelta: 255
        "w1440-dpr1.5-s2": { v138Size: "1113x350", kitSize: "1113x350", v138Sha256: "2d5c336252c678e62cd6cae6adb0f3c73efeeb421e170e463631c1d1a68ee5de", kitSha256: "d3af3dae06af3bc653bcc49a29b742934a6579a03f3545e67f74343ac787a917", changed: 21172 }, // A54 dy +1 shiftedChanged: 0, maxChannelDelta: 255
        "w412-dpr1.25-s0.8": { v138Size: "458x186", kitSize: "458x186", v138Sha256: "8421d2542b93263790c277cb7bfeba60b76877703668f137483b26d7cceb4e90", kitSha256: "eabfc25d3362471f35a45f6d881845598e540d4ca1ca73d689d29dd6d426c3ab", changed: 46 }, // maxChannelDelta: 7
        "w412-dpr1.25-s1": { v138Size: "458x200", kitSize: "458x200", v138Sha256: "a5396092c515a12ddd9789881283e71605d95594ab49fb15cf5131278e2c09d3", kitSha256: "1cfc81bf8d97fc6b9a6a647f2dad48ce250fac93413e50a14ca0c5e428049fb6", changed: 33 }, // maxChannelDelta: 7
        "w412-dpr1.25-s1.15": { v138Size: "458x214", kitSize: "458x214", v138Sha256: "c21ee9f79f5effbbefd4ce7abdb924cbbf84c7ef82bea71001b266fef8239e7b", kitSha256: "d377785c38873d17f5b8d6786a7926c2a19a8248c74cf38122264d21ac7ee540", changed: 22 }, // maxChannelDelta: 3
        "w412-dpr1.25-s1.3": { v138Size: "458x226", kitSize: "458x226", v138Sha256: "45a0e3a7c4d31afa540cba4e07ebe86ad548f608e639d5945d9cf08ee91dbce7", kitSha256: "ac11245eca345606e8970dc29ed5d9e759c063ece66161aafd9fce2bbf664a19", changed: 39 }, // maxChannelDelta: 7
        "w412-touch-dpr1-s0.8": { v138Size: "370x355", kitSize: "370x355", v138Sha256: "89dd65a127113bd14e1c197e8113ca302a38f413b4e80acb1a84fdb3245ed513", kitSha256: "6a5d5bd2d3bf487872fda00a1d75b05841117cf206b91e59286c2db87ec62b55", changed: 18 }, // maxChannelDelta: 1
        "w412-touch-dpr1-s1.15": { v138Size: "370x415", kitSize: "370x415", v138Sha256: "34dc4cfb5535f4dc35b39e7db0631b615b6331b6a74cb121d177c45186adf284", kitSha256: "b3d89019fadd8ab4210f3490d1fe4c2a183142a2f25c70e4f89506afc022c890", changed: 18 }, // maxChannelDelta: 1
      },
    },
  ],
};
