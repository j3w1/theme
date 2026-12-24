// J3Board against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 11 draws At capacity and Read only in the page's States card (#states) via
// state-names.js:156 and visual-samples.js:23-27 (`work.slice(1)` and `{ columns: work.slice(0, 1), disabled: true }`).
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-board`;
const kit = "#parity-board";

const queue = {
  label: "Queue",
  limit: 4,
  items: [
    { id: "Q14", label: "Inspect slow queries" },
    { id: "Q17", label: "Document retries" },
  ],
};
const building = {
  label: "Building",
  limit: 2,
  items: [
    { id: "Q08", label: "Batch imports" },
    { id: "Q09", label: "Align date filters" },
  ],
};
const review = {
  label: "Review",
  limit: 2,
  items: [
    { id: "Q07", label: "Test offline export" },
  ],
};

const A50_ROOT_LINE_HEIGHT =
  "Analyst A50 (A15 + A25 / A53): v1.38 .j3-board inherits docs-page article unitless line-height 1.6 (18.4px at s1) while kit inherits J3Provider's A25 body line-height (18px at s1); root holds no direct text and hint measures 16 px on both sides (0 changed pixels)";
const A71_TOUCH_SCROLLBAR =
  "Analyst A71 (2)+(3) / decision 134: J3ScrollArea hides its coarse-pointer horizontal scroll indicator at rest instead of v1.38's red rest thumb";

export default {
  id: "j3board",
  route: "/components/j3board/",
  v138: { hash: "j3board" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Board",
    props: { id: "parity-board" },
    width: "container",
  },
  parts: {
    root: ":scope",
    hint: ':scope > [role="status"]',
  },
  states: {
    "at-capacity": {
      inventory: "At capacity",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { columns: [building, review] },
    },
    "read-only": {
      inventory: "Read only",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { columns: [queue], disabled: true },
    },
  },
  allow: [
    ...["at-capacity", "read-only"].flatMap((state) =>
      [
        [0.8, "s0-8", "14.72px", "14.4px"],
        [1, "s1", "18.4px", "18px"],
        [1.15, "s1-15", "21.16px", "20.7px"],
        [1.3, "s1-3", "23.92px", "23.4px"],
        [2, "s2", "36.8px", "36px"],
      ].map(([scale, slug, v138, kitValue]) => ({
        id: `a50-${state}-root-line-height-${slug}`,
        ruling: A50_ROOT_LINE_HEIGHT,
        cause:
          "Board root inherits J3Provider A25 body line-height instead of v1.38's docs article unitless 1.6 line-height; root holds no direct text and hint measures 16 px on both sides (0 changed pixels).",
        removalTrigger: "permanent",
        state,
        scale,
        part: "root",
        property: "line-height",
        v138,
        kit: kitValue,
      })),
    ),
    {
      id: "a71-at-capacity-touch-scrollbar-pixels",
      ruling: A71_TOUCH_SCROLLBAR,
      cause:
        "On at-capacity w412-touch captures where the horizontal column rail overflows, v1.38 paints a 4 px red resting horizontal scrollbar strip (836 px at DPR 1, maxDelta 200) whereas J3ScrollArea hides its touch scroll indicator at rest (decision 134); all rects match.",
      removalTrigger: "permanent",
      state: "at-capacity",
      pixels: {
        "w412-touch-dpr1-s0.8": {"v138Size":"370x184","kitSize":"370x184","v138Sha256":"a5224b42f9b209c55d5bf9c7335cb55ab0aef47f200d4c35fadc92acbf8344be","kitSha256":"f7d98fdcd097be13cb1361b1a48cd23480a047254e02e4985ae135ecd62604f0","changed":836},
        "w412-touch-dpr1-s1": {"v138Size":"370x203","kitSize":"370x203","v138Sha256":"9664c4df21721a552f3ba56bdc58450d56d7057119ecae61bf3e24bb35b54554","kitSha256":"93b17eb260de7eec76c7f4cddeb9e992306edd98a01ccda927a228e90d5ff331","changed":836},
        "w412-touch-dpr1-s1.15": {"v138Size":"370x218","kitSize":"370x218","v138Sha256":"afe5b82e69c69943ca707d744ae058519f0a547cb9d8fa83fd198a2d41b73d30","kitSha256":"0bf5aa314d81b7123babc1395f0d0df5dd427d713a535c3e2b5822aa9766fb1a","changed":836},
        "w412-touch-dpr1-s1.3": {"v138Size":"370x233","kitSize":"370x233","v138Sha256":"a0894b08b103a034c2a9d6d82267cca8ab6e58f867cb562a804431fb6105f9ac","kitSha256":"5c9ba8bf9a88699f4410fcaa3952147ed8f45a88fcdaf9bfe99b77f0c3a03b9c","changed":836},
        "w412-touch-dpr1-s2": {"v138Size":"370x373","kitSize":"370x373","v138Sha256":"7ae97b1b0cf406e75a09fe55cbba1303a4a92cd0b45cac021f2794fc4c09e799","kitSha256":"767b110cebf14c31554ac7a92a0a9aa2d6f8ef5aa67633c2f506b77bae00b7fb","changed":836},
        "w412-touch-dpr1.25-s0.8": {"v138Size":"463x230","kitSize":"463x230","v138Sha256":"776b5e02f9d25993ad925e709c1e7a92d47f808a9fa4f965df990d9e86b0bdca","kitSha256":"80e3204303d4b447d62ec42a11656ca8d7cb7bc1ab6fc61e35b0853cbde1ccb7","changed":1571},
        "w412-touch-dpr1.25-s1": {"v138Size":"463x254","kitSize":"463x254","v138Sha256":"73d74408b7c6d951fab8971f56b772bda70becc82fd2a664cc6223991baa8f87","kitSha256":"ecc4b1cd089b02c9e407d94c61dc9ed5b6f1cd1cf4862d0b85f0d1062bad081a","changed":1571},
        "w412-touch-dpr1.25-s1.15": {"v138Size":"463x273","kitSize":"463x273","v138Sha256":"f1876becfe951901404e077c9b40dc8bbfd953b363b87b7f92b53ac6a873bd2b","kitSha256":"982e435350f1b2e172b8ed7426aa729cdcdb0607fb0c47f13ce209a0f26c5a0c","changed":1309},
        "w412-touch-dpr1.25-s1.3": {"v138Size":"463x291","kitSize":"463x291","v138Sha256":"fc97b16d3360dca85efca0ed246cdfae50c6015c7ca70f008e754fbcda845af9","kitSha256":"cb62639e482720d0b4d5574870d540fa617616ffeabb6b4125133f2e77ee4f6c","changed":1571},
        "w412-touch-dpr1.25-s2": {"v138Size":"463x466","kitSize":"463x466","v138Sha256":"e3b6808062927ba157ba11f56f3d9f1e088581c20a2bb8d7fc7677dc6abc1ed1","kitSha256":"5870de5a385765edb57f614e76ae6f3189537a20b6d17e7b4ce1808937369d82","changed":1571},
        "w412-touch-dpr1.5-s0.8": {"v138Size":"555x276","kitSize":"555x276","v138Sha256":"03b779c9b508e1af651a9321bb77823d73a17cf5d97e24dcd59c0d8e2dedbc6b","kitSha256":"5c2b0c5ce0c522826a0392cc84199624cc18dfd7a02cdcf7ea45c784ef5a776b","changed":2196},
        "w412-touch-dpr1.5-s1": {"v138Size":"555x305","kitSize":"555x305","v138Sha256":"b969775df633c00d5fe92cd027eff80ae74017e4875cb7bcb67f36b10e33734c","kitSha256":"6a67bd6ca8a7f177fe25f96a609435db985534a6fefe74ba1f9e4853922f4f21","changed":2196},
        "w412-touch-dpr1.5-s1.15": {"v138Size":"555x327","kitSize":"555x327","v138Sha256":"f020a8b136be0dd57c2861b9e925b9e341975e64f743299e0a11fc81e4dfcc95","kitSha256":"4910de8c86a5f343b903af3f626a258df599847d7859f2981136495090ca1350","changed":1882},
        "w412-touch-dpr1.5-s1.3": {"v138Size":"555x350","kitSize":"555x350","v138Sha256":"6d295823df4d11fe7d11a370026ba2305a24699d4b8203fd77f9d97dd844f378","kitSha256":"439b558a7c5fef5ab569c69a3cba74eabb57f4dbdad43de05c5a1bc3f66a1788","changed":2196},
        "w412-touch-dpr1.5-s2": {"v138Size":"555x560","kitSize":"555x560","v138Sha256":"60a2e2abd2cab53e6f8769d9a9cab6a58e3e9998379625a257fc1d73d96b7e3b","kitSha256":"315ae9c85559529f1a82d0e375be4fa08b4d0c15bde3a02eb0137a142d837fe2","changed":2196},
        "w412-touch-dpr2-s0.8": {"v138Size":"740x368","kitSize":"740x368","v138Sha256":"41805991a9e4cda6ec93fbafdbb35d211fb05ba7808a10d3855411637439e273","kitSha256":"d6f93479f0fb3bb794d261fb3fe60443ddcd9d58439aab9647694d16314e8417","changed":3340},
        "w412-touch-dpr2-s1": {"v138Size":"740x406","kitSize":"740x406","v138Sha256":"864a5e847d7f3a065ed93a670d98ebee6bc4d5181105bf8ed40175841c824686","kitSha256":"eda19a0586134beff1226ba8717a03ca15b8a9679014fe50d98258ed69553be9","changed":3340},
        "w412-touch-dpr2-s1.15": {"v138Size":"740x436","kitSize":"740x436","v138Sha256":"da5330e0db0b1b62706da26ae29d1a88224ff750f9b2eb0ed17cf23c852de7a0","kitSha256":"1e8f7284b31894bc2783e55c7af0f901f4306c946fa52b881e685052aedc914a","changed":3340},
        "w412-touch-dpr2-s1.3": {"v138Size":"740x466","kitSize":"740x466","v138Sha256":"67c2f3ee53c3e1effb98132ae37a8ecaa083358b9cc97507d8fccc31da0efe2b","kitSha256":"5204f6bfacf2ab8a75419e7d114329682ff8d794ca93de511251ead854dd6459","changed":3340},
        "w412-touch-dpr2-s2": {"v138Size":"740x746","kitSize":"740x746","v138Sha256":"dd557c69ad135964e439e3cb5b0a43fbfb23449e96d05f316a787a97b25be59e","kitSha256":"76a47f2b7de3200f0f8e9f37cc06239d1e955846e14b3303e2f7df05a8b1efe6","changed":3340},
      },
    },
  ],
};
