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
const A48_AT_CAPACITY_FRACTIONAL =
  "Analyst A48 + A50 (A15 + A25): fractional-DPR (1.25) anti-aliasing differences (<= 31 px, < 0.02 %, all rects equal) that cannot auto-promote to A48 raster-only because allowed A50 root.line-height sets valuesEqual=false";
const A48_A74_READ_ONLY_RASTER =
  "Analyst A48 + A74 (D-076) + A50 (A15 + A25): equal-rect raster differences on read-only (30 fractional-DPR 1.25/1.5 captures <= 548 px and 14 integer-DPR maxChannelDelta=1 disabled-opacity compositing edges <= 508 px, all <= 2,000 px per D-076) that cannot auto-promote because allowed A50 root.line-height sets valuesEqual=false";
const A100_A26_2_READ_ONLY_BORDER =
  "Analyst A100 / A26.2 (permanent exact pin, not a D-076 stretch): equal-rect read-only w412-dpr2-s2 capture (732x634, changed 2,032 px = 0.4378 %, maxChannelDelta 1 <= 3) pinned under A26.2 where opacity 0.38 compositing of disabled J3Button horizontal borders rounds by 1/255 across four device-px rows (maxChannelDelta recorded here rather than as a pin key because allowed A50 root.line-height sets valuesEqual=false)";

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
        "w412-touch-dpr1.25-s0.8": {"v138Size":"463x230","kitSize":"463x230","v138Sha256":"776b5e02f9d25993ad925e709c1e7a92d47f808a9fa4f965df990d9e86b0bdca","kitSha256":"eeed43283b50e9e5eccfe20421696c30234eea958c2b01d79e66e2cf76f72055","changed":1610},
        "w412-touch-dpr1.25-s1": {"v138Size":"463x254","kitSize":"463x254","v138Sha256":"73d74408b7c6d951fab8971f56b772bda70becc82fd2a664cc6223991baa8f87","kitSha256":"d735f16d3c9def1acdd079e8d4bfcd906a791d4dc83f557c39b0d1f7abe17e9d","changed":1592},
        "w412-touch-dpr1.25-s1.15": {"v138Size":"463x273","kitSize":"463x273","v138Sha256":"f1876becfe951901404e077c9b40dc8bbfd953b363b87b7f92b53ac6a873bd2b","kitSha256":"189f247b95099b62396589c85fe192e776daac98a5d893b7515d457b94c9afb9","changed":1327},
        "w412-touch-dpr1.25-s1.3": {"v138Size":"463x291","kitSize":"463x291","v138Sha256":"fc97b16d3360dca85efca0ed246cdfae50c6015c7ca70f008e754fbcda845af9","kitSha256":"3f17daf84e07aaf4f7a2f4b573a821df883e7bcfcf8f294902dc94a217ef03c1","changed":1587},
        "w412-touch-dpr1.25-s2": {"v138Size":"463x466","kitSize":"463x466","v138Sha256":"e3b6808062927ba157ba11f56f3d9f1e088581c20a2bb8d7fc7677dc6abc1ed1","kitSha256":"0a06d3a8c4b62232dd22c3a1ac36d081967fd322a0fd5bba98085770a647250c","changed":1592},
        "w412-touch-dpr1.5-s0.8": {"v138Size":"555x276","kitSize":"555x276","v138Sha256":"03b779c9b508e1af651a9321bb77823d73a17cf5d97e24dcd59c0d8e2dedbc6b","kitSha256":"1d73c2e2d6dac8aa85cae302f660fa19e298ad8244746b46c0e6fd5d8982bc90","changed":2200},
        "w412-touch-dpr1.5-s1": {"v138Size":"555x305","kitSize":"555x305","v138Sha256":"b969775df633c00d5fe92cd027eff80ae74017e4875cb7bcb67f36b10e33734c","kitSha256":"64b65eb9580f5804b45e97194f0d17a558765ef61ee0cc30e6e134222a88d630","changed":2200},
        "w412-touch-dpr1.5-s1.15": {"v138Size":"555x327","kitSize":"555x327","v138Sha256":"f020a8b136be0dd57c2861b9e925b9e341975e64f743299e0a11fc81e4dfcc95","kitSha256":"7af5ed214270d42003a7166b693874f675d396cde55fa19427d9abeebb4bdb49","changed":1890},
        "w412-touch-dpr1.5-s1.3": {"v138Size":"555x350","kitSize":"555x350","v138Sha256":"6d295823df4d11fe7d11a370026ba2305a24699d4b8203fd77f9d97dd844f378","kitSha256":"d0929bc5b8d0246fc66b6741d468b47e033d8cf360167b0eba8f0a7798fef918","changed":2200},
        "w412-touch-dpr1.5-s2": {"v138Size":"555x560","kitSize":"555x560","v138Sha256":"60a2e2abd2cab53e6f8769d9a9cab6a58e3e9998379625a257fc1d73d96b7e3b","kitSha256":"239cc5db1136a928a1973cbfbfb6d83e51f5d2c405991959dae2479963d2a5e3","changed":2202},
        "w412-touch-dpr2-s0.8": {"v138Size":"740x368","kitSize":"740x368","v138Sha256":"41805991a9e4cda6ec93fbafdbb35d211fb05ba7808a10d3855411637439e273","kitSha256":"d6f93479f0fb3bb794d261fb3fe60443ddcd9d58439aab9647694d16314e8417","changed":3340},
        "w412-touch-dpr2-s1": {"v138Size":"740x406","kitSize":"740x406","v138Sha256":"864a5e847d7f3a065ed93a670d98ebee6bc4d5181105bf8ed40175841c824686","kitSha256":"eda19a0586134beff1226ba8717a03ca15b8a9679014fe50d98258ed69553be9","changed":3340},
        "w412-touch-dpr2-s1.15": {"v138Size":"740x436","kitSize":"740x436","v138Sha256":"da5330e0db0b1b62706da26ae29d1a88224ff750f9b2eb0ed17cf23c852de7a0","kitSha256":"1e8f7284b31894bc2783e55c7af0f901f4306c946fa52b881e685052aedc914a","changed":3340},
        "w412-touch-dpr2-s1.3": {"v138Size":"740x466","kitSize":"740x466","v138Sha256":"67c2f3ee53c3e1effb98132ae37a8ecaa083358b9cc97507d8fccc31da0efe2b","kitSha256":"5204f6bfacf2ab8a75419e7d114329682ff8d794ca93de511251ead854dd6459","changed":3340},
        "w412-touch-dpr2-s2": {"v138Size":"740x746","kitSize":"740x746","v138Sha256":"dd557c69ad135964e439e3cb5b0a43fbfb23449e96d05f316a787a97b25be59e","kitSha256":"76a47f2b7de3200f0f8e9f37cc06239d1e955846e14b3303e2f7df05a8b1efe6","changed":3340},
      },
    },
    {
      id: "a48-at-capacity-fractional-dpr-pixels",
      ruling: A48_AT_CAPACITY_FRACTIONAL,
      cause:
        "Fractional-DPR 1.25 subpixel raster anti-aliasing differences (<= 31 px, all rects equal) on at-capacity desktop captures where allowed A50 root.line-height sets valuesEqual=false and blocks A48 auto-promotion.",
      removalTrigger: "permanent",
      state: "at-capacity",
      pixels: {
        "w1024-dpr1.25-s0.8": {"v138Size":"903x205","kitSize":"903x205","v138Sha256":"cb3e72ef42fc74a9269ea6eac082936870e41aa00f63aba748056c52bd573d62","kitSha256":"cc2e0fb34417fe432e5c1d9d7c8825f0a6c129cb558299506897c3a531c63612","changed":24},
        "w1024-dpr1.25-s1": {"v138Size":"903x229","kitSize":"903x229","v138Sha256":"2ce8d3f0a7bf6d29e00e39eb745e90362b203fe09ab969a539d0973c8f50febe","kitSha256":"cb75eea97a9b5aa90b530438324a0f4839610eb4aafbb1ec338f1e0ed8a5fea0","changed":10},
        "w1024-dpr1.25-s1.15": {"v138Size":"903x248","kitSize":"903x248","v138Sha256":"cff6a7da85f4c17e2c39a253ec5fc228f5a0b8ba91c3bf5391da73a6761ba80f","kitSha256":"04ebbf274f241086a89a9f025bf2b0874b0e9e0958f1fe7917590b457cf50a04","changed":6},
        "w1024-dpr1.25-s1.3": {"v138Size":"903x266","kitSize":"903x266","v138Sha256":"f590cf3b587df19febe40c1c8d9f8c47e918cbb558781174c628923d659cbe02","kitSha256":"c51f9aefad1bd5f2131307f2cc93a0c4319eb14e5051bb51634df115756cd515","changed":2},
        "w1024-dpr1.25-s2": {"v138Size":"903x356","kitSize":"903x356","v138Sha256":"35e7f66a5bdb554342313e534f3893c499daa0983d53ab02ecf3f08f613c0ca9","kitSha256":"8109356b7e5464593b7428893f050801431895d9d4313d0eb98ba501e1b6d12d","changed":2},
        "w1280-dpr1.25-s0.8": {"v138Size":"928x205","kitSize":"928x205","v138Sha256":"9e577b3ae70bfdf0cd28106a75173eb29ea45845dc62930a78bb5f2babf53a78","kitSha256":"73714ea29b7e3b923337b3fe06617443553c39ec6712252de98e21ac4fa7c155","changed":24},
        "w1280-dpr1.25-s1": {"v138Size":"928x229","kitSize":"928x229","v138Sha256":"0741de386c9f9b6f49df666206e0f229b8c8e59e3e33e1e46690e6f9005c9b8b","kitSha256":"8b7ebc1bf880dfd7c0df65572c0ee149a2d02ecfb92da2f7c35d9998e0bce3e0","changed":10},
        "w1280-dpr1.25-s1.15": {"v138Size":"928x248","kitSize":"928x248","v138Sha256":"983e78490d7d52bde7280833dbdacfe9682c0cbe2c04b90cbcb686f7965d4bba","kitSha256":"dd2c25bd8bde297df49507803f9b743a9168c55308b834c4146311fa7a8c32b9","changed":6},
        "w1280-dpr1.25-s1.3": {"v138Size":"928x266","kitSize":"928x266","v138Sha256":"8f9358a4396600730b6ba2556ffc5fb8e9e8f60aa43d0a16a96de643486ec250","kitSha256":"c0b3881621b3e10cbed12b822aaace4327491a7d5c9c85bcafa871a02ca14855","changed":2},
        "w1280-dpr1.25-s2": {"v138Size":"928x356","kitSize":"928x356","v138Sha256":"fa313f6399a07ede02f2a210d21bce634a07206beaaddf0917b083adacf3a0c3","kitSha256":"eba1c6f0359a482b4784bb6bd2884a2a9784ada45da71fa0a09523af56cfb2a5","changed":2},
        "w1440-dpr1.25-s0.8": {"v138Size":"928x205","kitSize":"928x205","v138Sha256":"4deba79aae42ddac9b20ce341376c3e32530a65153d1d741ea78a3c72dd0b5df","kitSha256":"c286a740319c576c1a9e631fbfcbb506fe415820db77caf90d44b54819ce22b9","changed":24},
        "w1440-dpr1.25-s1": {"v138Size":"928x229","kitSize":"928x229","v138Sha256":"0741de386c9f9b6f49df666206e0f229b8c8e59e3e33e1e46690e6f9005c9b8b","kitSha256":"8b7ebc1bf880dfd7c0df65572c0ee149a2d02ecfb92da2f7c35d9998e0bce3e0","changed":10},
        "w1440-dpr1.25-s1.15": {"v138Size":"928x248","kitSize":"928x248","v138Sha256":"983e78490d7d52bde7280833dbdacfe9682c0cbe2c04b90cbcb686f7965d4bba","kitSha256":"dd2c25bd8bde297df49507803f9b743a9168c55308b834c4146311fa7a8c32b9","changed":6},
        "w1440-dpr1.25-s1.3": {"v138Size":"928x266","kitSize":"928x266","v138Sha256":"8f9358a4396600730b6ba2556ffc5fb8e9e8f60aa43d0a16a96de643486ec250","kitSha256":"c0b3881621b3e10cbed12b822aaace4327491a7d5c9c85bcafa871a02ca14855","changed":2},
        "w1440-dpr1.25-s2": {"v138Size":"928x356","kitSize":"928x356","v138Sha256":"fa313f6399a07ede02f2a210d21bce634a07206beaaddf0917b083adacf3a0c3","kitSha256":"eba1c6f0359a482b4784bb6bd2884a2a9784ada45da71fa0a09523af56cfb2a5","changed":2},
        "w412-dpr1.25-s0.8": {"v138Size":"458x360","kitSize":"458x360","v138Sha256":"39c4e1b27fb72859c9e6868f9e394abab6e95b8b03d85e4d2522d38e3b9dcf84","kitSha256":"3779bf18517bd78ed94480c14ffc4f7c01bd1cb5376ff5861769ebbf6304cbdb","changed":31},
        "w412-dpr1.25-s1": {"v138Size":"458x384","kitSize":"458x384","v138Sha256":"1176b6b0be4cb49f1a357e9c730c98dd6ccb04156778fc5f67cb85cfefa8d25e","kitSha256":"1ff79965a145c4e7604ddc5b12e7a17788a854c0c853b158fd52443c3d852025","changed":15},
        "w412-dpr1.25-s1.15": {"v138Size":"458x403","kitSize":"458x403","v138Sha256":"cf1ae7fd12c3f7539ecc7c23e54cd35d577d2fa334bcbdc5e1277f4f3cba601d","kitSha256":"0a5382b34e55dcea809325d8dcbc4f135883cea6194c84789148126f20317453","changed":10},
        "w412-dpr1.25-s1.3": {"v138Size":"458x421","kitSize":"458x421","v138Sha256":"98ef28a9ea5b202496d39294fb9a426296c2a265754699064964e7a1aefd8f6a","kitSha256":"ec82f8cd4e506828106b4345d009ca619b51fcc41e86f00e4dc2d1c836d9b265","changed":4},
        "w412-dpr1.25-s2": {"v138Size":"458x590","kitSize":"458x590","v138Sha256":"54dc204f462817db1ee0ab35302dd92a3b3428d5e48c08a3a049d09761be40f8","kitSha256":"6255dc6ee28279aac88233a82858649556fc194b3f92993fa31201606b718aca","changed":5},
      },
    },
    {
      id: "a48-a74-read-only-raster-pixels",
      ruling: A48_A74_READ_ONLY_RASTER,
      cause:
        "Equal-rect fractional-DPR (A48) and integer-DPR delta-1 disabled-opacity compositing (A74) raster differences on read-only captures where allowed A50 root.line-height sets valuesEqual=false and blocks automatic raster-only promotion.",
      removalTrigger: "permanent",
      state: "read-only",
      pixels: {
        "w1024-dpr1-s2": {"v138Size":"722x285","kitSize":"722x285","v138Sha256":"4278cf22bbddfc3d831922b93e142411fe347a670c563acadbdd6558f1646d60","kitSha256":"25aab2d4495b326b2fafdd08873723202e62547130ec2ba7d656e927e5a574c2","changed":254},
        "w1024-dpr1.25-s0.8": {"v138Size":"903x205","kitSize":"903x205","v138Sha256":"214c84777f750e4704ffa7d95711946eba04f978976b0a0b22ca75347c0f00c6","kitSha256":"484b98a0e2bf592da357d2dae6bef6f22ed8180b3548e41d315e2ca5b5b270a9","changed":17},
        "w1024-dpr1.25-s1": {"v138Size":"903x229","kitSize":"903x229","v138Sha256":"ef4644e713ca8ffead8988e26cdbe1f28633480649d3e0dabef1f240631c3dec","kitSha256":"b5abf5ae6f23230adbc22267109950951560181032a1c6c708d350199e165906","changed":18},
        "w1024-dpr1.25-s1.15": {"v138Size":"903x248","kitSize":"903x248","v138Sha256":"e04c58351f9c01fa2543f7d05f722fa1b9ccba079917e79e2e296502c68a2f72","kitSha256":"49bf4f1961b4bff4ef56ea12e47a689d8e9cfad4966f8e5e9213a26fe2f3074c","changed":4},
        "w1024-dpr1.25-s2": {"v138Size":"903x356","kitSize":"903x356","v138Sha256":"5ed03f2467a9dfb39ed9b1c8abc99a737112cd257514924e8b42ff69a1ebc655","kitSha256":"131d0b4503375c3a78328bffd29bd4078b80cc681faa21d0a6b8951778eb6271","changed":508},
        "w1024-dpr1.5-s2": {"v138Size":"1083x428","kitSize":"1083x428","v138Sha256":"267dcc851f33950491e04d84e3203c395288f70a0e0d923b30507a3f52506ffe","kitSha256":"782ea0072ef7c952d3d62aeb8324259a35fa650b1a16be05ad72361ec53330e4","changed":508},
        "w1024-dpr2-s1.15": {"v138Size":"1444x396","kitSize":"1444x396","v138Sha256":"124d14cac5a08d3a2efcf72d095f715f40d1fc95d81f56204889884053f0d0c7","kitSha256":"de2e3b2d8bad2723f53a13a5daffae8274fd7f06abe1911bdfe8edd8b1e02ef9","changed":508},
        "w1024-dpr2-s1.3": {"v138Size":"1444x426","kitSize":"1444x426","v138Sha256":"d8da5c8ed72b25edd3c48402a812e2a05849411d2c57192d0214a523497d7f13","kitSha256":"4d39d977bc6c5bb2e63e6ab98d54f692126e5be863948c2d4355cc7f98eaa7d5","changed":508},
        "w1280-dpr1-s2": {"v138Size":"742x285","kitSize":"742x285","v138Sha256":"1591488aca82bd633f8e07b6f81911aa67874156e685e3f17db05c06765d5db9","kitSha256":"e5824342d4a68d29c9ef81e982a9abf0d3fb2f5ae71c7aaa54513d11f11bb722","changed":254},
        "w1280-dpr1.25-s0.8": {"v138Size":"928x205","kitSize":"928x205","v138Sha256":"186f36c7dcfc5ed607117b5fd49693455eccef54e3c52eb3b0ff38e01b5f4980","kitSha256":"32ac2b3387341b8b7f51af9b3c5a2cafae8a28fa5637cff152845518245a0e62","changed":17},
        "w1280-dpr1.25-s1": {"v138Size":"928x229","kitSize":"928x229","v138Sha256":"5a03167a4d9d75a695772b91c02c8b0fcd3592073870eaeeaa35c0d723cc0c4d","kitSha256":"e397c796597742aee432284947e148ee20d33a60a79c144f6b7e426d46da613c","changed":18},
        "w1280-dpr1.25-s1.15": {"v138Size":"928x248","kitSize":"928x248","v138Sha256":"f43bddec665361c70c27e7219c2d2690a76dc45d3ae9ea8e7cdbe170e6f9ba0f","kitSha256":"745b1a1d557e482779b4f9d162479e4778966d2deda25ac5d9d1ff4cac0bf893","changed":4},
        "w1280-dpr1.25-s2": {"v138Size":"928x356","kitSize":"928x356","v138Sha256":"ba768d859b4292eadd77a31ede1ea5ca327b41ffdb4218eae90f879db571fcb5","kitSha256":"20d40de7c4b5e667740c711784bedfff6eee659add07912ab5f683e86cb6dbbf","changed":508},
        "w1280-dpr1.5-s1.3": {"v138Size":"1113x320","kitSize":"1113x320","v138Sha256":"0cbf0d0359fc6e660720a924fb11a8354cb3f628d69b30e6db162272aca4a995","kitSha256":"903c03e1275367ad615b5db6b96098b8fda37cb027fae6157bf195a2b4d7fcf8","changed":508},
        "w1280-dpr2-s1.15": {"v138Size":"1484x396","kitSize":"1484x396","v138Sha256":"9d49f42cd1db9902bd8487fcae21e31705d66537dae661588627a688ad1835da","kitSha256":"6fdd062468fd126c520f969c64836801fdd1b7556e9c65a6cfca4237ecd51e53","changed":508},
        "w1440-dpr1-s1.15": {"v138Size":"742x198","kitSize":"742x198","v138Sha256":"b89ffa098b3dcd0d71ad4a3775e96a0cb276c2122be660ed88a4d749ce178147","kitSha256":"9b0e8730d616196bd8dbfc393bee5f1f39bcbe9e81187a0826d13c80fac045e6","changed":254},
        "w1440-dpr1-s1.3": {"v138Size":"742x213","kitSize":"742x213","v138Sha256":"d4d12d744a4a0cb1bafe722de84c8ed852cf011abca9b408f102bf510e9647a8","kitSha256":"1b07cd577629194e9021a66d8a36a4400d87dc3dd07a975ebfb1f0eb3df7daec","changed":254},
        "w1440-dpr1-s2": {"v138Size":"742x285","kitSize":"742x285","v138Sha256":"fc9857fed2b59d78e526318d477cb3870ed277fe0a29cdd3df0898e6a9c5aeb1","kitSha256":"16cd537b81fef396cfaadfe0a4dafe3bcd8807e510dfd138431aa508e9f343ad","changed":254},
        "w1440-dpr1.25-s0.8": {"v138Size":"928x205","kitSize":"928x205","v138Sha256":"6082f5d3a6b69e8fc0b91af17baa5cbf7bbb655a9ffc663872734d47bb81b05e","kitSha256":"d3face6c80a2a60390e570dfc374ab9549048d020bfb2a70db8254ea0bbdf1cf","changed":17},
        "w1440-dpr1.25-s1": {"v138Size":"928x229","kitSize":"928x229","v138Sha256":"b437b695ca313599e1b24bb16394980f3bbc2c96d994fc88e88f9cac168baf22","kitSha256":"5f8cbe059e52e6d2820bb39d878428a502cc52a0fda3962b71cd6fe79cfddb0f","changed":18},
        "w1440-dpr1.25-s1.15": {"v138Size":"928x248","kitSize":"928x248","v138Sha256":"4c44945fb719c8df1b1d0718367bfe9e5f75c36c73e6ca51e8fba5241f77706d","kitSha256":"94168fe825cbcd1ca37d525310d3d6a85439d8f5df0b3f424f4641f3d5928ce9","changed":4},
        "w1440-dpr1.25-s2": {"v138Size":"928x356","kitSize":"928x356","v138Sha256":"3ba1231d52bdcc17259a61602daf67e7c8c61ccac0daca6991a29ebfa1c8e0d9","kitSha256":"4322d36b0765fa2307666daa04d494f49966453094140d6b63e7a10279808cea","changed":508},
        "w1440-dpr2-s1.15": {"v138Size":"1484x396","kitSize":"1484x396","v138Sha256":"b10576a761d7332bb84a0bab206108aa25860c7af23fdc83689aa2e8ce639eb2","kitSha256":"ef4ca5d4a0a4faa15092de7535236b3ded9c7ae01e90045b92e1470d06942c62","changed":508},
        "w412-dpr1-s2": {"v138Size":"366x317","kitSize":"366x317","v138Sha256":"8569866765177131a219b49fb51421ded5bf825e2bd2fc8ccd039aaaeaa51b10","kitSha256":"bc909dd696ef627380b56a80321e3f3555101e8238b7954fc140dea76cd232d7","changed":177},
        "w412-dpr1.25-s0.8": {"v138Size":"458x205","kitSize":"458x205","v138Sha256":"34365370e966b256d7b81a5ed6d8aaa0fd09041a89583033c37c4232a6b57ed9","kitSha256":"c75e7350a055d06352080920418461f75a1c0de1ece360766ec655d1f842ba44","changed":17},
        "w412-dpr1.25-s1": {"v138Size":"458x229","kitSize":"458x229","v138Sha256":"8c8ee2eeab5db32e1a837085b9a38ec7ee08504369db4551c09a0d9ec9ed4dc9","kitSha256":"97e21725d088c1cc04c1e7b2260f4468082dc3ef8b9c22a96ddb8c37ea79b066","changed":18},
        "w412-dpr1.25-s1.15": {"v138Size":"458x248","kitSize":"458x248","v138Sha256":"3c72c566d24e7fa7a022f5d1498198eb7949733593c6664edb1387cec1ca4c46","kitSha256":"cc5358a77aba92ba70f08723753c623f76e93d03a8a9f165f0c08df24736487f","changed":4},
        "w412-dpr1.25-s2": {"v138Size":"458x396","kitSize":"458x396","v138Sha256":"3d87a234c11881b700e568e3b37bffc0222f6a5a832f3cfaafe3b223f4383191","kitSha256":"4ef176edd63fff1ad771a9005a17fca4594f432130bed823e4414ffe1b056cd9","changed":548},
        "w412-dpr1.5-s1.3": {"v138Size":"549x320","kitSize":"549x320","v138Sha256":"cacbec7201bd348096259826910c294b96f75e8aafa0a2feaec2416f15d82abe","kitSha256":"9cba14dbfaa6891a4c84b42c64798c406c5e910a4300069335df4d31c908c2ed","changed":508},
        "w412-dpr1.5-s2": {"v138Size":"549x476","kitSize":"549x476","v138Sha256":"8d553ee15524322c91acd7f8b6a74a8d860b27b712dcda6a001fda5acf5db786","kitSha256":"a536de57982bf8fe60d64c25d30d3399535e8c0a3680b08401acf1791c294ed7","changed":508},
        "w412-dpr2-s1": {"v138Size":"732x366","kitSize":"732x366","v138Sha256":"68bbbf4f5a1c42e9cde4bc361edad651975ebcbdc5fa29bd4a2c79d4a9bbfc00","kitSha256":"0d79cabdb3b93a2e64a4a755f9d7bb069e61ad388f2f3ee107df404c8b479db5","changed":508},
        "w412-dpr2-s1.3": {"v138Size":"732x426","kitSize":"732x426","v138Sha256":"ab04d0a80f141b9886ce7f131b3e0e3aeefc8b855d4aaffbc71113364cd33c3f","kitSha256":"85735630e016c18951e109202369c89546621c087edc8472c867cdbd76cf4c52","changed":508},
        "w412-touch-dpr1.25-s0.8": {"v138Size":"463x215","kitSize":"463x215","v138Sha256":"1f2664d193865da13dfd1c7a3129be0b96c43283a89f685f6ca359b5af394fe4","kitSha256":"6c75757da3b52c3273416685b39c2658bf3a34bc01c691bfeb2c8a857f2a41ea","changed":25},
        "w412-touch-dpr1.25-s1": {"v138Size":"463x239","kitSize":"463x239","v138Sha256":"325888c70bcb2c536c7d900b35783d482735b6f8734e29a543aaf7b67f08eb1b","kitSha256":"87b2c416172ece4ba6f63bc989e5014cfc415661fb50642c1957a45e5ea83086","changed":24},
        "w412-touch-dpr1.25-s1.15": {"v138Size":"463x258","kitSize":"463x258","v138Sha256":"15312ef5a3dcd377875230fff6d684fe9a3d25acc6434c541abfcd9972241805","kitSha256":"0fca4ad54cc6cac2a0b4e4935ca7ad10af0216c9123ead1c6b8c5f8573fe0c1a","changed":12},
        "w412-touch-dpr1.25-s1.3": {"v138Size":"463x276","kitSize":"463x276","v138Sha256":"296bd0e90997fb39f79a3064b5201458a89b8e0f773b04f328719dc49be8e125","kitSha256":"7c4a77961af56f52a0eea69ddf3c6b219f1ae27f52ea7429bb10fee24ecb32bf","changed":12},
        "w412-touch-dpr1.25-s2": {"v138Size":"463x496","kitSize":"463x496","v138Sha256":"99aa424017dc92a66b6605aa8b1606c523787e5a121a909bd7f031bf8ac83e94","kitSha256":"153496539f14d9bcfdb0ffcbe4db1c6103ed93e2f7718d8d74208e0753cd6f5f","changed":16},
        "w412-touch-dpr1.5-s0.8": {"v138Size":"555x258","kitSize":"555x258","v138Sha256":"4d486ec7b7b81b06b5fd992c212e3e793fd5a72fae023d05e2cfe0cd36701f7e","kitSha256":"706e25dc4f50c835b3d228b073e42f2fc99d515839bd17679635556c624a40f9","changed":4},
        "w412-touch-dpr1.5-s1": {"v138Size":"555x287","kitSize":"555x287","v138Sha256":"f467aaf74e488418a9708fca2b18cd673b36bf7ecd9434ae2379a7f20cc538bd","kitSha256":"d1596da47be7214d1d6b35d444fc04c9cd56e50643c463abfed1a4ed86f2896d","changed":4},
        "w412-touch-dpr1.5-s1.15": {"v138Size":"555x309","kitSize":"555x309","v138Sha256":"079365f2d60baba6e923957b7a91843cc1e48e62776e136b51bc2240d235d055","kitSha256":"9ec23ce4f396cde1c09f6dd9d23b9de306bb30571b9fee8574658c91dc2dccad","changed":8},
        "w412-touch-dpr1.5-s1.3": {"v138Size":"555x332","kitSize":"555x332","v138Sha256":"3232668ce655ae106d94462cc968ac9495f4ad770e832f0a4a2075fe5b272c73","kitSha256":"f68c47815183f429f22e172dd70b8b58b73b16b4ae611ed9975cd7c5b21ce4bb","changed":4},
        "w412-touch-dpr1.5-s2": {"v138Size":"555x596","kitSize":"555x596","v138Sha256":"a81e9eb781b054b1f4df5e4b6266099e8486fa4ca0836ff9165be229c33d0182","kitSha256":"9f9483856762f58a52b5bb0d120c102dee51765befdcf86e7c11dae10bfc72c9","changed":132},
        "w412-touch-dpr2-s1.15": {"v138Size":"740x412","kitSize":"740x412","v138Sha256":"d967baf2276757fdaa8c3cf3a8f84acdfef90d3149380552d0d7541802a5d142","kitSha256":"358de9394c88330afa93217857ff6d40168a019acbf72e1c08ae75dc479dea95","changed":416},
        "w412-touch-dpr2-s1.3": {"v138Size":"740x442","kitSize":"740x442","v138Sha256":"07509eda23aa52e195ce34d3d91fc1f2b30ff84e8f35bead4fcc070923d68e7b","kitSha256":"a5f90d964e70b6bdbd7d2452c0fb84d8ac20309b1f74abf04944f7d66f83193b","changed":376},
      },
    },
    {
      id: "a100-read-only-w412-dpr2-s2-disabled-border-pin",
      ruling: A100_A26_2_READ_ONLY_BORDER,
      cause:
        "A100: opacity 0.38 compositing of the disabled J3Button borders rounds by 1/255 (four device-px rows).",
      removalTrigger: "permanent",
      state: "read-only",
      pixels: {
        "w412-dpr2-s2": {"v138Size":"732x634","kitSize":"732x634","v138Sha256":"045c5af0ec0b985a58b75225ee19d39057818c700c0639acda5c19204ce3fdf1","kitSha256":"ccf5f6e702ddfd8e2d3a074b0b897672446efb77af8348ede9d4b0c5f70e8796","changed":2032},
      },
    },
  ],
};
