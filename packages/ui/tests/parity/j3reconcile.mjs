// J3Reconcile against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3-17 draws Matched, Partial, Awaiting, Unmatched, Loading, and Error in the page's States card (#states).
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-reconcile`;
const kit = "#parity-reconcile";

export default {
  id: "j3reconcile",
  route: "/components/j3reconcile/",
  v138: { hash: "j3reconcile" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Reconcile",
    props: { id: "parity-reconcile" },
    width: "container",
  },
  parts: {
    root: ":scope",
    content: ":scope > :first-child",
    leftSide: ":scope :is(.rec-side.rec-left, .j3-reconcile-side--left, .j3-skeleton, .j3-notice.error strong, .j3-error-state-title)",
    bridge: ":scope :is(.rec-bridge, .j3-reconcile-bridge, .j3-skeleton, .j3-notice.error svg, .j3-error-state svg)",
    rightSide: ":scope :is(.rec-side.rec-right, .j3-reconcile-side--right, .j3-skeleton, .j3-notice.error button, .j3-error-state-retry)",
    meta: ":scope :is(.rec-side.rec-left .rec-meta, .j3-reconcile-side--left .j3-reconcile-meta, .j3-skeleton > div, .j3-notice.error .j3-notice-copy, .j3-error-state-copy)",
    footer: ":scope :is(.rec-foot, .j3-reconcile-foot, .j3-skeleton, .j3-notice.error, .j3-error-state)",
  },
  states: {
    matched: {
      inventory: "Matched ✓",
      drive: "rest",
      v138: unit(1),
      kit,
      props: {
        left: { kind: "Wire W12", ref: "MT103-8821", title: "Bramblequay deposit wire", party: "Alderstone Sample Bank · •••• 4812", date: "Dec 14", amount: 18400, currency: "USD" },
        right: { kind: "Receipt R12", ref: "RCPT-4409", title: "Bramblequay incoming credit", party: "Coralbay Sample Bank · •••• 9034", date: "Dec 14", amount: 18400, currency: "USD" },
        state: "matched",
        note: "Exact amount and reference verified across both statements.",
      },
    },
    partial: {
      inventory: "Partial ◐",
      drive: "rest",
      v138: unit(2),
      kit,
      props: {
        left: { kind: "Wire W14", ref: "MT103-8910", title: "Tallowbox packaging transfer", party: "Alderstone Sample Bank · •••• 4812", date: "Dec 13", amount: 4320.5, currency: "USD" },
        right: { kind: "Receipt R14", ref: "RCPT-4421", title: "Tallowbox bank receipt", party: "East Bay Bank · •••• 7710", date: "Dec 13", amount: 4295.5, currency: "USD" },
        state: "partial",
        note: "$25.00 intermediary lifting fee deducted before credit.",
      },
    },
    awaiting: {
      inventory: "Awaiting ○",
      drive: "rest",
      v138: unit(3),
      kit,
      props: {
        left: { kind: "Wire W15", ref: "MT103-8944", title: "Larkspur customs prepayment", party: "Alderstone Sample Bank · •••• 4812", date: "Dec 14", amount: 9200, currency: "USD" },
        right: null,
        state: "awaiting",
        note: "SWIFT sent 13:45; awaiting beneficiary bank credit slip.",
      },
    },
    unmatched: {
      inventory: "Unmatched ✕",
      drive: "rest",
      v138: unit(4),
      kit,
      props: {
        left: { kind: "Wire W16", ref: "MT103-8951", title: "Unreferenced supplier payment", party: "Alderstone Sample Bank · •••• 4812", date: "Dec 12", amount: 2150, currency: "USD" },
        right: { kind: "Receipt R19", ref: "RCPT-4490", title: "Unknown credit slip", party: "East Bay Bank · •••• 7710", date: "Dec 12", amount: 2310, currency: "USD" },
        state: "unmatched",
        note: "Counterparty reference and amount both disagree.",
      },
    },
    loading: {
      inventory: "Loading",
      drive: "rest",
      v138: unit(5),
      kit,
      props: { loading: true },
    },
    error: {
      inventory: "Error",
      drive: "rest",
      v138: unit(6),
      kit,
      props: { error: "Reconciliation check failed." },
    },
  },
  allow: [
    {
      "id": "a42-awaiting-pixels",
      "ruling": "Analyst A42 / D-048: outflow decimals use 77% mix (#b9575c, 4.58:1) instead of v1.38 75% (#b4555a, 4.39:1) to clear 4.5:1 text contrast",
      "cause": "J3Money outflow decimals use Analyst A42's 77% mix instead of v1.38's 75% mix to meet WCAG AA 4.5:1 contrast.",
      "removalTrigger": "permanent",
      "state": "awaiting",
      "pixels": {
        "w1440-dpr1-s0.8": {
          "v138Size": "768x166",
          "kitSize": "768x166",
          "v138Sha256": "ce74439b91f30751c86fd65c702fcc702ceec7a543de36ea9c53dd89a4587053",
          "kitSha256": "f28dda0956dd4a3f3ad8bbbc964591236dc0814fd9342c27765fbd7985577c4e",
          "changed": 62,
          "maxChannelDelta": 5
        },
        "w1440-dpr1-s1": {
          "v138Size": "768x195",
          "kitSize": "768x195",
          "v138Sha256": "0be09079701bbfb31e126fee6e7c5d1e01e4ee7b5a9f770d00e724678c811c9b",
          "kitSha256": "0881c0fabe7e6dfafefb14ac3139135921de18dabb1b5e58102049e5f68fd98c",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "768x207",
          "kitSize": "768x207",
          "v138Sha256": "340b2f86dbda6665cf093be2ecf511ae1fc2463d431e679a613c5f62cd7959cb",
          "kitSha256": "ab8381c7c36ba910f8b693d63d159f7ea90fbd933476962947460a1010b76de5",
          "changed": 107,
          "maxChannelDelta": 5
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "768x245",
          "kitSize": "768x245",
          "v138Sha256": "5021170fdbcf91693910792441acc38e604a5273ddcf3e084b8d8c84b65ad54a",
          "kitSha256": "d14b2b9b1ecf3669e1f335da55816b168a6a9d75a86e39ef0d9b19c80dba8151",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w1440-dpr1-s2": {
          "v138Size": "768x403",
          "kitSize": "768x403",
          "v138Sha256": "876c100fd934f86b2f974be6809effeac3637d312ae98994ccf6292ff5f559dd",
          "kitSha256": "38bd4b28560e92f5077eaa96b8bd34f333196fef259fcb38baf760715becebed",
          "changed": 254,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "960x208",
          "kitSize": "960x208",
          "v138Sha256": "00cf8fac17f9d3ad5c652ae5eb3f5762fdba1544d1f5f91485b7c86c4d07a18c",
          "kitSha256": "3c998197fd7df60a42285d8c9d20be72d3edad59a2127ef34f6a562d2275d369",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.25-s1": {
          "v138Size": "960x244",
          "kitSize": "960x244",
          "v138Sha256": "15359263187792b200f0e36fbf14f5859f945bcffa9dee53380261013016da24",
          "kitSha256": "f2cbe735274fbba0391daaa544cba49167a65365584bb7acc5d6c0114a59f13a",
          "changed": 117,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "960x259",
          "kitSize": "960x259",
          "v138Sha256": "052b55ae20a34a3d757504f4694857544597f4f2b44d06a57c8158dce1fa45e6",
          "kitSha256": "3d5f62dc185635f35ad08b4388df6362afc8439d5bd28a9391f2d36adf0629fd",
          "changed": 129,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "960x306",
          "kitSize": "960x306",
          "v138Sha256": "73bc03117ad558bc5aab7434f5a88d2c2109e449bbe8e180b217d180600e8893",
          "kitSha256": "e7a0db9de5170c22e1f2ac48a1167ea27c9d2a14470ecfbc9ad2dc42ae2ad027",
          "changed": 188,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "960x504",
          "kitSize": "960x504",
          "v138Sha256": "6ce14427745433752cc862c74f3165f4dbe99d9f300381af0fa9e5b12a47465a",
          "kitSha256": "98638020b0c3916a0c2b26ec9ebb136393ab60ff1dc58f320bf988b38976f1cc",
          "changed": 377,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "1152x249",
          "kitSize": "1152x249",
          "v138Sha256": "d1a0e8a30ecb4da178b2184829e7de5257a1e1a2b39d72ee6c4ccf655387a0c0",
          "kitSha256": "992ec7bdf2a915da4909e930dab432e07da7ae4d7110c66d494da419e57c0e43",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.5-s1": {
          "v138Size": "1152x293",
          "kitSize": "1152x293",
          "v138Sha256": "1134532ed380b205a07a7433451097341e0c69d6812a9e076f93153738d60fce",
          "kitSha256": "8d4573636524ddd9fdbeec5c77de8db10736a0db43fc283193f01d6349d36053",
          "changed": 169,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "1152x311",
          "kitSize": "1152x311",
          "v138Sha256": "f7666e55da775622d3853e75a48340e182216923792fc5b872859c455619c4c1",
          "kitSha256": "79a8380b2301663a4f0e6664463f99b7b4cd7708ad5cdee39570ed40bb8190eb",
          "changed": 204,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "1152x368",
          "kitSize": "1152x368",
          "v138Sha256": "435c3da880e9fa219b3874f0c225e2014656fca5abcc57d8c30333a09ad25fc1",
          "kitSha256": "0ff13114c6a56b809169c92ade26af1f0e4b788b4837faaaa0b37bbb7a4cd93e",
          "changed": 244,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "1152x605",
          "kitSize": "1152x605",
          "v138Sha256": "8e1bd39331065b04a9d270de32ebcc171f130895fa91273e7368fcc8cc054d5f",
          "kitSha256": "861a45699f4360d4d2dadda5263b70a17a55c6a2c16d6a8befc10edda2475dfc",
          "changed": 516,
          "maxChannelDelta": 5
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "1536x332",
          "kitSize": "1536x332",
          "v138Sha256": "2c672b4ff1a0a751f00527c467e994950998ea26270f19af1cc361760dd323a5",
          "kitSha256": "43d5897524ed32cd508ecce62d03dc4780e66c9a228d8def25faa6af76ed7f4f",
          "changed": 172,
          "maxChannelDelta": 5
        },
        "w1440-dpr2-s1": {
          "v138Size": "1536x390",
          "kitSize": "1536x390",
          "v138Sha256": "b96afcb661fef35c6b15e59d6bb70e5e6eea75b3cc356346e724c6a30ca64eb5",
          "kitSha256": "2c8246c6e95dcfaa450dc06acb7eae6bcabecde230aab616bf387eaa062dcdf6",
          "changed": 250,
          "maxChannelDelta": 5
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "1536x414",
          "kitSize": "1536x414",
          "v138Sha256": "df3e2eacbffd058da33c66400436edeac106779892d041bc5046c2d7f7d7003d",
          "kitSha256": "bdb0a3a586a0637e468c4d19b0907399c8a2bf7e79f3ae41c2f4c45b844b31d6",
          "changed": 330,
          "maxChannelDelta": 5
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "1536x490",
          "kitSize": "1536x490",
          "v138Sha256": "438827e08c8970ee824995bb32e989f47ff6bb64dbc4944aef7b8ed062074003",
          "kitSha256": "2b513545f9ec80529b508652a95c1b9e67db8d0b17dd83b89fb0dbd002050f49",
          "changed": 433,
          "maxChannelDelta": 5
        },
        "w1440-dpr2-s2": {
          "v138Size": "1536x806",
          "kitSize": "1536x806",
          "v138Sha256": "cb191544a22dac5e04a9138b6997d8aabdd84ce6828c061e2b2940016b1370f0",
          "kitSha256": "8a60f729299cf66507852fedc9021e4c04c16f2cd5ca74390d2886665fcb39fa",
          "changed": 959,
          "maxChannelDelta": 5
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "768x166",
          "kitSize": "768x166",
          "v138Sha256": "ce74439b91f30751c86fd65c702fcc702ceec7a543de36ea9c53dd89a4587053",
          "kitSha256": "f28dda0956dd4a3f3ad8bbbc964591236dc0814fd9342c27765fbd7985577c4e",
          "changed": 62,
          "maxChannelDelta": 5
        },
        "w1280-dpr1-s1": {
          "v138Size": "768x195",
          "kitSize": "768x195",
          "v138Sha256": "0be09079701bbfb31e126fee6e7c5d1e01e4ee7b5a9f770d00e724678c811c9b",
          "kitSha256": "0881c0fabe7e6dfafefb14ac3139135921de18dabb1b5e58102049e5f68fd98c",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "768x207",
          "kitSize": "768x207",
          "v138Sha256": "340b2f86dbda6665cf093be2ecf511ae1fc2463d431e679a613c5f62cd7959cb",
          "kitSha256": "ab8381c7c36ba910f8b693d63d159f7ea90fbd933476962947460a1010b76de5",
          "changed": 107,
          "maxChannelDelta": 5
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "768x245",
          "kitSize": "768x245",
          "v138Sha256": "5021170fdbcf91693910792441acc38e604a5273ddcf3e084b8d8c84b65ad54a",
          "kitSha256": "d14b2b9b1ecf3669e1f335da55816b168a6a9d75a86e39ef0d9b19c80dba8151",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w1280-dpr1-s2": {
          "v138Size": "768x403",
          "kitSize": "768x403",
          "v138Sha256": "876c100fd934f86b2f974be6809effeac3637d312ae98994ccf6292ff5f559dd",
          "kitSha256": "38bd4b28560e92f5077eaa96b8bd34f333196fef259fcb38baf760715becebed",
          "changed": 254,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "960x208",
          "kitSize": "960x208",
          "v138Sha256": "00cf8fac17f9d3ad5c652ae5eb3f5762fdba1544d1f5f91485b7c86c4d07a18c",
          "kitSha256": "3c998197fd7df60a42285d8c9d20be72d3edad59a2127ef34f6a562d2275d369",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.25-s1": {
          "v138Size": "960x244",
          "kitSize": "960x244",
          "v138Sha256": "15359263187792b200f0e36fbf14f5859f945bcffa9dee53380261013016da24",
          "kitSha256": "f2cbe735274fbba0391daaa544cba49167a65365584bb7acc5d6c0114a59f13a",
          "changed": 117,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "960x259",
          "kitSize": "960x259",
          "v138Sha256": "052b55ae20a34a3d757504f4694857544597f4f2b44d06a57c8158dce1fa45e6",
          "kitSha256": "3d5f62dc185635f35ad08b4388df6362afc8439d5bd28a9391f2d36adf0629fd",
          "changed": 129,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "960x306",
          "kitSize": "960x306",
          "v138Sha256": "73bc03117ad558bc5aab7434f5a88d2c2109e449bbe8e180b217d180600e8893",
          "kitSha256": "e7a0db9de5170c22e1f2ac48a1167ea27c9d2a14470ecfbc9ad2dc42ae2ad027",
          "changed": 188,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "960x504",
          "kitSize": "960x504",
          "v138Sha256": "6ce14427745433752cc862c74f3165f4dbe99d9f300381af0fa9e5b12a47465a",
          "kitSha256": "98638020b0c3916a0c2b26ec9ebb136393ab60ff1dc58f320bf988b38976f1cc",
          "changed": 377,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "1152x249",
          "kitSize": "1152x249",
          "v138Sha256": "d1a0e8a30ecb4da178b2184829e7de5257a1e1a2b39d72ee6c4ccf655387a0c0",
          "kitSha256": "992ec7bdf2a915da4909e930dab432e07da7ae4d7110c66d494da419e57c0e43",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.5-s1": {
          "v138Size": "1152x293",
          "kitSize": "1152x293",
          "v138Sha256": "1134532ed380b205a07a7433451097341e0c69d6812a9e076f93153738d60fce",
          "kitSha256": "8d4573636524ddd9fdbeec5c77de8db10736a0db43fc283193f01d6349d36053",
          "changed": 169,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "1152x311",
          "kitSize": "1152x311",
          "v138Sha256": "f7666e55da775622d3853e75a48340e182216923792fc5b872859c455619c4c1",
          "kitSha256": "79a8380b2301663a4f0e6664463f99b7b4cd7708ad5cdee39570ed40bb8190eb",
          "changed": 204,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "1152x368",
          "kitSize": "1152x368",
          "v138Sha256": "435c3da880e9fa219b3874f0c225e2014656fca5abcc57d8c30333a09ad25fc1",
          "kitSha256": "0ff13114c6a56b809169c92ade26af1f0e4b788b4837faaaa0b37bbb7a4cd93e",
          "changed": 244,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "1152x605",
          "kitSize": "1152x605",
          "v138Sha256": "8e1bd39331065b04a9d270de32ebcc171f130895fa91273e7368fcc8cc054d5f",
          "kitSha256": "861a45699f4360d4d2dadda5263b70a17a55c6a2c16d6a8befc10edda2475dfc",
          "changed": 516,
          "maxChannelDelta": 5
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "1536x332",
          "kitSize": "1536x332",
          "v138Sha256": "2c672b4ff1a0a751f00527c467e994950998ea26270f19af1cc361760dd323a5",
          "kitSha256": "43d5897524ed32cd508ecce62d03dc4780e66c9a228d8def25faa6af76ed7f4f",
          "changed": 172,
          "maxChannelDelta": 5
        },
        "w1280-dpr2-s1": {
          "v138Size": "1536x390",
          "kitSize": "1536x390",
          "v138Sha256": "b96afcb661fef35c6b15e59d6bb70e5e6eea75b3cc356346e724c6a30ca64eb5",
          "kitSha256": "2c8246c6e95dcfaa450dc06acb7eae6bcabecde230aab616bf387eaa062dcdf6",
          "changed": 250,
          "maxChannelDelta": 5
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "1536x414",
          "kitSize": "1536x414",
          "v138Sha256": "df3e2eacbffd058da33c66400436edeac106779892d041bc5046c2d7f7d7003d",
          "kitSha256": "bdb0a3a586a0637e468c4d19b0907399c8a2bf7e79f3ae41c2f4c45b844b31d6",
          "changed": 330,
          "maxChannelDelta": 5
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "1536x490",
          "kitSize": "1536x490",
          "v138Sha256": "438827e08c8970ee824995bb32e989f47ff6bb64dbc4944aef7b8ed062074003",
          "kitSha256": "2b513545f9ec80529b508652a95c1b9e67db8d0b17dd83b89fb0dbd002050f49",
          "changed": 433,
          "maxChannelDelta": 5
        },
        "w1280-dpr2-s2": {
          "v138Size": "1536x806",
          "kitSize": "1536x806",
          "v138Sha256": "cb191544a22dac5e04a9138b6997d8aabdd84ce6828c061e2b2940016b1370f0",
          "kitSha256": "8a60f729299cf66507852fedc9021e4c04c16f2cd5ca74390d2886665fcb39fa",
          "changed": 959,
          "maxChannelDelta": 5
        },
        "w1024-dpr1-s0.8": {
          "v138Size": "748x166",
          "kitSize": "748x166",
          "v138Sha256": "cfd0a353d823112fed5fe6e6dea8a1e7dffe670f12448ccd6883978694c11b4c",
          "kitSha256": "39e1d602389b904ebdde562e6fe9d2771b95a33e32a114c3c8ecaa7a179ff7a6",
          "changed": 62,
          "maxChannelDelta": 5
        },
        "w1024-dpr1-s1": {
          "v138Size": "748x195",
          "kitSize": "748x195",
          "v138Sha256": "dc7cc4b36b1e8bfe708b08f31f64110d1c2e2baafe5e04c7ad5bbc0f9525f21f",
          "kitSha256": "0de1dde90321031cb1933d4bf473b475b0fd8ea2578e794177247bd51c793054",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "748x207",
          "kitSize": "748x207",
          "v138Sha256": "365ae342fd509bf68e6433faacf3c3702f09d3f6d78b82ca82628afbffa115f2",
          "kitSha256": "3803f965c3d0219a0ea2c395ff28101c6575b389e6f351d9362da2619c907f46",
          "changed": 107,
          "maxChannelDelta": 5
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "748x245",
          "kitSize": "748x245",
          "v138Sha256": "d9be5f3cef40b12f652e1a9d6da834189365031727774b1d77a03a70bd9ea14a",
          "kitSha256": "21921b1fd04f7e6f116bd446cda8e3815e2dc0845bbc9a4b63720aa81c4c1727",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w1024-dpr1-s2": {
          "v138Size": "748x433",
          "kitSize": "748x433",
          "v138Sha256": "c424eab03ac7a6b19c15aa4182fbf6f6a2beffcb5cc65df081281dd806052a08",
          "kitSha256": "58cf19b8327a9b4bf43024dbbe36c25753fcea1b0f47c41990720c9e15af7a4e",
          "changed": 254,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "935x208",
          "kitSize": "935x208",
          "v138Sha256": "f45b4d7fb4a4164b374d99721b4b8e84a78729df8d9c944e86a478180c9d2744",
          "kitSha256": "619f8470f0ae23c0543ec0cdd8132eaa9054060ec84a9b497258363d26b4a9f9",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "935x259",
          "kitSize": "935x259",
          "v138Sha256": "f7afae4588502fd9a8d963089c24c67d822e9ef52c55c02620353d0728f5d1a0",
          "kitSha256": "7b198ce7935a9a1f1479be4aff3bca9739e53d63ecdc7fda64476c5f38ddeb58",
          "changed": 129,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "935x541",
          "kitSize": "935x541",
          "v138Sha256": "6786ec2a2fc6635ba2140062060803fa2cbb755628e3693101be3b9c47670009",
          "kitSha256": "0fb6db9bfaacd11e43e773117d4c44e6eb7ae2038e8e57e5ee4ffafc77704505",
          "changed": 377,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "1122x249",
          "kitSize": "1122x249",
          "v138Sha256": "58af51a4784945a09470d28ff7484231cdca30cc5d5ba7e1be8bfeb438980527",
          "kitSha256": "01d59159d7d8d5ade3f0fd0cea8176297bdb8016cfdeddeb4bd7feec1e3d94fc",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.5-s1": {
          "v138Size": "1122x293",
          "kitSize": "1122x293",
          "v138Sha256": "24892e14abb7eb263a7761e4c43a92dfd6b92ff09f4fe2f65b41d2c544d3e334",
          "kitSha256": "e4d7745f5b5fe910dda26e08aeda7e02965e611c8b153373531a07556fbad1e4",
          "changed": 169,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "1122x311",
          "kitSize": "1122x311",
          "v138Sha256": "4ff57d9a6617ac1751d9c73297e55676bdb2d5e5ebda0a5a8438d68fadb00bca",
          "kitSha256": "8847f1926e4ac03166d5adef6cadd274bfb35d788578c351e2a94a7800100cec",
          "changed": 204,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "1122x368",
          "kitSize": "1122x368",
          "v138Sha256": "a4da31d48558b99ce01cdb0756389db2e61dad6681bb02ac23f231ac6cf994c6",
          "kitSha256": "4ef0a3449e7cadc26ada94b7dc2b33b9ce8094a5c8d1ba14d69089350936589a",
          "changed": 244,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "1122x650",
          "kitSize": "1122x650",
          "v138Sha256": "cb7069edf40c25e7377dea14fa77ad2f844c0338485e12a621ac0edf7d7a4260",
          "kitSha256": "2051aae591b485c198b798384213da772c8eee73b1a98dccc19d6f3f984af095",
          "changed": 516,
          "maxChannelDelta": 5
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "1496x332",
          "kitSize": "1496x332",
          "v138Sha256": "ae790f9a2201a2c7a3881ac275b92e70eeed7ebb61af987264979fc97895988f",
          "kitSha256": "bfea629908eab0d7d1999781632d2af44b34a5a54e55f6c47daba0377789abd5",
          "changed": 172,
          "maxChannelDelta": 5
        },
        "w1024-dpr2-s1": {
          "v138Size": "1496x390",
          "kitSize": "1496x390",
          "v138Sha256": "6cfe66f200064854cc687d95093f0984965ccbf7007fc234bbf179610c1e7e2c",
          "kitSha256": "3c3c1d86a618ef7c85eae77a680441ae7fa070b2cef4312165848122a0ec1eb8",
          "changed": 250,
          "maxChannelDelta": 5
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "1496x414",
          "kitSize": "1496x414",
          "v138Sha256": "af9a710c1b76329a1f2996094ada712976ad1e2896d3398bf4187c17c226f40c",
          "kitSha256": "92299a611a3d8300184360f96afddba89af9b19f434a9e1973c05c23c9a27b78",
          "changed": 330,
          "maxChannelDelta": 5
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "1496x490",
          "kitSize": "1496x490",
          "v138Sha256": "d9248f3febb813dfebdc14e808ab2e709e0f8c462f1de13b89ac6f4546687fc7",
          "kitSha256": "3cd763d8b291d0c48c3609ef0d99e042172badd31024929242412cb45d57c6db",
          "changed": 433,
          "maxChannelDelta": 5
        },
        "w1024-dpr2-s2": {
          "v138Size": "1496x866",
          "kitSize": "1496x866",
          "v138Sha256": "c9b3e4bb8572f70b0baa10f884b8737ee75274728cff99f1566f0778b70b3519",
          "kitSha256": "75987b845dedfe2a3dc1fe2ea6c2cd3ff0bce0db606f9c8fb4c55516905ffca5",
          "changed": 959,
          "maxChannelDelta": 5
        },
        "w412-dpr1-s0.8": {
          "v138Size": "392x289",
          "kitSize": "392x289",
          "v138Sha256": "252eedd486e0fbf1b6ea885a86a56b279ae5947f7e20a15e96657bf1adf1d584",
          "kitSha256": "d789b35f4851884037a9d3d560837b35190d94505d6b75d0f982c139f19b3918",
          "changed": 62,
          "maxChannelDelta": 5
        },
        "w412-dpr1-s1": {
          "v138Size": "392x339",
          "kitSize": "392x339",
          "v138Sha256": "aaa524ef8e242e90ce152036221d3496b4e52b180b5ed649bc86d5f17fe292d0",
          "kitSha256": "24be52d3f61c918c64093bbff6f8f5594dab3a8cebc668e509e13f427a3528c5",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w412-dpr1-s1.15": {
          "v138Size": "392x359",
          "kitSize": "392x359",
          "v138Sha256": "19c477d98822b7df82891b292458dc5faf6982bcc249dba42934a9e7fd01f1d5",
          "kitSha256": "8d72b7e2faf99f9ea5c12db285b3374220fe357a0a84860b9b8bb845c04d70d6",
          "changed": 107,
          "maxChannelDelta": 5
        },
        "w412-dpr1-s1.3": {
          "v138Size": "392x402",
          "kitSize": "392x402",
          "v138Sha256": "fdc4a4630cace5855f910df0cee13e3807ff4879336b466a38a50c89e1aa8683",
          "kitSha256": "73e5c13f7ad8c167a8ef6340a8300f4a3c75b5bd45f9c1a16a3321c90ee13257",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w412-dpr1-s2": {
          "v138Size": "392x621",
          "kitSize": "392x621",
          "v138Sha256": "1193f6b78c1e123aa8a7c6eed641620503dbffbae86a76abc94391d63df50e93",
          "kitSha256": "bb7d49ce86ab7d8609446e20f26395255236f30d69cea90d97ffe55ee201c97d",
          "changed": 254,
          "maxChannelDelta": 5
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "490x449",
          "kitSize": "490x449",
          "v138Sha256": "189e3048867fa015cd69f94c400ba1b3d32b791462915c50f717d64277c9ef47",
          "kitSha256": "a772b7ccab9c1a477567e18de1609f572c01ef640010e21447962b2d926dacc5",
          "changed": 129,
          "maxChannelDelta": 5
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "490x503",
          "kitSize": "490x503",
          "v138Sha256": "a1a375d9a5f7cd5bf261821481056852cbf90ce4a9cc0381660fec3249f2ee1c",
          "kitSha256": "1b90d683688bd1fe6aa95bc48590bb7f80f9879bcb64d0149d2947bfffec269c",
          "changed": 188,
          "maxChannelDelta": 5
        },
        "w412-dpr1.25-s2": {
          "v138Size": "490x776",
          "kitSize": "490x776",
          "v138Sha256": "61fc81a0d1350aa7cfbce3dcc9804cb80c1c825ed8e83551f44298b118318bca",
          "kitSha256": "214627447b2905bd6d8d6c8db86685fcf354c697afa4be7784ed29b6e7d96e6e",
          "changed": 377,
          "maxChannelDelta": 5
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "588x434",
          "kitSize": "588x434",
          "v138Sha256": "275ff88efb7fe8571e1614545a4c2c719a61620cbeaefb73fcf6c1ebc8ab1888",
          "kitSha256": "465a5fd60b2582637852336188646f139d73dc8775465b7608af076739ad00c3",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w412-dpr1.5-s1": {
          "v138Size": "588x509",
          "kitSize": "588x509",
          "v138Sha256": "28911540226ea3f81af62055d1de33d17ec1f028c019c4a31e10f82d82921cdd",
          "kitSha256": "a3be499fce423a09fc71d6572eaafdacaedba9969ad578ef119ec66abf714385",
          "changed": 169,
          "maxChannelDelta": 5
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "588x539",
          "kitSize": "588x539",
          "v138Sha256": "e746f308b86a9bae8aa1c1ce6ae8a7c9dbefb64bcb2e86345116019a371edd34",
          "kitSha256": "7cf98d53e0992c9039bc5553fbce2cc2719858d039e3a8280ea8697697ee263d",
          "changed": 204,
          "maxChannelDelta": 5
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "588x603",
          "kitSize": "588x603",
          "v138Sha256": "b43f69950dccbe370ba1361195a0c8b311ae36282a142f9a07f3f5e2870389ab",
          "kitSha256": "3841ee918ea173d475faad969271d6a23321f258935ca49f98291d51fde1e961",
          "changed": 244,
          "maxChannelDelta": 5
        },
        "w412-dpr1.5-s2": {
          "v138Size": "588x932",
          "kitSize": "588x932",
          "v138Sha256": "664efabbbcb915b09490ea9634af63f8fde31d35fa8a8de820d1e1382234c98e",
          "kitSha256": "8d4570696211d8522749bf7a70ffbcd7c10bf24647a000197ebccaca36295f8f",
          "changed": 516,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s0.8": {
          "v138Size": "784x578",
          "kitSize": "784x578",
          "v138Sha256": "36d6b662f8657cf0cefa9ccd04c0bb4ceaba14f59251b4b9ec415f4aea93b9ad",
          "kitSha256": "7d4592eeebfb169d077a746f6a88768420657b45a0fa6374794333b8fce89f63",
          "changed": 172,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s1": {
          "v138Size": "784x678",
          "kitSize": "784x678",
          "v138Sha256": "0af82f0b544e0556342a643caf465a761a5d147d03a06303d41d8e554533645e",
          "kitSha256": "45f7e40dbb287426142bbf3eaf9af707700942d970c5ee89f32ed65aed18ffa0",
          "changed": 250,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s1.15": {
          "v138Size": "784x718",
          "kitSize": "784x718",
          "v138Sha256": "db302a4ec90f1b2a46b384c50054e690c9f1336ac5b63523dc49201f7be1dab0",
          "kitSha256": "2147b14153d0a745d94e9150eca12794c3bed4bee639fa25c37c4925504a0fd5",
          "changed": 330,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s1.3": {
          "v138Size": "784x804",
          "kitSize": "784x804",
          "v138Sha256": "adba920d520208aa6c74a7888cdfc4c19984d658388a8bf671db6d122166d3c9",
          "kitSha256": "9683d280866e465b6cc522954d27a52f9bbb0c7067e3b84d3e3e8103d8e00368",
          "changed": 433,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s2": {
          "v138Size": "784x1242",
          "kitSize": "784x1242",
          "v138Sha256": "5aeda30e92c66cc865507a3ce558995fbf2e47df298ce75955b0327a701c59d8",
          "kitSha256": "fd10c73613efc3ef1e887b70f60b3c2254c8833462ec7762cae4a218282dfa07",
          "changed": 959,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "396x289",
          "kitSize": "396x289",
          "v138Sha256": "433cbc52429e6c087a2fdddcd991c7dd406e2299249d1498ca9cdfcbb80d49ba",
          "kitSha256": "1b0460252052101bd2b4834a664110253a3c31919cb807ca40bb180e04d267a4",
          "changed": 62,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "396x339",
          "kitSize": "396x339",
          "v138Sha256": "9e8d13cc29519abd065c68f5d81db362175ef4b4a6ae054912d8006510772c4c",
          "kitSha256": "b7a0369862856f1e799969957fc82fab2a59b484ca2371fe482646fdb8bbb952",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "396x359",
          "kitSize": "396x359",
          "v138Sha256": "b8c616c96118f60614a8edf261d95ba09b4f1b8d12c8f48b5c1ab5b07150a077",
          "kitSha256": "d4727f4e313e1b0c1f032d1536d7edef956911d639c431cb54bf88cac58bacc1",
          "changed": 107,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "396x402",
          "kitSize": "396x402",
          "v138Sha256": "409cb9b936200fbfe7e72381257e4be46c98e648ad3dfca3dacc2ee6fbca7ef7",
          "kitSha256": "f1778c5c7d2fe652edbcca0ff737f566b2706b20beae7d42879d38a51f3752a0",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "396x621",
          "kitSize": "396x621",
          "v138Sha256": "491eb665600de656ca6091d28b27e10b692c15dfb4888bdf19885d17400130b7",
          "kitSha256": "4e845450e4338a857be2e8a5ffad856ddc3a2638d20063fb332bd38af3f5cad6",
          "changed": 254,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "495x361",
          "kitSize": "495x361",
          "v138Sha256": "600621e06e5e9c27ef96486ca7af3b4cda3ffabd36f432bc90933eb3bcdc9452",
          "kitSha256": "ae00b32663ddd6ef6f80391e591f8f09fca88aa27ce88a9088993f5b5c3256d1",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "495x424",
          "kitSize": "495x424",
          "v138Sha256": "5cb29ffb8167e07dfcf8cc4007f62e0e04dbeb5cd58be7fe3f27e64b94f8b432",
          "kitSha256": "47d6dcfa84caae42ca0d3a61cc3e26c4d66a4d0f2582e939fc26a95a257b5cdf",
          "changed": 117,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "495x449",
          "kitSize": "495x449",
          "v138Sha256": "a26f0e5d7c4a94621b9a5c75a790c81c2c85326b37e4d4da487498dbdfe91f7d",
          "kitSha256": "9e5412ae7f9894cd7cfffb5aeaa6ef5647e2a9c7444ecc433a3302a79b9c29cd",
          "changed": 129,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "495x503",
          "kitSize": "495x503",
          "v138Sha256": "68211855d557c25f0682f68c9543ad4871cf81ccf1b07d24899e69255bbe69fd",
          "kitSha256": "ecc1396759cfb82cd7d2a8baffc9d45d703d8af773306805184ebaad584126b1",
          "changed": 188,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "495x776",
          "kitSize": "495x776",
          "v138Sha256": "491fdf30f16430be0c34263d8c613e3296adf7ff57fc85d561960477c0c2f438",
          "kitSha256": "e88f0d682fd37444418b90625b29e28916af3514b29c51602df2ddd6de050988",
          "changed": 377,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "594x434",
          "kitSize": "594x434",
          "v138Sha256": "ba75dcb0f83a6f407030a4442a4e8e85be163e97e54d370d81613eaf08368d87",
          "kitSha256": "141c28bef68c832e1269b6938736e2c0f841e3df5fa43bc0cec002dd03cd2eb5",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "594x509",
          "kitSize": "594x509",
          "v138Sha256": "00d9cb839e92a2e0e3ada3a67dff732f40650c0f1dd62f8562b2f8840ac65eb3",
          "kitSha256": "b68b3cb3ea86824310b6e7afb308367a477ba9e2074703d8142d7a12a6364abb",
          "changed": 169,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "594x539",
          "kitSize": "594x539",
          "v138Sha256": "e4565d689c11ecc82e20a9c36d924a9262e89ae1df7b3000945605cc6915bce2",
          "kitSha256": "affbe8af80b437577d4fc4757cf93cc1247f91127807a16a9ee6816969ae807c",
          "changed": 204,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "594x603",
          "kitSize": "594x603",
          "v138Sha256": "1d38ce9a88c1ec66c4352fd0d036943121d50cf3b39f727fe09d1a50e61415ad",
          "kitSha256": "a0bf17cf776841b8867c47fc41996bc74bb9afd3614505223686dbbec66b3fb5",
          "changed": 244,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "594x932",
          "kitSize": "594x932",
          "v138Sha256": "3855a6f31a3ca77c5caf455a81bb3a74ea191af1ad7162bb0a29d8cc47ed8a18",
          "kitSha256": "c3b66ed02d29858dce0c19c8c94d86af145ebc6f2c7311f1c5aae3273dc36045",
          "changed": 516,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "792x578",
          "kitSize": "792x578",
          "v138Sha256": "d9422f94b029ac35d916099ecf2cad4f23a2f8449030a6c0e6224da138849d1a",
          "kitSha256": "4bdd4612f2198c23a86fb71c39fe885381ff8b1e8bb20655de58ecb9702dd3d0",
          "changed": 172,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "792x678",
          "kitSize": "792x678",
          "v138Sha256": "c7b8566b4f72147c5a3da861b724303d8ec05b015826f3c3956cffc0e527a8cf",
          "kitSha256": "098038ddf0a3eeb9b8d4727ea53a6e49f546f27e11df9b0844d9ad2f33d1568f",
          "changed": 250,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "792x718",
          "kitSize": "792x718",
          "v138Sha256": "6d5409b25fa00fee59ac5a553add0b04e36422b048986dcfdb0a4d50968cf102",
          "kitSha256": "0907b1a1d5686643c7c1d6f887cb9054b4f86f8252fe49bd8b4600fe9ae3dd93",
          "changed": 330,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "792x804",
          "kitSize": "792x804",
          "v138Sha256": "05f0069db4f7647e8018ba28cbcb0211b564433d67f79433c41c3a9f0f1479c0",
          "kitSha256": "7e84550540865946f6735b663a160548025c64ff20b3440ebdda899bd5678af3",
          "changed": 433,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "792x1242",
          "kitSize": "792x1242",
          "v138Sha256": "6055ad276d577a4b815a681b807874a93c1b94357c79573fdf047e2afbac69ca",
          "kitSha256": "ce1a233b0e692ba917de5416b1e07d8846872e532cac9aa56f9f888f9d2d89dc",
          "changed": 959,
          "maxChannelDelta": 5
        }
      }
    },
    {
      "id": "a42-awaiting-a246-crop-pixel",
      "ruling": "Analyst A42 / D-048: outflow decimals use 77% mix (#b9575c, 4.58:1) instead of v1.38 75% (#b4555a, 4.39:1) to clear 4.5:1 text contrast; A246(3)",
      "cause": "J3Money outflow decimals use Analyst A42's 77% mix instead of v1.38's 75% mix to meet WCAG AA 4.5:1 contrast. A169(1)/A15: one pixel in the crop margin's last column, outside the component; not traced: 1 px in each capture.",
      "removalTrigger": "permanent",
      "state": "awaiting",
      "pixels": {
        "w1024-dpr1.25-s1": {
          "v138Size": "935x244",
          "kitSize": "935x244",
          "v138Sha256": "df7d9c6cbec4473528616739fa651b58119148db6fe3ab42c19d544f9fa5af56",
          "kitSha256": "4076e5dd966bd2e53c44132cc04f7673a371e905011fc39609681c1b5e5eac57",
          "changed": 118,
          "maxChannelDelta": 12
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "935x306",
          "kitSize": "935x306",
          "v138Sha256": "f96d5895706d03d10af86d63a1a94370cbeb2d4bc01b9db6aae74eb4256ab84d",
          "kitSha256": "7c6f34da44e8de41e114f86d1ea00b7b0660b5771e6e3c7426e555831686f2b8",
          "changed": 189,
          "maxChannelDelta": 5
        },
        "w412-dpr1.25-s1": {
          "v138Size": "490x424",
          "kitSize": "490x424",
          "v138Sha256": "1b3910df7eaa84b349b277141978e15769a04d58804ef677a491661690bbfe17",
          "kitSha256": "2dea0927b45b394482fe382e14ebada469229c30c1e77844d5fb412e3c4bbb49",
          "changed": 118,
          "maxChannelDelta": 5
        }
      }
    },
    {
      "id": "a246-awaiting-crop-pixel-s0-8",
      "ruling": "Analyst A42 / D-048; A246(3); A54.2: same bytes in hosted runs 51514820595 and 51514820582",
      "cause": "A42 decimals colour: 88 px, step at most 5. A169(1)/A15: one pixel in the crop margin's last column, outside the component; not traced: 1 px.",
      "removalTrigger": "permanent",
      "state": "awaiting",
      "pixels": {
        "w412-dpr1.25-s0.8": {
          "v138Size": "490x361",
          "kitSize": "490x361",
          "v138Sha256": "60cd36760e1104b148f60e4bd6509eb0b6abc534cb714f30a3b0423e845502e4",
          "kitSha256": "7b0dff157d53b4a6ea697d9d28f4c4fc13243a041ec69884dd504d4168c64b0e",
          "changed": 89,
          "maxChannelDelta": 5
        }
      }
    },
    {
      "id": "a35-error-content-height-s0-8",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "scale": 0.8,
      "part": "content",
      "property": "height",
      "v138": 90.40625,
      "kit": 114.40625
    },
    {
      "id": "a35-error-content-height-s1",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "scale": 1,
      "part": "content",
      "property": "height",
      "v138": 98,
      "kit": 122
    },
    {
      "id": "a35-error-content-height-s1-15",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "scale": 1.15,
      "part": "content",
      "property": "height",
      "v138": 103.703125,
      "kit": 127.703125
    },
    {
      "id": "a35-error-content-height-s1-3",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "scale": 1.3,
      "part": "content",
      "property": "height",
      "v138": 109.40625,
      "kit": 133.40625
    },
    {
      "id": "a35-error-content-height-w412-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 412,
      "scale": 2,
      "part": "content",
      "property": "height",
      "v138": 212,
      "kit": 196
    },
    {
      "id": "a35-error-content-height-w1024-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1024,
      "scale": 2,
      "part": "content",
      "property": "height",
      "v138": 136,
      "kit": 160
    },
    {
      "id": "a35-error-content-height-w1280-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1280,
      "scale": 2,
      "part": "content",
      "property": "height",
      "v138": 136,
      "kit": 160
    },
    {
      "id": "a35-error-content-height-w1440-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1440,
      "scale": 2,
      "part": "content",
      "property": "height",
      "v138": 136,
      "kit": 160
    },
    {
      "id": "a35-error-footer-height-s0-8",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "scale": 0.8,
      "part": "footer",
      "property": "height",
      "v138": 90.40625,
      "kit": 114.40625
    },
    {
      "id": "a35-error-footer-height-s1",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "scale": 1,
      "part": "footer",
      "property": "height",
      "v138": 98,
      "kit": 122
    },
    {
      "id": "a35-error-footer-height-s1-15",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "scale": 1.15,
      "part": "footer",
      "property": "height",
      "v138": 103.703125,
      "kit": 127.703125
    },
    {
      "id": "a35-error-footer-height-s1-3",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "scale": 1.3,
      "part": "footer",
      "property": "height",
      "v138": 109.40625,
      "kit": 133.40625
    },
    {
      "id": "a35-error-footer-height-w412-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 412,
      "scale": 2,
      "part": "footer",
      "property": "height",
      "v138": 212,
      "kit": 196
    },
    {
      "id": "a35-error-footer-height-w1024-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1024,
      "scale": 2,
      "part": "footer",
      "property": "height",
      "v138": 136,
      "kit": 160
    },
    {
      "id": "a35-error-footer-height-w1280-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1280,
      "scale": 2,
      "part": "footer",
      "property": "height",
      "v138": 136,
      "kit": 160
    },
    {
      "id": "a35-error-footer-height-w1440-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1440,
      "scale": 2,
      "part": "footer",
      "property": "height",
      "v138": 136,
      "kit": 160
    },
    {
      "id": "a35-error-left-side-height-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "scale": 2,
      "part": "leftSide",
      "property": "height",
      "v138": 80,
      "kit": 40
    },
    {
      "id": "a35-error-left-side-width-w412-desktop-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 412,
      "touch": false,
      "scale": 2,
      "part": "leftSide",
      "property": "width",
      "v138": 312,
      "kit": 320
    },
    {
      "id": "a35-error-left-side-width-w412-touch-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 412,
      "touch": true,
      "scale": 2,
      "part": "leftSide",
      "property": "width",
      "v138": 316,
      "kit": 320
    },
    {
      "id": "a35-error-meta-height-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "scale": 2,
      "part": "meta",
      "property": "height",
      "v138": 186,
      "kit": 146
    },
    {
      "id": "a35-error-meta-width-w412-desktop-s0-8",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 412,
      "touch": false,
      "scale": 0.8,
      "part": "meta",
      "property": "width",
      "v138": 312,
      "kit": 168
    },
    {
      "id": "a35-error-meta-width-w412-touch-s0-8",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 412,
      "touch": true,
      "scale": 0.8,
      "part": "meta",
      "property": "width",
      "v138": 316,
      "kit": 168
    },
    {
      "id": "a35-error-meta-width-w1024-s0-8",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1024,
      "scale": 0.8,
      "part": "meta",
      "property": "width",
      "v138": 668,
      "kit": 168
    },
    {
      "id": "a35-error-meta-width-w1280-s0-8",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1280,
      "scale": 0.8,
      "part": "meta",
      "property": "width",
      "v138": 688,
      "kit": 168
    },
    {
      "id": "a35-error-meta-width-w1440-s0-8",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1440,
      "scale": 0.8,
      "part": "meta",
      "property": "width",
      "v138": 688,
      "kit": 168
    },
    {
      "id": "a35-error-meta-width-w412-desktop-s1",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 412,
      "touch": false,
      "scale": 1,
      "part": "meta",
      "property": "width",
      "v138": 312,
      "kit": 224
    },
    {
      "id": "a35-error-meta-width-w412-touch-s1",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 412,
      "touch": true,
      "scale": 1,
      "part": "meta",
      "property": "width",
      "v138": 316,
      "kit": 224
    },
    {
      "id": "a35-error-meta-width-w1024-s1",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1024,
      "scale": 1,
      "part": "meta",
      "property": "width",
      "v138": 668,
      "kit": 224
    },
    {
      "id": "a35-error-meta-width-w1280-s1",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1280,
      "scale": 1,
      "part": "meta",
      "property": "width",
      "v138": 688,
      "kit": 224
    },
    {
      "id": "a35-error-meta-width-w1440-s1",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1440,
      "scale": 1,
      "part": "meta",
      "property": "width",
      "v138": 688,
      "kit": 224
    },
    {
      "id": "a35-error-meta-width-w412-desktop-s1-15",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 412,
      "touch": false,
      "scale": 1.15,
      "part": "meta",
      "property": "width",
      "v138": 312,
      "kit": 252
    },
    {
      "id": "a35-error-meta-width-w412-touch-s1-15",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 412,
      "touch": true,
      "scale": 1.15,
      "part": "meta",
      "property": "width",
      "v138": 316,
      "kit": 252
    },
    {
      "id": "a35-error-meta-width-w1024-s1-15",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1024,
      "scale": 1.15,
      "part": "meta",
      "property": "width",
      "v138": 668,
      "kit": 252
    },
    {
      "id": "a35-error-meta-width-w1280-s1-15",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1280,
      "scale": 1.15,
      "part": "meta",
      "property": "width",
      "v138": 688,
      "kit": 252
    },
    {
      "id": "a35-error-meta-width-w1440-s1-15",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1440,
      "scale": 1.15,
      "part": "meta",
      "property": "width",
      "v138": 688,
      "kit": 252
    },
    {
      "id": "a35-error-meta-width-w412-desktop-s1-3",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 412,
      "touch": false,
      "scale": 1.3,
      "part": "meta",
      "property": "width",
      "v138": 312,
      "kit": 280
    },
    {
      "id": "a35-error-meta-width-w412-touch-s1-3",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 412,
      "touch": true,
      "scale": 1.3,
      "part": "meta",
      "property": "width",
      "v138": 316,
      "kit": 280
    },
    {
      "id": "a35-error-meta-width-w1024-s1-3",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1024,
      "scale": 1.3,
      "part": "meta",
      "property": "width",
      "v138": 668,
      "kit": 280
    },
    {
      "id": "a35-error-meta-width-w1280-s1-3",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1280,
      "scale": 1.3,
      "part": "meta",
      "property": "width",
      "v138": 688,
      "kit": 280
    },
    {
      "id": "a35-error-meta-width-w1440-s1-3",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1440,
      "scale": 1.3,
      "part": "meta",
      "property": "width",
      "v138": 688,
      "kit": 280
    },
    {
      "id": "a35-error-meta-width-w412-desktop-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 412,
      "touch": false,
      "scale": 2,
      "part": "meta",
      "property": "width",
      "v138": 312,
      "kit": 354
    },
    {
      "id": "a35-error-meta-width-w412-touch-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 412,
      "touch": true,
      "scale": 2,
      "part": "meta",
      "property": "width",
      "v138": 316,
      "kit": 358
    },
    {
      "id": "a35-error-meta-width-w1024-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1024,
      "scale": 2,
      "part": "meta",
      "property": "width",
      "v138": 668,
      "kit": 448
    },
    {
      "id": "a35-error-meta-width-w1280-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1280,
      "scale": 2,
      "part": "meta",
      "property": "width",
      "v138": 688,
      "kit": 448
    },
    {
      "id": "a35-error-meta-width-w1440-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1440,
      "scale": 2,
      "part": "meta",
      "property": "width",
      "v138": 688,
      "kit": 448
    },
    {
      "id": "a35-error-root-height-s0-8",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "scale": 0.8,
      "part": "root",
      "property": "height",
      "v138": 98.40625,
      "kit": 122.40625
    },
    {
      "id": "a35-error-root-height-s1",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "scale": 1,
      "part": "root",
      "property": "height",
      "v138": 106,
      "kit": 130
    },
    {
      "id": "a35-error-root-height-s1-15",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "scale": 1.15,
      "part": "root",
      "property": "height",
      "v138": 111.703125,
      "kit": 135.703125
    },
    {
      "id": "a35-error-root-height-s1-3",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "scale": 1.3,
      "part": "root",
      "property": "height",
      "v138": 117.40625,
      "kit": 141.40625
    },
    {
      "id": "a35-error-root-height-w412-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 412,
      "scale": 2,
      "part": "root",
      "property": "height",
      "v138": 220,
      "kit": 204
    },
    {
      "id": "a35-error-root-height-w1024-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1024,
      "scale": 2,
      "part": "root",
      "property": "height",
      "v138": 144,
      "kit": 168
    },
    {
      "id": "a35-error-root-height-w1280-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1280,
      "scale": 2,
      "part": "root",
      "property": "height",
      "v138": 144,
      "kit": 168
    },
    {
      "id": "a35-error-root-height-w1440-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 1440,
      "scale": 2,
      "part": "root",
      "property": "height",
      "v138": 144,
      "kit": 168
    },
    {
      "id": "a35-error-pixels",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "pixels": {
        "w1440-dpr1-s0.8": {
          "v138Size": "768x106",
          "kitSize": "768x130",
          "v138Sha256": "6f05d3a07493bd24387d8b3569ba91c958a5a365b0a7d5f90b2b109383ec1e92",
          "kitSha256": "1d6161ab150bc27cd760cc2e4aa3d69bd0610aa1ec944d0fc87d301223e3d72f",
          "changed": 24788
        },
        "w1440-dpr1-s1": {
          "v138Size": "768x114",
          "kitSize": "768x138",
          "v138Sha256": "47e9cb9cae32ded978c8b85e6ea32f58da4ad228d89302a8551a7fa462bb9a1b",
          "kitSha256": "1d739adb8c9eef750e53cbe5903fd5f39cc094f0098badb527745e4773135bab",
          "changed": 25794
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "768x119",
          "kitSize": "768x143",
          "v138Sha256": "47096ff9a8b93547f928b68b5d48a81731ec8e9099fdfde1ee283fdacbb4d361",
          "kitSha256": "5ab6848e6d7edec1e1f1e2b446608a9c46cad5f5aadb5fe7d3bc1ca8cd01e587",
          "changed": 26755
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "768x125",
          "kitSize": "768x149",
          "v138Sha256": "0b9030cbae4fb626f2aedeef3cba3ff2f32f051263d49bb76f7c9bc5dc07ca8c",
          "kitSha256": "16dc8d27ad1576a44f4d4098ea80293da0857ec94396aacbfd5db19599db9374",
          "changed": 28283
        },
        "w1440-dpr1-s2": {
          "v138Size": "768x152",
          "kitSize": "768x176",
          "v138Sha256": "881158fdbb5e1bc865f1e791dc489b44d32e3a08e3ed5cd6a03113f6e5df035f",
          "kitSha256": "702a6ced39fb9a1f9ede78bae67f5b964c5089a456585a87f6bd45b109ab10dd",
          "changed": 34864
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "960x133",
          "kitSize": "960x163",
          "v138Sha256": "67b18ef2de1bd526d178667da45f609f7e7eaf11fb595c67e0809cec65fdf26a",
          "kitSha256": "75a7f1005fcc742fd424d722013e904d340aa4bbb59ae1e0925613844652935b",
          "changed": 38838
        },
        "w1440-dpr1.25-s1": {
          "v138Size": "960x143",
          "kitSize": "960x173",
          "v138Sha256": "058ab5834fcb45e54a0b8b2a012c2dcd7b31e29ce456e61b8c338c0dee8a303c",
          "kitSha256": "74778c31ad8ddedeeeb307278b796f28b8095d6b1cb5d95eb53de606dc4d3416",
          "changed": 40801
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "960x149",
          "kitSize": "960x179",
          "v138Sha256": "596d3b79feb6b607bc728223ca6fedabe349bec43adb771520c172e63655d11e",
          "kitSha256": "afb44446fc951c8f14676523661d78e26cd1455b2a7cb9e6464e33e1e82ed674",
          "changed": 42776
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "960x156",
          "kitSize": "960x186",
          "v138Sha256": "37934393447e3f5acabf156b7b12b07250a1ada29e898ff574631e93aaeb3d55",
          "kitSha256": "c8b760806497e8e634c876bebd79fdcf1910593a2529b9e067f652259d66d05c",
          "changed": 43869
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "960x190",
          "kitSize": "960x220",
          "v138Sha256": "9ad195a7e61bace28168f6b705ed0fe2e766dadd1755580f9e6c3126a4c7cc9e",
          "kitSha256": "374f4f773b8fca770f5b521444d876a538a1047a18735166ccb2905381cfa28e",
          "changed": 54042
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "1152x159",
          "kitSize": "1152x195",
          "v138Sha256": "eaf8d7e061a605a3f9de708241c3f7a18c88ce13068ff5848d6b593fdc4bfddd",
          "kitSha256": "32e605db9c74f3cb1910ac3841f81214adf3e0b3a01cf64e814ef42b445a44a2",
          "changed": 55510
        },
        "w1440-dpr1.5-s1": {
          "v138Size": "1152x171",
          "kitSize": "1152x207",
          "v138Sha256": "e6828a868386bb90806c822318de76b04fd683236dffcda1fbbbc9c70bd838a8",
          "kitSha256": "caf37b62160bef45ff7cb4d159158198d01eb7da41d188950b3798d9799d9ee5",
          "changed": 57929
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "1152x179",
          "kitSize": "1152x215",
          "v138Sha256": "44f3d4b923340f44d7e9c760dc6870dffba201adea755ad9bb4a1d93ad164503",
          "kitSha256": "ad73c55ab3ec17df1dc5f0b50c122bec683d41de3b2bc9d08713fd0599369822",
          "changed": 60246
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "1152x188",
          "kitSize": "1152x224",
          "v138Sha256": "6c70a58ff10670417459f859e1ab9020484704b20a5660c10209da9a35fdc542",
          "kitSha256": "cade744beb2d9de7c54b7f9816cac23041605197691e25af97a51d47366fa156",
          "changed": 62176
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "1152x228",
          "kitSize": "1152x264",
          "v138Sha256": "9035f1b4774af448397f90a0843768a16b98607b815abeea1c5dfda9b7888b82",
          "kitSha256": "603e0f50940b11e2baf931ed45acd51bdb5952de4ace75eb124c956d31ece256",
          "changed": 76735
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "1536x212",
          "kitSize": "1536x260",
          "v138Sha256": "985a7ce3afd10bad6108975951be7f32f3ff1b60d66ffbf62b5a8af4d0d3765c",
          "kitSha256": "0ef810f85bf41c17556498256b770e135c6f5a803d49bd83fb98e85179382c0e",
          "changed": 96512
        },
        "w1440-dpr2-s1": {
          "v138Size": "1536x228",
          "kitSize": "1536x276",
          "v138Sha256": "b73c315a5c519e64b8297d06ac691b2c1400371c07a983f7a131e0c3512dfb3e",
          "kitSha256": "4b6038c8201666768c153df81fdfd2f934e5814c2b7b25b895a3fc935032c9d1",
          "changed": 100706
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "1536x238",
          "kitSize": "1536x286",
          "v138Sha256": "535ab9fb13a92552ee65fda1310dabef417c7196c321de370af2a97965116c45",
          "kitSha256": "2c69bbc29e1ee1d411840b05de63f5f7767ac12993eb1b22711462359919f7e6",
          "changed": 104744
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "1536x250",
          "kitSize": "1536x298",
          "v138Sha256": "9a676a045aaa0052508f86375e42c1e621d0f0097300ce6f53e97efe07060948",
          "kitSha256": "39030158e96c3497234cca7ea99fa03fd5c2fe314d337b46e8da079cca7d7a2e",
          "changed": 108492
        },
        "w1440-dpr2-s2": {
          "v138Size": "1536x304",
          "kitSize": "1536x352",
          "v138Sha256": "3a7beeea0253611b7335a1b735b9c843f536fff0ee7b55b90dc538b5240dfea3",
          "kitSha256": "79824194a8fe44cc56af53e899f0587dd06c5e2ef88f9f1789f581ea82cc2560",
          "changed": 132827
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "768x106",
          "kitSize": "768x130",
          "v138Sha256": "6f05d3a07493bd24387d8b3569ba91c958a5a365b0a7d5f90b2b109383ec1e92",
          "kitSha256": "1d6161ab150bc27cd760cc2e4aa3d69bd0610aa1ec944d0fc87d301223e3d72f",
          "changed": 24788
        },
        "w1280-dpr1-s1": {
          "v138Size": "768x114",
          "kitSize": "768x138",
          "v138Sha256": "47e9cb9cae32ded978c8b85e6ea32f58da4ad228d89302a8551a7fa462bb9a1b",
          "kitSha256": "1d739adb8c9eef750e53cbe5903fd5f39cc094f0098badb527745e4773135bab",
          "changed": 25794
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "768x119",
          "kitSize": "768x143",
          "v138Sha256": "47096ff9a8b93547f928b68b5d48a81731ec8e9099fdfde1ee283fdacbb4d361",
          "kitSha256": "5ab6848e6d7edec1e1f1e2b446608a9c46cad5f5aadb5fe7d3bc1ca8cd01e587",
          "changed": 26755
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "768x125",
          "kitSize": "768x149",
          "v138Sha256": "0b9030cbae4fb626f2aedeef3cba3ff2f32f051263d49bb76f7c9bc5dc07ca8c",
          "kitSha256": "16dc8d27ad1576a44f4d4098ea80293da0857ec94396aacbfd5db19599db9374",
          "changed": 28283
        },
        "w1280-dpr1-s2": {
          "v138Size": "768x152",
          "kitSize": "768x176",
          "v138Sha256": "881158fdbb5e1bc865f1e791dc489b44d32e3a08e3ed5cd6a03113f6e5df035f",
          "kitSha256": "702a6ced39fb9a1f9ede78bae67f5b964c5089a456585a87f6bd45b109ab10dd",
          "changed": 34864
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "960x133",
          "kitSize": "960x163",
          "v138Sha256": "67b18ef2de1bd526d178667da45f609f7e7eaf11fb595c67e0809cec65fdf26a",
          "kitSha256": "75a7f1005fcc742fd424d722013e904d340aa4bbb59ae1e0925613844652935b",
          "changed": 38838
        },
        "w1280-dpr1.25-s1": {
          "v138Size": "960x143",
          "kitSize": "960x173",
          "v138Sha256": "058ab5834fcb45e54a0b8b2a012c2dcd7b31e29ce456e61b8c338c0dee8a303c",
          "kitSha256": "74778c31ad8ddedeeeb307278b796f28b8095d6b1cb5d95eb53de606dc4d3416",
          "changed": 40801
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "960x149",
          "kitSize": "960x179",
          "v138Sha256": "596d3b79feb6b607bc728223ca6fedabe349bec43adb771520c172e63655d11e",
          "kitSha256": "afb44446fc951c8f14676523661d78e26cd1455b2a7cb9e6464e33e1e82ed674",
          "changed": 42776
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "960x156",
          "kitSize": "960x186",
          "v138Sha256": "37934393447e3f5acabf156b7b12b07250a1ada29e898ff574631e93aaeb3d55",
          "kitSha256": "c8b760806497e8e634c876bebd79fdcf1910593a2529b9e067f652259d66d05c",
          "changed": 43869
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "960x190",
          "kitSize": "960x220",
          "v138Sha256": "9ad195a7e61bace28168f6b705ed0fe2e766dadd1755580f9e6c3126a4c7cc9e",
          "kitSha256": "374f4f773b8fca770f5b521444d876a538a1047a18735166ccb2905381cfa28e",
          "changed": 54042
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "1152x159",
          "kitSize": "1152x195",
          "v138Sha256": "eaf8d7e061a605a3f9de708241c3f7a18c88ce13068ff5848d6b593fdc4bfddd",
          "kitSha256": "32e605db9c74f3cb1910ac3841f81214adf3e0b3a01cf64e814ef42b445a44a2",
          "changed": 55510
        },
        "w1280-dpr1.5-s1": {
          "v138Size": "1152x171",
          "kitSize": "1152x207",
          "v138Sha256": "e6828a868386bb90806c822318de76b04fd683236dffcda1fbbbc9c70bd838a8",
          "kitSha256": "caf37b62160bef45ff7cb4d159158198d01eb7da41d188950b3798d9799d9ee5",
          "changed": 57929
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "1152x179",
          "kitSize": "1152x215",
          "v138Sha256": "44f3d4b923340f44d7e9c760dc6870dffba201adea755ad9bb4a1d93ad164503",
          "kitSha256": "ad73c55ab3ec17df1dc5f0b50c122bec683d41de3b2bc9d08713fd0599369822",
          "changed": 60246
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "1152x188",
          "kitSize": "1152x224",
          "v138Sha256": "6c70a58ff10670417459f859e1ab9020484704b20a5660c10209da9a35fdc542",
          "kitSha256": "cade744beb2d9de7c54b7f9816cac23041605197691e25af97a51d47366fa156",
          "changed": 62176
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "1152x228",
          "kitSize": "1152x264",
          "v138Sha256": "9035f1b4774af448397f90a0843768a16b98607b815abeea1c5dfda9b7888b82",
          "kitSha256": "603e0f50940b11e2baf931ed45acd51bdb5952de4ace75eb124c956d31ece256",
          "changed": 76735
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "1536x212",
          "kitSize": "1536x260",
          "v138Sha256": "985a7ce3afd10bad6108975951be7f32f3ff1b60d66ffbf62b5a8af4d0d3765c",
          "kitSha256": "0ef810f85bf41c17556498256b770e135c6f5a803d49bd83fb98e85179382c0e",
          "changed": 96512
        },
        "w1280-dpr2-s1": {
          "v138Size": "1536x228",
          "kitSize": "1536x276",
          "v138Sha256": "b73c315a5c519e64b8297d06ac691b2c1400371c07a983f7a131e0c3512dfb3e",
          "kitSha256": "4b6038c8201666768c153df81fdfd2f934e5814c2b7b25b895a3fc935032c9d1",
          "changed": 100706
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "1536x238",
          "kitSize": "1536x286",
          "v138Sha256": "535ab9fb13a92552ee65fda1310dabef417c7196c321de370af2a97965116c45",
          "kitSha256": "2c69bbc29e1ee1d411840b05de63f5f7767ac12993eb1b22711462359919f7e6",
          "changed": 104744
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "1536x250",
          "kitSize": "1536x298",
          "v138Sha256": "9a676a045aaa0052508f86375e42c1e621d0f0097300ce6f53e97efe07060948",
          "kitSha256": "39030158e96c3497234cca7ea99fa03fd5c2fe314d337b46e8da079cca7d7a2e",
          "changed": 108492
        },
        "w1280-dpr2-s2": {
          "v138Size": "1536x304",
          "kitSize": "1536x352",
          "v138Sha256": "3a7beeea0253611b7335a1b735b9c843f536fff0ee7b55b90dc538b5240dfea3",
          "kitSha256": "79824194a8fe44cc56af53e899f0587dd06c5e2ef88f9f1789f581ea82cc2560",
          "changed": 132827
        },
        "w1024-dpr1-s0.8": {
          "v138Size": "748x106",
          "kitSize": "748x130",
          "v138Sha256": "dbd7ad104e1b01fa943b7b258bacda341a7d28e9a717abcf54abf82e58e122ee",
          "kitSha256": "a9c28f77591ad4ce109b1b6d23cab432207d5d6c65ccd243ee5c82e16be7314b",
          "changed": 24288
        },
        "w1024-dpr1-s1": {
          "v138Size": "748x114",
          "kitSize": "748x138",
          "v138Sha256": "96b3db973ead66b90398c86fc2c665890a78769b6dcbd67c8d989b82b150780f",
          "kitSha256": "fe631a9ffb2d2b462369ccc239f1104d5b7316bb03e1115bb692a2b312989201",
          "changed": 25294
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "748x119",
          "kitSize": "748x143",
          "v138Sha256": "9508d941e3c2757c305bcc34ef81f5447205833b54cae459ba2cb164e24d32ac",
          "kitSha256": "c94b6bca1bbb1a78dfb46206ac158eb58ca79a14f0f37e09afd5eac0543e0ac2",
          "changed": 26219
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "748x125",
          "kitSize": "748x149",
          "v138Sha256": "9bcc33d3395b96c72d330538a78e5b3a1c90514f7fc909bc2b55c335beb85014",
          "kitSha256": "01e7fe4bf72d8297f771b103343212b3d67af9bff8b8235f0d238b4bdf8708ee",
          "changed": 27758
        },
        "w1024-dpr1-s2": {
          "v138Size": "748x152",
          "kitSize": "748x176",
          "v138Sha256": "b56b88b842e889763f60f0353eeff8f66ff8daf65c02284a16ed01c5f0f3428c",
          "kitSha256": "57f6bc5322bf14069f55cb311e57d5c1e6e735b22bbf897c8d51df0fafb27281",
          "changed": 34351
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "935x133",
          "kitSize": "935x163",
          "v138Sha256": "a2cee7bea9b1046975b1710a2236e1c8aee353013d814d525b4089cc9066d5c7",
          "kitSha256": "05e9e1e098f576310d892cafc77f1f3362db6a6207720dede9a8323b363f8638",
          "changed": 38070
        },
        "w1024-dpr1.25-s1": {
          "v138Size": "935x143",
          "kitSize": "935x173",
          "v138Sha256": "2d470c0913fc44e8571b817aee39ebaf58edb9d52a59cf880c82e40c2a5bc24b",
          "kitSha256": "25bef12e0e50f8eec4a06d1bd6492b4d066fadc6312d3a02bd57500671f8a832",
          "changed": 40007
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "935x149",
          "kitSize": "935x179",
          "v138Sha256": "32243431ede119c27e2389c669aa241fed12705702eeba5d5d6d2ff297db1c4c",
          "kitSha256": "6d4addec083c2c5fd8ef311bba00d5dce28da2e84874cb2bc8b7bf8eadda8e4d",
          "changed": 41907
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "935x156",
          "kitSize": "935x186",
          "v138Sha256": "c47443704522728d2c692f42864606e4ba91b7f781742b70b7bbdfb1cfc04b01",
          "kitSha256": "c37163eafa313ae1f05e8568d7b2fc81c0d0e34785a6f96b08cb43ce5d77f22d",
          "changed": 43059
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "935x190",
          "kitSize": "935x220",
          "v138Sha256": "fe01e1a7be87427253ca415bde541ebcdbd6d06adc4e99fa17ca36effc5c4b27",
          "kitSha256": "ec5bd75247250c65adb7a9c07677095215a16c8177c46ec9e5943f9ead1006ab",
          "changed": 53262
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "1122x159",
          "kitSize": "1122x195",
          "v138Sha256": "5c3498aae01331bc13205f6aabc78184c93d2a68872ffe9dfe7bfc980671d91a",
          "kitSha256": "c05ca9d5882a3edaf073317dc1d0c2e2f71aa389f83b414b058ff5bc7f9fb75c",
          "changed": 54370
        },
        "w1024-dpr1.5-s1": {
          "v138Size": "1122x171",
          "kitSize": "1122x207",
          "v138Sha256": "ff76cb4ef328ac3068c7d499098c0667b6273d47b66834ccb89d9ba18908b048",
          "kitSha256": "e1536b29aa2ea70c890239ea740e6527b9c19650339ae41f180c2e880cadc10d",
          "changed": 56789
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "1122x179",
          "kitSize": "1122x215",
          "v138Sha256": "ee2a572c7fb01182569436988cf529e035fd4691b7987d147a0930de0a1e7d22",
          "kitSha256": "ff842a98c0ed609d5b4483195f7c421e36d5fb53f3e361b4a6968d1da2bd9369",
          "changed": 59026
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "1122x188",
          "kitSize": "1122x224",
          "v138Sha256": "203c973ded82c5204ac1d63d3f79450a4b656a5a197a3bce1fe6c42ec8336117",
          "kitSha256": "a06d665914778bb6b2acee5465be6b6bd97281a1a0925cd0dce530ca75677bd2",
          "changed": 60998
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "1122x228",
          "kitSize": "1122x264",
          "v138Sha256": "2721f6e97b10893a64349114c633d76b3a78d59b8aa2d4052fbcfc30659f6b6a",
          "kitSha256": "4911e45df8674786fb4305f394a34ed8c1f70322d74eda931314ea2b574f110d",
          "changed": 75585
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "1496x212",
          "kitSize": "1496x260",
          "v138Sha256": "6291bd8f7cf6ce4680388c6bd48a48b592ddfb291b6060a1e4c2144df9f22098",
          "kitSha256": "c70251b9acfc7903fee4679b2fdcaf82873488a424f8cbe9bc59bb69aeba10b0",
          "changed": 94512
        },
        "w1024-dpr2-s1": {
          "v138Size": "1496x228",
          "kitSize": "1496x276",
          "v138Sha256": "75b43ea07205499dd23600f1392854b5eb30962c8ebd8fa03a3660d73622500d",
          "kitSha256": "f49864a1c5e75cff1790bfc96bef211a13944d67d6bf2a7b3ae11356a095df0f",
          "changed": 98708
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "1496x238",
          "kitSize": "1496x286",
          "v138Sha256": "559820f50183c2b2f50b4f1023639a945e7db798044b1a1c0fd9508c4bd78e90",
          "kitSha256": "e64b2737bc21433f02a9d2d869886c5bbdeb760e1aef7f78ef1d78d55a2784cd",
          "changed": 102506
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "1496x250",
          "kitSize": "1496x298",
          "v138Sha256": "8951f9928954292f3011b14a66db7c45f5112b83882246444b8e49f1ded50afc",
          "kitSha256": "51d6af027049caf2d7b8bbd24e20fcb387436b5d06802641e12e2c2d02a72f93",
          "changed": 106526
        },
        "w1024-dpr2-s2": {
          "v138Size": "1496x304",
          "kitSize": "1496x352",
          "v138Sha256": "8a39e6b2b02ec81c86a9f78030cbac6a8cf1e2244d149d640df38ba022402c98",
          "kitSha256": "e456c74e36c4cd51b4f886d7686d6ef9d5e13af9dde4579e1f7461cf4ea998fa",
          "changed": 130796
        },
        "w412-dpr1-s0.8": {
          "v138Size": "392x106",
          "kitSize": "392x130",
          "v138Sha256": "97fa978090e64dfa8449b041ee68aed4bc6948647fef3afbb62f415b80b1c265",
          "kitSha256": "ef22463724bb45c80fb603cb340ec5acfd422198554051e02dc6be2fc75070c5",
          "changed": 15333
        },
        "w412-dpr1-s1": {
          "v138Size": "392x114",
          "kitSize": "392x138",
          "v138Sha256": "a32eaea23ce8b355adea4fa9d1cac33d83d39d8adc0d130aa2b4961f3043e302",
          "kitSha256": "a2cafc024bd739029a23c8a719b32cc176c2f3de32f77cde1d473d0539a7ac7d",
          "changed": 15941
        },
        "w412-dpr1-s1.15": {
          "v138Size": "392x119",
          "kitSize": "392x143",
          "v138Sha256": "91f6e3bad1a2671910c9116055de56f5714099ad4f0071c19a2d458fe7dba024",
          "kitSha256": "f87d2fbc06f0c8e3063084bf1bbd938bc57b31f51f24b453bbc8c962301e9136",
          "changed": 16737
        },
        "w412-dpr1-s1.3": {
          "v138Size": "392x125",
          "kitSize": "392x149",
          "v138Sha256": "e5cdeec86ab781a17308a5991c621ebe08ecce724499ad5f392ff315e463ad72",
          "kitSha256": "c5895b902dfd310409dfe1ab9d14bdf8d2a04360cab7816e702954d9ab786f6f",
          "changed": 18238
        },
        "w412-dpr1-s2": {
          "v138Size": "392x228",
          "kitSize": "392x212",
          "v138Sha256": "8b558728d60053c55db3d2a8d870f16feda6aaf52d353674154846b2337de3ce",
          "kitSha256": "dd73b7484b9705a8f39cece413e3f130d857da66003dad2609ca1650b9ea064b",
          "changed": 22398
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "490x133",
          "kitSize": "490x163",
          "v138Sha256": "985793189b28ad358d085d048a8e484321b3342b161460d824f1d4061ea6ac3d",
          "kitSha256": "0785250373fbbb23b6e3eac058c018a69ccfd1d0022f9c33b2b0d4a3f850bea4",
          "changed": 23739
        },
        "w412-dpr1.25-s1": {
          "v138Size": "490x143",
          "kitSize": "490x173",
          "v138Sha256": "587890169252c6196e37010ac66453b00b232566cc43e6338fc34bdf15eb633d",
          "kitSha256": "1b682223f965708fa8affcb6658bb13c068ec47e94ea3a280cd36d7f5b66ebde",
          "changed": 25073
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "490x149",
          "kitSize": "490x179",
          "v138Sha256": "5710e6a90af0888cf3e84fb1ee5b1fb7a94a1086db7e87aac24e07c414072d1b",
          "kitSha256": "c8421bc516502327e4f2be2453421893728848ad0382c69ec3f9005587df390d",
          "changed": 26768
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "490x156",
          "kitSize": "490x186",
          "v138Sha256": "18ea019f5506507c35634e3dd21b4d40783b66c0536a599aaa88ff40db20043f",
          "kitSha256": "72794a416189dd1f1e732080490ddb71f07cdf8876cd3f5613b77ad9a40fe30d",
          "changed": 27959
        },
        "w412-dpr1.25-s2": {
          "v138Size": "490x285",
          "kitSize": "490x265",
          "v138Sha256": "9e8dfffb3df34e72851b7fa36c0ad344b8ae49c76a121fb413dc657cf3cd23ac",
          "kitSha256": "8fc28cd7770f4ee09b633e92036c344869ad05cccccb19eee7ce8680e901f827",
          "changed": 34230
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "588x159",
          "kitSize": "588x195",
          "v138Sha256": "812d4e213b96460b2befb4fb75c7ae64fcb6b3e9270ac3957b634154f6d6e132",
          "kitSha256": "d526b701f959ad7fdb268dfa51fabb4a05712c62b3328d205345637fba14f8e9",
          "changed": 34011
        },
        "w412-dpr1.5-s1": {
          "v138Size": "588x171",
          "kitSize": "588x207",
          "v138Sha256": "79e1ab1da7a5ad8f54b8f62316d3f682ae2c2bfaa3d37e2e084bdea9aef199e5",
          "kitSha256": "72730110c4d02f4898b8f5fbfed4ae28cc1f6bc3b93c2795409215b7c86ac5cf",
          "changed": 35636
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "588x179",
          "kitSize": "588x215",
          "v138Sha256": "5b6c937fa39c38c8049b2768082d900a11da0db1adc68b9ea1b168d745131a24",
          "kitSha256": "a1e497dc0d7de1f2c9abe44cbff509f662ffad12a6406b2d688d593846fb6ae2",
          "changed": 37569
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "588x188",
          "kitSize": "588x224",
          "v138Sha256": "91f89521aeac8f94b30deda56d9e47c1db35b997e390a3298cd8ed1cef84cdf1",
          "kitSha256": "6c7beea8e30d646a01d22e8ab36121cb132557910907db57ea71ad036a9ad599",
          "changed": 39556
        },
        "w412-dpr1.5-s2": {
          "v138Size": "588x342",
          "kitSize": "588x318",
          "v138Sha256": "95c24ff55398328000e7cbed8e01de6f27efd2f00e79a2a531bec65711e46264",
          "kitSha256": "4fbc01aa34746507f9e0a27e4c72367b6b9f9545b08d82aa63a83c3ffd19024a",
          "changed": 48624
        },
        "w412-dpr2-s0.8": {
          "v138Size": "784x212",
          "kitSize": "784x260",
          "v138Sha256": "5f512e7a58f9fa19c9218c05f915ab26870e9f523aced80a3505720a201e01b8",
          "kitSha256": "06dd7051139dc4f55e58a859373412bffe978c383dc6d9643bc1440e869c2e1f",
          "changed": 58786
        },
        "w412-dpr2-s1": {
          "v138Size": "784x228",
          "kitSize": "784x276",
          "v138Sha256": "a094a7c27814d32e048e75009dd872f27157ce25c1b7a0c5b0e8d9319f04d9ff",
          "kitSha256": "cc3d465bb7f688fab25aaa2e51d8f7ce5981633de3cf2c1b849c9570714b0f28",
          "changed": 61774
        },
        "w412-dpr2-s1.15": {
          "v138Size": "784x238",
          "kitSize": "784x286",
          "v138Sha256": "c00a366d16f45ad98f79e1af17fb7a0caf6eafd8516d4b58b16289bb0d49c844",
          "kitSha256": "d8439c5c78d6ca8c341b7b882d5d2eb7b8ac45d877ca54d6e554d542ac01986e",
          "changed": 65170
        },
        "w412-dpr2-s1.3": {
          "v138Size": "784x250",
          "kitSize": "784x298",
          "v138Sha256": "4263b1ed3f7f6fe8a841275236bd5c08ee4865b8cc9ee9d27fe4fe6060ac73df",
          "kitSha256": "36cbbfcf5f6130f86686975cf2725d5d41c0a2a9c7694304c524077051cb39d5",
          "changed": 69078
        },
        "w412-dpr2-s2": {
          "v138Size": "784x456",
          "kitSize": "784x424",
          "v138Sha256": "cdbe06bef8d7241ad76d4a72dcd075329226a142447fc3f2226bc353ba7d3703",
          "kitSha256": "41a8c8f9e19b6459360bc68221e4a4d9d8df2c8017da0172081eee7f6a725fda",
          "changed": 83037
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "396x106",
          "kitSize": "396x130",
          "v138Sha256": "f52fcde63701060d69bae5a2648e658ce79135d633f853a27bd7bfd5630347ce",
          "kitSha256": "e8f45d0de95f379578bc565ee9acd56ef11550d84dc4747f888ac78582a67c23",
          "changed": 15430
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "396x114",
          "kitSize": "396x138",
          "v138Sha256": "c4798c4091378bd7032e12ce914d2ed9b4bc5c44c4b901e107bfd9caac2f26b8",
          "kitSha256": "69dde14c454ff87a14965d0e98438fe5c62687f2a98178f75d6218cfe0628154",
          "changed": 16058
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "396x119",
          "kitSize": "396x143",
          "v138Sha256": "fadddecd923e2ab90ca927fe718a0e5bac90201bafaecee0c7ef40adb0041352",
          "kitSha256": "3b03be1bafc3af6dc9b9bb29cb2bcd6cc99033984d19e6cb71558c235ca657b4",
          "changed": 16879
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "396x125",
          "kitSize": "396x149",
          "v138Sha256": "3380572a2d70c5c9536bc8e015e737b1e42221014413cfc004c81f5406e893a6",
          "kitSha256": "064fcd482e7a5e3819fd27f0cdb651878bb507cd9a90d6ef2f05b2a02a49da4c",
          "changed": 18305
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "396x228",
          "kitSize": "396x212",
          "v138Sha256": "edd9265a7088f64d18505e582596c463d914664e7146c225713763ea295c91bc",
          "kitSha256": "83d956d7b07df4b4d7f705c84b6b7a836d23c31a5e4d18ce75ff75615d7ac513",
          "changed": 22472
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "495x133",
          "kitSize": "495x163",
          "v138Sha256": "f37c3cca4c725da8eaa55a21be4ba5cdb434fd5d70fde873aef19e2ae0c61505",
          "kitSha256": "e338aa896b00a4caa246b02a1ec484af487d344f11f24aac869d15425ed6f41f",
          "changed": 23920
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "495x143",
          "kitSize": "495x173",
          "v138Sha256": "2bb14ccf1a33bca59e812d5d6927c78bb070b8bf9c5ab38f5854e8918f6fa362",
          "kitSha256": "cf92cc3e72750ce05ba61b7683f359b2b56c829347cf6f151dfc3cd3a0c1bb4e",
          "changed": 25275
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "495x149",
          "kitSize": "495x179",
          "v138Sha256": "eaa183bd9b21d736ecd4e44437abcb653352dd1b2749b230e7342b39248a206a",
          "kitSha256": "a2313d93938f255ffc8cf3113c71704a8f6ced82939dd9827bfbf617e77e12f1",
          "changed": 26979
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "495x156",
          "kitSize": "495x186",
          "v138Sha256": "67834f8ceb4e79116d486bb193af31efc12f99e5bda6389ad6b013545afee360",
          "kitSha256": "7de6c4c23d6b0fc374b5d650f2fff209fe563b5641a2b0de7fe294ca54b83c03",
          "changed": 28087
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "495x285",
          "kitSize": "495x265",
          "v138Sha256": "f5d64d1a26f884cd91ce8ca89bcf41d7e0d92ef154950a959a074451d361af4b",
          "kitSha256": "1fa078d6495a063dab44a593e91add1d2fe3d27693ab23cc6f0ad9dae1cdaebe",
          "changed": 34421
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "594x159",
          "kitSize": "594x195",
          "v138Sha256": "6d777ea8ad3c17bee2c0a1a05ec3277e13871048d408e2bd45dec1fbd3dde34d",
          "kitSha256": "75613a79612923c924a0ebb1752b89628ed5b63c5f6cd9ba4e851976274d9dd3",
          "changed": 34228
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "594x171",
          "kitSize": "594x207",
          "v138Sha256": "405be5af604add4ef7f1232d4dd0bdddc1942cf2319ab1573242b9f9fc650287",
          "kitSha256": "b6feca9839a8493c4db68a5d3c3ad5228c79f80b5238a24272da40f2d28b64ba",
          "changed": 35911
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "594x179",
          "kitSize": "594x215",
          "v138Sha256": "b938b98828538b692d8862e8e23b778e0b84d1271c1480cb4b255ea00a5ed655",
          "kitSha256": "6bdbbe403f366437f2d1dd627c49ecc855f0234135f7a900db834d95291ac312",
          "changed": 37914
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "594x188",
          "kitSize": "594x224",
          "v138Sha256": "fa4029f69cb3c795a8d307c1e5bdebef46222476b06aec5af686717e738d88a9",
          "kitSha256": "d86c802fc6b2d1a2b3bdbe35730141cac9d6f43ee67f55431299ba6c2812bcff",
          "changed": 39785
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "594x342",
          "kitSize": "594x318",
          "v138Sha256": "09d8aad8572be3186d8200dcafe35ef6dd8fc96fd042f7fc7a4f87cbc02671ad",
          "kitSha256": "9c13c12901dec3a78a3b66a9b7894c96bd2e0e26ca4cd542d547d9fbc869cce8",
          "changed": 48792
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "792x212",
          "kitSize": "792x260",
          "v138Sha256": "2f435f48571498224b5387c25486a3ad119b0fd00e08fda1f8928634076f36a7",
          "kitSha256": "d64a8edc603ac16d83c1da634d7d15cd0065537621bb6c5b5c9f1ff66453284d",
          "changed": 59161
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "792x228",
          "kitSize": "792x276",
          "v138Sha256": "365f70506deae6af8257633eafa95487ce74338edbea9bcfcf06984fb439a87c",
          "kitSha256": "a5d898933bdea64211ecdfaeee9b656c9a502a51523a25f7f14d23a69d39ac08",
          "changed": 62181
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "792x238",
          "kitSize": "792x286",
          "v138Sha256": "4f55fb49d9435b8c65f48860e500d9c6055220a513aa0abc9bb4d8bc94f5255b",
          "kitSha256": "055c4fe39388014c52be089de8053a8225329b1fc3eeee187fa55c0c4cc34d4c",
          "changed": 65744
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "792x250",
          "kitSize": "792x298",
          "v138Sha256": "f92e802103127e07c8b1ace4a22607aaf77f14e8a4d5f779ecaba9ed7caa031d",
          "kitSha256": "a824929791c80f0ff6e98c5641a938a1166e5e70205c5d32cc2d6846c353cf88",
          "changed": 69412
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "792x456",
          "kitSize": "792x424",
          "v138Sha256": "6de61d59965e867ca1b7595c6ebb5ec5d661197ee830757506f1c0ad31f78adb",
          "kitSha256": "a2e9965a9fc8546f5b7f41d7566e2b209de05ff3ad324c6d4c58130a60998d81",
          "changed": 83398
        }
      }
    },
    {
      "id": "a42-matched-pixels",
      "ruling": "Analyst A42 / D-048: outflow decimals use 77% mix (#b9575c, 4.58:1) instead of v1.38 75% (#b4555a, 4.39:1) to clear 4.5:1 text contrast",
      "cause": "J3Money outflow decimals use Analyst A42's 77% mix instead of v1.38's 75% mix to meet WCAG AA 4.5:1 contrast.",
      "removalTrigger": "permanent",
      "state": "matched",
      "pixels": {
        "w1440-dpr1-s0.8": {
          "v138Size": "768x177",
          "kitSize": "768x177",
          "v138Sha256": "e45756d299ac8a95fe906cb02e245ceceee6f6518533f8a6a33bd67e82d09471",
          "kitSha256": "248a4c95dba3a7fac0333020cd35c74de57d4c06194d92f18bcc0a8af3bfebd1",
          "changed": 62,
          "maxChannelDelta": 5
        },
        "w1440-dpr1-s1": {
          "v138Size": "768x203",
          "kitSize": "768x203",
          "v138Sha256": "0cf582b184a98414f4c34b4d598aca92240590cfbd0418e71b6c79d2f3a7df1b",
          "kitSha256": "275ed674101e7842a98eced9d76830a6e889c663fe7a04b0b7bf2afb3a104a96",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "768x248",
          "kitSize": "768x248",
          "v138Sha256": "bd7103a41d2682e4a105637067904407d1fc70ca52d8cb51ab8667d7ccfbd58b",
          "kitSha256": "e243fa0fb3de908742ca0765c9076c1d6ffd3e1de98785526843337ed7ebf483",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w1440-dpr1-s2": {
          "v138Size": "768x427",
          "kitSize": "768x427",
          "v138Sha256": "0ad8accd8d932f06ead2ebf1290310aa89c1a345b4e35db6e4e13dac4144a24e",
          "kitSha256": "c46e6d849ced2ed98d29b8c3556c06e6f8b6c4fe4d141dff5e3dc52d24d66965",
          "changed": 254,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "960x221",
          "kitSize": "960x221",
          "v138Sha256": "032a1dbe42075b739867911ac789818aab24cd65dee8671eb0285362aee4574d",
          "kitSha256": "31eb987b1faa87ca584eda8328fd6859530f8516ea3d1156376a6cad6ad5da6c",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.25-s1": {
          "v138Size": "960x254",
          "kitSize": "960x254",
          "v138Sha256": "5eb2249bad5e7221e130579b77376c44f3033094768268e5f4e0e63980c5dd03",
          "kitSha256": "f099030916ad5927805ce4995d15c70d84751e2f1ea12d136c2b2f06b5248840",
          "changed": 117,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "960x310",
          "kitSize": "960x310",
          "v138Sha256": "c864840b2acff52aa5ecfe17f2def7b52bbc984a4817032ca6c4c56df251f8de",
          "kitSha256": "fd3bcd31eb96dac31437601d2463786c0a3dd33bc481813c5c684d77a21073c8",
          "changed": 188,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "960x534",
          "kitSize": "960x534",
          "v138Sha256": "c76ccdf8283c7c68543ae3fd4c49766fc3dab08b5125142e19765fceadab4d00",
          "kitSha256": "df3bbbee5f8fe02214a8081ad3cdfa1690ef2019607123241d891683a2c13c99",
          "changed": 377,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "1152x266",
          "kitSize": "1152x266",
          "v138Sha256": "bbebdfe6a4b1c55144f5c17cb1cfd56c85642e9883bb402b4b5b4f5caebf2e80",
          "kitSha256": "17de413de377b866223ec7ce54a974e9dc422e78466f0f162419f7de0bc4e1d9",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.5-s1": {
          "v138Size": "1152x305",
          "kitSize": "1152x305",
          "v138Sha256": "ed78d547441b05e1b7c61b23cb52fe6e1734c0b636ca43d5e4f24965b85b8076",
          "kitSha256": "bb276491285b12a65a04c9eb172272d6b72c6e832590ecd6862e7cefbce16338",
          "changed": 169,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "1152x372",
          "kitSize": "1152x372",
          "v138Sha256": "ab601da92f924828243882ca55a0385223d4f374d83d7a1e05bcfd96f992dd9a",
          "kitSha256": "1da9303ec1a2e8878f30786f75a39298e12f843885d89ad3a221140c1bf5b4ad",
          "changed": 244,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "1152x641",
          "kitSize": "1152x641",
          "v138Sha256": "5f529f4b968fd2ac1bb95c64b5ca6c36dc9e1b58768b833b8b2992109685b7f4",
          "kitSha256": "9e2d55f0c305b2908f5bb144fe9f0fcd52189df9b7db9d7ca350e4bd2544df79",
          "changed": 516,
          "maxChannelDelta": 5
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "1536x354",
          "kitSize": "1536x354",
          "v138Sha256": "f89a2f27eb2075e5141d6b78228e74fbdea235bad511183a6ac06b4d539559cf",
          "kitSha256": "6aaf148dea5b75b492790803231b6e7a4c0b61769c45812890a9a42a7888ddaa",
          "changed": 172,
          "maxChannelDelta": 5
        },
        "w1440-dpr2-s1": {
          "v138Size": "1536x406",
          "kitSize": "1536x406",
          "v138Sha256": "56d0c88fab493c5f58f7af3f1e6d2c70ce418e1efff56065f1b1ad38a2debb18",
          "kitSha256": "0c48d7848c59da887fd45cf74b56c5713bfa36c2cf0ba91bf99876600d976837",
          "changed": 250,
          "maxChannelDelta": 5
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "1536x496",
          "kitSize": "1536x496",
          "v138Sha256": "a782fe6ffc97c2021e0f0856cf70547df9a55cdbf0c575a5a679b1b6a282ce2c",
          "kitSha256": "dded4c52e4fb7c59d4e27da23b5d3ec3bd1e2f2cc2bfeb97010b5fbd859ce1ea",
          "changed": 433,
          "maxChannelDelta": 5
        },
        "w1440-dpr2-s2": {
          "v138Size": "1536x854",
          "kitSize": "1536x854",
          "v138Sha256": "3695c3961beda8382c4192b6201c55e782b534148cf96bbc565008a2217dd18e",
          "kitSha256": "7314c3b6d09bafc4156e3c8f59850ea620b04ea35106d27838d6e4cb2c26bbd7",
          "changed": 959,
          "maxChannelDelta": 5
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "768x177",
          "kitSize": "768x177",
          "v138Sha256": "e45756d299ac8a95fe906cb02e245ceceee6f6518533f8a6a33bd67e82d09471",
          "kitSha256": "248a4c95dba3a7fac0333020cd35c74de57d4c06194d92f18bcc0a8af3bfebd1",
          "changed": 62,
          "maxChannelDelta": 5
        },
        "w1280-dpr1-s1": {
          "v138Size": "768x203",
          "kitSize": "768x203",
          "v138Sha256": "0cf582b184a98414f4c34b4d598aca92240590cfbd0418e71b6c79d2f3a7df1b",
          "kitSha256": "275ed674101e7842a98eced9d76830a6e889c663fe7a04b0b7bf2afb3a104a96",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "768x248",
          "kitSize": "768x248",
          "v138Sha256": "bd7103a41d2682e4a105637067904407d1fc70ca52d8cb51ab8667d7ccfbd58b",
          "kitSha256": "e243fa0fb3de908742ca0765c9076c1d6ffd3e1de98785526843337ed7ebf483",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w1280-dpr1-s2": {
          "v138Size": "768x427",
          "kitSize": "768x427",
          "v138Sha256": "0ad8accd8d932f06ead2ebf1290310aa89c1a345b4e35db6e4e13dac4144a24e",
          "kitSha256": "c46e6d849ced2ed98d29b8c3556c06e6f8b6c4fe4d141dff5e3dc52d24d66965",
          "changed": 254,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "960x221",
          "kitSize": "960x221",
          "v138Sha256": "032a1dbe42075b739867911ac789818aab24cd65dee8671eb0285362aee4574d",
          "kitSha256": "31eb987b1faa87ca584eda8328fd6859530f8516ea3d1156376a6cad6ad5da6c",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.25-s1": {
          "v138Size": "960x254",
          "kitSize": "960x254",
          "v138Sha256": "5eb2249bad5e7221e130579b77376c44f3033094768268e5f4e0e63980c5dd03",
          "kitSha256": "f099030916ad5927805ce4995d15c70d84751e2f1ea12d136c2b2f06b5248840",
          "changed": 117,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "960x310",
          "kitSize": "960x310",
          "v138Sha256": "c864840b2acff52aa5ecfe17f2def7b52bbc984a4817032ca6c4c56df251f8de",
          "kitSha256": "fd3bcd31eb96dac31437601d2463786c0a3dd33bc481813c5c684d77a21073c8",
          "changed": 188,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "960x534",
          "kitSize": "960x534",
          "v138Sha256": "7f6b0e576c86164840b978f13ea8a1106e31c90af0d4738f6055bd46cb2db12e",
          "kitSha256": "d397da0048a560cc702a6dee0f42edd32386725fc922b81d5ec6421edc45bf0a",
          "changed": 377,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "1152x266",
          "kitSize": "1152x266",
          "v138Sha256": "bbebdfe6a4b1c55144f5c17cb1cfd56c85642e9883bb402b4b5b4f5caebf2e80",
          "kitSha256": "17de413de377b866223ec7ce54a974e9dc422e78466f0f162419f7de0bc4e1d9",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.5-s1": {
          "v138Size": "1152x305",
          "kitSize": "1152x305",
          "v138Sha256": "ed78d547441b05e1b7c61b23cb52fe6e1734c0b636ca43d5e4f24965b85b8076",
          "kitSha256": "bb276491285b12a65a04c9eb172272d6b72c6e832590ecd6862e7cefbce16338",
          "changed": 169,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "1152x372",
          "kitSize": "1152x372",
          "v138Sha256": "ab601da92f924828243882ca55a0385223d4f374d83d7a1e05bcfd96f992dd9a",
          "kitSha256": "1da9303ec1a2e8878f30786f75a39298e12f843885d89ad3a221140c1bf5b4ad",
          "changed": 244,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "1152x641",
          "kitSize": "1152x641",
          "v138Sha256": "5f529f4b968fd2ac1bb95c64b5ca6c36dc9e1b58768b833b8b2992109685b7f4",
          "kitSha256": "9e2d55f0c305b2908f5bb144fe9f0fcd52189df9b7db9d7ca350e4bd2544df79",
          "changed": 516,
          "maxChannelDelta": 5
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "1536x354",
          "kitSize": "1536x354",
          "v138Sha256": "f89a2f27eb2075e5141d6b78228e74fbdea235bad511183a6ac06b4d539559cf",
          "kitSha256": "6aaf148dea5b75b492790803231b6e7a4c0b61769c45812890a9a42a7888ddaa",
          "changed": 172,
          "maxChannelDelta": 5
        },
        "w1280-dpr2-s1": {
          "v138Size": "1536x406",
          "kitSize": "1536x406",
          "v138Sha256": "56d0c88fab493c5f58f7af3f1e6d2c70ce418e1efff56065f1b1ad38a2debb18",
          "kitSha256": "0c48d7848c59da887fd45cf74b56c5713bfa36c2cf0ba91bf99876600d976837",
          "changed": 250,
          "maxChannelDelta": 5
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "1536x496",
          "kitSize": "1536x496",
          "v138Sha256": "a782fe6ffc97c2021e0f0856cf70547df9a55cdbf0c575a5a679b1b6a282ce2c",
          "kitSha256": "dded4c52e4fb7c59d4e27da23b5d3ec3bd1e2f2cc2bfeb97010b5fbd859ce1ea",
          "changed": 433,
          "maxChannelDelta": 5
        },
        "w1280-dpr2-s2": {
          "v138Size": "1536x854",
          "kitSize": "1536x854",
          "v138Sha256": "3695c3961beda8382c4192b6201c55e782b534148cf96bbc565008a2217dd18e",
          "kitSha256": "7314c3b6d09bafc4156e3c8f59850ea620b04ea35106d27838d6e4cb2c26bbd7",
          "changed": 959,
          "maxChannelDelta": 5
        },
        "w1024-dpr1-s0.8": {
          "v138Size": "748x177",
          "kitSize": "748x177",
          "v138Sha256": "4866b0eee93730a2070c881b91e16a98ff38693db7f2a1f9f4786dee6092c03d",
          "kitSha256": "5f9c1a97fe64317ea534cd594f085df46ec9aa761ef0300cae1ee2d2796f9888",
          "changed": 62,
          "maxChannelDelta": 5
        },
        "w1024-dpr1-s1": {
          "v138Size": "748x203",
          "kitSize": "748x203",
          "v138Sha256": "d24510d09ce95a53160c6fb9b1355ff0be3ce8fa487783eb3b85b30838e2e69b",
          "kitSha256": "7fc7593602cf769fc2e2ed06cd8f25c8c2bc2465f7d7cbadd548a42c35a2066b",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "748x248",
          "kitSize": "748x248",
          "v138Sha256": "3a940a6e6207dede2a14215b609a931aed4cc12411b913afb982558e6df0bad1",
          "kitSha256": "d39cf94f2fb361ab394bfe8a34d5046c742d09161772a52518bb27c77bf593d6",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w1024-dpr1-s2": {
          "v138Size": "748x457",
          "kitSize": "748x457",
          "v138Sha256": "408248621fadc49cd766125a8c537612f67672b4eba184f1ca591d873c122700",
          "kitSha256": "a070b83327f73e48ddd722db275ef2dff575d33707cae40732ae9917635cdc82",
          "changed": 254,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "935x221",
          "kitSize": "935x221",
          "v138Sha256": "dbda24097750f63b05c4d6a2e2f480baa25ba2d6f40d31665661f6267a22c982",
          "kitSha256": "28341dcc57f860429d3678fd78274422cfce4950a75a9acdf3afcff6ebf22ed4",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "935x571",
          "kitSize": "935x571",
          "v138Sha256": "f290a4833afe468ec0c642a45540ae76616591f78ba8525a670c112158d10148",
          "kitSha256": "f0c63a58c3eb7359f384ff235e612d61e8a50499b83d4cf48eb3e3f6565b2466",
          "changed": 378,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "1122x266",
          "kitSize": "1122x266",
          "v138Sha256": "44fa207384214520752fed43bd162b5d39e299d62b2e811fe90bf281141abc1f",
          "kitSha256": "3747a9630cb007aa821a8ed8120d6b2d94e06836dea799fa6b6f0658eb39bfb5",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.5-s1": {
          "v138Size": "1122x305",
          "kitSize": "1122x305",
          "v138Sha256": "a644d19560b87557acfd18620c89c7289ed975202086ea524aa72eea6592050d",
          "kitSha256": "51307190b502d90e8d0d0af97ff80ee6ffb7035a57251e778ac44a676c767b3c",
          "changed": 169,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "1122x372",
          "kitSize": "1122x372",
          "v138Sha256": "d5a4e15c755cbdea1f27d4be02a943f74a3404116ec842d847d4011a06fdf8dd",
          "kitSha256": "a991cb430d906cbedbf46b2a5d335f23352a1397e9cbacfabb363139b4b565f8",
          "changed": 244,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "1122x686",
          "kitSize": "1122x686",
          "v138Sha256": "f22202bda2813d673a2fed6d45d0facf9aaa71eedeb00e630ea1ad0852bed7b0",
          "kitSha256": "3b47a9bca6f9241435a0348027ae40c834a76880d9f2709eeefdc1cec4de330d",
          "changed": 516,
          "maxChannelDelta": 5
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "1496x354",
          "kitSize": "1496x354",
          "v138Sha256": "8c4c75a8f71a69320188b1db49a8640ae7734d9c1a929491c18b79ecb8229545",
          "kitSha256": "8603f01d015e58fff2dbabbb135760516e166bca9c430997beb266e09fba4dfb",
          "changed": 172,
          "maxChannelDelta": 5
        },
        "w1024-dpr2-s1": {
          "v138Size": "1496x406",
          "kitSize": "1496x406",
          "v138Sha256": "717fb9db48698e06fdd1f8339bd8e38924ee6715262ab309393d82c03b5d562b",
          "kitSha256": "a075e90e6f390cb7e904d7dc53ca53d32f46244efb8e97bfa41910642e7f7894",
          "changed": 250,
          "maxChannelDelta": 5
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "1496x496",
          "kitSize": "1496x496",
          "v138Sha256": "0593c7177fa548be848927c072f6e8511cfddac32d67c641a9f87b37166461ac",
          "kitSha256": "b68991344cb9852189f1882ae2fccfa1f3f84ac73b168c41e450b375406f3315",
          "changed": 433,
          "maxChannelDelta": 5
        },
        "w1024-dpr2-s2": {
          "v138Size": "1496x914",
          "kitSize": "1496x914",
          "v138Sha256": "5877cedd513ed4f5015fb2bb7b27530eda1f287e436b7193771876c91b3f0e62",
          "kitSha256": "35991bd689975b59a8d2ebbccae1cd70755049326536aa0f67b756eacabadde1",
          "changed": 959,
          "maxChannelDelta": 5
        },
        "w412-dpr1-s0.8": {
          "v138Size": "392x358",
          "kitSize": "392x358",
          "v138Sha256": "67ed3e9337a01d89fcbb362c43550ba75527adc5aad36959f7d2af9257b3408f",
          "kitSha256": "a80a408c528d737e94a409c9ca949b8cc121bef8bb54e9d4745583366f2897c7",
          "changed": 62,
          "maxChannelDelta": 5
        },
        "w412-dpr1-s1": {
          "v138Size": "392x397",
          "kitSize": "392x397",
          "v138Sha256": "b40ca9cb856b20ecae6ca32d4408591a168beea11342ae7ec8e3501013f114b4",
          "kitSha256": "735791928e85ab69d1c693d8adf390b8e8e6060683da36a8475d5dc23086392a",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w412-dpr1-s1.3": {
          "v138Size": "392x482",
          "kitSize": "392x482",
          "v138Sha256": "ecbb6e47ac476fcd794854fcda788a3ac2ef72edc1afc33c7f18594e40ecc145",
          "kitSha256": "42a5a3eedf2f83528a9771d43353f93833461a9e09002c3bc15adce29f8f5a27",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w412-dpr1-s2": {
          "v138Size": "392x729",
          "kitSize": "392x729",
          "v138Sha256": "fe69d61fe2fa5505bc7484ce396e2f27e95fb346eefb8c6cbfbaa44810d2bca2",
          "kitSha256": "16ca40e1949aa55a2733f3fdad0c9bb5751ed91b16d8ea3bc4efbaf0c97d0e39",
          "changed": 254,
          "maxChannelDelta": 5
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "490x448",
          "kitSize": "490x448",
          "v138Sha256": "1b0bb41d13cd6a4b5488dc2d62847f7aecbd345fe181c77235560eb3b08f1deb",
          "kitSha256": "20f143239525a9606d25409aca4f21fc01a3978e3844db3833d3aa61467dc272",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "490x603",
          "kitSize": "490x603",
          "v138Sha256": "6ac26548fb19b8a8499b77c4f28f76e610316750d970ce03f2f4f1e6a8585f7d",
          "kitSha256": "f4adb26b4a856dde0a826d0bc7db6d884a98c958f0537fac077be18c90ba5e29",
          "changed": 188,
          "maxChannelDelta": 5
        },
        "w412-dpr1.25-s2": {
          "v138Size": "490x911",
          "kitSize": "490x911",
          "v138Sha256": "16f4782b010a90c6b5b936a6cbdad6f2a10e6433e17d52bf7d3e74ad1900063a",
          "kitSha256": "c28a1549689c3c10ebe1294ea05f175b4ac8ebf11c34e861d24712bbe892b2cc",
          "changed": 377,
          "maxChannelDelta": 5
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "588x537",
          "kitSize": "588x537",
          "v138Sha256": "6d985d151dc45d4aba3a84388db422844cd48c13fd5d5d89d648b321abb43c79",
          "kitSha256": "46d40b7d65c53a764e292d9028068540f25ef0df4dff0284760093bd6395565a",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w412-dpr1.5-s1": {
          "v138Size": "588x596",
          "kitSize": "588x596",
          "v138Sha256": "cc937d4e7e744a7528ef36cfc8da65755fb13f0e82edb64a5fb4213e8b7f1e97",
          "kitSha256": "496a8477ab593a5bdd0f1dcc96c776d8c76ed7918d140dc101a4baa12742ee3b",
          "changed": 169,
          "maxChannelDelta": 5
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "588x723",
          "kitSize": "588x723",
          "v138Sha256": "5d92f6f0bf171e2890cfd2fd1ce30a33338d8ab9ad0e11377f3b2bcd29fb9ebc",
          "kitSha256": "88c06925ee4405ecfbd19abdf90775c82e306cc43f360c31a33f5a4d5842843e",
          "changed": 244,
          "maxChannelDelta": 5
        },
        "w412-dpr1.5-s2": {
          "v138Size": "588x1094",
          "kitSize": "588x1094",
          "v138Sha256": "07b2b84f5bbf14c52e93937b5424037b386b691b0ff418a6fa141bcfa0cb25b8",
          "kitSha256": "a2874554459a21ab97f34730c4184fc3e6eee5fa7f33e04f78e66b01c05a5804",
          "changed": 516,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s0.8": {
          "v138Size": "784x716",
          "kitSize": "784x716",
          "v138Sha256": "15e0f001edadcf11c53129dcbea600f41858c609ce0fe761738e6024626ccdcf",
          "kitSha256": "e2327ab7700fe34b4c5e76c09c2eac362cc8ae80903139eb4376ee8bfa313fb6",
          "changed": 172,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s1": {
          "v138Size": "784x794",
          "kitSize": "784x794",
          "v138Sha256": "72967c4b6f2aa294e095d02d1f6a5fd39d6dbac2c1ffc4ee2154e73942282c35",
          "kitSha256": "de1a516c3eb7e6bee3791f11a1263d01fa955637d86756f7f348df5dcadc5259",
          "changed": 250,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s1.15": {
          "v138Size": "784x834",
          "kitSize": "784x834",
          "v138Sha256": "53cf1fe90560b886cd367735b531e5e32ed01f326c49971ed28e7cb57b2dbcf5",
          "kitSha256": "2c9e3d211336634ad30214f5bf0f448e5784fb82705598682026e273fb4f89fd",
          "changed": 330,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s1.3": {
          "v138Size": "784x964",
          "kitSize": "784x964",
          "v138Sha256": "297d0c0b403a6e34a76441c0472fdaed628051119f7ee25473bae56e9ca53b81",
          "kitSha256": "ea9b2701555c4d2c438aa567d13ce9c6257ded55aae8bee24e48115768b12cef",
          "changed": 433,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s2": {
          "v138Size": "784x1458",
          "kitSize": "784x1458",
          "v138Sha256": "ea5bd11bc4ef35c5e62908c01f76689c11ff7b614c0790c4a70e6ae7adcc0788",
          "kitSha256": "76782ee765599e2f80f5f95ac9afa5385970f0571f4f87d3b489437cf26aaa48",
          "changed": 959,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "396x358",
          "kitSize": "396x358",
          "v138Sha256": "d5e94c190112ad97dadc374f59e400b14520eb56cd0c494944693b0fe234da15",
          "kitSha256": "11db66332f2b27a3bb8ad276b25e38114c5f6e63dcc3d4bd55b339fe3ef2783d",
          "changed": 62,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "396x397",
          "kitSize": "396x397",
          "v138Sha256": "d91175d9e0e21bfe7fd23592ec2ff4c028acac34626f897487ae102d5ad8233f",
          "kitSha256": "558fca3a591ec1f003c39fb6240d166b515acfcea4000480abd1f7c360b84c46",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "396x482",
          "kitSize": "396x482",
          "v138Sha256": "ac00f0814d92779533f5390d874171f595b9e46c07103e678fd71419a221d627",
          "kitSha256": "d9fcc98d4a3d216e96a3a5f0acab287d594110ce488ff3ab1017e67e26cd4cc3",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "396x693",
          "kitSize": "396x693",
          "v138Sha256": "09e0ed6a365a1a19a98886432cf9c8f6bd7de082ddd883d15ce30c903a8db661",
          "kitSha256": "7794fa3bbf07f5d5e0b9e001e39c671e0dea06fd0d9893b5caf3d3a884c48131",
          "changed": 254,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "495x448",
          "kitSize": "495x448",
          "v138Sha256": "2b8119ddf708a39cea6698838d5ccb0eee577f27ba2d299cb80cfdc68bd5b423",
          "kitSha256": "df455b4b7b05b0439f286aef0bb68fc145d2dc7bbd035b5c89b3f5002cf4cf20",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "495x496",
          "kitSize": "495x496",
          "v138Sha256": "a73979eaa047f87758763a85e11231fe6123ce7446e8afe0e1e649e24d13d439",
          "kitSha256": "648aa4c145d4f8dcd9e964e55d236f74c92489d63f659ed9738252e1d7c0a399",
          "changed": 117,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "495x603",
          "kitSize": "495x603",
          "v138Sha256": "6e6f93c38910d1be2a448ace1917b8b56f4010413afc853a648c9a6572e2c8fd",
          "kitSha256": "3417a140f647088c8bb7126e466fe1aa369a88cb20430e4fdffd84d44c892054",
          "changed": 188,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "495x866",
          "kitSize": "495x866",
          "v138Sha256": "34eb41e2871a2bb951e6da8e6323711a5d9a664c3d8ecdbfb7e429449650a1eb",
          "kitSha256": "cd3b75b9419666c539af42ad15f8da2d6ca5083a0ae485ae5ca2ed2e9347162a",
          "changed": 377,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "594x537",
          "kitSize": "594x537",
          "v138Sha256": "6d27c93e47a0936bc3ad28abf4b239e081e55bc6080a1a01532d91ad3175740a",
          "kitSha256": "71df2eb70a2940e887daa3772894d1bbdf35eafe8c11bd9995b11144a8c71368",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "594x596",
          "kitSize": "594x596",
          "v138Sha256": "e315545b25e71029e4f3bf952cf1d00070fcb69f34b8a4d5f7392083d3530b11",
          "kitSha256": "891e55dcee587240da8d38f344994542294ba1d0fdfd969ddb030b4d596d90c0",
          "changed": 169,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "594x723",
          "kitSize": "594x723",
          "v138Sha256": "eb45ace16c1224a6a031e9dc83c4e79ffd4d2b8fc942ec212a9ea45dfd727ec2",
          "kitSha256": "a09df12de93523ad0990e150fed2ceb5214f617bc076d9da1a728740a2fae53d",
          "changed": 244,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "594x1040",
          "kitSize": "594x1040",
          "v138Sha256": "abbfe1c08aba017191dc8cf502ad11dfd64fb49a20d5ed5d794e2994877ef175",
          "kitSha256": "8abcb7e120fbf44e48f50a522fa6822195646b4aa8175135e9a7311d92d28db3",
          "changed": 516,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "792x716",
          "kitSize": "792x716",
          "v138Sha256": "3258fc54c3dfe84d47b81574c0b309ac48c3f9fe91a098267fe7e7d9bcab74ad",
          "kitSha256": "4beac5a0a2f6fae2e352c290c394315c5ad8cb2458b7f3f2f94acee5d4ff592a",
          "changed": 172,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "792x794",
          "kitSize": "792x794",
          "v138Sha256": "7a6e606ea42323191618bb231a0266ad189ef730c13e88c39dd5b74d32570dd5",
          "kitSha256": "a0fff971224b0c65855f1e7ebbd1acf5d50bfc201c779c468a3abe36003c3f74",
          "changed": 250,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "792x834",
          "kitSize": "792x834",
          "v138Sha256": "1ce580fc9e50e51ec35a69308f83f5dabfa87d77cb4cb3561b23eee56abdf68b",
          "kitSha256": "81974ead6917f080f18f30e8b8a8a553dfd898eefece6d5fb7e6076afa059423",
          "changed": 330,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "792x964",
          "kitSize": "792x964",
          "v138Sha256": "e439a637a734c144500df00c37cf39fb3c92647402fed17d93e9f024423d1d22",
          "kitSha256": "b738e8f46d5916f55e6a6b063169ecf3dbe6ed472d0ee4de2191b6f7101ff166",
          "changed": 433,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "792x1386",
          "kitSize": "792x1386",
          "v138Sha256": "d10e44894cbe2db9d9bd3b8b3ec7cb98ce9d8d0836237a2ce5e38618aa968e85",
          "kitSha256": "027d654905afe99e4ff972ece0702121c7b00a04babdeee2c079164d5e63da97",
          "changed": 959,
          "maxChannelDelta": 5
        }
      }
    },
    {
      "id": "a42-matched-a246-crop-pixel",
      "ruling": "Analyst A42 / D-048: outflow decimals use 77% mix (#b9575c, 4.58:1) instead of v1.38 75% (#b4555a, 4.39:1) to clear 4.5:1 text contrast; A246(3)",
      "cause": "J3Money outflow decimals use Analyst A42's 77% mix instead of v1.38's 75% mix to meet WCAG AA 4.5:1 contrast. A169(1)/A15: one pixel in the crop margin's last column, outside the component; not traced: 1 px in each capture.",
      "removalTrigger": "permanent",
      "state": "matched",
      "pixels": {
        "w1024-dpr1.25-s1": {
          "v138Size": "935x254",
          "kitSize": "935x254",
          "v138Sha256": "6a454c4240199a9165dd6b7ecf1b6253c45294c08d0fc0101b37c54cf7eb320d",
          "kitSha256": "6423c3f7eb5dc511f9827aad09db1666f3b818c9a59f4d860fe3cac3bd200dc0",
          "changed": 118,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "935x310",
          "kitSize": "935x310",
          "v138Sha256": "ae052490ea2fb2ea2dc2cd112585e622917031a57b90f18f44122dceef5184ce",
          "kitSha256": "c1b90ecabd043699c5f416dc5e78c220b4f236e4f9d552c0f3f85c6d84ef2fd2",
          "changed": 189,
          "maxChannelDelta": 5
        },
        "w412-dpr1.25-s1": {
          "v138Size": "490x496",
          "kitSize": "490x496",
          "v138Sha256": "f5ae618cc54b7d3f1c47d43669d1b61fb8302e43136dbe49a21f94e8258c4d2a",
          "kitSha256": "145466baeef2ba6c76fc1aac86ad921f178648c74fe807bb0dc699d6f5ce613f",
          "changed": 118,
          "maxChannelDelta": 9
        }
      }
    },
    {
      "id": "a96-matched-s1-15-pixels",
      "ruling": "Analyst A96 / A125: clipped J3Button Unlink label rasterises differently at s1.15 with equal values and rects",
      "cause": "A96 / A125: clipped J3Button Unlink label rasterises differently at text scale 1.15 with equal values and rects.",
      "removalTrigger": "permanent",
      "state": "matched",
      "pixels": {
        "w1440-dpr1-s1.15": {
          "v138Size": "768x213",
          "kitSize": "768x213",
          "v138Sha256": "fd181c51747f136e347d45f3e487ddfb88a0e8d40ef2d1deb05a5dc2befcdb3e",
          "kitSha256": "ab9c59a0ccec4fed3730abc19b95bd1663b60b518de105c90edd949282f6a008",
          "changed": 279,
          "maxChannelDelta": 255
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "960x266",
          "kitSize": "960x266",
          "v138Sha256": "cd91769934639f5c72db0c4b421c221a9a6dd3cfb91c2773d5690b0385840493",
          "kitSha256": "579db11efb079fd519a02c449ab4a35fe06b03ba9abdee27d42b16adbf4a331c",
          "changed": 418,
          "maxChannelDelta": 255
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "1152x320",
          "kitSize": "1152x320",
          "v138Sha256": "3faa42368e2bface236c9d3058b7b57576df53c5e09a6905a65b154d72d6304d",
          "kitSha256": "5cb34283481646c3156b82806ce55f0a71bf41a341091e677686c308f799291c",
          "changed": 479,
          "maxChannelDelta": 255
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "1536x426",
          "kitSize": "1536x426",
          "v138Sha256": "66d172f907f31613ebdf833732a8a3b862795b3ecb252a7f42232c24234f134f",
          "kitSha256": "f4cb783a5f3bb9a6f4cafac6e3ba63e00b5a158baeaafc934ffd6179a2bd9f01",
          "changed": 827,
          "maxChannelDelta": 255
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "768x213",
          "kitSize": "768x213",
          "v138Sha256": "fd181c51747f136e347d45f3e487ddfb88a0e8d40ef2d1deb05a5dc2befcdb3e",
          "kitSha256": "ab9c59a0ccec4fed3730abc19b95bd1663b60b518de105c90edd949282f6a008",
          "changed": 279,
          "maxChannelDelta": 255
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "960x266",
          "kitSize": "960x266",
          "v138Sha256": "cd91769934639f5c72db0c4b421c221a9a6dd3cfb91c2773d5690b0385840493",
          "kitSha256": "579db11efb079fd519a02c449ab4a35fe06b03ba9abdee27d42b16adbf4a331c",
          "changed": 418,
          "maxChannelDelta": 255
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "1152x320",
          "kitSize": "1152x320",
          "v138Sha256": "3faa42368e2bface236c9d3058b7b57576df53c5e09a6905a65b154d72d6304d",
          "kitSha256": "5cb34283481646c3156b82806ce55f0a71bf41a341091e677686c308f799291c",
          "changed": 479,
          "maxChannelDelta": 255
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "1536x426",
          "kitSize": "1536x426",
          "v138Sha256": "66d172f907f31613ebdf833732a8a3b862795b3ecb252a7f42232c24234f134f",
          "kitSha256": "f4cb783a5f3bb9a6f4cafac6e3ba63e00b5a158baeaafc934ffd6179a2bd9f01",
          "changed": 827,
          "maxChannelDelta": 255
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "748x213",
          "kitSize": "748x213",
          "v138Sha256": "7812a0308919a8e4823b3f8d10cddc540d754aac5c9b82ff40f4f3f9d5239abd",
          "kitSha256": "92965ae21c89e06398fff34856eea43d0560a539ec54c1da74cf69d17dc45339",
          "changed": 279,
          "maxChannelDelta": 255
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "935x266",
          "kitSize": "935x266",
          "v138Sha256": "b71f4805690a072053e52efbe399ec8fb147c6a73f8bee88bd80bbf136761104",
          "kitSha256": "2d890c08753a910d7c7dbdcf5b23034121d3d5320c5aee08722ad6271136967c",
          "changed": 418,
          "maxChannelDelta": 255
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "1122x320",
          "kitSize": "1122x320",
          "v138Sha256": "db672050729b24b5adfd450fb6e990a7138894e0d03ac651d58b59a01dd2e71d",
          "kitSha256": "b1a43416a888cb3d520e3b6f033611b4defb4a9a15d5e7ce801114e7825d5c5f",
          "changed": 479,
          "maxChannelDelta": 255
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "1496x426",
          "kitSize": "1496x426",
          "v138Sha256": "70f47e5b9f7f35745387a57d4e119c68657bcb93f82c0c1fd7b10667cd5643e1",
          "kitSha256": "809e6535618380a75d525394027cc2c8f0534fdd9a4bfd2a814559fdf4fa1f21",
          "changed": 827,
          "maxChannelDelta": 255
        },
        "w412-dpr1-s1.15": {
          "v138Size": "392x417",
          "kitSize": "392x417",
          "v138Sha256": "a56cc90f1b6647f40fa0eb8721c849a1ce7810277f025389f98d96a9c72504f9",
          "kitSha256": "c7a589e9f0a0f172b3bc9ef36b91806583448e9bd43eb316657f8e702a4eb1d4",
          "changed": 279,
          "maxChannelDelta": 255
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "588x626",
          "kitSize": "588x626",
          "v138Sha256": "7bb2c8ace6ba7ea7ca9259b3cece5fe67d1f1aa76b8ecf047d72e999ecddab08",
          "kitSha256": "4a731751cbf5e0dc4020661b9da8bef7978f0612e99c1cb17f5ded543b6a45bd",
          "changed": 479,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "396x417",
          "kitSize": "396x417",
          "v138Sha256": "730091abe45f36dbceb033203c537097680e20c23442942e6d5f10035b112b5b",
          "kitSha256": "544f4fcb16ca295b52025efc2fd307d92570969aa64508e9cc8e662b5d875505",
          "changed": 279,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "495x521",
          "kitSize": "495x521",
          "v138Sha256": "ac818e158c5fe03dd960e3d569b90721bfc1a630fb9cc349fd31524b58b1c032",
          "kitSha256": "9a9e012ba0f9dc6cf655f62840750d91ae90b63c4d6f3a6a63ba62b5d9172adf",
          "changed": 418,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "594x626",
          "kitSize": "594x626",
          "v138Sha256": "87b2c6ce7c7b0cd48a3144a80718f24adcbf4f7fe6014b949741f091c6229680",
          "kitSha256": "e7e150e5274e5ddfb366f6aca2caea15b7d00360d1da71911cdbbd2f9fd4a149",
          "changed": 479,
          "maxChannelDelta": 255
        }
      }
    },
    {
      "id": "a96-matched-s1-15-a246-crop-pixel",
      "ruling": "Analyst A96 / A125: clipped J3Button Unlink label rasterises differently at s1.15 with equal values and rects; A246(3)",
      "cause": "A96 / A125: clipped J3Button Unlink label rasterises differently at text scale 1.15 with equal values and rects. A169(1)/A15: one pixel in the crop margin's last column, outside the component; not traced: 1 px in each capture.",
      "removalTrigger": "permanent",
      "state": "matched",
      "pixels": {
        "w412-dpr1.25-s1.15": {
          "v138Size": "490x521",
          "kitSize": "490x521",
          "v138Sha256": "4c66c8fab6bfe5b372d6ba7dc0dc4d5dbc57fd4db69ebf9f862d915fefe93cfd",
          "kitSha256": "5b1b2fd349fcd592529746eff7f83df01a51f5fbab5355ea8cfcac6a8d94cfe2",
          "changed": 419,
          "maxChannelDelta": 255
        }
      }
    },
    {
      "id": "a42-partial-pixels",
      "ruling": "Analyst A42 / D-048: outflow decimals use 77% mix (#b9575c, 4.58:1) instead of v1.38 75% (#b4555a, 4.39:1) to clear 4.5:1 text contrast",
      "cause": "J3Money outflow decimals use Analyst A42's 77% mix instead of v1.38's 75% mix to meet WCAG AA 4.5:1 contrast.",
      "removalTrigger": "permanent",
      "state": "partial",
      "pixels": {
        "w1440-dpr1-s0.8": {
          "v138Size": "768x177",
          "kitSize": "768x177",
          "v138Sha256": "d075dc87b54ec320068609c1fb78746b7fb63ba8adea05d56d3f988e95fd6275",
          "kitSha256": "8ea84c6198b5bc5d3e6902cff17c061b687e410f01d4c39e67344a342f30a6bb",
          "changed": 94,
          "maxChannelDelta": 5
        },
        "w1440-dpr1-s1": {
          "v138Size": "768x203",
          "kitSize": "768x203",
          "v138Sha256": "f631fc3d9b26ac32009cc8a8a359a7d3e450c2d472d8022042f225fb4d00d804",
          "kitSha256": "159c2150451394e8b2aea49512b224abe754342cb755461698b16a9b0926b3a8",
          "changed": 152,
          "maxChannelDelta": 5
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "768x213",
          "kitSize": "768x213",
          "v138Sha256": "486d77759498bb2432a3fe2f4197a2ac2248fd8b5f24573b19c799834c10d5a7",
          "kitSha256": "862a8a6fbb30683b7169d9c5405860cfcd8769316bc6f716050110056d773706",
          "changed": 187,
          "maxChannelDelta": 5
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "768x248",
          "kitSize": "768x248",
          "v138Sha256": "a6ca793451f354fbdd4d48d1d9bf382b297bfe8e7dc220bd63c56ed30611b3a0",
          "kitSha256": "668c9acf7c5c9a4360b40132e96c76c2e68523b63ff85551ce271ab4fadd5008",
          "changed": 195,
          "maxChannelDelta": 5
        },
        "w1440-dpr1-s2": {
          "v138Size": "768x463",
          "kitSize": "768x463",
          "v138Sha256": "dd99fd321bb9f660dfc04a884ba28f9882d54deb0d889c1f870f7e0626e30ee1",
          "kitSha256": "fe2773ac52fce11a0b6918165c974fbc575665cfb90ccff6e1a8a3dffe8b1199",
          "changed": 442,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "960x221",
          "kitSize": "960x221",
          "v138Sha256": "d2f25897dd2ec8b72a5a8ff8dc7c361211969f0830de752492baff23b47c31df",
          "kitSha256": "f0eb672898a36fcc3287da2f0d49ba64f543fd255b3dbbac0907c7d7b45237a1",
          "changed": 152,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.25-s1": {
          "v138Size": "960x254",
          "kitSize": "960x254",
          "v138Sha256": "0ecc6c1b52d8de07d59612fbb385ca0f52ef676a475084cfac33336af117a3ae",
          "kitSha256": "e3c2a92af9d7bf9d7347c3cad628e2f86427ae314c7021e8aaad994450e052a2",
          "changed": 192,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "960x266",
          "kitSize": "960x266",
          "v138Sha256": "63acaa0676a9a20e7c651e22a4310206c5c43a24f4f4daa291fddad78fd3bc06",
          "kitSha256": "4c16074a1a7928e293a6632243d8dc03dc1fc7707e24e9fa44cb75da43a7966a",
          "changed": 233,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "960x310",
          "kitSize": "960x310",
          "v138Sha256": "7a0984cb5a3c8bdb142842f8eebbf233e5d4586567712bbc61be5404f3e09264",
          "kitSha256": "2d22404205b7f09972ac2b640c996ddccdfa628476a2a40f8e832637ea1fa198",
          "changed": 299,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "960x579",
          "kitSize": "960x579",
          "v138Sha256": "a90aaf3fc5df2aa232da85e3f6c212e277d5b6fa0e7e704ffa9ba7380729822a",
          "kitSha256": "3d5d165365d4c9c198ff9f92f41cef5e6c45ba261be26f580a516dc058428f4d",
          "changed": 630,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "1152x266",
          "kitSize": "1152x266",
          "v138Sha256": "aaf9be84944f7a1e0e867af3ef262ef634dee9645f1ffcc8beba1e79927e65d8",
          "kitSha256": "ad69737197a457d27c629ef9fe147e004641ab548c78e64bc26432c76dadfdc1",
          "changed": 187,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.5-s1": {
          "v138Size": "1152x305",
          "kitSize": "1152x305",
          "v138Sha256": "ef500626b0a6a22bc163a14b51ab67c8f6b8611d5bf603bee300b23cf77fd870",
          "kitSha256": "a12cc25de64e83aac42741802bf2f1b24297fe008e342068cf7b000e53366238",
          "changed": 264,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "1152x320",
          "kitSize": "1152x320",
          "v138Sha256": "9b20044313487d6e1a9baa761372949dce99b2cef83ad54319a3c49ae837b4f4",
          "kitSha256": "4f852f6f00297d8565d60b7cd1487b8bfa2d2136118972a87829ba551ede5c27",
          "changed": 319,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "1152x372",
          "kitSize": "1152x372",
          "v138Sha256": "a6c04788c282843f6921eef5707e57cb01a5cde6c34a0585130d27b8d698e02b",
          "kitSha256": "13af03ac3d99765d8714fdcda226cc15237c01873b1eb56e9e115d18133e107e",
          "changed": 428,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "1152x695",
          "kitSize": "1152x695",
          "v138Sha256": "9e927211e83b5a302fd3d146bf71d11ddc8b20b6ce5fb5f1267cffa3e5578925",
          "kitSha256": "a8ef1dcf9cb4b19d1586d9eef01920fa893380ccdac3cb13878054bcf661c6c2",
          "changed": 895,
          "maxChannelDelta": 5
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "1536x354",
          "kitSize": "1536x354",
          "v138Sha256": "8be4af327220708d3e130cd1a00c5ca65709d5de8679092372bebabac938dfe2",
          "kitSha256": "258d43e64c2629a02c5f3206205987274592667ee2e60f0cceb2d0c612bdc7d8",
          "changed": 291,
          "maxChannelDelta": 5
        },
        "w1440-dpr2-s1": {
          "v138Size": "1536x406",
          "kitSize": "1536x406",
          "v138Sha256": "72de8cdb144d592b3b57d269fee6c5936a5b8d464f01703a6e5ee5b05d9803bb",
          "kitSha256": "a6dc0a2784e2120d282c0119001664a420f95a3a1c8daefa1f4097a5b476f69b",
          "changed": 440,
          "maxChannelDelta": 5
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "1536x426",
          "kitSize": "1536x426",
          "v138Sha256": "af20f31a91642fc2272c1af5c6045ea43efb3bc0037bc439586480873069bca6",
          "kitSha256": "27e94d87f58e8f00fe368b99bb0d765d003963d4e3078e3e4346813130063ac7",
          "changed": 548,
          "maxChannelDelta": 5
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "1536x496",
          "kitSize": "1536x496",
          "v138Sha256": "39f05f29d269df549f9e5bf4cdb3a32b5d9d0e19e78ba004cef45358cd376889",
          "kitSha256": "afb38e83d05650a69825f572156b871e04b78b9ca4167db5a34939c76ac60c78",
          "changed": 712,
          "maxChannelDelta": 5
        },
        "w1440-dpr2-s2": {
          "v138Size": "1536x926",
          "kitSize": "1536x926",
          "v138Sha256": "4d97877c5982686e8d2309aeba47b0eff0de187d98b1c49473af8f461b41d1bc",
          "kitSha256": "ec120fd234e348a3fd6c02263a7d98d0470b917715e7cf9cc942f2ac40d4048b",
          "changed": 1562,
          "maxChannelDelta": 5
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "768x177",
          "kitSize": "768x177",
          "v138Sha256": "d075dc87b54ec320068609c1fb78746b7fb63ba8adea05d56d3f988e95fd6275",
          "kitSha256": "8ea84c6198b5bc5d3e6902cff17c061b687e410f01d4c39e67344a342f30a6bb",
          "changed": 94,
          "maxChannelDelta": 5
        },
        "w1280-dpr1-s1": {
          "v138Size": "768x203",
          "kitSize": "768x203",
          "v138Sha256": "f631fc3d9b26ac32009cc8a8a359a7d3e450c2d472d8022042f225fb4d00d804",
          "kitSha256": "159c2150451394e8b2aea49512b224abe754342cb755461698b16a9b0926b3a8",
          "changed": 152,
          "maxChannelDelta": 5
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "768x213",
          "kitSize": "768x213",
          "v138Sha256": "486d77759498bb2432a3fe2f4197a2ac2248fd8b5f24573b19c799834c10d5a7",
          "kitSha256": "862a8a6fbb30683b7169d9c5405860cfcd8769316bc6f716050110056d773706",
          "changed": 187,
          "maxChannelDelta": 5
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "768x248",
          "kitSize": "768x248",
          "v138Sha256": "a6ca793451f354fbdd4d48d1d9bf382b297bfe8e7dc220bd63c56ed30611b3a0",
          "kitSha256": "668c9acf7c5c9a4360b40132e96c76c2e68523b63ff85551ce271ab4fadd5008",
          "changed": 195,
          "maxChannelDelta": 5
        },
        "w1280-dpr1-s2": {
          "v138Size": "768x463",
          "kitSize": "768x463",
          "v138Sha256": "dd99fd321bb9f660dfc04a884ba28f9882d54deb0d889c1f870f7e0626e30ee1",
          "kitSha256": "fe2773ac52fce11a0b6918165c974fbc575665cfb90ccff6e1a8a3dffe8b1199",
          "changed": 442,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "960x221",
          "kitSize": "960x221",
          "v138Sha256": "d2f25897dd2ec8b72a5a8ff8dc7c361211969f0830de752492baff23b47c31df",
          "kitSha256": "f0eb672898a36fcc3287da2f0d49ba64f543fd255b3dbbac0907c7d7b45237a1",
          "changed": 152,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.25-s1": {
          "v138Size": "960x254",
          "kitSize": "960x254",
          "v138Sha256": "0ecc6c1b52d8de07d59612fbb385ca0f52ef676a475084cfac33336af117a3ae",
          "kitSha256": "e3c2a92af9d7bf9d7347c3cad628e2f86427ae314c7021e8aaad994450e052a2",
          "changed": 192,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "960x266",
          "kitSize": "960x266",
          "v138Sha256": "152464c6e08305d30c773f2424f08ee85c344ad435fa470d6d4acb5e815bd87b",
          "kitSha256": "837c42deca0c578430cc99dbb11e4820051446fad76eb4782c9b6950bdaad7d9",
          "changed": 233,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "960x310",
          "kitSize": "960x310",
          "v138Sha256": "7a0984cb5a3c8bdb142842f8eebbf233e5d4586567712bbc61be5404f3e09264",
          "kitSha256": "2d22404205b7f09972ac2b640c996ddccdfa628476a2a40f8e832637ea1fa198",
          "changed": 299,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "960x579",
          "kitSize": "960x579",
          "v138Sha256": "a90aaf3fc5df2aa232da85e3f6c212e277d5b6fa0e7e704ffa9ba7380729822a",
          "kitSha256": "3d5d165365d4c9c198ff9f92f41cef5e6c45ba261be26f580a516dc058428f4d",
          "changed": 630,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "1152x266",
          "kitSize": "1152x266",
          "v138Sha256": "aaf9be84944f7a1e0e867af3ef262ef634dee9645f1ffcc8beba1e79927e65d8",
          "kitSha256": "ad69737197a457d27c629ef9fe147e004641ab548c78e64bc26432c76dadfdc1",
          "changed": 187,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.5-s1": {
          "v138Size": "1152x305",
          "kitSize": "1152x305",
          "v138Sha256": "ef500626b0a6a22bc163a14b51ab67c8f6b8611d5bf603bee300b23cf77fd870",
          "kitSha256": "a12cc25de64e83aac42741802bf2f1b24297fe008e342068cf7b000e53366238",
          "changed": 264,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "1152x320",
          "kitSize": "1152x320",
          "v138Sha256": "9b20044313487d6e1a9baa761372949dce99b2cef83ad54319a3c49ae837b4f4",
          "kitSha256": "4f852f6f00297d8565d60b7cd1487b8bfa2d2136118972a87829ba551ede5c27",
          "changed": 319,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "1152x372",
          "kitSize": "1152x372",
          "v138Sha256": "a6c04788c282843f6921eef5707e57cb01a5cde6c34a0585130d27b8d698e02b",
          "kitSha256": "13af03ac3d99765d8714fdcda226cc15237c01873b1eb56e9e115d18133e107e",
          "changed": 428,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "1152x695",
          "kitSize": "1152x695",
          "v138Sha256": "9e927211e83b5a302fd3d146bf71d11ddc8b20b6ce5fb5f1267cffa3e5578925",
          "kitSha256": "a8ef1dcf9cb4b19d1586d9eef01920fa893380ccdac3cb13878054bcf661c6c2",
          "changed": 895,
          "maxChannelDelta": 5
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "1536x354",
          "kitSize": "1536x354",
          "v138Sha256": "8be4af327220708d3e130cd1a00c5ca65709d5de8679092372bebabac938dfe2",
          "kitSha256": "258d43e64c2629a02c5f3206205987274592667ee2e60f0cceb2d0c612bdc7d8",
          "changed": 291,
          "maxChannelDelta": 5
        },
        "w1280-dpr2-s1": {
          "v138Size": "1536x406",
          "kitSize": "1536x406",
          "v138Sha256": "72de8cdb144d592b3b57d269fee6c5936a5b8d464f01703a6e5ee5b05d9803bb",
          "kitSha256": "a6dc0a2784e2120d282c0119001664a420f95a3a1c8daefa1f4097a5b476f69b",
          "changed": 440,
          "maxChannelDelta": 5
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "1536x426",
          "kitSize": "1536x426",
          "v138Sha256": "af20f31a91642fc2272c1af5c6045ea43efb3bc0037bc439586480873069bca6",
          "kitSha256": "27e94d87f58e8f00fe368b99bb0d765d003963d4e3078e3e4346813130063ac7",
          "changed": 548,
          "maxChannelDelta": 5
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "1536x496",
          "kitSize": "1536x496",
          "v138Sha256": "39f05f29d269df549f9e5bf4cdb3a32b5d9d0e19e78ba004cef45358cd376889",
          "kitSha256": "afb38e83d05650a69825f572156b871e04b78b9ca4167db5a34939c76ac60c78",
          "changed": 712,
          "maxChannelDelta": 5
        },
        "w1280-dpr2-s2": {
          "v138Size": "1536x926",
          "kitSize": "1536x926",
          "v138Sha256": "4d97877c5982686e8d2309aeba47b0eff0de187d98b1c49473af8f461b41d1bc",
          "kitSha256": "ec120fd234e348a3fd6c02263a7d98d0470b917715e7cf9cc942f2ac40d4048b",
          "changed": 1562,
          "maxChannelDelta": 5
        },
        "w1024-dpr1-s0.8": {
          "v138Size": "748x177",
          "kitSize": "748x177",
          "v138Sha256": "ae61dad0dd9231d75aac9faacaa62e62e2488b75e14c87343f19af44d7ae6d00",
          "kitSha256": "e1ee7f84d609cd64730c2bc7aff786a1fb085cf845ab8f858c5a04efc8e1df79",
          "changed": 94,
          "maxChannelDelta": 5
        },
        "w1024-dpr1-s1": {
          "v138Size": "748x203",
          "kitSize": "748x203",
          "v138Sha256": "4b4b88d570361a3a9b7593bd86a828e70e78f30f9bac851144b4967e300b938a",
          "kitSha256": "e09ff5031bbbb9e9b8321ec31615c3390d1a5c2ee9847e6079bc5bed1d3dd600",
          "changed": 152,
          "maxChannelDelta": 5
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "748x213",
          "kitSize": "748x213",
          "v138Sha256": "77215bd81c09cb3a7ebc241f4ff04632e4706b53900586489b2885e4614a4b00",
          "kitSha256": "a6885cba90604791ca3ffce28386e32189b680ca8e3c0f5e7f363d57a249941c",
          "changed": 187,
          "maxChannelDelta": 5
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "748x248",
          "kitSize": "748x248",
          "v138Sha256": "e10bdc7bf41ad46f67d7439ce7681717f43cb6b92efc87a97ac13f8ba5ae1d96",
          "kitSha256": "446c3457be3170c3cf2318ee6bc54a540d12983d28177a137406f72346d133e9",
          "changed": 195,
          "maxChannelDelta": 5
        },
        "w1024-dpr1-s2": {
          "v138Size": "748x493",
          "kitSize": "748x493",
          "v138Sha256": "d048394be6a016e2ea508a91e87a5908b92f007c1cb1fdf31c5d0e346908792a",
          "kitSha256": "e978e041129ebbc612c4124bbf0ff7eb922c3077ebb4117d53b4138eb8263600",
          "changed": 442,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "935x266",
          "kitSize": "935x266",
          "v138Sha256": "ca6f6ed65bad330a38d164f3d9412ef4f2601478908ece9470be84a8158516d2",
          "kitSha256": "a67d96e8d1e97b330629719b4a3116a28cdbb0e9becf69e11e0509991225ab7e",
          "changed": 233,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "935x616",
          "kitSize": "935x616",
          "v138Sha256": "92b363e7d10d05ca168444266f02b59622c26834efd35fefd83ad2346927c4d0",
          "kitSha256": "6d34ce31839ba86c6e45fdf88cc448656496c5bb0b8a43e3a27b514e1735a4d1",
          "changed": 630,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "1122x266",
          "kitSize": "1122x266",
          "v138Sha256": "eb2a40d78a61eaff2f4bbd7755f92430d5b5900aa9b817cdb649956626bdbaba",
          "kitSha256": "9022b112332803c6cbd00a13a140d20fb3ec839384c43c50492f36ddd1d49257",
          "changed": 187,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.5-s1": {
          "v138Size": "1122x305",
          "kitSize": "1122x305",
          "v138Sha256": "444b891e77ad28092c125e9f1ea3297d5cba9b920ff000b6d98b8ae85bd4439e",
          "kitSha256": "cf39c005bf7419994ac4a7a31b888a1fb1fe1de406bf3355302748d9037d1b74",
          "changed": 264,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "1122x320",
          "kitSize": "1122x320",
          "v138Sha256": "723d553de814c1ef0065fd8f7cb8ae07cc464b87b7765a0450ec8cb6512e16a5",
          "kitSha256": "4f18c0ddcf0b5a2084814451aefe61aa72ba1c76b16ec2ad58f0d1b94da74266",
          "changed": 319,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "1122x372",
          "kitSize": "1122x372",
          "v138Sha256": "a5b48f6b5e2367b1cf9679402a7aea528560e663c79c09dd4c62c423cfd27daa",
          "kitSha256": "ce9b046b2fb3d2da1f8a9b3af6eb22f2fea2a6e69193f26f5f2d22367168acc3",
          "changed": 428,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "1122x740",
          "kitSize": "1122x740",
          "v138Sha256": "94f85a0c2ad00e7c9a8a99dc3d30147b1190d3feb59d9964432bb914e218d5d7",
          "kitSha256": "7dc175ab3bb23e08313d55ac79728b911e36d89044a6e918a04ccc5018771900",
          "changed": 895,
          "maxChannelDelta": 5
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "1496x354",
          "kitSize": "1496x354",
          "v138Sha256": "b8e77966333d5f816fa77afd0fb538adc866d9b4b1e898c2535592da12f9d94d",
          "kitSha256": "9324ce4fc0defd6872c71dd6e921b67ad55983a133b0c1c681bcef0fcf24dd3c",
          "changed": 291,
          "maxChannelDelta": 5
        },
        "w1024-dpr2-s1": {
          "v138Size": "1496x406",
          "kitSize": "1496x406",
          "v138Sha256": "e089505eb62cfcc8353d30958e3c8b26732582bcfdd2304c0bb3b06c6ef50297",
          "kitSha256": "a744cbde654052e37220d3356f758ab1970bd6510d0b1584cebbffc905b24038",
          "changed": 440,
          "maxChannelDelta": 5
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "1496x426",
          "kitSize": "1496x426",
          "v138Sha256": "54502f1f69a7262055dded61303634228de7bff5f754579509ff98ad330b0056",
          "kitSha256": "d090ac821a581b87e33fc27a4e238e07200bd3be73e273cbd4788cba9853b02d",
          "changed": 548,
          "maxChannelDelta": 5
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "1496x496",
          "kitSize": "1496x496",
          "v138Sha256": "54da8c51f51deb25a88798028648ee4894edce778665a7207f85bbd12e538e95",
          "kitSha256": "2786fe074182b447e6df6afb74ce2d473f772d592eda9394a1369545e93999e1",
          "changed": 712,
          "maxChannelDelta": 5
        },
        "w1024-dpr2-s2": {
          "v138Size": "1496x986",
          "kitSize": "1496x986",
          "v138Sha256": "ba47640cd7eb4def33d7997330e036c4f2270a6d9eef22c0196a30d5a60195bc",
          "kitSha256": "1c8dfb1fd4889ee237c1cf9e73aefed743c67b05e79dc143f90e44c55efd434f",
          "changed": 1562,
          "maxChannelDelta": 5
        },
        "w412-dpr1-s0.8": {
          "v138Size": "392x358",
          "kitSize": "392x358",
          "v138Sha256": "4bee4606dd61083e58dacb523baa51557851c2f9d23cc069fd8a57dae9b8419f",
          "kitSha256": "36f5835be5d5fd5315e39e0247431a1823c00b20fdd6b77c533f6be960ba67a6",
          "changed": 94,
          "maxChannelDelta": 5
        },
        "w412-dpr1-s1": {
          "v138Size": "392x398",
          "kitSize": "392x398",
          "v138Sha256": "b2b6720a16d88ad3059a876f11e4ea8b5111429c0fea2003b97faef123f8ef40",
          "kitSha256": "ad6418342c2015eb40a1de89e941bbcc6119d7daae0e11885c409c66f7e6e2cd",
          "changed": 152,
          "maxChannelDelta": 5
        },
        "w412-dpr1-s1.15": {
          "v138Size": "392x421",
          "kitSize": "392x421",
          "v138Sha256": "f77c5978e74e5905486e697b574119757b174d77514568e4f67cf558e2ba410b",
          "kitSha256": "1e5b26b6c74b9e0dca2bbb083cf8c430eefb81e7de0f72c09a959bad36538de0",
          "changed": 187,
          "maxChannelDelta": 5
        },
        "w412-dpr1-s1.3": {
          "v138Size": "392x468",
          "kitSize": "392x468",
          "v138Sha256": "9d68b64a65cad5f42b7174bf36eab63a29a2e0ddf19e9ae7bfc865d441f327a7",
          "kitSha256": "11a39316d2d7f3296d60fff57bf582177098ae5e524f3048a301471129a1fe94",
          "changed": 195,
          "maxChannelDelta": 5
        },
        "w412-dpr1-s2": {
          "v138Size": "392x679",
          "kitSize": "392x679",
          "v138Sha256": "685ac64576988ecefcf1cada1004dd962a4aca9d15a40adc17db7f69f1fb1b81",
          "kitSha256": "6d7436d1429c62c2da032bef000e0c791295e0c72634999770a20fa8f4fec7cb",
          "changed": 442,
          "maxChannelDelta": 5
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "490x585",
          "kitSize": "490x585",
          "v138Sha256": "d7c2b11e9313449d1dc216792075f38eb9ac4fd2d9b6c650b3edfc4d1f6bbf9b",
          "kitSha256": "91b7553f062cd795848e52504b6251aa19eceb1f0ecacab8db57a031066a17c1",
          "changed": 299,
          "maxChannelDelta": 5
        },
        "w412-dpr1.25-s2": {
          "v138Size": "490x849",
          "kitSize": "490x849",
          "v138Sha256": "517f718873fc182a10e504024155f844eb16d2c3e46461ed5132c24ec94ebd75",
          "kitSha256": "c5221662c1a7c0651b55b7330373cd1d91b2f9298954a1972929536e803d9a78",
          "changed": 630,
          "maxChannelDelta": 5
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "588x537",
          "kitSize": "588x537",
          "v138Sha256": "9f45f3de50f97e52ef34e53d8017796c69b0c9eb0538c2f1e312385730c07342",
          "kitSha256": "74871a1d02d2dd7eb5cd8f28346d6d492ae81c49cfab4c9839947e56283e2cda",
          "changed": 187,
          "maxChannelDelta": 5
        },
        "w412-dpr1.5-s1": {
          "v138Size": "588x597",
          "kitSize": "588x597",
          "v138Sha256": "3ecc20db6a61350d55dd17360629bedfea1daecc4a9d99626d3d163e262f5755",
          "kitSha256": "58209197c1f166d0547941af266f6b7e80a0c117234a9922b9ce70e3fd7d86e7",
          "changed": 264,
          "maxChannelDelta": 5
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "588x632",
          "kitSize": "588x632",
          "v138Sha256": "91d3ef469fc8baf2d79f07ef191967a5ac145b6f546ed97caeec73f936d3a131",
          "kitSha256": "f19e1deb4a5b4af4481db0c24ff8f48f114fefd27891638382b63ffc0f155586",
          "changed": 319,
          "maxChannelDelta": 5
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "588x702",
          "kitSize": "588x702",
          "v138Sha256": "5e271cbcbd2b089230cbf65048e0e9f196a5ebdd99fb5d4a6670a3d45130501a",
          "kitSha256": "50b816c8f8105077e7fd76764bd52c37ffe97742e04921c41ab0121a812b3873",
          "changed": 428,
          "maxChannelDelta": 5
        },
        "w412-dpr1.5-s2": {
          "v138Size": "588x1019",
          "kitSize": "588x1019",
          "v138Sha256": "97fac071e3878538cd4c3b885c1cc35a56ddb225b4b374f8c211c4eeeb805800",
          "kitSha256": "6855550f3f48d019c3873a6fb8ede56bc49c5c59d9a611a3045bc45d0370c53e",
          "changed": 895,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s0.8": {
          "v138Size": "784x716",
          "kitSize": "784x716",
          "v138Sha256": "cb7eba30d18299146a28237d2832e7bfc352b53ef1545f805820d955147fc78c",
          "kitSha256": "f3f8c81a8cf412c208f85642a60ba1751d60d46ab6efa4eb9edbb1cb20d60ef4",
          "changed": 291,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s1": {
          "v138Size": "784x796",
          "kitSize": "784x796",
          "v138Sha256": "854782e04bcb3749dd29d0fcba2d52aa7b571c58169429b9c2ba4dd78fa5bd24",
          "kitSha256": "7c761b829a932fc1fa5696e6c11027321017b71828ebc1c73eb1c8723fb68e5f",
          "changed": 440,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s1.15": {
          "v138Size": "784x842",
          "kitSize": "784x842",
          "v138Sha256": "6ff94cc98cbfc2cd43df2e76f23664c54636816713e585afad098a6a645c6281",
          "kitSha256": "cfb13a70c246462019e0166e62b863d52fdf4a0464bbc248b7e3c53d49cb67ac",
          "changed": 548,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s1.3": {
          "v138Size": "784x936",
          "kitSize": "784x936",
          "v138Sha256": "52592fcba2ea8b69b5629a397bc06bb26c19629aeceef4034c99df95de292cf1",
          "kitSha256": "68259d2ba6c8ebe295b19c6e70e9c7bcef6f8fcd6a3381cd2290a6ff53cb0fd7",
          "changed": 712,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s2": {
          "v138Size": "784x1358",
          "kitSize": "784x1358",
          "v138Sha256": "c977fe52dba299dea244a0432351f595fe132d688b457387ec1e7c70b9b7e3e5",
          "kitSha256": "ca4119761c75fc32facffdaf7e2f258c97b08648fd48c8302631e43d5df5477d",
          "changed": 1562,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "396x358",
          "kitSize": "396x358",
          "v138Sha256": "d8b19dab63dd22dc73232b920df613c7f2b8b390ac59b95cdca40a63f001a472",
          "kitSha256": "51ed0b245f7b07e71446c34ce6a57c5c9780b6b28220ad6540d989b3ff460b19",
          "changed": 94,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "396x382",
          "kitSize": "396x382",
          "v138Sha256": "f20b6b8f33b602f100683547f7f5a737dd3ac835166665c584786e71e43b91ff",
          "kitSha256": "8984aa27dbb6423259650c63a34c3e6fa39d2174915f92011a4d677abd09dc69",
          "changed": 152,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "396x421",
          "kitSize": "396x421",
          "v138Sha256": "0b965873bedd68003d8cfb89a47afb11cf5894cd4335da3377d79c9c70c8f519",
          "kitSha256": "645f877ed88949384c1747ff151ab024cf99c90843cbf37dc1ac722610634e15",
          "changed": 187,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "396x468",
          "kitSize": "396x468",
          "v138Sha256": "106e83354d9149cbbcc714211748bddb830ba7fa6f31129b9120462bdd5b7b16",
          "kitSha256": "88a9fceafec6e7d9447e7abcc12fc6f03cada7e456a12512a2f753bf1654e1f2",
          "changed": 195,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "396x679",
          "kitSize": "396x679",
          "v138Sha256": "bf38ef39591b78f96947292a1f22b1234c89d8d22aebcf0f0d27402a580b2144",
          "kitSha256": "05ddd76cd032dcec139c2cfc6ef7ab26ad6aff1c40d40bbbc62f1d82239105c5",
          "changed": 442,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "495x448",
          "kitSize": "495x448",
          "v138Sha256": "9bce51da7534cafe746c2f1c4369e3b9621adc865c7adecc026e35654b35dfb7",
          "kitSha256": "2b082f01a67d6517c17feaa9c641a7944fdcda41b7151841794790d6af8bedef",
          "changed": 152,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "495x478",
          "kitSize": "495x478",
          "v138Sha256": "e0cda9a617e1744a151a5e06c8b838eda937a14055e93f7f5e61049f7a8217c0",
          "kitSha256": "4f5cc64fb5ebf86195d720daea02524315df7f3f05878c95fda18f1c2a5de681",
          "changed": 192,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "495x526",
          "kitSize": "495x526",
          "v138Sha256": "461c7d16f0c593073e4ffdd802dc6dfdd71cc93501eb3bae7217ffc769fe78fa",
          "kitSha256": "fa5398cdf4fb2007418bc9c920316ddc6a3db01507b957590b4a7b0f3dbd4d82",
          "changed": 233,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "495x585",
          "kitSize": "495x585",
          "v138Sha256": "14ef14607fca23c964bb7f2cc799409025c8e85b7dcedb9b07fa856611399871",
          "kitSha256": "c9c7b0f320f29da15250040f4e700a7e13d5e640feb43f00f901c02a83b87941",
          "changed": 299,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "495x849",
          "kitSize": "495x849",
          "v138Sha256": "8a6e91b5122702ca7e880afe91dad680ee19e992e9cdcf0233eece8538f09046",
          "kitSha256": "b6816068ec25874043ca614637f02f5a22d7288bfed027ea648d58a7245d6901",
          "changed": 630,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "594x537",
          "kitSize": "594x537",
          "v138Sha256": "9920bd8cfb2ac750efe6166f471a9d665f5e89742c5fe510874748c3ac49f44a",
          "kitSha256": "c5fac1e7b107b4a84935e9b687e634bcc6a17a8ccb6f2fda683e2157a8026542",
          "changed": 187,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "594x573",
          "kitSize": "594x573",
          "v138Sha256": "bb2a55148e5d4c06fac31763c9c5b0b734d20c0d95ae937c8295120661591e26",
          "kitSha256": "422771ae7e1c04ae58e0290fd0cf8841aea11ac9322b5cd00d9c6a0588a63287",
          "changed": 264,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "594x632",
          "kitSize": "594x632",
          "v138Sha256": "76cb685dc084cae44075b029914f069d2fb55799431291e67f87b16bd4be138e",
          "kitSha256": "d2ec376cf07212fab32638cbcf551afb57aefed6228def121412af34f2da080b",
          "changed": 319,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "594x702",
          "kitSize": "594x702",
          "v138Sha256": "26085d62e66550f69f298536f9d6223438e7946ac5071dcdc1525c62c06c10d6",
          "kitSha256": "42963278810cc6cba6b980729ab8cb743f51a2ce3185ff4a8175ec4fc844df87",
          "changed": 428,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "594x1019",
          "kitSize": "594x1019",
          "v138Sha256": "396f2b364c44c3daae468794db1feed32c0ddf9a6a343e68b79fd301c1b142b5",
          "kitSha256": "a59b3c55e5c91f1e7e94f42c41c9bed557291d62fd1ade91a88ada1e69276b8f",
          "changed": 895,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "792x716",
          "kitSize": "792x716",
          "v138Sha256": "0f897a3aefc530aadcea0096eed4057692bfe478a5d1b28b8e560587035ff516",
          "kitSha256": "12ab704016925796e788ae56323973e3fe9a1f364b6bcbf62c5cf621e9aba8de",
          "changed": 291,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "792x764",
          "kitSize": "792x764",
          "v138Sha256": "67ed3c57509f8906d41e6fbc55e95067419be20997ab9123355a77eef8399ea4",
          "kitSha256": "07e9fc2a2bf39046748dcf3124e0f792e98319f507e8adea1117e9e3117ce920",
          "changed": 440,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "792x842",
          "kitSize": "792x842",
          "v138Sha256": "2ba2551b41187e0c2858aca1e9c4c7071b9210805a303ab63377b32fe1177990",
          "kitSha256": "d285d0297e50049c5b69f64003addb83bd7a6f795b344c1745a4dadcaccd1e72",
          "changed": 548,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "792x936",
          "kitSize": "792x936",
          "v138Sha256": "6050b66a8df20e817f979512a381d8c32455337410b42a5324fb0f102dc6a1fa",
          "kitSha256": "d614f526831c5b2aab30e91516b9bac487b3d58bc8989005887c920722aa8c34",
          "changed": 712,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "792x1358",
          "kitSize": "792x1358",
          "v138Sha256": "45a89f4e8c6c5017ccea89e90d06bfbe4cf4361f22196072b4817b5c209d56cc",
          "kitSha256": "548152d2250b8dde92e1103c405038f0c93fa33505fa1f75ed7f58040198bf66",
          "changed": 1562,
          "maxChannelDelta": 5
        }
      }
    },
    {
      "id": "a42-partial-a246-crop-pixel",
      "ruling": "Analyst A42 / D-048: outflow decimals use 77% mix (#b9575c, 4.58:1) instead of v1.38 75% (#b4555a, 4.39:1) to clear 4.5:1 text contrast; A246(3)",
      "cause": "J3Money outflow decimals use Analyst A42's 77% mix instead of v1.38's 75% mix to meet WCAG AA 4.5:1 contrast. A169(1)/A15: one pixel in the crop margin's last column, outside the component; not traced: 1 px in each capture.",
      "removalTrigger": "permanent",
      "state": "partial",
      "pixels": {
        "w1024-dpr1.25-s1": {
          "v138Size": "935x254",
          "kitSize": "935x254",
          "v138Sha256": "54640b49213764115a0ec1db8d2200c14a369b64508124ad8fedfa04c756a831",
          "kitSha256": "d9febe36d6659a1c49446d58926d4caea9a896f46d0ab85e6077ee65bf149189",
          "changed": 193,
          "maxChannelDelta": 12
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "935x310",
          "kitSize": "935x310",
          "v138Sha256": "c398e0e25e5aef43a536df624e597644ee01f38230847500b8d125ddfb0d4b75",
          "kitSha256": "e621956992f515110f4a6acc9e5c16b2fd0a44d8963cc8763f7ceb271074c817",
          "changed": 300,
          "maxChannelDelta": 12
        },
        "w412-dpr1.25-s1": {
          "v138Size": "490x498",
          "kitSize": "490x498",
          "v138Sha256": "a9918fd374ae0d6d69c833d0b8d45bb2f93319e178398b4a8c6382fa9703f153",
          "kitSha256": "865c188eb03c3bd8ceb63c38f013040e21c137019b66d6c2e1a2ebbfec371a0f",
          "changed": 193,
          "maxChannelDelta": 5
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "490x526",
          "kitSize": "490x526",
          "v138Sha256": "03ab68f1d71c6ae4426d2a37aeff2a2cba78b23ca715940e9c4316c8b0219ff4",
          "kitSha256": "e9668646f45f74470d198e65298d7e45970c998411629b7fa1009a659d7e416d",
          "changed": 234,
          "maxChannelDelta": 9
        }
      }
    },
    {
      "id": "a246-partial-crop-pixel-s0-8",
      "ruling": "Analyst A42 / D-048; A246(3); A54.2: same bytes in hosted runs 51514820595 and 51514820582",
      "cause": "A42 decimals colour: 152 px, step at most 5. A169(1)/A15: one pixel in the crop margin's last column, outside the component; not traced: 1 px.",
      "removalTrigger": "permanent",
      "state": "partial",
      "pixels": {
        "w1024-dpr1.25-s0.8": {
          "v138Size": "935x221",
          "kitSize": "935x221",
          "v138Sha256": "704ded7e8a06e7c2a033045145202d4ed8231bb880e2d8b8d78d753845b40e0f",
          "kitSha256": "7a8e600675b3af2946ceb49a32d607f1775f2a30180a28a1e0744e96c7590355",
          "changed": 153,
          "maxChannelDelta": 12
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "490x448",
          "kitSize": "490x448",
          "v138Sha256": "30cf638c1384636e1438612bd07d16a879cf490a5f30bf4eb1a0520183a24c4b",
          "kitSha256": "378af1a335f0516b0baacb19e2956c15e5b9ed502f1fecacd5074a72c70ced25",
          "changed": 153,
          "maxChannelDelta": 9
        }
      }
    },
    {
      "id": "a42-unmatched-pixels",
      "ruling": "Analyst A42 / D-048: outflow decimals use 77% mix (#b9575c, 4.58:1) instead of v1.38 75% (#b4555a, 4.39:1) to clear 4.5:1 text contrast",
      "cause": "J3Money outflow decimals use Analyst A42's 77% mix instead of v1.38's 75% mix to meet WCAG AA 4.5:1 contrast.",
      "removalTrigger": "permanent",
      "state": "unmatched",
      "pixels": {
        "w1440-dpr1-s0.8": {
          "v138Size": "768x177",
          "kitSize": "768x177",
          "v138Sha256": "bcc95125054a417dbb8821c80ce39335464c543883aace5402de9ae43e6ab763",
          "kitSha256": "df429e615cde41085d49a3299329059386e20e18bd7bb49aa6da750bc3f0eb9d",
          "changed": 62,
          "maxChannelDelta": 5
        },
        "w1440-dpr1-s1": {
          "v138Size": "768x203",
          "kitSize": "768x203",
          "v138Sha256": "25e410a1a50806f83f43235c841c58689f822a3a3c5693ccbe4da0e4916021b2",
          "kitSha256": "3b11208546529b285d5e95997522e694d61f352d6cc9eaa9907347d5d836ac95",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "768x213",
          "kitSize": "768x213",
          "v138Sha256": "36d66cd15941a3e974439905ccece7a9dd614e9bf3e43a453deea8f67fddf255",
          "kitSha256": "9b6348c9430cf8f6f95ef572a8b2f6973d25aa74ff5b08d1561cd716aace9584",
          "changed": 107,
          "maxChannelDelta": 5
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "768x248",
          "kitSize": "768x248",
          "v138Sha256": "f31db1a3f9a9a176870c221e6fd85b71a9a5ce7d8be73e16f5b5948f8025b587",
          "kitSha256": "10afbb93cb8659162a70f519469d261f72763293c321beebe489ecbabacd3556",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "960x221",
          "kitSize": "960x221",
          "v138Sha256": "2e53a1c4c2b5be2535f483faa720f67970a4df7c0e7804103f26f6024fd032fb",
          "kitSha256": "4ddf0a0fc006a869737f65818409878bb1959fe7727ea3154d75e59c108aa140",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.25-s1": {
          "v138Size": "960x254",
          "kitSize": "960x254",
          "v138Sha256": "e295b0daa88e1f1d37b1a9ef37ebb4d2828efd2ff8eff742441bc6dca96b35ee",
          "kitSha256": "a08f17d6c1cb0a4778925a6d79d82f36f18df0372b06d0ed22d3b69c8ffb5995",
          "changed": 117,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "960x266",
          "kitSize": "960x266",
          "v138Sha256": "3dc369a8d9d268073fa1ed34da76f693e03642cdd84d07f5adafbce23713028e",
          "kitSha256": "e5db33387d210138c0b55228015b01a7a02ccd9cd7b6f6a0b207d2d0168a5d0e",
          "changed": 129,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "960x310",
          "kitSize": "960x310",
          "v138Sha256": "f2f3d43ba3b85699115c90749e78fccf79acf6af0e81b2ee30c64ff39d5fd01c",
          "kitSha256": "a1b6a3178cf55ee7bbd7ca90f6b23e091eccf1f8072843a1e47bd9245bdfcd5c",
          "changed": 188,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "1152x266",
          "kitSize": "1152x266",
          "v138Sha256": "3a1f55055025345bbfbe47da1fc3d3fa5886ecd7c27286e21a73fc085e41c3c1",
          "kitSha256": "635841a637e81da9664433afa420efc296875581020c5ed6c9fda61fb467ad8a",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.5-s1": {
          "v138Size": "1152x305",
          "kitSize": "1152x305",
          "v138Sha256": "dd0cdf24d0a3c52d65e97d1d31f714acc976b270633b614519e27204e367a9e5",
          "kitSha256": "8d0af9025b19c4a1bad336a8cbf4573ba902060e91c206b5998cd4be450382d3",
          "changed": 169,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "1152x320",
          "kitSize": "1152x320",
          "v138Sha256": "d2f426b62f00e68680575bc09251e032a88ecef6cd2f70cd3f78abb20afde34c",
          "kitSha256": "98fa34241243debe5b66acf0c1e42091bcab799e103a2ceb1938d26bb8e07d55",
          "changed": 204,
          "maxChannelDelta": 5
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "1152x372",
          "kitSize": "1152x372",
          "v138Sha256": "61b0253a4a232853bdd3e2be4cb68fc48f2993b4cb7d79fa7d1645edab973d98",
          "kitSha256": "44094bab3021b4e08cbeae6479672c52eafe2da8b2de107c05c30897f56a8b13",
          "changed": 244,
          "maxChannelDelta": 5
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "1536x354",
          "kitSize": "1536x354",
          "v138Sha256": "8a904d2ebebe652686d97826a758ddcaecb7f4233a9f410eba291f3bc1f52a91",
          "kitSha256": "eb6015889ba4afea69dc3399eeb70067c1c5ed36517b5d10ab5a261a0d01b147",
          "changed": 172,
          "maxChannelDelta": 5
        },
        "w1440-dpr2-s1": {
          "v138Size": "1536x406",
          "kitSize": "1536x406",
          "v138Sha256": "b00b2b1ca5a9bd400ad8bf0191a23794857597c6781c9307e5fb3d9c2d07b6de",
          "kitSha256": "3f5096085905661eb8a93b7bf4a028cfae18f273bc0a0c52ded64c4a4472e154",
          "changed": 250,
          "maxChannelDelta": 5
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "1536x426",
          "kitSize": "1536x426",
          "v138Sha256": "38260969dfa282d2b587d8d889d695db4fb6c9d22e1a28e5e122955d408d944c",
          "kitSha256": "d194e285d4bf0f15c1173b8ab898702a38814cbee918062fd9d9a24cd1046fe0",
          "changed": 330,
          "maxChannelDelta": 5
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "1536x496",
          "kitSize": "1536x496",
          "v138Sha256": "959596df7b2f9aed3a7bb32feb8efd5575c944836307fe6cb51e7c3d995e097a",
          "kitSha256": "1f1df3dcebecbdfb629ea38ec0c4f109160187983750b4374d58ba7a247c029a",
          "changed": 433,
          "maxChannelDelta": 5
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "768x177",
          "kitSize": "768x177",
          "v138Sha256": "bcc95125054a417dbb8821c80ce39335464c543883aace5402de9ae43e6ab763",
          "kitSha256": "df429e615cde41085d49a3299329059386e20e18bd7bb49aa6da750bc3f0eb9d",
          "changed": 62,
          "maxChannelDelta": 5
        },
        "w1280-dpr1-s1": {
          "v138Size": "768x203",
          "kitSize": "768x203",
          "v138Sha256": "25e410a1a50806f83f43235c841c58689f822a3a3c5693ccbe4da0e4916021b2",
          "kitSha256": "3b11208546529b285d5e95997522e694d61f352d6cc9eaa9907347d5d836ac95",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "768x213",
          "kitSize": "768x213",
          "v138Sha256": "36d66cd15941a3e974439905ccece7a9dd614e9bf3e43a453deea8f67fddf255",
          "kitSha256": "9b6348c9430cf8f6f95ef572a8b2f6973d25aa74ff5b08d1561cd716aace9584",
          "changed": 107,
          "maxChannelDelta": 5
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "768x248",
          "kitSize": "768x248",
          "v138Sha256": "f31db1a3f9a9a176870c221e6fd85b71a9a5ce7d8be73e16f5b5948f8025b587",
          "kitSha256": "10afbb93cb8659162a70f519469d261f72763293c321beebe489ecbabacd3556",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "960x221",
          "kitSize": "960x221",
          "v138Sha256": "2e53a1c4c2b5be2535f483faa720f67970a4df7c0e7804103f26f6024fd032fb",
          "kitSha256": "4ddf0a0fc006a869737f65818409878bb1959fe7727ea3154d75e59c108aa140",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.25-s1": {
          "v138Size": "960x254",
          "kitSize": "960x254",
          "v138Sha256": "e295b0daa88e1f1d37b1a9ef37ebb4d2828efd2ff8eff742441bc6dca96b35ee",
          "kitSha256": "a08f17d6c1cb0a4778925a6d79d82f36f18df0372b06d0ed22d3b69c8ffb5995",
          "changed": 117,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "960x266",
          "kitSize": "960x266",
          "v138Sha256": "3dc369a8d9d268073fa1ed34da76f693e03642cdd84d07f5adafbce23713028e",
          "kitSha256": "e5db33387d210138c0b55228015b01a7a02ccd9cd7b6f6a0b207d2d0168a5d0e",
          "changed": 129,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "960x310",
          "kitSize": "960x310",
          "v138Sha256": "f2f3d43ba3b85699115c90749e78fccf79acf6af0e81b2ee30c64ff39d5fd01c",
          "kitSha256": "a1b6a3178cf55ee7bbd7ca90f6b23e091eccf1f8072843a1e47bd9245bdfcd5c",
          "changed": 188,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "1152x266",
          "kitSize": "1152x266",
          "v138Sha256": "3a1f55055025345bbfbe47da1fc3d3fa5886ecd7c27286e21a73fc085e41c3c1",
          "kitSha256": "635841a637e81da9664433afa420efc296875581020c5ed6c9fda61fb467ad8a",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.5-s1": {
          "v138Size": "1152x305",
          "kitSize": "1152x305",
          "v138Sha256": "dd0cdf24d0a3c52d65e97d1d31f714acc976b270633b614519e27204e367a9e5",
          "kitSha256": "8d0af9025b19c4a1bad336a8cbf4573ba902060e91c206b5998cd4be450382d3",
          "changed": 169,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "1152x320",
          "kitSize": "1152x320",
          "v138Sha256": "d2f426b62f00e68680575bc09251e032a88ecef6cd2f70cd3f78abb20afde34c",
          "kitSha256": "98fa34241243debe5b66acf0c1e42091bcab799e103a2ceb1938d26bb8e07d55",
          "changed": 204,
          "maxChannelDelta": 5
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "1152x372",
          "kitSize": "1152x372",
          "v138Sha256": "61b0253a4a232853bdd3e2be4cb68fc48f2993b4cb7d79fa7d1645edab973d98",
          "kitSha256": "44094bab3021b4e08cbeae6479672c52eafe2da8b2de107c05c30897f56a8b13",
          "changed": 244,
          "maxChannelDelta": 5
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "1536x354",
          "kitSize": "1536x354",
          "v138Sha256": "8a904d2ebebe652686d97826a758ddcaecb7f4233a9f410eba291f3bc1f52a91",
          "kitSha256": "eb6015889ba4afea69dc3399eeb70067c1c5ed36517b5d10ab5a261a0d01b147",
          "changed": 172,
          "maxChannelDelta": 5
        },
        "w1280-dpr2-s1": {
          "v138Size": "1536x406",
          "kitSize": "1536x406",
          "v138Sha256": "b00b2b1ca5a9bd400ad8bf0191a23794857597c6781c9307e5fb3d9c2d07b6de",
          "kitSha256": "3f5096085905661eb8a93b7bf4a028cfae18f273bc0a0c52ded64c4a4472e154",
          "changed": 250,
          "maxChannelDelta": 5
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "1536x426",
          "kitSize": "1536x426",
          "v138Sha256": "38260969dfa282d2b587d8d889d695db4fb6c9d22e1a28e5e122955d408d944c",
          "kitSha256": "d194e285d4bf0f15c1173b8ab898702a38814cbee918062fd9d9a24cd1046fe0",
          "changed": 330,
          "maxChannelDelta": 5
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "1536x496",
          "kitSize": "1536x496",
          "v138Sha256": "959596df7b2f9aed3a7bb32feb8efd5575c944836307fe6cb51e7c3d995e097a",
          "kitSha256": "1f1df3dcebecbdfb629ea38ec0c4f109160187983750b4374d58ba7a247c029a",
          "changed": 433,
          "maxChannelDelta": 5
        },
        "w1024-dpr1-s0.8": {
          "v138Size": "748x177",
          "kitSize": "748x177",
          "v138Sha256": "268ca65d9070c75b9f83210f961c89f605a552a5685f290a48e8514623320f3b",
          "kitSha256": "e56567b9af8d8b808a36555ff3df954d84eb5dff6802e9ff786876e56c5ee914",
          "changed": 62,
          "maxChannelDelta": 5
        },
        "w1024-dpr1-s1": {
          "v138Size": "748x203",
          "kitSize": "748x203",
          "v138Sha256": "4ca074e996cd0e4aab4f5ccc2bed5a7b9dbd389a166caa972725f15708d9fde1",
          "kitSha256": "f0fe9c64d5f49a6e6f3ab447ffa49093043d2b679e498533c09889409fee56d5",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "748x233",
          "kitSize": "748x233",
          "v138Sha256": "16da575725272ae8f7fe2a3825a2ca97c1e0443c2ebe3f3fb4e442943f792cb5",
          "kitSha256": "64aba8820b3a457b7306886caee5aba1911405ad7a93aa34b2818607e65818d5",
          "changed": 107,
          "maxChannelDelta": 5
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "748x248",
          "kitSize": "748x248",
          "v138Sha256": "c4eff08bc8bcd4418c053b801aef43812690dedef4631b4d1580f93dc43fcdbb",
          "kitSha256": "55429f6a5dc3ca892d65c36d866448165278b6325ae9d1ebb2ac5135536f1c1d",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "935x310",
          "kitSize": "935x310",
          "v138Sha256": "296dd78365be7a2cf4bbb7f7fbe45ca0fc75197b39b143223cbdd1615af2197e",
          "kitSha256": "7b127347488c077d036b58adc43624851f3eb5a62e00c2eedd2656ebec32b6ce",
          "changed": 188,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "1122x266",
          "kitSize": "1122x266",
          "v138Sha256": "ab829e656c42442c4b47539633284c636be10e76bbcf9b56cd422ec83464fb3d",
          "kitSha256": "c659f3797e73475562ad38f5d5f5d268096afaebe02d183118e548244ebda75d",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.5-s1": {
          "v138Size": "1122x305",
          "kitSize": "1122x305",
          "v138Sha256": "7c8762162e28355da212ad394e4ef75d317f5d64ce3885b849e96be7a0e01bbb",
          "kitSha256": "d91f7072376409f9ba10417c17b0125a3b1b8d51eff84c70728b6b80342deff2",
          "changed": 169,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "1122x350",
          "kitSize": "1122x350",
          "v138Sha256": "edbb7c84ec16069e93776debd33f1cf4f37dd2b974fbd23b533ac6ed61c1bc69",
          "kitSha256": "7ac9d39cb50e7026bbafe4f03fb91a839d9356d007049e3a9087e54b49072f05",
          "changed": 204,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "1122x372",
          "kitSize": "1122x372",
          "v138Sha256": "98a6227e7c3e101177fe2cf5dd28eb5b9e5fc58d40c4e7b8d47fb11e4522ca53",
          "kitSha256": "bb541897e8d08deb0e2deec33a7ddd9e9ae0a38bd494dc4e872309d28df3c723",
          "changed": 244,
          "maxChannelDelta": 5
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "1496x354",
          "kitSize": "1496x354",
          "v138Sha256": "df65f33bf8cf018a40eb4600dd114576ec6cc43fedb27fe0bfe4877465de3ee4",
          "kitSha256": "498f772bb6ddee28cbf86ef60af044cf469d3b94312662bafe9a126e9b3883eb",
          "changed": 172,
          "maxChannelDelta": 5
        },
        "w1024-dpr2-s1": {
          "v138Size": "1496x406",
          "kitSize": "1496x406",
          "v138Sha256": "a2774cc92f3282e127bb5e36ac0362c00335614e035b40cc71fb220a91783fe6",
          "kitSha256": "1701e75b72d11189a00b743351b768e75912f6708af0f649cc4d9e033c9c1673",
          "changed": 250,
          "maxChannelDelta": 5
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "1496x466",
          "kitSize": "1496x466",
          "v138Sha256": "b84261b85c2a1151150f1551ff58fe782051e7cab5c96ebd2c5e6050f6a51598",
          "kitSha256": "8b824d1cbcbd5fff425637053fcb5eec34baae1178526ae1ac1a150aafaf06e3",
          "changed": 330,
          "maxChannelDelta": 5
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "1496x496",
          "kitSize": "1496x496",
          "v138Sha256": "bc1242146fe7a9ccd250b48ee3635e1b7994d9f3d82df3aa26e4baf3b6eb20b0",
          "kitSha256": "d1848f371b0790cf70378bd4ed14e61015805473fe49fc2f90166183c6c76b43",
          "changed": 433,
          "maxChannelDelta": 5
        },
        "w412-dpr1-s0.8": {
          "v138Size": "392x358",
          "kitSize": "392x358",
          "v138Sha256": "3227b05ed59be189dfd355870e3826a879198e11b17b99422ad172632962a791",
          "kitSha256": "623124fc471c0ecc954b757a7cc88b5e28ded7010fd9ab1a29003d385d37c5e3",
          "changed": 62,
          "maxChannelDelta": 5
        },
        "w412-dpr1-s1": {
          "v138Size": "392x382",
          "kitSize": "392x382",
          "v138Sha256": "0de20d489680ed16de0aaa3c0cc19781d6d06695ecf27ece23f9c8ff03f1730e",
          "kitSha256": "29518cf4f48bd585899b38ed13642beae25860aedd5f6bbd5f7a7c3c3358d59f",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w412-dpr1-s1.15": {
          "v138Size": "392x403",
          "kitSize": "392x403",
          "v138Sha256": "3fa5b8c75d5f1dc2957dd10ea508e4a6541703faa8dd3daf2b3c4463a2e64160",
          "kitSha256": "483aea34c79d057771f843a1fadea322f32644c215652cc44b1dbf51f8cbbcf4",
          "changed": 107,
          "maxChannelDelta": 5
        },
        "w412-dpr1-s1.3": {
          "v138Size": "392x468",
          "kitSize": "392x468",
          "v138Sha256": "8416a080e19de26b543f0f9749d44555250cda5afc9891aa934f5a22ca9c6c73",
          "kitSha256": "c5092ab9c3c24ad9bf954c66538a1438b44bbcdea06a52a196bea174605d3b31",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w412-dpr1-s2": {
          "v138Size": "392x679",
          "kitSize": "392x679",
          "v138Sha256": "18171975020c0e15030b1d7553b68a4694022a109accd64209c8f5329fbcf28e",
          "kitSha256": "b179c9c47674e83b7038ef4f4f8640fee055600cacd2f9c878176afaba5ad31f",
          "changed": 254,
          "maxChannelDelta": 5
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "490x585",
          "kitSize": "490x585",
          "v138Sha256": "3cedac362f79c50ccbfa2e1b79bf03cf16bc7e43c12b4a788dfad3468044440f",
          "kitSha256": "ff804ef41e0a9a2c12700781e066f48964a5b74587407d6618e00a3a78269a69",
          "changed": 188,
          "maxChannelDelta": 5
        },
        "w412-dpr1.25-s2": {
          "v138Size": "490x849",
          "kitSize": "490x849",
          "v138Sha256": "8587cd82d41a85ed293eb3567d906af5ec9d88086377c7bf3526eaf648003bf1",
          "kitSha256": "d098ec4ac71f90781b8a3e8348df2a6a179733a6fcc1716ed3c3485d1275ac2a",
          "changed": 377,
          "maxChannelDelta": 5
        },
        "w412-dpr1.5-s1": {
          "v138Size": "588x573",
          "kitSize": "588x573",
          "v138Sha256": "c5165715f599478249ba776af9b0efdcbf08818ff51a23d1a4979aa26dbacb16",
          "kitSha256": "41f20794d7b060ffa988f9bc3728e882b5f0dc6d81caf71bea2e82c1f727e2b0",
          "changed": 169,
          "maxChannelDelta": 5
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "588x605",
          "kitSize": "588x605",
          "v138Sha256": "6bc01220a3220dc92ece57389950aacde8b21b641260d86d782f82151fb5ae45",
          "kitSha256": "7dff848d430d64dc7f87f0395ba0736d29cc7da08f4a1cff64bd6e639d3037e0",
          "changed": 204,
          "maxChannelDelta": 5
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "588x702",
          "kitSize": "588x702",
          "v138Sha256": "7c0963b80890c7fd8725c815809a8b9346d7ac56e0886f33c6e5bd86c048927e",
          "kitSha256": "dd3afde11590cd91945d6b238f395047edd766e532821918aff70c0fd567cf6e",
          "changed": 244,
          "maxChannelDelta": 5
        },
        "w412-dpr1.5-s2": {
          "v138Size": "588x1019",
          "kitSize": "588x1019",
          "v138Sha256": "04968fe7831158367ce6483797d2041f5152e1d69a2f150dfcb5f39b2ecd0c65",
          "kitSha256": "8ce26d28baf9dc4b2a21b57970f5e4bc386dd7e69504eaf6d31ffa48e5973cbe",
          "changed": 516,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s0.8": {
          "v138Size": "784x716",
          "kitSize": "784x716",
          "v138Sha256": "c97c5c7fe379f23f50040c0e52dd1ea250e53fd64563dbed08e6e5a2a0e0cab1",
          "kitSha256": "debd92c7c98816485b0951519fc51c7c4bd6d8919b719312651dcfe94eda828c",
          "changed": 172,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s1": {
          "v138Size": "784x764",
          "kitSize": "784x764",
          "v138Sha256": "c89539a98048bc0d7a8d0d561f27ff036c3a898bf8a6075e2531bd504b6b1efa",
          "kitSha256": "fe95f2bf9d76ca3e598f5ea150c1ee1cabcb6291b6dffacd3f46af81d555e2ff",
          "changed": 250,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s1.15": {
          "v138Size": "784x806",
          "kitSize": "784x806",
          "v138Sha256": "a0f24e3224b9a8a9d2ed012692267503a6f1201b02d72841df2aa4bc0c046a9d",
          "kitSha256": "951b8f095e5c0c29f76ab9283718f095d755e653a740aef01993902962c33d1b",
          "changed": 330,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s1.3": {
          "v138Size": "784x936",
          "kitSize": "784x936",
          "v138Sha256": "ca3af25b803e7ffbc8de22d16f0911af2262c6db02115dbc1d3b824582b32d1b",
          "kitSha256": "6748f01701087594560e21c1128819c2e8c6deb582ac63eb830c5731302d8dee",
          "changed": 433,
          "maxChannelDelta": 5
        },
        "w412-dpr2-s2": {
          "v138Size": "784x1358",
          "kitSize": "784x1358",
          "v138Sha256": "8dc370e58917c4e9a8d3a1126a3484811bd0a4429710ff10390e52846f1291ab",
          "kitSha256": "ad2d41b3ec2861bc7527be80f7c3906e9ab90732d5d9574cfb656615aead644f",
          "changed": 959,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "396x358",
          "kitSize": "396x358",
          "v138Sha256": "d37e6ee970ba7178019c81fa5f0deb0577de545514233d74368337937387082f",
          "kitSha256": "3bb6b93a04b98489305e2f470ab597ea25f73a4a94720e7d98d9f2ff46a10fd2",
          "changed": 62,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "396x382",
          "kitSize": "396x382",
          "v138Sha256": "0af798c744907ee2eb4d72f3b567a6a7b614ac985c21b512eae669f396b0d477",
          "kitSha256": "6257ee196794e98f041d727c7b5b115cdeaa87d9eaf7a65c5baf039168cbb8b5",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "396x403",
          "kitSize": "396x403",
          "v138Sha256": "754d9844a2639f4fc3d7ef753988bae6297d04582d2cf8feb04a4bee0c1d8b59",
          "kitSha256": "48ac2be4d18d7e0378a20c3a58071049e2bbdd59f80f42a834295d605e489ce7",
          "changed": 107,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "396x468",
          "kitSize": "396x468",
          "v138Sha256": "9a9a85fb4deebc00784a485a099342d53dec9f59593f3d766fd4b12f3c8dc7c4",
          "kitSha256": "1234bef7bf99ea2f661f346f6e587b56fcd876aa33fe5fdc268eca3ec7b0b067",
          "changed": 108,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "396x679",
          "kitSize": "396x679",
          "v138Sha256": "c71b74c8b098bd8f732ddc61b225cb89ed858e07fea306e52f29b24eb752f215",
          "kitSha256": "206a7275bf23120029e545200b29612d0655a980d322fa27d3da67c414785362",
          "changed": 254,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "495x448",
          "kitSize": "495x448",
          "v138Sha256": "01776d3499dc1c4d2a2a836b9bba2811337b033770b3007435bd2b4efa4e12c8",
          "kitSha256": "4afb4c5acb7264f8a87f4b18b497112d9bfb4d98f99501513a46903f4cf79f8f",
          "changed": 88,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "495x478",
          "kitSize": "495x478",
          "v138Sha256": "2accbb011e3626119755e44a7b38f8e701978dcc9046b04a23c6164d9f9a7f22",
          "kitSha256": "7328ee0a0ee2fcd25fd2f821f9d778a7943ba94dcd01422891ae6664d5b49acf",
          "changed": 117,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "495x504",
          "kitSize": "495x504",
          "v138Sha256": "3cc0be234106d4da5d2c9c0dbcb1c2c333a952d689fa424eaa1411f4dd14b338",
          "kitSha256": "a7763f2b02e8658bf589dd7785f4a1629cc44a1d73c2f7b2ded8ed70b06268e2",
          "changed": 129,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "495x585",
          "kitSize": "495x585",
          "v138Sha256": "d5578e39d9a7275e78d427685f189a6ea0e900084e4536166b4f2737144e3258",
          "kitSha256": "772b88ad43c820cd8592c0fcf2b99173b85ce513897d127dd63c2ec5a0b633a8",
          "changed": 188,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "495x849",
          "kitSize": "495x849",
          "v138Sha256": "3cba8185c56adf44de675166cadcdbe770ea91d9e3206d125d870a97967fe756",
          "kitSha256": "314b01d19c02c5b9ab534653448633fef1c5ff4703756a413ca8c4e16189cd3d",
          "changed": 377,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "594x573",
          "kitSize": "594x573",
          "v138Sha256": "731fc621da0b557767aa708667f02ce59c5d04e44e8742f4aa5156ba7b45773d",
          "kitSha256": "5ea13d0b012b9be314137dade7b7a9f2803668f5d5440f77a0c0e7bb5068f36d",
          "changed": 169,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "594x605",
          "kitSize": "594x605",
          "v138Sha256": "88f19deeb2e90ad1f27b0709599e58019a82258280e6e340ff7833ec68f2d924",
          "kitSha256": "c92c7372088443dc914b8cc1d5a047aed31016969fa4e5723486f4dbb3461217",
          "changed": 204,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "594x702",
          "kitSize": "594x702",
          "v138Sha256": "9f90a94cbe1219652e0391275b57f0836f54ca55ea49a624c7902ee01b374dc1",
          "kitSha256": "6f6911f5e792eeef68b0ce45e2a7a0933513926589ad253e5ca983fe5f77e83f",
          "changed": 244,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "594x1019",
          "kitSize": "594x1019",
          "v138Sha256": "1c4c6ce2cfe3c139bac097832c19ba33ed6b6e8e0024453cd75dbe266815f1e9",
          "kitSha256": "9995b0a6c3afa93325c3b197aa8e6608a72615229fa1486b45b99f90c3847a09",
          "changed": 516,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "792x716",
          "kitSize": "792x716",
          "v138Sha256": "15ee312066e19bde05b81fd265a9261b703ff31c95ea20ee2a6409b93e387106",
          "kitSha256": "5b39f3464594bff450be8c9c6dd4ea7802c92f614e95d5b394a5aa4e9cfe4991",
          "changed": 172,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "792x764",
          "kitSize": "792x764",
          "v138Sha256": "8df4aa8c6f76aa82d542a551006df6be1585947eea7b3b9e1ff140348824dcf5",
          "kitSha256": "4d638b57b90516551eb581235ce3e5580ad7f62930a3a36ac3abed323b74a401",
          "changed": 250,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "792x806",
          "kitSize": "792x806",
          "v138Sha256": "e07be80fce7cc2b8a150208ee02213f2033bc6a807bc88ec244b8fd1411fab10",
          "kitSha256": "f37a65c2db8627c259455146a18625a9f81a1cd275615db4619f0b4aacf07cd1",
          "changed": 330,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "792x936",
          "kitSize": "792x936",
          "v138Sha256": "812287d22122e76dc9c846bb5f6f5ebbae0e582d13788a8dd92b699a60dae423",
          "kitSha256": "3c9b9a3ac1eb395eaeafcd486114f98f1538fe6422f5e8e8552847287a9b3d14",
          "changed": 433,
          "maxChannelDelta": 5
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "792x1358",
          "kitSize": "792x1358",
          "v138Sha256": "cbf0a8980c6a3914f9f45ecb11de185e682d87378a2edff32c93b642c3ac3a88",
          "kitSha256": "368c2be2e36744f0c4d78ebad330bfbf9c092c059f8dcb2e7ee6dea7e9d6cef2",
          "changed": 959,
          "maxChannelDelta": 5
        }
      }
    },
    {
      "id": "a42-unmatched-a246-crop-pixel",
      "ruling": "Analyst A42 / D-048: outflow decimals use 77% mix (#b9575c, 4.58:1) instead of v1.38 75% (#b4555a, 4.39:1) to clear 4.5:1 text contrast; A246(3)",
      "cause": "J3Money outflow decimals use Analyst A42's 77% mix instead of v1.38's 75% mix to meet WCAG AA 4.5:1 contrast. A169(1)/A15: one pixel in the crop margin's last column, outside the component; not traced: 1 px in each capture.",
      "removalTrigger": "permanent",
      "state": "unmatched",
      "pixels": {
        "w1024-dpr1.25-s1": {
          "v138Size": "935x254",
          "kitSize": "935x254",
          "v138Sha256": "74df8d0b76d541d0d5a52ff116daa1eb4d38aed577ee834ce921f8470f6b4ae1",
          "kitSha256": "5acf9e6ce648587d896e8cb65393847a84eb537dc9a9da96567063899becd904",
          "changed": 118,
          "maxChannelDelta": 5
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "935x291",
          "kitSize": "935x291",
          "v138Sha256": "30d1639a120f287f6997c8608dd13a396ab099e5fa2a523d9f7d9179d1a9e118",
          "kitSha256": "cd73bba7dbe07d64d062b0305a6c7d0bf01b8609b10acbd565beb18b7c0068c6",
          "changed": 130,
          "maxChannelDelta": 12
        },
        "w412-dpr1.25-s1": {
          "v138Size": "490x478",
          "kitSize": "490x478",
          "v138Sha256": "8816066726b8abca7d504c0e0532907136acb96654adff6ff210fb1d015a2fc9",
          "kitSha256": "01d4eaa06063543080892d8f2a8f633344a2c6caeda5a8cc7521efef149a4a20",
          "changed": 118,
          "maxChannelDelta": 5
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "490x504",
          "kitSize": "490x504",
          "v138Sha256": "93c17f578fc3ab4842bbdcd7823584d909bd772b4cac93614b7f0196c5e1bebb",
          "kitSha256": "258fe0aa160f2bbfe4bf8df46843048a4740eb3285b26673e28d33a6b8187720",
          "changed": 130,
          "maxChannelDelta": 5
        }
      }
    },
    {
      "id": "a246-unmatched-crop-pixel-s0-8",
      "ruling": "Analyst A42 / D-048; A246(3); A54.2: same bytes in hosted runs 51514820595 and 51514820582",
      "cause": "A42 decimals colour: 88 px, step at most 5. A169(1)/A15: one pixel in the crop margin's last column, outside the component; not traced: 1 px.",
      "removalTrigger": "permanent",
      "state": "unmatched",
      "pixels": {
        "w1024-dpr1.25-s0.8": {
          "v138Size": "935x221",
          "kitSize": "935x221",
          "v138Sha256": "24accf00a77098132dfee64c2c20a6ecc739cb7d0dd244dd75c17d46c6403fe9",
          "kitSha256": "5d9cdf586dba19655c236499de7a98cba2ef0a2ecf33687a7ab1f540ccd081d3",
          "changed": 89,
          "maxChannelDelta": 5
        }
      }
    },
    {
      "id": "a335-unmatched-w412-dpr1-25-s0-8",
      "ruling": "Analyst A335; A246(3); A42 / D-048; A54.2: same bytes in hosted runs 51514820595 and 51514820582",
      "cause": "A42 decimals colour: 88 px, step at most 5. A169(1)/A15: one pixel in the crop margin's last column, outside the component; not traced: 1 px. A335: J3Money's scroll box (#504) cuts the last device pixel column of the Diff amount at text 0.8; the stacked card has no guaranteed free pixel after it (A223): 7 px, largest step 27.",
      "removalTrigger": "permanent",
      "state": "unmatched",
      "pixels": {
        "w412-dpr1.25-s0.8": {
          "v138Size": "490x448",
          "kitSize": "490x448",
          "v138Sha256": "7ae38bee08197127fff77b69584c3f120545917fa1609834e252d11b0d9d5b02",
          "kitSha256": "bc0c946940f5769d4bff9757f0f2b5322a24f92af852c348f71d351f7d1e41a5",
          "changed": 96,
          "maxChannelDelta": 27
        }
      }
    },
    {
      "id": "a335-unmatched-w412-dpr1-5-s0-8",
      "ruling": "Analyst A335; A42 / D-048; A54.2: same bytes in hosted runs 51514820595 and 51514820582",
      "cause": "A42 decimals colour: 108 px, step at most 5. A335: J3Money's scroll box (#504) cuts the last device pixel column of the Diff amount at text 0.8; the stacked card has no guaranteed free pixel after it (A223): 6 px, largest step 48.",
      "removalTrigger": "permanent",
      "state": "unmatched",
      "pixels": {
        "w412-dpr1.5-s0.8": {
          "v138Size": "588x537",
          "kitSize": "588x537",
          "v138Sha256": "f66278c92d06a69ad607084893e0f4df1cad7b8b471e611bfda50615543ef51f",
          "kitSha256": "f4857edda577987a582095957728103fec43a318d5b6d9ee1b5a06c9c91f504a",
          "changed": 114,
          "maxChannelDelta": 48
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "594x537",
          "kitSize": "594x537",
          "v138Sha256": "8fc94f0b9ad6cdfad4a637c9d7038d9c682a5737111b99d805b338992fb8148d",
          "kitSha256": "46d14da9ea285dbfd335ca5eea46b592266722b22a0e839ae5ef73ba71fee943",
          "changed": 114,
          "maxChannelDelta": 48
        }
      }
    },
    {
      "id": "a125-unmatched-bridge-height-w1024-s2",
      "ruling": "Analyst A125 (A87(2) class): J3Reconcile unmatched desktop s2 wraps Diff above intact +$160.00 (+6 px bridge height vs v1.38 splitting 'Dif'/'f')",
      "cause": "A125: v1.38 overflows the reconcile bridge at 200% text; kit wraps the label above the amount",
      "removalTrigger": "permanent",
      "state": "unmatched",
      "width": 1024,
      "scale": 2,
      "part": "bridge",
      "property": "height",
      "v138": 94,
      "kit": 100
    },
    {
      "id": "a125-unmatched-bridge-height-w1280-s2",
      "ruling": "Analyst A125 (A87(2) class): J3Reconcile unmatched desktop s2 wraps Diff above intact +$160.00 (+6 px bridge height vs v1.38 splitting 'Dif'/'f')",
      "cause": "A125: v1.38 overflows the reconcile bridge at 200% text; kit wraps the label above the amount",
      "removalTrigger": "permanent",
      "state": "unmatched",
      "width": 1280,
      "scale": 2,
      "part": "bridge",
      "property": "height",
      "v138": 94,
      "kit": 100
    },
    {
      "id": "a125-unmatched-bridge-height-w1440-s2",
      "ruling": "Analyst A125 (A87(2) class): J3Reconcile unmatched desktop s2 wraps Diff above intact +$160.00 (+6 px bridge height vs v1.38 splitting 'Dif'/'f')",
      "cause": "A125: v1.38 overflows the reconcile bridge at 200% text; kit wraps the label above the amount",
      "removalTrigger": "permanent",
      "state": "unmatched",
      "width": 1440,
      "scale": 2,
      "part": "bridge",
      "property": "height",
      "v138": 94,
      "kit": 100
    },
    {
      "id": "a125-unmatched-s2-pixels",
      "ruling": "Analyst A125 (A87(2) class): J3Reconcile unmatched desktop s2 wraps Diff above intact +$160.00 (+6 px bridge height vs v1.38 splitting 'Dif'/'f')",
      "cause": "A125: v1.38 overflows the reconcile bridge at 200% text; kit wraps the label above the amount",
      "removalTrigger": "permanent",
      "state": "unmatched",
      "pixels": {
        "w1440-dpr1-s2": {
          "v138Size": "768x395",
          "kitSize": "768x395",
          "v138Sha256": "44367c1d9be5153a56307ba21ea5291e45337edbcb203a75753461deb44410e2",
          "kitSha256": "a47ca44ef1652132f498207c1967e2b6eae6a0760ce1339592cbcec51ad35efd",
          "changed": 4923
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "960x494",
          "kitSize": "960x494",
          "v138Sha256": "705c6d64e7c7ad1d7d593dba8c37d67613750610ce4047e51813dd066c1022bb",
          "kitSha256": "ea3e270807e76b058bd5fe71397181f3a9ed98860fd6e71f62b9de1f5d14fac4",
          "changed": 8306
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "1152x593",
          "kitSize": "1152x593",
          "v138Sha256": "eae64f6dc9907d9abdb34451f832d798448433cd0cdf9d470b2fe9021b098409",
          "kitSha256": "b6f9bbd726afa0596bfa927542246d2d5212b5a04c23753d7de5a5cced0dc018",
          "changed": 10893
        },
        "w1440-dpr2-s2": {
          "v138Size": "1536x790",
          "kitSize": "1536x790",
          "v138Sha256": "f6a4cc7bfddb548175cb6c9cb7d31c61143d1bc4828b4080baf209d961977375",
          "kitSha256": "b4a27be2bb9c1873de836a9415fb1810e864afe4249a0ef448aad6f4e0369f0e",
          "changed": 17820
        },
        "w1280-dpr1-s2": {
          "v138Size": "768x395",
          "kitSize": "768x395",
          "v138Sha256": "44367c1d9be5153a56307ba21ea5291e45337edbcb203a75753461deb44410e2",
          "kitSha256": "a47ca44ef1652132f498207c1967e2b6eae6a0760ce1339592cbcec51ad35efd",
          "changed": 4923
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "960x494",
          "kitSize": "960x494",
          "v138Sha256": "705c6d64e7c7ad1d7d593dba8c37d67613750610ce4047e51813dd066c1022bb",
          "kitSha256": "ea3e270807e76b058bd5fe71397181f3a9ed98860fd6e71f62b9de1f5d14fac4",
          "changed": 8306
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "1152x593",
          "kitSize": "1152x593",
          "v138Sha256": "eae64f6dc9907d9abdb34451f832d798448433cd0cdf9d470b2fe9021b098409",
          "kitSha256": "b6f9bbd726afa0596bfa927542246d2d5212b5a04c23753d7de5a5cced0dc018",
          "changed": 10893
        },
        "w1280-dpr2-s2": {
          "v138Size": "1536x790",
          "kitSize": "1536x790",
          "v138Sha256": "f6a4cc7bfddb548175cb6c9cb7d31c61143d1bc4828b4080baf209d961977375",
          "kitSha256": "b4a27be2bb9c1873de836a9415fb1810e864afe4249a0ef448aad6f4e0369f0e",
          "changed": 17820
        },
        "w1024-dpr1-s2": {
          "v138Size": "748x425",
          "kitSize": "748x425",
          "v138Sha256": "742e583ee94138d695fe5226d9139f28d7fad1cea12070a0d4ba81f7f8031623",
          "kitSha256": "3ad2d2380406df24105a4c32ab7cb79fb1770728b4eb70267c95156307a0fc7d",
          "changed": 4923
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "935x531",
          "kitSize": "935x531",
          "v138Sha256": "4633667408c488a6d2a83d637f6ffbc49cf69a376d2ce2d14ea131a23b87fad0",
          "kitSha256": "fbba5415712ec3ee150f83cff77261bec6c35c4ab10515df498c990fd7d7fe02",
          "changed": 8189
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "1122x638",
          "kitSize": "1122x638",
          "v138Sha256": "4b7987831679a9140df775e7aac96c15ce16d4ef52bfec49dc494f631f117c6d",
          "kitSha256": "b24003d5195853b6242f540ded24b410a2823f1402d0c601be8b309245b6eae0",
          "changed": 11083
        },
        "w1024-dpr2-s2": {
          "v138Size": "1496x850",
          "kitSize": "1496x850",
          "v138Sha256": "4f17499a569107d9c53ef4820b92be454b80f97243a28b24222807712900ff89",
          "kitSha256": "5980725bacf69c4e258657d5e83eb91916372678e82d048ab2b1fdacf4fb3096",
          "changed": 17820
        }
      }
    }
  ],
};
