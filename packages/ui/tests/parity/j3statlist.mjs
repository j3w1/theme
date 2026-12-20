// J3StatList against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 5 draws Grouped figures, Loading, and Empty in the page's States card (#states).
// - Loading and Empty match v1.38 at 0 changed px on 229/240 captures (including D-073 color.v5.data-rule empty hairline).
//   The remaining 11 equal-value/rect dpr=1.25 captures (including w1024-dpr1.25 right-border crop rounding at x=460..462,
//   294 px = 0.648%, frozen skeleton sweep with identical SHA-256 across all 5 scales) are A48 raster-only with no per-capture pins (#267).
// - Grouped figures carries Analyst A53 permanent allowances below for A23.1 (+8 px h2 padding-bottom, html:3135 vs :3140)
//   and A42 (row 3 77% outflow decimal contrast from J3Money). 349/360 pass before #267 (11 A48 raster-only).
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-stat-list`;
const kit = "#parity-stat-list";

const TREASURY_ITEMS = [
  { label: "Available cash", amount: 84240.5, currency: "USD", kind: "balance", code: true, group: "liquidity" },
  { label: "Pending inbound", amount: 12950, currency: "USD", kind: "in", signed: true, group: "liquidity" },
  { label: "Pending outbound", amount: 10000, currency: "USD", kind: "out", signed: true, group: "liquidity" },
  { label: "Weighted FX cost", value: "7.2410 CNY/USD", group: "fx" },
  { label: "30-day desk fees", amount: 318.5, currency: "USD", kind: "fee", group: "fx" },
  { label: "Open reconciliations", value: "2 awaiting · 1 partial", tone: "warn", group: "ops" },
];

export default {
  id: "j3statlist",
  route: "/components/j3statlist/",
  v138: { hash: "j3statlist" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3StatList",
    props: { id: "parity-stat-list" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    grouped: {
      inventory: "Grouped figures",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { title: "Treasury snapshot", items: TREASURY_ITEMS },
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
      props: { items: [] },
    },
  },
  allow: [
    {
      "id": "a53-grouped-height-s0-8",
      "ruling": "Analyst A53 (permanent, A23.1 + A42): v1.38 <article class=j3-prose> adds 8 px h2 padding-bottom (html:3135 vs :3140) and row 3 carries A42 77% outflow decimal contrast from J3Money",
      "cause": "v1.38 <article class=j3-prose> adds 8 px h2 padding-bottom (html:3135 vs :3140, A23.1) and row 3 uses A42 77% outflow decimal contrast from J3Money.",
      "removalTrigger": "permanent",
      "state": "grouped",
      "part": "root",
      "property": "height",
      "v138": 240.328125,
      "kit": 233.609375,
      "scale": 0.8
    },
    {
      "id": "a53-grouped-height-s1",
      "ruling": "Analyst A53 (permanent, A23.1 + A42): v1.38 <article class=j3-prose> adds 8 px h2 padding-bottom (html:3135 vs :3140) and row 3 carries A42 77% outflow decimal contrast from J3Money",
      "cause": "v1.38 <article class=j3-prose> adds 8 px h2 padding-bottom (html:3135 vs :3140, A23.1) and row 3 uses A42 77% outflow decimal contrast from J3Money.",
      "removalTrigger": "permanent",
      "state": "grouped",
      "part": "root",
      "property": "height",
      "v138": 265.390625,
      "kit": 257.390625,
      "scale": 1
    },
    {
      "id": "a53-grouped-height-s1-15",
      "ruling": "Analyst A53 (permanent, A23.1 + A42): v1.38 <article class=j3-prose> adds 8 px h2 padding-bottom (html:3135 vs :3140) and row 3 carries A42 77% outflow decimal contrast from J3Money",
      "cause": "v1.38 <article class=j3-prose> adds 8 px h2 padding-bottom (html:3135 vs :3140, A23.1) and row 3 uses A42 77% outflow decimal contrast from J3Money.",
      "removalTrigger": "permanent",
      "state": "grouped",
      "part": "root",
      "property": "height",
      "v138": 319.9375,
      "kit": 311.9375,
      "scale": 1.15
    },
    {
      "id": "a53-grouped-height-s1-3",
      "ruling": "Analyst A53 (permanent, A23.1 + A42): v1.38 <article class=j3-prose> adds 8 px h2 padding-bottom (html:3135 vs :3140) and row 3 carries A42 77% outflow decimal contrast from J3Money",
      "cause": "v1.38 <article class=j3-prose> adds 8 px h2 padding-bottom (html:3135 vs :3140, A23.1) and row 3 uses A42 77% outflow decimal contrast from J3Money.",
      "removalTrigger": "permanent",
      "state": "grouped",
      "part": "root",
      "property": "height",
      "v138": 341.4375,
      "kit": 333.4375,
      "scale": 1.3
    },
    {
      "id": "a53-grouped-height-s2",
      "ruling": "Analyst A53 (permanent, A23.1 + A42): v1.38 <article class=j3-prose> adds 8 px h2 padding-bottom (html:3135 vs :3140) and row 3 carries A42 77% outflow decimal contrast from J3Money",
      "cause": "v1.38 <article class=j3-prose> adds 8 px h2 padding-bottom (html:3135 vs :3140, A23.1) and row 3 uses A42 77% outflow decimal contrast from J3Money.",
      "removalTrigger": "permanent",
      "state": "grouped",
      "part": "root",
      "property": "height",
      "v138": 691.59375,
      "kit": 675.59375,
      "scale": 2
    },
    {
      "id": "a53-grouped-height-w412-s1-15",
      "ruling": "Analyst A53 (permanent, A23.1 + A42): v1.38 <article class=j3-prose> adds 8 px h2 padding-bottom (html:3135 vs :3140) and row 3 carries A42 77% outflow decimal contrast from J3Money",
      "cause": "v1.38 <article class=j3-prose> adds 8 px h2 padding-bottom (html:3135 vs :3140, A23.1) and row 3 uses A42 77% outflow decimal contrast from J3Money.",
      "removalTrigger": "permanent",
      "state": "grouped",
      "part": "root",
      "property": "height",
      "v138": 287.234375,
      "kit": 279.234375,
      "width": 412,
      "scale": 1.15
    },
    {
      "id": "a53-grouped-pixels",
      "ruling": "Analyst A53 (permanent, A23.1 + A42): v1.38 <article class=j3-prose> adds 8 px h2 padding-bottom (html:3135 vs :3140) and row 3 carries A42 77% outflow decimal contrast from J3Money",
      "cause": "v1.38 <article class=j3-prose> adds 8 px h2 padding-bottom (html:3135 vs :3140, A23.1) and row 3 uses A42 77% outflow decimal contrast from J3Money.",
      "removalTrigger": "permanent",
      "state": "grouped",
      "pixels": {
        "w1440-dpr1-s0.8": {
          "v138Size": "380x248",
          "kitSize": "380x241",
          "v138Sha256": "755f4640c1388ddc290d22a478b4dfba72fc124a8db56a9a29c801f1d24b5c1f",
          "kitSha256": "d6091d94f8a0e01daf9e8ccfb97a42112b62f358e20074e5381ed6e3eb69b096",
          "changed": 14167
        },
        "w1440-dpr1-s1": {
          "v138Size": "380x273",
          "kitSize": "380x265",
          "v138Sha256": "a91dbef7ffd3b31e5f84c0c7713b43cc482811b318750f8d29395a6015850e72",
          "kitSha256": "f31fafd09b6d5d2e0081f8c93c1b81559eab3919e1c09a1c14b6d4ee5688963e",
          "changed": 16669
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "380x327",
          "kitSize": "380x319",
          "v138Sha256": "86de97911da8a1387dd0fd99855ab7e5f4a9544d15732f79585d6d9166a2b922",
          "kitSha256": "49ea19c67e4a45085659628fa1c51424d59f1ea759d088c4391d3937dc61a5b9",
          "changed": 19328
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "380x349",
          "kitSize": "380x341",
          "v138Sha256": "962d432bf1d8d1ad8bd190d14ec97c9428cb29f2213543621d50603739abc5e8",
          "kitSha256": "f5686b90f7ae2cc9b5f2f096fa0031e4ffa36ba7aadefd690aa132a25a81a4bd",
          "changed": 21179
        },
        "w1440-dpr1-s2": {
          "v138Size": "380x699",
          "kitSize": "380x683",
          "v138Sha256": "4b78a3c6fbef5a6f7c9448a4c52472f1aaaff52defe6a90f2608a32b86cf84ff",
          "kitSha256": "a4f28e14045c8e1f8fd0c8653d622b3d9ea28a2575a1818a7b535ddc5106a997",
          "changed": 43685
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "475x310",
          "kitSize": "475x301",
          "v138Sha256": "4e495389a64ded47dcb5defb8acf56c29862338da25dd3398dfb37605f8eeb85",
          "kitSha256": "f6db40f1d7f654cfa3397eaac31c3b49a4b36474f11f28ac145a6cadd0bcb659",
          "changed": 22865
        },
        "w1440-dpr1.25-s1": {
          "v138Size": "475x341",
          "kitSize": "475x331",
          "v138Sha256": "fda5e9a17c784f3ff0c78ca369745fa0dc9336cc952100ff7c10ba4c9c67f2f0",
          "kitSha256": "938dd3b1b40dbfdf98cda285abc301bcf1df6db56076e1c4e591bcf163ab4604",
          "changed": 27191
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "475x409",
          "kitSize": "475x399",
          "v138Sha256": "95f6dcd61c62909efdcbf429c0a807bb527d6f5bedf4dc9e47b71f5221e5ad83",
          "kitSha256": "a46b2883fe45956e61f630cfe3eec5dae7272b957813477dea622a2d7728978b",
          "changed": 30549
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "475x436",
          "kitSize": "475x426",
          "v138Sha256": "7a9ae23a8c572c65c81074825f8a08ffe3065bdd449b0f4d5de9a88cbb25d546",
          "kitSha256": "3d676c2a5ab3ef876197c4f698c0d8f7bdbfc17843912339f95fceb1c8ac0013",
          "changed": 33741
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "475x874",
          "kitSize": "475x854",
          "v138Sha256": "1d4397d2d8ded75e9e93ffede00bd8d81a679be65c9eca21a538862090a07df9",
          "kitSha256": "246826ca34039a16c392a2b335ae5aacd88859d38585b341f98f93a0f6d620ef",
          "changed": 67659
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "570x372",
          "kitSize": "570x362",
          "v138Sha256": "25d5f588a594cb84fe5c66bce50fbc5bef78ffe36555971a41926ad697d169d9",
          "kitSha256": "629600eb9b828ed6eefa750b1a29b62cd8dc842676e5a702c56e840ee6161c77",
          "changed": 29011
        },
        "w1440-dpr1.5-s1": {
          "v138Size": "570x410",
          "kitSize": "570x398",
          "v138Sha256": "5dffad3e62a8b55a9ae36a2ebcc20e851493d4ba4e1d2dd20fad6e7a871dc76b",
          "kitSha256": "839e047ffb26ae53ee2c22fa01bd0b9d73333fe8d09a83534cc0357b68451d1b",
          "changed": 35857
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "570x491",
          "kitSize": "570x479",
          "v138Sha256": "ca195c2284fe469d9320d1d2866c1e69388c91d2cfecd0b1b006f0888a86634c",
          "kitSha256": "0c6a6e778ef9642e207f443f8b769e37d8d25a580711eeb7f86257cdaa63e922",
          "changed": 40876
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "570x524",
          "kitSize": "570x512",
          "v138Sha256": "8ce127912ffdfc5221bf68735d7c9b88cd96b829dc318953f16267a10e7f5f70",
          "kitSha256": "20e5dec2a14ebc0a9616b7fbc89cebf0adfd7078095f76449fe4f38e8e6d499b",
          "changed": 44670
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "570x1049",
          "kitSize": "570x1025",
          "v138Sha256": "905eef7fbba2e2411f10e99222c50078652f44a09251b6b8c17e04f3297cb5d6",
          "kitSha256": "4bc8d33067ac3f9dcfcf2977423016a1c2bd5499d7b5e304f88b30aa5bf64d99",
          "changed": 92159
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "760x496",
          "kitSize": "760x482",
          "v138Sha256": "a6337627c3c4b93492b75c7d70a9916a5fac5d2bacc77914c09a4995bd51a804",
          "kitSha256": "7437e3eb697a7f0bf6854c88138a89ddb1defe82199a2425d54339c227b96b02",
          "changed": 46058
        },
        "w1440-dpr2-s1": {
          "v138Size": "760x546",
          "kitSize": "760x530",
          "v138Sha256": "724d5df86a8b454e04a0083510e8f487e6e4a0f4e7fc73ed42762689e2308adf",
          "kitSha256": "52e26ebf64704dc8cdd25328b58a6f0f01ac550568cff485706f36a1cfdde8de",
          "changed": 56013
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "760x654",
          "kitSize": "760x638",
          "v138Sha256": "29f63b578e9e8f6fb85314b97d6d9f7f70720d068c88b0d21d5b16c6e2515c81",
          "kitSha256": "63d4715b46b696851d735cf2b6f42fa7155d3f2b6660d3d1081ff80ce47ea951",
          "changed": 65160
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "760x698",
          "kitSize": "760x682",
          "v138Sha256": "f92a542d0ea038f19e0b31d177d146a13e500ceba34db8a1c1c944d0ceb94a54",
          "kitSha256": "1ee4670fa5b68644d933f2bafcf825d2481aa283b6e29ae6fc883a51f36da055",
          "changed": 71576
        },
        "w1440-dpr2-s2": {
          "v138Size": "760x1398",
          "kitSize": "760x1366",
          "v138Sha256": "891b254687552905929c2c73e41c76f0325d215909d540fe10a7507542b28ebb",
          "kitSha256": "4577088a433e36454dea71e222abaec834e7df0af4a71b0c7071e9562710c98f",
          "changed": 151390
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "380x248",
          "kitSize": "380x241",
          "v138Sha256": "755f4640c1388ddc290d22a478b4dfba72fc124a8db56a9a29c801f1d24b5c1f",
          "kitSha256": "d6091d94f8a0e01daf9e8ccfb97a42112b62f358e20074e5381ed6e3eb69b096",
          "changed": 14167
        },
        "w1280-dpr1-s1": {
          "v138Size": "380x273",
          "kitSize": "380x265",
          "v138Sha256": "a91dbef7ffd3b31e5f84c0c7713b43cc482811b318750f8d29395a6015850e72",
          "kitSha256": "f31fafd09b6d5d2e0081f8c93c1b81559eab3919e1c09a1c14b6d4ee5688963e",
          "changed": 16669
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "380x327",
          "kitSize": "380x319",
          "v138Sha256": "86de97911da8a1387dd0fd99855ab7e5f4a9544d15732f79585d6d9166a2b922",
          "kitSha256": "49ea19c67e4a45085659628fa1c51424d59f1ea759d088c4391d3937dc61a5b9",
          "changed": 19328
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "380x349",
          "kitSize": "380x341",
          "v138Sha256": "962d432bf1d8d1ad8bd190d14ec97c9428cb29f2213543621d50603739abc5e8",
          "kitSha256": "f5686b90f7ae2cc9b5f2f096fa0031e4ffa36ba7aadefd690aa132a25a81a4bd",
          "changed": 21179
        },
        "w1280-dpr1-s2": {
          "v138Size": "380x699",
          "kitSize": "380x683",
          "v138Sha256": "4b78a3c6fbef5a6f7c9448a4c52472f1aaaff52defe6a90f2608a32b86cf84ff",
          "kitSha256": "a4f28e14045c8e1f8fd0c8653d622b3d9ea28a2575a1818a7b535ddc5106a997",
          "changed": 43685
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "475x310",
          "kitSize": "475x301",
          "v138Sha256": "4e495389a64ded47dcb5defb8acf56c29862338da25dd3398dfb37605f8eeb85",
          "kitSha256": "f6db40f1d7f654cfa3397eaac31c3b49a4b36474f11f28ac145a6cadd0bcb659",
          "changed": 22865
        },
        "w1280-dpr1.25-s1": {
          "v138Size": "475x341",
          "kitSize": "475x331",
          "v138Sha256": "fda5e9a17c784f3ff0c78ca369745fa0dc9336cc952100ff7c10ba4c9c67f2f0",
          "kitSha256": "938dd3b1b40dbfdf98cda285abc301bcf1df6db56076e1c4e591bcf163ab4604",
          "changed": 27191
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "475x409",
          "kitSize": "475x399",
          "v138Sha256": "95f6dcd61c62909efdcbf429c0a807bb527d6f5bedf4dc9e47b71f5221e5ad83",
          "kitSha256": "a46b2883fe45956e61f630cfe3eec5dae7272b957813477dea622a2d7728978b",
          "changed": 30549
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "475x436",
          "kitSize": "475x426",
          "v138Sha256": "7a9ae23a8c572c65c81074825f8a08ffe3065bdd449b0f4d5de9a88cbb25d546",
          "kitSha256": "3d676c2a5ab3ef876197c4f698c0d8f7bdbfc17843912339f95fceb1c8ac0013",
          "changed": 33741
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "475x874",
          "kitSize": "475x854",
          "v138Sha256": "1d4397d2d8ded75e9e93ffede00bd8d81a679be65c9eca21a538862090a07df9",
          "kitSha256": "246826ca34039a16c392a2b335ae5aacd88859d38585b341f98f93a0f6d620ef",
          "changed": 67659
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "570x372",
          "kitSize": "570x362",
          "v138Sha256": "25d5f588a594cb84fe5c66bce50fbc5bef78ffe36555971a41926ad697d169d9",
          "kitSha256": "629600eb9b828ed6eefa750b1a29b62cd8dc842676e5a702c56e840ee6161c77",
          "changed": 29011
        },
        "w1280-dpr1.5-s1": {
          "v138Size": "570x410",
          "kitSize": "570x398",
          "v138Sha256": "5dffad3e62a8b55a9ae36a2ebcc20e851493d4ba4e1d2dd20fad6e7a871dc76b",
          "kitSha256": "839e047ffb26ae53ee2c22fa01bd0b9d73333fe8d09a83534cc0357b68451d1b",
          "changed": 35857
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "570x491",
          "kitSize": "570x479",
          "v138Sha256": "ca195c2284fe469d9320d1d2866c1e69388c91d2cfecd0b1b006f0888a86634c",
          "kitSha256": "0c6a6e778ef9642e207f443f8b769e37d8d25a580711eeb7f86257cdaa63e922",
          "changed": 40876
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "570x524",
          "kitSize": "570x512",
          "v138Sha256": "8ce127912ffdfc5221bf68735d7c9b88cd96b829dc318953f16267a10e7f5f70",
          "kitSha256": "20e5dec2a14ebc0a9616b7fbc89cebf0adfd7078095f76449fe4f38e8e6d499b",
          "changed": 44670
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "570x1049",
          "kitSize": "570x1025",
          "v138Sha256": "905eef7fbba2e2411f10e99222c50078652f44a09251b6b8c17e04f3297cb5d6",
          "kitSha256": "4bc8d33067ac3f9dcfcf2977423016a1c2bd5499d7b5e304f88b30aa5bf64d99",
          "changed": 92159
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "760x496",
          "kitSize": "760x482",
          "v138Sha256": "a6337627c3c4b93492b75c7d70a9916a5fac5d2bacc77914c09a4995bd51a804",
          "kitSha256": "7437e3eb697a7f0bf6854c88138a89ddb1defe82199a2425d54339c227b96b02",
          "changed": 46058
        },
        "w1280-dpr2-s1": {
          "v138Size": "760x546",
          "kitSize": "760x530",
          "v138Sha256": "724d5df86a8b454e04a0083510e8f487e6e4a0f4e7fc73ed42762689e2308adf",
          "kitSha256": "52e26ebf64704dc8cdd25328b58a6f0f01ac550568cff485706f36a1cfdde8de",
          "changed": 56013
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "760x654",
          "kitSize": "760x638",
          "v138Sha256": "29f63b578e9e8f6fb85314b97d6d9f7f70720d068c88b0d21d5b16c6e2515c81",
          "kitSha256": "63d4715b46b696851d735cf2b6f42fa7155d3f2b6660d3d1081ff80ce47ea951",
          "changed": 65160
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "760x698",
          "kitSize": "760x682",
          "v138Sha256": "f92a542d0ea038f19e0b31d177d146a13e500ceba34db8a1c1c944d0ceb94a54",
          "kitSha256": "1ee4670fa5b68644d933f2bafcf825d2481aa283b6e29ae6fc883a51f36da055",
          "changed": 71576
        },
        "w1280-dpr2-s2": {
          "v138Size": "760x1398",
          "kitSize": "760x1366",
          "v138Sha256": "891b254687552905929c2c73e41c76f0325d215909d540fe10a7507542b28ebb",
          "kitSha256": "4577088a433e36454dea71e222abaec834e7df0af4a71b0c7071e9562710c98f",
          "changed": 151390
        },
        "w1024-dpr1-s0.8": {
          "v138Size": "370x248",
          "kitSize": "370x241",
          "v138Sha256": "61d42a4f8815a04cdc9719a9b4afbd2708eb017f8db81df59ab597fe121835ae",
          "kitSha256": "59fe7ad999906be61f729c7895a94082f0c90e0e5d885cd3b1ddddb59d5c15e7",
          "changed": 14027
        },
        "w1024-dpr1-s1": {
          "v138Size": "370x273",
          "kitSize": "370x265",
          "v138Sha256": "f6aeb26b34d042113c4219ccc1e89887383cebd473feb266c4048612fbbe532c",
          "kitSha256": "79eac98e695540927772b245006280510b5ebc57b4e33df2b54a575c12460f2d",
          "changed": 16519
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "370x327",
          "kitSize": "370x319",
          "v138Sha256": "b90c0bff08eef61dc7a9c4d2323e38f7fbfbf0183773fad60ea0530ca8104425",
          "kitSha256": "0fd892b6e9336fa4cf4758c16e62b2710dedf9b2bf4ae89d5364fb959695b3d4",
          "changed": 19178
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "370x349",
          "kitSize": "370x341",
          "v138Sha256": "38526d6634317eac4d38b9c61257a171c7c863da95003b5b8ba43993c7d2ba90",
          "kitSha256": "3645b7c0ff84c3ca8b85abc3da2bca63b41a4a97f469875aba89992f71f81e1c",
          "changed": 21029
        },
        "w1024-dpr1-s2": {
          "v138Size": "370x699",
          "kitSize": "370x683",
          "v138Sha256": "f465a4d8887fd6418d62ff5284ad6258b165f56087680246a92cc8d308ba0a06",
          "kitSha256": "b1780ee1afdae407409b14f9d6034781b28d6834abe08ae08b612d419adf06af",
          "changed": 43455
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "463x310",
          "kitSize": "463x301",
          "v138Sha256": "fa9730401c67461aec5db1836201079388b996cfb881ad23779d2de36b2c1ae3",
          "kitSha256": "f52edc8a281ebd52a9a62ab5981b9a6e951e6b9b2b046cbdcacf9536148bc5eb",
          "changed": 22593
        },
        "w1024-dpr1.25-s1": {
          "v138Size": "463x341",
          "kitSize": "463x331",
          "v138Sha256": "0571e82d37ca93dd8be21132b4b1db5b83fdf48f022b29aef552d8f6e6ceba0a",
          "kitSha256": "efc884450710c0a71a4a19b90f4f06406012743a54ff4053383cf65e5aec8541",
          "changed": 26932
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "463x409",
          "kitSize": "463x399",
          "v138Sha256": "ce18fd35f83e2451788699545630ab3bf684d13d2f54c8ca350c56341a492fe7",
          "kitSha256": "fb81ccf5a8748f9dfaa9100ef9fa11afa246f50427de17d3f7d63d6fc74b5cf2",
          "changed": 30263
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "463x436",
          "kitSize": "463x426",
          "v138Sha256": "eb9eaf87b3ca2a2e8f75ee2ff14cbfcbe505d4ac9d00535c2b569decd7ddce5a",
          "kitSha256": "57838b2a317dceb68c3fd71684ca08dd5ac2a14a12fbcdcf9785d97ef70a0d81",
          "changed": 33462
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "463x874",
          "kitSize": "463x854",
          "v138Sha256": "687813301be33e91e429f65bb1df2d688432983298ec8b66f530dde223679103",
          "kitSha256": "668af49f3f69bda031ea8a40ed7155964893ea7b4ea6f20bdd8bae033c22c430",
          "changed": 67251
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "555x372",
          "kitSize": "555x362",
          "v138Sha256": "ad4c1312404281728fb85a11070338e6d06eaf2a944812195f1dd02cc3234aab",
          "kitSha256": "fb58f57c2ea61cc2b4f3b4a1871060885857c167bc9570ba0a144ccb34526d72",
          "changed": 28651
        },
        "w1024-dpr1.5-s1": {
          "v138Size": "555x410",
          "kitSize": "555x398",
          "v138Sha256": "c39bbc3140b350159f9e581fea6382511b7d62d06d72cc6903a627713b5f5644",
          "kitSha256": "44673a5038fa4022bfd3373e0e00630eaa0607af9219f4e707a44d937997e302",
          "changed": 35467
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "555x491",
          "kitSize": "555x479",
          "v138Sha256": "c01007ede8458b32ed4e8dbfcc6578587f0be69ea929ed0bc891131f19f65252",
          "kitSha256": "f9cc1ebfad43888285c5e6d154cb9c661617e5e6912d7b6dfdc0ac5fbc343b75",
          "changed": 40486
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "555x524",
          "kitSize": "555x512",
          "v138Sha256": "a201acfcb08a8adbfbf5cc604821c0ee925417c6a421cfeed28233a31c7238f2",
          "kitSha256": "486d2624b987f7b78d182a84bbeacf95ba4e60dc5b603f9043f1a4f008035252",
          "changed": 44280
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "555x1049",
          "kitSize": "555x1025",
          "v138Sha256": "0763e89d31c65faf87bf487ec3e85af3447e0d08b7038ab7b898aaa21badae2c",
          "kitSha256": "51bfc219898abde889fbf78bafef380ae3e4bc2df576fe576b36ca6639542d99",
          "changed": 91589
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "740x496",
          "kitSize": "740x482",
          "v138Sha256": "e3242270c63b6e0cd436ac9b0578bcbb265cf6f7d8d70855b76903077444395a",
          "kitSha256": "d73275a894c73590b708da3d4c4b487006ebb496933ce4c5546983fcec274797",
          "changed": 45538
        },
        "w1024-dpr2-s1": {
          "v138Size": "740x546",
          "kitSize": "740x530",
          "v138Sha256": "4b00839fd16eb51a82c51d5c0f04df24e42878be3b514cd9d9da6765d3d2934e",
          "kitSha256": "80e8f9c6f9b544edba466cb8d55905ceea6f50c1a82654f0fcc7b24b64d14598",
          "changed": 55453
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "740x654",
          "kitSize": "740x638",
          "v138Sha256": "eabcefb7de4ee6e4409337cd91ff4644066fb7e7a262fe990ff1a57cfa8e68b9",
          "kitSha256": "fd9ed95e305025153a50da7fb56541df82e4f220261fcbb31608818da643730e",
          "changed": 64600
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "740x698",
          "kitSize": "740x682",
          "v138Sha256": "a19621de2e1de70e08362618193e93cd59a074352b738d9e290f26ff709eb0c5",
          "kitSha256": "84833d2413430409454e3086c534e7b8d0bdf6c1af2c7e2adbe721285e70829e",
          "changed": 71016
        },
        "w1024-dpr2-s2": {
          "v138Size": "740x1398",
          "kitSize": "740x1366",
          "v138Sha256": "0e9a13d09b9c3600fe18ad4a32389dc854cec77fb9841419d3ccc6941368c51e",
          "kitSha256": "08798d2af3517e0ae870978675d88ab0076f9adaa6e20a794fc97527cbb4b63c",
          "changed": 150510
        },
        "w412-dpr1-s0.8": {
          "v138Size": "392x248",
          "kitSize": "392x241",
          "v138Sha256": "fef2f4b34f6b5a5b47d1a93f41d4936d84003b2a0ded9beeb389b9e8e92c19fb",
          "kitSha256": "92ed5433f3988e2fdc9eacd88f95ca548abe92c6eaf93f7561a8307b2bf1c096",
          "changed": 14335
        },
        "w412-dpr1-s1": {
          "v138Size": "392x273",
          "kitSize": "392x265",
          "v138Sha256": "65352bae053a75aea811373a0cc6ca90b6890d8f9e5235792a7cc0ed8b139b0d",
          "kitSha256": "fc75a8c8c08be27a83572c49a7d1d0a55d0b6481c72f4fc3b10db75d79528f4a",
          "changed": 16849
        },
        "w412-dpr1-s1.15": {
          "v138Size": "392x295",
          "kitSize": "392x287",
          "v138Sha256": "e624a9abc013799b86b6fd37b206d6275c296b2e2487159cbfee224b073f4b3d",
          "kitSha256": "cd8fdd4a38ce1380923dc47e3698c38ffb6d8e656113f8b89d3018c8ef4f814b",
          "changed": 19510
        },
        "w412-dpr1-s1.3": {
          "v138Size": "392x349",
          "kitSize": "392x341",
          "v138Sha256": "2579884f1a9a9c13dd76fed1e7056c4e61adf6f4b06293ef69d6d26b55eea5cb",
          "kitSha256": "dfc6c87655c643cff7177bf379f93e9c31a88e377606399f67bf769579dd9996",
          "changed": 21359
        },
        "w412-dpr1-s2": {
          "v138Size": "392x699",
          "kitSize": "392x683",
          "v138Sha256": "86b95ed33a9bb49c5e96c7975eafb5f324a1ef3d60496bc5f3c2a69e1cef15d1",
          "kitSha256": "7865f5de5b9d4f7ede0a056ea96189e933b44f750d5f5d0feca4fa6935acf384",
          "changed": 43961
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "490x310",
          "kitSize": "490x301",
          "v138Sha256": "e7938a9dd303dbbe96249729f7bb5a73ae2e7467d7801b144ffdc21e9b831ebf",
          "kitSha256": "950ae8d82656c6ce1fbe1ccf5b5eb8066785ef8715874400e67e5cf103bee382",
          "changed": 23210
        },
        "w412-dpr1.25-s1": {
          "v138Size": "490x341",
          "kitSize": "490x331",
          "v138Sha256": "b4b090110f1ec1f8a433bc57cfd799b1e24a11c6a13ab967ba7a091439457d6b",
          "kitSha256": "cd5e9e96c4741bb825615e36dfe0aa94fe2e4c4745328a291145d8ead6b591c8",
          "changed": 27552
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "490x369",
          "kitSize": "490x359",
          "v138Sha256": "5bf22f4f4ce0fb629053e2f41245cafc12839b570fe398e30e9eeb0c7dc30633",
          "kitSha256": "c998ef27b3a3e3d0e8e13d16643ba3ec11a611aac76559ab81c660c28a38ca30",
          "changed": 30916
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "490x436",
          "kitSize": "490x426",
          "v138Sha256": "d7e6dd169e46aef1dbbd872517273b13bf12728b8c869e76e4525bed8db125b2",
          "kitSha256": "fe970aba9474d2c92690cbcf9d0e6c76219cebe6a5f25cde43504aa2b5a0ea33",
          "changed": 34102
        },
        "w412-dpr1.25-s2": {
          "v138Size": "490x874",
          "kitSize": "490x854",
          "v138Sha256": "581734e28216d5d9bf3e5328f7e47bc8ac81ac9a66b4cb90407662e3537c1bd3",
          "kitSha256": "515713e9d729821cbaa213eb9bf0f9c6667541abe50b199a9c01393ed55bb1e0",
          "changed": 68170
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "588x372",
          "kitSize": "588x362",
          "v138Sha256": "59600b1f8403254d59051b2e10032eab8871f44813e19b4c50e5d57f2edcf924",
          "kitSha256": "9ffd0b299225635ed296145bd1e94c299f3f650ce9dc98b8422381d656cd35e9",
          "changed": 29443
        },
        "w412-dpr1.5-s1": {
          "v138Size": "588x410",
          "kitSize": "588x398",
          "v138Sha256": "6952472ce277a964cb9b49f30731772438874b8d915f694b6307b5d6226d720c",
          "kitSha256": "f7c52981c8879bd5e7f4739e7a7ec2de8c2d6fb3c3bafdfd25cc462a35b4ad52",
          "changed": 36325
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "588x443",
          "kitSize": "588x431",
          "v138Sha256": "2470d94fc79691bd02a5920dd404b19632d75c0e8997064a0d11b8c324b2fd51",
          "kitSha256": "f3dc20f694147e3b43a1bbf510cdb8494b8f9e0bcd88421b2be6f0f9d3fef3eb",
          "changed": 41348
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "588x524",
          "kitSize": "588x512",
          "v138Sha256": "e603325f13a24f50784dceabb3ad71346b07c580c5be2c29ad16f7bd8a172d11",
          "kitSha256": "24ed78168657151cca2b84dfda87eeeecd4c255a5970eb0e27afcc3726aae82a",
          "changed": 45138
        },
        "w412-dpr1.5-s2": {
          "v138Size": "588x1049",
          "kitSize": "588x1025",
          "v138Sha256": "4013af360e5762b14ce6da5ab51bbec13b07fd7201ed3f13876c09ffd49a7314",
          "kitSha256": "150ecd58b348e74e22ca58f092ce19dd50caa2b03f29edc9408ff70efefe75c0",
          "changed": 92848
        },
        "w412-dpr2-s0.8": {
          "v138Size": "784x496",
          "kitSize": "784x482",
          "v138Sha256": "b03f0804a2ed9925315de51ecd3da9a1c4d154a0451291895e97f91ec320c2a7",
          "kitSha256": "cd308f3fa1f6d6906b4b4a1dedb0a5892e000427d45f8316853cbe721eadf8e6",
          "changed": 43756
        },
        "w412-dpr2-s1": {
          "v138Size": "784x546",
          "kitSize": "784x530",
          "v138Sha256": "c8223114c88a7986cff943ce0f3581b511eee4ed2f3fe849188c8d1f42907902",
          "kitSha256": "88a24e45cce82cde01cc5783c23a53f952313b5abce7d1a755beb4566fdf67f4",
          "changed": 56685
        },
        "w412-dpr2-s1.15": {
          "v138Size": "784x590",
          "kitSize": "784x574",
          "v138Sha256": "37dc0b1d4870cb624c967734053b58b3b7d598e79af952829ef5fad94e354a0f",
          "kitSha256": "c02daadf4d5d3a0ca40ce774b0e39e61d14c121de0ec995674e4ae764ccf53ca",
          "changed": 65832
        },
        "w412-dpr2-s1.3": {
          "v138Size": "784x698",
          "kitSize": "784x682",
          "v138Sha256": "333a0a036be8c9d7fea338664f743f279b45b8920546bd70375fd48f37941948",
          "kitSha256": "97efabd9a2ccebd8586a4cea53c6c86d3107cf7632407cab8b80f850b7614d29",
          "changed": 72248
        },
        "w412-dpr2-s2": {
          "v138Size": "784x1398",
          "kitSize": "784x1366",
          "v138Sha256": "a860910e6099886dd779e05c72d706b8fd76c30dc23562878f86925d985dbe80",
          "kitSha256": "0b5cfcdd35949070e4e53af74f80e5932614a588c89f51d7d80409c91e3f5175",
          "changed": 152446
        },
        "w1600-dpr1-s0.8": {
          "v138Size": "380x248",
          "kitSize": "380x241",
          "v138Sha256": "755f4640c1388ddc290d22a478b4dfba72fc124a8db56a9a29c801f1d24b5c1f",
          "kitSha256": "d6091d94f8a0e01daf9e8ccfb97a42112b62f358e20074e5381ed6e3eb69b096",
          "changed": 14167
        },
        "w1600-dpr1-s1": {
          "v138Size": "380x273",
          "kitSize": "380x265",
          "v138Sha256": "a91dbef7ffd3b31e5f84c0c7713b43cc482811b318750f8d29395a6015850e72",
          "kitSha256": "f31fafd09b6d5d2e0081f8c93c1b81559eab3919e1c09a1c14b6d4ee5688963e",
          "changed": 16669
        },
        "w1600-dpr1-s1.15": {
          "v138Size": "380x327",
          "kitSize": "380x319",
          "v138Sha256": "86de97911da8a1387dd0fd99855ab7e5f4a9544d15732f79585d6d9166a2b922",
          "kitSha256": "49ea19c67e4a45085659628fa1c51424d59f1ea759d088c4391d3937dc61a5b9",
          "changed": 19328
        },
        "w1600-dpr1-s1.3": {
          "v138Size": "380x349",
          "kitSize": "380x341",
          "v138Sha256": "962d432bf1d8d1ad8bd190d14ec97c9428cb29f2213543621d50603739abc5e8",
          "kitSha256": "f5686b90f7ae2cc9b5f2f096fa0031e4ffa36ba7aadefd690aa132a25a81a4bd",
          "changed": 21179
        },
        "w1600-dpr1-s2": {
          "v138Size": "380x699",
          "kitSize": "380x683",
          "v138Sha256": "4b78a3c6fbef5a6f7c9448a4c52472f1aaaff52defe6a90f2608a32b86cf84ff",
          "kitSha256": "a4f28e14045c8e1f8fd0c8653d622b3d9ea28a2575a1818a7b535ddc5106a997",
          "changed": 43685
        },
        "w1600-dpr1.25-s0.8": {
          "v138Size": "475x310",
          "kitSize": "475x301",
          "v138Sha256": "4e495389a64ded47dcb5defb8acf56c29862338da25dd3398dfb37605f8eeb85",
          "kitSha256": "f6db40f1d7f654cfa3397eaac31c3b49a4b36474f11f28ac145a6cadd0bcb659",
          "changed": 22865
        },
        "w1600-dpr1.25-s1": {
          "v138Size": "475x341",
          "kitSize": "475x331",
          "v138Sha256": "fda5e9a17c784f3ff0c78ca369745fa0dc9336cc952100ff7c10ba4c9c67f2f0",
          "kitSha256": "938dd3b1b40dbfdf98cda285abc301bcf1df6db56076e1c4e591bcf163ab4604",
          "changed": 27191
        },
        "w1600-dpr1.25-s1.15": {
          "v138Size": "475x409",
          "kitSize": "475x399",
          "v138Sha256": "95f6dcd61c62909efdcbf429c0a807bb527d6f5bedf4dc9e47b71f5221e5ad83",
          "kitSha256": "a46b2883fe45956e61f630cfe3eec5dae7272b957813477dea622a2d7728978b",
          "changed": 30549
        },
        "w1600-dpr1.25-s1.3": {
          "v138Size": "475x436",
          "kitSize": "475x426",
          "v138Sha256": "7a9ae23a8c572c65c81074825f8a08ffe3065bdd449b0f4d5de9a88cbb25d546",
          "kitSha256": "3d676c2a5ab3ef876197c4f698c0d8f7bdbfc17843912339f95fceb1c8ac0013",
          "changed": 33741
        },
        "w1600-dpr1.25-s2": {
          "v138Size": "475x874",
          "kitSize": "475x854",
          "v138Sha256": "1d4397d2d8ded75e9e93ffede00bd8d81a679be65c9eca21a538862090a07df9",
          "kitSha256": "246826ca34039a16c392a2b335ae5aacd88859d38585b341f98f93a0f6d620ef",
          "changed": 67659
        },
        "w1600-dpr1.5-s0.8": {
          "v138Size": "570x372",
          "kitSize": "570x362",
          "v138Sha256": "25d5f588a594cb84fe5c66bce50fbc5bef78ffe36555971a41926ad697d169d9",
          "kitSha256": "629600eb9b828ed6eefa750b1a29b62cd8dc842676e5a702c56e840ee6161c77",
          "changed": 29011
        },
        "w1600-dpr1.5-s1": {
          "v138Size": "570x410",
          "kitSize": "570x398",
          "v138Sha256": "5dffad3e62a8b55a9ae36a2ebcc20e851493d4ba4e1d2dd20fad6e7a871dc76b",
          "kitSha256": "839e047ffb26ae53ee2c22fa01bd0b9d73333fe8d09a83534cc0357b68451d1b",
          "changed": 35857
        },
        "w1600-dpr1.5-s1.15": {
          "v138Size": "570x491",
          "kitSize": "570x479",
          "v138Sha256": "ca195c2284fe469d9320d1d2866c1e69388c91d2cfecd0b1b006f0888a86634c",
          "kitSha256": "0c6a6e778ef9642e207f443f8b769e37d8d25a580711eeb7f86257cdaa63e922",
          "changed": 40876
        },
        "w1600-dpr1.5-s1.3": {
          "v138Size": "570x524",
          "kitSize": "570x512",
          "v138Sha256": "8ce127912ffdfc5221bf68735d7c9b88cd96b829dc318953f16267a10e7f5f70",
          "kitSha256": "20e5dec2a14ebc0a9616b7fbc89cebf0adfd7078095f76449fe4f38e8e6d499b",
          "changed": 44670
        },
        "w1600-dpr1.5-s2": {
          "v138Size": "570x1049",
          "kitSize": "570x1025",
          "v138Sha256": "905eef7fbba2e2411f10e99222c50078652f44a09251b6b8c17e04f3297cb5d6",
          "kitSha256": "4bc8d33067ac3f9dcfcf2977423016a1c2bd5499d7b5e304f88b30aa5bf64d99",
          "changed": 92159
        },
        "w1600-dpr2-s0.8": {
          "v138Size": "760x496",
          "kitSize": "760x482",
          "v138Sha256": "a6337627c3c4b93492b75c7d70a9916a5fac5d2bacc77914c09a4995bd51a804",
          "kitSha256": "7437e3eb697a7f0bf6854c88138a89ddb1defe82199a2425d54339c227b96b02",
          "changed": 46058
        },
        "w1600-dpr2-s1": {
          "v138Size": "760x546",
          "kitSize": "760x530",
          "v138Sha256": "724d5df86a8b454e04a0083510e8f487e6e4a0f4e7fc73ed42762689e2308adf",
          "kitSha256": "52e26ebf64704dc8cdd25328b58a6f0f01ac550568cff485706f36a1cfdde8de",
          "changed": 56013
        },
        "w1600-dpr2-s1.15": {
          "v138Size": "760x654",
          "kitSize": "760x638",
          "v138Sha256": "29f63b578e9e8f6fb85314b97d6d9f7f70720d068c88b0d21d5b16c6e2515c81",
          "kitSha256": "63d4715b46b696851d735cf2b6f42fa7155d3f2b6660d3d1081ff80ce47ea951",
          "changed": 65160
        },
        "w1600-dpr2-s1.3": {
          "v138Size": "760x698",
          "kitSize": "760x682",
          "v138Sha256": "f92a542d0ea038f19e0b31d177d146a13e500ceba34db8a1c1c944d0ceb94a54",
          "kitSha256": "1ee4670fa5b68644d933f2bafcf825d2481aa283b6e29ae6fc883a51f36da055",
          "changed": 71576
        },
        "w1600-dpr2-s2": {
          "v138Size": "760x1398",
          "kitSize": "760x1366",
          "v138Sha256": "891b254687552905929c2c73e41c76f0325d215909d540fe10a7507542b28ebb",
          "kitSha256": "4577088a433e36454dea71e222abaec834e7df0af4a71b0c7071e9562710c98f",
          "changed": 151390
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "396x248",
          "kitSize": "396x241",
          "v138Sha256": "2e24e63aa8a00b51edb8a006c1aaf546531d551af61c2f70cf87f1223a709270",
          "kitSha256": "c66a6428f3d78823488c3ca956e86ec84021aade01a46c6264e80a1dafd676d7",
          "changed": 14391
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "396x273",
          "kitSize": "396x265",
          "v138Sha256": "cbc82b5f663a36346953f675700826b45ef33f3b3fb6afbc80b37b8714cfe164",
          "kitSha256": "e06d633ed82b4bcff8ea914a63c4f61876d17416ae6db5bd4d92dd64a2c5ffb5",
          "changed": 16909
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "396x295",
          "kitSize": "396x287",
          "v138Sha256": "c554b875807ffc5d4609954d34e512e6fdf946a08f1529d6ffc294222d811465",
          "kitSha256": "0f2342164e1ef367eeac6647590f25e0dd48168926153eca515342d120921bdd",
          "changed": 19570
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "396x349",
          "kitSize": "396x341",
          "v138Sha256": "24371711eb7ce560ee7869027af58de7783c922b4cb958b22f636676422b768b",
          "kitSha256": "38b21c15e64a09284e79eacbab589f51e802916db4110732ee5dfdb7c37a9b37",
          "changed": 21419
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "396x699",
          "kitSize": "396x683",
          "v138Sha256": "261e5934325fdfb96f10247d535e9dc6768eabe5d13dd972c3d27d75f12f0fdc",
          "kitSha256": "dd2d29f955099fc33b0307c4b5f48b9e6c66149ec8fafb0bdd287387d7b9d2f8",
          "changed": 44053
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "495x310",
          "kitSize": "495x301",
          "v138Sha256": "7d7d1c79fab3e64891d27e7c7ea92f4f82f4decbf394528dafbec484c9401da0",
          "kitSha256": "e5a907185af0ddff35c265060cfb199ebec24d41c740b5df070f016ed4b5563d",
          "changed": 23325
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "495x341",
          "kitSize": "495x331",
          "v138Sha256": "aefddbb7cc14a4c742e05d2f65a49ea9047ad95ca9845855f5ec0dc238ed1b97",
          "kitSha256": "264829c3c39420810aa6afd2c61f0c6ecaece13761b6d899e7daa1328fc75c7b",
          "changed": 27671
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "495x369",
          "kitSize": "495x359",
          "v138Sha256": "14aee964029138ae93c7b8201b7e88f4abf6fc7adf0f1936e8ddd7652d06c517",
          "kitSha256": "10b2a11b17d60b3ce990815453e02fb72b0ce369eb82f9ab4317a452b4f23d9f",
          "changed": 31035
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "495x436",
          "kitSize": "495x426",
          "v138Sha256": "5ad7af456380011902e3e39db14ce113ed165bfee43a19c210b90bcefc4fb0e2",
          "kitSha256": "e5a228ab3ee254df5943995f2c73a29ffff05de4ec297acdb8be30a937c6f162",
          "changed": 34221
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "495x874",
          "kitSize": "495x854",
          "v138Sha256": "b30e41374dc877d5b76cac9ca51ff8e737db06e9475eb32a1bc272211cb61516",
          "kitSha256": "d576fcf1889bfee8da06cb905d1409af8210d0a613eb8b73b666d3af27339b21",
          "changed": 68339
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "594x372",
          "kitSize": "594x362",
          "v138Sha256": "db63fdda7f450781d3bbf1ad1b785178dd33d077146e7c1c8d1014e1391cc15f",
          "kitSha256": "6aed990dd675042f2ee07cc7d97580b5440528628f032feb44e56317472c5681",
          "changed": 29587
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "594x410",
          "kitSize": "594x398",
          "v138Sha256": "60c0fad184ef338958fa09df6dd50afb9aef6123726f1dd31bf46d364bca27bc",
          "kitSha256": "2dd49126f5a86ae09ceaba1e674a9b65d8cdf2e3107898d50fe7aa9a0f0824d3",
          "changed": 36481
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "594x443",
          "kitSize": "594x431",
          "v138Sha256": "d71820c0dc6adf631919e8f3a9c3706845d920e2bd4f9e8c0c96d9b9bcfc7170",
          "kitSha256": "07117c27b1a4811b8610302a4c778d3e2d248eb4b82ff3ed0d1d196affa49b6f",
          "changed": 41504
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "594x524",
          "kitSize": "594x512",
          "v138Sha256": "180a747b74727476b1e26b9b251f075420fbd38fff2e56d797a4f9005fa212e4",
          "kitSha256": "647f14c7093ea1d34856351f0ca49f0c80d1ded87da0f9381eecb8f751d3b892",
          "changed": 45294
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "594x1049",
          "kitSize": "594x1025",
          "v138Sha256": "b9ec55c70d0cff4cb80b3e0c7301f4432085e80fd6dec257affc4e2fdc1d130d",
          "kitSha256": "170eda1dc06987b5a722a3a834482617cc2d752ef48bdf91cc0c9e6017be9775",
          "changed": 93076
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "792x496",
          "kitSize": "792x482",
          "v138Sha256": "2385feff53cd935395c77e7e404a92b65a2d3e3aeded907ebdffac7a011b0ecb",
          "kitSha256": "34f2a6f55feb76fab6e9fad932c0fea6291dc776f927d4c9d5b1c8add94a9d02",
          "changed": 43964
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "792x546",
          "kitSize": "792x530",
          "v138Sha256": "d1f0ba61219bbf693e979c44535aaafd609ad0c64742f627e1e8d1b863af5b2f",
          "kitSha256": "2808aed54cc24d261713044a52375fe2463272abda9b94b8697eb065a72ef910",
          "changed": 56909
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "792x590",
          "kitSize": "792x574",
          "v138Sha256": "ae2358f2cef19bc25a8f845bf75f96558aade097a5f7743192a447439deb34dd",
          "kitSha256": "88583187b688723b020d8a0027e3b7d8eb26acbb7c451d7fdfa024b4501d5c5b",
          "changed": 66056
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "792x698",
          "kitSize": "792x682",
          "v138Sha256": "e06eb03de170e68f136043f1e87617024115fffe7c54a5b6aea76fe164111524",
          "kitSha256": "a97f63dd1477662d5b6147ad4abea9b9bb056b5f12dc245221e8045c978a9178",
          "changed": 72466
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "792x1398",
          "kitSize": "792x1366",
          "v138Sha256": "e336c94dca4861bd513f9f078319c3cddc9aa8aea9e54a211fd65d8f2ce90f78",
          "kitSha256": "a6b01df5196bb70890c245a8e0e2d3f68bb235234389d1efe574dc4a364dc370",
          "changed": 152798
        }
      }
    }
  ],
};
