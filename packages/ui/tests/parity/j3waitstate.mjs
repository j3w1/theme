// J3WaitState against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 36 lists one state: waiting (centred), governed by Analyst A35 / decision 287 (centred both ways,
// 32 ch measure). In docs-site-v1.38.html, html:4491 targeted .j3-wait while layout.js:68 rendered .j3-notice.wait,
// leaving the v1.38 specimen left-aligned; that layout/pixel diff is allow-listed under A35 / decision 287 below.
// The 0.015625 px status width delta (167 vs 166.984375) from shipped C0 J3Status's `height: calc(9em / 11.5)` glyph
// is left reported and not allow-listed.
const A35 = "Analyst A35 / decision 287: J3WaitState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.wait";
const v138 = "#states .usage-spec[data-example=J3WaitState] > .j3-notice.wait";
const kit = "#parity-waitstate";

export default {
  id: "j3waitstate",
  route: "/components/j3waitstate/",
  v138: { hash: "j3waitstate" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3WaitState",
    props: { id: "parity-waitstate" },
    width: "container",
  },
  parts: {
    root: ":scope",
    status: ".j3-status",
    message: "strong + span",
  },
  states: {
    waiting: {
      inventory: "waiting (centred)",
      drive: "rest",
      v138,
      kit,
      props: { state: "waiting", title: "Awaiting confirmation", message: "Lin is reviewing the shipment." },
    },
  },
  allow: [
    {
      ruling: A35,
      state: "waiting",
      pixels: {
        "w1440-dpr1-s1": { v138Size: "742x64", kitSize: "742x64", v138Sha256: "93b63d79bcf4fb22540491f370b109e2c90aadfc11bad8e5d1aa7b3be6da931a", kitSha256: "e1c0ad62be359c2c9fb547b1ae8037677e6bed964083ee805ae15fa664097f95", changed: 6830 },
        "w1280-dpr1-s1": { v138Size: "742x64", kitSize: "742x64", v138Sha256: "93b63d79bcf4fb22540491f370b109e2c90aadfc11bad8e5d1aa7b3be6da931a", kitSha256: "e1c0ad62be359c2c9fb547b1ae8037677e6bed964083ee805ae15fa664097f95", changed: 6830 },
        "w1024-dpr1-s1": { v138Size: "722x64", kitSize: "722x64", v138Sha256: "bb6ab747d7fa679914dc55e4a7ecf3f154729ccd0228cad60fce2280ab4b9e15", kitSha256: "bf3ce72be68d344e1dbe39d03672457332d0f38a34d8430e5a2c862d17093164", changed: 6830 },
        "w412-dpr1-s1": { v138Size: "370x64", kitSize: "370x64", v138Sha256: "ccbd6805524c931a18fa3b96f1a49b95f21d983e55806fbe4247d0eaa405f396", kitSha256: "df6f502da8d5ea9cd282a421fb021049fc943d082b7da1acb9ea348e12dad824", changed: 4322 },
      },
    },
  ],
};
