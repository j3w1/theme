// J3Timeline against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 10 draws Done node, Current node and Pending node in the page's States card (#states) via
// state-demo.js:80: `{ progress: true, items: [items[i]], current: "Verifying" }`.
// The stepper in the component examples (Examples.vue:292) holds finished, current and open steps together, because a
// finished step looks different before the current one (A364, #810). The live example's progress list is not a state:
// the docs page sets row-gap 0 on every list in its page sections (html:6533), which is page layout and not the
// component's 8 px gap. timeline.spec.mjs checks its ring, and the gallery-timeline page compare draws the same list.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-timeline`;
const kit = "#parity-timeline";

export default {
  id: "j3timeline",
  route: "/components/j3timeline/",
  v138: { hash: "j3timeline" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Timeline",
    props: { id: "parity-timeline", progress: true, current: "Verifying" },
    width: "container",
  },
  parts: {
    root: ":scope",
    item: ":scope > li:first-child",
  },
  states: {
    done: {
      inventory: "Done node",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { items: [{ id: "Published", label: "Published", node: "done" }] },
    },
    current: {
      inventory: "Current node",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { items: [{ id: "Verifying", label: "Verifying" }] },
    },
    pending: {
      inventory: "Pending node",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { items: [{ id: "Notify", label: "Notify", node: "pending" }] },
    },
    "stepper-list": {
      inventory: "Stepper: finished, current and open steps",
      drive: "rest",
      v138: "#examples .case-example > .j3-stack > .j3-timeline.j3-steps",
      kit,
      parts: { currentItem: ":scope > li:nth-child(3)", openItem: ":scope > li:nth-child(4)" },
      props: {
        progress: false,
        stepper: true,
        current: "Review",
        items: ["Plan", "Build", "Review", "Ship"].map((id) => ({ id, label: id })),
      },
    },
  },
  allow: [
    {
      "id": "a377-stepper-list-s1-w412-root-height",
      "ruling": "Analyst A377 (#810, A372, A15): permanent, stepper-list state at 412 px only. Values from hosted run 51555101535, equal bytes in run 51558790436",
      "cause": "A377 (A372, A15): v1.38's docs page sets row-gap 0 on lists (html:6533); the stepper's own gap is 8 px (html:2016)",
      "removalTrigger": "permanent",
      "state": "stepper-list",
      "scale": 1,
      "width": 412,
      "part": "root",
      "property": "height",
      "v138": 48,
      "kit": 56
    },
    {
      "id": "a377-stepper-list-s1-w412-pixels",
      "ruling": "Analyst A377 (#810, A372, A15): permanent, stepper-list state at 412 px only. Values from hosted run 51555101535, equal bytes in run 51558790436",
      "cause": "A377 (A372, A15): v1.38's docs page sets row-gap 0 on lists (html:6533); the stepper's own gap is 8 px (html:2016)",
      "removalTrigger": "permanent",
      "state": "stepper-list",
      "scale": 1,
      "pixels": {
        "w412-dpr1-s1": {
          "v138Size": "366x56",
          "kitSize": "366x64",
          "v138Sha256": "d7ed65139dc8f32ec73f7d9c879a28abcdc978af137d2b0f14c06d1d6b9ace50",
          "kitSha256": "e12f7e1fa8dbf2983bd3cd7f30c64a6e4c17a2cd581b2155d1075408f208a498",
          "changed": 3334,
          "maxChannelDelta": 255
        },
        "w412-dpr1.25-s1": {
          "v138Size": "458x70",
          "kitSize": "458x80",
          "v138Sha256": "f57838260390bf4f797e97eab0f1a720989adc75150edceb4d706daa18a0f157",
          "kitSha256": "ba6f30e2991718db7082c942c9e6d6d9567f87d586f2e2d9af70a28ede82ee38",
          "changed": 5299,
          "maxChannelDelta": 255
        },
        "w412-dpr1.5-s1": {
          "v138Size": "549x84",
          "kitSize": "549x96",
          "v138Sha256": "fb309396fa6a27ec6bb089d023cf9f73d9d520b01807ce4864646ea99399df0e",
          "kitSha256": "259b57f249c5f013ac3f7c4c302fa3fadaab28c2055403440ec3c64abc5b7f79",
          "changed": 7499,
          "maxChannelDelta": 255
        },
        "w412-dpr2-s1": {
          "v138Size": "732x112",
          "kitSize": "732x128",
          "v138Sha256": "6cea2bc389488f6cdf666f5907e24ca964fe266e1b2eebaf9ad6db666202f892",
          "kitSha256": "18852c284e5ecbf96f5cac5ad6c00dda444c1ac25b58af9f507c277f7fe1e519",
          "changed": 13103,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "370x56",
          "kitSize": "370x64",
          "v138Sha256": "1710d23e2c0274ecb13bcb880668c5d85828965199c55a80e942a0d82eb8113b",
          "kitSha256": "71f4278fb77cf8b68bbca9e5166c7d7a75ca16356f4b712d3c8f73e636f18bbf",
          "changed": 3366,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "463x70",
          "kitSize": "463x80",
          "v138Sha256": "fd8a8bce12d52a6f0b534700953da0ef83355d2c799cf06da85ce04fb5fdd171",
          "kitSha256": "7c3747304b5ee97853dec99cbc35a4d886f0b356648c56c145d92e1807d008ca",
          "changed": 5316,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "555x84",
          "kitSize": "555x96",
          "v138Sha256": "7cb7c7b361411a1f6d1763082ff0f015c3eb5465a06a1224ea0263f11875b494",
          "kitSha256": "75d9e20edcffc58f16d549e39792eaf836207516f7828ed9dd9f9bc8c73f35d3",
          "changed": 7571,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "740x112",
          "kitSize": "740x128",
          "v138Sha256": "330271b1a04d2c8a7f4bbe592e1e5ae4475ae74ed14f16cddc8967c487ee03b3",
          "kitSha256": "d062080bc42264cb1219f1551336955a6c86825c8435710e68dd915c89c2c3fd",
          "changed": 13231,
          "maxChannelDelta": 255
        }
      }
    },
    {
      "id": "a377-stepper-list-s2-w412-root-height",
      "ruling": "Analyst A377 (#810, A372, A15): permanent, stepper-list state at 412 px only. Values from hosted run 51555101535, equal bytes in run 51558790436",
      "cause": "A377 (A372, A15): v1.38's docs page sets row-gap 0 on lists (html:6533); the stepper's own gap is 8 px (html:2016)",
      "removalTrigger": "permanent",
      "state": "stepper-list",
      "scale": 2,
      "width": 412,
      "part": "root",
      "property": "height",
      "v138": 72,
      "kit": 80
    },
    {
      "id": "a377-stepper-list-s2-w412-pixels",
      "ruling": "Analyst A377 (#810, A372, A15): permanent, stepper-list state at 412 px only. Values from hosted run 51555101535, equal bytes in run 51558790436",
      "cause": "A377 (A372, A15): v1.38's docs page sets row-gap 0 on lists (html:6533); the stepper's own gap is 8 px (html:2016)",
      "removalTrigger": "permanent",
      "state": "stepper-list",
      "scale": 2,
      "pixels": {
        "w412-dpr1-s2": {
          "v138Size": "366x80",
          "kitSize": "366x88",
          "v138Sha256": "cd2f62da09dfec7af863d867fbb00ef856557a5a718838782c7fef91baa3878f",
          "kitSha256": "5862eaf8ab496a0f13f3eaa400738a3f617ded5f2c773fdfcc3e4d24b576033e",
          "changed": 5360,
          "maxChannelDelta": 255
        },
        "w412-dpr1.25-s2": {
          "v138Size": "458x100",
          "kitSize": "458x110",
          "v138Sha256": "fb145675eceb032934cd18fa0718277fbc45e2b970a130895d41db8b65de53f1",
          "kitSha256": "5638e3d98afb0e15d345ab56c24070a394c149ad841b612c079776647b9e6813",
          "changed": 8311,
          "maxChannelDelta": 255
        },
        "w412-dpr1.5-s2": {
          "v138Size": "549x120",
          "kitSize": "549x132",
          "v138Sha256": "87a6dc378c5365a8bf0bb0f2ec5a57aec473385f7783b83e607e1692d89e9000",
          "kitSha256": "1a8c132538322751b0870fa4478bb275763b71c39cfed311c6d11e021c61f3d4",
          "changed": 11744,
          "maxChannelDelta": 255
        },
        "w412-dpr2-s2": {
          "v138Size": "732x160",
          "kitSize": "732x176",
          "v138Sha256": "3ff7ed6d1df318259b7cef29a5d7fe3fbfef06500c83707bfd4b70e1c0298ec0",
          "kitSha256": "905bc5c12e57bf65f136e1e2bb1a8d20b1db2174b4b73d4ef552cdd3123fc660",
          "changed": 20033,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "370x80",
          "kitSize": "370x88",
          "v138Sha256": "067fa3a00f6d6f4a8ea63f07206b6f2e447e0dd9217c8613f9acf1e00ec43822",
          "kitSha256": "02cf4cc34b16b2c2a3b72e294249ee26e4eadb35030d99bc6be737fd120bda29",
          "changed": 5392,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "463x100",
          "kitSize": "463x110",
          "v138Sha256": "f0946c457147e5323f9b320bdddd25d342e808c0daeb8594271e304b895b22ce",
          "kitSha256": "2593508feb2534f37abbf7406fb9fec5247bb251f82aaf95fbd7b378a1ee0447",
          "changed": 8335,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "555x120",
          "kitSize": "555x132",
          "v138Sha256": "86decc2bf6ea2b93749701a31918ae1e99e6a8e700ff163f7266e59a1679093b",
          "kitSha256": "b1847c3f4a3d6df581af27b275edcb60b65b9ddcea53c139e16f656ea9fe791f",
          "changed": 11841,
          "maxChannelDelta": 255
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "740x160",
          "kitSize": "740x176",
          "v138Sha256": "c4205de5b963973f6475264a7e365207c565daf24d51372e74e42cc3abb250c1",
          "kitSha256": "3c82fe1dbb8623e1e49dba82212eafcd1036f2398f59b9761fcb76ad6d2715cd",
          "changed": 20161,
          "maxChannelDelta": 255
        }
      }
    }
  ],
};
