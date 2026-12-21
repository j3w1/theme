// J3Ledger against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3-17 draws Grouped by day, Loading, Empty, and Error in the page's States card (#states).
// Note (A32.4): at width 412 scale 2 (8 profiles: 4 DPRs desktop + 4 DPRs touch), the v1.38 #states grouped
// specimen itself renders ~1355 px / ~1309 px tall inside the 900 px / 915 px viewport, so parity.mjs reports
// those 8 captures as tool-managed `not comparable (crop exceeds viewport)` (cannot be pinned; never fails).
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-ledger`;
const kit = "#parity-ledger";

const GROUPED_ITEMS = [
  { id: "mv-1", day: "Today · Dec 14", title: "Container deposit settlement", counterparty: "Bramblequay Freight Ltd", time: "14:08", kind: "out", amount: 18400, currency: "USD", status: "matched", statusLabel: "Matched · R12", evidence: "Wire #W12", showCode: false },
  { id: "mv-2", day: "Today · Dec 14", title: "Inbound retail sweep", counterparty: "Larkspur Port Clearing", time: "11:42", kind: "in", amount: 26500, currency: "USD", status: "settled", statusLabel: "Settled", evidence: "Receipt #R09", showCode: false },
  { id: "mv-3", day: "Today · Dec 14", title: "FX conversion USD → CNY", counterparty: "Alderstone Treasury Desk", time: "09:15", kind: "exchange", amount: 10000, currency: "USD", status: "pending", statusLabel: "Pending", initials: "MT", showCode: true },
  { id: "mv-4", day: "Yesterday · Dec 13", title: "Carton printing balance", counterparty: "Tallowbox Packaging Co", time: "17:20", kind: "out", amount: 4320.5, currency: "USD", status: "matched", statusLabel: "Matched", evidence: "Inv #SP-441", showCode: false },
];

export default {
  id: "j3ledger",
  route: "/components/j3ledger/",
  v138: { hash: "j3ledger" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Ledger",
    props: { id: "parity-ledger" },
    width: "container",
  },
  parts: {
    root: ":scope",
    content: ":scope > :first-child",
    dayHead: ":scope :is(.ledger-day-group:first-child > .ledger-day-head, .j3-ledger-day-group:first-child > .j3-ledger-day-head, .j3-skeleton:first-child > i, .j3-fin-empty > .j3-empty-hairline, .j3-notice.error strong, .j3-error-state-title)",
    row: ":scope :is(.ledger-day-group:first-child > .j3-ledger-row:nth-child(2), .j3-ledger-day-group:first-child > .j3-ledger-row:nth-child(2), .j3-skeleton:first-child > div, .j3-fin-empty > .j3-fin-empty-zero, .j3-notice.error svg, .j3-error-state svg)",
    evidence: ":scope :is(.ledger-day-group:first-child > .j3-ledger-row:nth-child(2) .ledger-ev, .j3-ledger-day-group:first-child > .j3-ledger-row:nth-child(2) .j3-ledger-ev, .j3-skeleton:first-child > div > span:first-child, .j3-fin-empty > .j3-fin-empty-title, .j3-notice.error button, .j3-error-state-retry)",
  },
  states: {
    grouped: {
      inventory: "Grouped by day",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { items: GROUPED_ITEMS, currency: "USD", grouped: true },
    },
    loading: {
      inventory: "Loading",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { loading: true },
    },
    empty: {
      inventory: "Empty",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { items: [], empty: "No settlements recorded yet" },
    },
    error: {
      inventory: "Error",
      drive: "rest",
      v138: unit(4),
      kit,
      props: { error: "Ledger service unavailable." },
    },
  },
  allow: [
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
      "kit": 236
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
      "id": "a35-error-day-head-width-w412-desktop-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 412,
      "touch": false,
      "scale": 2,
      "part": "dayHead",
      "property": "width",
      "v138": 286,
      "kit": 328
    },
    {
      "id": "a35-error-day-head-width-w412-touch-s2",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "width": 412,
      "touch": true,
      "scale": 2,
      "part": "dayHead",
      "property": "width",
      "v138": 290,
      "kit": 332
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
      "v138": 116.40625,
      "kit": 140.40625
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
      "v138": 124,
      "kit": 148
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
      "v138": 129.703125,
      "kit": 153.703125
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
      "v138": 135.40625,
      "kit": 159.40625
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
      "v138": 238,
      "kit": 262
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
      "v138": 162,
      "kit": 186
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
      "v138": 162,
      "kit": 186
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
      "v138": 162,
      "kit": 186
    },
    {
      "id": "a35-error-pixels",
      "ruling": "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error",
      "cause": "Non-inline J3ErrorState is centred both ways with a 32 ch measure per decision 287; v1.38's .j3-error selector missed its own .j3-notice.error demo.",
      "removalTrigger": "permanent",
      "state": "error",
      "pixels": {
        "w1440-dpr1-s0.8": {
          "v138Size": "768x124",
          "kitSize": "768x148",
          "v138Sha256": "c15f94d26dd1fc316c0bbf36fe8f7375c616233bc2275f928ae7a5ead6999e27",
          "kitSha256": "320f43577db573b21b9c2ec0754b91321b9c9bf08a494cfb813a5242aeaef83b",
          "changed": 25912,
          "maxChannelDelta": 255
        },
        "w1440-dpr1-s1": {
          "v138Size": "768x132",
          "kitSize": "768x156",
          "v138Sha256": "dc9cb9c19b0eecc29c092ca4b9cba0f05d93b6f4024111f90f2e9ab2636a7dfc",
          "kitSha256": "b0c3531def499a63f1e01d7042e4660f2db2470217ee88eea8b79cda4ed3b36b",
          "changed": 27055,
          "maxChannelDelta": 255
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "768x137",
          "kitSize": "768x161",
          "v138Sha256": "a1d6ce2dd87c6392618bda70ec178df79f3b69b1c2dae9f1cfc35108ac80071b",
          "kitSha256": "fcbe3b6f3b97d33116e3988a84e299a74bf8116c961c0ac9cd8d196146343f2b",
          "changed": 28164,
          "maxChannelDelta": 255
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "768x143",
          "kitSize": "768x167",
          "v138Sha256": "0b8acbe4b3aa885cc19d46be749971ed0aa44b61d93416e5170a0e13d8f158a2",
          "kitSha256": "9e9f18947f2abaa8b5ab39335b4b116a4eac081e824c54a77846ce9bcc55e2fc",
          "changed": 29754,
          "maxChannelDelta": 255
        },
        "w1440-dpr1-s2": {
          "v138Size": "768x170",
          "kitSize": "768x194",
          "v138Sha256": "4aec0e7f677359822e3967616d0f3190736484706b43fd69a55af6ccf6405ec4",
          "kitSha256": "c672198c1749970cd1f606dca634c95bb18c51c02e5bb47a823a117dc95b8734",
          "changed": 36907,
          "maxChannelDelta": 255
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "960x155",
          "kitSize": "960x185",
          "v138Sha256": "46ba40dd4806e6ecd9bf5f4cbeee25c21e65e9e9a984b76d88c42b39aabb3bcb",
          "kitSha256": "8a4e8057df84697661a9b788fbea1ac76b960b959bc0de96cfd4cdc543c17faf",
          "changed": 41292,
          "maxChannelDelta": 255
        },
        "w1440-dpr1.25-s1": {
          "v138Size": "960x165",
          "kitSize": "960x195",
          "v138Sha256": "15003c92b7b5efb8cea8778defaff2b3698aff6c72bb0b845b6646409d7b81e9",
          "kitSha256": "905ec08cc77806964f8352f7ab6d29ab75d07f85e2b5f3d4bdd2e3b66f4e4cd4",
          "changed": 43398,
          "maxChannelDelta": 255
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "960x171",
          "kitSize": "960x201",
          "v138Sha256": "dbbee75bc781884cf18b4d900b08ac82003941ff4a0fa0725a2a25cf81355a54",
          "kitSha256": "5f433c81e8e277fdcfb9a0bce89068a43b57b145d58f1daac2db061316692785",
          "changed": 45490,
          "maxChannelDelta": 255
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "960x179",
          "kitSize": "960x209",
          "v138Sha256": "3691c9eb1540cd4bcea3d09e293fe8a52aadf26cd9f36d178d9f0fff314030f7",
          "kitSha256": "88715600b833155774c5eee038a47e6b036f2c83314fc3183c704a59a8fb6de2",
          "changed": 47048,
          "maxChannelDelta": 255
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "960x213",
          "kitSize": "960x243",
          "v138Sha256": "6de57a9929827b7b39ceee2f07eaba72dde2754fe8358160d5773f7305482216",
          "kitSha256": "a6b37c9f921731a48da93c90f9277b706a8f1caf4a1b3929019144a3dd5c9ecd",
          "changed": 57592,
          "maxChannelDelta": 255
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "1152x186",
          "kitSize": "1152x222",
          "v138Sha256": "2189d9a3ab02e3c120c4bb61fadc43d59a60a65b3a84466379dfc1f52b13db59",
          "kitSha256": "58d971dc5614c08000ad77ea28e27b5b7dcbb1528523e1307f0a5650ca74c99b",
          "changed": 58466,
          "maxChannelDelta": 255
        },
        "w1440-dpr1.5-s1": {
          "v138Size": "1152x198",
          "kitSize": "1152x234",
          "v138Sha256": "214943229ff6bace23e12ac8a05c52439474e9d135574d10dc0b961183daa573",
          "kitSha256": "910db3477deae3fe8bef5f4e7dd5063f2ff013d3a49c57eb451ac4ba0db12873",
          "changed": 61312,
          "maxChannelDelta": 255
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "1152x206",
          "kitSize": "1152x242",
          "v138Sha256": "ff34fca9cc8644e59f56483bce5fdf481adf2a4238f8bff29f66bc166856ee4e",
          "kitSha256": "b1e02ba09597e86d3ec1d8caa87cf374813093327dfcb5e40580bbae6a8592ff",
          "changed": 63576,
          "maxChannelDelta": 255
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "1152x215",
          "kitSize": "1152x251",
          "v138Sha256": "defb234578a63df72584d54cb1838402945bafd403afdd002eba671d5c3954bc",
          "kitSha256": "d5bc815e99ca442c7f727be376350cbc9798fa6636eca3c31ca3d5ce98cf854b",
          "changed": 66116,
          "maxChannelDelta": 255
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "1152x255",
          "kitSize": "1152x291",
          "v138Sha256": "96202252dd168fbce6f0062467307f201c0be13ed196fb4e6645b01a230f70b0",
          "kitSha256": "0308af832fbc16c803e4764fd04860ba9db46f838cdca3e20b01736e7c14131d",
          "changed": 81993,
          "maxChannelDelta": 255
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "1536x248",
          "kitSize": "1536x296",
          "v138Sha256": "f50e41478f25f9cfd74a86018ee96c7bc6a82f89cef9ed8fc94ee52699150590",
          "kitSha256": "d933ab18c0a2839b4cf5c011fd024b6acc94c85c6d1ab67a4455dc3683f4e2b0",
          "changed": 100806,
          "maxChannelDelta": 255
        },
        "w1440-dpr2-s1": {
          "v138Size": "1536x264",
          "kitSize": "1536x312",
          "v138Sha256": "051ba178c46f3d5deedfac31ecbba16696ff706001bc3f01d2fc2c80fcf31eb0",
          "kitSha256": "8f118892acf95fca58b4735b523950742db8d84d610b08c0b0a793d6c4ff0954",
          "changed": 105618,
          "maxChannelDelta": 255
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "1536x274",
          "kitSize": "1536x322",
          "v138Sha256": "509344d596bba4f8c973da124b1f0637723fc7d69e55e79c80c7c2b07bd11292",
          "kitSha256": "7cbbe0a75dee08f0d092083274a5342d7af61782f58b93313e855b1061075d58",
          "changed": 109823,
          "maxChannelDelta": 255
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "1536x286",
          "kitSize": "1536x334",
          "v138Sha256": "8ddbdfb9477af54656893fab71255fa4bd22f787b8d4e030bf856577a6a970c7",
          "kitSha256": "afb159c5678fb1d9ede128c8012f8c2975ace94ef10d2659c7bda78cb0493d3e",
          "changed": 114129,
          "maxChannelDelta": 255
        },
        "w1440-dpr2-s2": {
          "v138Size": "1536x340",
          "kitSize": "1536x388",
          "v138Sha256": "cdb1181929a5ab255be4e8b2dccf233421209d88fed722714304ad25830b17aa",
          "kitSha256": "553b12bb061db43da229c56c4967a52e956be43ec7c853694399496b36a9be1c",
          "changed": 140431,
          "maxChannelDelta": 255
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "768x124",
          "kitSize": "768x148",
          "v138Sha256": "c15f94d26dd1fc316c0bbf36fe8f7375c616233bc2275f928ae7a5ead6999e27",
          "kitSha256": "320f43577db573b21b9c2ec0754b91321b9c9bf08a494cfb813a5242aeaef83b",
          "changed": 25912,
          "maxChannelDelta": 255
        },
        "w1280-dpr1-s1": {
          "v138Size": "768x132",
          "kitSize": "768x156",
          "v138Sha256": "dc9cb9c19b0eecc29c092ca4b9cba0f05d93b6f4024111f90f2e9ab2636a7dfc",
          "kitSha256": "b0c3531def499a63f1e01d7042e4660f2db2470217ee88eea8b79cda4ed3b36b",
          "changed": 27055,
          "maxChannelDelta": 255
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "768x137",
          "kitSize": "768x161",
          "v138Sha256": "a1d6ce2dd87c6392618bda70ec178df79f3b69b1c2dae9f1cfc35108ac80071b",
          "kitSha256": "fcbe3b6f3b97d33116e3988a84e299a74bf8116c961c0ac9cd8d196146343f2b",
          "changed": 28164,
          "maxChannelDelta": 255
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "768x143",
          "kitSize": "768x167",
          "v138Sha256": "0b8acbe4b3aa885cc19d46be749971ed0aa44b61d93416e5170a0e13d8f158a2",
          "kitSha256": "9e9f18947f2abaa8b5ab39335b4b116a4eac081e824c54a77846ce9bcc55e2fc",
          "changed": 29754,
          "maxChannelDelta": 255
        },
        "w1280-dpr1-s2": {
          "v138Size": "768x170",
          "kitSize": "768x194",
          "v138Sha256": "4aec0e7f677359822e3967616d0f3190736484706b43fd69a55af6ccf6405ec4",
          "kitSha256": "c672198c1749970cd1f606dca634c95bb18c51c02e5bb47a823a117dc95b8734",
          "changed": 36907,
          "maxChannelDelta": 255
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "960x155",
          "kitSize": "960x185",
          "v138Sha256": "46ba40dd4806e6ecd9bf5f4cbeee25c21e65e9e9a984b76d88c42b39aabb3bcb",
          "kitSha256": "8a4e8057df84697661a9b788fbea1ac76b960b959bc0de96cfd4cdc543c17faf",
          "changed": 41292,
          "maxChannelDelta": 255
        },
        "w1280-dpr1.25-s1": {
          "v138Size": "960x165",
          "kitSize": "960x195",
          "v138Sha256": "15003c92b7b5efb8cea8778defaff2b3698aff6c72bb0b845b6646409d7b81e9",
          "kitSha256": "905ec08cc77806964f8352f7ab6d29ab75d07f85e2b5f3d4bdd2e3b66f4e4cd4",
          "changed": 43398,
          "maxChannelDelta": 255
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "960x171",
          "kitSize": "960x201",
          "v138Sha256": "dbbee75bc781884cf18b4d900b08ac82003941ff4a0fa0725a2a25cf81355a54",
          "kitSha256": "5f433c81e8e277fdcfb9a0bce89068a43b57b145d58f1daac2db061316692785",
          "changed": 45490,
          "maxChannelDelta": 255
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "960x179",
          "kitSize": "960x209",
          "v138Sha256": "3691c9eb1540cd4bcea3d09e293fe8a52aadf26cd9f36d178d9f0fff314030f7",
          "kitSha256": "88715600b833155774c5eee038a47e6b036f2c83314fc3183c704a59a8fb6de2",
          "changed": 47048,
          "maxChannelDelta": 255
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "960x213",
          "kitSize": "960x243",
          "v138Sha256": "6de57a9929827b7b39ceee2f07eaba72dde2754fe8358160d5773f7305482216",
          "kitSha256": "a6b37c9f921731a48da93c90f9277b706a8f1caf4a1b3929019144a3dd5c9ecd",
          "changed": 57592,
          "maxChannelDelta": 255
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "1152x186",
          "kitSize": "1152x222",
          "v138Sha256": "0ad7dfdc9b0dcb9b824568128f91ae2bf9b7cf9cd7e6c6001eca23267a4bfe9f",
          "kitSha256": "58d971dc5614c08000ad77ea28e27b5b7dcbb1528523e1307f0a5650ca74c99b",
          "changed": 58466,
          "maxChannelDelta": 255
        },
        "w1280-dpr1.5-s1": {
          "v138Size": "1152x198",
          "kitSize": "1152x234",
          "v138Sha256": "ff2ef186239c8db31bd3febb3873f6eaa0d1c19eb00a34190ab165aa4854fb26",
          "kitSha256": "910db3477deae3fe8bef5f4e7dd5063f2ff013d3a49c57eb451ac4ba0db12873",
          "changed": 61312,
          "maxChannelDelta": 255
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "1152x206",
          "kitSize": "1152x242",
          "v138Sha256": "1d6218cdcac434eed0ba63a295b35b24724e2bb28e1bd415578bc68d69dfb63e",
          "kitSha256": "b1e02ba09597e86d3ec1d8caa87cf374813093327dfcb5e40580bbae6a8592ff",
          "changed": 63576,
          "maxChannelDelta": 255
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "1152x215",
          "kitSize": "1152x251",
          "v138Sha256": "a363a98b2e04e6ea2f1bc8a0675691f6c49604c6aeb3770d1ee1347eb9f6ec77",
          "kitSha256": "d5bc815e99ca442c7f727be376350cbc9798fa6636eca3c31ca3d5ce98cf854b",
          "changed": 66116,
          "maxChannelDelta": 255
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "1152x255",
          "kitSize": "1152x291",
          "v138Sha256": "ebb94d14dd0fa54f5490ccd5dfce84755db782df1e2aa51776389e2010400bec",
          "kitSha256": "0308af832fbc16c803e4764fd04860ba9db46f838cdca3e20b01736e7c14131d",
          "changed": 81993,
          "maxChannelDelta": 255
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "1536x248",
          "kitSize": "1536x296",
          "v138Sha256": "f50e41478f25f9cfd74a86018ee96c7bc6a82f89cef9ed8fc94ee52699150590",
          "kitSha256": "d933ab18c0a2839b4cf5c011fd024b6acc94c85c6d1ab67a4455dc3683f4e2b0",
          "changed": 100806,
          "maxChannelDelta": 255
        },
        "w1280-dpr2-s1": {
          "v138Size": "1536x264",
          "kitSize": "1536x312",
          "v138Sha256": "051ba178c46f3d5deedfac31ecbba16696ff706001bc3f01d2fc2c80fcf31eb0",
          "kitSha256": "8f118892acf95fca58b4735b523950742db8d84d610b08c0b0a793d6c4ff0954",
          "changed": 105618,
          "maxChannelDelta": 255
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "1536x274",
          "kitSize": "1536x322",
          "v138Sha256": "509344d596bba4f8c973da124b1f0637723fc7d69e55e79c80c7c2b07bd11292",
          "kitSha256": "7cbbe0a75dee08f0d092083274a5342d7af61782f58b93313e855b1061075d58",
          "changed": 109823,
          "maxChannelDelta": 255
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "1536x286",
          "kitSize": "1536x334",
          "v138Sha256": "8ddbdfb9477af54656893fab71255fa4bd22f787b8d4e030bf856577a6a970c7",
          "kitSha256": "afb159c5678fb1d9ede128c8012f8c2975ace94ef10d2659c7bda78cb0493d3e",
          "changed": 114129,
          "maxChannelDelta": 255
        },
        "w1280-dpr2-s2": {
          "v138Size": "1536x340",
          "kitSize": "1536x388",
          "v138Sha256": "cdb1181929a5ab255be4e8b2dccf233421209d88fed722714304ad25830b17aa",
          "kitSha256": "553b12bb061db43da229c56c4967a52e956be43ec7c853694399496b36a9be1c",
          "changed": 140431,
          "maxChannelDelta": 255
        },
        "w1024-dpr1-s0.8": {
          "v138Size": "748x124",
          "kitSize": "748x148",
          "v138Sha256": "0f01ec21ade2538b688576cd9f2f7db68ced8599694eeaa7a57309216484a87b",
          "kitSha256": "3c42d43d4d5d12449968a9741fcfcb2798378a0b9ac6d01b0380b571038661f2",
          "changed": 25392,
          "maxChannelDelta": 255
        },
        "w1024-dpr1-s1": {
          "v138Size": "748x132",
          "kitSize": "748x156",
          "v138Sha256": "199db8045e46a99423547415eacd23f2ad4cf7833c372a3e9a5c20ade29bfe1c",
          "kitSha256": "fa0e75a84cd2236d998dcbf10209847ea1560bafbf3d5b6c381d4713b7431564",
          "changed": 26535,
          "maxChannelDelta": 255
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "748x137",
          "kitSize": "748x161",
          "v138Sha256": "15108d03bcf7db73a1860e15e648356c340acb03fd1d70f28a56c6f316644b35",
          "kitSha256": "0b6cada227f232bfc435f693769e3c98d41d4d13d5d35e4bbf77300c3dbdc6f3",
          "changed": 27618,
          "maxChannelDelta": 255
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "748x143",
          "kitSize": "748x167",
          "v138Sha256": "1876ddc382a53add547f8917e30e840eea7f0a618b4c43e5b4049bd073f16741",
          "kitSha256": "33a1e8569db11329b378ab8ca9ea25af3bfc081cb255e2334ae6e1b8265f8c7a",
          "changed": 29211,
          "maxChannelDelta": 255
        },
        "w1024-dpr1-s2": {
          "v138Size": "748x170",
          "kitSize": "748x194",
          "v138Sha256": "ee1ba9a36b4cced413b4d024761f46f3a67e595aef860126ceff062db78f39fa",
          "kitSha256": "d7a089aeb2876f9c043b9b38ebdbca4ccb6bc555480c45ac130e8829caf38c06",
          "changed": 36403,
          "maxChannelDelta": 255
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "935x155",
          "kitSize": "935x185",
          "v138Sha256": "584ea7c6611e449545005ba202dcb5a86611d55d95de1cb5587c387b8fd27abd",
          "kitSha256": "aebe4bf83340710ab4d42c67e79d385412b36f5957564f4a266e74a7207c4782",
          "changed": 40480,
          "maxChannelDelta": 255
        },
        "w1024-dpr1.25-s1": {
          "v138Size": "935x165",
          "kitSize": "935x195",
          "v138Sha256": "7fc21999aeb1dd72478e38e6cf64f379aee963bddb5022263e8c59cd17412802",
          "kitSha256": "aeeffcd248d74dcacc4e97ea4efdcfd4ea9dea97aae19a6bebfd684072816949",
          "changed": 42553,
          "maxChannelDelta": 255
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "935x171",
          "kitSize": "935x201",
          "v138Sha256": "326afce7b8a55c089c993071621aee4f9e5e68d0c587b000d4028268e31d51dc",
          "kitSha256": "3027b90adcfd406e597b01ba21fbf3d0762ef8de96c0927133a17c0deeaa48cd",
          "changed": 44578,
          "maxChannelDelta": 255
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "935x179",
          "kitSize": "935x209",
          "v138Sha256": "885655ade81bf68a4b5d9902733228d879bab8338a8531a267c5a7cd6e4ea4d5",
          "kitSha256": "afc30109c2f7d4117a360f26b7c79daa32e0253c1667729e2f4d70c70be66d6d",
          "changed": 46223,
          "maxChannelDelta": 255
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "935x213",
          "kitSize": "935x243",
          "v138Sha256": "c842104861a4bda10f17e6b832ca1feaa0597a8531c608f47855622ba2f7cc28",
          "kitSha256": "127dcd59bc3c6cf37d881baf631550adef2773df34b6354519a3d69804b4e419",
          "changed": 56800,
          "maxChannelDelta": 255
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "1122x186",
          "kitSize": "1122x222",
          "v138Sha256": "891ab77389e9a8ec51c3aeef4b66b23c79b8ca174be6ebc36f376d8707424c02",
          "kitSha256": "884e8f0a30d77ccbb586321dbdcacf590cf3eb8b0425b01781281f1c4470803e",
          "changed": 57266,
          "maxChannelDelta": 255
        },
        "w1024-dpr1.5-s1": {
          "v138Size": "1122x198",
          "kitSize": "1122x234",
          "v138Sha256": "038aa41ec0f452b247204791a9824f6720edb88d6fdf0d31025f5d304ae89089",
          "kitSha256": "951e8036ec7ff888e3bbd116cb777ad0cd9dd5a1cb651e75fc1438c55aec38e9",
          "changed": 60112,
          "maxChannelDelta": 255
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "1122x206",
          "kitSize": "1122x242",
          "v138Sha256": "03f6e9db74c51beb7d139782c504d01cf99d2e99d5c6fddff6f45a8c107b6c4d",
          "kitSha256": "b98968444bc32bfb5a8f26cc8159146458434e78e8b438a341619da9758235ba",
          "changed": 62345,
          "maxChannelDelta": 255
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "1122x215",
          "kitSize": "1122x251",
          "v138Sha256": "ad05249e0c23e216376047ba01cdacb11ec8929268211d51fb6bd2f1385b36f3",
          "kitSha256": "fd650142418cdc20a718dc158bd5c6ced70738ee0df7d9ed3aceffdc48157802",
          "changed": 64900,
          "maxChannelDelta": 255
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "1122x255",
          "kitSize": "1122x291",
          "v138Sha256": "e7c53cf5b574ea97ca5520b31f0011265b858781ef0fbbc3a8d64d8e0f63ace0",
          "kitSha256": "fae837ac57d94056bb88aba4f092b02ff85abc28c0e95ba79455a85e83c9ef1f",
          "changed": 80853,
          "maxChannelDelta": 255
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "1496x248",
          "kitSize": "1496x296",
          "v138Sha256": "130f751a56653c399c5e8787926dfd8ba227f92708fc9adcb954fc882e4a6767",
          "kitSha256": "a077d9561304d6379db7f03f863f8a3fb87f3d2557225770ab350236e16e050f",
          "changed": 98726,
          "maxChannelDelta": 255
        },
        "w1024-dpr2-s1": {
          "v138Size": "1496x264",
          "kitSize": "1496x312",
          "v138Sha256": "b5763c13f9626f45c3fa91df6e7d2873dfd6ee8224a46ca176a239e25d0d2e79",
          "kitSha256": "19b4b74866ed0b2729bf4a76a75c872ff3b2c3f1eb8cd131299ef719af99ef4a",
          "changed": 103538,
          "maxChannelDelta": 255
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "1496x274",
          "kitSize": "1496x322",
          "v138Sha256": "f50d9bde00a46c983fdcca824592e169390e403448f4fb621c128669296d23fe",
          "kitSha256": "a85f5acb181ff856b8a11322c3a4158cf1e806757ed819281ef947d893dce5f1",
          "changed": 107655,
          "maxChannelDelta": 255
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "1496x286",
          "kitSize": "1496x334",
          "v138Sha256": "73fca070e69f0779065552ee5e35c9e2470e957289be1fa6133705fc34b414b0",
          "kitSha256": "ea9dece361bb3599a115d4523837fbde88f6a7a65163afe833ad3d48ce376d54",
          "changed": 111990,
          "maxChannelDelta": 255
        },
        "w1024-dpr2-s2": {
          "v138Size": "1496x340",
          "kitSize": "1496x388",
          "v138Sha256": "68fa94ba59925c256193e140e4ad70d239ad10be6cc8f29a89df8a022c60c268",
          "kitSha256": "2c7ae9a41f808a226146a0d8a56bf4254bb16f4431332472bfa9a8ed53630e65",
          "changed": 138429,
          "maxChannelDelta": 255
        },
        "w412-dpr1-s0.8": {
          "v138Size": "392x124",
          "kitSize": "392x148",
          "v138Sha256": "340daf2943c23e6c9fc9ee38c6847eb0e773aae227ab1de4dd9295a72577935a",
          "kitSha256": "6b4f4a40ca6945188126e5358a48ac3a8f636012b7c9e08892d23512e15a2560",
          "changed": 15951,
          "maxChannelDelta": 255
        },
        "w412-dpr1-s1": {
          "v138Size": "392x132",
          "kitSize": "392x156",
          "v138Sha256": "cebb2cf8d5cebe13fca02d5883e0694c99a728710aaef067f167b1384a7406e1",
          "kitSha256": "40b81f0cc29d2f99bab789f892d1f63fe3cf16f6c211eb213b1e6cbe34c517e8",
          "changed": 16667,
          "maxChannelDelta": 255
        },
        "w412-dpr1-s1.15": {
          "v138Size": "392x137",
          "kitSize": "392x161",
          "v138Sha256": "1e4fae85b2dae7710638fa4e878d95ff9dae083bfa99f0ba67d69aeabeab174b",
          "kitSha256": "a539923c8a0d9ed33d9fa2c1ab6c742ea85e808f9a9d8b5549bbff4053a36de7",
          "changed": 17651,
          "maxChannelDelta": 255
        },
        "w412-dpr1-s1.3": {
          "v138Size": "392x143",
          "kitSize": "392x167",
          "v138Sha256": "9ecb87bc94bad40d80ce62b58e57788c24acc9ea77c0367b830c8910cea8b1cf",
          "kitSha256": "11f722d5f0b22aa8a5718a8b0f8f4e540cb19a37f8a8802e5a78c1c8d8c3537d",
          "changed": 19100,
          "maxChannelDelta": 255
        },
        "w412-dpr1-s2": {
          "v138Size": "392x246",
          "kitSize": "392x270",
          "v138Sha256": "1d3c98df9ad5f147f53c4c0b132942af1adbd028719855300d74278dc054fcd4",
          "kitSha256": "aefb0b3bc7fa11caad3d4e10011c3b8853212d0e6a6aee1e5c6964205e7c51c3",
          "changed": 26820,
          "maxChannelDelta": 255
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "490x155",
          "kitSize": "490x185",
          "v138Sha256": "8a25d85cb21dceaa3d836f81a4863fc5af2731500caf0bd30b55c9d61aab28b4",
          "kitSha256": "0cbc4c6f181527d9a62764c65a6e050105b6c1a6953ed040ba0bdc430d1ad645",
          "changed": 25131,
          "maxChannelDelta": 255
        },
        "w412-dpr1.25-s1": {
          "v138Size": "490x165",
          "kitSize": "490x195",
          "v138Sha256": "d4baa81f365e923a64e5227be7a3d8d0d1b4baa19e0d2bb49c9c4dbd2e2156c0",
          "kitSha256": "ccd2272dfd7ca169e7e376782d29d03fcc701ee4010ad04c9389c980923f2495",
          "changed": 26543,
          "maxChannelDelta": 255
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "490x171",
          "kitSize": "490x201",
          "v138Sha256": "9f410130e9312a88cfd93a0aab36b1af6c48709f657627851ee30820c3701c44",
          "kitSha256": "89b608a6fd038431b1eeab2d112ac488b07255aefc56d9c764209ec24940667d",
          "changed": 28323,
          "maxChannelDelta": 255
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "490x179",
          "kitSize": "490x209",
          "v138Sha256": "2ceacca026fb3f9cb96a58153ee2a3a2cc97fe770db8d15aabeff5b62d12b316",
          "kitSha256": "f393782aae86c1dafe4e0698e59a5bab4c0f04b497dd645702197a6abe68566f",
          "changed": 29855,
          "maxChannelDelta": 255
        },
        "w412-dpr1.25-s2": {
          "v138Size": "490x308",
          "kitSize": "490x338",
          "v138Sha256": "6c55d1d17ab88b02f7b94cfdc6b0ec25e08fd7ef3955b4cd9b7275fca3dd7dd7",
          "kitSha256": "de8dfa5f7ca90e133f3f5553cc201df622d4c5488f47a44d0eb49bbb456a49b3",
          "changed": 41141,
          "maxChannelDelta": 255
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "588x186",
          "kitSize": "588x222",
          "v138Sha256": "4028ea10d78d1bed0fac0820ca81336a8c58889a17856d0618cf4550e7191c39",
          "kitSha256": "cbb22eca38eaa8b4672fc44bee209fd23c5e4df663f54058d0b7256e6847303a",
          "changed": 35533,
          "maxChannelDelta": 255
        },
        "w412-dpr1.5-s1": {
          "v138Size": "588x198",
          "kitSize": "588x234",
          "v138Sha256": "d32e0cb93f9732d2c158d45574b98eabbac5d2b6735ba6e39b50e3acedc37580",
          "kitSha256": "aad95b4869b2d9e8677ea12bd078431a918c18f27478311e16a1323778b16e52",
          "changed": 37555,
          "maxChannelDelta": 255
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "588x206",
          "kitSize": "588x242",
          "v138Sha256": "3e64676e6e18a4b69f05c8504adb406a06a64f7740458942aa57b9700e887a12",
          "kitSha256": "b929c590b83db65299160940b42938d7ab09e5d378e67c43b8ddf2ff77ee3616",
          "changed": 39643,
          "maxChannelDelta": 255
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "588x215",
          "kitSize": "588x251",
          "v138Sha256": "3be7ad64aa65d3acaae13fb0f4b92d4219baa417c76fb244c84dbf8f93e6bc7c",
          "kitSha256": "d0c75726ca912d80f8386ecf83bb444297f7a9ef30064dacb96e7c9dd2449897",
          "changed": 41967,
          "maxChannelDelta": 255
        },
        "w412-dpr1.5-s2": {
          "v138Size": "588x369",
          "kitSize": "588x405",
          "v138Sha256": "4288f06c79a53c3efce9d66dca21b7eb1efc0245346b8a9cff9c83dd9519399f",
          "kitSha256": "49716f5f2d25fffe8e60da39922647e77505f3b55a43e2a666032e35f20e38a4",
          "changed": 58487,
          "maxChannelDelta": 255
        },
        "w412-dpr2-s0.8": {
          "v138Size": "784x248",
          "kitSize": "784x296",
          "v138Sha256": "73e81be9b0cca32c65d35c1808b5646b9b94e122b1f1ce9a2cc5b623c5c9b631",
          "kitSha256": "5c68b9156b1e89a39033b6fb0e4a12c8d8069d7478511cbbf4a514639cca0d32",
          "changed": 61190,
          "maxChannelDelta": 255
        },
        "w412-dpr2-s1": {
          "v138Size": "784x264",
          "kitSize": "784x312",
          "v138Sha256": "14f09f93c67e11bb36eea81b31e5cebb1a9b1f1dae406a1f80d452e1add9f8b3",
          "kitSha256": "b3aec1b990ef89277de2ef87f19d9a089f21249b200939ec3e5789816ea03116",
          "changed": 64737,
          "maxChannelDelta": 255
        },
        "w412-dpr2-s1.15": {
          "v138Size": "784x274",
          "kitSize": "784x322",
          "v138Sha256": "02a0cfc909ffaf0fd5ad2cbb7c7340faba58116c6951d50c6effc8879c861406",
          "kitSha256": "2436e4dd4e7a69452bd932997938c9859344d27755b340ed27be92c4f3ce9722",
          "changed": 68468,
          "maxChannelDelta": 255
        },
        "w412-dpr2-s1.3": {
          "v138Size": "784x286",
          "kitSize": "784x334",
          "v138Sha256": "b6a4165f0c8a089d4e551042506d7d272414af3704a63ec4008e0e9e1af1b3d5",
          "kitSha256": "34dd4dab12f3b4f9b9859c04d6185a17d7390f20ae435ff821a1d27f9c501c44",
          "changed": 72422,
          "maxChannelDelta": 255
        },
        "w412-dpr2-s2": {
          "v138Size": "784x492",
          "kitSize": "784x540",
          "v138Sha256": "9e0ed5eb4b35e533a95dc64f4465a563a7c399de1fc0f0ea608b090fd06056e0",
          "kitSha256": "4160e931884990eaa8b8f419fa2f44004d14c9ccea183cd4311902199e19ec01",
          "changed": 100240,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "396x124",
          "kitSize": "396x148",
          "v138Sha256": "628e30df0b392afe284e461e124653d2d9d9051d43cf941cf934e764819231a7",
          "kitSha256": "36a34ac8b56e8eab838cd2dd60ab4a27b5ada561f6a70be0489e5c32af863c85",
          "changed": 16069,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "396x132",
          "kitSize": "396x156",
          "v138Sha256": "4c44f0ec45707693e626bff75231311dbec4f8facac327b511bed2d80ad1e8b1",
          "kitSha256": "4b7726275e36d2e2f4c95884f17aee1bdaba7045f115ab18a19f6bd5432e9237",
          "changed": 16750,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "396x137",
          "kitSize": "396x161",
          "v138Sha256": "aa569da11062e924b1c7e90ee6134cd3a281dae6e0b3604b0bd3aa9158e98b8c",
          "kitSha256": "4fb6975e81a7fe48f5dea2ebde7ed42ff0dc77078079f0968f20dbc03a7f707e",
          "changed": 17749,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "396x143",
          "kitSize": "396x167",
          "v138Sha256": "f2db64c0618b1bbb0b09d94ba1d20a2910bcbda0d572e694a09e211f985b4b7b",
          "kitSha256": "5cb6d92782d55a3ef7f0966c6737582e63c43591c9e367245c595056cd75557f",
          "changed": 19216,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "396x246",
          "kitSize": "396x270",
          "v138Sha256": "7eccfca24931946e706650ed1c1238f2ba233b27002a0754ef343180653088ae",
          "kitSha256": "b9cf7c7f188ac3ba2c8daaa702b9b150f33f16cc9c2f8ef5482bfc28646a8075",
          "changed": 26956,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "495x155",
          "kitSize": "495x185",
          "v138Sha256": "48e0e2a7ce6a98670495d6a0b9f15302bdee948bca70755f4a23621878845e49",
          "kitSha256": "9402a835d2f89735f927297d2d8501ee53c6b26dd1e8ba7f3042ec94eda62d09",
          "changed": 25359,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "495x165",
          "kitSize": "495x195",
          "v138Sha256": "68f656e6ee927fec0595b6306b3922ca2bca7203c6c330298704fd31834549c7",
          "kitSha256": "7257df45550019525671997487b1ae6dea3b3ee1632c4b4954fd977eda41507c",
          "changed": 26675,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "495x171",
          "kitSize": "495x201",
          "v138Sha256": "df9427e63f869297e4d3daf51b5a8c167e1cb955a2f2df4ff7766e87233dca9f",
          "kitSha256": "ccafbfc34d04b2f196afb7b418e438cf20d4e8c8cfb099dfc1cf472099ebad66",
          "changed": 28512,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "495x179",
          "kitSize": "495x209",
          "v138Sha256": "45aed477392c441e54e70a14aa056afd54a62648cc06449dab2038e1d400711b",
          "kitSha256": "c60d8356fb5fcb031b9e297273a2eddbafd069ca4603fea035c9c225810b66d4",
          "changed": 30118,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "495x308",
          "kitSize": "495x338",
          "v138Sha256": "949ac9e6535b64e0c822501a6fe9ee541214bbbc21af60878e68179aa517af72",
          "kitSha256": "d0c1b15894a467f6259a5f24777ecbf961d1c2456b0cfe6d362c8e5f4f1034fb",
          "changed": 41405,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "594x186",
          "kitSize": "594x222",
          "v138Sha256": "517de2ecc95d46f82fdfac734ed40999395f58145ae802cb0ab624e113793f86",
          "kitSha256": "8ebd314f8ff64e5dd0a28334778cb371546b600cf5273d841364aaf3a9f98938",
          "changed": 35812,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "594x198",
          "kitSize": "594x234",
          "v138Sha256": "30bdbe82df64d138f1d73975931c1265277dd41bc7cb9bd6121933bfe6664d77",
          "kitSha256": "b75cd49ef1b650241bc934d18fd3f4c921dd3e5633429af52db0e729b1fa89f8",
          "changed": 37697,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "594x206",
          "kitSize": "594x242",
          "v138Sha256": "13e2b34d15efb04ba18a3449754a2ba3c4458ebf8ddb85ed67034c241f6b886b",
          "kitSha256": "9d658fe65e488bc4d7816a09e847d2c4cb4917691a70b36aaa015df2427a6e76",
          "changed": 39842,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "594x215",
          "kitSize": "594x251",
          "v138Sha256": "e44e47d292c3ff248e2ed8e3b6c968b1aef11e38a95107643a4ed1465e624993",
          "kitSha256": "a2783fce71da085de240e68dfe4dee9de7d8077fa492005ebfa6022a56299fe2",
          "changed": 42245,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "594x369",
          "kitSize": "594x405",
          "v138Sha256": "c5762c878a1fc9143b343084e907a419672e8a3efbcc7b83b572abdb800bd752",
          "kitSha256": "402e53388f59a5121c02ac0fa305e2f38c3b3e8511d9662ce4ed57e619616aed",
          "changed": 58814,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "792x248",
          "kitSize": "792x296",
          "v138Sha256": "27f334eac1f0307d76a17655a2b7799e94718b09f9b01e07401616be744b2a2c",
          "kitSha256": "7da89ae655fd4521433a4db83c1add63e4d51ed328af53004d4a7cedd2a3086a",
          "changed": 61662,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "792x264",
          "kitSize": "792x312",
          "v138Sha256": "16807fe6483ee96a7fa8db746eaead4c94427024b2a3403e524118e21f1dd877",
          "kitSha256": "77b52b3ba8125c5236716ead7e3e64166167ff5ecfebc7df7ed44d330183dc79",
          "changed": 64996,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "792x274",
          "kitSize": "792x322",
          "v138Sha256": "0c569ced1f3c18531aa29902e38c21abef03cebd3af8470f45075b2a569fd8c7",
          "kitSha256": "8033bd86dc53385c61bdef77e55d33465477f54abfbfdbaf7db8653e2c75f97e",
          "changed": 68851,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "792x286",
          "kitSize": "792x334",
          "v138Sha256": "6ee1a95753e797f0288a72c8c7369d8a5aff24d36068e7c0a4d3b7b76b6f0e71",
          "kitSha256": "ba5927fd49f30e89f296f2b2647083ecd48e557b4d18bcb08da3baeba97ab5ac",
          "changed": 72870,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "792x492",
          "kitSize": "792x540",
          "v138Sha256": "a713c13741861579aef51bd0c418dd082ec100dea1cb89453b185669f1af724b",
          "kitSha256": "b1696c3495dc43920f8dd3ecd8c38bd7b1e8e92eb222a8ca6cc1b55fc0ac0054",
          "changed": 100761,
          "maxChannelDelta": 255
        }
      }
    },
    {
      "id": "a122-grouped-pixels",
      "ruling": "Analyst A42 + A122: J3Money outflow decimals use 77% on canvas and 80% via --j3-money-out-dec-mix on color.v5.strip (4.65:1) instead of v1.38 75%",
      "cause": "Outflow decimals use A42 77% on canvas and A122 80% via --j3-money-out-dec-mix on color.v5.strip to clear WCAG AA 4.5:1 contrast.",
      "removalTrigger": "permanent",
      "state": "grouped",
      "pixels": {
        "w1440-dpr1-s0.8": {
          "v138Size": "768x299",
          "kitSize": "768x299",
          "v138Sha256": "7cbfd78752d203e657c8ebf1764658c3d5a73e172b1e8a175738cdbe3d92bf97",
          "kitSha256": "ee7299ad602a77bbf79cda0549ecb4840b1dfde4bc330787ee08897fd76053d1",
          "changed": 1627,
          "maxChannelDelta": 36
        },
        "w1440-dpr1-s1": {
          "v138Size": "768x324",
          "kitSize": "768x324",
          "v138Sha256": "66b9a7758c3f9b2f9f879b3eef892038b226d3d9e97103e293a486a3e3ffb28b",
          "kitSha256": "d18279f62ea0495e14b1a516a9b0f667fe5d8cdc795f73a68f6d7f1e9681cd8f",
          "changed": 237,
          "maxChannelDelta": 13
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "768x347",
          "kitSize": "768x347",
          "v138Sha256": "3aa84efdea7aa5196f12b9699a83d1f30518da85fd69d269464fb834e86837e9",
          "kitSha256": "6aed0cfbbfa2770b27b3636b8ad9ee197261e81439de9ee1516367fe36703989",
          "changed": 3224,
          "maxChannelDelta": 36
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "768x375",
          "kitSize": "768x375",
          "v138Sha256": "88ce91eb77c9ee9e1d001deabaaac9cb4e59ebe669277348f71a45c6e83f42d4",
          "kitSha256": "56b8956cd8a717c693984a2e14304a4aa9b4dc83ab7e20ff3f50ee8e0d175bd8",
          "changed": 297,
          "maxChannelDelta": 13
        },
        "w1440-dpr1-s2": {
          "v138Size": "768x626",
          "kitSize": "768x626",
          "v138Sha256": "268b7399394adc7968b2b8e6b1477b36feafeec1bdb80c22af595c6d045d9d3e",
          "kitSha256": "04b27f51fa7a04d78aecb6c1bb0c64f083362de18a6a7a487373976d254c1f16",
          "changed": 1229,
          "maxChannelDelta": 220
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "960x374",
          "kitSize": "960x374",
          "v138Sha256": "0c103ad0f789cd1c0546489352d3c6c8dddf56ea65ace99fc5a05fe1d189034a",
          "kitSha256": "64dd7231ca472904a953ce53020f4d5d3b3a7a4bbf06b85ff3d2161cafcc2a25",
          "changed": 6301,
          "maxChannelDelta": 50
        },
        "w1440-dpr1.25-s1": {
          "v138Size": "960x405",
          "kitSize": "960x405",
          "v138Sha256": "371d3677a0251be245c0351b549e34f83df55c09c60fd550d285cc10214bc725",
          "kitSha256": "679d7de58907ed52a9fb0278de27dd70eb230ea26b6387ac784e4a714c3dd4bf",
          "changed": 3211,
          "maxChannelDelta": 12
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "960x434",
          "kitSize": "960x434",
          "v138Sha256": "5b567206eba49befac780faf0d89465487246fc0a553dc69e1f409152a72e210",
          "kitSha256": "7d9da27f0a22fe78c75143371d191a229116beaf523552d5234388b953f15d25",
          "changed": 6860,
          "maxChannelDelta": 30
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "960x469",
          "kitSize": "960x469",
          "v138Sha256": "31c47a23d6e32bbc12fa69c091707975d9638ac455d8537cccc13f76147243c5",
          "kitSha256": "50ae3610caff2da936f805d96603016b63f57bfacd7b37520b5242c600a3eae5",
          "changed": 2410,
          "maxChannelDelta": 12
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "960x783",
          "kitSize": "960x783",
          "v138Sha256": "927c4de70c4c50c701601c082be231d5ef423edd19023925e164967b4dca10bb",
          "kitSha256": "c20376c00c0e9864f1cfad723cc555699cd4e4f24a168287baed5bb68e1df9f1",
          "changed": 5727,
          "maxChannelDelta": 220
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "1152x449",
          "kitSize": "1152x449",
          "v138Sha256": "2ab102bc1736ee3ed75dc86ae6836c9ca4ec9e3135cb12748570244e2783b346",
          "kitSha256": "d454ea3faa9784291e9f8555740ee393654510fc321d19a60a1e7a962af018a2",
          "changed": 8561,
          "maxChannelDelta": 37
        },
        "w1440-dpr1.5-s1": {
          "v138Size": "1152x486",
          "kitSize": "1152x486",
          "v138Sha256": "fb267c67d93dd9dbc90bfa6c5996556a060dbae0925ea06a6752803008f327c8",
          "kitSha256": "ffa27a3deede002272b596c86eab50b44c313e9bcc06d3d60f88d0e149556f60",
          "changed": 2727,
          "maxChannelDelta": 12
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "1152x521",
          "kitSize": "1152x521",
          "v138Sha256": "094f28b534b324f4acafbea689389bd98a4feaf7fd3592c2865dd5bc3828bd70",
          "kitSha256": "3eb2c560abb130ab60c6b360588839b15fe34f39f9523ec191457dd66171214c",
          "changed": 9378,
          "maxChannelDelta": 36
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "1152x563",
          "kitSize": "1152x563",
          "v138Sha256": "b9a7e10a69287c6118b0b83a855018ddc74c359b3e99cd785ee285882dc309cd",
          "kitSha256": "b58ba4b1bf4b52c386d1b970e6ed964d97b8ae569f4871f2c3439cc98ae8316e",
          "changed": 2915,
          "maxChannelDelta": 13
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "1152x939",
          "kitSize": "1152x939",
          "v138Sha256": "8f0b79180b93061a71191e8183892579a8887edf687308bf5b6fac309bf9d4b8",
          "kitSha256": "0ae26af77ec91140fc4825b162d85befc8d44d2581d6aec4986b99ce2aec8646",
          "changed": 4799,
          "maxChannelDelta": 220
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "1536x598",
          "kitSize": "1536x598",
          "v138Sha256": "3756967c75460b4d4adf3a35228bc2075d6ccba5793eb6b2da3de736da11ded5",
          "kitSha256": "7a61d3ebb698780f23565419ed3817a4d248e37169b8786d8a73198d747046be",
          "changed": 6983,
          "maxChannelDelta": 36
        },
        "w1440-dpr2-s1": {
          "v138Size": "1536x648",
          "kitSize": "1536x648",
          "v138Sha256": "016da279b17b99c64e86c02427a25b4aee80af68a269a4f09d8bdf2482bb930e",
          "kitSha256": "348f26efc75ede9128abeca293bca2b254b25922a41d8df38bdb66b2281ffcbf",
          "changed": 677,
          "maxChannelDelta": 12
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "1536x694",
          "kitSize": "1536x694",
          "v138Sha256": "690ab0da8ba28f608665802a43424d0315340d8d5cd0134b3508a474b8815b82",
          "kitSha256": "8d45583c0362c930035bff46e39f4d50ec046ea2dba3cb541f115ddf5aa3c767",
          "changed": 865,
          "maxChannelDelta": 12
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "1536x750",
          "kitSize": "1536x750",
          "v138Sha256": "b94d696bb43be97eeaaaa9e61a40ab315307fbf54ee7ab40b674a9c04d91aeb8",
          "kitSha256": "742e682961e922159a4128fd442f2f33e7207bfd25d72c5ae9a3cfbf9d61ab6b",
          "changed": 1116,
          "maxChannelDelta": 13
        },
        "w1440-dpr2-s2": {
          "v138Size": "1536x1252",
          "kitSize": "1536x1252",
          "v138Sha256": "1ff64c408a263881b8fbda10fda9d3b28bc6bbd7b9ee1839a3c021c9b2d69dec",
          "kitSha256": "6320695d91f211ae7fa999839e98e95c392787842765e004d757aa817be01944",
          "changed": 4282,
          "maxChannelDelta": 220
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "768x299",
          "kitSize": "768x299",
          "v138Sha256": "f62961ad7fadf4dd6b3bf1923cd37690fcec5729ec65ca4c57561d759fe8b9b1",
          "kitSha256": "220ec3933514bef05929873f2ef5fbd77decca18e3d796b4cb5c1deb9cc94050",
          "changed": 1627,
          "maxChannelDelta": 36
        },
        "w1280-dpr1-s1": {
          "v138Size": "768x324",
          "kitSize": "768x324",
          "v138Sha256": "66b9a7758c3f9b2f9f879b3eef892038b226d3d9e97103e293a486a3e3ffb28b",
          "kitSha256": "d18279f62ea0495e14b1a516a9b0f667fe5d8cdc795f73a68f6d7f1e9681cd8f",
          "changed": 237,
          "maxChannelDelta": 13
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "768x347",
          "kitSize": "768x347",
          "v138Sha256": "3aa84efdea7aa5196f12b9699a83d1f30518da85fd69d269464fb834e86837e9",
          "kitSha256": "6aed0cfbbfa2770b27b3636b8ad9ee197261e81439de9ee1516367fe36703989",
          "changed": 3224,
          "maxChannelDelta": 36
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "768x375",
          "kitSize": "768x375",
          "v138Sha256": "88ce91eb77c9ee9e1d001deabaaac9cb4e59ebe669277348f71a45c6e83f42d4",
          "kitSha256": "56b8956cd8a717c693984a2e14304a4aa9b4dc83ab7e20ff3f50ee8e0d175bd8",
          "changed": 297,
          "maxChannelDelta": 13
        },
        "w1280-dpr1-s2": {
          "v138Size": "768x626",
          "kitSize": "768x626",
          "v138Sha256": "268b7399394adc7968b2b8e6b1477b36feafeec1bdb80c22af595c6d045d9d3e",
          "kitSha256": "04b27f51fa7a04d78aecb6c1bb0c64f083362de18a6a7a487373976d254c1f16",
          "changed": 1229,
          "maxChannelDelta": 220
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "960x374",
          "kitSize": "960x374",
          "v138Sha256": "444cdb34ff1be39ca91cae0213393a4f8a71f04bbf561207e367842df7a7c475",
          "kitSha256": "93736e7e514c1bbd4d194292cab122db6a9d6118ab0e8201cd964227fc40d540",
          "changed": 6301,
          "maxChannelDelta": 50
        },
        "w1280-dpr1.25-s1": {
          "v138Size": "960x405",
          "kitSize": "960x405",
          "v138Sha256": "0f95c4cbc94cb221ed41d38a5ae99bf2c46c95cc7d0496eb6915cdb2e323709c",
          "kitSha256": "bc94083d13fa9183be73092e1acdc6a192e10e9c2a91160de9b872d613b32e5b",
          "changed": 3211,
          "maxChannelDelta": 12
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "960x434",
          "kitSize": "960x434",
          "v138Sha256": "05350c502bdada5192075e08d4110b1b2c81a9cdd5fb8480d6d98b500e383b76",
          "kitSha256": "51929b96cc99e8bc85056309d6fd6d541d6032d0f26c715fbbd5c10a8b45b3a7",
          "changed": 6860,
          "maxChannelDelta": 30
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "960x469",
          "kitSize": "960x469",
          "v138Sha256": "12ca4bfeefe2863f9a5108836d6c452b222d92f754857916b0368b1577919131",
          "kitSha256": "50a0be6ae14237c29bff206bd738681f891600b20e9375b42b53f6e5074dd8ff",
          "changed": 2410,
          "maxChannelDelta": 12
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "960x783",
          "kitSize": "960x783",
          "v138Sha256": "9464d415a983d4063df04f4234c91da5b99d71bb8f08adfa579ae44056bc29f2",
          "kitSha256": "bb84a39b2d8d7957478191ce5aa428da5e9199f9a4a5c85da2c9e180d2efc4e3",
          "changed": 5727,
          "maxChannelDelta": 220
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "1152x449",
          "kitSize": "1152x449",
          "v138Sha256": "9864d1ef0952d938f9262d7a227e92f7e2e4442157d6ec913ef0eb0c9a86f6b8",
          "kitSha256": "a7e7c96b55b07b36604e23f79368d86b2408523482ad04401c57e6d903b05e50",
          "changed": 8561,
          "maxChannelDelta": 37
        },
        "w1280-dpr1.5-s1": {
          "v138Size": "1152x486",
          "kitSize": "1152x486",
          "v138Sha256": "396448d13406f4a6657a4289ae39e0ab61c7fd333c890c572bcd8c715828355b",
          "kitSha256": "01969f83d967ccac40ea4ebc412e82809cae220bbc7e7c4957bb01d485e14b46",
          "changed": 2727,
          "maxChannelDelta": 12
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "1152x521",
          "kitSize": "1152x521",
          "v138Sha256": "5d1c161517348bc9ef4173f83fbd1df06babe3ba232568aae25615736b168a0d",
          "kitSha256": "d36e3a848aaac9ab0b9e4f9e9f7dfbcdbe3ccd15bc0671bdc9016d76361ce8ab",
          "changed": 9378,
          "maxChannelDelta": 36
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "1152x563",
          "kitSize": "1152x563",
          "v138Sha256": "780b4c8cba92c904ac7020caffd41efbcf6bbba4ed6092a5acc24fae57016f5e",
          "kitSha256": "b44c47e9c5c90f50b976f5db3b454f75efa474f8dc2529ee7b7bc4b9815d60b9",
          "changed": 2915,
          "maxChannelDelta": 13
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "1152x939",
          "kitSize": "1152x939",
          "v138Sha256": "a96b37bbcdd6bb674621551b018d4026ffd95851febeb201c670e4cf8b106ae6",
          "kitSha256": "4c0f14d3875c16911f3bf5249aafccccfd1bf176779d6df0521b77a2c4e195f1",
          "changed": 4800,
          "maxChannelDelta": 220
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "1536x598",
          "kitSize": "1536x598",
          "v138Sha256": "92c174970ff963fc3234ca3db53ff7f58b794abdaf63dbacb1fa58e9bb3306cc",
          "kitSha256": "f6bbdced3e0eced6c4149ccebc429ff4642da469478cf3ac31c4f937f6954b27",
          "changed": 6983,
          "maxChannelDelta": 36
        },
        "w1280-dpr2-s1": {
          "v138Size": "1536x648",
          "kitSize": "1536x648",
          "v138Sha256": "3b7f39c1afc20f88f50113adc9e18e90f298a651f346d386e5467f177bc176b0",
          "kitSha256": "c5028e86929dbc23f89da132349970b19d7ad9b2075e948620045efc9df2d204",
          "changed": 677,
          "maxChannelDelta": 12
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "1536x694",
          "kitSize": "1536x694",
          "v138Sha256": "871f371a697729e044c26edee9371c9e457863d44621820d76a5db4ed70b9298",
          "kitSha256": "a305e8b5874d116c973eb2c172d6ca6678c85abefb46d7685831997975e5e729",
          "changed": 865,
          "maxChannelDelta": 12
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "1536x750",
          "kitSize": "1536x750",
          "v138Sha256": "54efdbba727a56331f0f3fce666c3957a3d4032e9a403afaed6b01c43f4ad13d",
          "kitSha256": "06ac56b50ed9a2893d9c93497372a8dc4f85d818955cac4bde5118b9505c742e",
          "changed": 1116,
          "maxChannelDelta": 13
        },
        "w1280-dpr2-s2": {
          "v138Size": "1536x1252",
          "kitSize": "1536x1252",
          "v138Sha256": "bb755ae1543ad1ac8d3ad73ee7894ead33d6f733b3f677536bd93bfd8d0c2360",
          "kitSha256": "4d4935ca84059c6ec6e3548ed88c307bec0fa5c65c27e26e37f6bb30c0f9ab61",
          "changed": 4282,
          "maxChannelDelta": 220
        },
        "w1024-dpr1-s0.8": {
          "v138Size": "748x299",
          "kitSize": "748x299",
          "v138Sha256": "a20191532ee13be03b5abc192dda5b4d953f06a3aaf3b3533b294e98996023d1",
          "kitSha256": "999cada2fa9bf445782e3287ecb064f79b368cd7ba824c5ef9487dacf33590ae",
          "changed": 1587,
          "maxChannelDelta": 36
        },
        "w1024-dpr1-s1": {
          "v138Size": "748x324",
          "kitSize": "748x324",
          "v138Sha256": "9d6f56b4d6e4d316d62f0233c7bdb8ca435510fad30cf6ef6bc201a21ce891c2",
          "kitSha256": "56c15d073720bfd80ce2c1ee11af261ba2fbd77b85ddd902309e3abd34f1d316",
          "changed": 237,
          "maxChannelDelta": 13
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "748x347",
          "kitSize": "748x347",
          "v138Sha256": "f7a25553b71a3b2355b42b7dd16ee6fd194990995613280db68f053583d51757",
          "kitSha256": "8a64ecc116f7089a2cbf2ce78e4d10c8993f44090539c25d70dc5e22577caa68",
          "changed": 3144,
          "maxChannelDelta": 36
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "748x375",
          "kitSize": "748x375",
          "v138Sha256": "b8ba0c4c5aa7cde0b473bed6e5437b69f0befd1b3a04dc11fb1ba45a748b4ed9",
          "kitSha256": "a60e7bbf815f2413b2bd698cd728d3f4ad36155795774f2482c2999016336b93",
          "changed": 297,
          "maxChannelDelta": 13
        },
        "w1024-dpr1-s2": {
          "v138Size": "748x626",
          "kitSize": "748x626",
          "v138Sha256": "72f9d95cfe55e579637f135508a1d234209216606ff37a784410f23592d071fc",
          "kitSha256": "298f7d24e965a72570ad8b544cb9772c9748776c747c5bd651d982aa390a610b",
          "changed": 1229,
          "maxChannelDelta": 220
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "935x374",
          "kitSize": "935x374",
          "v138Sha256": "08ca20430d1e8478027e8c0718e8aeff7b17fab36c9ce0b7e6d7ff5516d2c7e5",
          "kitSha256": "03eb604467ff05e455f89cb4e9432b7db8661183f28c9a4c3e0eab07d2d1c3a1",
          "changed": 6151,
          "maxChannelDelta": 50
        },
        "w1024-dpr1.25-s1": {
          "v138Size": "935x405",
          "kitSize": "935x405",
          "v138Sha256": "6e4883bdb75d59a648f1a831d431d902809cc4bb94e769930baffec82803f347",
          "kitSha256": "07ac180277b1233446e3c34ef207392dae7fb296af14ac6070be4a3400dca927",
          "changed": 3136,
          "maxChannelDelta": 12
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "935x434",
          "kitSize": "935x434",
          "v138Sha256": "c03add5cb1e38f73fe72da39693b4a406cae1851766e8cc608d2bfcdf324fce6",
          "kitSha256": "8bbbcf6111cf5ac3a6b990aeb1532fd48cd8df692e44d14c5d09438d432ca7eb",
          "changed": 6685,
          "maxChannelDelta": 30
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "935x469",
          "kitSize": "935x469",
          "v138Sha256": "1b0c0de7bb877c42b9aaa09811443bb5fd13262b89c9ac90722afd5080b2e166",
          "kitSha256": "6c1db16ff052a49455bbb8fac12890772a731174582c596dccddd387797ac8e5",
          "changed": 484,
          "maxChannelDelta": 12
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "935x783",
          "kitSize": "935x783",
          "v138Sha256": "596ef864cd4f5bb34fc3b433ad1682299665f888cd0f2d1c7b353e07fbca76c2",
          "kitSha256": "4989f901db6c859c0197660785d5f78149488ff742f855a1927ca3c61d455d0c",
          "changed": 6551,
          "maxChannelDelta": 220
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "1122x449",
          "kitSize": "1122x449",
          "v138Sha256": "32994c72a426a79a08275e5e8d24e66647eeb3a238b6e68875b702560a21ac6b",
          "kitSha256": "f7c7f94cde1690cb20a4dfbfaf3dcfc4f58374b0d04ef83d4de6f4b27735e110",
          "changed": 8351,
          "maxChannelDelta": 37
        },
        "w1024-dpr1.5-s1": {
          "v138Size": "1122x486",
          "kitSize": "1122x486",
          "v138Sha256": "d0e104aac8d93ca92456745169233cec6630ee281d412f5ac2ba2fec254bade4",
          "kitSha256": "4d5c8f15ccd1fc094396b8db8d86cfb046d001196baa8acae41e1d13a300c45d",
          "changed": 2667,
          "maxChannelDelta": 12
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "1122x521",
          "kitSize": "1122x521",
          "v138Sha256": "18c38ec0f698fda1a3ebb44059a7df8fdb09029c91a795b6ed938242a0c07e54",
          "kitSha256": "0dc7f04891d635310c28bdc8bf2daf8844a0e2618a52de6c43998cb927735fd8",
          "changed": 9138,
          "maxChannelDelta": 36
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "1122x563",
          "kitSize": "1122x563",
          "v138Sha256": "2b2eb4a9421661378c2fbfdfbcadb970a96aa37b708bf4e988f75fb884ad3169",
          "kitSha256": "d0bcbafca5007138b38a42973fcb7dbef0e20fb65d2e4ea0321f7390d5484a76",
          "changed": 658,
          "maxChannelDelta": 13
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "1122x939",
          "kitSize": "1122x939",
          "v138Sha256": "335e4e789bca25e9965e0a9b17c64ed69bff18128f1aea5e7aeba3da9e6daae0",
          "kitSha256": "044db3cee0a259383b4568df673260d9683e8016433115552a887908c7a8b5d5",
          "changed": 5812,
          "maxChannelDelta": 220
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "1496x598",
          "kitSize": "1496x598",
          "v138Sha256": "1011272e0c7b298f85c58effe834272c0036c59e337724271f1b16206bc27023",
          "kitSha256": "1b2af2ba3734a0fd423d8c9c3cdb0e6b7c26e270f334b6cee6a14f74be0ed642",
          "changed": 6823,
          "maxChannelDelta": 36
        },
        "w1024-dpr2-s1": {
          "v138Size": "1496x648",
          "kitSize": "1496x648",
          "v138Sha256": "d1f9c156dbb9a98bb140d10ac0de55d9cfdc2dc0b0da3b2ea12e0cc7be8c6ca9",
          "kitSha256": "df66c42d850cca1a2a899c2a532b675f0913a9e008a00a1f8a1fd71d4405e316",
          "changed": 677,
          "maxChannelDelta": 12
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "1496x694",
          "kitSize": "1496x694",
          "v138Sha256": "49806eb480aee3efc5e72ed1c485a6ee113772daa8db9cafe903d99403b3f64b",
          "kitSha256": "e859c22d4e30e8401efd1eb66b34e247c1030421247e099cb0d7fb6c694c2094",
          "changed": 865,
          "maxChannelDelta": 12
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "1496x750",
          "kitSize": "1496x750",
          "v138Sha256": "55ca1176c8f595f720bcdf8d9ce7dc785015e8efd9bce269675e9719ab9684a4",
          "kitSha256": "f686630558c75c2cc2db0d6eca58026fbd4aaffbff233b172bb202da047a7cbc",
          "changed": 1116,
          "maxChannelDelta": 13
        },
        "w1024-dpr2-s2": {
          "v138Size": "1496x1252",
          "kitSize": "1496x1252",
          "v138Sha256": "9074f9af10bb21660960642bd1c8cd6896860fc9024dc4c234fd66c2597b7e8d",
          "kitSha256": "6c6c7e2b4c762ce6c41d915bcfd515d6a29b47ca4b528a73ff16aa0370403be6",
          "changed": 4282,
          "maxChannelDelta": 220
        },
        "w412-dpr1-s0.8": {
          "v138Size": "392x395",
          "kitSize": "392x395",
          "v138Sha256": "4bec0f3034e6ca424ac91afbe1ac2c10c970cbad0369c4fa38c629605ee2cdbb",
          "kitSha256": "d2ea6035700af75ea08706383adad2fc232f9d6f85f9b878576fa126515c0f2d",
          "changed": 159,
          "maxChannelDelta": 12
        },
        "w412-dpr1-s1": {
          "v138Size": "392x463",
          "kitSize": "392x463",
          "v138Sha256": "209590b09db67e1574c90bf503209aad70dbee82de415282b6807a443a2637f4",
          "kitSha256": "061fd5e68f779d3436f353e44505dd341a9925c6c5b07a2c3a50fb8ed422063e",
          "changed": 237,
          "maxChannelDelta": 13
        },
        "w412-dpr1-s1.15": {
          "v138Size": "392x555",
          "kitSize": "392x555",
          "v138Sha256": "d1f7f5c4d7caa3c812452f4b1b2a800bc812b03fab4c351ac5b12764916d09ef",
          "kitSha256": "24f413631c956b8dc0435380834ef4025cdc461d566c67f2c39c5a92f03cb23d",
          "changed": 288,
          "maxChannelDelta": 13
        },
        "w412-dpr1-s1.3": {
          "v138Size": "392x604",
          "kitSize": "392x604",
          "v138Sha256": "1b5c5284d39da632ee04dbaf9055c1c776113d89e5b09e145649816a9e517992",
          "kitSha256": "ae87e621d81f7e3783636cfcf9ac89bc39124d271f8c4d07728bec6c5cb48207",
          "changed": 1729,
          "maxChannelDelta": 36
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "490x494",
          "kitSize": "490x494",
          "v138Sha256": "8c2927b5216fbc840b5b90fae233b5576c9c66f6491f2ca5519c53a35eaca0b2",
          "kitSha256": "e15b96e6ebdb0f8babba08726a80c5ef4fd52b2da12e001f431d820f01028ecb",
          "changed": 2653,
          "maxChannelDelta": 50
        },
        "w412-dpr1.25-s1": {
          "v138Size": "490x579",
          "kitSize": "490x579",
          "v138Sha256": "9cc9bc1cd764b3d1ee68cc17381188ab0c57de9102b0039b2fd46e5dc51e468c",
          "kitSha256": "7ede1200bfb1bbbd11019567a92079f52a4fdaba6cffcb4bc3b3d0b52d432e70",
          "changed": 1277,
          "maxChannelDelta": 12
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "490x694",
          "kitSize": "490x694",
          "v138Sha256": "941111b3fcaed6ccf2d7368d353da6ef76130a8b625cbe8a56fc9228fd8b2e98",
          "kitSha256": "cf6a213184ac20852a7687c2d28fd7ee938551cb5b76ce9609c91d011648c29f",
          "changed": 1868,
          "maxChannelDelta": 13
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "490x755",
          "kitSize": "490x755",
          "v138Sha256": "cfe91cf6e2af80ad48b6e6509aceb415ae56dd4897c0dbbba786c210084af18d",
          "kitSha256": "235deafd8bddd424b6ca34ad9fb3785a44144d2792106c191067e7132922a6b5",
          "changed": 4690,
          "maxChannelDelta": 36
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "588x593",
          "kitSize": "588x593",
          "v138Sha256": "381d444d6f3f2ae189d061f0007b7e24c2548d4fc75b3ac8ad7a9b903f1a8d6b",
          "kitSha256": "f0b107a16b8647c68d14b2766210a99b9b11a60585ef0bb89654b1c8b373153a",
          "changed": 2506,
          "maxChannelDelta": 37
        },
        "w412-dpr1.5-s1": {
          "v138Size": "588x695",
          "kitSize": "588x695",
          "v138Sha256": "709817b8a021c47045e370a384efa30fb916398962995dae8667ee94cd55a8c2",
          "kitSha256": "0da71073979fe5cb888c8c5a5b61545a9580669c8b5131a2b97fcefd859c952b",
          "changed": 1016,
          "maxChannelDelta": 13
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "588x833",
          "kitSize": "588x833",
          "v138Sha256": "9d51de9dce6761b954b2b617a727e4e2112ce324cd6d04b5ac4e478f0ace00f4",
          "kitSha256": "9421810ae3ac886d4d3d215b88f9acd451b53cb7e23d3a5ea2b3021551669cdc",
          "changed": 1698,
          "maxChannelDelta": 21
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "588x906",
          "kitSize": "588x906",
          "v138Sha256": "db12f44c78a920b7b437b3db2bf9ef6aeb342799538220fb29427fef530152ad",
          "kitSha256": "f33ff7dea41babd316fcf099cec9a6a824a06e588b1a4bba047fb4dc82a0b656",
          "changed": 6132,
          "maxChannelDelta": 36
        },
        "w412-dpr2-s0.8": {
          "v138Size": "784x790",
          "kitSize": "784x790",
          "v138Sha256": "e5289bf08449979bacea1e66a5b8cd0b53b93aa0f734a1879f58707329a62416",
          "kitSha256": "a19195641ac84d390c63461b957da1d0229f11b26bfa4aca509c97e45ce0e2a8",
          "changed": 1111,
          "maxChannelDelta": 31
        },
        "w412-dpr2-s1": {
          "v138Size": "784x926",
          "kitSize": "784x926",
          "v138Sha256": "eb7a8ba4d7e9868e7905da37385dafcd31da9e6e4ef0e52bf88a8f3d92c9b297",
          "kitSha256": "57946445978602ec5ece05bc659c18e55e07f87d1309faff3ba03471668c1088",
          "changed": 677,
          "maxChannelDelta": 12
        },
        "w412-dpr2-s1.15": {
          "v138Size": "784x1110",
          "kitSize": "784x1110",
          "v138Sha256": "ceb5d8905b6024978abc6866916b61dea049db665fc5343aded900d213b16c5d",
          "kitSha256": "d877a1fcc3856051350ff82694bedb1a28e744d032376e5d7f2567535a84e253",
          "changed": 865,
          "maxChannelDelta": 12
        },
        "w412-dpr2-s1.3": {
          "v138Size": "784x1208",
          "kitSize": "784x1208",
          "v138Sha256": "91639cc452800bbfab508f646f6badf142c2cacf9af155f504d7dcce4941ec6e",
          "kitSha256": "6f4746fc0dd15727e4665bcee45eb82b83464c99434d08700a4ba4dc1029acf6",
          "changed": 1116,
          "maxChannelDelta": 13
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "396x395",
          "kitSize": "396x395",
          "v138Sha256": "6a8ab54243bbb34ff4dfb8a7a8e8226765a64787886bbbec87cdeab9b21cef24",
          "kitSha256": "2fabc17ccbc383b99209ef13d85ee604bda1947b28145c507990ed5968676773",
          "changed": 159,
          "maxChannelDelta": 12
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "396x463",
          "kitSize": "396x463",
          "v138Sha256": "709551b2a2bb0b4ac5a1b22069dac11f02f2d888f94eb118a68bf4ca71311df3",
          "kitSha256": "c65dfe6e36a20a9ccc43021d985c520c4b641d2587fb9108a35a15c8b1d9bbcf",
          "changed": 237,
          "maxChannelDelta": 13
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "396x555",
          "kitSize": "396x555",
          "v138Sha256": "3b526123eb8bac39a3310bd3ca4f47dc5d194a6ded798629786cfd1f25efd043",
          "kitSha256": "eb16dbed0bd4d93e07d569e367687f26be9b5b8a34bb2451a588a2e7f8f17336",
          "changed": 288,
          "maxChannelDelta": 13
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "396x604",
          "kitSize": "396x604",
          "v138Sha256": "eeb55659dcb00322c448b17121f06d79a89bb07ec9040b8fff57ff199eafbd21",
          "kitSha256": "2a463e6919b39ee77095cdb4fa8e023ecf75fcd377e06a28da756a589e959ae8",
          "changed": 1021,
          "maxChannelDelta": 36
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "495x494",
          "kitSize": "495x494",
          "v138Sha256": "8d114d09009c8abd1d7959727cebfd97c144e1da45d9132839f0b5179111dd46",
          "kitSha256": "aa53fab8a1ae02277d2ec35de27f21f873da19791b8da4aaef85c2cc70080698",
          "changed": 2745,
          "maxChannelDelta": 50
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "495x579",
          "kitSize": "495x579",
          "v138Sha256": "fcc62a497562a4a59d5eb70d043c6e3f433243e9d9832153406ea3b3f005deb8",
          "kitSha256": "0cc1ea3b34cc5fac4a343361142d42d57ea8e0161c2a694d33eb4ab8a8e63253",
          "changed": 1327,
          "maxChannelDelta": 12
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "495x694",
          "kitSize": "495x694",
          "v138Sha256": "64ee7af8c531c4c0e1afbfd15bafcea5539d39e663440d34a9645241d02f8f6e",
          "kitSha256": "9b2468b9351a920d6fafa8e8f1eef3d598ceae092fef46237f92def61c17a835",
          "changed": 1970,
          "maxChannelDelta": 13
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "495x755",
          "kitSize": "495x755",
          "v138Sha256": "d9beec2f8006d085d60df3cf599d31282f0b9d11dc4c08980989941760e74504",
          "kitSha256": "c6f6bcd3b74d3363a1bbb3d65320119d4e4d26b927ac9832eead3e08de6a2b88",
          "changed": 3342,
          "maxChannelDelta": 36
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "594x593",
          "kitSize": "594x593",
          "v138Sha256": "e3607292d440b291915c791d9d8fd0f51bfbaa031c45baedfecc0ed694b5db38",
          "kitSha256": "6ee028b214bc24ca2284e5a99f46fa19c34acbbe683821a6aea69fc6aa49b224",
          "changed": 2524,
          "maxChannelDelta": 37
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "594x695",
          "kitSize": "594x695",
          "v138Sha256": "1594310e3b336bea1b657cb2d81b0a51345cace78373fa52242984c1674000e3",
          "kitSha256": "b6faab48614d4428905af81a507468d63a2e5abdb05fedc256fb03a6646da2dd",
          "changed": 1022,
          "maxChannelDelta": 13
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "594x833",
          "kitSize": "594x833",
          "v138Sha256": "e0c91e1f486b6271eb46482e9a7cbb0650cb12f0d24f3893008c00eed2e7372b",
          "kitSha256": "4201e996d5ac83183be6bebf6b8cb3251ec5da6974ec3f186c5e387c9cf6028a",
          "changed": 1710,
          "maxChannelDelta": 21
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "594x906",
          "kitSize": "594x906",
          "v138Sha256": "611ed13027c3aef1a25db2df19fa01814a6a5afcc865b0af24ae68cd4773b6ae",
          "kitSha256": "f089f7534f9a38c85df51748a1d2208e38fced7ee504a39ad8c5ae0769ba3083",
          "changed": 3971,
          "maxChannelDelta": 36
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "792x790",
          "kitSize": "792x790",
          "v138Sha256": "af0c795c456de3dd22bd1144dd519b6d43d5e1e9d3430d5f530dce98f73509ae",
          "kitSha256": "d2cb3eee647c5eb87b48943721cd432d075f9db07ad97a3e01716369d7f6a0d1",
          "changed": 1111,
          "maxChannelDelta": 31
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "792x926",
          "kitSize": "792x926",
          "v138Sha256": "38a5393b30e92349f2132c2f6dcb6c6bc878cc827a14f41740b49ef587074c23",
          "kitSha256": "ece6eb7eaffa2e6f172c8d6ac144bb9b9db06787d5b88d71d7f4ce9e47230323",
          "changed": 677,
          "maxChannelDelta": 12
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "792x1110",
          "kitSize": "792x1110",
          "v138Sha256": "0561a601382150bf42915bf50b0b4a54684e544cc1e1629c0eb42383e5eda5ee",
          "kitSha256": "9ec7d35eaad8067af889345c4c7bd4a7674c67a9fd658faaa521d9bda6e65bac",
          "changed": 865,
          "maxChannelDelta": 12
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "792x1208",
          "kitSize": "792x1208",
          "v138Sha256": "724dcc1707a0aec045e6d4997f5871a93a8c54a17617b831c0a97a94a8077457",
          "kitSha256": "09fd010995e2aa5108fbf53a028ecc558aab8594492d7188192da4269ecfeee1",
          "changed": 4012,
          "maxChannelDelta": 36
        }
      }
    },
    {
      "id": "a48-loading-pixels",
      "ruling": "Analyst A48 / A27: equal computed values and equal rects with minor raster-only antialiasing delta",
      "cause": "Equal computed values and rects; Chromium scale-2 skeleton rasterization produces a 4-channel-delta subpixel edge difference.",
      "removalTrigger": "permanent",
      "state": "loading",
      "pixels": {
        "w1440-dpr1-s2": {
          "v138Size": "768x134",
          "kitSize": "768x134",
          "v138Sha256": "dae619ceb672656923d0adf21cff8475e05b9b131de3c3f01e31cf71822309bc",
          "kitSha256": "effaeb3b8ce7a9e9a51a2b0c4672d0b75462233bbc6b11f977043e4fee1c3cf2",
          "changed": 22,
          "maxChannelDelta": 4
        },
        "w1280-dpr1-s2": {
          "v138Size": "768x134",
          "kitSize": "768x134",
          "v138Sha256": "2c67d786972dad61f3086f740e7df88d3a002c90786c75904383b76b52a7d7d0",
          "kitSha256": "0a13aa262dc6b7873a4ff209a43f90fe0e2032d99014030007b8d877bb5d6c5b",
          "changed": 22,
          "maxChannelDelta": 4
        },
        "w1024-dpr1-s2": {
          "v138Size": "748x134",
          "kitSize": "748x134",
          "v138Sha256": "032601cc3455025708257fdc86468b25c8731e6372f45b2ac531965e3ce8900d",
          "kitSha256": "dd9fcf64501276ebbde3be10188032a16c695c991b0797d64e6de3599f4e867b",
          "changed": 22,
          "maxChannelDelta": 4
        }
      }
    }
  ],
};
