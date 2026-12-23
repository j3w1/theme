// J3Budget against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3-18 draws On track · bar + ring, Near limit · bar, Over budget · ring, and Loading in #states.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-budget`;
const kit = "#parity-budget";

export default {
  id: "j3budget",
  route: "/components/j3budget/",
  v138: { hash: "j3budget" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Budget",
    props: { id: "parity-budget" },
    width: "container",
  },
  parts: {
    root: ":scope",
    head: ":scope :is(.bgt-head, .j3-budget-head, .j3-skeleton)",
    body: ":scope :is(.bgt-body, .j3-budget-body, .j3-skeleton > div > span:first-child)",
    indicator: [
      ":scope :is(.bgt-ring-wrap, .j3-budget-ring-wrap, .j3-skeleton > div > span:nth-child(2))",
      ":scope:not(:has(.bgt-ring-wrap, .j3-budget-ring-wrap)) :is(.bgt-bar-track, .j3-budget-bar-track)",
    ].join(", "),
    indicatorText: [
      ":scope :is(.bgt-ring-pct, .j3-budget-ring-pct, .j3-skeleton > div > span:last-child)",
      ":scope:not(:has(.bgt-ring-pct, .j3-budget-ring-pct)) :is(.bgt-bar-meta, .j3-budget-bar-meta)",
    ].join(", "),
    status: ":scope :is(.j3-status, .j3-skeleton > div > span:last-child)",
  },
  states: {
    onTrack: {
      inventory: "On track · bar + ring",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { label: "Monthly freight budget", spent: 18400, limit: 26000, currency: "USD", pacePct: 55 },
    },
    nearLimit: {
      inventory: "Near limit · bar",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { label: "Customs brokerage", spent: 8400, limit: 9500, currency: "USD", variant: "bar", pacePct: 60 },
    },
    overBudget: {
      inventory: "Over budget · ring",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { label: "Urgent air courier", spent: 5400, limit: 4500, currency: "USD", variant: "ring" },
    },
    loading: {
      inventory: "Loading",
      drive: "rest",
      v138: unit(4),
      kit,
      props: { loading: true },
    },
  },
  allow: [
    {
      id: "a169-ring-text-on-track",
      ruling: "Analyst A169(2)",
      cause: "A169: D-061 product is about one float step from v1.38's computed size; glyph raster only",
      removalTrigger: 551,
      state: "onTrack",
      pixels: {
        "w1440-dpr2-s0.8": { v138Size: "760x310", kitSize: "760x310", v138Sha256: "893012435e8949bd929343def7f34c3df2149d470a43aa0af09b5d635294d656", kitSha256: "57c85923d2618ce80ab0d942d87a1990912f54f48d2a705cad88838a146e89a2", changed: 77, maxChannelDelta: 180 },
        "w1280-dpr2-s0.8": { v138Size: "760x310", kitSize: "760x310", v138Sha256: "78877c6488c1fb7a11d727134af21930e9e0ceb710d08dff9080e69e1c222177", kitSha256: "bc47929fc8ac40d7fdaac5293aeda9d65518cdd493216b8ba85b62cf77fba4d0", changed: 77, maxChannelDelta: 180 },
        "w1024-dpr2-s0.8": { v138Size: "740x310", kitSize: "740x310", v138Sha256: "d2a224ab715acd13def8d63702d5015a501c82acacf81b8b6305fd1553dd6edb", kitSha256: "0f14252c3d3bc72d5dc89f999259499557f4405e0a0019fd456ccb6c0092673b", changed: 77, maxChannelDelta: 180 },
        "w412-dpr2-s0.8": { v138Size: "784x310", kitSize: "784x310", v138Sha256: "44a4ad5bae1efae6c2e4380fc52c1f142b77ebf775ec7dc84b006046b887e0dc", kitSha256: "c29b2ace23cf6db2b2f28906a4549d7f42490086feb01b79241679c5d1cfeebf", changed: 77, maxChannelDelta: 180 },
        "w412-touch-dpr2-s0.8": { v138Size: "792x310", kitSize: "792x310", v138Sha256: "331b77606b1512e42f06b2a226d7b6f745c39b20f03ab797a0fcc13ae198d585", kitSha256: "795280809022c85012776367a446ad5379bf519bcfb5192f8c926916a7dead4f", changed: 77, maxChannelDelta: 180 },
      },
    },
    {
      id: "a169-ring-text-over-budget",
      ruling: "Analyst A169(2)",
      cause: "A169: D-061 product is about one float step from v1.38's computed size; glyph raster only",
      removalTrigger: 551,
      state: "overBudget",
      pixels: {
        "w1440-dpr2-s0.8": { v138Size: "760x310", kitSize: "760x310", v138Sha256: "638b3769f8bd88047015fda0f8d2b38d08464b599dabc4d323dcc812b1896cbd", kitSha256: "a6f2053f7cd8ef9a875ac969ee2ca9ecb8f8e1ba6ddaf881779611df44ffa0c6", changed: 111, maxChannelDelta: 180 },
        "w1280-dpr2-s0.8": { v138Size: "760x310", kitSize: "760x310", v138Sha256: "7cae868010467d8ae60a3b1f7aef06b946cd84b99fecc3ebc0fa70b4cbdfb45b", kitSha256: "8a90679aa635005d6044c6af81fd6793f1c0db134b4e370d07440cebfa39527e", changed: 111, maxChannelDelta: 180 },
        "w1024-dpr2-s0.8": { v138Size: "740x310", kitSize: "740x310", v138Sha256: "fb98b45ea410c456cc9e288d8d23ea947d0bb07d0ec8eb402b9e616cd536c90f", kitSha256: "f0601e9cc3f140633a126383a0046270f3e9d0448471f0d074d11bdf279f7857", changed: 111, maxChannelDelta: 180 },
        "w412-dpr2-s0.8": { v138Size: "784x310", kitSize: "784x310", v138Sha256: "d9d3c105f126ecc8f8fc0f3caa351e40ae1329fee977dc5606246e491a2ce27d", kitSha256: "0cfc340e018247164c90620924b219afc48050248658855daffe439ee8dc01e0", changed: 111, maxChannelDelta: 180 },
        "w412-touch-dpr2-s0.8": { v138Size: "792x310", kitSize: "792x310", v138Sha256: "84a1541e785d378144e9b8206e9cc33d238abffab414048b9697894260556a51", kitSha256: "7c9672b1dee71236d8536f48ed8d72be06517ba115a3ccdec90a6e0bd5e100de", changed: 111, maxChannelDelta: 180 },
      },
    },
    {
      id: "a169-ring-edge-on-track",
      ruling: "Analyst A169(3) / A67(b); re-check when #451 lands and on any Chromium bump",
      cause: "A169: antialiasing of the ring's upper arcs at DPR1 s2; geometry and values equal; cause not established (v1.38's fractional placement did not reproduce it)",
      removalTrigger: "permanent",
      state: "onTrack",
      pixels: {
        "w1440-dpr1-s2": { v138Size: "380x268", kitSize: "380x268", v138Sha256: "b8d149e1da39789b4506b367e6ae2662e9c8dd852d3a38a5b34974881bad6428", kitSha256: "5dec42e9640f15af5bb127a8b730f87d07a6ee31d4d9dc9888bd609226e136ab", changed: 111, maxChannelDelta: 46 },
        "w1280-dpr1-s2": { v138Size: "380x268", kitSize: "380x268", v138Sha256: "77a2db1c0e6a5706e977fc6af1c500b36e7f9ba1579adbd75fab1d03dfd91b8f", kitSha256: "443d37bcb325cca6099c8a232c8ec1f4ac5e44a4f7a64daa3d95f0d0ae9dca59", changed: 110, maxChannelDelta: 46 },
        "w1024-dpr1-s2": { v138Size: "370x268", kitSize: "370x268", v138Sha256: "a7de932571075d002374b59563d421cad1f981527c2db9e4ec437721545a6f7e", kitSha256: "5e3e3d93e136b74e157a3b8cf446284dc75675814afd070dc609850d034d31b7", changed: 110, maxChannelDelta: 46 },
      },
    },
    {
      id: "a169-ring-edge-over-budget",
      ruling: "Analyst A169(3) / A67(b); re-check when #451 lands and on any Chromium bump",
      cause: "A169: antialiasing of the ring's upper arcs at DPR1 s2; geometry and values equal; cause not established (v1.38's fractional placement did not reproduce it)",
      removalTrigger: "permanent",
      state: "overBudget",
      pixels: {
        "w1440-dpr1-s2": { v138Size: "380x222", kitSize: "380x222", v138Sha256: "ecd0f5d9b2b66ddd45a74202d24e748bc04071d437d0957f5b0ff072e984aa7a", kitSha256: "a161303ae350692a1ba6006ee61680171bcbed7e19bf0731406f9e08fd3a085f", changed: 122, maxChannelDelta: 58 },
        "w1280-dpr1-s2": { v138Size: "380x222", kitSize: "380x222", v138Sha256: "ccdb0cb825a378ddc7b3fdb9812dc5ab721b33200c7e157900318f990788da24", kitSha256: "ea09056ac024b62005aa8bf90fba67d2bcbc8b997de9a3f3df57ac0df0a734dd", changed: 122, maxChannelDelta: 58 },
        "w1024-dpr1-s2": { v138Size: "370x222", kitSize: "370x222", v138Sha256: "9458bfbc746ddbeafe156ed617a4d6c61323bddc3dbe409d3f424a400562fa42", kitSha256: "477466c269ab7dd313f8f0c73dc3b2ac606bf9ede403afbf17cb5865f795054e", changed: 122, maxChannelDelta: 58 },
      },
    },
  ],
};
