// J3ActivityRow against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 8: rest and hover states of the real #example J3ActivityRow specimen (failed state with Retry button).
//
// Rulings (Analyst A47, A56, A63):
// - A47: standalone unread has no v1.38 specimen and is verified in lists.test.ts and lists.spec.mjs.
// - A56 (2a, permanent, WCAG 1.4.4 / A44): at scale 2 on narrow widths (w412 and w412-touch), title wraps instead of
//   clipping to one line (scales 0.8 and 1 stay exact).
// - A63: fixed .j3-activity-row > .j3-row-actions wrapper to display:block + line-height + vertical-align:middle button,
//   removing all temporary #357 Retry allowances (before: 32, after: 0).
// - #354/#395 (msg_e9a3ee1c9822): removed all 8 interim A59(b) placement pins (before: 8, after: 0).
const v138Row = "#example .usage-spec[data-example=J3ActivityRow] > .j3-data-row";
const kitRow = "#pl-activity-failed";

export default {
  id: "j3activityrow",
  route: "/components/j3activityrow/",
  v138: { hash: "j3activityrow" },
  kit: {
    fixture: "/tests/browser/parity-lists.ts",
    component: "J3ActivityRow",
    props: {},
    width: "container",
  },
  parts: {
    root: ":scope",
    title: ".j3-row-content > strong",
    meta: ".j3-row-content > small",
    end: ".j3-end",
    time: ".j3-end > small",
  },
  states: {
    rest: { inventory: "rest", drive: "rest", v138: v138Row, kit: kitRow },
    hover: { inventory: "hover", drive: "hover", v138: v138Row, kit: kitRow },
  },
  allow: [
    {
      "id": "a56-narrow-s2-all-root-height-fine",
      "ruling": "Analyst A56 (permanent, WCAG 1.4.4 / A44): narrow s2 title wraps instead of clipping at 1 line",
      "cause": "At text scale 2 on narrow viewports (412 px and 412 px touch), J3ActivityRow wraps its title instead of clipping to one line per WCAG 1.4.4 / Analyst A44 and A56.",
      "removalTrigger": "permanent",
      "width": 412,
      "touch": false,
      "scale": 2,
      "part": "root",
      "property": "height",
      "v138": 109.5,
      "kit": 178.5
    },
    {
      "id": "a56-narrow-s2-all-title-height-fine",
      "ruling": "Analyst A56 (permanent, WCAG 1.4.4 / A44): narrow s2 title wraps instead of clipping at 1 line",
      "cause": "At text scale 2 on narrow viewports (412 px and 412 px touch), J3ActivityRow wraps its title instead of clipping to one line per WCAG 1.4.4 / Analyst A44 and A56.",
      "removalTrigger": "permanent",
      "width": 412,
      "touch": false,
      "scale": 2,
      "part": "title",
      "property": "height",
      "v138": 34.5,
      "kit": 103.5
    },
    {
      "id": "a56-narrow-s2-all-root-height-touch",
      "ruling": "Analyst A56 (permanent, WCAG 1.4.4 / A44): narrow s2 title wraps instead of clipping at 1 line",
      "cause": "At text scale 2 on narrow viewports (412 px and 412 px touch), J3ActivityRow wraps its title instead of clipping to one line per WCAG 1.4.4 / Analyst A44 and A56.",
      "removalTrigger": "permanent",
      "width": 412,
      "touch": true,
      "scale": 2,
      "part": "root",
      "property": "height",
      "v138": 109.5,
      "kit": 144
    },
    {
      "id": "a56-narrow-s2-all-title-height-touch",
      "ruling": "Analyst A56 (permanent, WCAG 1.4.4 / A44): narrow s2 title wraps instead of clipping at 1 line",
      "cause": "At text scale 2 on narrow viewports (412 px and 412 px touch), J3ActivityRow wraps its title instead of clipping to one line per WCAG 1.4.4 / Analyst A44 and A56.",
      "removalTrigger": "permanent",
      "width": 412,
      "touch": true,
      "scale": 2,
      "part": "title",
      "property": "height",
      "v138": 34.5,
      "kit": 69
    },
    {
      "id": "a56-narrow-s2-rest-pixels-fine",
      "ruling": "Analyst A56 (permanent, WCAG 1.4.4 / A44): narrow s2 title wraps instead of clipping at 1 line",
      "cause": "At text scale 2 on narrow viewports (412 px and 412 px touch), J3ActivityRow wraps its title instead of clipping to one line per WCAG 1.4.4 / Analyst A44 and A56.",
      "removalTrigger": "permanent",
      "state": "rest",
      "scale": 2,
      "width": 412,
      "pixels": {
        "w412-dpr1-s2": {
          "v138Size": "374x117",
          "kitSize": "374x186",
          "v138Sha256": "1260c8c28d4c34718e58e05fd9040c2af62a1acb544aa272711aaa6ff4ba3624",
          "kitSha256": "de3189a02c2ba4309f374f6cae02420a105fd388b8d2160a11b113b5ca723bba",
          "changed": 33397
        },
        "w412-dpr1.25-s2": {
          "v138Size": "468x146",
          "kitSize": "468x233",
          "v138Sha256": "35a920af0809509024e8436cb2bbc32638778c1ae6695dda7e4c11b41aa30079",
          "kitSha256": "5ccda6f1d8d8062cb366371cc8019fe8dbb256347f198fd1023c70e5b7094432",
          "changed": 53410
        },
        "w412-dpr1.5-s2": {
          "v138Size": "561x176",
          "kitSize": "561x279",
          "v138Sha256": "e512585cbf6a302b6257789af370dac1f00d075126506cde7373f2de0a22b008",
          "kitSha256": "3b09a0d31e023deae0aa94b888e0dea3faf2ffb187829f66df2ec6edc4d7ad44",
          "changed": 74928
        },
        "w412-dpr2-s2": {
          "v138Size": "748x234",
          "kitSize": "748x372",
          "v138Sha256": "12579162bf06f820d9d37d9a36e979b96e1513a76787f6cba8b157575aafeb93",
          "kitSha256": "3f202426ad7816e5bc5f944ff43f2bd3a342fffe21df44f9bb831648a9fd23c0",
          "changed": 131937
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "370x117",
          "kitSize": "370x152",
          "v138Sha256": "c03407e67b88c3e24623f90a21e5701e7475b6131e7764d334ea523fe3775ff6",
          "kitSha256": "f2f0cf33249e0bd17082ffede0e2f082b33f9c7b0d60b06474291a1f2b243769",
          "changed": 19175
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "463x146",
          "kitSize": "463x190",
          "v138Sha256": "e26061d08fb95277ed120d202417e1b044480d862bbd23d294fa187ff99ea2fc",
          "kitSha256": "c8e7744257ef7754f6dd4ab6f355ca8719a57447e74bc0a69a2971c2068f081c",
          "changed": 30509
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "555x176",
          "kitSize": "555x228",
          "v138Sha256": "1669eba96c11672fadf1b340bf8aa6f60b36679ba30ece120e881a5e2eb3a1c9",
          "kitSha256": "b53e1c3df2b5b8d4a063895b5b91a285cf190a903257198b975d91fecde473d3",
          "changed": 42725
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "740x234",
          "kitSize": "740x304",
          "v138Sha256": "b8425ce337d6444d6b531037779bc9fd3d8b55976e87ee765caa3379e723a4e6",
          "kitSha256": "6fe9916ddbf84666db1ee47f5fb6a7ac2aa98f36b23412ed6469af68457ff52d",
          "changed": 75621
        }
      }
    },
    {
      "id": "a56-narrow-s2-hover-pixels-fine",
      "ruling": "Analyst A56 (permanent, WCAG 1.4.4 / A44): narrow s2 title wraps instead of clipping at 1 line",
      "cause": "At text scale 2 on narrow viewports (412 px and 412 px touch), J3ActivityRow wraps its title instead of clipping to one line per WCAG 1.4.4 / Analyst A44 and A56.",
      "removalTrigger": "permanent",
      "state": "hover",
      "scale": 2,
      "width": 412,
      "pixels": {
        "w412-dpr1-s2": {
          "v138Size": "374x117",
          "kitSize": "374x186",
          "v138Sha256": "1260c8c28d4c34718e58e05fd9040c2af62a1acb544aa272711aaa6ff4ba3624",
          "kitSha256": "de3189a02c2ba4309f374f6cae02420a105fd388b8d2160a11b113b5ca723bba",
          "changed": 33397
        },
        "w412-dpr1.25-s2": {
          "v138Size": "468x146",
          "kitSize": "468x233",
          "v138Sha256": "35a920af0809509024e8436cb2bbc32638778c1ae6695dda7e4c11b41aa30079",
          "kitSha256": "5ccda6f1d8d8062cb366371cc8019fe8dbb256347f198fd1023c70e5b7094432",
          "changed": 53410
        },
        "w412-dpr1.5-s2": {
          "v138Size": "561x176",
          "kitSize": "561x279",
          "v138Sha256": "e512585cbf6a302b6257789af370dac1f00d075126506cde7373f2de0a22b008",
          "kitSha256": "3b09a0d31e023deae0aa94b888e0dea3faf2ffb187829f66df2ec6edc4d7ad44",
          "changed": 74928
        },
        "w412-dpr2-s2": {
          "v138Size": "748x234",
          "kitSize": "748x372",
          "v138Sha256": "12579162bf06f820d9d37d9a36e979b96e1513a76787f6cba8b157575aafeb93",
          "kitSha256": "3f202426ad7816e5bc5f944ff43f2bd3a342fffe21df44f9bb831648a9fd23c0",
          "changed": 131937
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "370x117",
          "kitSize": "370x152",
          "v138Sha256": "c03407e67b88c3e24623f90a21e5701e7475b6131e7764d334ea523fe3775ff6",
          "kitSha256": "f2f0cf33249e0bd17082ffede0e2f082b33f9c7b0d60b06474291a1f2b243769",
          "changed": 19175
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "463x146",
          "kitSize": "463x190",
          "v138Sha256": "e26061d08fb95277ed120d202417e1b044480d862bbd23d294fa187ff99ea2fc",
          "kitSha256": "c8e7744257ef7754f6dd4ab6f355ca8719a57447e74bc0a69a2971c2068f081c",
          "changed": 30509
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "555x176",
          "kitSize": "555x228",
          "v138Sha256": "1669eba96c11672fadf1b340bf8aa6f60b36679ba30ece120e881a5e2eb3a1c9",
          "kitSha256": "b53e1c3df2b5b8d4a063895b5b91a285cf190a903257198b975d91fecde473d3",
          "changed": 42725
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "740x234",
          "kitSize": "740x304",
          "v138Sha256": "b8425ce337d6444d6b531037779bc9fd3d8b55976e87ee765caa3379e723a4e6",
          "kitSha256": "6fe9916ddbf84666db1ee47f5fb6a7ac2aa98f36b23412ed6469af68457ff52d",
          "changed": 75621
        }
      }
    }
  ],
};
