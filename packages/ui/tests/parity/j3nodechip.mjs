// J3NodeChip against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 21 has one state rendered via #states .usage-spec[data-example=J3NodeChip] > button.j3-node
// (Usage.vue:507-511: density="compact", state="working", selected=false, with title/state/time/meta/counts slots).
// Analyst A44 (WCAG 1.4.4 / star 343): at scale 2 (24 px), "Documentation reviewer" (317.88 px) wraps inside the 320 px
// compact card (208 px height, zero horizontal overflow) instead of v1.38's overflowing 176 px single-line title; scales 0.8-1.3 match 0 px.
const v138 = "#states .usage-spec[data-example=J3NodeChip] > button.j3-node";
const kit = "#pg-nodechip";
const A44 = "Analyst A44 (permanent, WCAG 1.4.4 / star 343): standalone compact J3NodeChip wraps 200%-scaled title inside 320 px box instead of overflowing horizontally";
const A44_CAUSE = "At text scale 2 (24 px), standalone compact J3NodeChip wraps 'Documentation reviewer' onto two lines (208 px height, zero inner horizontal overflow) instead of v1.38's overflowing 176 px card per WCAG 1.4.4 / Analyst A44.";

export default {
  id: "j3nodechip",
  route: "/components/j3nodechip/",
  v138: { hash: "j3nodechip" },
  kit: {
    fixture: "/tests/browser/parity-graph.ts",
    component: "J3NodeChip",
    props: {},
    width: "container",
  },
  parts: {
    root: ":scope",
    body: ".j3-node-body, .j3-node-chip-body",
  },
  states: {
    default: {
      inventory: "Default",
      drive: "rest",
      v138,
      kit,
    },
  },
  allow: [
    {
      id: "a44-s2-root-height",
      ruling: A44,
      cause: A44_CAUSE,
      removalTrigger: "permanent",
      state: "default",
      scale: 2,
      part: "root",
      property: "height",
      v138: 176,
      kit: 208,
    },
    {
      id: "a44-s2-body-height",
      ruling: A44,
      cause: A44_CAUSE,
      removalTrigger: "permanent",
      state: "default",
      scale: 2,
      part: "body",
      property: "height",
      v138: 176,
      kit: 208,
    },
    {
      id: "a44-s2-pixels",
      ruling: A44,
      cause: A44_CAUSE,
      removalTrigger: "permanent",
      state: "default",
      scale: 2,
      pixels: {
        "w1440-dpr1-s2": {
          v138Size: "328x184",
          kitSize: "328x216",
          v138Sha256: "a5f1cf84adab7d2213b86dae1e5c2d41367c483198fed51e33dad4a2678d99e6",
          kitSha256: "222de1d6c0b9cc7e836206edde68016280b4340eaff57c05e3c83c3ecb394ca6",
          changed: 22625,
        },
        "w1440-dpr1.25-s2": {
          v138Size: "410x230",
          kitSize: "410x270",
          v138Sha256: "4b15a9eb8be3017885291b21cc94b6a35ed9ed08b8ae516db28fe767bc2805f9",
          kitSha256: "432b1bdeecd1aad3a1c90449de1ffe8853baeff75a76d683e4591e176aad07d1",
          changed: 35191,
        },
        "w1440-dpr1.5-s2": {
          v138Size: "492x276",
          kitSize: "492x324",
          v138Sha256: "34bda9fe0d8e886c3817f8d451f45d256ebc7fce388eced9130dbf602b38e961",
          kitSha256: "09b6b449d99413adc64d47f44d36d1e736ec44d2ea497fa2f6424edbfd420764",
          changed: 49341,
        },
        "w1440-dpr2-s2": {
          v138Size: "656x368",
          kitSize: "656x432",
          v138Sha256: "729431b834c17c0ac2c5616d9d63dbb0df5b2cbd7174f71afc4dfbcc57babb56",
          kitSha256: "fbe6d989bb5446d06011855784e6ccaf068ae37c1146aeb470d8b5aa42a61747",
          changed: 85382,
        },
        "w1280-dpr1-s2": {
          v138Size: "328x184",
          kitSize: "328x216",
          v138Sha256: "a5f1cf84adab7d2213b86dae1e5c2d41367c483198fed51e33dad4a2678d99e6",
          kitSha256: "222de1d6c0b9cc7e836206edde68016280b4340eaff57c05e3c83c3ecb394ca6",
          changed: 22625,
        },
        "w1280-dpr1.25-s2": {
          v138Size: "410x230",
          kitSize: "410x270",
          v138Sha256: "49588bb51c617720f257daade42549eda0241fad74bf7962f4188dec4b44d1ee",
          kitSha256: "36226d147e654d752d90e959785c6109575091f7359e2ba285ae38268ee9125e",
          changed: 35191,
        },
        "w1280-dpr1.5-s2": {
          v138Size: "492x276",
          kitSize: "492x324",
          v138Sha256: "0c4f20cc1fedc3a704289f553b825a016db75dda7cbf18136c4376d2e8fc991c",
          kitSha256: "27911250e0d8362ec9ae4ce43f7d4519644ff7a9fcd741589c47b32963731b15",
          changed: 49341,
        },
        "w1280-dpr2-s2": {
          v138Size: "656x368",
          kitSize: "656x432",
          v138Sha256: "729431b834c17c0ac2c5616d9d63dbb0df5b2cbd7174f71afc4dfbcc57babb56",
          kitSha256: "fbe6d989bb5446d06011855784e6ccaf068ae37c1146aeb470d8b5aa42a61747",
          changed: 85382,
        },
        "w1024-dpr1-s2": {
          v138Size: "328x184",
          kitSize: "328x216",
          v138Sha256: "a5f1cf84adab7d2213b86dae1e5c2d41367c483198fed51e33dad4a2678d99e6",
          kitSha256: "222de1d6c0b9cc7e836206edde68016280b4340eaff57c05e3c83c3ecb394ca6",
          changed: 22625,
        },
        "w1024-dpr1.25-s2": {
          v138Size: "410x230",
          kitSize: "410x270",
          v138Sha256: "49588bb51c617720f257daade42549eda0241fad74bf7962f4188dec4b44d1ee",
          kitSha256: "36226d147e654d752d90e959785c6109575091f7359e2ba285ae38268ee9125e",
          changed: 35191,
        },
        "w1024-dpr1.5-s2": {
          v138Size: "492x276",
          kitSize: "492x324",
          v138Sha256: "0c4f20cc1fedc3a704289f553b825a016db75dda7cbf18136c4376d2e8fc991c",
          kitSha256: "27911250e0d8362ec9ae4ce43f7d4519644ff7a9fcd741589c47b32963731b15",
          changed: 49341,
        },
        "w1024-dpr2-s2": {
          v138Size: "656x368",
          kitSize: "656x432",
          v138Sha256: "729431b834c17c0ac2c5616d9d63dbb0df5b2cbd7174f71afc4dfbcc57babb56",
          kitSha256: "fbe6d989bb5446d06011855784e6ccaf068ae37c1146aeb470d8b5aa42a61747",
          changed: 85382,
        },
        "w412-dpr1-s2": {
          v138Size: "328x184",
          kitSize: "328x216",
          v138Sha256: "a5f1cf84adab7d2213b86dae1e5c2d41367c483198fed51e33dad4a2678d99e6",
          kitSha256: "222de1d6c0b9cc7e836206edde68016280b4340eaff57c05e3c83c3ecb394ca6",
          changed: 22625,
        },
        "w412-dpr1.25-s2": {
          v138Size: "410x230",
          kitSize: "410x270",
          v138Sha256: "9d5a2aa2fb5d003552080880ceaa4c2838efa3d223320973e8b326bd46dd8468",
          kitSha256: "73dd8e972f812e68cf4723f40f8718bb80dbd9fc44ae8008ccb452bdacfaeb5f",
          changed: 35191,
        },
        "w412-dpr1.5-s2": {
          v138Size: "492x276",
          kitSize: "492x324",
          v138Sha256: "efd3850929bde91a55efb68ed1d971a509b844621e7a9f01c68fdd228fd2edd1",
          kitSha256: "d9a5d9d0b891d946a3f3ddd4c8bd5e5eb2f7b4c08bd8b9fd1861fa2c939545f2",
          changed: 49593,
        },
        "w412-dpr2-s2": {
          v138Size: "656x368",
          kitSize: "656x432",
          v138Sha256: "929bbe3b5cfcf9fa0ba6d6a06bef46c421d55bae28b6786b8628096b23fae9fb",
          kitSha256: "fbe6d989bb5446d06011855784e6ccaf068ae37c1146aeb470d8b5aa42a61747",
          changed: 85382,
        },
        "w412-touch-dpr1-s2": {
          v138Size: "328x184",
          kitSize: "328x216",
          v138Sha256: "a5f1cf84adab7d2213b86dae1e5c2d41367c483198fed51e33dad4a2678d99e6",
          kitSha256: "222de1d6c0b9cc7e836206edde68016280b4340eaff57c05e3c83c3ecb394ca6",
          changed: 22625,
        },
        "w412-touch-dpr1.25-s2": {
          v138Size: "410x230",
          kitSize: "410x270",
          v138Sha256: "9d5a2aa2fb5d003552080880ceaa4c2838efa3d223320973e8b326bd46dd8468",
          kitSha256: "73dd8e972f812e68cf4723f40f8718bb80dbd9fc44ae8008ccb452bdacfaeb5f",
          changed: 35191,
        },
        "w412-touch-dpr1.5-s2": {
          v138Size: "492x276",
          kitSize: "492x324",
          v138Sha256: "a7f0f10e5c5f595d5e57264f29de5adadd21734c5d58a9b8a71b30f50adca84f",
          kitSha256: "271487fc4c9f1414ba767267c8eab138724a8ac4137c58818736ba1d5d0c6a51",
          changed: 49593,
        },
        "w412-touch-dpr2-s2": {
          v138Size: "656x368",
          kitSize: "656x432",
          v138Sha256: "729431b834c17c0ac2c5616d9d63dbb0df5b2cbd7174f71afc4dfbcc57babb56",
          kitSha256: "fbe6d989bb5446d06011855784e6ccaf068ae37c1146aeb470d8b5aa42a61747",
          changed: 85382,
        },
      },
    },
  ],
};
