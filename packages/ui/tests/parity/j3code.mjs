// J3Code against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 11: rest, folded (>20 lines), tabs (ComponentSample.vue on #j3code).
// Matrix proof recorded in job-c6-01-code/parity/j3code-a50-report.md.
const rows = ["Arequipa", "Lima", "Cusco", "Piura", "Tacna", "Iquitos", "Trujillo", "Chiclayo"].map((city, i) => ({
  id: "R" + (14 + i),
  city,
  boxes: [18, 6, 25, 12, 4, 16, 9, 21][i],
}));

const tabs = [
  {
    label: "Script",
    lang: "ts",
    text: `import { ref } from 'vue'
import { J3Status } from '@j3w1/ui'

// Count parcels ready for pickup
const count = ref(18)
function collect(boxes: number) {
  count.value -= boxes
}`,
    highlights: [5, 6],
  },
  {
    label: "Template",
    lang: "vue",
    text: '<section class="pickup">\n  <J3Status state="ok" label="Ready" :count="count"/>\n  <button @click="collect(1)" :disabled="!count">Collect</button>\n</section>',
  },
  {
    label: "Style",
    lang: "css",
    text: ".pickup {\n  display: flex;\n  align-items: center;\n  gap: var(--gap);\n}",
  },
];

const longCode =
  "export const routes = [\n" +
  rows.map((r) => `  {\n    id: '${r.id}', city: '${r.city}', boxes: ${r.boxes}\n  }`).join(",\n") +
  "\n]";

const A206 =
  "Analyst A206 (A71, A50.2, decisions 134 and 293): exact pins per capture for the two differences A71 ruled permanent";

export default {
  id: "j3code",
  route: "/components/j3code/",
  v138: { hash: "j3code" },
  kit: {
    fixture: "/tests/browser/parity-code.ts",
    component: "J3Code",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    bar: ":scope > :is(.source-bar, .j3-code-bar)",
    label: ":scope > :is(.source-bar, .j3-code-bar) > :is(.code-label, .j3-code-label)",
    pre: ":scope pre",
    line: ":scope :is(.code-line, .j3-code-line):first-child",
  },
  states: {
    tabs: {
      inventory: "tabs",
      drive: "rest",
      v138: ".component-sample > .source:has(.code-tabs)",
      kit: "#pc-code",
      props: { lang: "vue", language: "Vue", label: "Pickup.vue", tabs, lineNumbers: true },
    },
    rest: {
      inventory: "rest",
      drive: "rest",
      v138: '.component-sample > .source[data-lang="json"]',
      kit: "#pc-code",
      props: { lang: "json", language: "JSON", label: "pickup.json", text: '{ "order": "R22", "boxes": [4, 8] }' },
    },
    folded: {
      inventory: "folded (over 20 lines)",
      drive: "rest",
      v138: ".component-sample > .source.is-folded",
      kit: "#pc-code",
      props: { lang: "ts", language: "TypeScript", label: "routes.ts", text: longCode, lineNumbers: true, highlights: [3, 6] },
    },
  },
  allow: [
    {
      id: "a206-folded-pixels-1",
      ruling: A206,
      cause: "v1.38's scroll bar at rest, which J3ScrollArea hides on touch (A71 (2)+(3), decision 134): 1368 px; 0 px unassigned. Largest channel difference 193.",
      removalTrigger: "permanent",
      state: "folded",
      pixels: {
        "w412-touch-dpr1-s1.15": { v138Size: "396x410", kitSize: "396x410", v138Sha256: "276f0674838d35a7a41a0dcfe639def8a4e7e2385da5849ff873ecf0b87255b2", kitSha256: "d64a94da3a5e45e3e481e1071dc8b92084e922fe2bb3be8fb821a6ff76dd1f6c" },
      },
    },
    {
      id: "a206-folded-pixels-2",
      ruling: A206,
      cause: "v1.38's scroll bar at rest, which J3ScrollArea hides on touch (A71 (2)+(3), decision 134): 1228 px; 0 px unassigned. Largest channel difference 193.",
      removalTrigger: "permanent",
      state: "folded",
      pixels: {
        "w412-touch-dpr1-s1.3": { v138Size: "396x413", kitSize: "396x413", v138Sha256: "14383f2b386164c3fe4de3c5521b9aec4822d442adfe891a577f00074828333a", kitSha256: "c48a3749be2bc5dfb4fcc9da09ed79d92d159e2271b3cc957bd5c434a6128f02" },
      },
    },
    {
      id: "a206-folded-pixels-3",
      ruling: A206,
      cause: "v1.38's scroll bar at rest, which J3ScrollArea hides on touch (A71 (2)+(3), decision 134): 816 px; 0 px unassigned. Largest channel difference 193.",
      removalTrigger: "permanent",
      state: "folded",
      pixels: {
        "w412-touch-dpr1-s2": { v138Size: "396x462", kitSize: "396x462", v138Sha256: "63da743bd74c863b9f018d30c92bd65bf0836cd38e3a87ea6b80c871109ae8e9", kitSha256: "8275141f00d9b148dfa7032b42082f5e66b5709a3e9ad34fd888f9df5cd8bb08" },
      },
    },
    {
      id: "a206-folded-pixels-4",
      ruling: A206,
      cause: "v1.38's scroll bar at rest, which J3ScrollArea hides on touch (A71 (2)+(3), decision 134): 2144 px; 0 px unassigned. Largest channel difference 193.",
      removalTrigger: "permanent",
      state: "folded",
      pixels: {
        "w412-touch-dpr1.25-s1.15": { v138Size: "495x513", kitSize: "495x513", v138Sha256: "57eefd8571f05097411b36dc164df4e5ad377d675febdfd24ddaa6f7a2312b9a", kitSha256: "4e663726a2206a6c9b5c7f7cf2e61717fa4ceb4afbd548f5cd1404cc941c0e6d" },
      },
    },
    {
      id: "a206-folded-pixels-5",
      ruling: A206,
      cause: "v1.38's scroll bar at rest, which J3ScrollArea hides on touch (A71 (2)+(3), decision 134): 1529 px; 1 px edges at a fractional pixel ratio (A48, A206): 515 px (header divider 453 px, side borders of the 'Show all 26 lines' button 62 px); 0 px unassigned. Largest channel difference 193.",
      removalTrigger: "permanent",
      state: "folded",
      pixels: {
        "w412-touch-dpr1.25-s2": { v138Size: "495x578", kitSize: "495x578", v138Sha256: "1d1db4825a693f0f70355361f96be6035af47de343a60f7e11a1183f605dd77a", kitSha256: "04b26baff0c568b6f6ab2012f3c38c3d093606ee106ae8a6581ce0587e24bcf3" },
      },
    },
    {
      id: "a206-folded-pixels-6",
      ruling: A206,
      cause: "v1.38's scroll bar at rest, which J3ScrollArea hides on touch (A71 (2)+(3), decision 134): 3084 px; 0 px unassigned. Largest channel difference 193.",
      removalTrigger: "permanent",
      state: "folded",
      pixels: {
        "w412-touch-dpr1.5-s1.15": { v138Size: "594x615", kitSize: "594x615", v138Sha256: "a33efe4fb587031dc46ab272ee9ceb5430587ca2559170e9432976cfec349a8a", kitSha256: "9f7be1f9e494adbf8d6aee042faecba326a4c946f5aa02dac465237b77909c25" },
      },
    },
    {
      id: "a206-folded-pixels-7",
      ruling: A206,
      cause: "v1.38's scroll bar at rest, which J3ScrollArea hides on touch (A71 (2)+(3), decision 134): 2764 px; 0 px unassigned. Largest channel difference 193.",
      removalTrigger: "permanent",
      state: "folded",
      pixels: {
        "w412-touch-dpr1.5-s1.3": { v138Size: "594x620", kitSize: "594x620", v138Sha256: "c3384584c6d233e0ce76897fc56b0b0a0c5e20a852f904b3b6ad2d3ed93935da", kitSha256: "f1676018a535ca04578d3a0db9cd2b25205c86cf0f816fdbaa95595e98735f4c" },
      },
    },
    {
      id: "a206-folded-pixels-8",
      ruling: A206,
      cause: "v1.38's scroll bar at rest, which J3ScrollArea hides on touch (A71 (2)+(3), decision 134): 2137 px; 1 px edges at a fractional pixel ratio (A48, A206): 670 px (header divider 542 px, left frame edge 121 px, header icon edges 7 px); 0 px unassigned. Largest channel difference 193.",
      removalTrigger: "permanent",
      state: "folded",
      pixels: {
        "w412-touch-dpr1.5-s2": { v138Size: "594x693", kitSize: "594x693", v138Sha256: "eaeb92be90cb2618733653630161f786edb0cabe22345f284708e313d2d86ed5", kitSha256: "8abc888199dd9ad6431b8bff898c4489d86a6098dbf8a163a04ebcb3e5a7e0c2" },
      },
    },
    {
      id: "a206-folded-pixels-9",
      ruling: A206,
      cause: "v1.38's scroll bar at rest, which J3ScrollArea hides on touch (A71 (2)+(3), decision 134): 5468 px; 0 px unassigned. Largest channel difference 193.",
      removalTrigger: "permanent",
      state: "folded",
      pixels: {
        "w412-touch-dpr2-s1.15": { v138Size: "792x820", kitSize: "792x820", v138Sha256: "7e34431bb921504699aa075a6da535976a9b173f9e247a01a79362ab103d198d", kitSha256: "f193bce12af63aa610dc475960f13b3025c79c76c1eec3bf532718a1c0299742" },
      },
    },
    {
      id: "a206-folded-pixels-10",
      ruling: A206,
      cause: "v1.38's scroll bar at rest, which J3ScrollArea hides on touch (A71 (2)+(3), decision 134): 4908 px; 0 px unassigned. Largest channel difference 193.",
      removalTrigger: "permanent",
      state: "folded",
      pixels: {
        "w412-touch-dpr2-s1.3": { v138Size: "792x826", kitSize: "792x826", v138Sha256: "bcc2cffc5fc7c1243aa3547db10c801df0b5b38b8463a2bd2de6230318bc9837", kitSha256: "855b7b2bbb7eef6ac25c0ef4cd2014e9245da529c4f912a0199142f8e8f301d5" },
      },
    },
    {
      id: "a206-folded-pixels-11",
      ruling: A206,
      cause: "v1.38's scroll bar at rest, which J3ScrollArea hides on touch (A71 (2)+(3), decision 134): 3260 px; 0 px unassigned. Largest channel difference 193.",
      removalTrigger: "permanent",
      state: "folded",
      pixels: {
        "w412-touch-dpr2-s2": { v138Size: "792x924", kitSize: "792x924", v138Sha256: "dfdcbff5a293b9473275aee691f1180ded375caa202f12a587df13ab5ce1116a", kitSha256: "be56835cd31ac59176cbac858b357c9d6f0c66f6c2161fc2fd8caa07ea0397c3" },
      },
    },
    {
      id: "a206-rest-pixels-1",
      ruling: A206,
      cause: "v1.38's scroll bar at rest, which J3ScrollArea hides on touch (A71 (2)+(3), decision 134): 1064 px; 0 px unassigned. Largest channel difference 193.",
      removalTrigger: "permanent",
      state: "rest",
      pixels: {
        "w412-touch-dpr1-s2": { v138Size: "396x114", kitSize: "396x114", v138Sha256: "777321a09b19949f0c7f21a28193d7a9d93a07e7652c46e1c694200cf6aa8745", kitSha256: "7c953c46cebfe44d0528433ca7d2e85b6237ede73380b1513ac6366df62c2502" },
      },
    },
    {
      id: "a206-rest-pixels-2",
      ruling: A206,
      cause: "v1.38's scroll bar at rest, which J3ScrollArea hides on touch (A71 (2)+(3), decision 134): 1994 px; 0 px unassigned. Largest channel difference 193.",
      removalTrigger: "permanent",
      state: "rest",
      pixels: {
        "w412-touch-dpr1.25-s2": { v138Size: "495x143", kitSize: "495x143", v138Sha256: "97e346d8c84d45e221f7dba1e6a4bd4694fe7a2b70936cbd3949c00e5aa77ce6", kitSha256: "fab3fc0d0f2a2dd38e47c5cfc155229d1bd1431ffd7546a678247debceca6813" },
      },
    },
    {
      id: "a206-rest-pixels-3",
      ruling: A206,
      cause: "v1.38's scroll bar at rest, which J3ScrollArea hides on touch (A71 (2)+(3), decision 134): 2788 px; 1 px edges at a fractional pixel ratio (A48, A206): 1190 px (top and left frame edges 646 px, header divider 542 px, header icon edges 2 px); 0 px unassigned. Largest channel difference 193.",
      removalTrigger: "permanent",
      state: "rest",
      pixels: {
        "w412-touch-dpr1.5-s2": { v138Size: "594x171", kitSize: "594x171", v138Sha256: "4fca6bcc4a9ffe0c65148293ea1fbc038382a63e34e794b1ae3994d0c1b5e018", kitSha256: "b568bedb3c13e0ff2722a725d22e06c4e9da8f510ca2531727026251af76b068" },
      },
    },
    {
      id: "a206-rest-pixels-4",
      ruling: A206,
      cause: "v1.38's scroll bar at rest, which J3ScrollArea hides on touch (A71 (2)+(3), decision 134): 4252 px; 0 px unassigned. Largest channel difference 193.",
      removalTrigger: "permanent",
      state: "rest",
      pixels: {
        "w412-touch-dpr2-s2": { v138Size: "792x228", kitSize: "792x228", v138Sha256: "a8cd3dfcd7b4a0a0900030af02b2bec239d3e679d95d2b39fa4ee1042f44d6e2", kitSha256: "ef4b2b5cebf345b32abaefd53fb609fd9f2c25ca72548768ed12264f1c43a578" },
      },
    },
    {
      id: "a206-tabs-pixels-1",
      ruling: A206,
      cause: "J3Status in the import line, plain instead of violet (A71 (1), decision 293): 178 px; 0 px unassigned. Largest channel difference 65.",
      removalTrigger: "permanent",
      state: "tabs",
      pixels: {
        "w1024-dpr1-s0.8": { v138Size: "748x214", kitSize: "748x214", v138Sha256: "ef4d2c088ce142b603830f92804a11f8680585aa5657ad5c7dc68137b8d17ead", kitSha256: "7f1d1c0110364120b16ffea383a78d7e8c87c6a07716ff20d9d0e965edeee68a" },
        "w1280-dpr1-s0.8": { v138Size: "768x214", kitSize: "768x214", v138Sha256: "467aa00a7305bd5e2783acb99105d32e19474bf4b7056116ff02fc190d15ab7c", kitSha256: "3eadc7a2f25f8b04d52831e8f742ce9fe81ee957a68becb3939172a32c051268" },
        "w1440-dpr1-s0.8": { v138Size: "768x214", kitSize: "768x214", v138Sha256: "467aa00a7305bd5e2783acb99105d32e19474bf4b7056116ff02fc190d15ab7c", kitSha256: "3eadc7a2f25f8b04d52831e8f742ce9fe81ee957a68becb3939172a32c051268" },
        "w412-dpr1-s0.8": { v138Size: "392x238", kitSize: "392x238", v138Sha256: "62cbd034887c9bcc3c69d3638975afc4e7ed0fe9697ac2072607df9f5c2961df", kitSha256: "d34c553ddcfe42991591ad62cae25b565c052c97eaee6f98b95e1293888ec31f" },
        "w412-touch-dpr1-s0.8": { v138Size: "396x238", kitSize: "396x238", v138Sha256: "d942d574ec209c5c09b281810c11e4f7a5007ccb873cf4cdb2157130ad109446", kitSha256: "1af71bfe479813f6025e913f356f04f662add3573df4ceb4e97f36f9d5886acd" },
      },
    },
    {
      id: "a206-tabs-pixels-2",
      ruling: A206,
      cause: "J3Status in the import line, plain instead of violet (A71 (1), decision 293): 261 px; 0 px unassigned. Largest channel difference 65.",
      removalTrigger: "permanent",
      state: "tabs",
      pixels: {
        "w1024-dpr1-s1": { v138Size: "748x214", kitSize: "748x214", v138Sha256: "48467edefb9135e3c5258ca739247d044f5b52651302b24ba60a3807b37913e7", kitSha256: "210f1e0c66bfae50cc46c9d5bd92b77d4ae7dfb00f7bcd39905895ee93bc437c" },
        "w1280-dpr1-s1": { v138Size: "768x214", kitSize: "768x214", v138Sha256: "e563798f2b7394fa473405b067e1cd2d0dc44ae1299964101a2e6cbc7ae1e4ea", kitSha256: "1b82e9796ab0f29300dfc1ade5e0846de64b0f5cdd1e1105e3a66c29118850ce" },
        "w1440-dpr1-s1": { v138Size: "768x214", kitSize: "768x214", v138Sha256: "e563798f2b7394fa473405b067e1cd2d0dc44ae1299964101a2e6cbc7ae1e4ea", kitSha256: "1b82e9796ab0f29300dfc1ade5e0846de64b0f5cdd1e1105e3a66c29118850ce" },
        "w412-dpr1-s1": { v138Size: "392x238", kitSize: "392x238", v138Sha256: "cb3a24f9c2241118b8be32228d92675924feef7cb4fa55d67fbb39a6b4341bd0", kitSha256: "71034af79fa1e5f4ac29c0f8bd8ec65ba48c410192403d9c0a791aaaa6635904" },
        "w412-touch-dpr1-s1": { v138Size: "396x238", kitSize: "396x238", v138Sha256: "f11050667b6c7f42dcd13be5d9026dac037c9c78cb91effd81f222eed44b4907", kitSha256: "003dad39ceb72ab3e1dde551315ce90b1937a46e9a025d22e85751a45fc0a1d3" },
      },
    },
    {
      id: "a206-tabs-pixels-3",
      ruling: A206,
      cause: "J3Status in the import line, plain instead of violet (A71 (1), decision 293): 333 px; 0 px unassigned. Largest channel difference 65.",
      removalTrigger: "permanent",
      state: "tabs",
      pixels: {
        "w1024-dpr1-s1.15": { v138Size: "748x238", kitSize: "748x238", v138Sha256: "5afd2ebc4853a022d5f4259423992991f43143a243289e86767a0f961708ba5a", kitSha256: "3a4bcc9a7e47413bb990ad57bb2af1358e28406cca131e4e7432dfa638f09e53" },
        "w1280-dpr1-s1.15": { v138Size: "768x238", kitSize: "768x238", v138Sha256: "e156c68bcb35b213228f2c5ac0e83304b7244699c78eeae8a2b5a191634ad8e5", kitSha256: "043685bd338a4b8326c3ef0952185479962717c4827e596388e2abdc62445485" },
        "w1440-dpr1-s1.15": { v138Size: "768x238", kitSize: "768x238", v138Sha256: "e156c68bcb35b213228f2c5ac0e83304b7244699c78eeae8a2b5a191634ad8e5", kitSha256: "043685bd338a4b8326c3ef0952185479962717c4827e596388e2abdc62445485" },
        "w412-dpr1-s1.15": { v138Size: "392x262", kitSize: "392x262", v138Sha256: "72cb8e041d43dd06282615fb7cc4fb350e26b9eb9c23ded57bb8b8c67e12c98f", kitSha256: "30f944bfb317d237b3a9506d93d961a976f0aa57ea1380221e85f084576c3af9" },
        "w412-touch-dpr1-s1.15": { v138Size: "396x262", kitSize: "396x262", v138Sha256: "4af3df2a1e9bdc548a5d60aab5eb0049b536f56a2e54e17f5bf5172222c892f4", kitSha256: "0d23fcaa58a1daf2dab7d1a900b70a9120b696cff074e43684119b1a08c4a2c4" },
      },
    },
    {
      id: "a206-tabs-pixels-4",
      ruling: A206,
      cause: "J3Status in the import line, plain instead of violet (A71 (1), decision 293): 394 px; 0 px unassigned. Largest channel difference 65.",
      removalTrigger: "permanent",
      state: "tabs",
      pixels: {
        "w1024-dpr1-s1.3": { v138Size: "748x265", kitSize: "748x265", v138Sha256: "8f957f7869ad08413545c49e966c4652f970191de336680131c46eb5de555817", kitSha256: "25faf7b35a2934fdf5bbbffafd2153aae69f5bab013c75578acf5a0b88dcd7a6" },
        "w1280-dpr1-s1.3": { v138Size: "768x265", kitSize: "768x265", v138Sha256: "fb6d51fe1f8c044707503d94e743380a31a848387ec5fe86ea4d8658a32e8158", kitSha256: "af212907df147ef715e07784bca6be161b05558f29375d14e3fd3040235f6d04" },
        "w1440-dpr1-s1.3": { v138Size: "768x265", kitSize: "768x265", v138Sha256: "fb6d51fe1f8c044707503d94e743380a31a848387ec5fe86ea4d8658a32e8158", kitSha256: "af212907df147ef715e07784bca6be161b05558f29375d14e3fd3040235f6d04" },
        "w412-dpr1-s1.3": { v138Size: "392x289", kitSize: "392x289", v138Sha256: "2dc16135e4ac8a640c82fa3859731896fdbbd32d893fb837989ddf86cdac9c11", kitSha256: "b67f178c8a2c366b90308a6b537e495c969aa139482cff146f009e67fb981a65" },
        "w412-touch-dpr1-s1.3": { v138Size: "396x289", kitSize: "396x289", v138Sha256: "bb0469f5e9befa8e08ba9940a30ebaa27bffd5abdee817dc5b4a644cbc806c55", kitSha256: "8f6b5d4c97a3cced9957f8e9ff9aba70e5f6ff2194d84c4fea21f5df2ecb0c1c" },
      },
    },
    {
      id: "a206-tabs-pixels-5",
      ruling: A206,
      cause: "J3Status in the import line, plain instead of violet (A71 (1), decision 293): 814 px; 0 px unassigned. Largest channel difference 65.",
      removalTrigger: "permanent",
      state: "tabs",
      pixels: {
        "w1024-dpr1-s2": { v138Size: "748x390", kitSize: "748x390", v138Sha256: "30d6d342d9862aeb8a3fdbd791a166726a4b53a7a83fd351ddc5e6ae0de99d71", kitSha256: "8e7c0b7dba2c67d5ba75835d782373f964029a35714980108f407deb69a2d2d1" },
        "w1024-dpr2-s1": { v138Size: "1496x428", kitSize: "1496x428", v138Sha256: "87f07602e66d1aecb3b8aadd6e5d8d5904938553007fabdec48701750cb55a58", kitSha256: "56d9a6ee4ff1db55d2f96b0cc01236eab3ca21753fdd183b2a968d9deb7a4e89" },
        "w1280-dpr1-s2": { v138Size: "768x390", kitSize: "768x390", v138Sha256: "be106db4f7b9d2e0c1538d15e3ec22cd7773e77db475c2503167016cba842fd9", kitSha256: "9d0bc6eaa9c9741afd252caa4135167c9be4e9ced8d10e4192a02812a3d78071" },
        "w1280-dpr2-s1": { v138Size: "1536x428", kitSize: "1536x428", v138Sha256: "7b6cb9a215f3600d7f90301aabe001349579e77b53ddc0ba7e9028d383f2e437", kitSha256: "a03d72b63819c61f40e9d7ad670e04306e953af7839de3527d6c614635ffdeed" },
        "w1440-dpr1-s2": { v138Size: "768x390", kitSize: "768x390", v138Sha256: "be106db4f7b9d2e0c1538d15e3ec22cd7773e77db475c2503167016cba842fd9", kitSha256: "9d0bc6eaa9c9741afd252caa4135167c9be4e9ced8d10e4192a02812a3d78071" },
        "w1440-dpr2-s1": { v138Size: "1536x428", kitSize: "1536x428", v138Sha256: "7b6cb9a215f3600d7f90301aabe001349579e77b53ddc0ba7e9028d383f2e437", kitSha256: "a03d72b63819c61f40e9d7ad670e04306e953af7839de3527d6c614635ffdeed" },
        "w412-dpr1-s2": { v138Size: "392x418", kitSize: "392x418", v138Sha256: "72aa812629b4c3d6310e88c74544430fa8b94deeee62712a8634283796554301", kitSha256: "ee35da1029cccee13dc6f625f51a2bb4403f09e6d83ef88171785ce3bd3689a0" },
        "w412-dpr2-s1": { v138Size: "784x476", kitSize: "784x476", v138Sha256: "2148f35b5ca618511ee1ab9bfe9356ad960aa8d4a3e2ce755675a439975b3a96", kitSha256: "ad55889d1bbb3577a67ddb2aa2a783bb1e28d268d69eb8ac2c610efc755a0ad0" },
        "w412-touch-dpr2-s1": { v138Size: "792x476", kitSize: "792x476", v138Sha256: "31698f0dd3ee7a8b0e25aa637c0283fddacdd75dba33768f0ab43c30f9f29b0c", kitSha256: "032a0656dd7b42c8d393702cee07aca7ad4c83adbb0116db9b9a7abea123a748" },
      },
    },
    {
      id: "a206-tabs-pixels-6",
      ruling: A206,
      cause: "J3Status in the import line, plain instead of violet (A71 (1), decision 293): 521 px; 0 px unassigned. Largest channel difference 65.",
      removalTrigger: "permanent",
      state: "tabs",
      pixels: {
        "w1024-dpr2-s0.8": { v138Size: "1496x428", kitSize: "1496x428", v138Sha256: "fffc1a68ec91a0c4ecd4abac5076934aa804683161b27848bd440d57ee88e5da", kitSha256: "9a126616b1505cbaa69c4b2ba7de8e1d51715876be5249273d24fe1c66c4ebb5" },
        "w1280-dpr2-s0.8": { v138Size: "1536x428", kitSize: "1536x428", v138Sha256: "1f106c2d76f2b0617162a6ad51a0d4f1f9b1386da07d5d20b9c7fa26378c5ab5", kitSha256: "7ea25beee2ba842745f110184e364a112d99fc07cbd693c04e551d7557102493" },
        "w1440-dpr2-s0.8": { v138Size: "1536x428", kitSize: "1536x428", v138Sha256: "1f106c2d76f2b0617162a6ad51a0d4f1f9b1386da07d5d20b9c7fa26378c5ab5", kitSha256: "7ea25beee2ba842745f110184e364a112d99fc07cbd693c04e551d7557102493" },
        "w412-dpr2-s0.8": { v138Size: "784x476", kitSize: "784x476", v138Sha256: "eab1bf0e300d59e2f5d5eea438a46d5fbbaa72baa8f5a831bd7dd6554e7b2c8a", kitSha256: "4bb81fa25e6296f7f155dd9a6cf1def3816f8cd1be5762dfd5db6a3f98076699" },
        "w412-touch-dpr2-s0.8": { v138Size: "792x476", kitSize: "792x476", v138Sha256: "6cc109f4ecbb53b80f5b7a5119efe95b31b00793f2507962af99d759e81e3a21", kitSha256: "2197946a4106594ca2142d1d4415466d0242a4eed869f6b45f199c774cdeb98c" },
      },
    },
    {
      id: "a206-tabs-pixels-7",
      ruling: A206,
      cause: "J3Status in the import line, plain instead of violet (A71 (1), decision 293): 1069 px; 0 px unassigned. Largest channel difference 65.",
      removalTrigger: "permanent",
      state: "tabs",
      pixels: {
        "w1024-dpr2-s1.15": { v138Size: "1496x476", kitSize: "1496x476", v138Sha256: "46d09c6240e04313358b7986148f678459f37820e6a678fce5d86197ddb7e0a6", kitSha256: "084334ec46b45d963ac15e88b77ebe0d17223d04298eff686210e1e4751c76df" },
        "w1280-dpr2-s1.15": { v138Size: "1536x476", kitSize: "1536x476", v138Sha256: "5efdff38ec19b8a680179032dd9677fdbc096906ceabfaf03e3f59041b8a8404", kitSha256: "967a9ddca6824e51b32f04e83a2ce0a832496840ff68988fc74c052de76a9e54" },
        "w1440-dpr2-s1.15": { v138Size: "1536x476", kitSize: "1536x476", v138Sha256: "5efdff38ec19b8a680179032dd9677fdbc096906ceabfaf03e3f59041b8a8404", kitSha256: "967a9ddca6824e51b32f04e83a2ce0a832496840ff68988fc74c052de76a9e54" },
        "w412-dpr2-s1.15": { v138Size: "784x524", kitSize: "784x524", v138Sha256: "17d45b4812fecb25c3ad16760e505e09b12b8a372cb2d7c0887de183f7b4f91b", kitSha256: "730e5433393cddafc17f60dca7be732d8c836f26ff6ebad14247f736a57a0c09" },
        "w412-touch-dpr2-s1.15": { v138Size: "792x524", kitSize: "792x524", v138Sha256: "6dea7180be7ffce890f3d7cf2fcc46cf7b11de45c6c4b169f055735253b42c87", kitSha256: "d7c4d2e0c8e4165288595734d96994b2a91cb3942ee437f4c65a4fbca30c31a1" },
      },
    },
    {
      id: "a206-tabs-pixels-8",
      ruling: A206,
      cause: "J3Status in the import line, plain instead of violet (A71 (1), decision 293): 1256 px; 0 px unassigned. Largest channel difference 65.",
      removalTrigger: "permanent",
      state: "tabs",
      pixels: {
        "w1024-dpr2-s1.3": { v138Size: "1496x530", kitSize: "1496x530", v138Sha256: "9677507195be53536fa0bea1dc08ccfa85ac6c02e9b9a110cc8120e05ecf7a10", kitSha256: "b154d6a0446dfa89002c1d92b7fba1e20dd6c15570acc1a08f3b2d309309ed6c" },
        "w1280-dpr2-s1.3": { v138Size: "1536x530", kitSize: "1536x530", v138Sha256: "5a1d967fd26ee1340369e123f2d0856236171f562d8f28d0c9cc027f7a51b61a", kitSha256: "1f0122fea507dadfc4026c229bbc81f76aa8af560ba0a6ab0b211a7276aa3255" },
        "w1440-dpr2-s1.3": { v138Size: "1536x530", kitSize: "1536x530", v138Sha256: "5a1d967fd26ee1340369e123f2d0856236171f562d8f28d0c9cc027f7a51b61a", kitSha256: "1f0122fea507dadfc4026c229bbc81f76aa8af560ba0a6ab0b211a7276aa3255" },
        "w412-dpr2-s1.3": { v138Size: "784x578", kitSize: "784x578", v138Sha256: "839f26d5e17dbce2db92d7c858e0423590c00f9223e521d17dc5ea4e1f97f6c7", kitSha256: "c53b516fb576a6ca5cf071299d9dd1da64d0ddc0bb8cf976746f862cb0fde246" },
        "w412-touch-dpr2-s1.3": { v138Size: "792x578", kitSize: "792x578", v138Sha256: "a313e01c21ddcf6e76a9b1dae2e145c2495e4babc331493ae0b33e9db96fe77a", kitSha256: "3105b03fb531144cdc02164fa752710fd84667a205529c4ce7991b9d9a293016" },
      },
    },
    {
      id: "a206-tabs-pixels-9",
      ruling: A206,
      cause: "J3Status in the import line, plain instead of violet (A71 (1), decision 293): 2675 px; 0 px unassigned. Largest channel difference 65.",
      removalTrigger: "permanent",
      state: "tabs",
      pixels: {
        "w1024-dpr2-s2": { v138Size: "1496x780", kitSize: "1496x780", v138Sha256: "d106dc619b3bce68ae2f6dd3b2604d11b1afb89312bc33b35b7cd39193961443", kitSha256: "5a8d52632fd79f1cc9d1028ac54c25798a71d91c3233f24bccc465a7c5e830e9" },
        "w1280-dpr2-s2": { v138Size: "1536x780", kitSize: "1536x780", v138Sha256: "2f563a74401bd3ccf5835e926bab5a0c61110c9902e39abc9bf067bf94ac4ec7", kitSha256: "1e50a071d1a52b749546ec1e01f1f8a1505cb9d0816c1c2087c769ae770f9d46" },
        "w1440-dpr2-s2": { v138Size: "1536x780", kitSize: "1536x780", v138Sha256: "2f563a74401bd3ccf5835e926bab5a0c61110c9902e39abc9bf067bf94ac4ec7", kitSha256: "1e50a071d1a52b749546ec1e01f1f8a1505cb9d0816c1c2087c769ae770f9d46" },
        "w412-dpr2-s2": { v138Size: "784x836", kitSize: "784x836", v138Sha256: "8e84cc06a8883172f59759e9e84c55372c5cfab57cbcb0868c763b09ea5f8156", kitSha256: "990bec487bede4e7aec2ab7180c81902dc1c54abf7c3ad910adad8e2036a0c9c" },
      },
    },
    {
      id: "a206-tabs-pixels-10",
      ruling: A206,
      cause: "J3Status in the import line, plain instead of violet (A71 (1), decision 293): 814 px; v1.38's scroll bar at rest, which J3ScrollArea hides on touch (A71 (2)+(3), decision 134): 956 px; 0 px unassigned. Largest channel difference 193.",
      removalTrigger: "permanent",
      state: "tabs",
      pixels: {
        "w412-touch-dpr1-s2": { v138Size: "396x418", kitSize: "396x418", v138Sha256: "b1d8de75b782947ea18792de3671bdecb511c945fb5f67a57937c46fa2b48af5", kitSha256: "707433be574939febd965400dfeb4c9581a705fd7b7d0be09987c1261ebfe6e7" },
      },
    },
    {
      id: "a206-tabs-pixels-11",
      ruling: A206,
      cause: "J3Status in the import line, plain instead of violet (A71 (1), decision 293): 1149 px; v1.38's scroll bar at rest, which J3ScrollArea hides on touch (A71 (2)+(3), decision 134): 1801 px; 0 px unassigned. Largest channel difference 193.",
      removalTrigger: "permanent",
      state: "tabs",
      pixels: {
        "w412-touch-dpr1.25-s2": { v138Size: "495x523", kitSize: "495x523", v138Sha256: "47f4b3e2a106166458830ac987a3345e6d00b9750f315dfb197a08aedb6577c0", kitSha256: "6084dd33d1d27b4e2d1812112deeb32adc4588344bb9409f82d4655f468430ae" },
      },
    },
    {
      id: "a206-tabs-pixels-12",
      ruling: A206,
      cause: "J3Status in the import line, plain instead of violet (A71 (1), decision 293): 1592 px; v1.38's scroll bar at rest, which J3ScrollArea hides on touch (A71 (2)+(3), decision 134): 2518 px; 0 px unassigned. Largest channel difference 193.",
      removalTrigger: "permanent",
      state: "tabs",
      pixels: {
        "w412-touch-dpr1.5-s2": { v138Size: "594x627", kitSize: "594x627", v138Sha256: "22d6c4655ebf1c94c2c32ec70034a077af699602a461b07c6e84f959f98ea6a2", kitSha256: "5be3c298df719e7da8a53f3f3040f4de611400b4d05de2d5268536864a3e496e" },
      },
    },
    {
      id: "a206-tabs-pixels-13",
      ruling: A206,
      cause: "J3Status in the import line, plain instead of violet (A71 (1), decision 293): 2675 px; v1.38's scroll bar at rest, which J3ScrollArea hides on touch (A71 (2)+(3), decision 134): 3820 px; 0 px unassigned. Largest channel difference 193.",
      removalTrigger: "permanent",
      state: "tabs",
      pixels: {
        "w412-touch-dpr2-s2": { v138Size: "792x836", kitSize: "792x836", v138Sha256: "54d5dc8fb7d7850b060e3c9b71c50f7a670db0414f4aec7449d654ba6fcdda8d", kitSha256: "5443c0352d30339406d7df41240c6addb02ecde708e1427eecbc885a9415aa7d" },
      },
    },
    ...["rest", "folded"].flatMap((state) =>
      [1280, 1440].map((width) => ({
        id: `a54-a55-${state}-w${width}-dpr1-5-s2-shift`,
        ruling:
          "Analyst A54 + A55.1: 1-device-pixel vertical compositor shift at DPR 1.5 scale 2 (v1.38 div.viewport shifted by dy 0.53125 CSS px; 0 changed pixels after dy +1 shift)",
        cause:
          "At DPR 1.5 scale 2, v1.38's scroll container shifts by 0.53125 CSS px to align on an even step, rasterising the whole code block 1 device pixel lower than the unshifted kit crop; every value, rect, and shifted overlap pixel matches (0 changed).",
        removalTrigger: "permanent",
        state,
        width,
        dpr: 1.5,
        scale: 2,
        touch: false,
        shift: { dx: 0, dy: 1 },
      })),
    ),
  ],
};
