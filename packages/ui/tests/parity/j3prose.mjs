// J3Prose against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 7 draws Standard (68 ch) and Compact (cards) in the page's States card: two article specimens
// holding the same sentence, the second with the unscoped .held-compact rule (12 / 18 px, 6 px padding), which is
// the component's own compact look, not a docs-page simulation. The kit side copies the sentence into the default
// slot and the class into the compact prop (parity-prose.ts). Both specimens fill their States card cell
// (.state-render, html:5825), which is page layout (A15): the fixture applies the cell's layout and its measured width
// for the viewport, so the prose fills a box of the same width on both sides.
const card = "#states .state-render";
const kit = "#parity .j3-prose";

// A25.3(a,c). The comparison covers the entire Markdown crop. Pin only profiles where the
// differences are confined to the held J3Code toolbar and syntax colours, plus the 2px shift
// after the fence. The arrow uses the v1.38 mask and needs no antialiasing exception.
const markdownPixels = {
  "w1024-dpr1-s0.8": { v138Size: "440x398", kitSize: "440x400", changed: 7537, kitSha256: "edc9f94ade6e094c6c6be2d0ec4ada438463c735b5bc298f982bb31965db0fc7" },
  "w1024-dpr1-s1": { v138Size: "584x441", kitSize: "584x443", changed: 9998, kitSha256: "4bb9f37c7a163eaa05eaa12926af86e996b4e06e6659f7868ff49f588eccab43" },
  "w1024-dpr1.5-s0.8": { v138Size: "660x597", kitSize: "660x600", changed: 18190, kitSha256: "a78ef62a78f5f8482f9d2e44b8b49befc84f44d153aef4bd17e2dd26caf0c5a7" },
  "w1024-dpr1.5-s1": { v138Size: "876x662", kitSize: "876x665", changed: 24175, kitSha256: "91eac556225a2f483c69d09533fca89a931433ba001bb9d36e18fa653dd2939a" },
  "w1024-dpr2-s0.8": { v138Size: "880x796", kitSize: "880x800", changed: 27902, kitSha256: "cea76b12a2625f4b941b62cda2fc09ed5b66d93a9acdb4e13665bc96ef9ab6ab" },
  "w1024-dpr2-s1": { v138Size: "1168x882", kitSize: "1168x886", changed: 37368, kitSha256: "96faf869a8a8ab8f1809a87daf918db69c83f814403f6b6810d0a1b757d341d7" },
  "w1024-dpr2-s2": { v138Size: "1444x1478", kitSize: "1444x1482", changed: 58474, kitSha256: "08d5135cb6fb213b58bd53e0b7c74d7e96faaf55cfb2f0a81fa7d2f5692698a7" },
  "w1280-dpr1-s0.8": { v138Size: "440x398", kitSize: "440x400", changed: 7537, kitSha256: "13d9e0d2be7066695210ff431a5a734e8ff9c50a948544e92e3f39cfe30143e3" },
  "w1280-dpr1-s1": { v138Size: "584x441", kitSize: "584x443", changed: 9998, kitSha256: "4888fb4ab01abe7fa22d22062c9f12ab6a5a4501ad5a42c9be36898d9e115b97" },
  "w1280-dpr1.5-s0.8": { v138Size: "660x597", kitSize: "660x600", changed: 18190, kitSha256: "e6377ee09159ddb051693fadd842b8a49ccff2db579cc94e3c2272eadab73fed" },
  "w1280-dpr1.5-s1": { v138Size: "876x662", kitSize: "876x665", changed: 24175, kitSha256: "fe671c77e0e2156131cee271b914049a263310a9615708233679a3804e22adaf" },
  "w1280-dpr1.5-s2": { v138Size: "1113x1109", kitSize: "1113x1112", changed: 37853, kitSha256: "6f11ed2dc4fab00a5c82ec1bba0bbd02815e5db80557e4eb4bd8b4dd89a4fde9" },
  "w1280-dpr2-s1": { v138Size: "1168x882", kitSize: "1168x886", changed: 37368, kitSha256: "a2e034c62b0efb30887bf17a9f70a5aa0d85507f622335ee6df061354a36b001" },
  "w1280-dpr2-s2": { v138Size: "1484x1478", kitSize: "1484x1482", changed: 59434, kitSha256: "fa2c27a7a21c2b8a2cbf814c205fbd1a7638c90bc949212d6ad889e19382ff75" },
  "w1440-dpr1-s0.8": { v138Size: "440x398", kitSize: "440x400", changed: 7537, kitSha256: "13d9e0d2be7066695210ff431a5a734e8ff9c50a948544e92e3f39cfe30143e3" },
  "w1440-dpr1-s1": { v138Size: "584x441", kitSize: "584x443", changed: 9998, kitSha256: "4888fb4ab01abe7fa22d22062c9f12ab6a5a4501ad5a42c9be36898d9e115b97" },
  "w1440-dpr1.5-s0.8": { v138Size: "660x597", kitSize: "660x600", changed: 18190, kitSha256: "e6377ee09159ddb051693fadd842b8a49ccff2db579cc94e3c2272eadab73fed" },
  "w1440-dpr1.5-s1": { v138Size: "876x662", kitSize: "876x665", changed: 24175, kitSha256: "f7cde97d16739920fd50065dd021de2c148be23ca895c45197357dd200226d9b" },
  "w1440-dpr2-s1": { v138Size: "1168x882", kitSize: "1168x886", changed: 37368, kitSha256: "3874e71b54bbf5d5c2b3fdca4cd74149b53ee7ab89018074225ae3fb47e2f1d3" },
  "w1440-dpr2-s2": { v138Size: "1484x1478", kitSize: "1484x1482", changed: 59434, kitSha256: "fa2c27a7a21c2b8a2cbf814c205fbd1a7638c90bc949212d6ad889e19382ff75" },
  "w1600-dpr1-s0.8": { v138Size: "488x398", kitSize: "488x400", changed: 8113, kitSha256: "7e3e1bf3e30055dc20c58e3fe22de513425cbd773b0c9e814be8476866a9442f" },
  "w1600-dpr1-s1": { v138Size: "648x441", kitSize: "648x443", changed: 10766, kitSha256: "784b1bce837bb76d0a210c2c409c5234c6932b1525220f80ab34047871a78a4c" },
  "w1600-dpr1.5-s0.8": { v138Size: "732x597", kitSize: "732x600", changed: 19702, kitSha256: "18fc8edb5402997f2647933596a972956ac488ee4f23d794e065846f724d393e" },
  "w1600-dpr1.5-s1": { v138Size: "972x662", kitSize: "972x665", changed: 26191, kitSha256: "790fb9b30253de5a32e851b1e7e68d91edbfb49d85c7b0e54f8a3d2448413164" },
  "w1600-dpr2-s1": { v138Size: "1296x882", kitSize: "1296x886", changed: 40440, kitSha256: "cad8ee4346d434c2d878773795b0c20f32f21cae468177e481e465339829e66a" },
  "w1600-dpr2-s2": { v138Size: "1484x1478", kitSize: "1484x1482", changed: 59434, kitSha256: "fa2c27a7a21c2b8a2cbf814c205fbd1a7638c90bc949212d6ad889e19382ff75" },
  "w412-dpr1-s0.8": { v138Size: "374x398", kitSize: "374x400", changed: 6745, kitSha256: "44a4941a02a6eb0d585c2ac8cfc5d6c454c639d4e2e3e2ac6a8349d01b07aa2d" },
  "w412-dpr1-s1": { v138Size: "374x462", kitSize: "374x464", changed: 7478, kitSha256: "cf38dc93df28dc3c0aa8d3f7b590ab465ff0bb8a8ead3dde1f5c0ea17f0d7869" },
  "w412-dpr1.5-s0.8": { v138Size: "561x597", kitSize: "561x600", changed: 16111, kitSha256: "ff597c5ede1761b5cd00ba143b71bdfc6650e6945ce6f5540e104616f841c559" },
  "w412-dpr2-s0.8": { v138Size: "748x796", kitSize: "748x800", changed: 24734, kitSha256: "aa98dfa41209c618fe709d221cecb813b908770c7e073e7d0d00056bb0f67b20" },
  "w412-dpr2-s1": { v138Size: "748x924", kitSize: "748x928", changed: 27288, kitSha256: "5df7814d8d11ff17cdb81142790111793c27dc31d9a56b8e281a6c7c28ab5ff8" },
  "w412-touch-dpr1-s0.8": { v138Size: "370x398", kitSize: "370x400", changed: 6697, kitSha256: "5723e90cad23344def4ee89e25163e6d83866fdc58ea798e6b2f35c4f46b6e30" },
  "w412-touch-dpr1-s1": { v138Size: "370x462", kitSize: "370x464", changed: 7430, kitSha256: "0163635dce0dcb1345cd89b6e5e85290d28db598ed2cb7c5fe95b93d6df59f17" },
  "w412-touch-dpr1.5-s0.8": { v138Size: "555x597", kitSize: "555x600", changed: 15978, kitSha256: "a55256acfa311c51f68989112749730c633f8a3565bee25eb57ded1e46f225db" },
  "w412-touch-dpr1.5-s1": { v138Size: "555x693", kitSize: "555x696", changed: 17476, kitSha256: "377c0346a49f99d098cc9b1cf80a67a8f5185285ff1f26e3d0d920ee03c8612f" },
  "w412-touch-dpr2-s1": { v138Size: "740x924", kitSize: "740x928", changed: 27096, kitSha256: "c02a5f6fedf34dda67c8ffa12bdbe6f5b3de978968b78c506cd220825c80b72d" },
};

export default {
  id: "j3prose",
  route: "/components/j3prose/",
  v138: { hash: "j3prose" },
  kit: {
    fixture: "/tests/browser/parity-prose.ts",
    component: "J3Prose",
    props: {
      // The v1.38 States card cell's width in CSS px, measured in Chromium on the pinned page at each viewport of the
      // Job C matrix ("412-touch": 412 px with touch); the same at every DPR and at scales 0.8, 1 and 2.
      cell: { 1600: 359, 1440: 359, 1280: 359, 1024: 349, 412: 358, "412-touch": 362 },
      // The usage frame's content width (.usage-spec, one grid column), measured the same way.
      usage: { 1600: 734, 1440: 734, 1280: 734, 1024: 714, 412: 366, "412-touch": 362 },
    },
    copy: { slot: { part: "root", text: true }, v138Class: { part: "root", attribute: "class" } },
  },
  parts: { root: ":scope" },
  states: {
    standard: { inventory: "Standard (68 ch)", drive: "rest", v138: `${card} > .j3-prose:not(.held-compact)`, kit },
    compact: { inventory: "Compact (cards)", drive: "rest", v138: `${card} > .j3-prose.held-compact`, kit },
    // The Standard state with Markdown: v1.38's usage sample (heading, emphasis, links, list, inline code, quote,
    // fenced code, table, callout) in its usage frame; no v1.38 specimen holds a task item or a rule.
    markdown: { inventory: "Standard (68 ch)", drive: "rest", v138: "#example .usage-spec > .j3-prose", kit },
  },
  // A25.3(a), A15. The docs page resets .source's margins. In the kit the 14px margin collapses
  // with the adjacent 12px flow gap. Remove these pins when the specimen leaves .component-doc.
  // A25.3(b). At 412px and scale 2 the tool cannot tile a crop that runs below the viewport.
  // Those captures are not comparable and stay visible as errors, never pixel allowances.
  allow: [
    ...[
      [0.8, 390.46875, 392.46875],
      [1, 433.96875, 435.96875],
      [1, 454.765625, 456.765625],
      [2, 731.546875, 733.546875],
      [2, 856.328125, 858.328125],
    ].map(([scale, v138, kitHeight]) => ({
      ruling: "A25.3(a) / A15: remove when the docs .source margin reset no longer applies",
      state: "markdown", part: "root", property: "height", scale, v138, kit: kitHeight,
    })),
    {
      ruling: "A25.3(a,c): remove when J3Code lands (C6) or the docs .source margin reset ends",
      state: "markdown", pixels: markdownPixels,
    },
  ],
};
