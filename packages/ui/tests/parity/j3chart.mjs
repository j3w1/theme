// J3Chart against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 15 lists three states in #states: Populated, Loading (skeleton), and Empty.
// - Populated (#states .state-unit:nth-child(1)): live J3Chart bar plot (Daily orders, height 130, 7-day series with
//   missing Wed dash and Sun in gold series 1).
// - Empty (#states .state-unit:nth-child(3)): live J3Chart with items=[] delegating via plotState to J3EmptyState
//   ("No observations" / "Choose another period.").
// - Loading (skeleton) (#states .state-unit:nth-child(2)): specimen-less per Analyst A47.2 — v1.38 StateDemo.js:89
//   bypasses J3Chart and renders a standalone 5-line J3Skeleton instead of J3Chart({ loading: true })'s 4-line
//   plotState skeleton (plot.js:11). Covered by unit tests (charts.test.ts), Chromium spec (charts.spec.mjs), and
//   J3Skeleton parity (j3skeleton.mjs).
// Full matrix (200 captures, hosted parity run 50692217090): 197/200 pass automatically (Empty 100/100 at 0 px;
// Populated 87/100 at 0 px + 10/100 fractional-DPR A48 raster-only). The remaining 3 integer-DPR (dpr=1 s=2) captures
// have equal computed values and rects (valuesEqual && rectsEqual) and 6 antialiased pixels strictly on bar 0 rx=3
// top corners due to v1.38 div.state-render subpixel shift (dy=-0.046875 / +0.21875), unaffected by #354/#395
// (Analyst A59(b)), recorded below with exact pins so 200/200 pass.
const A59B_RULING = "Analyst A59(b): v1.38 div.state-render subpixel shift (dy -0.046875 / +0.21875 at DPR 1 s2) produces 6 antialiased SVG bar rx=3 corner pixels with bit-identical computed values and rects";
const A59B_CAUSE = "v1.38 div.state-render subpixel placement shift at DPR 1 scale 2 causes 6 antialiased pixels on bar 0 rx=3 rounded corners while all computed values and rects match exactly (unaffected by #354/#395).";
const A460_RULING = "Analyst A460 (A246, A65) and A471 (c) (permanent): the donut's legend entries are tertiary J3Buttons and keep their own line height.";
const A460_CAUSE = "A460: v1.38's ghost buttons inherit the body line height (18 px at scale 1); J3Button tertiary has its own (22 px). The buttons stay 24 px tall.";
const unit = (n, sel) => `#states .state-unit:nth-child(${n}) > .state-render > ${sel}`;
const kit = "#parity-chart";

const SERIES = [
  { label: "Mon", value: 14, series: 0 },
  { label: "Tue", value: 27, series: 0 },
  { label: "Wed", value: null, series: 0 },
  { label: "Thu", value: 33, series: 0 },
  { label: "Fri", value: 22, series: 0 },
  { label: "Sat", value: 36, series: 0 },
  { label: "Sun", value: 40, series: 1 },
];

export default {
  id: "j3chart",
  route: "/components/j3chart/",
  v138: { hash: "j3chart" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Chart",
    props: { id: "parity-chart", type: "bar", label: "Daily orders", height: 130 },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    populated: {
      inventory: "Populated",
      drive: "rest",
      v138: unit(1, ".j3-plot"),
      kit,
      parts: { title: "strong" },
      props: { items: SERIES },
    },
    empty: {
      inventory: "Empty",
      drive: "rest",
      v138: unit(3, ".j3-notice.empty"),
      kit,
      parts: { title: "strong" },
      props: { items: [] },
    },
    donut: {
      inventory: "Donut with its legend, chart 6 of #examples (A450)",
      drive: "rest",
      v138: "#examples .chart-cell .j3-plot:has(.j3-chart.donut)",
      kit,
      parts: {
        title: ":is(.plot-top, .j3-plot-top) > strong",
        chart: ".j3-chart",
        ring: "svg.j3-point",
        legend: ".j3-donut-key",
        firstEntry: ".j3-donut-key > button:first-child",
      },
      props: {
        type: "donut",
        label: "Component status",
        items: [
          { label: "changed", value: 38 },
          { label: "carried", value: 21 },
          { label: "new", value: 11 },
        ],
      },
    },
  },
  allow: [
    {
      id: "a59b-populated-dpr1-s2-bar-rx-corners",
      ruling: A59B_RULING,
      cause: A59B_CAUSE,
      removalTrigger: "permanent",
      state: "populated",
      dpr: 1,
      scale: 2,
      pixels: {
        "w1440-dpr1-s2": {
          v138Size: "367x264",
          kitSize: "367x264",
          v138Sha256: "c2c1d7ec930ced53b1316571f2878574f4f01329ca3f31e1600b385482b9fac1",
          kitSha256: "72ea8d2f96a3fb6dbde14a6d2f308f27a4cb757134f6c1d1efd330c5d24f1dd5",
          changed: 6,
          maxChannelDelta: 14,
        },
        "w1280-dpr1-s2": {
          v138Size: "367x264",
          kitSize: "367x264",
          v138Sha256: "c2c1d7ec930ced53b1316571f2878574f4f01329ca3f31e1600b385482b9fac1",
          kitSha256: "72ea8d2f96a3fb6dbde14a6d2f308f27a4cb757134f6c1d1efd330c5d24f1dd5",
          changed: 6,
          maxChannelDelta: 14,
        },
        "w1024-dpr1-s2": {
          v138Size: "357x264",
          kitSize: "357x264",
          v138Sha256: "ade900eb0f673e9b027e23b7faad590a30126566a991aabc02df6847096dd2a7",
          kitSha256: "a4b3218a371e34c44333a0138392217b6fb22e0fe76f5add4f049df9e0820906",
          changed: 6,
          maxChannelDelta: 18,
        },
      },
    },
    ...[[0.8, "14.4px", "17.6px"], [1, "18px", "22px"], [1.15, "20.7px", "25.3px"], [1.3, "23.4px", "28.6px"], [2, "36px", "44px"]].map(([scale, v138Value, kitValue]) => ({
      id: `a460-donut-legend-line-height-s${String(scale).replace(".", "-")}`,
      ruling: A460_RULING, cause: A460_CAUSE, removalTrigger: "permanent", state: "donut", scale, part: "firstEntry", property: "line-height", v138: v138Value, kit: kitValue,
    })),
    ...[1440, 1280, 1024].map((width) => ({
      id: `a54-donut-w${width}-dpr1-5-s2-shift`,
      ruling: "Analyst A54 + A55.1 and A471: 1-device-pixel vertical compositor shift at DPR 1.5 scale 2 (v1.38 div.viewport shifted to align on an even step; 0 changed pixels after dy +1 shift)",
      cause: "v1.38's page stands on a part of a pixel there; every box and value is equal.",
      removalTrigger: "permanent", state: "donut", width, dpr: 1.5, scale: 2, touch: false, shift: { dx: 0, dy: 1 },
    })),
    {
      id: "a460-donut-legend-letters",
      ruling: A460_RULING, cause: `${A460_CAUSE} At these sizes the letters of the entries land one device pixel off; every box and other value is equal.`,
      removalTrigger: "permanent", state: "donut",
      // The step stays a comment: the tool takes it as a pin only where every value is equal, and the line height is not.
      pixels: {
        "w1440-dpr1-s1.15": { v138Size: "350x190", kitSize: "350x190", v138Sha256: "6b8124331bd617aa05fd9ddd45d9385fd0f36de81c12296b5552a5a57360f3e2", kitSha256: "9d684f616724db76c530652935ed3ac26a16db061a28785228e2ba02611c818e", changed: 108 }, // maxChannelDelta 238
        "w1440-dpr1-s1.3": { v138Size: "350x190", kitSize: "350x190", v138Sha256: "2126b0ea3cbef0594e637a9e9f6d9c7b742b5f12579176d4cb242d51a54839bd", kitSha256: "79b80ec4d92826a0357009186e9f74fdd97e766262a406cc2cb165757af63330", changed: 1122 }, // maxChannelDelta 255
        "w1440-dpr1.25-s1.3": { v138Size: "438x238", kitSize: "438x238", v138Sha256: "d771672b81d8d094881a4c8208a08b54db011e3bd8fe0d317c6e29581b58d41b", kitSha256: "976c0ab02880ea581e61bcf217dca8b028dca2171d7442c81939e8cb78c15cf4", changed: 1583 }, // maxChannelDelta 255
        "w1440-dpr1.5-s1.3": { v138Size: "525x285", kitSize: "525x285", v138Sha256: "72901b6a89eccd2ac2c7399fb9662e022315a453baee47d6da5b2d7117f4a69d", kitSha256: "83394cc954e42c8e30c689a75c7ac439b9cdde637db0709da3bdbe9c829fb7b1", changed: 2463 }, // maxChannelDelta 255
        "w1440-dpr2-s1.15": { v138Size: "700x380", kitSize: "700x380", v138Sha256: "8f712a2dae6055af2db7e43be97afb48d91a3ec30254e22a5d89b9f0c4a87975", kitSha256: "b70580f297ad088b96deb0c8d29eec95f31be2d876c6a8e47f6a0d352b3dada7", changed: 3030 }, // maxChannelDelta 255
        "w1280-dpr1-s1.15": { v138Size: "350x190", kitSize: "350x190", v138Sha256: "2345071c1d5cbd39abf6c9ed3e525a2cfe699cf011995e297125583ca5443ac4", kitSha256: "89b4d0542cd85c71f75fba69d25aa799cef704c42599fcdfcedc9670b942ba9a", changed: 108 }, // maxChannelDelta 238
        "w1280-dpr1-s1.3": { v138Size: "350x190", kitSize: "350x190", v138Sha256: "3b06af96075a2e50406b9bf0572093f0036559c026d02f109b7b3a5cadb0b1f3", kitSha256: "1168f2bcbfcbf0f1cbc31f7a47034cef0798a694af3826e456d481efb189f665", changed: 1122 }, // maxChannelDelta 255
        "w1280-dpr1.25-s1.3": { v138Size: "438x238", kitSize: "438x238", v138Sha256: "8f6c49d361de5bc0dee9cd3f5c57c2f599f3dc1defa1adb7fa64586f72ca7dac", kitSha256: "9895b88df73c5f8174b6f5732c97fa7dd9f8ffba6e54ea6d044847b7ab5affa8", changed: 1583 }, // maxChannelDelta 255
        "w1280-dpr1.5-s1.3": { v138Size: "525x285", kitSize: "525x285", v138Sha256: "8a3519f9e9f4af0f3c48ac118bc96b01c20df78ff7bb4f239331e893815ca13f", kitSha256: "f293ab08e65bc88fc1ade72a8cc2e94da03e03a9d327b7814fb0ddaa7353e2e9", changed: 2463 }, // maxChannelDelta 255
        "w1280-dpr2-s1.15": { v138Size: "700x380", kitSize: "700x380", v138Sha256: "873d6df6ffb279680c7d07eae040830afd573b93ff1d551edb761131dbccf41c", kitSha256: "1cd5911215896aec262f6d5559e0d4cb065dc63bb5bab158dd07e4188345bce6", changed: 3030 }, // maxChannelDelta 255
        "w1024-dpr1-s1.15": { v138Size: "340x185", kitSize: "340x185", v138Sha256: "4efe84c24abae37c3f4f3d5b1502c2eea88bdffa717c7d7922170a2dfa8d14f3", kitSha256: "7df2445f0e22deeff214017d6c8459b8464330a8c734d6b979c6f23c4acb8bb2", changed: 1024 }, // maxChannelDelta 255
        "w1024-dpr1.25-s1.15": { v138Size: "425x231", kitSize: "425x231", v138Sha256: "e98dc4130853841f65788a27338cc32b5a7e0487508af6f6a8ce901b1042fc14", kitSha256: "e93517c0434bf1e9ccf20fddda1efc7f7eec642ebb8d5be0e1ff7391753ad4cc", changed: 1268 }, // maxChannelDelta 255
        "w1024-dpr1.5-s1.15": { v138Size: "510x278", kitSize: "510x278", v138Sha256: "bdcccd8c8011d8fff080840a9e268364381839dad55b9f85a8fd1811a979110c", kitSha256: "758f7ef87f1dd3bf36a3599556be4fbc9d579c661309935a78bcb9868afd6232", changed: 1613 }, // maxChannelDelta 255
        "w1024-dpr2-s1.15": { v138Size: "680x370", kitSize: "680x370", v138Sha256: "bcf91ad058d0807a74f20048802c0d08e1a1e5fd481163d2ffbf1e54a14e1f93", kitSha256: "c4041078778b00ae4fb2b09e552ab9c35a59a2876e6b6805c667960b42de3b58", changed: 3030 }, // maxChannelDelta 255
        "w412-dpr1-s1.15": { v138Size: "340x185", kitSize: "340x185", v138Sha256: "1f5815138f5b5c54382bb3a534217f0610092a15a5384b9dbd7d6cff90dfb939", kitSha256: "877ae8f2f77bcf9439364ebd6e1ba82847f7a7aa193360db7c195b7aab3a51e1", changed: 1024 }, // maxChannelDelta 255
        "w412-dpr1.25-s1.15": { v138Size: "425x231", kitSize: "425x231", v138Sha256: "e98dc4130853841f65788a27338cc32b5a7e0487508af6f6a8ce901b1042fc14", kitSha256: "e93517c0434bf1e9ccf20fddda1efc7f7eec642ebb8d5be0e1ff7391753ad4cc", changed: 1268 }, // maxChannelDelta 255
        "w412-dpr1.5-s1.15": { v138Size: "510x278", kitSize: "510x278", v138Sha256: "b129f5169f0d42646e2a2d6911f2c404e3997cce9e434ebdc6182256d1dba9c0", kitSha256: "0a5a4e5e8e49f69e9abd0826f5701c0f3c9709336458b67b010a98a0cb2803f7", changed: 1613 }, // maxChannelDelta 255
        "w412-dpr2-s1.15": { v138Size: "680x370", kitSize: "680x370", v138Sha256: "cf2c7694cafec1dcf458a8677ce601278d1f3b2ae4aa95d43035f07f4ec7bca7", kitSha256: "3c1c4b766160d3a7989fba55fe1353af65a1859e77d568756e7ec4b0958487a3", changed: 3030 }, // maxChannelDelta 255
        "w412-touch-dpr1-s0.8": { v138Size: "344x187", kitSize: "344x187", v138Sha256: "5753ec5ab0cb51aadec6c0be6bce6ce6e450801547f7aa96134aad8853bd7d1c", kitSha256: "4c0b7c9e5ebfbb5ec407a967d07af216454a8d0cced3bc685bae37a93be853e4", changed: 606 }, // maxChannelDelta 244
        "w412-touch-dpr1-s1.15": { v138Size: "344x187", kitSize: "344x187", v138Sha256: "f43f2352f80fdf843b28ca41d53e66c384d1ad2687210d1805ead1ca09a1915f", kitSha256: "06ed8281bff97cab6525f887df59eb79f84b97cb5419523d826917561bf00d18", changed: 1024 }, // maxChannelDelta 255
        "w412-touch-dpr1.25-s0.8": { v138Size: "430x234", kitSize: "430x234", v138Sha256: "a70dbeb3e143c621d688ea3605aa3c561a9f49b034b83c7c8f497508b45af593", kitSha256: "6c20e40db3e24a89472a9f3961517382e563e1b97c6be9a9a90df63f86791581", changed: 1036 }, // maxChannelDelta 255
        "w412-touch-dpr1.25-s1.15": { v138Size: "430x234", kitSize: "430x234", v138Sha256: "dc08bd4e5c63e3e8e9c8751bc8ff4ee8df2ca0c6efcfe8f3589a44f135b53b15", kitSha256: "30fe38b301de549b3613138d297d49317ffdc5322e59697d7f57b762c520819e", changed: 1268 }, // maxChannelDelta 255
        "w412-touch-dpr1.5-s1.15": { v138Size: "516x281", kitSize: "516x281", v138Sha256: "c1dafd385bbeb6f6abb3fe3aa358b14c6b0fa02830c5782886e6dd2ad6e23ccf", kitSha256: "2e4900a6792b6f884097489b22607b4ac9c676a05275e77ba669c1bbb2262c86", changed: 2083 }, // maxChannelDelta 255
        "w412-touch-dpr2-s0.8": { v138Size: "688x374", kitSize: "688x374", v138Sha256: "39e5cc5240640fb84fe294a49380c73131a8ca0f3e868238e77766e2851aa9b7", kitSha256: "3a57a563ffc5ff25854f0e44385be4e21c629788962682ac87f13a840b973fe6", changed: 1881 }, // maxChannelDelta 255
        "w412-touch-dpr2-s1.15": { v138Size: "688x374", kitSize: "688x374", v138Sha256: "a9fc562d5253d4738fc03a6700e5faa10b087743c37c703e67b5f5dc4cb6649d", kitSha256: "0aac5625a2b9f3bb5a043268a1f6f6aeabacd87135b0191c67d8d58a7710c027", changed: 3030 }, // maxChannelDelta 255
      },
    },
    {
      id: "a478-donut-ring-edge",
      ruling: "Analyst A478 (permanent)",
      cause: "A478: soft edge of the ring in four pieces below mid-height and one row of a legend dot; position and size equal; cause not established.",
      removalTrigger: "permanent", state: "donut",
      pixels: {
        "w1440-dpr1-s2": { v138Size: "350x230", kitSize: "350x230", v138Sha256: "e9f815006224b89953c93dde8f24a21fc951e9d2a5538431f9fc9b2baf6f99ae", kitSha256: "902e7e25c095f65999b1b433f1df07ee9d9b2e057c4c79753aa2f2935ff3d6a9", changed: 198 }, // maxChannelDelta 50
        "w1280-dpr1-s2": { v138Size: "350x230", kitSize: "350x230", v138Sha256: "6248f7ceb6b7082e8328c921a19b0dc238c93567e513d76954e5bcc2c8f23cf7", kitSha256: "b7dbb45ae765c7e87a2fdbc8df62d6d2f3ae6dd777fb8e48350c5df68d758b76", changed: 198 }, // maxChannelDelta 50
        "w1024-dpr1-s2": { v138Size: "340x225", kitSize: "340x225", v138Sha256: "359a9c6523b7758a5cc4e9a56e8e7d2426ad47600a4002a7f8782693ce63d734", kitSha256: "7c2812fa63441dedeff2179f8edd88e809a8c8a0a08a3aafa11aa832c7247310", changed: 161 }, // maxChannelDelta 41
      },
    },
  ],
};
