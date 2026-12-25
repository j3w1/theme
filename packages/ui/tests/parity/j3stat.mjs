// J3Stat against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 4 draws Loaded, Loading skeleton, and Error in the page's States card (#states).
// - Analyst A53 permanent allowances recorded below for #states page-scoped .state-render .j3-stat.framed (html:2075),
//   .stat-skel (html:6121, prose line-height 20.8 vs 18 px, A25), and .j3-prose small (html:3502, A15).
//   Error scales 1.3 and 2 pass 48/48 at 0 changed px and stats.spec.mjs verifies component computed values. 360/360 pass.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > :first-child`;
const kit = "#parity-stat";

export default {
  id: "j3stat",
  route: "/components/j3stat/",
  v138: { hash: "j3stat" },
  kit: {
    fixture: "/tests/browser/parity-stat.ts",
    component: "J3Stat",
    props: { id: "parity-stat", framed: true },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    loaded: {
      inventory: "Loaded",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { label: "Components", value: 70 },
    },
    loading: {
      inventory: "Loading skeleton",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { loading: true },
    },
    error: {
      inventory: "Error",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { error: "Unavailable" },
    },
    amount: {
      inventory: "Examples: a framed amount with a falling detail (A416)",
      drive: "rest",
      parts: { amount: ".j3-money", label: ":scope > small:first-child", detail: ":scope > small:last-child" },
      v138: "#examples .stat-strip > .j3-stat:nth-child(3)",
      kit,
      props: { label: "Net change", value: -42, currency: "USD", detail: "▼ 3.2%", grid: { min: 155, gap: 8, tiles: 3 } },
    },
  },
  allow: [
    {
      "id": "a53-loaded-width",
      "ruling": "Analyst A53 (permanent, A15): v1.38 #states applies page-scoped .state-render .j3-stat.framed width:max-content min-width:160px (html:2075) and .j3-prose small (html:3502); component values verified on #example",
      "cause": "v1.38 #states applies page-scoped .state-render .j3-stat.framed width:max-content min-width:160px (html:2075) and .j3-prose small (html:3502); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "loaded",
      "part": "root",
      "property": "width",
      "v138": 160,
      "kit": 359
    },
    {
      "id": "a53-loading-width",
      "ruling": "Analyst A53 (permanent, A15 / A25): v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values verified on #example",
      "cause": "v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "loading",
      "part": "root",
      "property": "width",
      "v138": 160,
      "kit": 359
    },
    {
      "id": "a53-loading-line-height-s0-8",
      "ruling": "Analyst A53 (permanent, A15 / A25): v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values verified on #example",
      "cause": "v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "loading",
      "part": "root",
      "property": "line-height",
      "v138": "16.64px",
      "kit": "14.4px",
      "scale": 0.8
    },
    {
      "id": "a53-loading-background-color",
      "ruling": "Analyst A53 (permanent, A15 / A25): v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values verified on #example",
      "cause": "v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "loading",
      "part": "root",
      "property": "background-color",
      "v138": "rgba(0, 0, 0, 0)",
      "kit": "rgb(0, 0, 0)"
    },
    {
      "id": "a53-error-width-s0-8",
      "ruling": "Analyst A53 (permanent, A15): v1.38 #states applies page-scoped .state-render .j3-stat.framed width:max-content min-width:160px (html:2075) and .j3-prose small (html:3502); component values verified on #example",
      "cause": "v1.38 #states applies page-scoped .state-render .j3-stat.framed width:max-content min-width:160px (html:2075) and .j3-prose small (html:3502); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "error",
      "part": "root",
      "property": "width",
      "v138": 160,
      "kit": 125,
      "scale": 0.8
    },
    {
      "id": "a53-loading-line-height-s1",
      "ruling": "Analyst A53 (permanent, A15 / A25): v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values verified on #example",
      "cause": "v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "loading",
      "part": "root",
      "property": "line-height",
      "v138": "20.8px",
      "kit": "18px",
      "scale": 1
    },
    {
      "id": "a53-error-width-s1",
      "ruling": "Analyst A53 (permanent, A15): v1.38 #states applies page-scoped .state-render .j3-stat.framed width:max-content min-width:160px (html:2075) and .j3-prose small (html:3502); component values verified on #example",
      "cause": "v1.38 #states applies page-scoped .state-render .j3-stat.framed width:max-content min-width:160px (html:2075) and .j3-prose small (html:3502); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "error",
      "part": "root",
      "property": "width",
      "v138": 160,
      "kit": 136,
      "scale": 1
    },
    {
      "id": "a53-loading-line-height-s1-15",
      "ruling": "Analyst A53 (permanent, A15 / A25): v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values verified on #example",
      "cause": "v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "loading",
      "part": "root",
      "property": "line-height",
      "v138": "23.92px",
      "kit": "20.7px",
      "scale": 1.15
    },
    {
      "id": "a53-error-width-s1-15",
      "ruling": "Analyst A53 (permanent, A15): v1.38 #states applies page-scoped .state-render .j3-stat.framed width:max-content min-width:160px (html:2075) and .j3-prose small (html:3502); component values verified on #example",
      "cause": "v1.38 #states applies page-scoped .state-render .j3-stat.framed width:max-content min-width:160px (html:2075) and .j3-prose small (html:3502); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "error",
      "part": "root",
      "property": "width",
      "v138": 160,
      "kit": 158,
      "scale": 1.15
    },
    {
      "id": "a53-loading-line-height-s1-3",
      "ruling": "Analyst A53 (permanent, A15 / A25): v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values verified on #example",
      "cause": "v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "loading",
      "part": "root",
      "property": "line-height",
      "v138": "27.04px",
      "kit": "23.4px",
      "scale": 1.3
    },
    {
      "id": "a53-loading-line-height-s2",
      "ruling": "Analyst A53 (permanent, A15 / A25): v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values verified on #example",
      "cause": "v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "loading",
      "part": "root",
      "property": "line-height",
      "v138": "41.6px",
      "kit": "36px",
      "scale": 2
    },
    {
      "id": "a53-loaded-width-w1024",
      "ruling": "Analyst A53 (permanent, A15): v1.38 #states applies page-scoped .state-render .j3-stat.framed width:max-content min-width:160px (html:2075) and .j3-prose small (html:3502); component values verified on #example",
      "cause": "v1.38 #states applies page-scoped .state-render .j3-stat.framed width:max-content min-width:160px (html:2075) and .j3-prose small (html:3502); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "loaded",
      "part": "root",
      "property": "width",
      "v138": 160,
      "kit": 349,
      "width": 1024
    },
    {
      "id": "a53-loading-width-w1024",
      "ruling": "Analyst A53 (permanent, A15 / A25): v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values verified on #example",
      "cause": "v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "loading",
      "part": "root",
      "property": "width",
      "v138": 160,
      "kit": 349,
      "width": 1024
    },
    {
      "id": "a53-loaded-width-w412",
      "ruling": "Analyst A53 (permanent, A15): v1.38 #states applies page-scoped .state-render .j3-stat.framed width:max-content min-width:160px (html:2075) and .j3-prose small (html:3502); component values verified on #example",
      "cause": "v1.38 #states applies page-scoped .state-render .j3-stat.framed width:max-content min-width:160px (html:2075) and .j3-prose small (html:3502); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "loaded",
      "part": "root",
      "property": "width",
      "v138": 160,
      "kit": 358,
      "width": 412
    },
    {
      "id": "a53-loading-width-w412",
      "ruling": "Analyst A53 (permanent, A15 / A25): v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values verified on #example",
      "cause": "v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "loading",
      "part": "root",
      "property": "width",
      "v138": 160,
      "kit": 358,
      "width": 412
    },
    {
      "id": "a53-loaded-width-w412-touch",
      "ruling": "Analyst A53 (permanent, A15): v1.38 #states applies page-scoped .state-render .j3-stat.framed width:max-content min-width:160px (html:2075) and .j3-prose small (html:3502); component values verified on #example",
      "cause": "v1.38 #states applies page-scoped .state-render .j3-stat.framed width:max-content min-width:160px (html:2075) and .j3-prose small (html:3502); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "loaded",
      "part": "root",
      "property": "width",
      "v138": 160,
      "kit": 362,
      "width": 412,
      "touch": true
    },
    {
      "id": "a53-loading-width-w412-touch",
      "ruling": "Analyst A53 (permanent, A15 / A25): v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values verified on #example",
      "cause": "v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "loading",
      "part": "root",
      "property": "width",
      "v138": 160,
      "kit": 362,
      "width": 412,
      "touch": true
    },
    {
      "id": "a53-loaded-pixels",
      "ruling": "Analyst A53 (permanent, A15): v1.38 #states applies page-scoped .state-render .j3-stat.framed width:max-content min-width:160px (html:2075) and .j3-prose small (html:3502); component values verified on #example",
      "cause": "v1.38 #states applies page-scoped .state-render .j3-stat.framed width:max-content min-width:160px (html:2075) and .j3-prose small (html:3502); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "loaded",
      "pixels": {
        "w1440-dpr1-s0.8": {
          "v138Size": "168x76",
          "kitSize": "367x76",
          "v138Sha256": "b8bbb745335143039f298b35cc7c922a520348ac5602efeabcca923de3c48adb",
          "kitSha256": "c0341eb38d15a04b8bd3d008d1ae9562ba4382ffc8686e27867f19be34d66b5c",
          "changed": 15522
        },
        "w1440-dpr1-s1": {
          "v138Size": "168x86",
          "kitSize": "367x86",
          "v138Sha256": "726f541d325c7e92a976295153a13970eeb9c939cf36633e30f03c2777eb4e45",
          "kitSha256": "183cb7119479fc2ebf52f99749df7d693b1acbea30e99a2373700ef60b33eff5",
          "changed": 17581
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "168x93",
          "kitSize": "367x93",
          "v138Sha256": "47930adc1581d4c4b7ff0eec19012688a5ef0e69c5118a6facdf5bf168199a90",
          "kitSha256": "de1e8a6311f3ad0f55aa28145567b3ff260cfc05dda4366eb2bf74b0e39759c5",
          "changed": 19058
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "168x100",
          "kitSize": "367x100",
          "v138Sha256": "26489102e0bdd14afc89a58148b36192cea8da8237a96d08537a93aa0dca9681",
          "kitSha256": "7496fea67e7741de5d69bc3b2570afc73c9748645db0224425933418a6c5ab95",
          "changed": 20552
        },
        "w1440-dpr1-s2": {
          "v138Size": "168x128",
          "kitSize": "367x128",
          "v138Sha256": "50cee62b51c100c698fad8826a239abae5a36eb445aeb153be87325b013832af",
          "kitSha256": "f2630ae85023d6410c291eb2108f72efded4d5f0ecc32f3abaf8815a36e6aab4",
          "changed": 27000
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "210x95",
          "kitSize": "459x95",
          "v138Sha256": "50863dfe36a727adeffd78bc1ada7491b495cdf17677d73a39a7784c3c204ab5",
          "kitSha256": "0b4fb1717b682620a4dc293b0d4afbcf4ed9a0428a9db00f93f12dcb6b5eb207",
          "changed": 24283
        },
        "w1440-dpr1.25-s1": {
          "v138Size": "210x108",
          "kitSize": "459x108",
          "v138Sha256": "48bb81a26d744979c3eb29753a9a318e35db2ca6e56fda89893a3c3d82a15ac9",
          "kitSha256": "b0c2df6257e1ecc31c5cef6ac8368e786315364dfb29901c7b211aea2ca0a28d",
          "changed": 27741
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "210x116",
          "kitSize": "459x116",
          "v138Sha256": "8cbf5a125ecbc98dca9c81e8e00d89bfa5b5022bb4243ff93980f02e0804d324",
          "kitSha256": "07df93a116ea521f04cb88244750645a75411643eea1203def2203de8d3d12c4",
          "changed": 29767
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "210x125",
          "kitSize": "459x125",
          "v138Sha256": "81da35de0046b8d5bf597b761ca9bba438c201d7454dff2108c2e4c164ea05f5",
          "kitSha256": "9a8fc6c73981f076e6dcbc06be52d5036a2547db7f3d1b93cafff5a9701bac7e",
          "changed": 32142
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "210x160",
          "kitSize": "459x160",
          "v138Sha256": "efd585c4fab1a4d5e3339fc455a348e625e5f400fe436313f1b2f4743a29e4ac",
          "kitSha256": "39b4f17dad4bcad12a133d0c72fd434291f933505b354ee3ade8f7dc5e57e39f",
          "changed": 42207
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "252x114",
          "kitSize": "551x114",
          "v138Sha256": "2d09b142e856e7c36b25cddfa97699689e1d5afc401ad51c84cf44a87d1ea5c4",
          "kitSha256": "708e394663a4d126d7d99adda72fda29f4cd9da69413523f63b098369d9a3b51",
          "changed": 34903
        },
        "w1440-dpr1.5-s1": {
          "v138Size": "252x129",
          "kitSize": "551x129",
          "v138Sha256": "a6f81e3b879e8d3224ed8d526c96cfedf4d36a8a7c655b526bd0c33bcf66c867",
          "kitSha256": "badf26369db6b805b5e60c2c00e586b53ecce461c94b7f41fbd1634347c91ed1",
          "changed": 39494
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "252x140",
          "kitSize": "551x140",
          "v138Sha256": "3452d428e87781292f4f7e5928ca394d4aa46f47416ec90de0e9e794348ec411",
          "kitSha256": "8e69b8bf12c04846664b7b449fed71cf4c56bb10fdd965e3f2a74951d6471eb2",
          "changed": 42967
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "252x150",
          "kitSize": "551x150",
          "v138Sha256": "397f9fc52768ea89fd459a1ac91ac21d06d3962c8cf5606c549240fe64236a07",
          "kitSha256": "f7a5e8146d94ec55308a888396d5289edd8f7ac46ac981958635fd04518ffbad",
          "changed": 46158
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "252x192",
          "kitSize": "551x192",
          "v138Sha256": "6780532b14b1ad0452539601471764c11d243f4d32fa31bfa4944a9d9f2508b5",
          "kitSha256": "9fbf7c54b300945b14ab0440de2611ee8759e765649489d357cc2e25c7a02b7d",
          "changed": 60580
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "336x152",
          "kitSize": "734x152",
          "v138Sha256": "4b3e29c36af207c38049f54e4a125f12f505874402b77fcdbe7299a9c5e8dc98",
          "kitSha256": "51a676333f93e391ae71fed2a839e3b5dd4629a76ef362646cdda35305b4fcdb",
          "changed": 61782
        },
        "w1440-dpr2-s1": {
          "v138Size": "336x172",
          "kitSize": "734x172",
          "v138Sha256": "8f9e19b822076acee96d2b234945af6bbb125803a8899f9a865cfdf989e8a2ea",
          "kitSha256": "8bd6d6c4803f084f991ffe174ddae4327cdf0fd8a28332a391a50ab1feb3fc7c",
          "changed": 69881
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "336x186",
          "kitSize": "734x186",
          "v138Sha256": "382df82c25bc6ba285a9264fa1946a574543cfe151abf12b5b43bc9874193b67",
          "kitSha256": "eb4804f12d4c98a757fe2e477c5347cd1f812965648c91face4e3f0d7d8a2c86",
          "changed": 75739
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "336x200",
          "kitSize": "734x200",
          "v138Sha256": "81971937fc48807701ed6c0cb98529bb7d178dc8470cd6d447f4a4bc422cfaa4",
          "kitSha256": "3752c1151d4a5152af1baf9fe8c3e2be98b50470a57c83955ccd94f063f2708c",
          "changed": 81611
        },
        "w1440-dpr2-s2": {
          "v138Size": "336x256",
          "kitSize": "734x256",
          "v138Sha256": "79152f8719ad749c7e6af38f0454485454ffdf1e86c5693ce6ee0cfa204b7312",
          "kitSha256": "5c2c03b70a3ee22acbfee031a74fbe6aedc72d44228a0af3b7b5063f85db13f6",
          "changed": 107008
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "168x76",
          "kitSize": "367x76",
          "v138Sha256": "b8bbb745335143039f298b35cc7c922a520348ac5602efeabcca923de3c48adb",
          "kitSha256": "c0341eb38d15a04b8bd3d008d1ae9562ba4382ffc8686e27867f19be34d66b5c",
          "changed": 15522
        },
        "w1280-dpr1-s1": {
          "v138Size": "168x86",
          "kitSize": "367x86",
          "v138Sha256": "726f541d325c7e92a976295153a13970eeb9c939cf36633e30f03c2777eb4e45",
          "kitSha256": "183cb7119479fc2ebf52f99749df7d693b1acbea30e99a2373700ef60b33eff5",
          "changed": 17581
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "168x93",
          "kitSize": "367x93",
          "v138Sha256": "47930adc1581d4c4b7ff0eec19012688a5ef0e69c5118a6facdf5bf168199a90",
          "kitSha256": "de1e8a6311f3ad0f55aa28145567b3ff260cfc05dda4366eb2bf74b0e39759c5",
          "changed": 19058
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "168x100",
          "kitSize": "367x100",
          "v138Sha256": "26489102e0bdd14afc89a58148b36192cea8da8237a96d08537a93aa0dca9681",
          "kitSha256": "7496fea67e7741de5d69bc3b2570afc73c9748645db0224425933418a6c5ab95",
          "changed": 20552
        },
        "w1280-dpr1-s2": {
          "v138Size": "168x122",
          "kitSize": "367x122",
          "v138Sha256": "6033209585edffd5370006bde11b9a3fa7d64ce8974b480f3837c44731f4b909",
          "kitSha256": "ae773017f1097c6b6851bd346682fef39cafb557daa6aff60d648696dbed60b0",
          "changed": 25800
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "210x95",
          "kitSize": "459x95",
          "v138Sha256": "50863dfe36a727adeffd78bc1ada7491b495cdf17677d73a39a7784c3c204ab5",
          "kitSha256": "0b4fb1717b682620a4dc293b0d4afbcf4ed9a0428a9db00f93f12dcb6b5eb207",
          "changed": 24283
        },
        "w1280-dpr1.25-s1": {
          "v138Size": "210x108",
          "kitSize": "459x108",
          "v138Sha256": "48bb81a26d744979c3eb29753a9a318e35db2ca6e56fda89893a3c3d82a15ac9",
          "kitSha256": "b0c2df6257e1ecc31c5cef6ac8368e786315364dfb29901c7b211aea2ca0a28d",
          "changed": 27741
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "210x116",
          "kitSize": "459x116",
          "v138Sha256": "8cbf5a125ecbc98dca9c81e8e00d89bfa5b5022bb4243ff93980f02e0804d324",
          "kitSha256": "07df93a116ea521f04cb88244750645a75411643eea1203def2203de8d3d12c4",
          "changed": 29767
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "210x125",
          "kitSize": "459x125",
          "v138Sha256": "81da35de0046b8d5bf597b761ca9bba438c201d7454dff2108c2e4c164ea05f5",
          "kitSha256": "9a8fc6c73981f076e6dcbc06be52d5036a2547db7f3d1b93cafff5a9701bac7e",
          "changed": 32142
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "210x153",
          "kitSize": "459x153",
          "v138Sha256": "2d804f0ffdb21c35c3447d29ee18bd6c7e9edd42e61c65a7c2f15f8c43ced30a",
          "kitSha256": "bf14e76395e14f5dd176480683782df7796dff571a29806adb99fea5562adb52",
          "changed": 40450
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "252x114",
          "kitSize": "551x114",
          "v138Sha256": "2d09b142e856e7c36b25cddfa97699689e1d5afc401ad51c84cf44a87d1ea5c4",
          "kitSha256": "708e394663a4d126d7d99adda72fda29f4cd9da69413523f63b098369d9a3b51",
          "changed": 34903
        },
        "w1280-dpr1.5-s1": {
          "v138Size": "252x129",
          "kitSize": "551x129",
          "v138Sha256": "a6f81e3b879e8d3224ed8d526c96cfedf4d36a8a7c655b526bd0c33bcf66c867",
          "kitSha256": "badf26369db6b805b5e60c2c00e586b53ecce461c94b7f41fbd1634347c91ed1",
          "changed": 39494
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "252x140",
          "kitSize": "551x140",
          "v138Sha256": "3452d428e87781292f4f7e5928ca394d4aa46f47416ec90de0e9e794348ec411",
          "kitSha256": "8e69b8bf12c04846664b7b449fed71cf4c56bb10fdd965e3f2a74951d6471eb2",
          "changed": 42967
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "252x150",
          "kitSize": "551x150",
          "v138Sha256": "397f9fc52768ea89fd459a1ac91ac21d06d3962c8cf5606c549240fe64236a07",
          "kitSha256": "f7a5e8146d94ec55308a888396d5289edd8f7ac46ac981958635fd04518ffbad",
          "changed": 46158
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "252x183",
          "kitSize": "551x183",
          "v138Sha256": "494d54fdf7ac5bdc4796ff1f04b746793a1cd3a7fdc1544664d3f734fcd66890",
          "kitSha256": "d851fc2e7dd707b103f3aca2f1f43bb5567ab5e055bc1065d1a1496994cb9c0f",
          "changed": 57871
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "336x152",
          "kitSize": "734x152",
          "v138Sha256": "4b3e29c36af207c38049f54e4a125f12f505874402b77fcdbe7299a9c5e8dc98",
          "kitSha256": "51a676333f93e391ae71fed2a839e3b5dd4629a76ef362646cdda35305b4fcdb",
          "changed": 61782
        },
        "w1280-dpr2-s1": {
          "v138Size": "336x172",
          "kitSize": "734x172",
          "v138Sha256": "8f9e19b822076acee96d2b234945af6bbb125803a8899f9a865cfdf989e8a2ea",
          "kitSha256": "8bd6d6c4803f084f991ffe174ddae4327cdf0fd8a28332a391a50ab1feb3fc7c",
          "changed": 69881
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "336x186",
          "kitSize": "734x186",
          "v138Sha256": "382df82c25bc6ba285a9264fa1946a574543cfe151abf12b5b43bc9874193b67",
          "kitSha256": "eb4804f12d4c98a757fe2e477c5347cd1f812965648c91face4e3f0d7d8a2c86",
          "changed": 75739
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "336x200",
          "kitSize": "734x200",
          "v138Sha256": "81971937fc48807701ed6c0cb98529bb7d178dc8470cd6d447f4a4bc422cfaa4",
          "kitSha256": "3752c1151d4a5152af1baf9fe8c3e2be98b50470a57c83955ccd94f063f2708c",
          "changed": 81611
        },
        "w1280-dpr2-s2": {
          "v138Size": "336x244",
          "kitSize": "734x244",
          "v138Sha256": "92b6e9b5b5469d8c0e61cade970cd07cf029cd808f1e5a01ab43aef8a06d4fd6",
          "kitSha256": "66c2c59d2b43263bd1854057608dc58076d8d56b68b3702bea22361e3537497a",
          "changed": 102208
        },
        "w1024-dpr1-s0.8": {
          "v138Size": "168x76",
          "kitSize": "357x76",
          "v138Sha256": "b8bbb745335143039f298b35cc7c922a520348ac5602efeabcca923de3c48adb",
          "kitSha256": "19d981cd604802758863f513978753b35b555ae3ebf3e069364c9d803f0d0b1b",
          "changed": 14762
        },
        "w1024-dpr1-s1": {
          "v138Size": "168x86",
          "kitSize": "357x86",
          "v138Sha256": "726f541d325c7e92a976295153a13970eeb9c939cf36633e30f03c2777eb4e45",
          "kitSha256": "7e01689379a52aa71345a3225cc79c44462a3911739bbe77a7835a30ef904210",
          "changed": 16721
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "168x93",
          "kitSize": "357x93",
          "v138Sha256": "47930adc1581d4c4b7ff0eec19012688a5ef0e69c5118a6facdf5bf168199a90",
          "kitSha256": "5589cba9edcea6e58ab80f7144bdbaa627a72e63769ba6f222d1e032e6b66beb",
          "changed": 18128
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "168x99",
          "kitSize": "357x99",
          "v138Sha256": "db88bc40f14f5ff1ae00705e910bc27ec60a33afd01b7b6b720e73ad6165c4d2",
          "kitSha256": "04561724fc9951e156873616e7a0b598493e143f7064b63e5a5c1df724459681",
          "changed": 19363
        },
        "w1024-dpr1-s2": {
          "v138Size": "168x114",
          "kitSize": "357x114",
          "v138Sha256": "5a3102dfd972078ddf60087dfded1cc3856ec84efe69f904c2822abfed20756c",
          "kitSha256": "2eb2691daf903386e5a0d40eb23d303015d86db936bab9952ae73a90a689dfe0",
          "changed": 23060
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "210x95",
          "kitSize": "446x95",
          "v138Sha256": "50863dfe36a727adeffd78bc1ada7491b495cdf17677d73a39a7784c3c204ab5",
          "kitSha256": "ad5efdb81b0774c51dce4a83e36b87a769bbcb2c2bee1f252029ac3dab3db4ae",
          "changed": 23048
        },
        "w1024-dpr1.25-s1": {
          "v138Size": "210x108",
          "kitSize": "446x108",
          "v138Sha256": "48bb81a26d744979c3eb29753a9a318e35db2ca6e56fda89893a3c3d82a15ac9",
          "kitSha256": "13ee44d32b1560e36861f1e1460168d803a634ae3ba2337bbec0e321d22be1b9",
          "changed": 26337
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "210x116",
          "kitSize": "446x116",
          "v138Sha256": "8cbf5a125ecbc98dca9c81e8e00d89bfa5b5022bb4243ff93980f02e0804d324",
          "kitSha256": "c3edde13130cae68b92085e030ce6a5e45bab186765cd77dbb4fc1cc66122c19",
          "changed": 28259
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "210x124",
          "kitSize": "446x124",
          "v138Sha256": "e9d45cc6b2909b3503c3c39938062e27b250e68718683936a4d2176123bf2484",
          "kitSha256": "092c980541250274e722ef1d2c80354da67bba84bb16218a31022faedd0f4c9f",
          "changed": 30281
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "210x143",
          "kitSize": "446x143",
          "v138Sha256": "999705d1400afc31432f4ad4194f2e64c36d35af40721788b106ca38a32a3847",
          "kitSha256": "323629e0098ecd0c53869d4c244ca8d4322fde3e05420320597760fdc99cf6cf",
          "changed": 36081
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "252x114",
          "kitSize": "536x114",
          "v138Sha256": "2d09b142e856e7c36b25cddfa97699689e1d5afc401ad51c84cf44a87d1ea5c4",
          "kitSha256": "e992c9a89574af7b6589b7984ca5803b700c0a5a21ce8d6217f9056c035d2caf",
          "changed": 33193
        },
        "w1024-dpr1.5-s1": {
          "v138Size": "252x129",
          "kitSize": "536x129",
          "v138Sha256": "a6f81e3b879e8d3224ed8d526c96cfedf4d36a8a7c655b526bd0c33bcf66c867",
          "kitSha256": "45208988e29e585052ca09bf39c694b238f7c95ae4a2625d74bacf427ed5fbf8",
          "changed": 37559
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "252x140",
          "kitSize": "536x140",
          "v138Sha256": "3452d428e87781292f4f7e5928ca394d4aa46f47416ec90de0e9e794348ec411",
          "kitSha256": "92c8fe15989cd6e40a5a2f84d86925f39fe9432b6ff83fac8148f10d17be79ef",
          "changed": 40867
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "252x149",
          "kitSize": "536x149",
          "v138Sha256": "06a9521bff851ef11102c575c4d53c683e29d7f8e8ed7cf1250dfb830e34662d",
          "kitSha256": "f94daf186fc7f9c6615209482ab8f5da13ade1828f25ee9de64f2fdb3586d7dc",
          "changed": 43624
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "252x171",
          "kitSize": "536x171",
          "v138Sha256": "5ded38c409115ed768c5c1a2bc2231b4bcc4aa63e973389711b1f6a9e4ba3a10",
          "kitSha256": "d4800837975eaae9fe7f17efe7867c1b20923523401050617627afa3abb660c7",
          "changed": 51694
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "336x152",
          "kitSize": "714x152",
          "v138Sha256": "4b3e29c36af207c38049f54e4a125f12f505874402b77fcdbe7299a9c5e8dc98",
          "kitSha256": "95de95539cf8b16576480a696962c52906065ed5fc417e9385c1f15c5814ec0f",
          "changed": 58742
        },
        "w1024-dpr2-s1": {
          "v138Size": "336x172",
          "kitSize": "714x172",
          "v138Sha256": "8f9e19b822076acee96d2b234945af6bbb125803a8899f9a865cfdf989e8a2ea",
          "kitSha256": "e80e4f8d7df634062a815fd7f61325f1e7fd2f09930c4367213cc4ff58699608",
          "changed": 66441
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "336x186",
          "kitSize": "714x186",
          "v138Sha256": "382df82c25bc6ba285a9264fa1946a574543cfe151abf12b5b43bc9874193b67",
          "kitSha256": "e8c32b9754c4f2020792879196d1ec771f895940819d27532ae4d02a1deb9e17",
          "changed": 72019
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "336x198",
          "kitSize": "714x198",
          "v138Sha256": "aed452dd2828f453db2b559a33f4fda9cef8c06653c8f8ac1eee428e75f04051",
          "kitSha256": "3861d3670715386bf4f7eb89d7c96f06e7ce55037e4efc1be68237c447df59fa",
          "changed": 76855
        },
        "w1024-dpr2-s2": {
          "v138Size": "336x228",
          "kitSize": "714x228",
          "v138Sha256": "7ed859010e55eb2499b96ada92ba2245fddd75eba71fb6098fa9b7c6cc9b2be0",
          "kitSha256": "e9fbea42599c7fb48573ad65bf08c862771fc797f8e9ed9116b2ea60166c9577",
          "changed": 91248
        },
        "w412-dpr1-s0.8": {
          "v138Size": "168x68",
          "kitSize": "366x68",
          "v138Sha256": "ed8e411437e77d55946e5cf3afd5927771cfccaff1a905644c2afce62b03d7a1",
          "kitSha256": "c70a779903b4f2700d16f9da16421d4ccd1a27a63025074bac5b02bc0b769870",
          "changed": 13854
        },
        "w412-dpr1-s1": {
          "v138Size": "168x76",
          "kitSize": "366x76",
          "v138Sha256": "03a0add4f1fec48117d31185508ed216f4848c8886999e962536e59b16630ff8",
          "kitSha256": "ce86fa6c2df3c85a5db24cebac0eaace629033fa7bcfe648ed4ffa39deaadb3b",
          "changed": 15505
        },
        "w412-dpr1-s1.15": {
          "v138Size": "168x81",
          "kitSize": "366x81",
          "v138Sha256": "685c5875be8036cdceda413c6041457d3aa6b3596a243804a3638cef7304378e",
          "kitSha256": "173dab584bca2869916f91003811fd33a5dad7a3d36936cb203e01c859503095",
          "changed": 16578
        },
        "w412-dpr1-s1.3": {
          "v138Size": "168x87",
          "kitSize": "366x87",
          "v138Sha256": "d5d8bda9372d2a719054860611a1b220c7de357a68174635494ca9a5e86ce0f4",
          "kitSha256": "4c58d244902d59e13c110c95d0dba1ecae545cbca976aba0117fd16ffa707fa2",
          "changed": 17865
        },
        "w412-dpr1-s2": {
          "v138Size": "168x114",
          "kitSize": "366x114",
          "v138Sha256": "5a3102dfd972078ddf60087dfded1cc3856ec84efe69f904c2822abfed20756c",
          "kitSha256": "e145e10f5757151e9a68f64733005af58e7da4dd5ae66babfdad73d91250ad4b",
          "changed": 24086
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "210x85",
          "kitSize": "458x85",
          "v138Sha256": "b78140baab35b15f726fd95a8c61181495c2d67750c7b5bae7dde8f27192aa41",
          "kitSha256": "fabed3b083725fc83d37ed8821cdf50633e1ed7a13fda56c2d1441a7e63fd33a",
          "changed": 21688
        },
        "w412-dpr1.25-s1": {
          "v138Size": "210x95",
          "kitSize": "458x95",
          "v138Sha256": "09edc7c7bdd8eccadb06b2954085f66d914d5987598f4e8f0da5ee4f85a34f0a",
          "kitSha256": "1730e4ff40647d3bd61b3acd7776ef4e02b67aa7489630a547edd1232d7e431c",
          "changed": 24383
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "210x101",
          "kitSize": "458x101",
          "v138Sha256": "f3d68b2ce499d5542efee128e03b25c07c2b67ae7bc7ff6f242c83ada4cc0da3",
          "kitSha256": "9496aebd4789903f563dbd29f92b963548c176f22b880c4c9671ac45f1951903",
          "changed": 25905
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "210x109",
          "kitSize": "458x109",
          "v138Sha256": "6e0ec3b8f5dbe2b521cb0d80a6f82f9e06425594fb4aa50b3016b5201954ea22",
          "kitSha256": "fdb00b64110af96b6f92c820a0c6cbd4c0aa363d869b16722d7f83d264eeae9f",
          "changed": 28017
        },
        "w412-dpr1.25-s2": {
          "v138Size": "210x143",
          "kitSize": "458x143",
          "v138Sha256": "999705d1400afc31432f4ad4194f2e64c36d35af40721788b106ca38a32a3847",
          "kitSha256": "66992ef9ddcb5cf6a000fe3b2327c9e9b9ecace0566aaf49b23305275561d815",
          "changed": 37797
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "252x102",
          "kitSize": "549x102",
          "v138Sha256": "bfe52a6a53a3e38b29bc3ed0327f771e6cb13cb8f74b9b7cce9d0e28bd9b7bba",
          "kitSha256": "d6fbee89614b0bf45d55db8e65a0e626090a77b3905a03b45daee51f05c89c83",
          "changed": 31087
        },
        "w412-dpr1.5-s1": {
          "v138Size": "252x114",
          "kitSize": "549x114",
          "v138Sha256": "1bf9ee0befca3faf6c5826b1827bb28ea72ed029e65ef4a575d3fdf0e88805bd",
          "kitSha256": "cc1fe5e4e75f820a19ae4e6e378f70826dd28fc6213656fe3e250e8ed9c600b1",
          "changed": 34751
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "252x122",
          "kitSize": "549x122",
          "v138Sha256": "c26cc89a76c1c4a254fd235959279203735785dc8c5899367a9e5d37fa5a8000",
          "kitSha256": "dbf55a657fdf3b013056f6c099c421686828b126805ce5ede3bec69cc7fc1c1b",
          "changed": 37309
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "252x131",
          "kitSize": "549x131",
          "v138Sha256": "b95b73f4ec3489061281d2039ee11f4346564ceaa39eea8248596ccaf07dcf31",
          "kitSha256": "24e6800cb0f316047c68ae72fc7d184b2212cbe489718efce513406ed649a734",
          "changed": 40175
        },
        "w412-dpr1.5-s2": {
          "v138Size": "252x171",
          "kitSize": "549x171",
          "v138Sha256": "de9a028d8773744daa604bdead974e2398a59326dc29433fee62bc5f3bbb4f55",
          "kitSha256": "316cc71e92552dc821b5a90b439be6160a6264de2844172ac4fd0bba831f5dcb",
          "changed": 54023
        },
        "w412-dpr2-s0.8": {
          "v138Size": "336x136",
          "kitSize": "732x136",
          "v138Sha256": "273dad3143eb009737101d1362f8f40b20896d913657513641527971aba8e243",
          "kitSha256": "fe00b29f34fe9bd0590ccaef7ccfd938bafafe3c26cae6d0f5ecdb9bcb4d89a8",
          "changed": 55110
        },
        "w412-dpr2-s1": {
          "v138Size": "336x152",
          "kitSize": "732x152",
          "v138Sha256": "4da8e438b6de706ccad37775efa6a12db7ee7cca3c5ff87e3767c4760ab0b240",
          "kitSha256": "a9c438af9d7da8e7de7be2ff5303bfc4651c5b7ace02382d17e2c80bc1096a05",
          "changed": 61577
        },
        "w412-dpr2-s1.15": {
          "v138Size": "336x162",
          "kitSize": "732x162",
          "v138Sha256": "f83a4636a3517228b30baef1a07d924c353e796e87621efa4d2fe1bc47c03294",
          "kitSha256": "8c0be5feef981d5e1dada56702699f7961be037398f16b9c20bd446503121216",
          "changed": 65815
        },
        "w412-dpr2-s1.3": {
          "v138Size": "336x174",
          "kitSize": "732x174",
          "v138Sha256": "031b8536b69b26d607fb623f11cc30a4333b969b59146aa8ddf520200e7c8581",
          "kitSha256": "f985a2b4a6c059b71f91c45ecd1e777806618653197e143451e215ec12468b8a",
          "changed": 70863
        },
        "w412-dpr2-s2": {
          "v138Size": "336x228",
          "kitSize": "732x228",
          "v138Sha256": "7800953ced7a99baefe76358886504f085615057c3964e66316d1fef6b44e8ea",
          "kitSha256": "6ab34413bca1400e911bea999bd4e54759224161f84176ee291c2b4db20672ac",
          "changed": 95352
        },
        "w1600-dpr1-s0.8": {
          "v138Size": "168x76",
          "kitSize": "367x76",
          "v138Sha256": "b8bbb745335143039f298b35cc7c922a520348ac5602efeabcca923de3c48adb",
          "kitSha256": "c0341eb38d15a04b8bd3d008d1ae9562ba4382ffc8686e27867f19be34d66b5c",
          "changed": 15522
        },
        "w1600-dpr1-s1": {
          "v138Size": "168x86",
          "kitSize": "367x86",
          "v138Sha256": "726f541d325c7e92a976295153a13970eeb9c939cf36633e30f03c2777eb4e45",
          "kitSha256": "183cb7119479fc2ebf52f99749df7d693b1acbea30e99a2373700ef60b33eff5",
          "changed": 17581
        },
        "w1600-dpr1-s1.15": {
          "v138Size": "168x93",
          "kitSize": "367x93",
          "v138Sha256": "47930adc1581d4c4b7ff0eec19012688a5ef0e69c5118a6facdf5bf168199a90",
          "kitSha256": "de1e8a6311f3ad0f55aa28145567b3ff260cfc05dda4366eb2bf74b0e39759c5",
          "changed": 19058
        },
        "w1600-dpr1-s1.3": {
          "v138Size": "168x100",
          "kitSize": "367x100",
          "v138Sha256": "26489102e0bdd14afc89a58148b36192cea8da8237a96d08537a93aa0dca9681",
          "kitSha256": "7496fea67e7741de5d69bc3b2570afc73c9748645db0224425933418a6c5ab95",
          "changed": 20552
        },
        "w1600-dpr1-s2": {
          "v138Size": "168x134",
          "kitSize": "367x134",
          "v138Sha256": "59bc45f700cfa418daf98285907b804470d3453d58b13082515d2e0289e0401d",
          "kitSha256": "1a71802f373b4faa0314caace9f62ffc5feca68eec9ee605530426b9151316ef",
          "changed": 28200
        },
        "w1600-dpr1.25-s0.8": {
          "v138Size": "210x95",
          "kitSize": "459x95",
          "v138Sha256": "50863dfe36a727adeffd78bc1ada7491b495cdf17677d73a39a7784c3c204ab5",
          "kitSha256": "0b4fb1717b682620a4dc293b0d4afbcf4ed9a0428a9db00f93f12dcb6b5eb207",
          "changed": 24283
        },
        "w1600-dpr1.25-s1": {
          "v138Size": "210x108",
          "kitSize": "459x108",
          "v138Sha256": "48bb81a26d744979c3eb29753a9a318e35db2ca6e56fda89893a3c3d82a15ac9",
          "kitSha256": "b0c2df6257e1ecc31c5cef6ac8368e786315364dfb29901c7b211aea2ca0a28d",
          "changed": 27741
        },
        "w1600-dpr1.25-s1.15": {
          "v138Size": "210x116",
          "kitSize": "459x116",
          "v138Sha256": "8cbf5a125ecbc98dca9c81e8e00d89bfa5b5022bb4243ff93980f02e0804d324",
          "kitSha256": "07df93a116ea521f04cb88244750645a75411643eea1203def2203de8d3d12c4",
          "changed": 29767
        },
        "w1600-dpr1.25-s1.3": {
          "v138Size": "210x125",
          "kitSize": "459x125",
          "v138Sha256": "81da35de0046b8d5bf597b761ca9bba438c201d7454dff2108c2e4c164ea05f5",
          "kitSha256": "9a8fc6c73981f076e6dcbc06be52d5036a2547db7f3d1b93cafff5a9701bac7e",
          "changed": 32142
        },
        "w1600-dpr1.25-s2": {
          "v138Size": "210x168",
          "kitSize": "459x168",
          "v138Sha256": "cc742df7beb92a61a7b8473fe08bcd05ecb1618e699fff2ec995507c3197367a",
          "kitSha256": "b2733b049a8833b40afb00eaac03ae41aa4341f0b48334def948977071fe208d",
          "changed": 44215
        },
        "w1600-dpr1.5-s0.8": {
          "v138Size": "252x114",
          "kitSize": "551x114",
          "v138Sha256": "2d09b142e856e7c36b25cddfa97699689e1d5afc401ad51c84cf44a87d1ea5c4",
          "kitSha256": "708e394663a4d126d7d99adda72fda29f4cd9da69413523f63b098369d9a3b51",
          "changed": 34903
        },
        "w1600-dpr1.5-s1": {
          "v138Size": "252x129",
          "kitSize": "551x129",
          "v138Sha256": "a6f81e3b879e8d3224ed8d526c96cfedf4d36a8a7c655b526bd0c33bcf66c867",
          "kitSha256": "badf26369db6b805b5e60c2c00e586b53ecce461c94b7f41fbd1634347c91ed1",
          "changed": 39494
        },
        "w1600-dpr1.5-s1.15": {
          "v138Size": "252x140",
          "kitSize": "551x140",
          "v138Sha256": "3452d428e87781292f4f7e5928ca394d4aa46f47416ec90de0e9e794348ec411",
          "kitSha256": "8e69b8bf12c04846664b7b449fed71cf4c56bb10fdd965e3f2a74951d6471eb2",
          "changed": 42967
        },
        "w1600-dpr1.5-s1.3": {
          "v138Size": "252x150",
          "kitSize": "551x150",
          "v138Sha256": "397f9fc52768ea89fd459a1ac91ac21d06d3962c8cf5606c549240fe64236a07",
          "kitSha256": "f7a5e8146d94ec55308a888396d5289edd8f7ac46ac981958635fd04518ffbad",
          "changed": 46158
        },
        "w1600-dpr1.5-s2": {
          "v138Size": "252x201",
          "kitSize": "551x201",
          "v138Sha256": "714e652d17f4613c7efff1ab7b726e409dd8ff870c91a57b5ad17a584a6ee006",
          "kitSha256": "9ab2f3801159686085a0f9b9e18c6bc0eb8fd40a1fd5a30ec73f4f045fd02875",
          "changed": 63289
        },
        "w1600-dpr2-s0.8": {
          "v138Size": "336x152",
          "kitSize": "734x152",
          "v138Sha256": "45d85fda4d37d5b9d190df43305d21e45a34c4d35ece6d62e88dce990a0b05d0",
          "kitSha256": "2dc6a17ce64a3de5175bad93febb8bc5c379b96296e308865fbc463b687106e7",
          "changed": 61782
        },
        "w1600-dpr2-s1": {
          "v138Size": "336x172",
          "kitSize": "734x172",
          "v138Sha256": "8f9e19b822076acee96d2b234945af6bbb125803a8899f9a865cfdf989e8a2ea",
          "kitSha256": "8bd6d6c4803f084f991ffe174ddae4327cdf0fd8a28332a391a50ab1feb3fc7c",
          "changed": 69881
        },
        "w1600-dpr2-s1.15": {
          "v138Size": "336x186",
          "kitSize": "734x186",
          "v138Sha256": "382df82c25bc6ba285a9264fa1946a574543cfe151abf12b5b43bc9874193b67",
          "kitSha256": "eb4804f12d4c98a757fe2e477c5347cd1f812965648c91face4e3f0d7d8a2c86",
          "changed": 75739
        },
        "w1600-dpr2-s1.3": {
          "v138Size": "336x200",
          "kitSize": "734x200",
          "v138Sha256": "81971937fc48807701ed6c0cb98529bb7d178dc8470cd6d447f4a4bc422cfaa4",
          "kitSha256": "3752c1151d4a5152af1baf9fe8c3e2be98b50470a57c83955ccd94f063f2708c",
          "changed": 81611
        },
        "w1600-dpr2-s2": {
          "v138Size": "336x268",
          "kitSize": "734x268",
          "v138Sha256": "d992608033b76429198f8a1b8e5e7214deffb80ca230606b786a308ae776f296",
          "kitSha256": "afc86b3f8b94b046d470b90a9d1169e1d80487d302b1e132894134e7014e3c3f",
          "changed": 111808
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "168x68",
          "kitSize": "370x68",
          "v138Sha256": "ed8e411437e77d55946e5cf3afd5927771cfccaff1a905644c2afce62b03d7a1",
          "kitSha256": "20353e88ab9f59b21023c069dfde6173ccf573d72a73b452e2e4f8224406fee1",
          "changed": 14126
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "168x76",
          "kitSize": "370x76",
          "v138Sha256": "03a0add4f1fec48117d31185508ed216f4848c8886999e962536e59b16630ff8",
          "kitSha256": "cd3ceed453b321276d6f984119348fd87a05d4c171e8a1afe926340944353f68",
          "changed": 15809
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "168x81",
          "kitSize": "370x81",
          "v138Sha256": "685c5875be8036cdceda413c6041457d3aa6b3596a243804a3638cef7304378e",
          "kitSha256": "c47e4ab8a52494c79ff32a50c37d8b38f9275d868db199d3c84dd464369199bf",
          "changed": 16902
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "168x87",
          "kitSize": "370x87",
          "v138Sha256": "d5d8bda9372d2a719054860611a1b220c7de357a68174635494ca9a5e86ce0f4",
          "kitSha256": "7201da0c0f6500d2466fcf00cdb5fba048925c276ef489c796883b403488e792",
          "changed": 18213
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "168x114",
          "kitSize": "370x114",
          "v138Sha256": "5a3102dfd972078ddf60087dfded1cc3856ec84efe69f904c2822abfed20756c",
          "kitSha256": "06a82eecd997030b84ecd5e22d621cf622d30fb56c8ac1c092db22671650bdb9",
          "changed": 24542
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "210x85",
          "kitSize": "463x85",
          "v138Sha256": "b78140baab35b15f726fd95a8c61181495c2d67750c7b5bae7dde8f27192aa41",
          "kitSha256": "40f28deeed7ca99cf83c789e7c3a9127af0589b54765fe41b2dc912844ebd0b9",
          "changed": 22113
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "210x95",
          "kitSize": "463x95",
          "v138Sha256": "09edc7c7bdd8eccadb06b2954085f66d914d5987598f4e8f0da5ee4f85a34f0a",
          "kitSha256": "c9cb4507a21295ad5005ec7be9fa93ae110e30c4ff6826e6fe5b848ddce57763",
          "changed": 24858
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "210x101",
          "kitSize": "463x101",
          "v138Sha256": "f3d68b2ce499d5542efee128e03b25c07c2b67ae7bc7ff6f242c83ada4cc0da3",
          "kitSha256": "b558ca60f3718e1ad5417f2af07c0ef250dedb7927dcdbc3c77f8ec59048c63b",
          "changed": 26410
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "210x109",
          "kitSize": "463x109",
          "v138Sha256": "6e0ec3b8f5dbe2b521cb0d80a6f82f9e06425594fb4aa50b3016b5201954ea22",
          "kitSha256": "8cad2a816e93a36f049087b10c1a80abebba00b77b40eded306495aed69b8361",
          "changed": 28562
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "210x143",
          "kitSize": "463x143",
          "v138Sha256": "999705d1400afc31432f4ad4194f2e64c36d35af40721788b106ca38a32a3847",
          "kitSha256": "7bf4bc64423c287f9f1089b6c508f3e23faa9bcc6125b1861fd5e806948242fd",
          "changed": 38512
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "252x102",
          "kitSize": "555x102",
          "v138Sha256": "bfe52a6a53a3e38b29bc3ed0327f771e6cb13cb8f74b9b7cce9d0e28bd9b7bba",
          "kitSha256": "3ddfb9e83248179c427441067242db16420a415cffbbdc672a09a6141f62d818",
          "changed": 31699
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "252x114",
          "kitSize": "555x114",
          "v138Sha256": "1bf9ee0befca3faf6c5826b1827bb28ea72ed029e65ef4a575d3fdf0e88805bd",
          "kitSha256": "a2c27d22081cc693e5426e70e93957b952237ac753f3d327eb7c6bb406d8ccae",
          "changed": 35435
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "252x122",
          "kitSize": "555x122",
          "v138Sha256": "c26cc89a76c1c4a254fd235959279203735785dc8c5899367a9e5d37fa5a8000",
          "kitSha256": "ae79a70cfdca2aaa58ea9750ef7eebc17f2f6cbd0be427d9d618f7811be26578",
          "changed": 38041
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "252x131",
          "kitSize": "555x131",
          "v138Sha256": "b95b73f4ec3489061281d2039ee11f4346564ceaa39eea8248596ccaf07dcf31",
          "kitSha256": "563b5248decbdf326b70e031f81941daf8e0d27dca7452b31c861c577ee20a10",
          "changed": 40961
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "252x171",
          "kitSize": "555x171",
          "v138Sha256": "de9a028d8773744daa604bdead974e2398a59326dc29433fee62bc5f3bbb4f55",
          "kitSha256": "e88d55c144ae7b00ee4175ebda111c2ee1242561328e73f7cc898fa293da0e3d",
          "changed": 55049
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "336x136",
          "kitSize": "740x136",
          "v138Sha256": "273dad3143eb009737101d1362f8f40b20896d913657513641527971aba8e243",
          "kitSha256": "9368fa62369481c7c7151bdeb5e66f358b1d66b5031248e8a2e6158934bec953",
          "changed": 56198
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "336x152",
          "kitSize": "740x152",
          "v138Sha256": "0d0fb3238d0aa6c28ccafbe3ce8f4f05f0a74c347ef862c1a1ec4267d5ed11fb",
          "kitSha256": "c7cb9b6e64dffe1227b7de63e528401643e3a638b6a707d7da48982e037b3e05",
          "changed": 62793
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "336x162",
          "kitSize": "740x162",
          "v138Sha256": "f83a4636a3517228b30baef1a07d924c353e796e87621efa4d2fe1bc47c03294",
          "kitSha256": "b4d35fdb5a7fc04f25b0b77c1fbe2aa186efbf177b8a8c5302146fc5b4bd564b",
          "changed": 67111
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "336x174",
          "kitSize": "740x174",
          "v138Sha256": "031b8536b69b26d607fb623f11cc30a4333b969b59146aa8ddf520200e7c8581",
          "kitSha256": "e8c9dd171199fea7ce67506ec4dd572d0611402850955a39a1f2d286390dc503",
          "changed": 72255
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "336x228",
          "kitSize": "740x228",
          "v138Sha256": "7ed859010e55eb2499b96ada92ba2245fddd75eba71fb6098fa9b7c6cc9b2be0",
          "kitSha256": "2382822ae92bb9be280fd87dbc2f1f2098ead4a6a40630dd1e99adc82735d5f3",
          "changed": 97176
        }
      }
    },
    {
      "id": "a53-loading-pixels",
      "ruling": "Analyst A53 (permanent, A15 / A25): v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values verified on #example",
      "cause": "v1.38 #states .stat-skel (html:6121) sets 160 px width, omits canvas background, and inherits prose line-height (20.8 vs 18 px); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "loading",
      "pixels": {
        "w1440-dpr1-s0.8": {
          "v138Size": "168x61",
          "kitSize": "367x61",
          "v138Sha256": "cb9163f9bcb0f0324a4f46fce544f26c8a9b192a9446da2203e311e2980e2013",
          "kitSha256": "e310763826b04add0c7ae094aaf028f83038ff3d8d65d8424625108d9530f658",
          "changed": 12758
        },
        "w1440-dpr1-s1": {
          "v138Size": "168x61",
          "kitSize": "367x61",
          "v138Sha256": "cb9163f9bcb0f0324a4f46fce544f26c8a9b192a9446da2203e311e2980e2013",
          "kitSha256": "e310763826b04add0c7ae094aaf028f83038ff3d8d65d8424625108d9530f658",
          "changed": 12758
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "168x61",
          "kitSize": "367x61",
          "v138Sha256": "cb9163f9bcb0f0324a4f46fce544f26c8a9b192a9446da2203e311e2980e2013",
          "kitSha256": "e310763826b04add0c7ae094aaf028f83038ff3d8d65d8424625108d9530f658",
          "changed": 12758
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "168x61",
          "kitSize": "367x61",
          "v138Sha256": "cb9163f9bcb0f0324a4f46fce544f26c8a9b192a9446da2203e311e2980e2013",
          "kitSha256": "e310763826b04add0c7ae094aaf028f83038ff3d8d65d8424625108d9530f658",
          "changed": 12758
        },
        "w1440-dpr1-s2": {
          "v138Size": "168x61",
          "kitSize": "367x61",
          "v138Sha256": "cb9163f9bcb0f0324a4f46fce544f26c8a9b192a9446da2203e311e2980e2013",
          "kitSha256": "e310763826b04add0c7ae094aaf028f83038ff3d8d65d8424625108d9530f658",
          "changed": 12758
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "210x76",
          "kitSize": "459x76",
          "v138Sha256": "8f94a965b080b989bb522dadefece60237b2c447daeaf03837fc094bddaa345c",
          "kitSha256": "e31825cbf5a4bb6c783291b51cdf28e8cf24b4adb7d3ce4bdb3f24c66d38e845",
          "changed": 19946
        },
        "w1440-dpr1.25-s1": {
          "v138Size": "210x76",
          "kitSize": "459x76",
          "v138Sha256": "8f94a965b080b989bb522dadefece60237b2c447daeaf03837fc094bddaa345c",
          "kitSha256": "e31825cbf5a4bb6c783291b51cdf28e8cf24b4adb7d3ce4bdb3f24c66d38e845",
          "changed": 19946
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "210x76",
          "kitSize": "459x76",
          "v138Sha256": "8f94a965b080b989bb522dadefece60237b2c447daeaf03837fc094bddaa345c",
          "kitSha256": "e31825cbf5a4bb6c783291b51cdf28e8cf24b4adb7d3ce4bdb3f24c66d38e845",
          "changed": 19946
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "210x76",
          "kitSize": "459x76",
          "v138Sha256": "8f94a965b080b989bb522dadefece60237b2c447daeaf03837fc094bddaa345c",
          "kitSha256": "e31825cbf5a4bb6c783291b51cdf28e8cf24b4adb7d3ce4bdb3f24c66d38e845",
          "changed": 19946
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "210x76",
          "kitSize": "459x76",
          "v138Sha256": "8f94a965b080b989bb522dadefece60237b2c447daeaf03837fc094bddaa345c",
          "kitSha256": "e31825cbf5a4bb6c783291b51cdf28e8cf24b4adb7d3ce4bdb3f24c66d38e845",
          "changed": 19946
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "252x92",
          "kitSize": "551x92",
          "v138Sha256": "026924e83a78bf585e05d426b12381e7e1f802ae8fbf2dc0dd2f77bfd0d3f847",
          "kitSha256": "13f18688e645de0d315e903da2a1e5d90c1c6ac12c6ffc972f17f0e60243d4ef",
          "changed": 28962
        },
        "w1440-dpr1.5-s1": {
          "v138Size": "252x92",
          "kitSize": "551x92",
          "v138Sha256": "026924e83a78bf585e05d426b12381e7e1f802ae8fbf2dc0dd2f77bfd0d3f847",
          "kitSha256": "13f18688e645de0d315e903da2a1e5d90c1c6ac12c6ffc972f17f0e60243d4ef",
          "changed": 28962
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "252x92",
          "kitSize": "551x92",
          "v138Sha256": "026924e83a78bf585e05d426b12381e7e1f802ae8fbf2dc0dd2f77bfd0d3f847",
          "kitSha256": "13f18688e645de0d315e903da2a1e5d90c1c6ac12c6ffc972f17f0e60243d4ef",
          "changed": 28962
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "252x92",
          "kitSize": "551x92",
          "v138Sha256": "026924e83a78bf585e05d426b12381e7e1f802ae8fbf2dc0dd2f77bfd0d3f847",
          "kitSha256": "13f18688e645de0d315e903da2a1e5d90c1c6ac12c6ffc972f17f0e60243d4ef",
          "changed": 28962
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "252x92",
          "kitSize": "551x92",
          "v138Sha256": "d2bf7b2c1bff3e25c34549cb7835f5c74e29d1fc1a2e658356cdbf2dc738dc0d",
          "kitSha256": "93595f32e9bcbfea8bdc80c0af400c4cb0c1563897c0c93bbe29ab191650e338",
          "changed": 28933
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "336x122",
          "kitSize": "734x122",
          "v138Sha256": "0a5f333a67af17c4e91eb9f07ec7c95b6d3f1152faa74aed65a54de911e0da8c",
          "kitSha256": "f8cee3001097c9dde2519ebff4381b7d79d5662cf6fbd50bf2ffb48db9e02a4b",
          "changed": 50964
        },
        "w1440-dpr2-s1": {
          "v138Size": "336x122",
          "kitSize": "734x122",
          "v138Sha256": "0a5f333a67af17c4e91eb9f07ec7c95b6d3f1152faa74aed65a54de911e0da8c",
          "kitSha256": "f8cee3001097c9dde2519ebff4381b7d79d5662cf6fbd50bf2ffb48db9e02a4b",
          "changed": 50964
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "336x122",
          "kitSize": "734x122",
          "v138Sha256": "506593f28afe9886026fc37bc25bade9543f94179dda500be1c549939a68cc22",
          "kitSha256": "386e022933856bba5fd0adeddcbfe8f50f96912798de6592bf3b3af7520dd0bf",
          "changed": 50964
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "336x122",
          "kitSize": "734x122",
          "v138Sha256": "0a5f333a67af17c4e91eb9f07ec7c95b6d3f1152faa74aed65a54de911e0da8c",
          "kitSha256": "f8cee3001097c9dde2519ebff4381b7d79d5662cf6fbd50bf2ffb48db9e02a4b",
          "changed": 50964
        },
        "w1440-dpr2-s2": {
          "v138Size": "336x122",
          "kitSize": "734x122",
          "v138Sha256": "506593f28afe9886026fc37bc25bade9543f94179dda500be1c549939a68cc22",
          "kitSha256": "386e022933856bba5fd0adeddcbfe8f50f96912798de6592bf3b3af7520dd0bf",
          "changed": 50964
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "168x61",
          "kitSize": "367x61",
          "v138Sha256": "74344b95ee854204d8e99a7a25a58096317998eb245d6ed87cee8a74fe9721d8",
          "kitSha256": "e310763826b04add0c7ae094aaf028f83038ff3d8d65d8424625108d9530f658",
          "changed": 12754
        },
        "w1280-dpr1-s1": {
          "v138Size": "168x61",
          "kitSize": "367x61",
          "v138Sha256": "74344b95ee854204d8e99a7a25a58096317998eb245d6ed87cee8a74fe9721d8",
          "kitSha256": "e310763826b04add0c7ae094aaf028f83038ff3d8d65d8424625108d9530f658",
          "changed": 12754
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "168x61",
          "kitSize": "367x61",
          "v138Sha256": "74344b95ee854204d8e99a7a25a58096317998eb245d6ed87cee8a74fe9721d8",
          "kitSha256": "e310763826b04add0c7ae094aaf028f83038ff3d8d65d8424625108d9530f658",
          "changed": 12754
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "168x61",
          "kitSize": "367x61",
          "v138Sha256": "74344b95ee854204d8e99a7a25a58096317998eb245d6ed87cee8a74fe9721d8",
          "kitSha256": "e310763826b04add0c7ae094aaf028f83038ff3d8d65d8424625108d9530f658",
          "changed": 12754
        },
        "w1280-dpr1-s2": {
          "v138Size": "168x61",
          "kitSize": "367x61",
          "v138Sha256": "74344b95ee854204d8e99a7a25a58096317998eb245d6ed87cee8a74fe9721d8",
          "kitSha256": "e310763826b04add0c7ae094aaf028f83038ff3d8d65d8424625108d9530f658",
          "changed": 12754
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "210x76",
          "kitSize": "459x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "e31825cbf5a4bb6c783291b51cdf28e8cf24b4adb7d3ce4bdb3f24c66d38e845",
          "changed": 19947
        },
        "w1280-dpr1.25-s1": {
          "v138Size": "210x76",
          "kitSize": "459x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "e31825cbf5a4bb6c783291b51cdf28e8cf24b4adb7d3ce4bdb3f24c66d38e845",
          "changed": 19947
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "210x76",
          "kitSize": "459x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "e31825cbf5a4bb6c783291b51cdf28e8cf24b4adb7d3ce4bdb3f24c66d38e845",
          "changed": 19947
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "210x76",
          "kitSize": "459x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "e31825cbf5a4bb6c783291b51cdf28e8cf24b4adb7d3ce4bdb3f24c66d38e845",
          "changed": 19947
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "210x76",
          "kitSize": "459x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "e31825cbf5a4bb6c783291b51cdf28e8cf24b4adb7d3ce4bdb3f24c66d38e845",
          "changed": 19947
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "252x92",
          "kitSize": "551x92",
          "v138Sha256": "f34c4722d40aa8932f453a1d43ed2994a36bec925e3c52b86762141eea080f0a",
          "kitSha256": "13f18688e645de0d315e903da2a1e5d90c1c6ac12c6ffc972f17f0e60243d4ef",
          "changed": 28957
        },
        "w1280-dpr1.5-s1": {
          "v138Size": "252x92",
          "kitSize": "551x92",
          "v138Sha256": "f34c4722d40aa8932f453a1d43ed2994a36bec925e3c52b86762141eea080f0a",
          "kitSha256": "13f18688e645de0d315e903da2a1e5d90c1c6ac12c6ffc972f17f0e60243d4ef",
          "changed": 28957
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "252x92",
          "kitSize": "551x92",
          "v138Sha256": "f34c4722d40aa8932f453a1d43ed2994a36bec925e3c52b86762141eea080f0a",
          "kitSha256": "13f18688e645de0d315e903da2a1e5d90c1c6ac12c6ffc972f17f0e60243d4ef",
          "changed": 28957
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "252x92",
          "kitSize": "551x92",
          "v138Sha256": "f34c4722d40aa8932f453a1d43ed2994a36bec925e3c52b86762141eea080f0a",
          "kitSha256": "13f18688e645de0d315e903da2a1e5d90c1c6ac12c6ffc972f17f0e60243d4ef",
          "changed": 28957
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "252x92",
          "kitSize": "551x92",
          "v138Sha256": "62e555824e8db81e2955a0c080498aeb1539e0c123fc36b32d2da771b8b8422a",
          "kitSha256": "93595f32e9bcbfea8bdc80c0af400c4cb0c1563897c0c93bbe29ab191650e338",
          "changed": 28928
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "336x122",
          "kitSize": "734x122",
          "v138Sha256": "3a63c21e7c276c2d87dcf73857ce24a26c2340a28724df578aa49b5ca771a5a0",
          "kitSha256": "4873aaac5b943ba3d2f98a6e06ae080f986e5e3fb423ec6c95551557b68ab734",
          "changed": 50964
        },
        "w1280-dpr2-s1": {
          "v138Size": "336x122",
          "kitSize": "734x122",
          "v138Sha256": "3a63c21e7c276c2d87dcf73857ce24a26c2340a28724df578aa49b5ca771a5a0",
          "kitSha256": "4873aaac5b943ba3d2f98a6e06ae080f986e5e3fb423ec6c95551557b68ab734",
          "changed": 50964
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "336x122",
          "kitSize": "734x122",
          "v138Sha256": "54c7c748bda7b6ec3cb8d0e1c3f0a3dc016c414c53dd3a7fe424e1ded8c32aaf",
          "kitSha256": "f915f2dd3afb99fc5370d283dd10c036b6bce38469c0de9ffb72d8a5f6988a7a",
          "changed": 50964
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "336x122",
          "kitSize": "734x122",
          "v138Sha256": "3a63c21e7c276c2d87dcf73857ce24a26c2340a28724df578aa49b5ca771a5a0",
          "kitSha256": "4873aaac5b943ba3d2f98a6e06ae080f986e5e3fb423ec6c95551557b68ab734",
          "changed": 50964
        },
        "w1280-dpr2-s2": {
          "v138Size": "336x122",
          "kitSize": "734x122",
          "v138Sha256": "54c7c748bda7b6ec3cb8d0e1c3f0a3dc016c414c53dd3a7fe424e1ded8c32aaf",
          "kitSha256": "f915f2dd3afb99fc5370d283dd10c036b6bce38469c0de9ffb72d8a5f6988a7a",
          "changed": 50964
        },
        "w1024-dpr1-s0.8": {
          "v138Size": "168x61",
          "kitSize": "357x61",
          "v138Sha256": "74344b95ee854204d8e99a7a25a58096317998eb245d6ed87cee8a74fe9721d8",
          "kitSha256": "38745765ec8ac0b4bef4a504c0b61ad51df72aaa9d2c0730c99868db212d8619",
          "changed": 12144
        },
        "w1024-dpr1-s1": {
          "v138Size": "168x61",
          "kitSize": "357x61",
          "v138Sha256": "74344b95ee854204d8e99a7a25a58096317998eb245d6ed87cee8a74fe9721d8",
          "kitSha256": "38745765ec8ac0b4bef4a504c0b61ad51df72aaa9d2c0730c99868db212d8619",
          "changed": 12144
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "168x61",
          "kitSize": "357x61",
          "v138Sha256": "74344b95ee854204d8e99a7a25a58096317998eb245d6ed87cee8a74fe9721d8",
          "kitSha256": "38745765ec8ac0b4bef4a504c0b61ad51df72aaa9d2c0730c99868db212d8619",
          "changed": 12144
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "168x61",
          "kitSize": "357x61",
          "v138Sha256": "74344b95ee854204d8e99a7a25a58096317998eb245d6ed87cee8a74fe9721d8",
          "kitSha256": "38745765ec8ac0b4bef4a504c0b61ad51df72aaa9d2c0730c99868db212d8619",
          "changed": 12144
        },
        "w1024-dpr1-s2": {
          "v138Size": "168x61",
          "kitSize": "357x61",
          "v138Sha256": "74344b95ee854204d8e99a7a25a58096317998eb245d6ed87cee8a74fe9721d8",
          "kitSha256": "38745765ec8ac0b4bef4a504c0b61ad51df72aaa9d2c0730c99868db212d8619",
          "changed": 12144
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "210x76",
          "kitSize": "446x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "be4bf5a6e1747926b766f848959421eb9b5a3a8d860ac9c31cc1b4e9d89de25d",
          "changed": 18959
        },
        "w1024-dpr1.25-s1": {
          "v138Size": "210x76",
          "kitSize": "446x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "be4bf5a6e1747926b766f848959421eb9b5a3a8d860ac9c31cc1b4e9d89de25d",
          "changed": 18959
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "210x76",
          "kitSize": "446x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "be4bf5a6e1747926b766f848959421eb9b5a3a8d860ac9c31cc1b4e9d89de25d",
          "changed": 18959
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "210x76",
          "kitSize": "446x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "be4bf5a6e1747926b766f848959421eb9b5a3a8d860ac9c31cc1b4e9d89de25d",
          "changed": 18959
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "210x76",
          "kitSize": "446x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "be4bf5a6e1747926b766f848959421eb9b5a3a8d860ac9c31cc1b4e9d89de25d",
          "changed": 18959
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "252x92",
          "kitSize": "536x92",
          "v138Sha256": "f34c4722d40aa8932f453a1d43ed2994a36bec925e3c52b86762141eea080f0a",
          "kitSha256": "7be983d35fd789182e305de27ec09d2d4707b4aa9a9bbd0adc2b924b1568ee7d",
          "changed": 27577
        },
        "w1024-dpr1.5-s1": {
          "v138Size": "252x92",
          "kitSize": "536x92",
          "v138Sha256": "f34c4722d40aa8932f453a1d43ed2994a36bec925e3c52b86762141eea080f0a",
          "kitSha256": "7be983d35fd789182e305de27ec09d2d4707b4aa9a9bbd0adc2b924b1568ee7d",
          "changed": 27577
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "252x92",
          "kitSize": "536x92",
          "v138Sha256": "f34c4722d40aa8932f453a1d43ed2994a36bec925e3c52b86762141eea080f0a",
          "kitSha256": "7be983d35fd789182e305de27ec09d2d4707b4aa9a9bbd0adc2b924b1568ee7d",
          "changed": 27577
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "252x92",
          "kitSize": "536x92",
          "v138Sha256": "f34c4722d40aa8932f453a1d43ed2994a36bec925e3c52b86762141eea080f0a",
          "kitSha256": "7be983d35fd789182e305de27ec09d2d4707b4aa9a9bbd0adc2b924b1568ee7d",
          "changed": 27577
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "252x92",
          "kitSize": "536x92",
          "v138Sha256": "20f38612beb4afc98c7fd57eb610713093f61bc511fb2cc789f84bd5e18b8ca2",
          "kitSha256": "ed3aef1f5d5d46e015537758271f2998e0ff0c1a69dcb1548d5eb090c57bffcd",
          "changed": 27548
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "336x122",
          "kitSize": "714x122",
          "v138Sha256": "7e4d2e1e825823f620e1e27b65f86c18ad06d2d50e5e2c0c80f48f403fe99d53",
          "kitSha256": "66cae4bc79a4c33432a18f440e466833c6a0a90439c301f3be661f0005487ade",
          "changed": 48523
        },
        "w1024-dpr2-s1": {
          "v138Size": "336x122",
          "kitSize": "714x122",
          "v138Sha256": "0a5f333a67af17c4e91eb9f07ec7c95b6d3f1152faa74aed65a54de911e0da8c",
          "kitSha256": "e455276c54301a73e05a1bbe05b435678f9beb1ed90123776a62438616155d75",
          "changed": 48524
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "336x122",
          "kitSize": "714x122",
          "v138Sha256": "506593f28afe9886026fc37bc25bade9543f94179dda500be1c549939a68cc22",
          "kitSha256": "8b2a22ec88571442455f6f124fba96e43f2808635fdc2ba715385906762057e9",
          "changed": 48524
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "336x122",
          "kitSize": "714x122",
          "v138Sha256": "506593f28afe9886026fc37bc25bade9543f94179dda500be1c549939a68cc22",
          "kitSha256": "8b2a22ec88571442455f6f124fba96e43f2808635fdc2ba715385906762057e9",
          "changed": 48524
        },
        "w1024-dpr2-s2": {
          "v138Size": "336x122",
          "kitSize": "714x122",
          "v138Sha256": "506593f28afe9886026fc37bc25bade9543f94179dda500be1c549939a68cc22",
          "kitSha256": "8b2a22ec88571442455f6f124fba96e43f2808635fdc2ba715385906762057e9",
          "changed": 48524
        },
        "w412-dpr1-s0.8": {
          "v138Size": "168x61",
          "kitSize": "366x61",
          "v138Sha256": "74344b95ee854204d8e99a7a25a58096317998eb245d6ed87cee8a74fe9721d8",
          "kitSha256": "d0fc7adb1c8ab276ab7ae4c5029444f0941ca423449c2cdf0afd58e5fe7df184",
          "changed": 12693
        },
        "w412-dpr1-s1": {
          "v138Size": "168x61",
          "kitSize": "366x61",
          "v138Sha256": "74344b95ee854204d8e99a7a25a58096317998eb245d6ed87cee8a74fe9721d8",
          "kitSha256": "d0fc7adb1c8ab276ab7ae4c5029444f0941ca423449c2cdf0afd58e5fe7df184",
          "changed": 12693
        },
        "w412-dpr1-s1.15": {
          "v138Size": "168x61",
          "kitSize": "366x61",
          "v138Sha256": "74344b95ee854204d8e99a7a25a58096317998eb245d6ed87cee8a74fe9721d8",
          "kitSha256": "d0fc7adb1c8ab276ab7ae4c5029444f0941ca423449c2cdf0afd58e5fe7df184",
          "changed": 12693
        },
        "w412-dpr1-s1.3": {
          "v138Size": "168x61",
          "kitSize": "366x61",
          "v138Sha256": "74344b95ee854204d8e99a7a25a58096317998eb245d6ed87cee8a74fe9721d8",
          "kitSha256": "d0fc7adb1c8ab276ab7ae4c5029444f0941ca423449c2cdf0afd58e5fe7df184",
          "changed": 12693
        },
        "w412-dpr1-s2": {
          "v138Size": "168x61",
          "kitSize": "366x61",
          "v138Sha256": "74344b95ee854204d8e99a7a25a58096317998eb245d6ed87cee8a74fe9721d8",
          "kitSha256": "d0fc7adb1c8ab276ab7ae4c5029444f0941ca423449c2cdf0afd58e5fe7df184",
          "changed": 12693
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "210x76",
          "kitSize": "458x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "63543599a33993e29983581cafd9139fee79d78080c4707ecf788ddf1aea12ab",
          "changed": 19871
        },
        "w412-dpr1.25-s1": {
          "v138Size": "210x76",
          "kitSize": "458x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "63543599a33993e29983581cafd9139fee79d78080c4707ecf788ddf1aea12ab",
          "changed": 19871
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "210x76",
          "kitSize": "458x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "63543599a33993e29983581cafd9139fee79d78080c4707ecf788ddf1aea12ab",
          "changed": 19871
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "210x76",
          "kitSize": "458x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "63543599a33993e29983581cafd9139fee79d78080c4707ecf788ddf1aea12ab",
          "changed": 19871
        },
        "w412-dpr1.25-s2": {
          "v138Size": "210x76",
          "kitSize": "458x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "63543599a33993e29983581cafd9139fee79d78080c4707ecf788ddf1aea12ab",
          "changed": 19871
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "252x92",
          "kitSize": "549x92",
          "v138Sha256": "cb2dd4f2d05ae1bd8a1c2c50387b967b2aeae9cf915845e0238bc4ff6fd4e302",
          "kitSha256": "222d3301cfe9c412d95bfa7f3701a4bbea7c082628f829c1b173c3c829a86881",
          "changed": 28775
        },
        "w412-dpr1.5-s1": {
          "v138Size": "252x92",
          "kitSize": "549x92",
          "v138Sha256": "cb2dd4f2d05ae1bd8a1c2c50387b967b2aeae9cf915845e0238bc4ff6fd4e302",
          "kitSha256": "222d3301cfe9c412d95bfa7f3701a4bbea7c082628f829c1b173c3c829a86881",
          "changed": 28775
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "252x92",
          "kitSize": "549x92",
          "v138Sha256": "cb2dd4f2d05ae1bd8a1c2c50387b967b2aeae9cf915845e0238bc4ff6fd4e302",
          "kitSha256": "222d3301cfe9c412d95bfa7f3701a4bbea7c082628f829c1b173c3c829a86881",
          "changed": 28775
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "252x92",
          "kitSize": "549x92",
          "v138Sha256": "cb2dd4f2d05ae1bd8a1c2c50387b967b2aeae9cf915845e0238bc4ff6fd4e302",
          "kitSha256": "222d3301cfe9c412d95bfa7f3701a4bbea7c082628f829c1b173c3c829a86881",
          "changed": 28775
        },
        "w412-dpr1.5-s2": {
          "v138Size": "252x92",
          "kitSize": "549x92",
          "v138Sha256": "cb2dd4f2d05ae1bd8a1c2c50387b967b2aeae9cf915845e0238bc4ff6fd4e302",
          "kitSha256": "222d3301cfe9c412d95bfa7f3701a4bbea7c082628f829c1b173c3c829a86881",
          "changed": 28775
        },
        "w412-dpr2-s0.8": {
          "v138Size": "336x122",
          "kitSize": "732x122",
          "v138Sha256": "0a5f333a67af17c4e91eb9f07ec7c95b6d3f1152faa74aed65a54de911e0da8c",
          "kitSha256": "8340a06840238e9be23f22d362de621994907d518a5f2d68b2c85ea148d3687e",
          "changed": 50720
        },
        "w412-dpr2-s1": {
          "v138Size": "336x122",
          "kitSize": "732x122",
          "v138Sha256": "506593f28afe9886026fc37bc25bade9543f94179dda500be1c549939a68cc22",
          "kitSha256": "64fe23578a905c3d47e6876edd0571e00d07beb8d600f46b084d2bd63ae15d18",
          "changed": 50720
        },
        "w412-dpr2-s1.15": {
          "v138Size": "336x122",
          "kitSize": "732x122",
          "v138Sha256": "0a5f333a67af17c4e91eb9f07ec7c95b6d3f1152faa74aed65a54de911e0da8c",
          "kitSha256": "8340a06840238e9be23f22d362de621994907d518a5f2d68b2c85ea148d3687e",
          "changed": 50720
        },
        "w412-dpr2-s1.3": {
          "v138Size": "336x122",
          "kitSize": "732x122",
          "v138Sha256": "506593f28afe9886026fc37bc25bade9543f94179dda500be1c549939a68cc22",
          "kitSha256": "64fe23578a905c3d47e6876edd0571e00d07beb8d600f46b084d2bd63ae15d18",
          "changed": 50720
        },
        "w412-dpr2-s2": {
          "v138Size": "336x122",
          "kitSize": "732x122",
          "v138Sha256": "520fd1fdcb29e8636881b21c9f827339ba28fe12f60a0818723d832e9ffb5dc2",
          "kitSha256": "ebef7e9a16b5a0e97b34db309ac3435d2e515cf8d91ccc62e3ffb3ff89acfcd5",
          "changed": 50719
        },
        "w1600-dpr1-s0.8": {
          "v138Size": "168x61",
          "kitSize": "367x61",
          "v138Sha256": "cb9163f9bcb0f0324a4f46fce544f26c8a9b192a9446da2203e311e2980e2013",
          "kitSha256": "e310763826b04add0c7ae094aaf028f83038ff3d8d65d8424625108d9530f658",
          "changed": 12758
        },
        "w1600-dpr1-s1": {
          "v138Size": "168x61",
          "kitSize": "367x61",
          "v138Sha256": "cb9163f9bcb0f0324a4f46fce544f26c8a9b192a9446da2203e311e2980e2013",
          "kitSha256": "e310763826b04add0c7ae094aaf028f83038ff3d8d65d8424625108d9530f658",
          "changed": 12758
        },
        "w1600-dpr1-s1.15": {
          "v138Size": "168x61",
          "kitSize": "367x61",
          "v138Sha256": "cb9163f9bcb0f0324a4f46fce544f26c8a9b192a9446da2203e311e2980e2013",
          "kitSha256": "e310763826b04add0c7ae094aaf028f83038ff3d8d65d8424625108d9530f658",
          "changed": 12758
        },
        "w1600-dpr1-s1.3": {
          "v138Size": "168x61",
          "kitSize": "367x61",
          "v138Sha256": "cb9163f9bcb0f0324a4f46fce544f26c8a9b192a9446da2203e311e2980e2013",
          "kitSha256": "e310763826b04add0c7ae094aaf028f83038ff3d8d65d8424625108d9530f658",
          "changed": 12758
        },
        "w1600-dpr1-s2": {
          "v138Size": "168x61",
          "kitSize": "367x61",
          "v138Sha256": "cb9163f9bcb0f0324a4f46fce544f26c8a9b192a9446da2203e311e2980e2013",
          "kitSha256": "e310763826b04add0c7ae094aaf028f83038ff3d8d65d8424625108d9530f658",
          "changed": 12758
        },
        "w1600-dpr1.25-s0.8": {
          "v138Size": "210x76",
          "kitSize": "459x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "e31825cbf5a4bb6c783291b51cdf28e8cf24b4adb7d3ce4bdb3f24c66d38e845",
          "changed": 19947
        },
        "w1600-dpr1.25-s1": {
          "v138Size": "210x76",
          "kitSize": "459x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "e31825cbf5a4bb6c783291b51cdf28e8cf24b4adb7d3ce4bdb3f24c66d38e845",
          "changed": 19947
        },
        "w1600-dpr1.25-s1.15": {
          "v138Size": "210x76",
          "kitSize": "459x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "e31825cbf5a4bb6c783291b51cdf28e8cf24b4adb7d3ce4bdb3f24c66d38e845",
          "changed": 19947
        },
        "w1600-dpr1.25-s1.3": {
          "v138Size": "210x76",
          "kitSize": "459x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "e31825cbf5a4bb6c783291b51cdf28e8cf24b4adb7d3ce4bdb3f24c66d38e845",
          "changed": 19947
        },
        "w1600-dpr1.25-s2": {
          "v138Size": "210x76",
          "kitSize": "459x76",
          "v138Sha256": "c0e947963cf20421d45fd175a27656e644ae22fcbe25a4387314a5884bbd3b47",
          "kitSha256": "e31825cbf5a4bb6c783291b51cdf28e8cf24b4adb7d3ce4bdb3f24c66d38e845",
          "changed": 19947
        },
        "w1600-dpr1.5-s0.8": {
          "v138Size": "252x92",
          "kitSize": "551x92",
          "v138Sha256": "026924e83a78bf585e05d426b12381e7e1f802ae8fbf2dc0dd2f77bfd0d3f847",
          "kitSha256": "13f18688e645de0d315e903da2a1e5d90c1c6ac12c6ffc972f17f0e60243d4ef",
          "changed": 28962
        },
        "w1600-dpr1.5-s1": {
          "v138Size": "252x92",
          "kitSize": "551x92",
          "v138Sha256": "026924e83a78bf585e05d426b12381e7e1f802ae8fbf2dc0dd2f77bfd0d3f847",
          "kitSha256": "13f18688e645de0d315e903da2a1e5d90c1c6ac12c6ffc972f17f0e60243d4ef",
          "changed": 28962
        },
        "w1600-dpr1.5-s1.15": {
          "v138Size": "252x92",
          "kitSize": "551x92",
          "v138Sha256": "026924e83a78bf585e05d426b12381e7e1f802ae8fbf2dc0dd2f77bfd0d3f847",
          "kitSha256": "13f18688e645de0d315e903da2a1e5d90c1c6ac12c6ffc972f17f0e60243d4ef",
          "changed": 28962
        },
        "w1600-dpr1.5-s1.3": {
          "v138Size": "252x92",
          "kitSize": "551x92",
          "v138Sha256": "026924e83a78bf585e05d426b12381e7e1f802ae8fbf2dc0dd2f77bfd0d3f847",
          "kitSha256": "13f18688e645de0d315e903da2a1e5d90c1c6ac12c6ffc972f17f0e60243d4ef",
          "changed": 28962
        },
        "w1600-dpr1.5-s2": {
          "v138Size": "252x92",
          "kitSize": "551x92",
          "v138Sha256": "d2bf7b2c1bff3e25c34549cb7835f5c74e29d1fc1a2e658356cdbf2dc738dc0d",
          "kitSha256": "93595f32e9bcbfea8bdc80c0af400c4cb0c1563897c0c93bbe29ab191650e338",
          "changed": 28933
        },
        "w1600-dpr2-s0.8": {
          "v138Size": "336x122",
          "kitSize": "734x122",
          "v138Sha256": "506593f28afe9886026fc37bc25bade9543f94179dda500be1c549939a68cc22",
          "kitSha256": "386e022933856bba5fd0adeddcbfe8f50f96912798de6592bf3b3af7520dd0bf",
          "changed": 50964
        },
        "w1600-dpr2-s1": {
          "v138Size": "336x122",
          "kitSize": "734x122",
          "v138Sha256": "0a5f333a67af17c4e91eb9f07ec7c95b6d3f1152faa74aed65a54de911e0da8c",
          "kitSha256": "f8cee3001097c9dde2519ebff4381b7d79d5662cf6fbd50bf2ffb48db9e02a4b",
          "changed": 50964
        },
        "w1600-dpr2-s1.15": {
          "v138Size": "336x122",
          "kitSize": "734x122",
          "v138Sha256": "506593f28afe9886026fc37bc25bade9543f94179dda500be1c549939a68cc22",
          "kitSha256": "386e022933856bba5fd0adeddcbfe8f50f96912798de6592bf3b3af7520dd0bf",
          "changed": 50964
        },
        "w1600-dpr2-s1.3": {
          "v138Size": "336x122",
          "kitSize": "734x122",
          "v138Sha256": "0a5f333a67af17c4e91eb9f07ec7c95b6d3f1152faa74aed65a54de911e0da8c",
          "kitSha256": "f8cee3001097c9dde2519ebff4381b7d79d5662cf6fbd50bf2ffb48db9e02a4b",
          "changed": 50964
        },
        "w1600-dpr2-s2": {
          "v138Size": "336x122",
          "kitSize": "734x122",
          "v138Sha256": "506593f28afe9886026fc37bc25bade9543f94179dda500be1c549939a68cc22",
          "kitSha256": "386e022933856bba5fd0adeddcbfe8f50f96912798de6592bf3b3af7520dd0bf",
          "changed": 50964
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "168x61",
          "kitSize": "370x61",
          "v138Sha256": "cb9163f9bcb0f0324a4f46fce544f26c8a9b192a9446da2203e311e2980e2013",
          "kitSha256": "c79a8ce7070da2f96deafb6c6fe7c3f3a252019bafc07ffd2bd055cb56a66e58",
          "changed": 12941
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "168x61",
          "kitSize": "370x61",
          "v138Sha256": "cb9163f9bcb0f0324a4f46fce544f26c8a9b192a9446da2203e311e2980e2013",
          "kitSha256": "c79a8ce7070da2f96deafb6c6fe7c3f3a252019bafc07ffd2bd055cb56a66e58",
          "changed": 12941
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "168x61",
          "kitSize": "370x61",
          "v138Sha256": "cb9163f9bcb0f0324a4f46fce544f26c8a9b192a9446da2203e311e2980e2013",
          "kitSha256": "c79a8ce7070da2f96deafb6c6fe7c3f3a252019bafc07ffd2bd055cb56a66e58",
          "changed": 12941
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "168x61",
          "kitSize": "370x61",
          "v138Sha256": "cb9163f9bcb0f0324a4f46fce544f26c8a9b192a9446da2203e311e2980e2013",
          "kitSha256": "c79a8ce7070da2f96deafb6c6fe7c3f3a252019bafc07ffd2bd055cb56a66e58",
          "changed": 12941
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "168x61",
          "kitSize": "370x61",
          "v138Sha256": "cb9163f9bcb0f0324a4f46fce544f26c8a9b192a9446da2203e311e2980e2013",
          "kitSha256": "c79a8ce7070da2f96deafb6c6fe7c3f3a252019bafc07ffd2bd055cb56a66e58",
          "changed": 12941
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "210x76",
          "kitSize": "463x76",
          "v138Sha256": "ef885c819bce5f1c63f5d87379bff810b2b72cd5976b610076c24ea36c6506f1",
          "kitSha256": "e400931a326cd989bc7d3ec485f036f81c321d251d5b1e3e8cf857f36d186b97",
          "changed": 20253
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "210x76",
          "kitSize": "463x76",
          "v138Sha256": "ef885c819bce5f1c63f5d87379bff810b2b72cd5976b610076c24ea36c6506f1",
          "kitSha256": "e400931a326cd989bc7d3ec485f036f81c321d251d5b1e3e8cf857f36d186b97",
          "changed": 20253
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "210x76",
          "kitSize": "463x76",
          "v138Sha256": "ef885c819bce5f1c63f5d87379bff810b2b72cd5976b610076c24ea36c6506f1",
          "kitSha256": "e400931a326cd989bc7d3ec485f036f81c321d251d5b1e3e8cf857f36d186b97",
          "changed": 20253
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "210x76",
          "kitSize": "463x76",
          "v138Sha256": "ef885c819bce5f1c63f5d87379bff810b2b72cd5976b610076c24ea36c6506f1",
          "kitSha256": "e400931a326cd989bc7d3ec485f036f81c321d251d5b1e3e8cf857f36d186b97",
          "changed": 20253
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "210x76",
          "kitSize": "463x76",
          "v138Sha256": "ef885c819bce5f1c63f5d87379bff810b2b72cd5976b610076c24ea36c6506f1",
          "kitSha256": "e400931a326cd989bc7d3ec485f036f81c321d251d5b1e3e8cf857f36d186b97",
          "changed": 20253
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "252x92",
          "kitSize": "555x92",
          "v138Sha256": "69400d2f851d547fdcc9d91323d239d71645d44b9a01739dda7e1431cd326421",
          "kitSha256": "a5d89e7529b3721d5cad0d59578aa8a0e9c013940f2b187944c6e8a9448ac45d",
          "changed": 29327
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "252x92",
          "kitSize": "555x92",
          "v138Sha256": "69400d2f851d547fdcc9d91323d239d71645d44b9a01739dda7e1431cd326421",
          "kitSha256": "a5d89e7529b3721d5cad0d59578aa8a0e9c013940f2b187944c6e8a9448ac45d",
          "changed": 29327
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "252x92",
          "kitSize": "555x92",
          "v138Sha256": "69400d2f851d547fdcc9d91323d239d71645d44b9a01739dda7e1431cd326421",
          "kitSha256": "a5d89e7529b3721d5cad0d59578aa8a0e9c013940f2b187944c6e8a9448ac45d",
          "changed": 29327
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "252x92",
          "kitSize": "555x92",
          "v138Sha256": "69400d2f851d547fdcc9d91323d239d71645d44b9a01739dda7e1431cd326421",
          "kitSha256": "a5d89e7529b3721d5cad0d59578aa8a0e9c013940f2b187944c6e8a9448ac45d",
          "changed": 29327
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "252x92",
          "kitSize": "555x92",
          "v138Sha256": "69400d2f851d547fdcc9d91323d239d71645d44b9a01739dda7e1431cd326421",
          "kitSha256": "a5d89e7529b3721d5cad0d59578aa8a0e9c013940f2b187944c6e8a9448ac45d",
          "changed": 29327
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "336x122",
          "kitSize": "740x122",
          "v138Sha256": "8c85b369a2633e396569fd7c143c0555cdab409bc556b74e66aff0a4797832e1",
          "kitSha256": "09c85d126e49d1d19fa9b5955daa92eaf95b54ed6e01a13b672e48652bf91d0d",
          "changed": 51696
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "336x122",
          "kitSize": "740x122",
          "v138Sha256": "3a63c21e7c276c2d87dcf73857ce24a26c2340a28724df578aa49b5ca771a5a0",
          "kitSha256": "08b3b1bc6c8d6ade35f8c8556d097504a5879dd3a4fd4ca88953c49f605875d6",
          "changed": 51696
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "336x122",
          "kitSize": "740x122",
          "v138Sha256": "3a63c21e7c276c2d87dcf73857ce24a26c2340a28724df578aa49b5ca771a5a0",
          "kitSha256": "08b3b1bc6c8d6ade35f8c8556d097504a5879dd3a4fd4ca88953c49f605875d6",
          "changed": 51696
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "336x122",
          "kitSize": "740x122",
          "v138Sha256": "54c7c748bda7b6ec3cb8d0e1c3f0a3dc016c414c53dd3a7fe424e1ded8c32aaf",
          "kitSha256": "cad568892bf08435e373d8e3b5ee9869ecedb8bab5851595ed96d3fd1e070ccf",
          "changed": 51696
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "336x122",
          "kitSize": "740x122",
          "v138Sha256": "54c7c748bda7b6ec3cb8d0e1c3f0a3dc016c414c53dd3a7fe424e1ded8c32aaf",
          "kitSha256": "cad568892bf08435e373d8e3b5ee9869ecedb8bab5851595ed96d3fd1e070ccf",
          "changed": 51696
        }
      }
    },
    {
      "id": "a53-error-pixels",
      "ruling": "Analyst A53 (permanent, A15): v1.38 #states applies page-scoped .state-render .j3-stat.framed width:max-content min-width:160px (html:2075) and .j3-prose small (html:3502); component values verified on #example",
      "cause": "v1.38 #states applies page-scoped .state-render .j3-stat.framed width:max-content min-width:160px (html:2075) and .j3-prose small (html:3502); component values match on #example.",
      "removalTrigger": "permanent",
      "state": "error",
      "pixels": {
        "w1440-dpr1-s0.8": {
          "v138Size": "168x48",
          "kitSize": "133x48",
          "v138Sha256": "9ed31a23b6bef16859989a86aa61318156252e77b42bb3177ee192bd6b4e35a0",
          "kitSha256": "b06b8ead2bc0ef267302a678bf968bc24edb2b10e704270cc4b5904ca4a884ab",
          "changed": 1726
        },
        "w1440-dpr1-s1": {
          "v138Size": "168x52",
          "kitSize": "144x52",
          "v138Sha256": "ef7f86e9097772816eb3ec28767f663371c761895b0a0083ba49895a22a548f6",
          "kitSha256": "a4f58190c0e8d056919594bd57f2e377be75804648c166254b7f547ee188a623",
          "changed": 1298
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "168x54",
          "kitSize": "166x54",
          "v138Sha256": "a6804ff832f9b81284e8fb3707ca2fe23a3bdab7006515f9c5fc69b084e36c41",
          "kitSha256": "ae34ab594f2cf64c0516077b52a4867530da0554d7dd0a40c64b78477e8f89a8",
          "changed": 202
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "210x60",
          "kitSize": "166x60",
          "v138Sha256": "62682a923b1ada9658bcb61b7c4c018a2e2a587e0c20bd2825fa3b41af86ee4b",
          "kitSha256": "c9bbde8cf22eaaa6f2fd2a469f9a3590b29b7fa2bf5b1d7a06694044578830ef",
          "changed": 2753
        },
        "w1440-dpr1.25-s1": {
          "v138Size": "210x65",
          "kitSize": "180x65",
          "v138Sha256": "87ec3e20ff93a7ff8297a61562997007f3e262bdcd4f2b04f434a7e9ef3f9309",
          "kitSha256": "edf80899bef978a46f619ad0fa0f5411e28f7ab00eabff88840a552a22d5831c",
          "changed": 2076
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "210x68",
          "kitSize": "208x68",
          "v138Sha256": "73fd8fc746536075d90e93f15f86718d9bf78a008b18901228aacc325ae83377",
          "kitSha256": "27d9848dee34be49a95951117e1d75238a3c69c95ba94968f7f27f63cfed45c4",
          "changed": 370
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "252x72",
          "kitSize": "200x72",
          "v138Sha256": "276e8a6721c71f1ff83d8b80b579c0e19f7039282449f8f6a40f84179ae9a6a9",
          "kitSha256": "92ed21f0f42abf9853af5d4b3faa1a789a18c2c47295f9555654090a53e07d62",
          "changed": 3885
        },
        "w1440-dpr1.5-s1": {
          "v138Size": "252x78",
          "kitSize": "216x78",
          "v138Sha256": "baf0d919e30c8efee1fe2f9e9bc2e52a35d19d0c66841954132667f0c3f38f4c",
          "kitSha256": "92eccda0cc23eb9548f50ab70b9faa31ddbc50271d5962d5e5740dd059a0e6e3",
          "changed": 2960
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "252x81",
          "kitSize": "249x81",
          "v138Sha256": "6436e671ea2f3ac20109e66791ad8ab8157ff18aa025d4428b3cd6ea30999089",
          "kitSha256": "fa88a5761d37f24cca139a18902b1d0e1bd1edd84e9c64505185b0a605ee9e7e",
          "changed": 525
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "336x96",
          "kitSize": "266x96",
          "v138Sha256": "de90994305d96684a9510f181d1da00717d1d6db3c700108f2be83af7b7bd2f4",
          "kitSha256": "4268be5bdf3521e21fa1c04efd605c6de6244c0e92566688456f91f35a2c6bd9",
          "changed": 6904
        },
        "w1440-dpr2-s1": {
          "v138Size": "336x104",
          "kitSize": "288x104",
          "v138Sha256": "dbb23c82a0f3ca739203990c6ce6e9cb439908f24e8325aa77ecb661df29fdac",
          "kitSha256": "97463910a67608de5af41f4e4d340b43c0608d3538c76ca1cbda632cdaab6ed7",
          "changed": 5192
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "336x108",
          "kitSize": "332x108",
          "v138Sha256": "cb97624c77379118c5d9ded96cd65db1c88d25c202bac2b30accff33189bfd6b",
          "kitSha256": "0cfea7df0342215a660a0764ebbdf07285477c0194fd77d9c69d811e51ce5be4",
          "changed": 800
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "168x48",
          "kitSize": "133x48",
          "v138Sha256": "9ed31a23b6bef16859989a86aa61318156252e77b42bb3177ee192bd6b4e35a0",
          "kitSha256": "b06b8ead2bc0ef267302a678bf968bc24edb2b10e704270cc4b5904ca4a884ab",
          "changed": 1726
        },
        "w1280-dpr1-s1": {
          "v138Size": "168x52",
          "kitSize": "144x52",
          "v138Sha256": "ef7f86e9097772816eb3ec28767f663371c761895b0a0083ba49895a22a548f6",
          "kitSha256": "a4f58190c0e8d056919594bd57f2e377be75804648c166254b7f547ee188a623",
          "changed": 1298
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "168x54",
          "kitSize": "166x54",
          "v138Sha256": "a6804ff832f9b81284e8fb3707ca2fe23a3bdab7006515f9c5fc69b084e36c41",
          "kitSha256": "ae34ab594f2cf64c0516077b52a4867530da0554d7dd0a40c64b78477e8f89a8",
          "changed": 202
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "210x60",
          "kitSize": "166x60",
          "v138Sha256": "7aad592614b512b8d37e25324b68b6fddf870ad25af12ce911024e24441064b5",
          "kitSha256": "eae6994d309d7639f6078f6b705725ac9d25fd1160b95a443a9e98176d59b1a1",
          "changed": 2753
        },
        "w1280-dpr1.25-s1": {
          "v138Size": "210x65",
          "kitSize": "180x65",
          "v138Sha256": "0292da685d0cde78afbd0afbca731c47957961819169b45fd9f4fd3ac91d5360",
          "kitSha256": "80126e68a249e2038d48f81387d71a4ddfd381fcee93b5815f8324acab1ef676",
          "changed": 2076
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "210x68",
          "kitSize": "208x68",
          "v138Sha256": "d2abc7a81d77f3447143f69bad7dddb2ce25bc6d9dc664c007bbd4a717b7a902",
          "kitSha256": "470029528926a18910e17a66bf0d76e86503e602fcee5b40d0dfd7596f11cf12",
          "changed": 370
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "252x72",
          "kitSize": "200x72",
          "v138Sha256": "fef946b6e4b614bd953a5465a15cbed93aa5734e4d00fb11aae6f7d7904dd78a",
          "kitSha256": "225e0b5123de048bcc3f98539b22963813edd23eb507fd3df0f86c221aeb16fa",
          "changed": 3885
        },
        "w1280-dpr1.5-s1": {
          "v138Size": "252x78",
          "kitSize": "216x78",
          "v138Sha256": "243acd5f65909f5c0409778ca6b164ef57ae50e50716d0579e8ef8055bf8c9db",
          "kitSha256": "4cd6669033b43e86483a5a23bb57a12942f7a7f37c45e5499f6a9d238e645cdb",
          "changed": 2960
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "252x81",
          "kitSize": "249x81",
          "v138Sha256": "6436e671ea2f3ac20109e66791ad8ab8157ff18aa025d4428b3cd6ea30999089",
          "kitSha256": "fa88a5761d37f24cca139a18902b1d0e1bd1edd84e9c64505185b0a605ee9e7e",
          "changed": 525
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "336x96",
          "kitSize": "266x96",
          "v138Sha256": "de90994305d96684a9510f181d1da00717d1d6db3c700108f2be83af7b7bd2f4",
          "kitSha256": "4268be5bdf3521e21fa1c04efd605c6de6244c0e92566688456f91f35a2c6bd9",
          "changed": 6904
        },
        "w1280-dpr2-s1": {
          "v138Size": "336x104",
          "kitSize": "288x104",
          "v138Sha256": "dbb23c82a0f3ca739203990c6ce6e9cb439908f24e8325aa77ecb661df29fdac",
          "kitSha256": "97463910a67608de5af41f4e4d340b43c0608d3538c76ca1cbda632cdaab6ed7",
          "changed": 5192
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "336x108",
          "kitSize": "332x108",
          "v138Sha256": "cb97624c77379118c5d9ded96cd65db1c88d25c202bac2b30accff33189bfd6b",
          "kitSha256": "0cfea7df0342215a660a0764ebbdf07285477c0194fd77d9c69d811e51ce5be4",
          "changed": 800
        },
        "w1024-dpr1-s0.8": {
          "v138Size": "168x48",
          "kitSize": "133x48",
          "v138Sha256": "9ed31a23b6bef16859989a86aa61318156252e77b42bb3177ee192bd6b4e35a0",
          "kitSha256": "b06b8ead2bc0ef267302a678bf968bc24edb2b10e704270cc4b5904ca4a884ab",
          "changed": 1726
        },
        "w1024-dpr1-s1": {
          "v138Size": "168x52",
          "kitSize": "144x52",
          "v138Sha256": "ef7f86e9097772816eb3ec28767f663371c761895b0a0083ba49895a22a548f6",
          "kitSha256": "a4f58190c0e8d056919594bd57f2e377be75804648c166254b7f547ee188a623",
          "changed": 1298
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "168x54",
          "kitSize": "166x54",
          "v138Sha256": "a6804ff832f9b81284e8fb3707ca2fe23a3bdab7006515f9c5fc69b084e36c41",
          "kitSha256": "ae34ab594f2cf64c0516077b52a4867530da0554d7dd0a40c64b78477e8f89a8",
          "changed": 202
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "210x60",
          "kitSize": "166x60",
          "v138Sha256": "7aad592614b512b8d37e25324b68b6fddf870ad25af12ce911024e24441064b5",
          "kitSha256": "eae6994d309d7639f6078f6b705725ac9d25fd1160b95a443a9e98176d59b1a1",
          "changed": 2753
        },
        "w1024-dpr1.25-s1": {
          "v138Size": "210x65",
          "kitSize": "180x65",
          "v138Sha256": "0292da685d0cde78afbd0afbca731c47957961819169b45fd9f4fd3ac91d5360",
          "kitSha256": "80126e68a249e2038d48f81387d71a4ddfd381fcee93b5815f8324acab1ef676",
          "changed": 2076
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "210x68",
          "kitSize": "208x68",
          "v138Sha256": "d2abc7a81d77f3447143f69bad7dddb2ce25bc6d9dc664c007bbd4a717b7a902",
          "kitSha256": "470029528926a18910e17a66bf0d76e86503e602fcee5b40d0dfd7596f11cf12",
          "changed": 370
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "252x72",
          "kitSize": "200x72",
          "v138Sha256": "fef946b6e4b614bd953a5465a15cbed93aa5734e4d00fb11aae6f7d7904dd78a",
          "kitSha256": "225e0b5123de048bcc3f98539b22963813edd23eb507fd3df0f86c221aeb16fa",
          "changed": 3885
        },
        "w1024-dpr1.5-s1": {
          "v138Size": "252x78",
          "kitSize": "216x78",
          "v138Sha256": "243acd5f65909f5c0409778ca6b164ef57ae50e50716d0579e8ef8055bf8c9db",
          "kitSha256": "4cd6669033b43e86483a5a23bb57a12942f7a7f37c45e5499f6a9d238e645cdb",
          "changed": 2960
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "252x81",
          "kitSize": "249x81",
          "v138Sha256": "6436e671ea2f3ac20109e66791ad8ab8157ff18aa025d4428b3cd6ea30999089",
          "kitSha256": "fa88a5761d37f24cca139a18902b1d0e1bd1edd84e9c64505185b0a605ee9e7e",
          "changed": 525
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "336x96",
          "kitSize": "266x96",
          "v138Sha256": "de90994305d96684a9510f181d1da00717d1d6db3c700108f2be83af7b7bd2f4",
          "kitSha256": "4268be5bdf3521e21fa1c04efd605c6de6244c0e92566688456f91f35a2c6bd9",
          "changed": 6904
        },
        "w1024-dpr2-s1": {
          "v138Size": "336x104",
          "kitSize": "288x104",
          "v138Sha256": "dbb23c82a0f3ca739203990c6ce6e9cb439908f24e8325aa77ecb661df29fdac",
          "kitSha256": "97463910a67608de5af41f4e4d340b43c0608d3538c76ca1cbda632cdaab6ed7",
          "changed": 5192
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "336x108",
          "kitSize": "332x108",
          "v138Sha256": "cb97624c77379118c5d9ded96cd65db1c88d25c202bac2b30accff33189bfd6b",
          "kitSha256": "0cfea7df0342215a660a0764ebbdf07285477c0194fd77d9c69d811e51ce5be4",
          "changed": 800
        },
        "w412-dpr1-s0.8": {
          "v138Size": "168x48",
          "kitSize": "133x48",
          "v138Sha256": "9ed31a23b6bef16859989a86aa61318156252e77b42bb3177ee192bd6b4e35a0",
          "kitSha256": "b06b8ead2bc0ef267302a678bf968bc24edb2b10e704270cc4b5904ca4a884ab",
          "changed": 1726
        },
        "w412-dpr1-s1": {
          "v138Size": "168x52",
          "kitSize": "144x52",
          "v138Sha256": "ef7f86e9097772816eb3ec28767f663371c761895b0a0083ba49895a22a548f6",
          "kitSha256": "a4f58190c0e8d056919594bd57f2e377be75804648c166254b7f547ee188a623",
          "changed": 1298
        },
        "w412-dpr1-s1.15": {
          "v138Size": "168x54",
          "kitSize": "166x54",
          "v138Sha256": "a6804ff832f9b81284e8fb3707ca2fe23a3bdab7006515f9c5fc69b084e36c41",
          "kitSha256": "ae34ab594f2cf64c0516077b52a4867530da0554d7dd0a40c64b78477e8f89a8",
          "changed": 202
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "210x60",
          "kitSize": "166x60",
          "v138Sha256": "7aad592614b512b8d37e25324b68b6fddf870ad25af12ce911024e24441064b5",
          "kitSha256": "eae6994d309d7639f6078f6b705725ac9d25fd1160b95a443a9e98176d59b1a1",
          "changed": 2753
        },
        "w412-dpr1.25-s1": {
          "v138Size": "210x65",
          "kitSize": "180x65",
          "v138Sha256": "0292da685d0cde78afbd0afbca731c47957961819169b45fd9f4fd3ac91d5360",
          "kitSha256": "80126e68a249e2038d48f81387d71a4ddfd381fcee93b5815f8324acab1ef676",
          "changed": 2076
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "210x68",
          "kitSize": "208x68",
          "v138Sha256": "d2abc7a81d77f3447143f69bad7dddb2ce25bc6d9dc664c007bbd4a717b7a902",
          "kitSha256": "470029528926a18910e17a66bf0d76e86503e602fcee5b40d0dfd7596f11cf12",
          "changed": 370
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "252x72",
          "kitSize": "200x72",
          "v138Sha256": "fef946b6e4b614bd953a5465a15cbed93aa5734e4d00fb11aae6f7d7904dd78a",
          "kitSha256": "225e0b5123de048bcc3f98539b22963813edd23eb507fd3df0f86c221aeb16fa",
          "changed": 3885
        },
        "w412-dpr1.5-s1": {
          "v138Size": "252x78",
          "kitSize": "216x78",
          "v138Sha256": "243acd5f65909f5c0409778ca6b164ef57ae50e50716d0579e8ef8055bf8c9db",
          "kitSha256": "4cd6669033b43e86483a5a23bb57a12942f7a7f37c45e5499f6a9d238e645cdb",
          "changed": 2960
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "252x81",
          "kitSize": "249x81",
          "v138Sha256": "6436e671ea2f3ac20109e66791ad8ab8157ff18aa025d4428b3cd6ea30999089",
          "kitSha256": "fa88a5761d37f24cca139a18902b1d0e1bd1edd84e9c64505185b0a605ee9e7e",
          "changed": 525
        },
        "w412-dpr2-s0.8": {
          "v138Size": "336x96",
          "kitSize": "266x96",
          "v138Sha256": "de90994305d96684a9510f181d1da00717d1d6db3c700108f2be83af7b7bd2f4",
          "kitSha256": "4268be5bdf3521e21fa1c04efd605c6de6244c0e92566688456f91f35a2c6bd9",
          "changed": 6904
        },
        "w412-dpr2-s1": {
          "v138Size": "336x104",
          "kitSize": "288x104",
          "v138Sha256": "2aa44ace592e3be8661ef4ed51db6f526e09ddb9d4c8c102c44c42cc753fcfed",
          "kitSha256": "b74ab29b9a08714f581887943c5d6eb805a3b627f71bff243af35f4bab0f9274",
          "changed": 5192
        },
        "w412-dpr2-s1.15": {
          "v138Size": "336x108",
          "kitSize": "332x108",
          "v138Sha256": "e5bed852234e5c29ee696fa3f71c716a22926a0054cb59e2a6676f0a3eaec6f5",
          "kitSha256": "05e981cc50e076c9b81be3cdb665920bad3773b2b75c3212375e389aed80a668",
          "changed": 808
        },
        "w1600-dpr1-s0.8": {
          "v138Size": "168x48",
          "kitSize": "133x48",
          "v138Sha256": "9ed31a23b6bef16859989a86aa61318156252e77b42bb3177ee192bd6b4e35a0",
          "kitSha256": "b06b8ead2bc0ef267302a678bf968bc24edb2b10e704270cc4b5904ca4a884ab",
          "changed": 1726
        },
        "w1600-dpr1-s1": {
          "v138Size": "168x52",
          "kitSize": "144x52",
          "v138Sha256": "ef7f86e9097772816eb3ec28767f663371c761895b0a0083ba49895a22a548f6",
          "kitSha256": "a4f58190c0e8d056919594bd57f2e377be75804648c166254b7f547ee188a623",
          "changed": 1298
        },
        "w1600-dpr1-s1.15": {
          "v138Size": "168x54",
          "kitSize": "166x54",
          "v138Sha256": "a6804ff832f9b81284e8fb3707ca2fe23a3bdab7006515f9c5fc69b084e36c41",
          "kitSha256": "ae34ab594f2cf64c0516077b52a4867530da0554d7dd0a40c64b78477e8f89a8",
          "changed": 202
        },
        "w1600-dpr1.25-s0.8": {
          "v138Size": "210x60",
          "kitSize": "166x60",
          "v138Sha256": "7aad592614b512b8d37e25324b68b6fddf870ad25af12ce911024e24441064b5",
          "kitSha256": "24f95255e5f94b3a6b2dc120d34c25b74ed547a9f177049ffdca390925e533fc",
          "changed": 2921
        },
        "w1600-dpr1.25-s1": {
          "v138Size": "210x65",
          "kitSize": "180x65",
          "v138Sha256": "0292da685d0cde78afbd0afbca731c47957961819169b45fd9f4fd3ac91d5360",
          "kitSha256": "80126e68a249e2038d48f81387d71a4ddfd381fcee93b5815f8324acab1ef676",
          "changed": 2076
        },
        "w1600-dpr1.25-s1.15": {
          "v138Size": "210x68",
          "kitSize": "208x68",
          "v138Sha256": "d2abc7a81d77f3447143f69bad7dddb2ce25bc6d9dc664c007bbd4a717b7a902",
          "kitSha256": "470029528926a18910e17a66bf0d76e86503e602fcee5b40d0dfd7596f11cf12",
          "changed": 370
        },
        "w1600-dpr1.5-s0.8": {
          "v138Size": "252x72",
          "kitSize": "200x72",
          "v138Sha256": "276e8a6721c71f1ff83d8b80b579c0e19f7039282449f8f6a40f84179ae9a6a9",
          "kitSha256": "2c185a08b7cc42a8549fac7fa8c32b48346ea425fb2d4926ed5b5d3a4160f399",
          "changed": 3988
        },
        "w1600-dpr1.5-s1": {
          "v138Size": "252x78",
          "kitSize": "216x78",
          "v138Sha256": "baf0d919e30c8efee1fe2f9e9bc2e52a35d19d0c66841954132667f0c3f38f4c",
          "kitSha256": "92eccda0cc23eb9548f50ab70b9faa31ddbc50271d5962d5e5740dd059a0e6e3",
          "changed": 2960
        },
        "w1600-dpr1.5-s1.15": {
          "v138Size": "252x81",
          "kitSize": "249x81",
          "v138Sha256": "6436e671ea2f3ac20109e66791ad8ab8157ff18aa025d4428b3cd6ea30999089",
          "kitSha256": "fa88a5761d37f24cca139a18902b1d0e1bd1edd84e9c64505185b0a605ee9e7e",
          "changed": 525
        },
        "w1600-dpr2-s0.8": {
          "v138Size": "336x96",
          "kitSize": "266x96",
          "v138Sha256": "881cae9f37a77495c4c5ddbc081887c3b5858804d42ecc14a011b174afa31e36",
          "kitSha256": "2625c3b75091ab37efaf54a1bd6e968cb8efeb47f6815d1558b2a39fa302d013",
          "changed": 7048
        },
        "w1600-dpr2-s1": {
          "v138Size": "336x104",
          "kitSize": "288x104",
          "v138Sha256": "dbb23c82a0f3ca739203990c6ce6e9cb439908f24e8325aa77ecb661df29fdac",
          "kitSha256": "97463910a67608de5af41f4e4d340b43c0608d3538c76ca1cbda632cdaab6ed7",
          "changed": 5192
        },
        "w1600-dpr2-s1.15": {
          "v138Size": "336x108",
          "kitSize": "332x108",
          "v138Sha256": "cb97624c77379118c5d9ded96cd65db1c88d25c202bac2b30accff33189bfd6b",
          "kitSha256": "0cfea7df0342215a660a0764ebbdf07285477c0194fd77d9c69d811e51ce5be4",
          "changed": 800
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "168x48",
          "kitSize": "133x48",
          "v138Sha256": "9ed31a23b6bef16859989a86aa61318156252e77b42bb3177ee192bd6b4e35a0",
          "kitSha256": "b06b8ead2bc0ef267302a678bf968bc24edb2b10e704270cc4b5904ca4a884ab",
          "changed": 1726
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "168x52",
          "kitSize": "144x52",
          "v138Sha256": "ef7f86e9097772816eb3ec28767f663371c761895b0a0083ba49895a22a548f6",
          "kitSha256": "a4f58190c0e8d056919594bd57f2e377be75804648c166254b7f547ee188a623",
          "changed": 1298
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "168x54",
          "kitSize": "166x54",
          "v138Sha256": "a6804ff832f9b81284e8fb3707ca2fe23a3bdab7006515f9c5fc69b084e36c41",
          "kitSha256": "ae34ab594f2cf64c0516077b52a4867530da0554d7dd0a40c64b78477e8f89a8",
          "changed": 202
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "210x60",
          "kitSize": "166x60",
          "v138Sha256": "7aad592614b512b8d37e25324b68b6fddf870ad25af12ce911024e24441064b5",
          "kitSha256": "eae6994d309d7639f6078f6b705725ac9d25fd1160b95a443a9e98176d59b1a1",
          "changed": 2753
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "210x65",
          "kitSize": "180x65",
          "v138Sha256": "0292da685d0cde78afbd0afbca731c47957961819169b45fd9f4fd3ac91d5360",
          "kitSha256": "80126e68a249e2038d48f81387d71a4ddfd381fcee93b5815f8324acab1ef676",
          "changed": 2076
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "210x68",
          "kitSize": "208x68",
          "v138Sha256": "d2abc7a81d77f3447143f69bad7dddb2ce25bc6d9dc664c007bbd4a717b7a902",
          "kitSha256": "470029528926a18910e17a66bf0d76e86503e602fcee5b40d0dfd7596f11cf12",
          "changed": 370
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "252x72",
          "kitSize": "200x72",
          "v138Sha256": "fef946b6e4b614bd953a5465a15cbed93aa5734e4d00fb11aae6f7d7904dd78a",
          "kitSha256": "225e0b5123de048bcc3f98539b22963813edd23eb507fd3df0f86c221aeb16fa",
          "changed": 3885
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "252x78",
          "kitSize": "216x78",
          "v138Sha256": "243acd5f65909f5c0409778ca6b164ef57ae50e50716d0579e8ef8055bf8c9db",
          "kitSha256": "4cd6669033b43e86483a5a23bb57a12942f7a7f37c45e5499f6a9d238e645cdb",
          "changed": 2960
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "252x81",
          "kitSize": "249x81",
          "v138Sha256": "6436e671ea2f3ac20109e66791ad8ab8157ff18aa025d4428b3cd6ea30999089",
          "kitSha256": "fa88a5761d37f24cca139a18902b1d0e1bd1edd84e9c64505185b0a605ee9e7e",
          "changed": 525
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "336x96",
          "kitSize": "266x96",
          "v138Sha256": "de90994305d96684a9510f181d1da00717d1d6db3c700108f2be83af7b7bd2f4",
          "kitSha256": "4268be5bdf3521e21fa1c04efd605c6de6244c0e92566688456f91f35a2c6bd9",
          "changed": 6904
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "336x104",
          "kitSize": "288x104",
          "v138Sha256": "dbb23c82a0f3ca739203990c6ce6e9cb439908f24e8325aa77ecb661df29fdac",
          "kitSha256": "97463910a67608de5af41f4e4d340b43c0608d3538c76ca1cbda632cdaab6ed7",
          "changed": 5192
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "336x108",
          "kitSize": "332x108",
          "v138Sha256": "a6cd89fead809238f56b5e1fbc9861cf5a02625a7ea5349dfe5a43c3ddb0be27",
          "kitSha256": "2193082eb3a5f8c566a3af7f1c61a69121e93f309d38d2332d24ff213b89fb61",
          "changed": 808
        }
      }
    },
    {
      "id": "a435-amount-label-font-size-s0-8",
      "ruling": "Analyst A53(a), A435 (permanent)",
      "cause": "A53(a): v1.38's page rule for small text (html:3502) sets the label and the detail to 11 px; the component's own size is 12 px (html:1573). Every box has the same height, and the amount itself is equal.",
      "removalTrigger": "permanent",
      "state": "amount",
      "scale": 0.8,
      "part": "label",
      "property": "font-size",
      "v138": "8.8px",
      "kit": "9.6px"
    },
    {
      "id": "a435-amount-detail-font-size-s0-8",
      "ruling": "Analyst A53(a), A435 (permanent)",
      "cause": "A53(a): v1.38's page rule for small text (html:3502) sets the label and the detail to 11 px; the component's own size is 12 px (html:1573). Every box has the same height, and the amount itself is equal.",
      "removalTrigger": "permanent",
      "state": "amount",
      "scale": 0.8,
      "part": "detail",
      "property": "font-size",
      "v138": "8.8px",
      "kit": "9.6px"
    },
    {
      "id": "a435-amount-label-font-size-s1",
      "ruling": "Analyst A53(a), A435 (permanent)",
      "cause": "A53(a): v1.38's page rule for small text (html:3502) sets the label and the detail to 11 px; the component's own size is 12 px (html:1573). Every box has the same height, and the amount itself is equal.",
      "removalTrigger": "permanent",
      "state": "amount",
      "scale": 1,
      "part": "label",
      "property": "font-size",
      "v138": "11px",
      "kit": "12px"
    },
    {
      "id": "a435-amount-detail-font-size-s1",
      "ruling": "Analyst A53(a), A435 (permanent)",
      "cause": "A53(a): v1.38's page rule for small text (html:3502) sets the label and the detail to 11 px; the component's own size is 12 px (html:1573). Every box has the same height, and the amount itself is equal.",
      "removalTrigger": "permanent",
      "state": "amount",
      "scale": 1,
      "part": "detail",
      "property": "font-size",
      "v138": "11px",
      "kit": "12px"
    },
    {
      "id": "a435-amount-label-font-size-s2",
      "ruling": "Analyst A53(a), A435 (permanent)",
      "cause": "A53(a): v1.38's page rule for small text (html:3502) sets the label and the detail to 11 px; the component's own size is 12 px (html:1573). Every box has the same height, and the amount itself is equal.",
      "removalTrigger": "permanent",
      "state": "amount",
      "scale": 2,
      "part": "label",
      "property": "font-size",
      "v138": "22px",
      "kit": "24px"
    },
    {
      "id": "a435-amount-detail-font-size-s2",
      "ruling": "Analyst A53(a), A435 (permanent)",
      "cause": "A53(a): v1.38's page rule for small text (html:3502) sets the label and the detail to 11 px; the component's own size is 12 px (html:1573). Every box has the same height, and the amount itself is equal.",
      "removalTrigger": "permanent",
      "state": "amount",
      "scale": 2,
      "part": "detail",
      "property": "font-size",
      "v138": "22px",
      "kit": "24px"
    },
    {
      "id": "a435-amount-detail-width-s0-8",
      "ruling": "Analyst A53(a), A435 (permanent)",
      "cause": "A53(a): v1.38's page rule for small text (html:3502) sets the label and the detail to 11 px; the component's own size is 12 px (html:1573). Every box has the same height, and the amount itself is equal. The detail is as wide as its text.",
      "removalTrigger": "permanent",
      "state": "amount",
      "scale": 0.8,
      "part": "detail",
      "property": "width",
      "v138": 30,
      "kit": 36
    },
    {
      "id": "a435-amount-detail-width-s2",
      "ruling": "Analyst A53(a), A435 (permanent)",
      "cause": "A53(a): v1.38's page rule for small text (html:3502) sets the label and the detail to 11 px; the component's own size is 12 px (html:1573). Every box has the same height, and the amount itself is equal. The detail is as wide as its text.",
      "removalTrigger": "permanent",
      "state": "amount",
      "scale": 2,
      "part": "detail",
      "property": "width",
      "v138": 78,
      "kit": 84
    },
    {
      "id": "a435-amount-pixels",
      "ruling": "Analyst A53(a), A435 (permanent)",
      "cause": "A53(a): v1.38's page rule for small text (html:3502) sets the label and the detail to 11 px; the component's own size is 12 px (html:1573). Every box has the same height, and the amount itself is equal. Same bytes in hosted runs 51600505506 and 51603234816.",
      "removalTrigger": "permanent",
      "state": "amount",
      "pixels": {
        "w1440-dpr1-s0.8": {
          "v138Size": "242x94",
          "kitSize": "242x94",
          "v138Sha256": "b26922ce22579485d4af73327928979b5dfc135be24ad581bc1f8bb3a13766ca",
          "kitSha256": "b60374abba561196c0e2fc368a42863b1b9de30c45d13d54a3d267c8c160acc6",
          "changed": 501
        },
        "w1440-dpr1-s1": {
          "v138Size": "242x108",
          "kitSize": "242x108",
          "v138Sha256": "5cf88d756dc201eee439b228dcbe574e5dbdb6585fee366a3b3002bc86285cf3",
          "kitSha256": "0b24fb3fb916b7fea0b9290c52ec80aec94f31518404151776099019e54a99d1",
          "changed": 549
        },
        "w1440-dpr1-s2": {
          "v138Size": "242x168",
          "kitSize": "242x168",
          "v138Sha256": "48752bde7bf64cffa47648ec33ae6bd669cc75a96f50d1d9289950229c57d658",
          "kitSha256": "9bec0ef74facea27a4622c1da7619e4e621d8b020fcd07ba34e140ceb3c5f1a3",
          "changed": 1944
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "303x210",
          "kitSize": "303x210",
          "v138Sha256": "5b56c989091434994bcba2b25e424cf21d422ec4994b709c1900cf342b44bf66",
          "kitSha256": "201f53d0d01b9a8fe9cd0f493acdf4ba30ec3325f736f6a528088d57e01b9a38",
          "changed": 2879
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "363x141",
          "kitSize": "363x141",
          "v138Sha256": "e8ea4d273979f5804153c6dd42c2c21a2eb6d24535ba9f80c9d1036936a0e660",
          "kitSha256": "59478df779282a77bc6f411e74065739ed6b240e5a8d4f1b76cfe80605ef516a",
          "changed": 876
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "363x252",
          "kitSize": "363x252",
          "v138Sha256": "8c2dc8d8997c9b05c4c684fbd86cd180dd64a89d83053d02697e3db5f983fe7d",
          "kitSha256": "83d7107a1b0df0f6e64a194d323337def2d4a1f87723a2c58255a14fd7a7be06",
          "changed": 3785
        },
        "w1440-dpr2-s2": {
          "v138Size": "484x336",
          "kitSize": "484x336",
          "v138Sha256": "cf0efd96f0cfb8f20433012a3b06f8982c91a921cc28cbdf2e275f04f83ac2d0",
          "kitSha256": "79e95d767b5da2d44377ce2fd1b4fc7a38ee5fbf4f94612edb18eb162ab6f402",
          "changed": 6251
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "242x94",
          "kitSize": "242x94",
          "v138Sha256": "b26922ce22579485d4af73327928979b5dfc135be24ad581bc1f8bb3a13766ca",
          "kitSha256": "b60374abba561196c0e2fc368a42863b1b9de30c45d13d54a3d267c8c160acc6",
          "changed": 501
        },
        "w1280-dpr1-s1": {
          "v138Size": "242x108",
          "kitSize": "242x108",
          "v138Sha256": "5cf88d756dc201eee439b228dcbe574e5dbdb6585fee366a3b3002bc86285cf3",
          "kitSha256": "0b24fb3fb916b7fea0b9290c52ec80aec94f31518404151776099019e54a99d1",
          "changed": 549
        },
        "w1280-dpr1-s2": {
          "v138Size": "242x162",
          "kitSize": "242x162",
          "v138Sha256": "1aeb242fae4e3cdeb77449ccafdd9bd59f31463e368f038ca3e4591f16fcb1b7",
          "kitSha256": "c0667caa7f60b8c091c269b2d5e33e3b6ad9dc3dd5509b37884145fcc3a9ffd0",
          "changed": 1944
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "303x203",
          "kitSize": "303x203",
          "v138Sha256": "66684cd724226c7d23c0629ff1c036aa6bec706d83212915d360c82b90f5087c",
          "kitSha256": "565d02d9cd06b86171651a0b162e6a157cccf86430b92d4a2d6eecd71c325c39",
          "changed": 2802
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "363x141",
          "kitSize": "363x141",
          "v138Sha256": "e8ea4d273979f5804153c6dd42c2c21a2eb6d24535ba9f80c9d1036936a0e660",
          "kitSha256": "59478df779282a77bc6f411e74065739ed6b240e5a8d4f1b76cfe80605ef516a",
          "changed": 876
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "363x243",
          "kitSize": "363x243",
          "v138Sha256": "290e5631930089b58e00e5ec4ce9e164e4b3c3d95dcb9b89eab15cbb6e362bfe",
          "kitSha256": "a32a7b6f7cfecbcf99344054db29f6403ade59ed4d751decdff27d0869ddd4d6",
          "changed": 3785
        },
        "w1280-dpr2-s2": {
          "v138Size": "484x324",
          "kitSize": "484x324",
          "v138Sha256": "78cd211765e33e5fea2ad7e1810bdbde637b5706e536938925f77ff95c136cae",
          "kitSha256": "870182af5d8a695f5ff269b8cff8bbefcdc7d29784f5ec9f6891d120d4149558",
          "changed": 6251
        },
        "w1024-dpr1-s0.8": {
          "v138Size": "240x94",
          "kitSize": "240x94",
          "v138Sha256": "ea96ef9da490bf00b0011ab45edb4196cd11b370e698c9ae0af74b6b4dc9d956",
          "kitSha256": "2b5f358a1de073e082cc2c8b4b56c0541723b2b9232b650ef63667375b0ded9f",
          "changed": 501
        },
        "w1024-dpr1-s1": {
          "v138Size": "240x108",
          "kitSize": "240x108",
          "v138Sha256": "2ba978f3228c12a573adea135e79ff747cff4988ee64d02cc14868ae97aa36e9",
          "kitSha256": "895d09b35db9fcb8ac53cefa8d961da89440af144c3647bcde02b49af6d0a065",
          "changed": 549
        },
        "w1024-dpr1-s2": {
          "v138Size": "240x156",
          "kitSize": "240x156",
          "v138Sha256": "49cea115ed815de4b3957469cfb62d83bbfa49109a863c74a65ee270d8806d9e",
          "kitSha256": "172ee32e5c165976fe8afa7d48db8494d4a318fc46076c34d40b1b632500e02e",
          "changed": 1944
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "300x118",
          "kitSize": "300x118",
          "v138Sha256": "a66bbf5ccf93db99f34d93a53d1cd9e987123f65e74613f6fc665481d2c7c328",
          "kitSha256": "6a4e735ab91f75b5baccad011388d90e7d78e912de70527df4ac8bc2ec7ad1bb",
          "changed": 669
        },
        "w1024-dpr1.25-s1": {
          "v138Size": "300x135",
          "kitSize": "300x135",
          "v138Sha256": "51176563f3afa17845d6716c706691e1a955cd12201e319a06aff21404b93186",
          "kitSha256": "ed80a31c6e736313f4bc9846cf3d1564d2745df969c7c8f9e117be9282c76d9c",
          "changed": 882
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "300x195",
          "kitSize": "300x195",
          "v138Sha256": "2015cecb971adc89553c66eb7848d32affd269a33dfd6ec02511cb193c02fb97",
          "kitSha256": "25721d6c541b0aefdba443a32825562359445f7e750554d9e8c8ea4b4dc62350",
          "changed": 2909
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "360x141",
          "kitSize": "360x141",
          "v138Sha256": "643661a482976823760370d041a7d2e7ed45ac63b5c25bc2f5614c39e6bb6e83",
          "kitSha256": "98c917cc69a7f898c11406ca8e5fd209f2b3187901d4a6894d5f0ea7bb2d928c",
          "changed": 876
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "360x234",
          "kitSize": "360x234",
          "v138Sha256": "c22d3cb1cd3c5e10dd5eb19f01e6c278cbc3c2761115020128f22c9eb9941b05",
          "kitSha256": "db7d298534513114d48bcaa03ecdd034c2020d0e48dbc4263b0dbd89e0c2cf9e",
          "changed": 3785
        },
        "w1024-dpr2-s2": {
          "v138Size": "480x312",
          "kitSize": "480x312",
          "v138Sha256": "a97180bc6b3a045a434577e259bd048d6a1f9bfb4b9b06c3af74015c0d0a2e00",
          "kitSha256": "91bbaa24fb7844215f264a548a72db8ef1c49d70db3d5671a8d0f9bbea0774d8",
          "changed": 6251
        },
        "w412-dpr1-s0.8": {
          "v138Size": "183x88",
          "kitSize": "183x88",
          "v138Sha256": "a318baaf7037f5be9c4b4d66f697c7c7967195193aa2fe478ac26c49bdbe75a5",
          "kitSha256": "6913c4464c48dcf1a4ab9bb1bcd76b77c799b11354e532205551b4c2bd21132a",
          "changed": 501
        },
        "w412-dpr1-s1": {
          "v138Size": "183x99",
          "kitSize": "183x99",
          "v138Sha256": "7f644f43740da904a4a50f44146079f46958da909f98b999bdb1cebb48ad4bd3",
          "kitSha256": "fd9868a9ee57e2f583bb8d9a99f9e27f46487a9d053bd819a045959bdac4eeaf",
          "changed": 549
        },
        "w412-dpr1-s2": {
          "v138Size": "183x156",
          "kitSize": "183x156",
          "v138Sha256": "39c911f90407951160b63de872855cd84338b15ea38dc9d6597d4483de36a93a",
          "kitSha256": "0a6848011cf8873d5d86ea8e2511518c2d7712c315979338b2e2d12abd194650",
          "changed": 1944
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "229x110",
          "kitSize": "229x110",
          "v138Sha256": "1e457a84c443715cff46003fc7775eb0051647f5d77daf9c3705b413d847d355",
          "kitSha256": "cd34a16851cbeb4dfc2bc41c6240c2bdeb72e0f659301fe9182173d1c13b5fea",
          "changed": 675
        },
        "w412-dpr1.25-s1": {
          "v138Size": "229x124",
          "kitSize": "229x124",
          "v138Sha256": "cb28ed57c4d532d90d04539e452123211463a974c385f28c78a88f6b260c2676",
          "kitSha256": "5f80445c99883cf4afce5ca59c472f9d68480a2fbc5519c6118dfdcfbc9a5475",
          "changed": 768
        },
        "w412-dpr1.25-s2": {
          "v138Size": "229x195",
          "kitSize": "229x195",
          "v138Sha256": "33fbe9ed112182863e1fe9eaa371a98a12336164b760b14fd5134e1431359634",
          "kitSha256": "1f882c48518cdf6f6fd8f540f1621fdfb3ac215304057ccda442b2af6db53a89",
          "changed": 2910
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "275x132",
          "kitSize": "275x132",
          "v138Sha256": "29ea22dc62586f0650195de8dd0e8ebd321508adeb8e98353b87dc6bf9e0efac",
          "kitSha256": "1ee4d09c3c43981144ab212bd6453ec5c64b0fcf01fcb5deca674eb8957991ea",
          "changed": 865
        },
        "w412-dpr1.5-s1": {
          "v138Size": "275x149",
          "kitSize": "275x149",
          "v138Sha256": "35c3d81326c6123b40755a253eb49ae4c23b7620eb7a65a15f3304983437d033",
          "kitSha256": "4dce40fea701efec467c0889e96ed997488673c2e7f810518f384b6a5fd86cc2",
          "changed": 1002
        },
        "w412-dpr1.5-s2": {
          "v138Size": "275x234",
          "kitSize": "275x234",
          "v138Sha256": "cad3c289fea159d0575d76b922e71e59d113e81bb2804d2c0a24c8cd0cd8ce29",
          "kitSha256": "5747aceca410b274eea45948f50d9f7b04629b9c74f603b36eecc5262bac6589",
          "changed": 3708
        },
        "w412-dpr2-s0.8": {
          "v138Size": "366x176",
          "kitSize": "366x176",
          "v138Sha256": "d755ba20346291709de1f72dbcd6626d2ba52b8779685b626f0860890a4ace8a",
          "kitSha256": "3b2b40d3607b9912aa87ffa20aa1445e610e376b05aca92f7577a59698078414",
          "changed": 1483
        },
        "w412-dpr2-s1": {
          "v138Size": "366x198",
          "kitSize": "366x198",
          "v138Sha256": "07f205e7ec4fde00a0b5c0f69ea0e1419ed1bd249272fa7e3d97413da1e3217e",
          "kitSha256": "e356f16557fedfdb274278577d997245557668120c13be6ca3281aef7e014a76",
          "changed": 1545
        },
        "w412-dpr2-s2": {
          "v138Size": "366x312",
          "kitSize": "366x312",
          "v138Sha256": "2fa208d682e5c5e31ed48c99278f989979270e93901647dabbd66a652e944a65",
          "kitSha256": "269a31f5840cc9d2afe17e8330be8cea5787f580bcc221aea8ab680445286e2b",
          "changed": 6251
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "185x88",
          "kitSize": "185x88",
          "v138Sha256": "1cde7ac1ebcfd4186365c8f6a659514f7cd711620fe7fb527c11f23d0066ec72",
          "kitSha256": "a23364ba5021357d65f2224029f31bb877b0ee9fcdb20af6f257de2b8539027f",
          "changed": 501
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "185x99",
          "kitSize": "185x99",
          "v138Sha256": "dbcfe4120e417957a7967a9cef2c66e2daf4933eff22522c22f2b0fe41ad9df2",
          "kitSha256": "7ae8028b976ad2b915e34aee777a640781e1815a62fe06ae9f69a1b3866f3cc6",
          "changed": 549
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "185x156",
          "kitSize": "185x156",
          "v138Sha256": "644cd9e24742015feee3f189a4be2aa4baae4e1284654e91167b467b321dc11b",
          "kitSha256": "d2c9df75bf38813d3278fc3fc11254a749c716fa61179519052540ad31b68f53",
          "changed": 1944
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "231x110",
          "kitSize": "231x110",
          "v138Sha256": "b9ac9d6d3e33523f3db8fd937db1e7a993a130f7c686080d1a797c3a4f3bb70a",
          "kitSha256": "bd522dcb585449f6e291abcba5897778d59d822b66c7e1d37b55a96b01e82399",
          "changed": 675
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "231x124",
          "kitSize": "231x124",
          "v138Sha256": "7f5d115b8a986bcd4cc467262e56d33604c1ec1a8996f73d2dff212946ef74a6",
          "kitSha256": "5d3cb5be1b6158579457d7a4f719ec9d76211ed14ce9ee289594f5f13cc2aa18",
          "changed": 805
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "231x195",
          "kitSize": "231x195",
          "v138Sha256": "a961dd51a6df8673fad603892c39ae5f8721bbd55959739696035b876de1cce0",
          "kitSha256": "759868704eabea85fb127f2d5626e89ad5e1fbced95bda9f2948c1b5f2a6df2a",
          "changed": 2845
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "278x132",
          "kitSize": "278x132",
          "v138Sha256": "9937b9ef51fdef7976ac0f17c2f703b21cea9de3bb41618529f935cfe347323a",
          "kitSha256": "426e71a4c6e39a9ae4335e57c482766034ea6ef7f445bde3b0668a73ac6cfaaf",
          "changed": 865
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "278x149",
          "kitSize": "278x149",
          "v138Sha256": "45cf5fa1b19eef8935f1ae94cdbfc2bb4a361468b85eb2a1d38709800794f458",
          "kitSha256": "02408d6b6cc89666dfa87eb205ded2ffc2979021c5e64e7747d2bf149221ad76",
          "changed": 1052
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "278x234",
          "kitSize": "278x234",
          "v138Sha256": "f4c81d600e83ab09df8fd62428da013cbfb147bce66e5838089cd83a1d8f19f5",
          "kitSha256": "6ab132ab3d061aff89b0023a9f9b2c28d5798c2326a3890a490fbf126ece0553",
          "changed": 3825
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "370x176",
          "kitSize": "370x176",
          "v138Sha256": "973702299e75962b232dd1ce17a7893cc28d1678fcc730f911b603c559d43539",
          "kitSha256": "e1d5cecff36fd7878b97be20ab59c10160eaa325e53563ae8fffcb59d43a737e",
          "changed": 1483
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "370x198",
          "kitSize": "370x198",
          "v138Sha256": "5e613fc842cff4b37ca578c385a1d39083b687dff9878e6a7a0f6720acd3b73a",
          "kitSha256": "6bdbff10ce9e35b56fed6d048c716a35f34eec4090f0f2dd781ee14dd56fda00",
          "changed": 1545
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "370x312",
          "kitSize": "370x312",
          "v138Sha256": "96b2a6b83fbc9b7444e1e253cd7e69d437d697a00e46985ff611a02d4475a6a2",
          "kitSha256": "9a5b46b47da0602453f04d952095710fb85788d7b42e59769998e20e1e120475",
          "changed": 6251
        }
      }
    },
    {
      "id": "a444-amount-w1440-dpr1-25-s0-8",
      "ruling": "Analyst A444: A53(a) for the label and the detail, A59(b) for the amount (permanent)",
      "cause": "667 px in the label and the detail: v1.38's page rule for small text (html:3502) makes them 11 px, the component 12 px (A53(a)). 2 px at the amount's edge: v1.38's sample stands on a part of a pixel and the tool moves it by dx -0.328125 (A59(b)); the amount's box and values are equal. Same bytes in hosted runs 51600505506 and 51603234816.",
      "removalTrigger": "permanent",
      "state": "amount",
      "pixels": {
        "w1440-dpr1.25-s0.8": {
          "v138Size": "303x118",
          "kitSize": "303x118",
          "v138Sha256": "dfdd832115d2741ee5702fd38ea5b138a8d246bda33747ba39b38a38d5f4c018",
          "kitSha256": "f1e1d1a8ce22648cdb660677bdb0f8b46e9cb95b69e174027b385cbfbd447fa9",
          "changed": 669
        }
      }
    },
    {
      "id": "a444-amount-w1440-dpr1-25-s1",
      "ruling": "Analyst A444: A53(a) for the label and the detail, A59(b) for the amount (permanent)",
      "cause": "772 px in the label and the detail: v1.38's page rule for small text (html:3502) makes them 11 px, the component 12 px (A53(a)). 2 px at the amount's edge: v1.38's sample stands on a part of a pixel and the tool moves it by dx -0.328125 (A59(b)); the amount's box and values are equal. Same bytes in hosted runs 51600505506 and 51603234816.",
      "removalTrigger": "permanent",
      "state": "amount",
      "pixels": {
        "w1440-dpr1.25-s1": {
          "v138Size": "303x135",
          "kitSize": "303x135",
          "v138Sha256": "4ee4d076d52ffdfe513a1b242e75c2d30aa59596447eae575816d69cdcc67656",
          "kitSha256": "5e4d8ba0ad6c6ad47fd26f4246f6b8951f3c5177f26448326d837c3f14ecadf7",
          "changed": 774
        }
      }
    },
    {
      "id": "a444-amount-w1440-dpr1-5-s1",
      "ruling": "Analyst A444: A53(a) for the label and the detail, A59(b) for the amount (permanent)",
      "cause": "938 px in the label and the detail: v1.38's page rule for small text (html:3502) makes them 11 px, the component 12 px (A53(a)). 4 px at the amount's edge: v1.38's sample stands on a part of a pixel and the tool moves it by dx -0.328125 (A59(b)); the amount's box and values are equal. Same bytes in hosted runs 51600505506 and 51603234816.",
      "removalTrigger": "permanent",
      "state": "amount",
      "pixels": {
        "w1440-dpr1.5-s1": {
          "v138Size": "363x162",
          "kitSize": "363x162",
          "v138Sha256": "23d51637956bc4fd89836cb891b1d4c32c1734546131fbcd7392c35a384ba446",
          "kitSha256": "15d27045ddd8fe9010ee653f00c07e97ce8ccca6d041b7073101feb7232aa0e9",
          "changed": 942
        }
      }
    },
    {
      "id": "a444-amount-w1440-dpr2-s0-8",
      "ruling": "Analyst A444: A53(a) for the label and the detail, A59(b) for the amount (permanent)",
      "cause": "1483 px in the label and the detail: v1.38's page rule for small text (html:3502) makes them 11 px, the component 12 px (A53(a)). 3 px at the amount's edge: v1.38's sample stands on a part of a pixel and the tool moves it by dx 0.171875 (A59(b)); the amount's box and values are equal. Same bytes in hosted runs 51600505506 and 51603234816.",
      "removalTrigger": "permanent",
      "state": "amount",
      "pixels": {
        "w1440-dpr2-s0.8": {
          "v138Size": "484x188",
          "kitSize": "484x188",
          "v138Sha256": "8906ff069cbd305541fc7555496375e2b88d0845d9b138fc407b7c65a33d4260",
          "kitSha256": "ecb307f3f2fb33aff8332da916d76a5ffa9bebca40ec3a19329298e9a126a8ec",
          "changed": 1486
        }
      }
    },
    {
      "id": "a444-amount-w1440-dpr2-s1",
      "ruling": "Analyst A444: A53(a) for the label and the detail, A59(b) for the amount (permanent)",
      "cause": "1545 px in the label and the detail: v1.38's page rule for small text (html:3502) makes them 11 px, the component 12 px (A53(a)). 3 px at the amount's edge: v1.38's sample stands on a part of a pixel and the tool moves it by dx 0.171875 (A59(b)); the amount's box and values are equal. Same bytes in hosted runs 51600505506 and 51603234816.",
      "removalTrigger": "permanent",
      "state": "amount",
      "pixels": {
        "w1440-dpr2-s1": {
          "v138Size": "484x216",
          "kitSize": "484x216",
          "v138Sha256": "7c7d40c76c27ddb8ad1b9a703995b99a91a7577cc3ef1b5c56d217087a3b96a1",
          "kitSha256": "31ec80a71f02dd7aa125a5edeeaa21413acbf8b68da6472cb1eedeaf725f50a3",
          "changed": 1548
        }
      }
    },
    {
      "id": "a444-amount-w1280-dpr1-25-s0-8",
      "ruling": "Analyst A444: A53(a) for the label and the detail, A59(b) for the amount (permanent)",
      "cause": "667 px in the label and the detail: v1.38's page rule for small text (html:3502) makes them 11 px, the component 12 px (A53(a)). 2 px at the amount's edge: v1.38's sample stands on a part of a pixel and the tool moves it by dx -0.328125 (A59(b)); the amount's box and values are equal. Same bytes in hosted runs 51600505506 and 51603234816.",
      "removalTrigger": "permanent",
      "state": "amount",
      "pixels": {
        "w1280-dpr1.25-s0.8": {
          "v138Size": "303x118",
          "kitSize": "303x118",
          "v138Sha256": "dfdd832115d2741ee5702fd38ea5b138a8d246bda33747ba39b38a38d5f4c018",
          "kitSha256": "f1e1d1a8ce22648cdb660677bdb0f8b46e9cb95b69e174027b385cbfbd447fa9",
          "changed": 669
        }
      }
    },
    {
      "id": "a444-amount-w1280-dpr1-25-s1",
      "ruling": "Analyst A444: A53(a) for the label and the detail, A59(b) for the amount (permanent)",
      "cause": "772 px in the label and the detail: v1.38's page rule for small text (html:3502) makes them 11 px, the component 12 px (A53(a)). 2 px at the amount's edge: v1.38's sample stands on a part of a pixel and the tool moves it by dx -0.328125 (A59(b)); the amount's box and values are equal. Same bytes in hosted runs 51600505506 and 51603234816.",
      "removalTrigger": "permanent",
      "state": "amount",
      "pixels": {
        "w1280-dpr1.25-s1": {
          "v138Size": "303x135",
          "kitSize": "303x135",
          "v138Sha256": "4ee4d076d52ffdfe513a1b242e75c2d30aa59596447eae575816d69cdcc67656",
          "kitSha256": "5e4d8ba0ad6c6ad47fd26f4246f6b8951f3c5177f26448326d837c3f14ecadf7",
          "changed": 774
        }
      }
    },
    {
      "id": "a444-amount-w1280-dpr1-5-s1",
      "ruling": "Analyst A444: A53(a) for the label and the detail, A59(b) for the amount (permanent)",
      "cause": "938 px in the label and the detail: v1.38's page rule for small text (html:3502) makes them 11 px, the component 12 px (A53(a)). 4 px at the amount's edge: v1.38's sample stands on a part of a pixel and the tool moves it by dx -0.328125 (A59(b)); the amount's box and values are equal. Same bytes in hosted runs 51600505506 and 51603234816.",
      "removalTrigger": "permanent",
      "state": "amount",
      "pixels": {
        "w1280-dpr1.5-s1": {
          "v138Size": "363x162",
          "kitSize": "363x162",
          "v138Sha256": "23d51637956bc4fd89836cb891b1d4c32c1734546131fbcd7392c35a384ba446",
          "kitSha256": "15d27045ddd8fe9010ee653f00c07e97ce8ccca6d041b7073101feb7232aa0e9",
          "changed": 942
        }
      }
    },
    {
      "id": "a444-amount-w1280-dpr2-s0-8",
      "ruling": "Analyst A444: A53(a) for the label and the detail, A59(b) for the amount (permanent)",
      "cause": "1483 px in the label and the detail: v1.38's page rule for small text (html:3502) makes them 11 px, the component 12 px (A53(a)). 3 px at the amount's edge: v1.38's sample stands on a part of a pixel and the tool moves it by dx 0.171875 (A59(b)); the amount's box and values are equal. Same bytes in hosted runs 51600505506 and 51603234816.",
      "removalTrigger": "permanent",
      "state": "amount",
      "pixels": {
        "w1280-dpr2-s0.8": {
          "v138Size": "484x188",
          "kitSize": "484x188",
          "v138Sha256": "8906ff069cbd305541fc7555496375e2b88d0845d9b138fc407b7c65a33d4260",
          "kitSha256": "ecb307f3f2fb33aff8332da916d76a5ffa9bebca40ec3a19329298e9a126a8ec",
          "changed": 1486
        }
      }
    },
    {
      "id": "a444-amount-w1280-dpr2-s1",
      "ruling": "Analyst A444: A53(a) for the label and the detail, A59(b) for the amount (permanent)",
      "cause": "1545 px in the label and the detail: v1.38's page rule for small text (html:3502) makes them 11 px, the component 12 px (A53(a)). 3 px at the amount's edge: v1.38's sample stands on a part of a pixel and the tool moves it by dx 0.171875 (A59(b)); the amount's box and values are equal. Same bytes in hosted runs 51600505506 and 51603234816.",
      "removalTrigger": "permanent",
      "state": "amount",
      "pixels": {
        "w1280-dpr2-s1": {
          "v138Size": "484x216",
          "kitSize": "484x216",
          "v138Sha256": "7c7d40c76c27ddb8ad1b9a703995b99a91a7577cc3ef1b5c56d217087a3b96a1",
          "kitSha256": "31ec80a71f02dd7aa125a5edeeaa21413acbf8b68da6472cb1eedeaf725f50a3",
          "changed": 1548
        }
      }
    },
    {
      "id": "a444-amount-w1024-dpr1-5-s1",
      "ruling": "Analyst A444: A53(a) for the label and the detail, A59(b) for the amount (permanent)",
      "cause": "938 px in the label and the detail: v1.38's page rule for small text (html:3502) makes them 11 px, the component 12 px (A53(a)). 4 px at the amount's edge: v1.38's sample stands on a part of a pixel and the tool moves it by dx -0.328125 (A59(b)); the amount's box and values are equal. Same bytes in hosted runs 51600505506 and 51603234816.",
      "removalTrigger": "permanent",
      "state": "amount",
      "pixels": {
        "w1024-dpr1.5-s1": {
          "v138Size": "360x162",
          "kitSize": "360x162",
          "v138Sha256": "0f1c01ec116938a195e936b48c3540319468d8397a50e0c6dae0aebfe4e7303d",
          "kitSha256": "e01e3c950b804320ae1b31e9730b9653112e1f958d6a341fbc15a6264578b9ff",
          "changed": 942
        }
      }
    },
    {
      "id": "a444-amount-w1024-dpr2-s0-8",
      "ruling": "Analyst A444: A53(a) for the label and the detail, A59(b) for the amount (permanent)",
      "cause": "1483 px in the label and the detail: v1.38's page rule for small text (html:3502) makes them 11 px, the component 12 px (A53(a)). 3 px at the amount's edge: v1.38's sample stands on a part of a pixel and the tool moves it by dx 0.171875 (A59(b)); the amount's box and values are equal. Same bytes in hosted runs 51600505506 and 51603234816.",
      "removalTrigger": "permanent",
      "state": "amount",
      "pixels": {
        "w1024-dpr2-s0.8": {
          "v138Size": "480x188",
          "kitSize": "480x188",
          "v138Sha256": "a70b0071238669061584d9bd209dd0999e8c085e477bd7f2b8fe8cba06405dfe",
          "kitSha256": "e547b846254b27214bab403c731dd8923da787abd3b3c92c8182df2af9ec2672",
          "changed": 1486
        }
      }
    },
    {
      "id": "a444-amount-w1024-dpr2-s1",
      "ruling": "Analyst A444: A53(a) for the label and the detail, A59(b) for the amount (permanent)",
      "cause": "1545 px in the label and the detail: v1.38's page rule for small text (html:3502) makes them 11 px, the component 12 px (A53(a)). 3 px at the amount's edge: v1.38's sample stands on a part of a pixel and the tool moves it by dx 0.171875 (A59(b)); the amount's box and values are equal. Same bytes in hosted runs 51600505506 and 51603234816.",
      "removalTrigger": "permanent",
      "state": "amount",
      "pixels": {
        "w1024-dpr2-s1": {
          "v138Size": "480x216",
          "kitSize": "480x216",
          "v138Sha256": "222d3031188a3d372e8fa193791177af1ef63aa62ee4f5879a6c43337322ff71",
          "kitSha256": "9457713cc0d598a0e5f9819bd7e7163f288f38bdd16acb7ca99da3507e90fd18",
          "changed": 1548
        }
      }
    },
    {
      "id": "a435-amount-label-font-size-s1-15",
      "ruling": "Analyst A53(a), A435 (permanent)",
      "cause": "A53(a): v1.38's page rule for small text (html:3502) sets the label and the detail to 11 px; the component's own size is 12 px (html:1573). Every box has the same height, and the amount itself is equal.",
      "removalTrigger": "permanent",
      "state": "amount",
      "scale": 1.15,
      "part": "label",
      "property": "font-size",
      "v138": "12.65px",
      "kit": "13.8px"
    },
    {
      "id": "a435-amount-detail-font-size-s1-15",
      "ruling": "Analyst A53(a), A435 (permanent)",
      "cause": "A53(a): v1.38's page rule for small text (html:3502) sets the label and the detail to 11 px; the component's own size is 12 px (html:1573). Every box has the same height, and the amount itself is equal.",
      "removalTrigger": "permanent",
      "state": "amount",
      "scale": 1.15,
      "part": "detail",
      "property": "font-size",
      "v138": "12.65px",
      "kit": "13.8px"
    },
    {
      "id": "a435-amount-label-font-size-s1-3",
      "ruling": "Analyst A53(a), A435 (permanent)",
      "cause": "A53(a): v1.38's page rule for small text (html:3502) sets the label and the detail to 11 px; the component's own size is 12 px (html:1573). Every box has the same height, and the amount itself is equal.",
      "removalTrigger": "permanent",
      "state": "amount",
      "scale": 1.3,
      "part": "label",
      "property": "font-size",
      "v138": "14.3px",
      "kit": "15.6px"
    },
    {
      "id": "a435-amount-detail-font-size-s1-3",
      "ruling": "Analyst A53(a), A435 (permanent)",
      "cause": "A53(a): v1.38's page rule for small text (html:3502) sets the label and the detail to 11 px; the component's own size is 12 px (html:1573). Every box has the same height, and the amount itself is equal.",
      "removalTrigger": "permanent",
      "state": "amount",
      "scale": 1.3,
      "part": "detail",
      "property": "font-size",
      "v138": "14.3px",
      "kit": "15.6px"
    },
    {
      "id": "a435-amount-pixels-s1-15-s1-3",
      "ruling": "Analyst A53(a), A435 (permanent)",
      "cause": "A53(a): v1.38's page rule for small text (html:3502) sets the label and the detail to 11 px; the component's own size is 12 px (html:1573). Every box has the same height, and the amount itself is equal. Same bytes in hosted runs 51684284423 and 51689660731.",
      "removalTrigger": "permanent",
      "state": "amount",
      "pixels": {
        "w1440-dpr1-s1.15": {
          "v138Size": "242x117",
          "kitSize": "242x117",
          "v138Sha256": "395e970ef6307e9d6bafbb45746656b2bdb9a8c15cf22affd0674a8574061ab2",
          "kitSha256": "8de784d34026001fbe61a15d0d5dc0c9459303b85391149c571d5598ed37b9eb",
          "changed": 655
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "242x127",
          "kitSize": "242x127",
          "v138Sha256": "5b9757efb382cfd2fc08c3956bde57288b45c1696e298be204f59ea9cc9c59be",
          "kitSha256": "3867f50ede4723cc1600508f92dafef9db7bdaa503644a4d6696544e2e2822ba",
          "changed": 767
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "363x176",
          "kitSize": "363x176",
          "v138Sha256": "b0ab93346d5e4fda8ee4cc76a6d1047078a8136ca0c9e52cfe8f0126ab6289fe",
          "kitSha256": "4b4a853823da1f0ff57a4b400d167ff552f03c881684ac18e94310528d2b527c",
          "changed": 1325
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "363x191",
          "kitSize": "363x191",
          "v138Sha256": "de2e4bd01ebfe7361c4ea165ce1f9df2f095d5af461d26237b591827ba1dfdfe",
          "kitSha256": "a14d07b8d12288cc5e8f307ab197afdc130e93ef34bec458a4b6969a289284b4",
          "changed": 1371
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "484x234",
          "kitSize": "484x234",
          "v138Sha256": "36d62601c95adf983d072dfd1171e9b425dacc8ade75bab8e4b7a6ce5880d382",
          "kitSha256": "cea0c1b44640565ac96628ca9da6426192a28e827be66fbc00022a06bddfc5bd",
          "changed": 1937
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "484x254",
          "kitSize": "484x254",
          "v138Sha256": "d3d9840fea45d9cf48082a7822e310e789c9f396beb77f094104c90ba1ec88fa",
          "kitSha256": "e6c4034185f23ef638d8b0e3002d10a9ae283d8fc0674634ff667127433dcc0e",
          "changed": 2276
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "242x117",
          "kitSize": "242x117",
          "v138Sha256": "395e970ef6307e9d6bafbb45746656b2bdb9a8c15cf22affd0674a8574061ab2",
          "kitSha256": "8de784d34026001fbe61a15d0d5dc0c9459303b85391149c571d5598ed37b9eb",
          "changed": 655
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "242x127",
          "kitSize": "242x127",
          "v138Sha256": "5b9757efb382cfd2fc08c3956bde57288b45c1696e298be204f59ea9cc9c59be",
          "kitSha256": "3867f50ede4723cc1600508f92dafef9db7bdaa503644a4d6696544e2e2822ba",
          "changed": 767
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "363x176",
          "kitSize": "363x176",
          "v138Sha256": "b0ab93346d5e4fda8ee4cc76a6d1047078a8136ca0c9e52cfe8f0126ab6289fe",
          "kitSha256": "4b4a853823da1f0ff57a4b400d167ff552f03c881684ac18e94310528d2b527c",
          "changed": 1325
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "363x191",
          "kitSize": "363x191",
          "v138Sha256": "de2e4bd01ebfe7361c4ea165ce1f9df2f095d5af461d26237b591827ba1dfdfe",
          "kitSha256": "a14d07b8d12288cc5e8f307ab197afdc130e93ef34bec458a4b6969a289284b4",
          "changed": 1371
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "484x234",
          "kitSize": "484x234",
          "v138Sha256": "36d62601c95adf983d072dfd1171e9b425dacc8ade75bab8e4b7a6ce5880d382",
          "kitSha256": "cea0c1b44640565ac96628ca9da6426192a28e827be66fbc00022a06bddfc5bd",
          "changed": 1937
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "484x254",
          "kitSize": "484x254",
          "v138Sha256": "d3d9840fea45d9cf48082a7822e310e789c9f396beb77f094104c90ba1ec88fa",
          "kitSha256": "e6c4034185f23ef638d8b0e3002d10a9ae283d8fc0674634ff667127433dcc0e",
          "changed": 2276
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "240x117",
          "kitSize": "240x117",
          "v138Sha256": "17bcc1347fa7896c4bdcbf7f0a066001fabe78a4b53361af6ebb94fc5ac2b0e0",
          "kitSha256": "5c93c28010f9f3852ab17cef131116ce29f6ba62510205a51b587c7f6d46baa7",
          "changed": 655
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "240x127",
          "kitSize": "240x127",
          "v138Sha256": "dcc5ac4358a42c0b8fe0f3b08a9b7e51fc1d6378b40eb6e1d7ddeda9e139be66",
          "kitSha256": "056c1487867a2ad24b90b32a3fd7837f79e9727b270284e985b026d1154563a9",
          "changed": 767
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "300x146",
          "kitSize": "300x146",
          "v138Sha256": "8a62d8b94e3dca58056057e3ef0fe870eacf0cce140676dec66d32c8b8cf7928",
          "kitSha256": "048fdc8a21b971d1770b2ba664609aeb0ac86c9f96c6cd727ef2f6e06959f8ab",
          "changed": 1024
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "300x159",
          "kitSize": "300x159",
          "v138Sha256": "4228a3cedf8260e86fd669e919c4cba4b43082495640ca50827ad222f6f703cd",
          "kitSha256": "4fa3aeb84dd2479f674bd34e40ce786209bd4ce51985044bd51d83f5af1ea9a0",
          "changed": 1072
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "360x176",
          "kitSize": "360x176",
          "v138Sha256": "c431aabe7fa9850f110048e9d114eebe12ac8da74b66d9cd352886af0167421b",
          "kitSha256": "ae0e14999addcf966558b39513a1d7585f0691123266ab224e775d4dc4df521f",
          "changed": 1325
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "360x191",
          "kitSize": "360x191",
          "v138Sha256": "71678410d5b595a21499dc17ef84d11f7d9ed0d35c342dade8cf3629c34b6d67",
          "kitSha256": "74bb55954c8087c2b83194b91c382214befe5c6775b4571ba92346873dee1236",
          "changed": 1371
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "480x234",
          "kitSize": "480x234",
          "v138Sha256": "a796e976b2b32d552ae53d39705ee2b83c35b4f0f596bcc562497c65d0142e42",
          "kitSha256": "ff6cd97886392f0df00d529b7afe00ba413af34437e731f1b96f052689fb8531",
          "changed": 1937
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "480x254",
          "kitSize": "480x254",
          "v138Sha256": "18eecdd917246acecf128befec96245029dc2f857bb02a4aae0c7584d0dc2959",
          "kitSha256": "f837e10cb03f8a81933d38ff1a302e3aa6576baf25a14664233e20a010ee8b38",
          "changed": 2276
        },
        "w412-dpr1-s1.15": {
          "v138Size": "183x108",
          "kitSize": "183x108",
          "v138Sha256": "2fb4e03f59ae8c2995a65a839b75cacee5e25e6bc3ca383edec4b5063567a506",
          "kitSha256": "6f5f41e49709ec8088cc5b05f8655363384dd6fb481e610857d1d968a61d3aeb",
          "changed": 655
        },
        "w412-dpr1-s1.3": {
          "v138Size": "183x115",
          "kitSize": "183x115",
          "v138Sha256": "007b4ab74c3f2f2a1cb940723e15f2441f4ecc531bfb15522e1316afc1ac27b7",
          "kitSha256": "12c14c24ecb39d140476bf7ed8093cf6ce4f4d42f9b091a2cd0c49422eff82b2",
          "changed": 767
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "229x135",
          "kitSize": "229x135",
          "v138Sha256": "184c9f4b2b10244b1d57c5d0d0a9229d5c43ba791a441a3f0616c334488bf1d8",
          "kitSha256": "bacecc7cc83c90f1f41dc841a10da2318ba7477eac4f7f36c06a044be65997f0",
          "changed": 982
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "229x144",
          "kitSize": "229x144",
          "v138Sha256": "68849128b9fc5b42e215689799ab3523e94e369c6a2d582f817853a44dd0160c",
          "kitSha256": "1aa184257dbf1ff2105ad55f91f7198274dfa9e702dfdf19a16257a8a2356e65",
          "changed": 1069
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "275x162",
          "kitSize": "275x162",
          "v138Sha256": "4d3e28e8f46bf26154814cb4183d980d760f71094768c698589bd5f4d2607db7",
          "kitSha256": "8d3c59b6d595fcf5a6204d3fd87250b171510867e81454432094d1dd106280bb",
          "changed": 1325
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "275x173",
          "kitSize": "275x173",
          "v138Sha256": "74d9291916d26e7c7a0b5df80428f1831a85bde63dc6bc4f3b7468a08b8cc8e2",
          "kitSha256": "c2aea5361f8b627ac42f320e0b18d313839d68ce634e80e5d38ca880d1425b6a",
          "changed": 1371
        },
        "w412-dpr2-s1.15": {
          "v138Size": "366x216",
          "kitSize": "366x216",
          "v138Sha256": "96fb1dd95aa947c6be6086e72d23e223ab0f25f3ce450d1253b3f545b63f51d8",
          "kitSha256": "6d3e8ed9434d67c32232f0e7679822303dcc270b0e30ff0410748222bb57e4ca",
          "changed": 1937
        },
        "w412-dpr2-s1.3": {
          "v138Size": "366x230",
          "kitSize": "366x230",
          "v138Sha256": "27da5c8fdc1351e7d21aa06cd835205ddf3f4f29bd6af9ad706bc5a6b873ecec",
          "kitSha256": "2b718824cd426ba45a61fa55e91f1f4e7fe68cff016d0eafb0cf66e229c23fdd",
          "changed": 2276
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "185x108",
          "kitSize": "185x108",
          "v138Sha256": "de9a2aa7cc2b69082ea5dbd4b4c4e8ff5e6759ee7957d8963bc42977aa42203f",
          "kitSha256": "3b8e25ba822f6fd304a7aee124927addd95afee547f29eed4eff73ab76ef330c",
          "changed": 655
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "185x115",
          "kitSize": "185x115",
          "v138Sha256": "b3c14852ba7be7b86e89df84420131aff80ae018cbc7b6f86a939a061e4b56b4",
          "kitSha256": "cbf217be951190fc93e99820bd8ca21bbf7462469297c0032d2d3520610f6619",
          "changed": 767
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "231x135",
          "kitSize": "231x135",
          "v138Sha256": "c46c014b8f8116be18b13d57f8f877f5b58d2ff4206e34fd1c0c942e889575b9",
          "kitSha256": "a22cfdfc717454f98db5519c36cffb9338a8ed52af346dac32c5d83ba9c9d231",
          "changed": 1024
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "231x144",
          "kitSize": "231x144",
          "v138Sha256": "c0e4c8d5dcd7c3dd6cfd6a08f022c216ead04c689223c2c5382ecb2abf680a52",
          "kitSha256": "1c36b2f87e2388bb63500e73dcad45e04a59cc05364c1a60db004743fc679ab1",
          "changed": 1069
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "278x162",
          "kitSize": "278x162",
          "v138Sha256": "1e7853036f3555cf9eaef0127a2a69b9710060c8b40306e1f999cafe75e87707",
          "kitSha256": "25aab25a1e4327a3a86d4f826ad5c64660d9dda7eeb2a2e8165c41d57b134b5b",
          "changed": 1249
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "278x173",
          "kitSize": "278x173",
          "v138Sha256": "b59f60650affe4c74b23f4b3d8cad5e203978d4002ccb869e74f9827d4a37a8c",
          "kitSha256": "16b349880b7fa742794914bc28694a811313ee5778228a857e31649acb85ea5d",
          "changed": 1371
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "370x216",
          "kitSize": "370x216",
          "v138Sha256": "783bad0fc574cf45ca1c6c29620153349f3c987abac4e3e0ef73a13ea648e13b",
          "kitSha256": "e20662bf60c6365f9cb01c7a95ba493049569dde5e8d6881a00fd239facb73c0",
          "changed": 1937
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "370x230",
          "kitSize": "370x230",
          "v138Sha256": "c5728a96665518d08b9a8a7e3ca446f38c3a7b415fde8c15903076d7aae49272",
          "kitSha256": "a6e7b4572c73141b6108e23b9027af76df7a63c64cd51418fc5f4a58c2346024",
          "changed": 2276
        }
      }
    },
    {
      "id": "a444-amount-w1440-dpr1-25-s1-15",
      "ruling": "Analyst A444, A526: A53(a) for the label and the detail, A59(b) for the amount (permanent)",
      "cause": "916 px in the label and the detail: v1.38's page rule for small text (html:3502) makes them 11 px, the component 12 px (A53(a)). 3 px at the amount's edge: v1.38's sample stands on a part of a pixel and the tool moves it by dx -0.328125 (A59(b)); the amount's box and values are equal. Same bytes in hosted runs 51684284423 and 51689660731.",
      "removalTrigger": "permanent",
      "state": "amount",
      "pixels": {
        "w1440-dpr1.25-s1.15": {
          "v138Size": "303x146",
          "kitSize": "303x146",
          "v138Sha256": "a5b8ba3e9f6334dcd08e13967db5fe4fe3b38dc93095b948a1dbcc7e2ca90084",
          "kitSha256": "9c228519cc3795a52918d94d684687e00f8275f995e5489f2dab562aa13b7575",
          "changed": 919
        }
      }
    },
    {
      "id": "a444-amount-w1440-dpr1-25-s1-3",
      "ruling": "Analyst A444, A526: A53(a) for the label and the detail, A59(b) for the amount (permanent)",
      "cause": "1069 px in the label and the detail: v1.38's page rule for small text (html:3502) makes them 11 px, the component 12 px (A53(a)). 3 px at the amount's edge: v1.38's sample stands on a part of a pixel and the tool moves it by dx -0.328125 (A59(b)); the amount's box and values are equal. Same bytes in hosted runs 51684284423 and 51689660731.",
      "removalTrigger": "permanent",
      "state": "amount",
      "pixels": {
        "w1440-dpr1.25-s1.3": {
          "v138Size": "303x159",
          "kitSize": "303x159",
          "v138Sha256": "25e49bd0d031dc6548ee5375f2a8d2bc9fea38d811408baaaf1c2831547b81e7",
          "kitSha256": "40e64e5f4c301f2abd11837dd1c758a97bb752fe600a3773802a01787f31c4f6",
          "changed": 1072
        }
      }
    },
    {
      "id": "a444-amount-w1280-dpr1-25-s1-15",
      "ruling": "Analyst A444, A526: A53(a) for the label and the detail, A59(b) for the amount (permanent)",
      "cause": "916 px in the label and the detail: v1.38's page rule for small text (html:3502) makes them 11 px, the component 12 px (A53(a)). 3 px at the amount's edge: v1.38's sample stands on a part of a pixel and the tool moves it by dx -0.328125 (A59(b)); the amount's box and values are equal. Same bytes in hosted runs 51684284423 and 51689660731.",
      "removalTrigger": "permanent",
      "state": "amount",
      "pixels": {
        "w1280-dpr1.25-s1.15": {
          "v138Size": "303x146",
          "kitSize": "303x146",
          "v138Sha256": "a5b8ba3e9f6334dcd08e13967db5fe4fe3b38dc93095b948a1dbcc7e2ca90084",
          "kitSha256": "9c228519cc3795a52918d94d684687e00f8275f995e5489f2dab562aa13b7575",
          "changed": 919
        }
      }
    },
    {
      "id": "a444-amount-w1280-dpr1-25-s1-3",
      "ruling": "Analyst A444, A526: A53(a) for the label and the detail, A59(b) for the amount (permanent)",
      "cause": "1069 px in the label and the detail: v1.38's page rule for small text (html:3502) makes them 11 px, the component 12 px (A53(a)). 3 px at the amount's edge: v1.38's sample stands on a part of a pixel and the tool moves it by dx -0.328125 (A59(b)); the amount's box and values are equal. Same bytes in hosted runs 51684284423 and 51689660731.",
      "removalTrigger": "permanent",
      "state": "amount",
      "pixels": {
        "w1280-dpr1.25-s1.3": {
          "v138Size": "303x159",
          "kitSize": "303x159",
          "v138Sha256": "25e49bd0d031dc6548ee5375f2a8d2bc9fea38d811408baaaf1c2831547b81e7",
          "kitSha256": "40e64e5f4c301f2abd11837dd1c758a97bb752fe600a3773802a01787f31c4f6",
          "changed": 1072
        }
      }
    }
  ],
};
