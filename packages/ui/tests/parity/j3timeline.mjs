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
          "changed": 3334
        },
        "w412-dpr1.25-s1": {
          "v138Size": "458x70",
          "kitSize": "458x80",
          "v138Sha256": "f57838260390bf4f797e97eab0f1a720989adc75150edceb4d706daa18a0f157",
          "kitSha256": "ba6f30e2991718db7082c942c9e6d6d9567f87d586f2e2d9af70a28ede82ee38",
          "changed": 5299
        },
        "w412-dpr1.5-s1": {
          "v138Size": "549x84",
          "kitSize": "549x96",
          "v138Sha256": "fb309396fa6a27ec6bb089d023cf9f73d9d520b01807ce4864646ea99399df0e",
          "kitSha256": "259b57f249c5f013ac3f7c4c302fa3fadaab28c2055403440ec3c64abc5b7f79",
          "changed": 7499
        },
        "w412-dpr2-s1": {
          "v138Size": "732x112",
          "kitSize": "732x128",
          "v138Sha256": "6cea2bc389488f6cdf666f5907e24ca964fe266e1b2eebaf9ad6db666202f892",
          "kitSha256": "18852c284e5ecbf96f5cac5ad6c00dda444c1ac25b58af9f507c277f7fe1e519",
          "changed": 13103
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "370x56",
          "kitSize": "370x64",
          "v138Sha256": "1710d23e2c0274ecb13bcb880668c5d85828965199c55a80e942a0d82eb8113b",
          "kitSha256": "71f4278fb77cf8b68bbca9e5166c7d7a75ca16356f4b712d3c8f73e636f18bbf",
          "changed": 3366
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "463x70",
          "kitSize": "463x80",
          "v138Sha256": "fd8a8bce12d52a6f0b534700953da0ef83355d2c799cf06da85ce04fb5fdd171",
          "kitSha256": "7c3747304b5ee97853dec99cbc35a4d886f0b356648c56c145d92e1807d008ca",
          "changed": 5316
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "555x84",
          "kitSize": "555x96",
          "v138Sha256": "7cb7c7b361411a1f6d1763082ff0f015c3eb5465a06a1224ea0263f11875b494",
          "kitSha256": "75d9e20edcffc58f16d549e39792eaf836207516f7828ed9dd9f9bc8c73f35d3",
          "changed": 7571
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "740x112",
          "kitSize": "740x128",
          "v138Sha256": "330271b1a04d2c8a7f4bbe592e1e5ae4475ae74ed14f16cddc8967c487ee03b3",
          "kitSha256": "d062080bc42264cb1219f1551336955a6c86825c8435710e68dd915c89c2c3fd",
          "changed": 13231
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
      "ruling": "Analyst A377 (#810, A372, A15): permanent, stepper-list state at 412 px only. Values from hosted run 51555101535, equal bytes in run 51558790436. At touch, dpr 1, two exact kit forms (A390, A409): seen in runs 51563092188 and 51576265841",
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
          "changed": 5360
        },
        "w412-dpr1.25-s2": {
          "v138Size": "458x100",
          "kitSize": "458x110",
          "v138Sha256": "fb145675eceb032934cd18fa0718277fbc45e2b970a130895d41db8b65de53f1",
          "kitSha256": "5638e3d98afb0e15d345ab56c24070a394c149ad841b612c079776647b9e6813",
          "changed": 8311
        },
        "w412-dpr1.5-s2": {
          "v138Size": "549x120",
          "kitSize": "549x132",
          "v138Sha256": "87a6dc378c5365a8bf0bb0f2ec5a57aec473385f7783b83e607e1692d89e9000",
          "kitSha256": "1a8c132538322751b0870fa4478bb275763b71c39cfed311c6d11e021c61f3d4",
          "changed": 11744
        },
        "w412-dpr2-s2": {
          "v138Size": "732x160",
          "kitSize": "732x176",
          "v138Sha256": "3ff7ed6d1df318259b7cef29a5d7fe3fbfef06500c83707bfd4b70e1c0298ec0",
          "kitSha256": "905bc5c12e57bf65f136e1e2bb1a8d20b1db2174b4b73d4ef552cdd3123fc660",
          "changed": 20033
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "370x80",
          "kitSize": "370x88",
          "v138Sha256": "067fa3a00f6d6f4a8ea63f07206b6f2e447e0dd9217c8613f9acf1e00ec43822",
          "kitSha256": [
            "02cf4cc34b16b2c2a3b72e294249ee26e4eadb35030d99bc6be737fd120bda29",
            "d6c93aeff60ea9ee96b9cbce68043a87ee208a22eda86a155fc8056586b3300c"
          ],
          "changed": [5392, 5404]
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "463x100",
          "kitSize": "463x110",
          "v138Sha256": "f0946c457147e5323f9b320bdddd25d342e808c0daeb8594271e304b895b22ce",
          "kitSha256": "2593508feb2534f37abbf7406fb9fec5247bb251f82aaf95fbd7b378a1ee0447",
          "changed": 8335
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "555x120",
          "kitSize": "555x132",
          "v138Sha256": "86decc2bf6ea2b93749701a31918ae1e99e6a8e700ff163f7266e59a1679093b",
          "kitSha256": "b1847c3f4a3d6df581af27b275edcb60b65b9ddcea53c139e16f656ea9fe791f",
          "changed": 11841
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "740x160",
          "kitSize": "740x176",
          "v138Sha256": "c4205de5b963973f6475264a7e365207c565daf24d51372e74e42cc3abb250c1",
          "kitSha256": "3c82fe1dbb8623e1e49dba82212eafcd1036f2398f59b9761fcb76ad6d2715cd",
          "changed": 20161
        }
      }
    },
    {
      "id": "a377-stepper-list-s1p15-w412-root-height",
      "ruling": "Analyst A377, A381 (#810, A372, A15): permanent, stepper-list state at 412 px only. Values from hosted run 51560810195, equal bytes in run 51560815955",
      "cause": "A377 (A372, A15): v1.38's docs page sets row-gap 0 on lists (html:6533); the stepper's own gap is 8 px (html:2016)",
      "removalTrigger": "permanent",
      "state": "stepper-list",
      "scale": 1.15,
      "width": 412,
      "part": "root",
      "property": "height",
      "v138": 48,
      "kit": 56
    },
    {
      "id": "a377-stepper-list-s1p15-w412-pixels",
      "ruling": "Analyst A377, A381 (#810, A372, A15): permanent, stepper-list state at 412 px only. Values from hosted run 51560810195, equal bytes in run 51560815955. At touch, dpr 1, two exact kit forms (A390): both seen on one head in runs 51563092188, 51566193310 and 51566212676",
      "cause": "A377 (A372, A15): v1.38's docs page sets row-gap 0 on lists (html:6533); the stepper's own gap is 8 px (html:2016)",
      "removalTrigger": "permanent",
      "state": "stepper-list",
      "scale": 1.15,
      "pixels": {
        "w412-dpr1-s1.15": {
          "v138Size": "366x56",
          "kitSize": "366x64",
          "v138Sha256": "df23c0ba0a84579abc91a7deb7e65d34240941511c55ac0afef02c36f97a73dc",
          "kitSha256": "e940a707bc3941f112305414726f8874d115782929843a65e4a047f66faf38b6",
          "changed": 3394
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "458x70",
          "kitSize": "458x80",
          "v138Sha256": "ac4e92a33500ea4f7241743e671ca9a467922b9fcf359a737e21530aa42232ca",
          "kitSha256": "4e0d0b3e50f2c35c5878f7de8188bbf743dd6902f4b3d51aedc64022c7df76ea",
          "changed": 5409
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "549x84",
          "kitSize": "549x96",
          "v138Sha256": "ab8ab57476527dbb017478f11fbf6801ed251ab43f30d8d9be4b1201acfb593b",
          "kitSha256": "d702c9fc59dd7c217df96282264df84a0fab3674b21e886b2d1690c1717e9ca1",
          "changed": 7622
        },
        "w412-dpr2-s1.15": {
          "v138Size": "732x112",
          "kitSize": "732x128",
          "v138Sha256": "627c5d6f7b339116d796f46b1aaaad04efca9adb5d45f757e28bcf8b99a6787d",
          "kitSha256": "d57d032d1d8e3053b9c732ba354e692a84ac56fe0e279cc95371096978624cb0",
          "changed": 13359
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "370x56",
          "kitSize": "370x64",
          "v138Sha256": "02227c54dd04dcf00086badcc8c54fe75b989ba7916d969fc9a3c6e4f874b12e",
          "kitSha256": [
            "c5aff6fb69dcc6a47af743716edf1099fe0079ea9ede9e0b511fa6eaa1920534",
            "b2c973a277d7e2c2bddcc911273a6ba1061cb8b2fa4ecc71c97e9b400aa56ddc"
          ],
          "changed": [3438, 3426]
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "463x70",
          "kitSize": "463x80",
          "v138Sha256": "89612b35cfd7483b68a9ab409687d22478e9e71958aad2e9319aea3edae1a676",
          "kitSha256": "7e4dd362e1697ef7f825cafad5c4d3105b4fd41bc6dee938f91c84c3ca0b4f23",
          "changed": 5428
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "555x84",
          "kitSize": "555x96",
          "v138Sha256": "ff99cbf1ff5e80d04937c3a1714e15a0e678883a98831df0a7746245df914064",
          "kitSha256": "ba574caf8d516d26d4728d42b1b69ca664ef7ef1a6eafb52b615ee6b3bc5e801",
          "changed": 7694
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "740x112",
          "kitSize": "740x128",
          "v138Sha256": "042d6b56ad91078169da6d5155118f72ae305ddf97c5ee76e840a9dca681f08f",
          "kitSha256": "d682a34a6e551e4b5cd699d99f6e7dba3dacc217d95b3f4588dd817ea0e69923",
          "changed": 13487
        }
      }
    },
    {
      "id": "a377-stepper-list-s1p3-w412-root-height",
      "ruling": "Analyst A377, A381 (#810, A372, A15): permanent, stepper-list state at 412 px only. Values from hosted run 51560810195, equal bytes in run 51560815955",
      "cause": "A377 (A372, A15): v1.38's docs page sets row-gap 0 on lists (html:6533); the stepper's own gap is 8 px (html:2016)",
      "removalTrigger": "permanent",
      "state": "stepper-list",
      "scale": 1.3,
      "width": 412,
      "part": "root",
      "property": "height",
      "v138": 48,
      "kit": 56
    },
    {
      "id": "a377-stepper-list-s1p3-w412-pixels",
      "ruling": "Analyst A377, A381 (#810, A372, A15): permanent, stepper-list state at 412 px only. Values from hosted run 51560810195, equal bytes in run 51560815955. At touch, dpr 1, two exact kit forms (A390): both seen on one head in runs 51563092188, 51566193310 and 51566212676",
      "cause": "A377 (A372, A15): v1.38's docs page sets row-gap 0 on lists (html:6533); the stepper's own gap is 8 px (html:2016)",
      "removalTrigger": "permanent",
      "state": "stepper-list",
      "scale": 1.3,
      "pixels": {
        "w412-dpr1-s1.3": {
          "v138Size": "366x56",
          "kitSize": "366x64",
          "v138Sha256": "77feab27581a4ebc1993cce68461224b3d151749fb29659941a74adcec397d00",
          "kitSha256": "009752c1638546c6b91183b4c9a4f9ba87eb8c08e55ff6da15e8b078400273d2",
          "changed": 3468
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "458x70",
          "kitSize": "458x80",
          "v138Sha256": "251b3f7ac8263a6df119d595ad9a0d34cfa76f366a788ab2d3c137fde53b86ab",
          "kitSha256": "542b699a1bcf8fe4c544bffa2176431742431ef8fe08bea762b2c67504eae37d",
          "changed": 5490
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "549x84",
          "kitSize": "549x96",
          "v138Sha256": "67df430e63dad804d27709dc1d9436ba513c48443a539fa36ebdb716d4fe80c0",
          "kitSha256": "4c2553192a0106b0263ffcde4d553a41260194a05b7cfe6fcfdaf972c00181da",
          "changed": 7725
        },
        "w412-dpr2-s1.3": {
          "v138Size": "732x112",
          "kitSize": "732x128",
          "v138Sha256": "31d1ea8deedaa2d6826259cbc503ab7d1031e70af7ad7709acbfbb2fde9594b0",
          "kitSha256": "ad3bfae1ad2e966779df8402e61bb8e36049f4b1cc46affe6eb61797dd0fe8b8",
          "changed": 13504
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "370x56",
          "kitSize": "370x64",
          "v138Sha256": "ddf7ab812336111ba40db2f2cb40c996f53aff37a76307586890c7c33dad3dc6",
          "kitSha256": [
            "374c43c7536d82670c2023512dd61d79bb58bfd073ff99ca01f03d31aa61711e",
            "fac9007df0dc051ee356fd46bf0bf34a25cda8d657a84b678298bd03e20e665e"
          ],
          "changed": [3510, 3500]
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "463x70",
          "kitSize": "463x80",
          "v138Sha256": "dc9a99c66cc6304532fb15115f783665b391b73457e3c05a26e65013157a5f01",
          "kitSha256": "286c50c9e63cc21d6a46493eb43d1a17824de537912821308743fb57045a455f",
          "changed": 5494
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "555x84",
          "kitSize": "555x96",
          "v138Sha256": "e927bd6e012109a36c03f82113648893a08c44bce6003a95602106c873225cad",
          "kitSha256": "34bffb64b85dcaeb3815f9dc8ee5dfbd257ff6b21533e71e54c65b57bfd16ee7",
          "changed": 7783
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "740x112",
          "kitSize": "740x128",
          "v138Sha256": "709548bd5157a9097b6de613955181124887215a317afbaf1063864c58749ce5",
          "kitSha256": "ac4de33f7fd1e15c604c5107323aca05802750e30117d0ce712e39bea965cf53",
          "changed": 13632
        }
      }
    }
  ],
};
