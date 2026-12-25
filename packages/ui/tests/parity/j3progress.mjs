// J3Progress against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 30 draws Determinate (68%) and Indeterminate (30% slide) in the States card (#states) and the
// caption layout in #example. Under visual settings' reducedMotion: "reduce", indeterminate progress stops centred at
// 30% width on both sides. With P5 (#221) kit.width: "container", the kit holder takes each specimen's container width
// across viewports. In #example, <article class="j3-prose"> applies .j3-prose small (html:3502, 11 px) over
// .j3-progress-head > small (html:2047, 0.923077rem = 12 px); the kit follows the unscoped component rule (A15);
// the readout is a part of the two caption states, and its differences are exact entries in allow (A523).
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-progress`;
const example = n => `#example .usage-spec[data-example=J3Progress] > .j3-stack > .j3-progress.has-caption:nth-of-type(${n})`;
const kit = "#parity-progress";
const readout = ":scope > .j3-progress-head > small";

export default {
  id: "j3progress",
  route: "/components/j3progress/",
  v138: { hash: "j3progress" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Progress",
    props: { id: "parity-progress" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    determinate: { inventory: "Determinate (68%)", drive: "rest", v138: unit(1), kit, props: { label: "Publishing", value: 68 } },
    indeterminate: { inventory: "Indeterminate (30% slide)", drive: "rest", v138: unit(2), kit, props: { label: "Publishing" } },
    "caption-determinate": {
      inventory: "Determinate (68%): caption", drive: "rest", v138: example(1), kit,
      parts: { readout },
      props: { caption: "Packing @j3w1/ui tarball (3 px solid red · 100 ms)", label: "Packing release", value: 68 },
    },
    "caption-indeterminate": {
      inventory: "Indeterminate (30% slide): caption", drive: "rest", v138: example(3), kit,
      parts: { readout },
      props: { caption: "Indeterminate (30% solid red segment · 1.1 s per loop)", label: "Working" },
    },
  },
  allow: [
    {
      "id": "a523-caption-determinate-readout-font-size-s0-8",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a).",
      "removalTrigger": "permanent",
      "state": "caption-determinate",
      "scale": 0.8,
      "part": "readout",
      "property": "font-size",
      "v138": "8.8px",
      "kit": "9.6px"
    },
    {
      "id": "a523-caption-determinate-readout-font-size-s1",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a).",
      "removalTrigger": "permanent",
      "state": "caption-determinate",
      "scale": 1,
      "part": "readout",
      "property": "font-size",
      "v138": "11px",
      "kit": "12px"
    },
    {
      "id": "a523-caption-determinate-readout-font-size-s1-15",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a).",
      "removalTrigger": "permanent",
      "state": "caption-determinate",
      "scale": 1.15,
      "part": "readout",
      "property": "font-size",
      "v138": "12.65px",
      "kit": "13.8px"
    },
    {
      "id": "a523-caption-determinate-readout-font-size-s1-3",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a).",
      "removalTrigger": "permanent",
      "state": "caption-determinate",
      "scale": 1.3,
      "part": "readout",
      "property": "font-size",
      "v138": "14.3px",
      "kit": "15.6px"
    },
    {
      "id": "a523-caption-determinate-readout-font-size-s2",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a).",
      "removalTrigger": "permanent",
      "state": "caption-determinate",
      "scale": 2,
      "part": "readout",
      "property": "font-size",
      "v138": "22px",
      "kit": "24px"
    },
    {
      "id": "a523-caption-determinate-readout-width-s0-8",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a); the readout's own width follows from its size.",
      "removalTrigger": "permanent",
      "state": "caption-determinate",
      "scale": 0.8,
      "part": "readout",
      "property": "width",
      "v138": 15,
      "kit": 18
    },
    {
      "id": "a523-caption-determinate-readout-width-s2",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a); the readout's own width follows from its size.",
      "removalTrigger": "permanent",
      "state": "caption-determinate",
      "scale": 2,
      "part": "readout",
      "property": "width",
      "v138": 39,
      "kit": 42
    },
    {
      "id": "a523-caption-determinate-root-height-s0-8",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a); the row's height follows from it.",
      "removalTrigger": "permanent",
      "state": "caption-determinate",
      "scale": 0.8,
      "part": "root",
      "property": "height",
      "v138": 25.390625,
      "kit": 25.40625
    },
    {
      "id": "a523-caption-determinate-root-height-s1-15",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a); the row's height follows from it.",
      "removalTrigger": "permanent",
      "state": "caption-determinate",
      "scale": 1.15,
      "part": "root",
      "property": "height",
      "v138": 52.375,
      "kit": 52.40625
    },
    {
      "id": "a523-caption-determinate-root-height-s1-3",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a); the row's height follows from it.",
      "removalTrigger": "permanent",
      "state": "caption-determinate",
      "scale": 1.3,
      "part": "root",
      "property": "height",
      "v138": 57.78125,
      "kit": 57.8125
    },
    {
      "id": "a523-caption-indeterminate-readout-font-size-s0-8",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a).",
      "removalTrigger": "permanent",
      "state": "caption-indeterminate",
      "scale": 0.8,
      "part": "readout",
      "property": "font-size",
      "v138": "8.8px",
      "kit": "9.6px"
    },
    {
      "id": "a523-caption-indeterminate-readout-font-size-s1",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a).",
      "removalTrigger": "permanent",
      "state": "caption-indeterminate",
      "scale": 1,
      "part": "readout",
      "property": "font-size",
      "v138": "11px",
      "kit": "12px"
    },
    {
      "id": "a523-caption-indeterminate-readout-font-size-s1-15",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a).",
      "removalTrigger": "permanent",
      "state": "caption-indeterminate",
      "scale": 1.15,
      "part": "readout",
      "property": "font-size",
      "v138": "12.65px",
      "kit": "13.8px"
    },
    {
      "id": "a523-caption-indeterminate-readout-font-size-s1-3",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a).",
      "removalTrigger": "permanent",
      "state": "caption-indeterminate",
      "scale": 1.3,
      "part": "readout",
      "property": "font-size",
      "v138": "14.3px",
      "kit": "15.6px"
    },
    {
      "id": "a523-caption-indeterminate-readout-font-size-s2",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a).",
      "removalTrigger": "permanent",
      "state": "caption-indeterminate",
      "scale": 2,
      "part": "readout",
      "property": "font-size",
      "v138": "22px",
      "kit": "24px"
    },
    {
      "id": "a523-caption-indeterminate-readout-width-s0-8",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a); the readout's own width follows from its size.",
      "removalTrigger": "permanent",
      "state": "caption-indeterminate",
      "scale": 0.8,
      "part": "readout",
      "property": "width",
      "v138": 35,
      "kit": 42
    },
    {
      "id": "a523-caption-indeterminate-readout-width-s2",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a); the readout's own width follows from its size.",
      "removalTrigger": "permanent",
      "state": "caption-indeterminate",
      "scale": 2,
      "part": "readout",
      "property": "width",
      "v138": 91,
      "kit": 98
    },
    {
      "id": "a523-caption-indeterminate-root-height-s0-8",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a); the row's height follows from it.",
      "removalTrigger": "permanent",
      "state": "caption-indeterminate",
      "scale": 0.8,
      "part": "root",
      "property": "height",
      "v138": 25.390625,
      "kit": 25.40625
    },
    {
      "id": "a523-caption-indeterminate-root-height-s0-8-two-lines",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a); the row's height follows from it.",
      "removalTrigger": "permanent",
      "state": "caption-indeterminate",
      "scale": 0.8,
      "part": "root",
      "property": "height",
      "v138": 39.78125,
      "kit": 39.8125
    },
    {
      "id": "a523-caption-indeterminate-root-height-s1-15",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a); the row's height follows from it.",
      "removalTrigger": "permanent",
      "state": "caption-indeterminate",
      "scale": 1.15,
      "part": "root",
      "property": "height",
      "v138": 52.375,
      "kit": 52.40625
    },
    {
      "id": "a523-caption-indeterminate-root-height-s1-3",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a); the row's height follows from it.",
      "removalTrigger": "permanent",
      "state": "caption-indeterminate",
      "scale": 1.3,
      "part": "root",
      "property": "height",
      "v138": 57.78125,
      "kit": 57.8125
    },
    {
      "id": "a523-caption-indeterminate-root-height-s2",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a); at 412 touch the caption takes one line more.",
      "removalTrigger": "permanent",
      "state": "caption-indeterminate",
      "scale": 2,
      "part": "root",
      "property": "height",
      "v138": 119,
      "kit": 155
    },
    {
      "id": "a523-caption-determinate-pixels",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a). Same bytes in hosted runs 51684280253 and 51688779531.",
      "removalTrigger": "permanent",
      "state": "caption-determinate",
      "pixels": {
        "w1440-dpr1-s0.8": {
          "v138Size": "424x33",
          "kitSize": "424x33",
          "v138Sha256": "3f45f06db4bd8904720f6fa37ad8c3c6c75da06cbed3fb9fb7a5bb803e034817",
          "kitSha256": "50c615c72b91bf6e07831d910ac4f5bafbc7d55301bacd3ab59e4904f6b310be",
          "changed": 131
        },
        "w1440-dpr1-s1": {
          "v138Size": "424x37",
          "kitSize": "424x37",
          "v138Sha256": "74824eee3d2683b00c9abe500843cc47ac300dc117de12e50b5a6f8d55e38e25",
          "kitSha256": "cdca8bbaecd492cbf64f6910164e026f968ffeae661973b4319e9e7183c57b9d",
          "changed": 149
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "424x60",
          "kitSize": "424x60",
          "v138Sha256": "ef421b5fe62671b48885a8974de2f425ca3bfe3d8c6d1918f1ac166289b38007",
          "kitSha256": "a349af112a85f8a9106e9526f15f9b190ef584d6225fd7aebd01ee549d784d30",
          "changed": 195
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "424x65",
          "kitSize": "424x65",
          "v138Sha256": "7d16b2f11fea97936acb87707dd3d5e6915b29843cbca19f304a62a9782ab965",
          "kitSha256": "e93b366b598156f8b4304de0a87aed7732bbfef5c346581f9d636567c31c959d",
          "changed": 243
        },
        "w1440-dpr1-s2": {
          "v138Size": "424x91",
          "kitSize": "424x91",
          "v138Sha256": "b954d3badb62e5d588328992c30d1e5875daa4d23e596e45f9807f90ee5fe2ce",
          "kitSha256": "5824da2dc4d85235f408ae63196becd4e5d1225bb77005c36c0d95f6d752d250",
          "changed": 544
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "530x41",
          "kitSize": "530x41",
          "v138Sha256": "d85493b04769c43d89fcd96182bd24c9f912ab597472e9c16f6385275628613a",
          "kitSha256": "0caa28ea5ca648a1c2d6b1885113aa79e7f0ad991b70ff6c90da643592618cf9",
          "changed": 178
        },
        "w1440-dpr1.25-s1": {
          "v138Size": "530x46",
          "kitSize": "530x46",
          "v138Sha256": "fccd98cd43643a6b1e571385e98101155fcdf6b12cec8ddfe1df61eab0848528",
          "kitSha256": "9903a9100bd8daf5934688cdebca9b494c9ae15d414a35734893578e6742b87d",
          "changed": 231
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "530x75",
          "kitSize": "530x75",
          "v138Sha256": "b7b35c066bfdd9d0bcb577f9486bff7ed5284fcdece760cc1a294d4fae316f76",
          "kitSha256": "04342289f5ee2866dfc0e2269cf2561a3ab48ed05f899a957616ee8fabb7134b",
          "changed": 279
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "530x81",
          "kitSize": "530x81",
          "v138Sha256": "18bc387e93dbac7ab3c3fcbbe6356ddf61cefca5c870125781a1dd6a6b32a414",
          "kitSha256": "baf7b37defa540a8450b9b13e6202b928a728f299215c6fc35cf0d84cb3ba4a6",
          "changed": 321
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "530x114",
          "kitSize": "530x114",
          "v138Sha256": "ad00b59f517b25476bac1f6687d1afa7bf94573dd1e999d1dd9d833a25ea502a",
          "kitSha256": "ff2f2fc1a4afa88f304d71eb4a77dd75a33691d826a517fb37456ee7586faeee",
          "changed": 722
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "636x50",
          "kitSize": "636x50",
          "v138Sha256": "70781e0fe0a03cf38bcc0d482a1c7cb50002a2efd7e435033288705c9e6d5bc4",
          "kitSha256": "16487b77771173579209ab84fe98077bb46b80dbc101ae2b01081368c76b3355",
          "changed": 238
        },
        "w1440-dpr1.5-s1": {
          "v138Size": "636x56",
          "kitSize": "636x56",
          "v138Sha256": "11edba74b96a89e5bd6abde9f0561b4845fad72dafa5196b46522dff8d91d275",
          "kitSha256": "056427179d78914a5d4c28d0b06a96948633203ae9de4fd8d8c8c4ba77cc6647",
          "changed": 291
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "636x90",
          "kitSize": "636x90",
          "v138Sha256": "74b534d7c020dacd456c09cce8c75dd756621f97c92da4dbc609ede66535d1c6",
          "kitSha256": "1f9d2a2619e2299e219d3ec3009c92c97350e57c175d63e4464a2938cb248119",
          "changed": 366
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "636x98",
          "kitSize": "636x98",
          "v138Sha256": "7e811153dc17b775d6efc3464f8e992c6c9cca63687b9dc1d223965ba46d1ff8",
          "kitSha256": "b1aa6d91f7bdceec77c8fbd723cbde87d614298b7044f29cfad82a782434e4f1",
          "changed": 423
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "636x137",
          "kitSize": "636x137",
          "v138Sha256": "7cf081fd8d600913b7910d3f024dc246dd6d2734897b79fd1a5e03e301ab34f9",
          "kitSha256": "c2faeed74de6a58a9045b5bb76477a5e30291856f7f582ae44cbbed20b1cf3e1",
          "changed": 1023
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "848x66",
          "kitSize": "848x66",
          "v138Sha256": "f7f5afc3d26acd9d32ef9a30e986dcc0aab688061ead89ff8941d165478a7b6b",
          "kitSha256": "f0c01c13c3e3b62c5585b8c2bb466d965d66c3c91313339c18c0a4fc36f292ae",
          "changed": 393
        },
        "w1440-dpr2-s1": {
          "v138Size": "848x74",
          "kitSize": "848x74",
          "v138Sha256": "3e4900a06f286a195451ee15b1458210b99a23559714156878ea12a88c8ae1f1",
          "kitSha256": "e1ddf89a673adcb693db5850dca7e271b95601b003fb24e3bc76a01485a0bbbf",
          "changed": 482
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "848x120",
          "kitSize": "848x120",
          "v138Sha256": "e55f7d6e998200471187d74ea35086c0ac1ec98037c59e9d3df63bdc97e34b5b",
          "kitSha256": "e0af222ed3597516c7ef55bba398a2ad558f900beb790d3a15f0904aec5d8a44",
          "changed": 596
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "848x130",
          "kitSize": "848x130",
          "v138Sha256": "f1c60d765618aed8f00e6ae6c6c5d639da25e58387d4219c27f0ba6ae95d1981",
          "kitSha256": "ee769168c243cafdd331f51b3f79a955d332146a91c1a6a953e36f01c5a5b553",
          "changed": 691
        },
        "w1440-dpr2-s2": {
          "v138Size": "848x182",
          "kitSize": "848x182",
          "v138Sha256": "17b21b769108203fc4c853a8d94df67506fac5902a712da0f48514b3cfccdec9",
          "kitSha256": "57156129beb36dbc98e7611c612b0521feb4442aa4b90d0bda284c4b05dab67a",
          "changed": 1660
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "424x33",
          "kitSize": "424x33",
          "v138Sha256": "3f45f06db4bd8904720f6fa37ad8c3c6c75da06cbed3fb9fb7a5bb803e034817",
          "kitSha256": "50c615c72b91bf6e07831d910ac4f5bafbc7d55301bacd3ab59e4904f6b310be",
          "changed": 131
        },
        "w1280-dpr1-s1": {
          "v138Size": "424x37",
          "kitSize": "424x37",
          "v138Sha256": "74824eee3d2683b00c9abe500843cc47ac300dc117de12e50b5a6f8d55e38e25",
          "kitSha256": "cdca8bbaecd492cbf64f6910164e026f968ffeae661973b4319e9e7183c57b9d",
          "changed": 149
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "424x60",
          "kitSize": "424x60",
          "v138Sha256": "ef421b5fe62671b48885a8974de2f425ca3bfe3d8c6d1918f1ac166289b38007",
          "kitSha256": "a349af112a85f8a9106e9526f15f9b190ef584d6225fd7aebd01ee549d784d30",
          "changed": 195
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "424x65",
          "kitSize": "424x65",
          "v138Sha256": "7d16b2f11fea97936acb87707dd3d5e6915b29843cbca19f304a62a9782ab965",
          "kitSha256": "e93b366b598156f8b4304de0a87aed7732bbfef5c346581f9d636567c31c959d",
          "changed": 243
        },
        "w1280-dpr1-s2": {
          "v138Size": "424x91",
          "kitSize": "424x91",
          "v138Sha256": "b954d3badb62e5d588328992c30d1e5875daa4d23e596e45f9807f90ee5fe2ce",
          "kitSha256": "5824da2dc4d85235f408ae63196becd4e5d1225bb77005c36c0d95f6d752d250",
          "changed": 544
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "530x41",
          "kitSize": "530x41",
          "v138Sha256": "d85493b04769c43d89fcd96182bd24c9f912ab597472e9c16f6385275628613a",
          "kitSha256": "0caa28ea5ca648a1c2d6b1885113aa79e7f0ad991b70ff6c90da643592618cf9",
          "changed": 178
        },
        "w1280-dpr1.25-s1": {
          "v138Size": "530x46",
          "kitSize": "530x46",
          "v138Sha256": "fccd98cd43643a6b1e571385e98101155fcdf6b12cec8ddfe1df61eab0848528",
          "kitSha256": "9903a9100bd8daf5934688cdebca9b494c9ae15d414a35734893578e6742b87d",
          "changed": 231
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "530x75",
          "kitSize": "530x75",
          "v138Sha256": "8e02ffcb1c53727c18090fe874373d11260dae70958cd5430980c2c3937973e5",
          "kitSha256": "fbc30077f195e9c272cf186ad6b32b2675914da308c750272f01b58a09c0f155",
          "changed": 279
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "530x81",
          "kitSize": "530x81",
          "v138Sha256": "18bc387e93dbac7ab3c3fcbbe6356ddf61cefca5c870125781a1dd6a6b32a414",
          "kitSha256": "baf7b37defa540a8450b9b13e6202b928a728f299215c6fc35cf0d84cb3ba4a6",
          "changed": 321
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "530x114",
          "kitSize": "530x114",
          "v138Sha256": "f0b9ccf8f150c1cabc82c83b174452c54b5e0d9c023a2f1e070156525cdf6ad9",
          "kitSha256": "6f37145140055cfe5de8ab929d8a8e8b30fa433ebeb914224cdf4113e0448ba0",
          "changed": 722
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "636x50",
          "kitSize": "636x50",
          "v138Sha256": "70781e0fe0a03cf38bcc0d482a1c7cb50002a2efd7e435033288705c9e6d5bc4",
          "kitSha256": "16487b77771173579209ab84fe98077bb46b80dbc101ae2b01081368c76b3355",
          "changed": 238
        },
        "w1280-dpr1.5-s1": {
          "v138Size": "636x56",
          "kitSize": "636x56",
          "v138Sha256": "11edba74b96a89e5bd6abde9f0561b4845fad72dafa5196b46522dff8d91d275",
          "kitSha256": "056427179d78914a5d4c28d0b06a96948633203ae9de4fd8d8c8c4ba77cc6647",
          "changed": 291
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "636x90",
          "kitSize": "636x90",
          "v138Sha256": "74b534d7c020dacd456c09cce8c75dd756621f97c92da4dbc609ede66535d1c6",
          "kitSha256": "1f9d2a2619e2299e219d3ec3009c92c97350e57c175d63e4464a2938cb248119",
          "changed": 366
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "636x98",
          "kitSize": "636x98",
          "v138Sha256": "7e811153dc17b775d6efc3464f8e992c6c9cca63687b9dc1d223965ba46d1ff8",
          "kitSha256": "b1aa6d91f7bdceec77c8fbd723cbde87d614298b7044f29cfad82a782434e4f1",
          "changed": 423
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "636x137",
          "kitSize": "636x137",
          "v138Sha256": "7cf081fd8d600913b7910d3f024dc246dd6d2734897b79fd1a5e03e301ab34f9",
          "kitSha256": "c2faeed74de6a58a9045b5bb76477a5e30291856f7f582ae44cbbed20b1cf3e1",
          "changed": 1023
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "848x66",
          "kitSize": "848x66",
          "v138Sha256": "f7f5afc3d26acd9d32ef9a30e986dcc0aab688061ead89ff8941d165478a7b6b",
          "kitSha256": "f0c01c13c3e3b62c5585b8c2bb466d965d66c3c91313339c18c0a4fc36f292ae",
          "changed": 393
        },
        "w1280-dpr2-s1": {
          "v138Size": "848x74",
          "kitSize": "848x74",
          "v138Sha256": "3e4900a06f286a195451ee15b1458210b99a23559714156878ea12a88c8ae1f1",
          "kitSha256": "e1ddf89a673adcb693db5850dca7e271b95601b003fb24e3bc76a01485a0bbbf",
          "changed": 482
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "848x120",
          "kitSize": "848x120",
          "v138Sha256": "e55f7d6e998200471187d74ea35086c0ac1ec98037c59e9d3df63bdc97e34b5b",
          "kitSha256": "e0af222ed3597516c7ef55bba398a2ad558f900beb790d3a15f0904aec5d8a44",
          "changed": 596
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "848x130",
          "kitSize": "848x130",
          "v138Sha256": "f1c60d765618aed8f00e6ae6c6c5d639da25e58387d4219c27f0ba6ae95d1981",
          "kitSha256": "ee769168c243cafdd331f51b3f79a955d332146a91c1a6a953e36f01c5a5b553",
          "changed": 691
        },
        "w1280-dpr2-s2": {
          "v138Size": "848x182",
          "kitSize": "848x182",
          "v138Sha256": "17b21b769108203fc4c853a8d94df67506fac5902a712da0f48514b3cfccdec9",
          "kitSha256": "57156129beb36dbc98e7611c612b0521feb4442aa4b90d0bda284c4b05dab67a",
          "changed": 1660
        },
        "w1024-dpr1-s0.8": {
          "v138Size": "424x33",
          "kitSize": "424x33",
          "v138Sha256": "3f45f06db4bd8904720f6fa37ad8c3c6c75da06cbed3fb9fb7a5bb803e034817",
          "kitSha256": "50c615c72b91bf6e07831d910ac4f5bafbc7d55301bacd3ab59e4904f6b310be",
          "changed": 131
        },
        "w1024-dpr1-s1": {
          "v138Size": "424x37",
          "kitSize": "424x37",
          "v138Sha256": "74824eee3d2683b00c9abe500843cc47ac300dc117de12e50b5a6f8d55e38e25",
          "kitSha256": "cdca8bbaecd492cbf64f6910164e026f968ffeae661973b4319e9e7183c57b9d",
          "changed": 149
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "424x60",
          "kitSize": "424x60",
          "v138Sha256": "ef421b5fe62671b48885a8974de2f425ca3bfe3d8c6d1918f1ac166289b38007",
          "kitSha256": "a349af112a85f8a9106e9526f15f9b190ef584d6225fd7aebd01ee549d784d30",
          "changed": 195
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "424x65",
          "kitSize": "424x65",
          "v138Sha256": "7d16b2f11fea97936acb87707dd3d5e6915b29843cbca19f304a62a9782ab965",
          "kitSha256": "e93b366b598156f8b4304de0a87aed7732bbfef5c346581f9d636567c31c959d",
          "changed": 243
        },
        "w1024-dpr1-s2": {
          "v138Size": "424x91",
          "kitSize": "424x91",
          "v138Sha256": "b954d3badb62e5d588328992c30d1e5875daa4d23e596e45f9807f90ee5fe2ce",
          "kitSha256": "5824da2dc4d85235f408ae63196becd4e5d1225bb77005c36c0d95f6d752d250",
          "changed": 544
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "530x41",
          "kitSize": "530x41",
          "v138Sha256": "d85493b04769c43d89fcd96182bd24c9f912ab597472e9c16f6385275628613a",
          "kitSha256": "0caa28ea5ca648a1c2d6b1885113aa79e7f0ad991b70ff6c90da643592618cf9",
          "changed": 178
        },
        "w1024-dpr1.25-s1": {
          "v138Size": "530x46",
          "kitSize": "530x46",
          "v138Sha256": "fccd98cd43643a6b1e571385e98101155fcdf6b12cec8ddfe1df61eab0848528",
          "kitSha256": "9903a9100bd8daf5934688cdebca9b494c9ae15d414a35734893578e6742b87d",
          "changed": 231
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "530x75",
          "kitSize": "530x75",
          "v138Sha256": "49207f83d9f158a687f81dc650ab22b2ea875577accaedbe092844c41fc42f1e",
          "kitSha256": "768135c8305c7d1d34d1e4d785ac76bc16e33fee5b51390387c871b046b8f42d",
          "changed": 279
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "530x81",
          "kitSize": "530x81",
          "v138Sha256": "18bc387e93dbac7ab3c3fcbbe6356ddf61cefca5c870125781a1dd6a6b32a414",
          "kitSha256": "baf7b37defa540a8450b9b13e6202b928a728f299215c6fc35cf0d84cb3ba4a6",
          "changed": 321
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "530x114",
          "kitSize": "530x114",
          "v138Sha256": "1fbf35093f0aa251575fe5421bf4f8ed60329e8dc42493736c8eab1707e80966",
          "kitSha256": "f0b83bb5787fee081fc72234461475e0d5a317eac84b14bf819300448d01627f",
          "changed": 722
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "636x50",
          "kitSize": "636x50",
          "v138Sha256": "70781e0fe0a03cf38bcc0d482a1c7cb50002a2efd7e435033288705c9e6d5bc4",
          "kitSha256": "16487b77771173579209ab84fe98077bb46b80dbc101ae2b01081368c76b3355",
          "changed": 238
        },
        "w1024-dpr1.5-s1": {
          "v138Size": "636x56",
          "kitSize": "636x56",
          "v138Sha256": "11edba74b96a89e5bd6abde9f0561b4845fad72dafa5196b46522dff8d91d275",
          "kitSha256": "056427179d78914a5d4c28d0b06a96948633203ae9de4fd8d8c8c4ba77cc6647",
          "changed": 291
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "636x90",
          "kitSize": "636x90",
          "v138Sha256": "74b534d7c020dacd456c09cce8c75dd756621f97c92da4dbc609ede66535d1c6",
          "kitSha256": "1f9d2a2619e2299e219d3ec3009c92c97350e57c175d63e4464a2938cb248119",
          "changed": 366
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "636x98",
          "kitSize": "636x98",
          "v138Sha256": "7e811153dc17b775d6efc3464f8e992c6c9cca63687b9dc1d223965ba46d1ff8",
          "kitSha256": "b1aa6d91f7bdceec77c8fbd723cbde87d614298b7044f29cfad82a782434e4f1",
          "changed": 423
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "636x137",
          "kitSize": "636x137",
          "v138Sha256": "7cf081fd8d600913b7910d3f024dc246dd6d2734897b79fd1a5e03e301ab34f9",
          "kitSha256": "c2faeed74de6a58a9045b5bb76477a5e30291856f7f582ae44cbbed20b1cf3e1",
          "changed": 1023
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "848x66",
          "kitSize": "848x66",
          "v138Sha256": "f7f5afc3d26acd9d32ef9a30e986dcc0aab688061ead89ff8941d165478a7b6b",
          "kitSha256": "f0c01c13c3e3b62c5585b8c2bb466d965d66c3c91313339c18c0a4fc36f292ae",
          "changed": 393
        },
        "w1024-dpr2-s1": {
          "v138Size": "848x74",
          "kitSize": "848x74",
          "v138Sha256": "3e4900a06f286a195451ee15b1458210b99a23559714156878ea12a88c8ae1f1",
          "kitSha256": "e1ddf89a673adcb693db5850dca7e271b95601b003fb24e3bc76a01485a0bbbf",
          "changed": 482
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "848x120",
          "kitSize": "848x120",
          "v138Sha256": "3929f241e28e0f91b218519ef5cd43625f654cde26d9ed43f5ca76ca808e6bf9",
          "kitSha256": "3c15344ba642608aa1333665a7094e65a11b03c65360a611626c9d12f80d39b8",
          "changed": 596
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "848x130",
          "kitSize": "848x130",
          "v138Sha256": "f1c60d765618aed8f00e6ae6c6c5d639da25e58387d4219c27f0ba6ae95d1981",
          "kitSha256": "ee769168c243cafdd331f51b3f79a955d332146a91c1a6a953e36f01c5a5b553",
          "changed": 691
        },
        "w1024-dpr2-s2": {
          "v138Size": "848x182",
          "kitSize": "848x182",
          "v138Sha256": "d3deee4c16541a81fb795e39684fa469b5a22abe06429003ee6cc4771c9fb46a",
          "kitSha256": "90f3c5c80da4fb5c199e3326dd1883a5c6876f0f15466f0b6bcfc0b9ad899b76",
          "changed": 1660
        },
        "w412-dpr1-s0.8": {
          "v138Size": "374x33",
          "kitSize": "374x33",
          "v138Sha256": "07c27eb8173f79bf5076427c1b13069d92c46be61b63c8d442bbd3ec7210fb51",
          "kitSha256": "1cc67aede16400d0a502dcf9320dd25cd8da53ec10d73c5e42e5253c6e6d1758",
          "changed": 131
        },
        "w412-dpr1-s1": {
          "v138Size": "374x55",
          "kitSize": "374x55",
          "v138Sha256": "664905594082c57177ce17716bc5490696e456d3d11878d39b6e1c437bd76202",
          "kitSha256": "a918c095a3f066e60ccff775cb9aea234b653150074a89bba9fb6f523ef5a697",
          "changed": 149
        },
        "w412-dpr1-s1.15": {
          "v138Size": "374x60",
          "kitSize": "374x60",
          "v138Sha256": "628657338a69fab023abe210ec8dfc90b215efcaab9b930662d2c5426ff91320",
          "kitSha256": "0dc682d1db178079dd2054debbc51e2d2c1db4da38573b21ed3a4ff9b0b06c9c",
          "changed": 195
        },
        "w412-dpr1-s1.3": {
          "v138Size": "374x65",
          "kitSize": "374x65",
          "v138Sha256": "4737d5ac3eccf5892053222f8c4f0dd344b64f48814b7fa23e31286baac4d97e",
          "kitSha256": "c88afa4ed554d91e4f01b76701af75fb17eb7cf96853f8400e831270d1e01a43",
          "changed": 243
        },
        "w412-dpr1-s2": {
          "v138Size": "374x127",
          "kitSize": "374x127",
          "v138Sha256": "e06cda017db1d9c7e394da9fbfe409388ca62c20109fc3c149993126f87d5dd7",
          "kitSha256": "b94f91f489fb8f693f718b6785215157f8d7627ee80d9c3694d38fc4b5e0a176",
          "changed": 544
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "468x41",
          "kitSize": "468x41",
          "v138Sha256": "fb7cb552977784286eacc3fc53318da1949583c6fe9f21ebf4d1a87547ef1a84",
          "kitSha256": "b4e16cfb95ac42bee3378b8b6658f4c95b73bca10b3eda4622941ace4409ec36",
          "changed": 170
        },
        "w412-dpr1.25-s1": {
          "v138Size": "468x69",
          "kitSize": "468x69",
          "v138Sha256": "3806ee84b653e924ac08900970f44e7db7e2dd26183a5bcbf9ff29b4bf75bf6d",
          "kitSha256": "3566a9e8ad860b36fdc631c637a684c466d52d00905cbe55a34b6ebdee4cc910",
          "changed": 232
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "468x75",
          "kitSize": "468x75",
          "v138Sha256": "7173523b379b42e9671899f0b40450fa68fc013bf8ff14d7830d9eadf8b864aa",
          "kitSha256": "cf96ad7df9225f130a286b14b1e941a5b817cf9978fae2b5a9d45ad2081f8ebd",
          "changed": 279
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "468x81",
          "kitSize": "468x81",
          "v138Sha256": "0805933c03003a74e8fda6861eb1a5ed635b8d079525f01053f9cd0d64d1f307",
          "kitSha256": "83dce764b0dc97f02cd411ffe2fea066118d972fa4d002c653419f2c5d82bf13",
          "changed": 321
        },
        "w412-dpr1.25-s2": {
          "v138Size": "468x159",
          "kitSize": "468x159",
          "v138Sha256": "a4110071ba13315c77d597d3c311ffc3782d83839a16d679af6b413b412fcbdd",
          "kitSha256": "4a8f6984889d7835bedff4704b26ce1ab234160afb53228e3d06edd156add1d0",
          "changed": 708
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "561x50",
          "kitSize": "561x50",
          "v138Sha256": "d2015ddcee6c529853f6a999e311c68c9c0e4075322d3a7aaed3aba2645be3da",
          "kitSha256": "d43d6582e7b1f2424f5ce9e1bb89dc1295fda300ad0abf920c24fcec099a4c2e",
          "changed": 238
        },
        "w412-dpr1.5-s1": {
          "v138Size": "561x83",
          "kitSize": "561x83",
          "v138Sha256": "b54e14954d8355c22156ddf666815e7371b39f1c37bf1e210218b701ee6da160",
          "kitSha256": "f77d616793d28b82c4ee02b788ee0489a96a1a58acae3fe0fb76daf8c68cf8fc",
          "changed": 291
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "561x90",
          "kitSize": "561x90",
          "v138Sha256": "7a73e7afa29793ded03251e29d89597cd0503ced11132c9fd50c9f35e590d074",
          "kitSha256": "6d2e6713bc231b20c411cc079867c053344f0aa57cdffd9d18ee2b511a371cfc",
          "changed": 366
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "561x98",
          "kitSize": "561x98",
          "v138Sha256": "b8494ad1e6011d49f8b05339dc9a4d30188478fb04cda499d6a58838682e3c1b",
          "kitSha256": "596dd80e6a00a06bf8ebf630e98aec71dc01de05a0d0812a4db3f961c3c80673",
          "changed": 423
        },
        "w412-dpr1.5-s2": {
          "v138Size": "561x191",
          "kitSize": "561x191",
          "v138Sha256": "6ebc65a6ad84f95473fea6194c3501e4551081a54d623f869ad26c8418fdcea3",
          "kitSha256": "d9cb5333f0db6cb957feb6bafda2d76508559fd36d74a0966a8d6b55ec5b4e25",
          "changed": 1023
        },
        "w412-dpr2-s0.8": {
          "v138Size": "748x66",
          "kitSize": "748x66",
          "v138Sha256": "b4ab58a239e63ac8acb512bcc140c74fd5606d8a1011bee3e64b067d9e928463",
          "kitSha256": "396f5b061c35e7a5e150e117d92860879e2df7a5a58caa99d495e74327255afc",
          "changed": 393
        },
        "w412-dpr2-s1": {
          "v138Size": "748x110",
          "kitSize": "748x110",
          "v138Sha256": "baaa444ffe688f20125ed373a0c66a62e8be5dbfe32dbe828a1445e9ad9259d5",
          "kitSha256": "f81d86030f9c9571c684d46a9391ef181b231825b8a874d732dd9c87fea082d9",
          "changed": 482
        },
        "w412-dpr2-s1.15": {
          "v138Size": "748x120",
          "kitSize": "748x120",
          "v138Sha256": "26f6f1a70b9ee4599b1483bc8078c16faeb3b159d60e7bd3b73351ac4f1273a7",
          "kitSha256": "da473e62086bafc7178972b2c1108f0aaa953bf6cdb089c4c1f6163832587b7f",
          "changed": 596
        },
        "w412-dpr2-s1.3": {
          "v138Size": "748x130",
          "kitSize": "748x130",
          "v138Sha256": "61441884a314195e2cecd5f0f538efa945de7265d8050a184233f4cd914458a7",
          "kitSha256": "8eceb3a482756937f616b077a85272fbfb752b2cb18d49416ef68e1a7e8e92ee",
          "changed": 691
        },
        "w412-dpr2-s2": {
          "v138Size": "748x254",
          "kitSize": "748x254",
          "v138Sha256": "1b039db79943e6e4b871ed86e3700bcf299da2ef4c6c5aef7e8999d40b7dace7",
          "kitSha256": "b88933fe3dfd05467799d77863d3b90f830a9bcaa1731e350dd208f3af451717",
          "changed": 1660
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "370x60",
          "kitSize": "370x60",
          "v138Sha256": "9361670d748243abcf276821166859ca6339ff7b00275b6d32b7db6603b80d57",
          "kitSha256": "f117d3b3a950b35fd8e09529ebb531fb029c6d428d303bf7941071864118c5fc",
          "changed": 195
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "370x65",
          "kitSize": "370x65",
          "v138Sha256": "85d5f51fec63b3848a3f23939a7f255674b48e4ab471ab490779b74792de02db",
          "kitSha256": "ba7d21680cee36c975245f542941d531942d555686c6e6411ecbbb1cb8873c37",
          "changed": 243
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "370x127",
          "kitSize": "370x127",
          "v138Sha256": "cc62adb6957d97fb305cc4576b562d61e7bc67df86780a4b6ea63f3060dc1a9f",
          "kitSha256": "e6bd955ef4afe0aa26ef3002e06c2d1cc510c0082819280ec143a22c15dd1dae",
          "changed": 544
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "463x41",
          "kitSize": "463x41",
          "v138Sha256": "1325a5f724da047bc34b6abbef255bfd2e1de8ec7544820f5ea781101467f42f",
          "kitSha256": "bc51f73abf31b5900a4de2e2364ebbb5121aca48e13304f6a4ccb98cadefeab0",
          "changed": 170
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "463x69",
          "kitSize": "463x69",
          "v138Sha256": "173658028efb5dd4aca20201a633de8feaf5a0c9715719f9c91b078cbca7f7a8",
          "kitSha256": "ba414e75819398b7108b1ff9629fca988689f7f96fdfa86056447715bb8f1626",
          "changed": 232
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "463x75",
          "kitSize": "463x75",
          "v138Sha256": "31f75530ebe05ce170c3242a87ad71a541bc05f22c9a2085a326ae74f14b36d1",
          "kitSha256": "84d387458cc7a04a406c64b11abb61d191f86195e1a73d8d62ec3bdb6aa5b770",
          "changed": 279
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "463x81",
          "kitSize": "463x81",
          "v138Sha256": "71c51a6b227726ec02204dd2cb553d3dd1280825f4a560708ba4ded2066b9bd5",
          "kitSha256": "97897f0fa9bf2b583735577ec35def19aacb75657ca4d3428689aa94f12048c8",
          "changed": 321
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "463x159",
          "kitSize": "463x159",
          "v138Sha256": "5a5f74efc12c492834494c2d94ebbfae8409e4624aca48edf5b2d8fa129fa4a2",
          "kitSha256": "748e93ce85094e92a4058fb382ca9fcf560133132c36e73cb33a867909ebf1ac",
          "changed": 708
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "555x50",
          "kitSize": "555x50",
          "v138Sha256": "c146230771f50b9339cf0c6482cef2c9381f42e7db87113a81e31644240d7aa3",
          "kitSha256": "be4fda668d12e14a29f1d85482a56694533efaa9de39599a09d4215deba3ae41",
          "changed": 238
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "555x83",
          "kitSize": "555x83",
          "v138Sha256": "55dea2ca2b696aafc8c346dd5e03da68df759b3ef4a3401af5370bbccd0587fe",
          "kitSha256": "88f949bee47e1531d0839816209907096043527e0805203e22a2541ce38a57be",
          "changed": 291
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "555x90",
          "kitSize": "555x90",
          "v138Sha256": "ae03cd78784e61547b6551ab264f3e156b1900d18e83ad3660207669e5e291f3",
          "kitSha256": "6e43bfc859c7a52f7cf5d602661b17ec232db9065b189f87f7ccce0951615541",
          "changed": 366
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "555x98",
          "kitSize": "555x98",
          "v138Sha256": "25192abb86288436e68a0df625bc3f06cc366c2499852ee806925083cf1dec22",
          "kitSha256": "b2c6541cbd8c8f83a02b7dc1894f72c12252c1443c4f32add78f61b082b93382",
          "changed": 423
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "555x191",
          "kitSize": "555x191",
          "v138Sha256": "b3c7c7c064060bf0987db9b9f8916eb357297129007f217f761901c5fb376e50",
          "kitSha256": "d5a18890b970164ac5b1c091bedc0066af035e91e1f5ef3ba8c4ec71c60cef98",
          "changed": 1023
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "740x66",
          "kitSize": "740x66",
          "v138Sha256": "30786c9338fe23c22b4393598dc6f4f5b92747b9a1475c18c6192c11e2bb6044",
          "kitSha256": "5baff013af9b1b50ff2c2fedac9dc3921127fba69986f1081c2c777fe3b58aa0",
          "changed": 393
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "740x110",
          "kitSize": "740x110",
          "v138Sha256": "b586a410f9ab90c5b0816a44baafc36c3eb7c6a304a9f8201cef78f119b21005",
          "kitSha256": "c8fe54fb6c0b5b3ed0ec899806e99bf3531119fc26c2e37cbbc153890b8ab33c",
          "changed": 482
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "740x120",
          "kitSize": "740x120",
          "v138Sha256": "29f94a7a0b586200912ddbbe944626fcd0a75f52295db6f78b7dabd5151bb2e9",
          "kitSha256": "67c4e81f173a112a588879dabfe4db61dec5044566fac266fbb041e650837523",
          "changed": 596
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "740x130",
          "kitSize": "740x130",
          "v138Sha256": "ee4353a448b3b8bc0fd8682703b0ac989066fce27b79440b573aa000770b7b61",
          "kitSha256": "c84dfb7eed68e4a007254ef2c08076f691ef6bc90cb2109770e0b86e96dcaa90",
          "changed": 691
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "740x254",
          "kitSize": "740x254",
          "v138Sha256": "7c8a909feb82837b4b543a83075bae8848a32032771961417d13fabfb4da9c65",
          "kitSha256": "5e8807679507bfd2e2708a3c8f680b2ff7b8995f248fc5dc021d4b9f3b3195e9",
          "changed": 1660
        }
      }
    },
    {
      "id": "a523-caption-indeterminate-pixels",
      "ruling": "Analyst A523 (permanent)",
      "cause": "A523: v1.38's page rule .j3-prose small (html:3502, 11 px) beats the component's own readout size (html:2047, 12 px); A15, A53(a). Same bytes in hosted runs 51684280253 and 51688779531.",
      "removalTrigger": "permanent",
      "state": "caption-indeterminate",
      "pixels": {
        "w1440-dpr1-s0.8": {
          "v138Size": "424x33",
          "kitSize": "424x33",
          "v138Sha256": "b0581bef8e2a14d6c0d41b3dbd50cf76a23d52ded76c7a1c0a3060b52e5c846e",
          "kitSha256": "11d5e5ea2cd066e8bad0d3551cd45b6407e840888b4ac93e9b306fedbdc9ee82",
          "changed": 223
        },
        "w1440-dpr1-s1": {
          "v138Size": "424x55",
          "kitSize": "424x55",
          "v138Sha256": "43571a78a151ca23e7cb5dc9530405d1477b7a813a9290982fafa1817c0809fa",
          "kitSha256": "cf77372b724802483ca533c33d4568f003086fd79e21eae5262cce945f298533",
          "changed": 272
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "424x60",
          "kitSize": "424x60",
          "v138Sha256": "f18d6602c7fa54a257ad16519161f7669bf73993b8557266f400133086f642bc",
          "kitSha256": "c5ce286bf33c0da6ff85d13b946be7d5f8c52c916703c045cac031e11cd9e3b1",
          "changed": 324
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "424x65",
          "kitSize": "424x65",
          "v138Sha256": "67975716aca12b5c901ee718d70f5df37a3bd3659bf89e7b6dcb9beb308826ef",
          "kitSha256": "d698aa7b94f0afc80718c543ed21f65f3f7ce8a921631c279b46729887f880f7",
          "changed": 392
        },
        "w1440-dpr1-s2": {
          "v138Size": "424x127",
          "kitSize": "424x127",
          "v138Sha256": "e22fd154efa88fa352db6608454e0793636f03a1abd02f307ebcf7ec9aba9ea1",
          "kitSha256": "7e56626041901af832f380a3c28f4441e67f8685fa9861b82ba48d0f639fc45d",
          "changed": 1006
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "530x41",
          "kitSize": "530x41",
          "v138Sha256": "801ba0a28e107d931dc693e53c06aa6eb01b345dabd596100e84bd595513fb91",
          "kitSha256": "2c4a50a22250171f74a5a45b14694de72c6bb52babf583fea131f3d983faa8f2",
          "changed": 317
        },
        "w1440-dpr1.25-s1": {
          "v138Size": "530x69",
          "kitSize": "530x69",
          "v138Sha256": "f768cc421ec32d58d7cd0eb34db2083d495a39debe1eba022e14f828544f5179",
          "kitSha256": "b7681e86f999610364eba37d94b4adfdf532cdec945ab07450b5959b73249671",
          "changed": 377
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "530x75",
          "kitSize": "530x75",
          "v138Sha256": "3d88677859e38302a01a9c15b0f84344f6b7d668aeea9f37039889a112c86ddb",
          "kitSha256": "0c15425a244de50ee326cad1f2819b5f4e296c5c58361bf738173e129962d494",
          "changed": 453
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "530x81",
          "kitSize": "530x81",
          "v138Sha256": "f1adab70ca6d5762b09d3187677bda80c6f0f44b261008f17acb2f81ec577129",
          "kitSha256": "1d7ea567aec866d5d75ddf1daa2c4083279ebe6260b014348e78c7ded2b9f035",
          "changed": 522
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "530x159",
          "kitSize": "530x159",
          "v138Sha256": "3901598fdf10005263f1ff3819397ea470751ce0e68c7b4c60ffc7cef6fb1c64",
          "kitSha256": "46b735bcef200e4e04193b2a67ba50e170f332f5a2bf898653cd50fc253bee50",
          "changed": 1437
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "636x50",
          "kitSize": "636x50",
          "v138Sha256": "d05a2ee7302b1574ca52eca9e0508c46d8e298b19b7386d2eee96917907cc2bc",
          "kitSha256": "6c235a26f1e442e86bd77e9e286398ad7d03051630f2b78371f22a9b6b889ccc",
          "changed": 434
        },
        "w1440-dpr1.5-s1": {
          "v138Size": "636x83",
          "kitSize": "636x83",
          "v138Sha256": "919ffbdde0b0f6189540ed284bf2203182ee4d4bee9fc04812063816d0df1dc5",
          "kitSha256": "2a56b4a00558d8cc98a0907c649b0eacf7dd3fe9515b0e67690a8967fa1c2db1",
          "changed": 483
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "636x90",
          "kitSize": "636x90",
          "v138Sha256": "1d7ecb4231cf6f3f37fab9e5e9a6dc404b466abb9013e1d8db5a7513a737be3c",
          "kitSha256": "32e36f1527337c2794320898df6e551c792f2d806d0653ab9aaf227c5f5b3d14",
          "changed": 603
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "636x98",
          "kitSize": "636x98",
          "v138Sha256": "770db2b7f97736cff2b176bfb08b255234d2bbf27185e05bb953f3ee81a00b2d",
          "kitSha256": "f988a8cc5b93af5c2498545d012a2230968e289d45810b8ffd683e09eef9a90a",
          "changed": 680
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "636x191",
          "kitSize": "636x191",
          "v138Sha256": "0e3bdf1b79487c5078fb1d74a3f6640986126028a078af1f92cfad48b96f63ee",
          "kitSha256": "e2dc6340e80d083298b4a98c01de290aff177a37d7a6c5a28fa74554b612ff26",
          "changed": 1993
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "848x66",
          "kitSize": "848x66",
          "v138Sha256": "74e8551f4490b05a9b71cdf1a5f38129710048965ebd50af40ba9c79cb41446f",
          "kitSha256": "4187e4123150e79487d6244566a743e5cdba88b8a5202f31ac6e29588762362b",
          "changed": 714
        },
        "w1440-dpr2-s1": {
          "v138Size": "848x110",
          "kitSize": "848x110",
          "v138Sha256": "431d619591e7f7923903f3383e144f0f18650ca9812e21287e0e19fac3e38918",
          "kitSha256": "ac6a0ac71e0e688220c574dec442051044117c7d2047807c4e7456e6982e9e3a",
          "changed": 788
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "848x120",
          "kitSize": "848x120",
          "v138Sha256": "08337da1c8e8dbc8f90d0854018d33a83754e8c03610090c00b5935f4138b3cf",
          "kitSha256": "259d46879f5bf67ed15ffc1c5cbfd1c2df55189f31afe91d12f57667c17d3bb6",
          "changed": 966
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "848x130",
          "kitSize": "848x130",
          "v138Sha256": "a1589e4aea864afcc5955ad907f60206dc1bab64319276211c14b3041d7e7edb",
          "kitSha256": "e726dfc6097e2e21252e1b17e78c259579c6bd01ecd09a6ef73628ebce2f0093",
          "changed": 1124
        },
        "w1440-dpr2-s2": {
          "v138Size": "848x254",
          "kitSize": "848x254",
          "v138Sha256": "873b7e33f2be07f7a97fe7d97206336f02c6c2f69a86aca53c1e49e1cf04573a",
          "kitSha256": "a2c00ac124aff66c752ce35f7846415c02a5ac8e80759ae9efd9be1e73a24d68",
          "changed": 3255
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "424x33",
          "kitSize": "424x33",
          "v138Sha256": "b0581bef8e2a14d6c0d41b3dbd50cf76a23d52ded76c7a1c0a3060b52e5c846e",
          "kitSha256": "11d5e5ea2cd066e8bad0d3551cd45b6407e840888b4ac93e9b306fedbdc9ee82",
          "changed": 223
        },
        "w1280-dpr1-s1": {
          "v138Size": "424x55",
          "kitSize": "424x55",
          "v138Sha256": "43571a78a151ca23e7cb5dc9530405d1477b7a813a9290982fafa1817c0809fa",
          "kitSha256": "cf77372b724802483ca533c33d4568f003086fd79e21eae5262cce945f298533",
          "changed": 272
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "424x60",
          "kitSize": "424x60",
          "v138Sha256": "f18d6602c7fa54a257ad16519161f7669bf73993b8557266f400133086f642bc",
          "kitSha256": "c5ce286bf33c0da6ff85d13b946be7d5f8c52c916703c045cac031e11cd9e3b1",
          "changed": 324
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "424x65",
          "kitSize": "424x65",
          "v138Sha256": "67975716aca12b5c901ee718d70f5df37a3bd3659bf89e7b6dcb9beb308826ef",
          "kitSha256": "d698aa7b94f0afc80718c543ed21f65f3f7ce8a921631c279b46729887f880f7",
          "changed": 392
        },
        "w1280-dpr1-s2": {
          "v138Size": "424x127",
          "kitSize": "424x127",
          "v138Sha256": "e22fd154efa88fa352db6608454e0793636f03a1abd02f307ebcf7ec9aba9ea1",
          "kitSha256": "7e56626041901af832f380a3c28f4441e67f8685fa9861b82ba48d0f639fc45d",
          "changed": 1006
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "530x41",
          "kitSize": "530x41",
          "v138Sha256": "801ba0a28e107d931dc693e53c06aa6eb01b345dabd596100e84bd595513fb91",
          "kitSha256": "2c4a50a22250171f74a5a45b14694de72c6bb52babf583fea131f3d983faa8f2",
          "changed": 317
        },
        "w1280-dpr1.25-s1": {
          "v138Size": "530x69",
          "kitSize": "530x69",
          "v138Sha256": "a52fdd4bc1264c4b3d6cefca75ebcdd03587e92724c6a441c2a3c8d12fefd383",
          "kitSha256": "109f7675862ccfd14e88a4197ecfbed0d2ce1b6fb210ce54595301136017f3aa",
          "changed": 377
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "530x75",
          "kitSize": "530x75",
          "v138Sha256": "5a6f9ef31d4c535b6611f6561cf1b93d65bdca42c2c8dd5118b94d69a68c2d0f",
          "kitSha256": "c7cee7871a412578b25d283be74348f608f226e5a210226c56981e6d5e494e86",
          "changed": 453
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "530x81",
          "kitSize": "530x81",
          "v138Sha256": "f1adab70ca6d5762b09d3187677bda80c6f0f44b261008f17acb2f81ec577129",
          "kitSha256": "1d7ea567aec866d5d75ddf1daa2c4083279ebe6260b014348e78c7ded2b9f035",
          "changed": 522
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "530x159",
          "kitSize": "530x159",
          "v138Sha256": "a835005f328826af8791335c434f49c582f9dbd888130fca3fd48dbb61f5243f",
          "kitSha256": "b5edfa7c3a7512fba9460dc80416ffa161e8751e6e5b4904a4a0570eaa2c2eab",
          "changed": 1437
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "636x50",
          "kitSize": "636x50",
          "v138Sha256": "d05a2ee7302b1574ca52eca9e0508c46d8e298b19b7386d2eee96917907cc2bc",
          "kitSha256": "6c235a26f1e442e86bd77e9e286398ad7d03051630f2b78371f22a9b6b889ccc",
          "changed": 434
        },
        "w1280-dpr1.5-s1": {
          "v138Size": "636x83",
          "kitSize": "636x83",
          "v138Sha256": "919ffbdde0b0f6189540ed284bf2203182ee4d4bee9fc04812063816d0df1dc5",
          "kitSha256": "2a56b4a00558d8cc98a0907c649b0eacf7dd3fe9515b0e67690a8967fa1c2db1",
          "changed": 483
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "636x90",
          "kitSize": "636x90",
          "v138Sha256": "1d7ecb4231cf6f3f37fab9e5e9a6dc404b466abb9013e1d8db5a7513a737be3c",
          "kitSha256": "32e36f1527337c2794320898df6e551c792f2d806d0653ab9aaf227c5f5b3d14",
          "changed": 603
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "636x98",
          "kitSize": "636x98",
          "v138Sha256": "770db2b7f97736cff2b176bfb08b255234d2bbf27185e05bb953f3ee81a00b2d",
          "kitSha256": "f988a8cc5b93af5c2498545d012a2230968e289d45810b8ffd683e09eef9a90a",
          "changed": 680
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "636x191",
          "kitSize": "636x191",
          "v138Sha256": "0e3bdf1b79487c5078fb1d74a3f6640986126028a078af1f92cfad48b96f63ee",
          "kitSha256": "e2dc6340e80d083298b4a98c01de290aff177a37d7a6c5a28fa74554b612ff26",
          "changed": 1993
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "848x66",
          "kitSize": "848x66",
          "v138Sha256": "74e8551f4490b05a9b71cdf1a5f38129710048965ebd50af40ba9c79cb41446f",
          "kitSha256": "4187e4123150e79487d6244566a743e5cdba88b8a5202f31ac6e29588762362b",
          "changed": 714
        },
        "w1280-dpr2-s1": {
          "v138Size": "848x110",
          "kitSize": "848x110",
          "v138Sha256": "431d619591e7f7923903f3383e144f0f18650ca9812e21287e0e19fac3e38918",
          "kitSha256": "ac6a0ac71e0e688220c574dec442051044117c7d2047807c4e7456e6982e9e3a",
          "changed": 788
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "848x120",
          "kitSize": "848x120",
          "v138Sha256": "08337da1c8e8dbc8f90d0854018d33a83754e8c03610090c00b5935f4138b3cf",
          "kitSha256": "259d46879f5bf67ed15ffc1c5cbfd1c2df55189f31afe91d12f57667c17d3bb6",
          "changed": 966
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "848x130",
          "kitSize": "848x130",
          "v138Sha256": "a1589e4aea864afcc5955ad907f60206dc1bab64319276211c14b3041d7e7edb",
          "kitSha256": "e726dfc6097e2e21252e1b17e78c259579c6bd01ecd09a6ef73628ebce2f0093",
          "changed": 1124
        },
        "w1280-dpr2-s2": {
          "v138Size": "848x254",
          "kitSize": "848x254",
          "v138Sha256": "873b7e33f2be07f7a97fe7d97206336f02c6c2f69a86aca53c1e49e1cf04573a",
          "kitSha256": "a2c00ac124aff66c752ce35f7846415c02a5ac8e80759ae9efd9be1e73a24d68",
          "changed": 3255
        },
        "w1024-dpr1-s0.8": {
          "v138Size": "424x33",
          "kitSize": "424x33",
          "v138Sha256": "b0581bef8e2a14d6c0d41b3dbd50cf76a23d52ded76c7a1c0a3060b52e5c846e",
          "kitSha256": "11d5e5ea2cd066e8bad0d3551cd45b6407e840888b4ac93e9b306fedbdc9ee82",
          "changed": 223
        },
        "w1024-dpr1-s1": {
          "v138Size": "424x55",
          "kitSize": "424x55",
          "v138Sha256": "43571a78a151ca23e7cb5dc9530405d1477b7a813a9290982fafa1817c0809fa",
          "kitSha256": "cf77372b724802483ca533c33d4568f003086fd79e21eae5262cce945f298533",
          "changed": 272
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "424x60",
          "kitSize": "424x60",
          "v138Sha256": "f18d6602c7fa54a257ad16519161f7669bf73993b8557266f400133086f642bc",
          "kitSha256": "c5ce286bf33c0da6ff85d13b946be7d5f8c52c916703c045cac031e11cd9e3b1",
          "changed": 324
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "424x65",
          "kitSize": "424x65",
          "v138Sha256": "67975716aca12b5c901ee718d70f5df37a3bd3659bf89e7b6dcb9beb308826ef",
          "kitSha256": "d698aa7b94f0afc80718c543ed21f65f3f7ce8a921631c279b46729887f880f7",
          "changed": 392
        },
        "w1024-dpr1-s2": {
          "v138Size": "424x127",
          "kitSize": "424x127",
          "v138Sha256": "e22fd154efa88fa352db6608454e0793636f03a1abd02f307ebcf7ec9aba9ea1",
          "kitSha256": "7e56626041901af832f380a3c28f4441e67f8685fa9861b82ba48d0f639fc45d",
          "changed": 1006
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "530x41",
          "kitSize": "530x41",
          "v138Sha256": "801ba0a28e107d931dc693e53c06aa6eb01b345dabd596100e84bd595513fb91",
          "kitSha256": "2c4a50a22250171f74a5a45b14694de72c6bb52babf583fea131f3d983faa8f2",
          "changed": 317
        },
        "w1024-dpr1.25-s1": {
          "v138Size": "530x69",
          "kitSize": "530x69",
          "v138Sha256": "a52fdd4bc1264c4b3d6cefca75ebcdd03587e92724c6a441c2a3c8d12fefd383",
          "kitSha256": "109f7675862ccfd14e88a4197ecfbed0d2ce1b6fb210ce54595301136017f3aa",
          "changed": 377
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "530x75",
          "kitSize": "530x75",
          "v138Sha256": "5a6f9ef31d4c535b6611f6561cf1b93d65bdca42c2c8dd5118b94d69a68c2d0f",
          "kitSha256": "c7cee7871a412578b25d283be74348f608f226e5a210226c56981e6d5e494e86",
          "changed": 453
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "530x81",
          "kitSize": "530x81",
          "v138Sha256": "f1adab70ca6d5762b09d3187677bda80c6f0f44b261008f17acb2f81ec577129",
          "kitSha256": "1d7ea567aec866d5d75ddf1daa2c4083279ebe6260b014348e78c7ded2b9f035",
          "changed": 522
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "530x159",
          "kitSize": "530x159",
          "v138Sha256": "a835005f328826af8791335c434f49c582f9dbd888130fca3fd48dbb61f5243f",
          "kitSha256": "b5edfa7c3a7512fba9460dc80416ffa161e8751e6e5b4904a4a0570eaa2c2eab",
          "changed": 1437
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "636x50",
          "kitSize": "636x50",
          "v138Sha256": "d05a2ee7302b1574ca52eca9e0508c46d8e298b19b7386d2eee96917907cc2bc",
          "kitSha256": "6c235a26f1e442e86bd77e9e286398ad7d03051630f2b78371f22a9b6b889ccc",
          "changed": 434
        },
        "w1024-dpr1.5-s1": {
          "v138Size": "636x83",
          "kitSize": "636x83",
          "v138Sha256": "919ffbdde0b0f6189540ed284bf2203182ee4d4bee9fc04812063816d0df1dc5",
          "kitSha256": "2a56b4a00558d8cc98a0907c649b0eacf7dd3fe9515b0e67690a8967fa1c2db1",
          "changed": 483
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "636x90",
          "kitSize": "636x90",
          "v138Sha256": "1d7ecb4231cf6f3f37fab9e5e9a6dc404b466abb9013e1d8db5a7513a737be3c",
          "kitSha256": "32e36f1527337c2794320898df6e551c792f2d806d0653ab9aaf227c5f5b3d14",
          "changed": 603
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "636x98",
          "kitSize": "636x98",
          "v138Sha256": "770db2b7f97736cff2b176bfb08b255234d2bbf27185e05bb953f3ee81a00b2d",
          "kitSha256": "f988a8cc5b93af5c2498545d012a2230968e289d45810b8ffd683e09eef9a90a",
          "changed": 680
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "636x191",
          "kitSize": "636x191",
          "v138Sha256": "0e3bdf1b79487c5078fb1d74a3f6640986126028a078af1f92cfad48b96f63ee",
          "kitSha256": "e2dc6340e80d083298b4a98c01de290aff177a37d7a6c5a28fa74554b612ff26",
          "changed": 1993
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "848x66",
          "kitSize": "848x66",
          "v138Sha256": "74e8551f4490b05a9b71cdf1a5f38129710048965ebd50af40ba9c79cb41446f",
          "kitSha256": "4187e4123150e79487d6244566a743e5cdba88b8a5202f31ac6e29588762362b",
          "changed": 714
        },
        "w1024-dpr2-s1": {
          "v138Size": "848x110",
          "kitSize": "848x110",
          "v138Sha256": "431d619591e7f7923903f3383e144f0f18650ca9812e21287e0e19fac3e38918",
          "kitSha256": "ac6a0ac71e0e688220c574dec442051044117c7d2047807c4e7456e6982e9e3a",
          "changed": 788
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "848x120",
          "kitSize": "848x120",
          "v138Sha256": "08337da1c8e8dbc8f90d0854018d33a83754e8c03610090c00b5935f4138b3cf",
          "kitSha256": "259d46879f5bf67ed15ffc1c5cbfd1c2df55189f31afe91d12f57667c17d3bb6",
          "changed": 966
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "848x130",
          "kitSize": "848x130",
          "v138Sha256": "a1589e4aea864afcc5955ad907f60206dc1bab64319276211c14b3041d7e7edb",
          "kitSha256": "e726dfc6097e2e21252e1b17e78c259579c6bd01ecd09a6ef73628ebce2f0093",
          "changed": 1124
        },
        "w1024-dpr2-s2": {
          "v138Size": "848x254",
          "kitSize": "848x254",
          "v138Sha256": "2ee96ab3d1fff641ff19b111550b2fad4f8c424aec373dfd93538bc25d52660d",
          "kitSha256": "294ed8e9012ed352b30a754662a8f67cfd1ea1e1ee6b62f5129a147892fd4cdc",
          "changed": 3255
        },
        "w412-dpr1-s0.8": {
          "v138Size": "374x47",
          "kitSize": "374x47",
          "v138Sha256": "2bfba5be3e593aa731384503486c82b5c5cadbc28b1e8bf98fc176ea7295b23f",
          "kitSha256": "2742f4d5f94eb6c61b7df2889dc1b75b960950ac1c0d8fad7db311d6961f2e39",
          "changed": 223
        },
        "w412-dpr1-s1": {
          "v138Size": "374x55",
          "kitSize": "374x55",
          "v138Sha256": "a800a1f470cba84fd11887364cfe226fb5bc36f8ab8c14b24845e2412a79de5d",
          "kitSha256": "2081bb67468f7f213edea301629b120304ffa2a83982c6e7140c55147f865846",
          "changed": 272
        },
        "w412-dpr1-s1.15": {
          "v138Size": "374x60",
          "kitSize": "374x60",
          "v138Sha256": "cc78f561a7e0687207c2ff7067c3643503c24cea01d3ab726496fa96b4ffe7e7",
          "kitSha256": "0104a27ee6dd3986aec49da812a5c80e024efb8a400ac0e8cc862798587ae4e1",
          "changed": 324
        },
        "w412-dpr1-s1.3": {
          "v138Size": "374x65",
          "kitSize": "374x65",
          "v138Sha256": "00fd478643408563d3e0698171eb982e76e2903a86ea9356be977800849b83ba",
          "kitSha256": "1ce2919f010603fb71a94953b258175c7b926c0aaa6dc5c44abc584eb6468f5f",
          "changed": 392
        },
        "w412-dpr1-s2": {
          "v138Size": "374x127",
          "kitSize": "374x127",
          "v138Sha256": "f5d9b570e93cdb3feb5f6d67062602b942b72bff777224b5866ea0d79e21a76e",
          "kitSha256": "1edc9fa1d4fa1b4beae75248f137c8a12676b8559603e2cc1737d815e6cb68ad",
          "changed": 1006
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "468x59",
          "kitSize": "468x59",
          "v138Sha256": "0929dd15ccb65e5122f0f24d34ea0c30a54ab70f0fc04c5397cfeba79f272180",
          "kitSha256": "2bf14983c4aea907fd32ec98412a0a678068dd0b1af07b2af26cf645506c84ed",
          "changed": 319
        },
        "w412-dpr1.25-s1": {
          "v138Size": "468x69",
          "kitSize": "468x69",
          "v138Sha256": "5701081869a35c2ac96a6eda0d7ecaa98cdf6f89e979410c1baab49dc92e3376",
          "kitSha256": "0cd21fc8f5baa25129878d9737b1ee289bced807029efb53b70c3f55ec9b30eb",
          "changed": 377
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "468x75",
          "kitSize": "468x75",
          "v138Sha256": "c5ea9eb03df77a44d81ebfd18a19f7a44f8f27dd638db030417b64bb572ee746",
          "kitSha256": "26c379f92a3df3e86da72997a47014f7994bb4e46f7a6805b4f3c103b4fed955",
          "changed": 453
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "468x81",
          "kitSize": "468x81",
          "v138Sha256": "e2554d4a7c977a54df38e8194c90d3e141a4c8de130c6b20627edcf3fad855a2",
          "kitSha256": "9ba76ce92f3f495c3ed691b9077efe9c5601eb5707aa658f0cff7f592b7a9cbb",
          "changed": 522
        },
        "w412-dpr1.25-s2": {
          "v138Size": "468x159",
          "kitSize": "468x159",
          "v138Sha256": "295a8a0fcb040721b5908cc2e6aa49857c7ef5385f327574fced29d0044b4c1a",
          "kitSha256": "e69fa04f013fecfaaed17806b95107b47446e323b49810cae8bd267dd73c54d9",
          "changed": 1437
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "561x71",
          "kitSize": "561x71",
          "v138Sha256": "d41cf3649d4155a076e2dbc685bf8dca95a6bc88e98302afd3e98c51c7471812",
          "kitSha256": "33a385105a5d2ba1621dfe3a8325f3e9f1a7dcb8f5e2b210a98569d3b52768d7",
          "changed": 434
        },
        "w412-dpr1.5-s1": {
          "v138Size": "561x83",
          "kitSize": "561x83",
          "v138Sha256": "8230c37155cd97188cf24b0ca17898c8de000855ccade7a565e76b9c68071e07",
          "kitSha256": "04fcee0d7b3cf8a767b81f7ec53e076b40de3ce4fc1d39dacc490b7c84f9666f",
          "changed": 483
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "561x90",
          "kitSize": "561x90",
          "v138Sha256": "2939068ca875432d7ede6098f07906effd49aabeeebd47d0ca8f4bf81c9a7cc7",
          "kitSha256": "78597747ecb9a98edfd6fad34fc4c3078549f0d9ca6dec883691cec4997b8cc8",
          "changed": 603
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "561x98",
          "kitSize": "561x98",
          "v138Sha256": "366a0c79c8a94f2c5743d5d9dd0e5f786319b6072901c15adaf2ff7391535653",
          "kitSha256": "bd9635e827cd95444ae50a8cc6d3f830401e07f63d56993bb27c08e829190d6e",
          "changed": 680
        },
        "w412-dpr1.5-s2": {
          "v138Size": "561x191",
          "kitSize": "561x191",
          "v138Sha256": "a14f26b45a779ff1b5f85859a88538f46dd295a99ed367b63baddef049c9e2ce",
          "kitSha256": "c4188cb2444cd8a65b9cbaf62c5bc0194f5f9eb3215282a58c60634b0f1747d6",
          "changed": 1993
        },
        "w412-dpr2-s0.8": {
          "v138Size": "748x94",
          "kitSize": "748x94",
          "v138Sha256": "116a6b1ab43e7ec21f6a0603bf00fc9e842ae151ef795fa323b13ee1e1afac67",
          "kitSha256": "6c1e3c5228f25bbdf8e245fc2ed834d09f88a1816ae1618c59992743c6e1621e",
          "changed": 714
        },
        "w412-dpr2-s1": {
          "v138Size": "748x110",
          "kitSize": "748x110",
          "v138Sha256": "187ea213f944145447b3c36762827a4318c0d57c34bb7f6ebe6635a503980b19",
          "kitSha256": "84dbb1e0bfbb791ae691215984316c8c42939d2764d9afb44a0bec79c0ab820d",
          "changed": 788
        },
        "w412-dpr2-s1.15": {
          "v138Size": "748x120",
          "kitSize": "748x120",
          "v138Sha256": "e86da377aa6a8da944c1d0a5c595eafd2dec23943941294dbbaeb132651dcdc4",
          "kitSha256": "31609d8a729eb4a989ceaf04ed661a6f7d03e14e76a7d3f663adefd0d3e3b757",
          "changed": 966
        },
        "w412-dpr2-s1.3": {
          "v138Size": "748x130",
          "kitSize": "748x130",
          "v138Sha256": "3e48e93fdd3d60fe537600f77955513642447a68ee18731808922d8de60e77ce",
          "kitSha256": "fcf4b2377dbef32c70b41300ee29df2fd62efee816c9607c4669665881db18c2",
          "changed": 1124
        },
        "w412-dpr2-s2": {
          "v138Size": "748x254",
          "kitSize": "748x254",
          "v138Sha256": "eed3d738bba217859441eb237bc24a76e473f8935edfce66189cbebf9f28248b",
          "kitSha256": "edf81063e2129828a0e63aaa271af73f15e7255eac52fe58a889b7f5173ac4de",
          "changed": 3255
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "370x60",
          "kitSize": "370x60",
          "v138Sha256": "a9b60ca23d22bc70a74d61aea0b0a8b331619140a77fa93803eaa11453ffe9a4",
          "kitSha256": "2a30e0ba36ffb09753cded15b9cf22c80412961548d6088fb152c324040c6236",
          "changed": 324
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "370x65",
          "kitSize": "370x65",
          "v138Sha256": "fd0276afcdc1cd2ea47beae184f1009cff1f523a2f45b5ed2d7246d0c2d5a755",
          "kitSha256": "ec94578535c106e995c92fab93fdd7085e2d17984b6a55d16fa3e842e14c24f1",
          "changed": 393
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "370x127",
          "kitSize": "370x163",
          "v138Sha256": "a45e5f6b7f296a01a80f83def3d352f1907f9591e3d69a278e1245c063795648",
          "kitSha256": "fe5901ca5a9ce3eb77da0b1cdf974c4f54266567e9d69627b6a7915f56932c80",
          "changed": 20163
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "463x59",
          "kitSize": "463x59",
          "v138Sha256": "0cff490cbd6c37651ec8a91ee9f543700dd6a74c408f42b7d1a31e2552bba087",
          "kitSha256": "1ca66078ad31f1f246a563d02a2dbc5ca6cd4c8f2fea9ed2ad17c3b419daaa81",
          "changed": 319
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "463x69",
          "kitSize": "463x69",
          "v138Sha256": "c1725fb57e3698a2b7ef331f1d9db9d0e67104121f1a426f1a567361cfb332dd",
          "kitSha256": "8b7cbf3de631b2abfb682438085fe2075b1c5bc3059338359c7df3bcf3d5bbe4",
          "changed": 377
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "463x75",
          "kitSize": "463x75",
          "v138Sha256": "e8ca1057ea19f5f7a262ae614b2ff4ac047b80c77f64f8f08c39459bae6e2bfb",
          "kitSha256": "adcd07270765a725a6f4f874efc1147f073b72590e0228f02653e39346ea7f25",
          "changed": 453
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "463x81",
          "kitSize": "463x81",
          "v138Sha256": "f60d27ecef14c6f9f4e2d0ac78d3ee8a30bf479c2500a5d068f91e80194104b8",
          "kitSha256": "26b37fb512ae8d7f473d5a9cb921b412d9a5fdb1b3fc6bf776a38f53115a7217",
          "changed": 522
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "463x159",
          "kitSize": "463x204",
          "v138Sha256": "a65ea2acb2ac048ea2b7b177c0e1b2a86dc70095ff6fdb7851806b9bc5521ff5",
          "kitSha256": "ed01b987125cfd22ad42d627ceffc5cb809eca977e13c7f8cc6a5635e09ecc08",
          "changed": 30952
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "555x71",
          "kitSize": "555x71",
          "v138Sha256": "077fa370fce7c86344217f7743c756a93c24cb369fafa40d0721e0a3443fbf0e",
          "kitSha256": "f974148d8a2c1521d336b01b53202933269a3e5f37914b4e791dd889c240d0d8",
          "changed": 434
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "555x83",
          "kitSize": "555x83",
          "v138Sha256": "704021b236b6349f0df9744c89926f04c2e8905921ebf8abd0473f5b47fb10cc",
          "kitSha256": "67e83953200f6cadaea4827a79894f519c031aefdd08de31dab57cebe342f904",
          "changed": 483
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "555x90",
          "kitSize": "555x90",
          "v138Sha256": "c92983f90eb54c774bfb35f76264c53dd4deb6c5adc87da64f2f2c1bcae23212",
          "kitSha256": "6deca2277dd48cc025239e032c03cfcdc06562f687248b3fcda5dff8707c341b",
          "changed": 603
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "555x98",
          "kitSize": "555x98",
          "v138Sha256": "f1d6ae72f92be26003af3307eeda3bc0fc923ecb36dfc425aad0eead389c6496",
          "kitSha256": "5a665e11bac07a5f2cb492871c1292e65fa383aa8ce156ca56bec9d38e217f05",
          "changed": 680
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "555x191",
          "kitSize": "555x245",
          "v138Sha256": "80a8a263b219429f01973c734cca95dcf3ae3dcec4fedc9240bf1fa05b0eb4d3",
          "kitSha256": "6fbde1e2e5a7280ae9de715b103deeebfd9e4e3d10878010424c6f78c2893412",
          "changed": 43944
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "740x94",
          "kitSize": "740x94",
          "v138Sha256": "108b80e869f75204b3fa91a46eb28983ca081ee1415afabaf1878aac6a4034f7",
          "kitSha256": "10a91234560cac48cfc0c19e227fae3cd03a357f3b62970d617e113db14108db",
          "changed": 714
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "740x110",
          "kitSize": "740x110",
          "v138Sha256": "e74e76b770f66abaa26559f1703a44394c9e05fdb56383444da35e794ed23d1e",
          "kitSha256": "7e4de0d75125e3d6e01efa2e60bf14b936fd35385b835363fe2290d0031cc732",
          "changed": 788
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "740x120",
          "kitSize": "740x120",
          "v138Sha256": "99e3fa6cf72faa9a4f2752303734e19ce7225326176b8f39ad927e24cc93d1f3",
          "kitSha256": "c0c50156b41394362f57607a849b899cb0d48af704f9a0535ef567e87573c5cc",
          "changed": 966
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "740x130",
          "kitSize": "740x130",
          "v138Sha256": "c571a4b4dd7cb929a811c7f6c36c15bf07d554e60ed5824ef5d243c14e238ad4",
          "kitSha256": "5ad50a3e7e786e5e55b00d0bf1c308a42ca1328f4752befc5edab7f11e624c0e",
          "changed": 1124
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "740x254",
          "kitSize": "740x326",
          "v138Sha256": "288e8235c4af54520ef2a9dcf81bcbb4635bd0538e14d57e788414cabe864084",
          "kitSha256": "d68de85108202c7cfb7c337a7e6102c9d664951abb96492a4423beb89fb85deb",
          "changed": 76272
        }
      }
    },
    {
      "id": "a528-caption-determinate-pixels-two-forms",
      "ruling": "Analyst A528, A523 (permanent)",
      "cause": "A523 + A255: v1.38's own picture has two forms at this place; the kit's is always the same. Seen in hosted runs 51684280253, 51688779531 and 51690427105.",
      "removalTrigger": "permanent",
      "state": "caption-determinate",
      "pixels": {
        "w412-touch-dpr1-s0.8": {
          "v138Size": "370x33",
          "kitSize": "370x33",
          "v138Sha256": [
            "7bacc000b2959e4d9773d9ff89b24900c71705deaa0e838d3d59711b26f92f31",
            "3a2557ae9bd2695cf08383e01fdb5f6a78f6be31ee34542e3cb75a7615acdea3"
          ],
          "kitSha256": "7c4515b55da67034204283d7ed19e8ae61f8cf95cb04150d126e31eb5068d3a4",
          "changed": [
            131,
            133
          ]
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "370x55",
          "kitSize": "370x55",
          "v138Sha256": [
            "b154810359c74bbfe5b7e8a1248d3619dfc6c928d44d0766774e4a98104f4a0f",
            "6c6c5831023a829dbc9c0c9849f600ad22d5a65079398e2b56361b6794a29df2"
          ],
          "kitSha256": "ff1ecbc32a982a193621a6907201f9eca8738a1114df5789e0cad04a748fbf6b",
          "changed": [
            149,
            150
          ]
        }
      }
    },
    {
      "id": "a528-caption-indeterminate-pixels-two-forms",
      "ruling": "Analyst A528, A523 (permanent)",
      "cause": "A523 + A255: v1.38's own picture has two forms at this place; the kit's is always the same. Seen in hosted runs 51684280253, 51688779531 and 51690427105.",
      "removalTrigger": "permanent",
      "state": "caption-indeterminate",
      "pixels": {
        "w412-touch-dpr1-s0.8": {
          "v138Size": "370x47",
          "kitSize": "370x47",
          "v138Sha256": [
            "4e8fdec03a108805375acd51e45240d26648fd027faf005ca68715e2f4799287",
            "c759eba8a07de9d89bbafe8dda2c98780bf0f33bc1a5d35330a41bf371588a52"
          ],
          "kitSha256": "242465849222068e9bd1010fe96d52e92e6129d4b2386838534a488cf264a2e5",
          "changed": [
            224,
            223
          ]
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "370x55",
          "kitSize": "370x55",
          "v138Sha256": [
            "3e410cc666cb191e223493b1d5fce16da427ffaefb19ca37a61d4e55b0ce64fe",
            "beb8249b9cce8100d12239273d2badb5205bcf5468402890dbbb0b9fe7149ee3"
          ],
          "kitSha256": "7ff717b48981721988e911b3f4d8fc7567b110c1d007ba4af39f6132616df2e7",
          "changed": [
            273,
            274
          ]
        }
      }
    }
  ],
};
