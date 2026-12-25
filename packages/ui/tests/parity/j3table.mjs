// J3Table against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Analyst A113 / A114 / A116 (A15): compares both un-hugged full-width #example .table-sample specimens from
// ComponentSample.vue ("Today's pickups" 4-row hairline table and "Weekly dispatches" 8-row zebra table) through
// parity-table.ts (rendering J3Status size="sm" in the state #cell slot). #states .hug-table (html:6168) and
// #examples .table-states (html:6123, Examples.vue:290, 240 px CSS Grid) are docs-page layout (not comparable: docs
// grid, A15; tracked in #451); empty and loading computed values are verified directly in
// packages/ui/tests/browser/tables.spec.mjs (A47.2 / A53 route).
const PERMANENT = "permanent";
const A71_RULING = "Analyst A116 #1 / A71 (2)+(3) / decision 134: J3ScrollArea hides its coarse-pointer horizontal scroll indicator at rest instead of v1.38's red rest thumb (html:5192); scrollbar-strip pixels only (bottom 4 px).";
const A71_CAUSE = "decision 134: no touch scrollbar at rest; v1.38 drew desktop scrollbars under touch emulation.";
const A117_ZEBRA_COMPOSITE_RULING = "Analyst A117 #2 / A112 composite (permanent; verified via packages/ui/tests/parity/tools/table-mask-attribution.mjs): zebra-8 w412-touch fractional DPR combines decision 134/A71 bottom scrollbar strip + A48 fractional-DPR sticky first-column zebra row-edge seams (valuesEqual and rectsEqual; DPR 1.25: 1896 scrollbar + 671 sticky zebra edge = 2567 px, 0 unassigned; DPR 1.5: 2728 scrollbar + 675 sticky zebra edge = 3403 px, 0 unassigned).";
const A117_ZEBRA_COMPOSITE_CAUSE = "A117 #2 composite: decision 134 touch scrollbar strip (1896 px at DPR 1.25, 2728 px at DPR 1.5) plus A48 fractional-DPR sticky first-column zebra row-edge seams (671 px at DPR 1.25, 675 px at DPR 1.5); mask sums match totals with 0 unassigned.";
const A116_SVG_S4_RULING = "Analyst A116 #2 (A115 class, permanent; re-check on #451 placement pass-through): J3Status failed SVG icon raster phase on static-4 at DPR 1 s2 from v1.38 div.viewport wholePixel() dy +0.34375 px offset; values and rects equal, all changed pixels inside that one SVG.";
const A116_SVG_S4_CAUSE = "A116/A115: J3Status SVG icon raster phase on static-4 at DPR 1 s2; v1.38 div.viewport sits at wholePixel() dy +0.34375 px (A15) while kit renders at a whole pixel.";
const A116_SVG_Z8_RULING = "Analyst A116 #2 (A115 class, permanent; re-check on #451 placement pass-through): J3Status queued SVG icon raster phase on zebra-8 at DPR 1 s2 from v1.38 div.viewport wholePixel() dy -0.453125 px offset; values and rects equal, all changed pixels inside that one SVG.";
const A116_SVG_Z8_CAUSE = "A116/A115: J3Status SVG icon raster phase on zebra-8 at DPR 1 s2; v1.38 div.viewport sits at wholePixel() dy -0.453125 px (A15) while kit renders at a whole pixel.";

const sample1 = "#example .table-sample:nth-of-type(1) > .j3-table-wrap";
const sample2 = "#example .table-sample:nth-of-type(2) > .j3-table-wrap";
const kit = "#parity-table";

const columns = [
  { key: "id", label: "Order" },
  { key: "city", label: "City" },
  { key: "state", label: "State" },
  { key: "boxes", label: "Boxes", numeric: true },
];

const rows = [
  { id: "R14", city: "Arequipa", boxes: 18, state: "working" },
  { id: "R15", city: "Lima", boxes: 6, state: "review" },
  { id: "R16", city: "Cusco", boxes: 25, state: "failed" },
  { id: "R17", city: "Piura", boxes: 12, state: "ok" },
  { id: "R18", city: "Tacna", boxes: 4, state: "queued" },
  { id: "R19", city: "Iquitos", boxes: 16, state: "idle" },
  { id: "R20", city: "Trujillo", boxes: 9, state: "working" },
  { id: "R21", city: "Chiclayo", boxes: 21, state: "ok" },
];

const A456_ROW_RULING = "Analyst A456 (1) (permanent): a disabled table row stays dimmed as a whole; only that row's title and amount differ, all boxes are equal.";
const A456_ROW_CAUSE = "A456: v1.38's table dims only the amount of a disabled row; ours dims the whole row once, as v1.38's list rows do (html:999, 1817).";
const A456_TEXT_RULING = "Analyst A456 (2) (A368, A82; permanent): the wrapper takes the docs text's size and line height in v1.38; no box and no pixel moves.";
const A456_TEXT_CAUSE = "A368/A82: v1.38's docs text style reaches the table's wrapper (docs page context, not component).";

export default {
  id: "j3table",
  route: "/components/j3table/",
  v138: { hash: "j3table" },
  kit: {
    fixture: "/tests/browser/parity-table.ts",
    component: "J3Table",
    props: {
      id: "parity-table",
      columns,
    },
    width: "container",
  },
  parts: {
    root: ":scope",
    table: "table",
    firstRow: "table tbody:first-of-type > tr:first-child",
    firstCell: "table tbody:first-of-type > tr:first-child > td:first-child",
  },
  states: {
    "static-4": {
      inventory: "Static rows (4 rows, hairline dividers, un-hugged #example per A113 / A114)",
      drive: "rest",
      v138: sample1,
      kit,
      props: {
        label: "Today",
        rows: rows.slice(0, 4),
      },
    },
    "zebra-8": {
      inventory: "Static rows (8 rows, zebra stripes from 6 rows, un-hugged #example per A113 / A114)",
      drive: "rest",
      v138: sample2,
      kit,
      props: {
        label: "This week",
        rows,
      },
    },
    money: {
      inventory: "Amounts drawn by the table itself, in and out, one row disabled (A450)",
      drive: "rest",
      v138Hash: "j3money",
      v138: "#examples .movement-list ~ .j3-table-wrap",
      kit,
      parts: {
        amount: "table tbody:first-of-type > tr:first-child .j3-money",
        disabledAmount: "table tbody:first-of-type > tr:nth-child(4) .j3-money",
      },
      props: {
        label: "Statement",
        columns: [
          { key: "title", label: "Entry" },
          { key: "amount", label: "Amount (USD)", numeric: true },
        ],
        rows: [
          { id: 1, title: "Loan", amount: 1800, kind: "loan" },
          { id: 2, title: "Fee", amount: 20, kind: "fee", direction: "out" },
          { id: 3, title: "Refund", amount: 80, kind: "refund", direction: "in" },
          { id: 4, title: "Unavailable", amount: 420, disabled: true },
        ],
      },
    },
  },
  allow: [
    ...[
      ["static-4", 1024],
      ["zebra-8", 1024],
      ["zebra-8", 1280],
      ["zebra-8", 1440],
    ].map(([state, width]) => ({
      id: `a54-${state}-w${width}-dpr1-5-s2-shift`,
      ruling:
        "Analyst A54 + A55.1: 1-device-pixel vertical compositor shift at DPR 1.5 scale 2 (v1.38 div.viewport shifted to align on an even step; 0 changed pixels after dy +1 shift)",
      cause:
        "At DPR 1.5 scale 2, v1.38's scroll container shifts by a fractional CSS offset to align on an even step, rasterising the whole table 1 device pixel lower than the unshifted kit crop; every value, rect, and shifted overlap pixel matches (0 changed).",
      removalTrigger: PERMANENT,
      state,
      width,
      dpr: 1.5,
      scale: 2,
      touch: false,
      shift: { dx: 0, dy: 1 },
    })),
    {
      id: "a116-a71-static-4-touch-scrollbar-s2",
      ruling: A71_RULING,
      cause: A71_CAUSE,
      removalTrigger: PERMANENT,
      state: "static-4",
      pixels: {
        "w412-touch-dpr1-s2": { v138Size: "396x251", kitSize: "396x251", v138Sha256: "96706f5b27392661dc8d687f66393141b49a4831fe9d1631043d400edd2bb7c3", kitSha256: "c7fe1de3c0d7576a0d16bd97997222aed84b42c7cd51ccde9d14073730dfed8b", changed: 1212 }, // maxChannelDelta: 200
        "w412-touch-dpr1.25-s2": { v138Size: "495x314", kitSize: "495x314", v138Sha256: "2cbddda22ea991ccbf324415fc70f61d9d3ede3b7f1cb094885dc8e81ef7d1fb", kitSha256: "6e0c45247781e2328a8b8f7a3047ac7583d4e12c7b6c46c01e0354f5fe8d8d0d", changed: 2275 }, // maxChannelDelta: 200
        "w412-touch-dpr1.5-s2": { v138Size: "594x377", kitSize: "594x377", v138Sha256: "9873a0d1e6ce1f12207b867788a2c4d917c66b1537e18fe7a4877a060cf97720", kitSha256: "1ce9a0eddcbf8c67ba4a51d561a55f74b7f09f6d7a91636381495f5fd94478e3", changed: 3183 }, // maxChannelDelta: 200
        "w412-touch-dpr2-s2": { v138Size: "792x502", kitSize: "792x502", v138Sha256: "45af081aa9359ce37da6b772b2c7c2295cf4fdc4e557045895985d8a10ae7fe9", kitSha256: "276ec59fc6cbe365cd5090fc4dc23999b784fdf64f1cf25ecfae8f9b395fa36c", changed: 4844 }, // maxChannelDelta: 200
      },
    },
    {
      id: "a116-a71-zebra-8-touch-scrollbar-s2",
      ruling: A71_RULING,
      cause: A71_CAUSE,
      removalTrigger: PERMANENT,
      state: "zebra-8",
      pixels: {
        "w412-touch-dpr1-s2": { v138Size: "396x437", kitSize: "396x437", v138Sha256: "20a22833b6e5b1f8b50140b79ef005f55866ca3f5543c43b0e85f7a44a652f13", kitSha256: "9fc656c604fb40faa16d6c2577919b50d12fbacd46218cd76a9be4a51c018303", changed: 1301 }, // maxChannelDelta: 200
        "w412-touch-dpr2-s2": { v138Size: "792x874", kitSize: "792x874", v138Sha256: "57ff991364f6131158783d013c99df7e5e6c38e91a0439fcb11a142e8d602bde", kitSha256: "89fc972c1d60c551b5339159f3b3e7e667885d21473f8f96de70d0f177cf161f", changed: 5200 }, // maxChannelDelta: 200
      },
    },
    {
      id: "a117-a112-zebra-8-touch-composite-s2",
      ruling: A117_ZEBRA_COMPOSITE_RULING,
      cause: A117_ZEBRA_COMPOSITE_CAUSE,
      removalTrigger: PERMANENT,
      state: "zebra-8",
      pixels: {
        "w412-touch-dpr1.25-s2": { v138Size: "495x546", kitSize: "495x546", v138Sha256: "f6ef924696ccb86cd702b0ec58562234d2f4978f7cf30beda63486c10647d602", kitSha256: "1746d52d27d9551eab0f98f1a06777d9b7736b86aaa5b2b0b8b52c97f14e7329", changed: 2567 }, // maxChannelDelta: 200 (1896 scrollbar + 671 sticky zebra edge = 2567)
        "w412-touch-dpr1.5-s2": { v138Size: "594x656", kitSize: "594x656", v138Sha256: "7cd3e267b0a423da761cacb97667bb21ffafb7975320cd9b6ef906ecf8119367", kitSha256: "4210265f8e24c80338841eb600e421743d8fe4c70798e15a2389d70aff5e2b9d", changed: 3403 }, // maxChannelDelta: 200 (2728 scrollbar + 675 sticky zebra edge = 3403)
      },
    },
    {
      id: "a116-a115-static-4-status-svg-dpr1-s2",
      ruling: A116_SVG_S4_RULING,
      cause: A116_SVG_S4_CAUSE,
      removalTrigger: PERMANENT,
      state: "static-4",
      pixels: {
        "w1024-dpr1-s2": { v138Size: "748x239", kitSize: "748x239", v138Sha256: "18d2d04ffd09f787f3d1dcdc84e603a56216c63c3516a0dde6772c6468ce7e1b", kitSha256: "61a60d3044a492a04ce7056b6abecbc97e251ba91139038b02bce87b14ee6688", changed: 43 }, // maxChannelDelta: 14
        "w1280-dpr1-s2": { v138Size: "768x239", kitSize: "768x239", v138Sha256: "6234a3c17a8c2e4c6f7662abcfa16eb7755277ba0b6115d85d9592596c636e98", kitSha256: "f6a4de0715c0c845c4d39d9a3dd06a78dc62eaf6fef1f9146dbf08509201e888", changed: 46 }, // maxChannelDelta: 14
        "w1440-dpr1-s2": { v138Size: "768x239", kitSize: "768x239", v138Sha256: "6234a3c17a8c2e4c6f7662abcfa16eb7755277ba0b6115d85d9592596c636e98", kitSha256: "f6a4de0715c0c845c4d39d9a3dd06a78dc62eaf6fef1f9146dbf08509201e888", changed: 46 }, // maxChannelDelta: 14
      },
    },
    {
      id: "a116-a115-zebra-8-status-svg-dpr1-s2",
      ruling: A116_SVG_Z8_RULING,
      cause: A116_SVG_Z8_CAUSE,
      removalTrigger: PERMANENT,
      state: "zebra-8",
      pixels: {
        "w1024-dpr1-s2": { v138Size: "748x425", kitSize: "748x425", v138Sha256: "7fe9b9b0cf5e18dc346a1dd99219683f19cfd8a26059a5da07f85280b8de37f9", kitSha256: "4977728aeb2643dbc455fa5fd8f531f8116587a45a8c006fe8f722cede253a60", changed: 18 }, // maxChannelDelta: 17
        "w1280-dpr1-s2": { v138Size: "768x425", kitSize: "768x425", v138Sha256: "92cacf72315add9e8858f211b495f5b77efcf686d5554411faab5cb42253aee5", kitSha256: "2d9fcfb1a17f374afdf9978ca9bd991230fb632fd1dec05febec1eee376cef8b", changed: 18 }, // maxChannelDelta: 17
        "w1440-dpr1-s2": { v138Size: "768x425", kitSize: "768x425", v138Sha256: "92cacf72315add9e8858f211b495f5b77efcf686d5554411faab5cb42253aee5", kitSha256: "2d9fcfb1a17f374afdf9978ca9bd991230fb632fd1dec05febec1eee376cef8b", changed: 18 }, // maxChannelDelta: 17
      },
    },
    { id: "a456-money-disabled-opacity", ruling: A456_ROW_RULING, cause: A456_ROW_CAUSE, removalTrigger: PERMANENT, state: "money", part: "disabledAmount", property: "opacity", v138: "0.38", kit: "1" },
    ...[
      [0.8, "10.4px", "9.2px", "16.64px", "13.8px"], [1, "13px", "11.5px", "20.8px", "17.25px"], [1.15, "14.95px", "13.225px", "23.92px", "19.8375px"],
      [1.3, "16.9px", "14.95px", "27.04px", "22.425px"], [2, "26px", "23px", "41.6px", "34.5px"],
    ].flatMap(([scale, v138Size, kitSize, v138Leading, kitLeading]) => [["font-size", v138Size, kitSize], ["line-height", v138Leading, kitLeading]].map(([property, v138Value, kitValue]) => ({
      id: `a456-money-root-${property}-s${String(scale).replace(".", "-")}`,
      ruling: A456_TEXT_RULING, cause: A456_TEXT_CAUSE, removalTrigger: PERMANENT, state: "money", scale, part: "root", property, v138: v138Value, kit: kitValue,
    }))),
    {
      id: "a456-money-disabled-row",
      ruling: A456_ROW_RULING,
      cause: A456_ROW_CAUSE,
      removalTrigger: PERMANENT,
      state: "money",
      pixels: {
        "w1024-dpr1-s0.8": { v138Size: "722x142", kitSize: "722x142", v138Sha256: "8f79179e14c0665ddc1da34a8336efa55e9b119144a7b176c72ed04c5d19614e", kitSha256: "02424e1462ccd4b235dce3cce20bd477918b2c0c128aac44932702dd592615d6", changed: 387 }, // maxChannelDelta: 138
        "w1024-dpr1-s1": { v138Size: "722x164", kitSize: "722x164", v138Sha256: "8515714145da24ad7161521a25a31728c3fd2e10ddfe75b453eac35b36556793", kitSha256: "b8af5447f6dcc459b6b247be60242fdad574e765b8f4e86a32d12aff1c63e297", changed: 572 }, // maxChannelDelta: 145
        "w1024-dpr1-s1.15": { v138Size: "722x173", kitSize: "722x173", v138Sha256: "d1855455d24ce592336dae6a9e97cbeb76a33abfe5394c4acf3e0632099d3130", kitSha256: "9ce8b9d5ce3ed285ab0129acceda2227b10311f99ade35430445748c0893278b", changed: 721 }, // maxChannelDelta: 145
        "w1024-dpr1-s1.3": { v138Size: "722x191", kitSize: "722x191", v138Sha256: "e935046f4b57a4e20e99158833c57e06952c18ac332155615d893efddeb74fa9", kitSha256: "d432940bdc843e0a85134fd53f968f11b3fb7eefba0d1fb550c17051777dd800", changed: 821 }, // maxChannelDelta: 145
        "w1024-dpr1-s2": { v138Size: "722x253", kitSize: "722x253", v138Sha256: "251539d21ccdf68c3daeae6e166cc144b154e0552b79dae1528e43955ac3f4c4", kitSha256: "5af6fcb92e635da1295c27b002a96bef4bb15667a4964c42d01682428fc4f750", changed: 1857 }, // maxChannelDelta: 145
        "w1024-dpr1.25-s2": { v138Size: "903x316", kitSize: "903x316", v138Sha256: "5cf75918d7ffdb195645737796336aab4aa118248d87f8ca89bbcd18fa41e85c", kitSha256: "272e73f90ba50137b4c4f78491e548c27938f07a70e83839ac394dc0702b061b", changed: 2783 }, // maxChannelDelta: 145
        "w1024-dpr2-s0.8": { v138Size: "1444x284", kitSize: "1444x284", v138Sha256: "a5177cfac343be57a989abcb0a001ed27e1ef4171c3d041decc80ae7b85411ff", kitSha256: "e2222633efdbbcbaadb6d7650ad666859477833405f2e444edbcdcd84b10e932", changed: 688 }, // maxChannelDelta: 144
        "w1024-dpr2-s1": { v138Size: "1444x328", kitSize: "1444x328", v138Sha256: "663f41bd0c7cca424335d65ba5baa0c6441ac5728ef8da9a7b7d5b7aaed57a44", kitSha256: "af29de7d137ec7c3dc464b07faff32423b4c5456ac21d07fcaf8b3105b9380eb", changed: 1030 }, // maxChannelDelta: 144
        "w1024-dpr2-s1.15": { v138Size: "1444x346", kitSize: "1444x346", v138Sha256: "eaa38b7c6f4fa14bc8f6db8a406e381edfe22ca0b84d750cb7969a762e6c8aef", kitSha256: "51fdde710cab2d0ad1be7e653e4e419e3745e6245f7acd72243e051378d28141", changed: 1298 }, // maxChannelDelta: 144
        "w1024-dpr2-s1.3": { v138Size: "1444x382", kitSize: "1444x382", v138Sha256: "dc1660d972b491af8d16ebe932eb9a73042fa1b9afb9e5389d1e6c1dc74cfad3", kitSha256: "b3c41816b256867e09fc8a98089ac6b91fac13d62920a9de5e3bbcbbf9ac15fb", changed: 1661 }, // maxChannelDelta: 144
        "w1024-dpr2-s2": { v138Size: "1444x506", kitSize: "1444x506", v138Sha256: "3d8c1a8dd5eccac17d61e8584f8fb38570e760655960c4790fa5f5dcb0a3a761", kitSha256: "27dc347270e7c943fc6db19e5022ec7c45237b6a73e67aaa1fb9453ad2153bce", changed: 3487 }, // maxChannelDelta: 144
        "w1280-dpr1-s0.8": { v138Size: "742x142", kitSize: "742x142", v138Sha256: "dc0619526b5bf45cced2fca6e0649f890e2e03546efca0b580cd7937b484ab7b", kitSha256: "38fd2fbefdcf060dfae193181fb8509550eb8048ae976c6b4025c222b26b0127", changed: 387 }, // maxChannelDelta: 138
        "w1280-dpr1-s1": { v138Size: "742x164", kitSize: "742x164", v138Sha256: "74c184733e6bcfa3a0deba3d40088a552f1814483488ae8f4bc6895fd8c1f8bd", kitSha256: "d843faa6cfe58d8c6d14aea53a058ef50364ce74408238f6e927a39966213bea", changed: 572 }, // maxChannelDelta: 145
        "w1280-dpr1-s1.15": { v138Size: "742x173", kitSize: "742x173", v138Sha256: "99e4e7b137376cd5de353949c491c277007ccad143f8ca31086880910f6e7ffe", kitSha256: "b896b7094dbde4cc85f330b60f5158ea2a0610ed42bd112a360fe1ee082c829b", changed: 721 }, // maxChannelDelta: 145
        "w1280-dpr1-s1.3": { v138Size: "742x191", kitSize: "742x191", v138Sha256: "9d4d8f0ff9249a8f494e6deb416440c4ff43f12197c173603908c8a47a794db4", kitSha256: "b5cdfecd7a74e7ea918aab28936b1214897aedafcceb070b1ea50a7fb961890a", changed: 821 }, // maxChannelDelta: 145
        "w1280-dpr1-s2": { v138Size: "742x253", kitSize: "742x253", v138Sha256: "98f3207675ed5ef08706342504d95cc2e6e10ccacab8dbd43ece682c0fedc7ad", kitSha256: "4883081e6b6e57366bdda568d5e13952f8faebac755fe37c105c4314cfa827ab", changed: 1857 }, // maxChannelDelta: 145
        "w1280-dpr2-s0.8": { v138Size: "1484x284", kitSize: "1484x284", v138Sha256: "6ce63c7293072dd3a2898df6e51b799befcc5ea6a6f026cd74b0d48e73c89864", kitSha256: "b9a2275552080caecda9e16ff35f21ddf0b77ff7f7bcbe17e8621fea25b7aa48", changed: 688 }, // maxChannelDelta: 144
        "w1280-dpr2-s1": { v138Size: "1484x328", kitSize: "1484x328", v138Sha256: "7b93226e8643d7318ec5a9c0c5c15ddd332144cbc4649f2a196bdc5961ca49e8", kitSha256: "ee59476928cf9a4f898f9522ff1c8b3e2401b0b27daf4bb762273a1406ac3ab1", changed: 1030 }, // maxChannelDelta: 144
        "w1280-dpr2-s1.15": { v138Size: "1484x346", kitSize: "1484x346", v138Sha256: "27c82f662fce315e9611fe080afa8ba6d7b11c24948f2976a30d7fdd5d0efc6e", kitSha256: "190a308f50672765e37995d34d7593e9bb52fe74c4f40855efc2e8b13654a974", changed: 1298 }, // maxChannelDelta: 144
        "w1280-dpr2-s1.3": { v138Size: "1484x382", kitSize: "1484x382", v138Sha256: "5a2dcaa1e558e0c6979df3fac43606bc78cf16cb76b75af923c911bff38f97cf", kitSha256: "0089138200b72c2f820aa56579842f29c4cca214b1c254cc8f8a2e5d3f9e3867", changed: 1661 }, // maxChannelDelta: 144
        "w1280-dpr2-s2": { v138Size: "1484x506", kitSize: "1484x506", v138Sha256: "d8b8c834498cb4f3de979864fdbc72cb8ff6e79ffd373fbeb5e5bf1edee92504", kitSha256: "cadccccd6294e61f5fe8c041077b8cc9cbe6f706e14cb807b0986e4f857dccd9", changed: 3487 }, // maxChannelDelta: 144
        "w1440-dpr1-s0.8": { v138Size: "742x142", kitSize: "742x142", v138Sha256: "dc0619526b5bf45cced2fca6e0649f890e2e03546efca0b580cd7937b484ab7b", kitSha256: "38fd2fbefdcf060dfae193181fb8509550eb8048ae976c6b4025c222b26b0127", changed: 387 }, // maxChannelDelta: 138
        "w1440-dpr1-s1": { v138Size: "742x164", kitSize: "742x164", v138Sha256: "74c184733e6bcfa3a0deba3d40088a552f1814483488ae8f4bc6895fd8c1f8bd", kitSha256: "d843faa6cfe58d8c6d14aea53a058ef50364ce74408238f6e927a39966213bea", changed: 572 }, // maxChannelDelta: 145
        "w1440-dpr1-s1.15": { v138Size: "742x173", kitSize: "742x173", v138Sha256: "99e4e7b137376cd5de353949c491c277007ccad143f8ca31086880910f6e7ffe", kitSha256: "b896b7094dbde4cc85f330b60f5158ea2a0610ed42bd112a360fe1ee082c829b", changed: 721 }, // maxChannelDelta: 145
        "w1440-dpr1-s1.3": { v138Size: "742x191", kitSize: "742x191", v138Sha256: "9d4d8f0ff9249a8f494e6deb416440c4ff43f12197c173603908c8a47a794db4", kitSha256: "b5cdfecd7a74e7ea918aab28936b1214897aedafcceb070b1ea50a7fb961890a", changed: 821 }, // maxChannelDelta: 145
        "w1440-dpr1-s2": { v138Size: "742x253", kitSize: "742x253", v138Sha256: "98f3207675ed5ef08706342504d95cc2e6e10ccacab8dbd43ece682c0fedc7ad", kitSha256: "4883081e6b6e57366bdda568d5e13952f8faebac755fe37c105c4314cfa827ab", changed: 1857 }, // maxChannelDelta: 145
        "w1440-dpr2-s0.8": { v138Size: "1484x284", kitSize: "1484x284", v138Sha256: "6ce63c7293072dd3a2898df6e51b799befcc5ea6a6f026cd74b0d48e73c89864", kitSha256: "b9a2275552080caecda9e16ff35f21ddf0b77ff7f7bcbe17e8621fea25b7aa48", changed: 688 }, // maxChannelDelta: 144
        "w1440-dpr2-s1": { v138Size: "1484x328", kitSize: "1484x328", v138Sha256: "7b93226e8643d7318ec5a9c0c5c15ddd332144cbc4649f2a196bdc5961ca49e8", kitSha256: "ee59476928cf9a4f898f9522ff1c8b3e2401b0b27daf4bb762273a1406ac3ab1", changed: 1030 }, // maxChannelDelta: 144
        "w1440-dpr2-s1.15": { v138Size: "1484x346", kitSize: "1484x346", v138Sha256: "27c82f662fce315e9611fe080afa8ba6d7b11c24948f2976a30d7fdd5d0efc6e", kitSha256: "190a308f50672765e37995d34d7593e9bb52fe74c4f40855efc2e8b13654a974", changed: 1298 }, // maxChannelDelta: 144
        "w1440-dpr2-s1.3": { v138Size: "1484x382", kitSize: "1484x382", v138Sha256: "5a2dcaa1e558e0c6979df3fac43606bc78cf16cb76b75af923c911bff38f97cf", kitSha256: "0089138200b72c2f820aa56579842f29c4cca214b1c254cc8f8a2e5d3f9e3867", changed: 1661 }, // maxChannelDelta: 144
        "w1440-dpr2-s2": { v138Size: "1484x506", kitSize: "1484x506", v138Sha256: "d8b8c834498cb4f3de979864fdbc72cb8ff6e79ffd373fbeb5e5bf1edee92504", kitSha256: "cadccccd6294e61f5fe8c041077b8cc9cbe6f706e14cb807b0986e4f857dccd9", changed: 3487 }, // maxChannelDelta: 144
        "w412-dpr1-s0.8": { v138Size: "366x142", kitSize: "366x142", v138Sha256: "ca7f54efe69b0d2f8e17c2825dcc578f7a60afaaa37bc5ee9207f3b79b4d96de", kitSha256: "a91c8cf0abef3e248394b6022f9482ada370637aec2d7de3a90cd2c9cf82bcbc", changed: 387 }, // maxChannelDelta: 138
        "w412-dpr1-s1": { v138Size: "366x164", kitSize: "366x164", v138Sha256: "b4c59b98c58d16f8cf7000e737ce401037d5d66d8096670058313b0432b20302", kitSha256: "74795667cf737d6305c35b0d268bb386625c821fe6b227cd03b25753f51b3c69", changed: 572 }, // maxChannelDelta: 145
        "w412-dpr1-s1.15": { v138Size: "366x173", kitSize: "366x173", v138Sha256: "89970f359ad1dd944304d9b7ad6083a5bb4c86413ca9178079d0f7a39bc8725e", kitSha256: "08034f6e73c9ce746856f6aef48c7dcb123b3a5c1ea236f540bfab968938befd", changed: 721 }, // maxChannelDelta: 145
        "w412-dpr1-s1.3": { v138Size: "366x191", kitSize: "366x191", v138Sha256: "994da050d57d71a82123bdc160013c9f7861182d7bbd6cbfe636871ac4bb1ee0", kitSha256: "21dd77a9b6fb24d15dcaf2ba8e5b6ebed108eec9d89a589d78cbb2ceaec22003", changed: 821 }, // maxChannelDelta: 145
        "w412-dpr1-s2": { v138Size: "366x253", kitSize: "366x253", v138Sha256: "35167cc751ef05008c97df3d49de44f0e9e52dcf0eb30c8cf0bcafce057a1410", kitSha256: "36e1c1709124a0ced04ba9ed9ae3ecda163b2c3edfcc75b710e787bf8447f300", changed: 1857 }, // maxChannelDelta: 145
        "w412-dpr1.25-s1": { v138Size: "458x205", kitSize: "458x205", v138Sha256: "f7c4d3bf84fc0df294ff39f7c4ccadd3e60c215bb61e070c96d58f0e9f9bb03e", kitSha256: "538b2366615f98f094273369585dde33120acc36e4d865900f71c698c713bba7", changed: 1098 }, // maxChannelDelta: 145
        "w412-dpr1.25-s1.15": { v138Size: "458x216", kitSize: "458x216", v138Sha256: "dac31283edb4e82b9a00924d105f8f199a40a341b23e598bb7fdfa330f0cd71c", kitSha256: "fa90b51b3f9b35aff40faa06201eb2d49ea88f03579bf9ea06af3e92154e545e", changed: 1293 }, // maxChannelDelta: 145
        "w412-dpr1.25-s1.3": { v138Size: "458x239", kitSize: "458x239", v138Sha256: "ab2f73d68a62284ad3ee1c95e572b4992cdf7f42cffc91377e0b0f1a931c6016", kitSha256: "49437a0e5adec3b1e2de6eed6af1e5fee65da49d4ab56b985a2b412fd796c26d", changed: 1598 }, // maxChannelDelta: 145
        "w412-dpr1.25-s2": { v138Size: "458x316", kitSize: "458x316", v138Sha256: "3a08744e312fa47da6d868919992ca3bb0a8bb8d011b82344317393fe11db4e8", kitSha256: "ab70a397cd1c7a49f7747ff9e09257aeeb243cd1d150b8f9d88abac6903c93fc", changed: 3007 }, // maxChannelDelta: 145
        "w412-dpr1.5-s2": { v138Size: "549x380", kitSize: "549x380", v138Sha256: "534fe78daa274a92cc9541d502b24eea8e7f924141e7f1d95c4d9c1844925c0d", kitSha256: "ce2cb1be9f3df631c820dc10abdf74ed2c6c8b3a4a81e3004b632f4056fe7b6e", changed: 2011 }, // maxChannelDelta: 144
        "w412-dpr2-s0.8": { v138Size: "732x284", kitSize: "732x284", v138Sha256: "c1961b1a7e01ccb10339fe44dbca280a2bcb39f38a862f9c837cbf905779597b", kitSha256: "7d5a4ac398a2bd739b55345836942578dfb9ea4e7025069bf2568d23097085f8", changed: 688 }, // maxChannelDelta: 144
        "w412-dpr2-s1": { v138Size: "732x328", kitSize: "732x328", v138Sha256: "bb2958eef2a7a0614730449576437bdfd92fe2b6db1c19e8aafdbafb5b9c5680", kitSha256: "b65a3992cb3535ddbdb784820fa6eb8dd6ec077d6ce79613cabbac4b788e5910", changed: 1030 }, // maxChannelDelta: 144
        "w412-dpr2-s1.15": { v138Size: "732x346", kitSize: "732x346", v138Sha256: "cfc6f9256300b63b22b3bc1b52e71f65e638b172e6b2ef9412728d7093438d95", kitSha256: "d50f0dd6204955cf2bff1063f2cc16a14815e768595801ef329d592af09a0c19", changed: 1298 }, // maxChannelDelta: 144
        "w412-dpr2-s1.3": { v138Size: "732x382", kitSize: "732x382", v138Sha256: "5a3058df3c699ee5663755e6a07d1bce820ab8d47eed2cdf008d95cd1022501e", kitSha256: "2fa20e2d3b90fd4fe7cff801eaaa8eb2bfed59abc0306f1768cacd99eae4bdcc", changed: 1661 }, // maxChannelDelta: 144
        "w412-dpr2-s2": { v138Size: "732x506", kitSize: "732x506", v138Sha256: "026c9937c302fca64a33113b11267ac4f57e3f4af155b31fd422bbca1c8f79a9", kitSha256: "d44408a969574188350d1e20079a440f9b0d20ea5f4f0ae13c918da09aeeeb70", changed: 3487 }, // maxChannelDelta: 144
        "w412-touch-dpr1-s0.8": { v138Size: "370x142", kitSize: "370x142", v138Sha256: "af0df289f6d737459c34de393b4d2adf97e1b9656503406e00081623ff898a78", kitSha256: "7ff4f9bcb2c662e6f656adbbcdeceb501ddb33925785aa48a744c3103478f2e6", changed: 227 }, // maxChannelDelta: 137
        "w412-touch-dpr1-s1": { v138Size: "370x164", kitSize: "370x164", v138Sha256: "ef906cb294acee70cd92af1e54564d15ce3a4c06b1322b49104d35009f87c8c9", kitSha256: "c954a1ab1d3de6c198367b8ffb921fd22fd7f653cdf76716aee27ddf8bab2a2d", changed: 354 }, // maxChannelDelta: 144
        "w412-touch-dpr1-s1.15": { v138Size: "370x173", kitSize: "370x173", v138Sha256: "400dec1cd0cdabba9ecb0736b8081b2f0245727120ef2280e520378db199e7b7", kitSha256: "f268272a04255fe9f262f584232c771e30462f97b8d93c30243c5fe7292d5362", changed: 439 }, // maxChannelDelta: 144
        "w412-touch-dpr1-s1.3": { v138Size: "370x191", kitSize: "370x191", v138Sha256: "c838d6ea1ce96287d225d709322edb526568414114ef51a46761d3c17692cf83", kitSha256: "4b70374c2408b61672497c38147c95c961b62719325dcd318e5e001a58d37e68", changed: 459 }, // maxChannelDelta: 144
        "w412-touch-dpr1-s2": { v138Size: "370x253", kitSize: "370x253", v138Sha256: "60d8daf9f2b291c71cf1e1d184c9d78c82041cbdcee0c0e3de398d988639a4c8", kitSha256: "ce502d49e77ec15c048b2043b50f54d965f6dc5e1c2437ddd5ea3c5bb5129358", changed: 1032 }, // maxChannelDelta: 144
        "w412-touch-dpr1.25-s2": { v138Size: "463x316", kitSize: "463x316", v138Sha256: "560e9ff7fac158c328914a97ef0381d840f3792fc9a2665ffee57cf5483c5ecc", kitSha256: "a92ff6ddcaf770a93c4eddc09ef8c986121838cf0199ab8d9a4d043ea3c75ca5", changed: 1522 }, // maxChannelDelta: 144
        "w412-touch-dpr1.5-s2": { v138Size: "555x380", kitSize: "555x380", v138Sha256: "dd8dd7a088fe953e26072c0383a93696cbc6f860342e1714b35d8bf8414e1084", kitSha256: "d14189f95f79f45f851de6d0ec6f3797b8d1190f187e0dcef3e6d1b67268c966", changed: 2011 }, // maxChannelDelta: 144
        "w412-touch-dpr2-s0.8": { v138Size: "740x284", kitSize: "740x284", v138Sha256: "ec0f5e090eae9b4911024acd5928a4771b19e68aa5062864a9ab65b4fbae0d7b", kitSha256: "f8756fba2c2430932ac029f2679f643622089266fa4e0a4c8316a9bf96b87707", changed: 688 }, // maxChannelDelta: 144
        "w412-touch-dpr2-s1": { v138Size: "740x328", kitSize: "740x328", v138Sha256: "d3740f7546103c52d497ac1089691d7fb4ebf3a4cf55ee07073ea1208182acf8", kitSha256: "141747232f6bca8f0e01f7dd56c6dd5668569b78132de2aef52427a48ef1bf23", changed: 1030 }, // maxChannelDelta: 144
        "w412-touch-dpr2-s1.15": { v138Size: "740x346", kitSize: "740x346", v138Sha256: "7039e0759c73611bd1881ec9a154ce30035fd455747bb436c6ab06f410d61677", kitSha256: "fbe30a5f65ec74a6d95d4f5e9cfff8036e04853114203fe35ef3d13d9e0eec04", changed: 1298 }, // maxChannelDelta: 144
        "w412-touch-dpr2-s1.3": { v138Size: "740x382", kitSize: "740x382", v138Sha256: "1bb544a4288a6fe4f5d46bf9bae296c4d54741e1fb3141cfe0b4eff2dead59ce", kitSha256: "58aa275fb772b57f4fb8ba718018535f9d532cae525cd5179b6d96de729a8a46", changed: 1661 }, // maxChannelDelta: 144
        "w412-touch-dpr2-s2": { v138Size: "740x506", kitSize: "740x506", v138Sha256: "59633c98a3ae6002a89c770cd8317380e09efdae68c089361a54bd929985b735", kitSha256: "2d5d44f0ad3b74d446029d9649b5bbbca3a21cbb69634bc5c8256761089d8018", changed: 3487 }, // maxChannelDelta: 144
      },
    },
    {
      id: "a456-money-disabled-row-edge",
      ruling: A456_ROW_RULING,
      cause: `${A456_ROW_CAUSE} Single edge pixels in the live rows, A48 (count beside each capture).`,
      removalTrigger: PERMANENT,
      state: "money",
      pixels: {
        "w1280-dpr1.25-s2": { v138Size: "928x316", kitSize: "928x316", v138Sha256: "ec6d0f85e88f498508369fe117e1d531b0717b4a880c6425bd456b0343719fe7", kitSha256: "18daeb886b0883bdd7e5deb380eda0ca92998e045349c75e3644063c54097bd4", changed: 2784 }, // maxChannelDelta: 145; 1 px A48
        "w1440-dpr1.25-s2": { v138Size: "928x316", kitSize: "928x316", v138Sha256: "ec6d0f85e88f498508369fe117e1d531b0717b4a880c6425bd456b0343719fe7", kitSha256: "18daeb886b0883bdd7e5deb380eda0ca92998e045349c75e3644063c54097bd4", changed: 2784 }, // maxChannelDelta: 145; 1 px A48
        "w412-dpr1.25-s0.8": { v138Size: "458x178", kitSize: "458x178", v138Sha256: "f1a31dc528318491f08e361affa33109af0d9d6b1e0a2cb543b2f3458ce3e2c4", kitSha256: "de217d7aeb290d5b970b50d138399a669a764e46814fe7eec2d712668c5fd62b", changed: 936 }, // maxChannelDelta: 145; 18 px A48
      },
    },
    {
      id: "a456-money-disabled-row-shift",
      ruling: A456_ROW_RULING,
      cause: `${A456_ROW_CAUSE} The rest is the A54 + A55.1 shift by one device pixel: moved by it, 2011 px of the disabled row are left (hosted run 51625153575), and none with v1.38's dimming (51625166545).`,
      removalTrigger: PERMANENT,
      state: "money",
      pixels: {
        "w1024-dpr1.5-s2": { v138Size: "1083x380", kitSize: "1083x380", v138Sha256: "4d6ad5ca29f038af04e26c85a94982d5f8d1828d78c938d55889fd2a2db1904c", kitSha256: "62ff3c3259b73baad8f0d4fd40bd8beedd47394e86dac9533199d1b5c728cd53", changed: 23062 }, // maxChannelDelta: 244
        "w1280-dpr1.5-s2": { v138Size: "1113x380", kitSize: "1113x380", v138Sha256: "8620a149649641cdc800dec6ba5f1e2b224994c3b67b6237bdd1a4e799a96b8e", kitSha256: "e494e379e6302fd7db40ad4a268846a83eaa267abc2238801888d8707b1b5226", changed: 23422 }, // maxChannelDelta: 244
        "w1440-dpr1.5-s2": { v138Size: "1113x380", kitSize: "1113x380", v138Sha256: "6c55eb29ead294ecd1ffa79655901cee1542cad2d65fe7a92dd8f3d65aff9b64", kitSha256: "b36fce7f65acac4c4c14be837f7525f455e67b04e4678946fbf6c57452ed2d0f", changed: 23422 }, // maxChannelDelta: 244
      },
    },
  ],
};
