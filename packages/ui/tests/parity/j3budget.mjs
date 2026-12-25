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
      props: { label: "Monthly freight budget", spent: 18400, limit: 26000, currency: "USD", period: "Dec 2026 · day 14 of 31", pacePct: 55 },
    },
    nearLimit: {
      inventory: "Near limit · bar",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { label: "Customs brokerage", spent: 8400, limit: 9500, currency: "USD", period: "Dec 2026 · day 14 of 31", variant: "bar", pacePct: 60 },
    },
    overBudget: {
      inventory: "Over budget · ring",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { label: "Urgent air courier", spent: 5400, limit: 4500, currency: "USD", period: "Dec 2026 · day 14 of 31", variant: "ring" },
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
