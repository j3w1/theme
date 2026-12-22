// J3ImageViewer against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C5 row 6: Gallery · fit mode, Loading and Error in #states, with the inventory's exact items.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-img-viewer`;
const image = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const kit = "#parity-at > .j3-image-viewer";

const items = [
  {
    id: "img-1",
    title: "Carton lot HL-14 · Bay 4 intake",
    src: image(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">
  <rect width="640" height="420" fill="#0d0707"/>
  <rect x="28" y="24" width="584" height="372" fill="#0d0707" stroke="#482b2b" stroke-width="2"/>
  <g stroke="#e99499" stroke-width="2" fill="none" stroke-linejoin="round">
    <path d="M120 140L320 68L520 140L320 212Z"/>
    <path d="M120 140V304L320 376V212"/>
    <path d="M520 140V304L320 376"/>
    <path d="M220 104L420 176V250" stroke="#b06f73"/>
  </g>
  <rect x="148" y="218" width="110" height="54" fill="#000" stroke="#f73f35" stroke-width="1.5"/>
  <text x="160" y="240" fill="#f4eeee" font-family="monospace" font-size="13" font-weight="700">LOT HL-14</text>
  <text x="160" y="258" fill="#82d9a0" font-family="monospace" font-size="11">42 CARTONS</text>
  <text x="48" y="54" fill="#ffa2a7" font-family="monospace" font-size="12">WAREHOUSE INTAKE · BAY 4 · 14:02</text>
</svg>`),
    alt: "Warehouse carton lot HL-14 outline with 42 cartons tag",
    meta: {"Dimensions": "1,920 × 1,260 px", "Size": "318 KB", "Format": "JPG (simulated)", "Captured": "Dec 14 · 14:02", "Source": "North Pier Bay 4", "Redaction": "None required"},
  },
  {
    id: "img-2",
    title: "Receipt R12 · Bank credit slip",
    src: image(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
  <rect width="320" height="200" fill="#0d0707"/>
  <rect x="26" y="14" width="268" height="172" fill="#0d0707" stroke="#482b2b"/>
  <rect x="40" y="28" width="110" height="7" fill="#f4eeee"/>
  <rect x="40" y="44" width="240" height="1" fill="#241414"/>
  <g fill="#241414">
    <rect x="40" y="56" width="76" height="16"/><rect x="122" y="56" width="158" height="16"/>
    <rect x="40" y="78" width="76" height="16"/><rect x="122" y="78" width="158" height="16"/>
    <rect x="40" y="100" width="76" height="16"/><rect x="122" y="100" width="158" height="16"/>
  </g>
  <rect x="130" y="61" width="90" height="5" fill="#ffa2a7" opacity="0.75"/>
  <rect x="130" y="83" width="118" height="5" fill="#82d9a0" opacity="0.85"/>
  <rect x="130" y="105" width="72" height="5" fill="#f4eeee" opacity="0.7"/>
  <circle cx="242" cy="148" r="20" fill="none" stroke="#82d9a0" stroke-width="1.5" opacity="0.75"/>
  <path d="M234 148l5 5 11-11" fill="none" stroke="#82d9a0" stroke-width="2" stroke-linecap="round"/>
</svg>`),
    alt: "Incoming bank credit slip preview for Bramblequay Freight Ltd",
    meta: {"Dimensions": "1,600 × 1,000 px", "Size": "214 KB", "Format": "PNG (simulated)", "Captured": "Dec 14 · 14:08", "Source": "Coralbay Sample Bank", "Redaction": "Account masked •••• 9034"},
  },
  {
    id: "img-3",
    title: "Settlement summary · Cover page",
    src: image(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
  <rect width="320" height="200" fill="#0d0707"/>
  <rect x="34" y="16" width="252" height="168" fill="#160b0b" stroke="#482b2b" stroke-width="1"/>
  <rect x="50" y="30" width="96" height="8" rx="1" fill="#f4eeee"/>
  <rect x="210" y="30" width="58" height="8" rx="1" fill="#f73f35" opacity="0.75"/>
  <rect x="50" y="48" width="218" height="2" fill="#482b2b"/>
  <rect x="50" y="60" width="140" height="6" rx="1" fill="#ffa2a7" opacity="0.7"/>
  <rect x="50" y="74" width="180" height="5" rx="1" fill="#b06f73" opacity="0.6"/>
  <rect x="50" y="92" width="218" height="28" fill="#0d0707" stroke="#241414"/>
  <rect x="60" y="102" width="84" height="6" rx="1" fill="#82d9a0" opacity="0.8"/>
  <rect x="196" y="102" width="60" height="6" rx="1" fill="#f4eeee" opacity="0.85"/>
  <rect x="50" y="132" width="120" height="5" rx="1" fill="#b06f73" opacity="0.5"/>
  <rect x="50" y="146" width="160" height="5" rx="1" fill="#b06f73" opacity="0.4"/>
  <rect x="50" y="160" width="92" height="5" rx="1" fill="#b06f73" opacity="0.4"/>
</svg>`),
    alt: "Settlement summary cover page preview",
    meta: {"Dimensions": "1,240 × 1,754 px", "Size": "186 KB", "Format": "PNG preview", "Captured": "Dec 14 · 13:55", "Source": "Case HL-2026-14", "Redaction": "Safe preview"},
  },
];

// PINS START: exact differences, generated from a hosted report
const A35_2 = {
  ruling: "A35.2 (A195, decision 287): the error group is centred with its glyph above the text; v1.38's centring rule targets .j3-error but the mockup renders .j3-notice.error, so it misses",
  cause: "v1.38's error misses its own centring rule and stays a row; the kit's centred group has another height (A35.2).",
  removalTrigger: "permanent",
};
const MISSING_SHORTCUTS = {
  ruling: "A195, A202 (#581): v1.38's toolbar has a \"?\" button that opens the shortcuts sheet; the kit gets it with J3ShortcutsDialog (#394)",
  cause: "The \"?\" is missing until #581, so the toolbar's other buttons sit elsewhere or wrap.",
  removalTrigger: 581,
};
// PINS END

export default {
  id: "j3imageviewer",
  route: "/components/j3imageviewer/",
  v138: { hash: "j3imageviewer" },
  kit: {
    fixture: "/tests/browser/parity-image-viewer.ts",
    component: "J3ImageViewer",
    width: "container",
    props: {},
  },
  // Parts must exist in every state, and only the root does; the crop compares the rest.
  parts: {
    root: ":scope",
  },
  states: {
    gallery: { inventory: "Gallery · fit mode", drive: "rest", v138: unit(1), kit, props: { items, modelValue: 0 },
      parts: { bar: ".dv-bar, .j3-image-viewer-bar", icon: ":is(.dv-bar, .j3-image-viewer-bar) > :first-child svg", previous: "[aria-label='Previous image']", "previous-icon": "[aria-label='Previous image'] svg" } },
    loading: { inventory: "Loading", drive: "rest", v138: unit(2), kit, props: { loading: true } },
    error: { inventory: "Error", drive: "rest", v138: unit(3), kit, props: { error: "Image failed to decode." } },
  },
  allow: [
    { id: "a35-2-error-root-height-w412-s0-8", ...A35_2, state: "error", width: 412, scale: 0.8, part: "root", property: "height", v138: 92.40625, kit: 116.40625 },
    { id: "a35-2-error-root-height-w412-s1", ...A35_2, state: "error", width: 412, scale: 1, part: "root", property: "height", v138: 100, kit: 124 },
    { id: "a35-2-error-root-height-w412-s1-15", ...A35_2, state: "error", width: 412, scale: 1.15, part: "root", property: "height", v138: 105.703125, kit: 129.703125 },
    { id: "a35-2-error-root-height-w412-s1-3", ...A35_2, state: "error", width: 412, scale: 1.3, part: "root", property: "height", v138: 111.40625, kit: 135.40625 },
    { id: "a35-2-error-root-height-w412-s2", ...A35_2, state: "error", width: 412, scale: 2, part: "root", property: "height", v138: 214, kit: 198 },
    { id: "a35-2-error-root-height-w1024-s0-8", ...A35_2, state: "error", width: 1024, scale: 0.8, part: "root", property: "height", v138: 92.40625, kit: 116.40625 },
    { id: "a35-2-error-root-height-w1024-s1", ...A35_2, state: "error", width: 1024, scale: 1, part: "root", property: "height", v138: 100, kit: 124 },
    { id: "a35-2-error-root-height-w1024-s1-15", ...A35_2, state: "error", width: 1024, scale: 1.15, part: "root", property: "height", v138: 105.703125, kit: 129.703125 },
    { id: "a35-2-error-root-height-w1024-s1-3", ...A35_2, state: "error", width: 1024, scale: 1.3, part: "root", property: "height", v138: 111.40625, kit: 135.40625 },
    { id: "a35-2-error-root-height-w1024-s2", ...A35_2, state: "error", width: 1024, scale: 2, part: "root", property: "height", v138: 138, kit: 162 },
    { id: "a35-2-error-root-height-w1280-s0-8", ...A35_2, state: "error", width: 1280, scale: 0.8, part: "root", property: "height", v138: 92.40625, kit: 116.40625 },
    { id: "a35-2-error-root-height-w1280-s1", ...A35_2, state: "error", width: 1280, scale: 1, part: "root", property: "height", v138: 100, kit: 124 },
    { id: "a35-2-error-root-height-w1280-s1-15", ...A35_2, state: "error", width: 1280, scale: 1.15, part: "root", property: "height", v138: 105.703125, kit: 129.703125 },
    { id: "a35-2-error-root-height-w1280-s1-3", ...A35_2, state: "error", width: 1280, scale: 1.3, part: "root", property: "height", v138: 111.40625, kit: 135.40625 },
    { id: "a35-2-error-root-height-w1280-s2", ...A35_2, state: "error", width: 1280, scale: 2, part: "root", property: "height", v138: 138, kit: 162 },
    { id: "a35-2-error-root-height-w1440-s0-8", ...A35_2, state: "error", width: 1440, scale: 0.8, part: "root", property: "height", v138: 92.40625, kit: 116.40625 },
    { id: "a35-2-error-root-height-w1440-s1", ...A35_2, state: "error", width: 1440, scale: 1, part: "root", property: "height", v138: 100, kit: 124 },
    { id: "a35-2-error-root-height-w1440-s1-15", ...A35_2, state: "error", width: 1440, scale: 1.15, part: "root", property: "height", v138: 105.703125, kit: 129.703125 },
    { id: "a35-2-error-root-height-w1440-s1-3", ...A35_2, state: "error", width: 1440, scale: 1.3, part: "root", property: "height", v138: 111.40625, kit: 135.40625 },
    { id: "a35-2-error-root-height-w1440-s2", ...A35_2, state: "error", width: 1440, scale: 2, part: "root", property: "height", v138: 138, kit: 162 },
    { id: "missing-shortcuts-gallery-root-height-w412-tfalse-s0-8", ...MISSING_SHORTCUTS, state: "gallery", width: 412, touch: false, scale: 0.8, part: "root", property: "height", v138: 602.40625, kit: 574.40625 },
    { id: "missing-shortcuts-gallery-bar-height-w412-tfalse-s0-8", ...MISSING_SHORTCUTS, state: "gallery", width: 412, touch: false, scale: 0.8, part: "bar", property: "height", v138: 95.40625, kit: 67.40625 },
    { id: "missing-shortcuts-gallery-root-height-w412-ttrue-s0-8", ...MISSING_SHORTCUTS, state: "gallery", width: 412, touch: true, scale: 0.8, part: "root", property: "height", v138: 565.21875, kit: 537.21875 },
    { id: "missing-shortcuts-gallery-bar-height-w412-ttrue-s0-8", ...MISSING_SHORTCUTS, state: "gallery", width: 412, touch: true, scale: 0.8, part: "bar", property: "height", v138: 95.40625, kit: 67.40625 },
    { id: "missing-shortcuts-gallery-root-height-w1280-tfalse-s1-15", ...MISSING_SHORTCUTS, state: "gallery", width: 1280, touch: false, scale: 1.15, part: "root", property: "height", v138: 514.109375, kit: 485.40625 },
    { id: "missing-shortcuts-gallery-bar-height-w1280-tfalse-s1-15", ...MISSING_SHORTCUTS, state: "gallery", width: 1280, touch: false, scale: 1.15, part: "bar", property: "height", v138: 73.703125, kit: 45 },
    { id: "missing-shortcuts-gallery-root-height-w1440-tfalse-s1-15", ...MISSING_SHORTCUTS, state: "gallery", width: 1440, touch: false, scale: 1.15, part: "root", property: "height", v138: 514.109375, kit: 485.40625 },
    { id: "missing-shortcuts-gallery-bar-height-w1440-tfalse-s1-15", ...MISSING_SHORTCUTS, state: "gallery", width: 1440, touch: false, scale: 1.15, part: "bar", property: "height", v138: 73.703125, kit: 45 },
    { id: "a35-2-error-pixels", ...A35_2, state: "error", pixels: {
      "w1024-dpr1-s0.8": { v138Size: "748x100", kitSize: "748x124", v138Sha256: "90925fdcc1ed0415020dbcdd80c05ce3c13cc2a5d9c027a608b54950b87a2b77", kitSha256: "6f70317b5e26e9ffdacb2896223a799f8eb480291918b38fea2bea148a85cc52" },
      "w1024-dpr1-s1": { v138Size: "748x108", kitSize: "748x132", v138Sha256: "5387bfb817841bb01f1c7d26ea59544697462b7946a1798d7839d2d103f2030d", kitSha256: "a79a9fbeac14fd9a38e633eee6783e6b7b466bc2525d62301718228f2eea8313" },
      "w1024-dpr1-s1.15": { v138Size: "748x113", kitSize: "748x137", v138Sha256: "69284986a033e1c47cddfb7db53ad34fc679d54e1f15118c233a7e2f9177024a", kitSha256: "484a2acfcbbcf459299f5cc21213ddd6c477d1f438404b849668aaf048b26577" },
      "w1024-dpr1-s1.3": { v138Size: "748x119", kitSize: "748x143", v138Sha256: "064a70cfb1794b4c8679213db8e8c7d672c04099fc24039c22db0d666c1121a4", kitSha256: "5f12ec3bc1f275c45ae0ed7bdc794093643b23176c5f81f83d731aaaa27e0663" },
      "w1024-dpr1-s2": { v138Size: "748x146", kitSize: "748x170", v138Sha256: "45ddcf3b079aefec46a56f4daaf275eb33283dbd53a9b40d4c65f797ca9441f7", kitSha256: "bb2ba1ac50278fa523b744d8bd5955fb07d1d3f2698edbae1ad7b7c8e86b3109" },
      "w1024-dpr1.25-s0.8": { v138Size: "935x125", kitSize: "935x155", v138Sha256: "0a7ec333076025e5843716c5e8c820cda795e4a6b71694cd7591c8207da4c1df", kitSha256: "746e89d0d0322168ec243af0924919b3564c88f1845c14d96c2a60e2339ba272" },
      "w1024-dpr1.25-s1": { v138Size: "935x135", kitSize: "935x165", v138Sha256: "5e42732195b364071dccc80cc2113f0b0efe6a81963bb0cda8c2e526af80a7b8", kitSha256: "ed227b86857edf1517bcd128eb7253bac924840fc50646ccdafd92c203d4dd0d" },
      "w1024-dpr1.25-s1.15": { v138Size: "935x141", kitSize: "935x171", v138Sha256: "bd0a2e3732376ba16dab071404ed3c58a2cb337ae9adfd988b8cb057cfbd6930", kitSha256: "9e387fb2b7847c4f190406fa9b1ca1fe3f24bf30776c8f32d37bd4b087c5b7ca" },
      "w1024-dpr1.25-s1.3": { v138Size: "935x149", kitSize: "935x179", v138Sha256: "5969a6875e7a2818a38645ecabe660ead0df436a4ef0bf89fa582b4803a2ca97", kitSha256: "46d0b35c866d439ed52c586207e9c26730d40bb4cb4b38c5f65fbf84def6f6fc" },
      "w1024-dpr1.25-s2": { v138Size: "935x183", kitSize: "935x213", v138Sha256: "fa657efae68b11a4925106c006b643b99412f37200f71548e586239e51c3ce22", kitSha256: "1503bc8c55ffbd139b5a4417478dad70324801e34c1c1c2039711257282c1b47" },
      "w1024-dpr1.5-s0.8": { v138Size: "1122x150", kitSize: "1122x186", v138Sha256: "5c9bc76dd41041fe7791521216a4446e39c9ce5378ba1bd8cca5efa3f9d0c668", kitSha256: "bd8da13764f038299be46b34d29964fabba889ef6d526f1adcb1db6f9fd3948c" },
      "w1024-dpr1.5-s1": { v138Size: "1122x162", kitSize: "1122x198", v138Sha256: "8b2b720b07d85a02d3f48a1c53dfba536eb417d7bc381e668b75cc40127733ed", kitSha256: "bee8c7c95f15f5435bfef1680982753de7e797223f3e37ce349ced6ac9c488b8" },
      "w1024-dpr1.5-s1.15": { v138Size: "1122x170", kitSize: "1122x206", v138Sha256: "5998fe2147bda778eccfb2bfa9ecfa7b440e5b8bf96e40f8b54ca957eddd363f", kitSha256: "00f2af06409c1cfc23c6a5be1b5f890ee3550966fd529d4188ba4d808e43c028" },
      "w1024-dpr1.5-s1.3": { v138Size: "1122x179", kitSize: "1122x215", v138Sha256: "c4c924301b1be49a4da5de6f7df9db2a20ac81e13703442e0f557212c28f3132", kitSha256: "bb9803cc064e08dd64b905bd2ef6fdbf277e347a6b1b0f76957317328f6df013" },
      "w1024-dpr1.5-s2": { v138Size: "1122x219", kitSize: "1122x255", v138Sha256: "5d8ac6c9faac0406c0b71a4a6a6b4528fb86b41581e0b7f936e2c6f0c1c978d9", kitSha256: "7f5280b613d686e55514c97aa4a73e87a6a2b1bec5a441b0b6c39e5cc9042ef2" },
      "w1024-dpr2-s0.8": { v138Size: "1496x200", kitSize: "1496x248", v138Sha256: "b1dd931e0ce6288ad4c54b17f9ddb3e7eaa568a84b7501d1fd29c5273ea78bcc", kitSha256: "7699410f9de8c2e028dc3c2a19d9cc64a17166021bb48bf4c0cf2c0d0670f437" },
      "w1024-dpr2-s1": { v138Size: "1496x216", kitSize: "1496x264", v138Sha256: "e3e0b68ee05e93841e713728e8a6a3bdd53101b66549912af2041b8f64e6a0ac", kitSha256: "cca7751cfac55a9fa997e0771ad65af31e306c529b18779a95aaedb216364c2f" },
      "w1024-dpr2-s1.15": { v138Size: "1496x226", kitSize: "1496x274", v138Sha256: "1564a9e498f42a3fbd8c002280022fcda751c04702b5bf67bc17bd8ae42720d3", kitSha256: "b9ed55e291a804653d6ce9d059bd06145598bfd52c30e9b4740e3b373b72714a" },
      "w1024-dpr2-s1.3": { v138Size: "1496x238", kitSize: "1496x286", v138Sha256: "9a243241d572c383ca5af7eb82c4d951ee8c036e6efab0593f5c0c3907726ef4", kitSha256: "3e056deded26f67e16472a5c49573ee2b7be1a9ac38adac7b91f13ab69b7c38e" },
      "w1024-dpr2-s2": { v138Size: "1496x292", kitSize: "1496x340", v138Sha256: "75a5e3df5395ec3dea447773c11a469e16a57ae047272fd98a0ba16fd9e0f960", kitSha256: "b799e960c8fc537faa5fdb545aa71854369152d3a022b135203c489e86276f24" },
      "w1280-dpr1-s0.8": { v138Size: "768x100", kitSize: "768x124", v138Sha256: "54ba5d09371e97828a60853f5befb0a0964bddaa63cce6da000a8efd2fcf4d51", kitSha256: "021e475d3c0a8f01db6844e800f0265a8d3faf3a65df9b91bd83d1a5718ac967" },
      "w1280-dpr1-s1": { v138Size: "768x108", kitSize: "768x132", v138Sha256: "251479e5555602b85cc34300930aa1978d5939feecc309b64dd7c0403f9cd273", kitSha256: "d18aa642fb38554894c3600e0c8e67f27390e684055ce18c515a10c3cbfc7022" },
      "w1280-dpr1-s1.15": { v138Size: "768x113", kitSize: "768x137", v138Sha256: "42227f604edabd0d9159232f887d6fd34f105d23b9cb0d935271deb0fb9caa04", kitSha256: "15eaea62fa5f70d29e26c394c2e153a5a3a74c98ef4d05b96ba8e32e31469bdd" },
      "w1280-dpr1-s1.3": { v138Size: "768x119", kitSize: "768x143", v138Sha256: "b1b14d301ec5b8295caf9dcf0e5425085764e5b09f88978e7dfd2d9a88ffd4bf", kitSha256: "081416c9e03af4e3195510dc098b8a330a8503f43e8fa8c5ab4ec1117c57997b" },
      "w1280-dpr1-s2": { v138Size: "768x146", kitSize: "768x170", v138Sha256: "deba02b991e5256a60e564efc1cbba7389c226bf7df9c4ddda9083ae728b0683", kitSha256: "7a1a9fac8ff190a23cfbab38a43af0c7f889df3d278f63e21909e1901b72f3d8" },
      "w1280-dpr1.25-s0.8": { v138Size: "960x125", kitSize: "960x155", v138Sha256: "f311f37fb35aee942e927f36ee370a4c8cb25a3ffcc7c8e1c5c15a332663bb05", kitSha256: "cfa73a30db4bd24292a31e57fbb748758734f4af6c55967d4efb668752602b3d" },
      "w1280-dpr1.25-s1": { v138Size: "960x135", kitSize: "960x165", v138Sha256: "fae8339e0760ec3d9fae190278c0a6ff2571a0aa792badff65c34c6e6c7bbf5b", kitSha256: "e90a260837f745b119cd07be0cd7793e4742d9a2bc5b010881ebf6d2200e27c8" },
      "w1280-dpr1.25-s1.15": { v138Size: "960x141", kitSize: "960x171", v138Sha256: "8490bac2d74ba69afef8a104d865a594a4a721818b58f0232dae66bc51a3830f", kitSha256: "bec8c493755be58d614d6fc37d6c01b318903a807588e037760ca509166a0a23" },
      "w1280-dpr1.25-s1.3": { v138Size: "960x149", kitSize: "960x179", v138Sha256: "b26163ba04f3ebe6efbd767f13ba1361086c93f8487730d12ee6227c0e10f3d9", kitSha256: "89aa863abb314edbcb132b8489136c956c49e74b2c1157b958cf940ec9e6f8f1" },
      "w1280-dpr1.25-s2": { v138Size: "960x183", kitSize: "960x213", v138Sha256: "4e90860cabdad03a250d4932ba1bcacb26a458dd1e9473b164df29ac888e1996", kitSha256: "0845e64b4d1f719ec05f77d264a7a0165231c4e31c5624de30d0a81655ba7139" },
      "w1280-dpr1.5-s0.8": { v138Size: "1152x150", kitSize: "1152x186", v138Sha256: "6b6fcb1fce4c27e4cd2b81bbebe7afa329097176f1fd31e6091d64b4523e2171", kitSha256: "2b39ec48dfb338311f5901936a979a91ba3cac75aa2735475758ca2e48e88045" },
      "w1280-dpr1.5-s1": { v138Size: "1152x162", kitSize: "1152x198", v138Sha256: "a20630edd7438fea5d43df3abb9966f94d07d16719a222b76c89fc9b82edf040", kitSha256: "5b2b3763eb6751106132dc65635e69eaedc712a68422b5267826a0dd26437da2" },
      "w1280-dpr1.5-s1.15": { v138Size: "1152x170", kitSize: "1152x206", v138Sha256: "bf6c23bdba3c4236162bccdc9d2da600be4aa4587975911f72fd895ba9bcd75a", kitSha256: "8f4f7779179bc85ff486ef51057b123953b76613bbaa2d4765352779758a85a3" },
      "w1280-dpr1.5-s1.3": { v138Size: "1152x179", kitSize: "1152x215", v138Sha256: "ed4e615610eac296db1aa9a8960845bd02f01dcfe5a879fabae2116062b86017", kitSha256: "08d4ed8acd55ec3e88ee8de37165f6b13d191dd38e51a7cb3bb7a9c0d5f264f1" },
      "w1280-dpr1.5-s2": { v138Size: "1152x219", kitSize: "1152x255", v138Sha256: "c22bc9be973039f17a9c773fed966bca16d7e91a83c5ac14585b62b16d9f99b5", kitSha256: "614f388b35d66eed543ada5678bb96ed08d3787763e642663319e606e37b0521" },
      "w1280-dpr2-s0.8": { v138Size: "1536x200", kitSize: "1536x248", v138Sha256: "c7968743659bd2ec451cf020fb3745398bc0ddd85fa9a75c73073a58e30515c5", kitSha256: "3dc2877f11fc12dd597f49ad9facd4dab6fffca0362964c212afc35c842631f7" },
      "w1280-dpr2-s1": { v138Size: "1536x216", kitSize: "1536x264", v138Sha256: "97197cab52b6b575a6d8c0f53a7ec7fd41516c7ce3a1495ecce208e6e4b2eafd", kitSha256: "dff91836f78ba9e1c4beaa8458b0e17116cf7622ddbf9fe0a27c00a3b1b61f84" },
      "w1280-dpr2-s1.15": { v138Size: "1536x226", kitSize: "1536x274", v138Sha256: "c979b1b8747e529d309042313bf400101dea46dc1fc966b40b0add71c16e2317", kitSha256: "53d10837a15cae518e7873bfff27386aa27ac9618861becd48aaa47afd6bc8b1" },
      "w1280-dpr2-s1.3": { v138Size: "1536x238", kitSize: "1536x286", v138Sha256: "9bb3b8eae607f4dd35848c130c2b5092105a6d2ce86a8c41fdef34fbc75c8ad3", kitSha256: "d9191fff5d5c7283378e92ecda415af6648c6e772ca2fd273c75f9d98de6c8a9" },
      "w1280-dpr2-s2": { v138Size: "1536x292", kitSize: "1536x340", v138Sha256: "4e3d10d9e50ab975de211628dc57100b187acdf8d9d1394001570b791739fa82", kitSha256: "3b227b0802fad00ee915d0cd0007bed8a9931a486b4435824042b487640f5a9c" },
      "w1440-dpr1-s0.8": { v138Size: "768x100", kitSize: "768x124", v138Sha256: "54ba5d09371e97828a60853f5befb0a0964bddaa63cce6da000a8efd2fcf4d51", kitSha256: "021e475d3c0a8f01db6844e800f0265a8d3faf3a65df9b91bd83d1a5718ac967" },
      "w1440-dpr1-s1": { v138Size: "768x108", kitSize: "768x132", v138Sha256: "251479e5555602b85cc34300930aa1978d5939feecc309b64dd7c0403f9cd273", kitSha256: "d18aa642fb38554894c3600e0c8e67f27390e684055ce18c515a10c3cbfc7022" },
      "w1440-dpr1-s1.15": { v138Size: "768x113", kitSize: "768x137", v138Sha256: "42227f604edabd0d9159232f887d6fd34f105d23b9cb0d935271deb0fb9caa04", kitSha256: "15eaea62fa5f70d29e26c394c2e153a5a3a74c98ef4d05b96ba8e32e31469bdd" },
      "w1440-dpr1-s1.3": { v138Size: "768x119", kitSize: "768x143", v138Sha256: "b1b14d301ec5b8295caf9dcf0e5425085764e5b09f88978e7dfd2d9a88ffd4bf", kitSha256: "081416c9e03af4e3195510dc098b8a330a8503f43e8fa8c5ab4ec1117c57997b" },
      "w1440-dpr1-s2": { v138Size: "768x146", kitSize: "768x170", v138Sha256: "deba02b991e5256a60e564efc1cbba7389c226bf7df9c4ddda9083ae728b0683", kitSha256: "7a1a9fac8ff190a23cfbab38a43af0c7f889df3d278f63e21909e1901b72f3d8" },
      "w1440-dpr1.25-s0.8": { v138Size: "960x125", kitSize: "960x155", v138Sha256: "f311f37fb35aee942e927f36ee370a4c8cb25a3ffcc7c8e1c5c15a332663bb05", kitSha256: "cfa73a30db4bd24292a31e57fbb748758734f4af6c55967d4efb668752602b3d" },
      "w1440-dpr1.25-s1": { v138Size: "960x135", kitSize: "960x165", v138Sha256: "fae8339e0760ec3d9fae190278c0a6ff2571a0aa792badff65c34c6e6c7bbf5b", kitSha256: "e90a260837f745b119cd07be0cd7793e4742d9a2bc5b010881ebf6d2200e27c8" },
      "w1440-dpr1.25-s1.15": { v138Size: "960x141", kitSize: "960x171", v138Sha256: "8490bac2d74ba69afef8a104d865a594a4a721818b58f0232dae66bc51a3830f", kitSha256: "bec8c493755be58d614d6fc37d6c01b318903a807588e037760ca509166a0a23" },
      "w1440-dpr1.25-s1.3": { v138Size: "960x149", kitSize: "960x179", v138Sha256: "b26163ba04f3ebe6efbd767f13ba1361086c93f8487730d12ee6227c0e10f3d9", kitSha256: "89aa863abb314edbcb132b8489136c956c49e74b2c1157b958cf940ec9e6f8f1" },
      "w1440-dpr1.25-s2": { v138Size: "960x183", kitSize: "960x213", v138Sha256: "4e90860cabdad03a250d4932ba1bcacb26a458dd1e9473b164df29ac888e1996", kitSha256: "0845e64b4d1f719ec05f77d264a7a0165231c4e31c5624de30d0a81655ba7139" },
      "w1440-dpr1.5-s0.8": { v138Size: "1152x150", kitSize: "1152x186", v138Sha256: "6b6fcb1fce4c27e4cd2b81bbebe7afa329097176f1fd31e6091d64b4523e2171", kitSha256: "2b39ec48dfb338311f5901936a979a91ba3cac75aa2735475758ca2e48e88045" },
      "w1440-dpr1.5-s1": { v138Size: "1152x162", kitSize: "1152x198", v138Sha256: "a20630edd7438fea5d43df3abb9966f94d07d16719a222b76c89fc9b82edf040", kitSha256: "5b2b3763eb6751106132dc65635e69eaedc712a68422b5267826a0dd26437da2" },
      "w1440-dpr1.5-s1.15": { v138Size: "1152x170", kitSize: "1152x206", v138Sha256: "bf6c23bdba3c4236162bccdc9d2da600be4aa4587975911f72fd895ba9bcd75a", kitSha256: "8f4f7779179bc85ff486ef51057b123953b76613bbaa2d4765352779758a85a3" },
      "w1440-dpr1.5-s1.3": { v138Size: "1152x179", kitSize: "1152x215", v138Sha256: "ed4e615610eac296db1aa9a8960845bd02f01dcfe5a879fabae2116062b86017", kitSha256: "08d4ed8acd55ec3e88ee8de37165f6b13d191dd38e51a7cb3bb7a9c0d5f264f1" },
      "w1440-dpr1.5-s2": { v138Size: "1152x219", kitSize: "1152x255", v138Sha256: "c22bc9be973039f17a9c773fed966bca16d7e91a83c5ac14585b62b16d9f99b5", kitSha256: "614f388b35d66eed543ada5678bb96ed08d3787763e642663319e606e37b0521" },
      "w1440-dpr2-s0.8": { v138Size: "1536x200", kitSize: "1536x248", v138Sha256: "c7968743659bd2ec451cf020fb3745398bc0ddd85fa9a75c73073a58e30515c5", kitSha256: "3dc2877f11fc12dd597f49ad9facd4dab6fffca0362964c212afc35c842631f7" },
      "w1440-dpr2-s1": { v138Size: "1536x216", kitSize: "1536x264", v138Sha256: "97197cab52b6b575a6d8c0f53a7ec7fd41516c7ce3a1495ecce208e6e4b2eafd", kitSha256: "dff91836f78ba9e1c4beaa8458b0e17116cf7622ddbf9fe0a27c00a3b1b61f84" },
      "w1440-dpr2-s1.15": { v138Size: "1536x226", kitSize: "1536x274", v138Sha256: "c979b1b8747e529d309042313bf400101dea46dc1fc966b40b0add71c16e2317", kitSha256: "53d10837a15cae518e7873bfff27386aa27ac9618861becd48aaa47afd6bc8b1" },
      "w1440-dpr2-s1.3": { v138Size: "1536x238", kitSize: "1536x286", v138Sha256: "9bb3b8eae607f4dd35848c130c2b5092105a6d2ce86a8c41fdef34fbc75c8ad3", kitSha256: "d9191fff5d5c7283378e92ecda415af6648c6e772ca2fd273c75f9d98de6c8a9" },
      "w1440-dpr2-s2": { v138Size: "1536x292", kitSize: "1536x340", v138Sha256: "4e3d10d9e50ab975de211628dc57100b187acdf8d9d1394001570b791739fa82", kitSha256: "3b227b0802fad00ee915d0cd0007bed8a9931a486b4435824042b487640f5a9c" },
      "w412-dpr1-s0.8": { v138Size: "392x100", kitSize: "392x124", v138Sha256: "c5cd1257f93ebd8a14ec11d82b0b8e224d62855416bf466f2da4fa202780dfc5", kitSha256: "844918744f7d875978b0ef1c67390bc6028b3a146fd3315c90a196cdc95b40c5" },
      "w412-dpr1-s1": { v138Size: "392x108", kitSize: "392x132", v138Sha256: "67a270d65aa55c06cbe9e20f9eb501ec1a6e9206de25c40b8c6707804474b4e2", kitSha256: "206ffcd11fd7b62938559081ee3aba4528b940a237f32a37341a60ffd99d68fb" },
      "w412-dpr1-s1.15": { v138Size: "392x113", kitSize: "392x137", v138Sha256: "6285a27ef73bb66f10059325e4cc300be4712a51f8271c26683693064ea8b11c", kitSha256: "42d45f9cde84426072459ae6fe90ce3940313efc1102f3032e0cb4565e6a5f71" },
      "w412-dpr1-s1.3": { v138Size: "392x119", kitSize: "392x143", v138Sha256: "5572ecab4d6f2674e91ef587720ce0d42eb0502102bb49cfb7d3822a82af802b", kitSha256: "9da0ee6b6237329c9342b09fbe5b052eb107a9a2413394e22d9d517ea6ef9b2a" },
      "w412-dpr1-s2": { v138Size: "392x222", kitSize: "392x206", v138Sha256: "9fe4cd3b377d87596faf054a6576507d6324a14910dc30c95b45c3bd2a0ab87c", kitSha256: "f13d23e26dca286b713d0f0af840590eaac913119cfc3d55c1630092b32a18ef" },
      "w412-dpr1.25-s0.8": { v138Size: "490x125", kitSize: "490x155", v138Sha256: "66d7bd63d109e9c6e0f9435404cabf92e74e371e88933254dea1dd2676c0e31b", kitSha256: "ab91b079ee1c5c8a99e075b62f172981b63245ed446ea5280479cdeeeac01878" },
      "w412-dpr1.25-s1": { v138Size: "490x135", kitSize: "490x165", v138Sha256: "7d5eac7cca193ac64863942c9da92f71f1238b6e0a6af4a03fc68503f96ae552", kitSha256: "21f037b7ac1cea8f4ba4b99cfceb7651d60924e506bfbaee0e5ee2dc1753bace" },
      "w412-dpr1.25-s1.15": { v138Size: "490x141", kitSize: "490x171", v138Sha256: "8bc727de0fa20fb561a69f4da8606d7771015943516fa2f7481029446eb386a1", kitSha256: "11a257cd29c73b05a2f8db61f2173c58b550ecb1c8d3e2a5da0fc1e66c230cb0" },
      "w412-dpr1.25-s1.3": { v138Size: "490x149", kitSize: "490x179", v138Sha256: "fb04b6be797912c447aa2ceb9cf99a826e5dcd64471feb8d8e603c9a1d03165e", kitSha256: "a7915f866b94c5c7c758bc85c90bead6a560bba9df165eb1758f16edd8a0d6c1" },
      "w412-dpr1.25-s2": { v138Size: "490x278", kitSize: "490x258", v138Sha256: "51b53302fcc9bc5b4b13a43cb6e8e323b7ecb3962a6949df6405015170ebd5e7", kitSha256: "63df259af0186fcfc655c8881249ec0dd7a47b10470bb0969c183e4eadda9830" },
      "w412-dpr1.5-s0.8": { v138Size: "588x150", kitSize: "588x186", v138Sha256: "7bd699e92306a9e721ef6f1b14b2bc93bdd5f56a002cb969146d8424d2ca0ae4", kitSha256: "fa69308df771224866910107145bf11caa179afdc4aaf71e77bb27c269be504f" },
      "w412-dpr1.5-s1": { v138Size: "588x162", kitSize: "588x198", v138Sha256: "f6d9b5f468cd287bc64d5e26f5448beecc396101beb2bb8a63f0d3e902aecc13", kitSha256: "6dbb1690eaa060aca3cc3fc69b74ef82dc6880ac5f2716c64c1527df6ba402ef" },
      "w412-dpr1.5-s1.15": { v138Size: "588x170", kitSize: "588x206", v138Sha256: "dc31d0d97a65b54cc330e9f446a2a98075f5ccccc5221fe134c701918b780156", kitSha256: "b63f64889e62c99f14f67a5ece103de4b0dfc212c009e04c349dd6fb6169b7c7" },
      "w412-dpr1.5-s1.3": { v138Size: "588x179", kitSize: "588x215", v138Sha256: "44b5ab530decd6cdef1bba0a8c461291f022fab3be350d382abe16269d398fd5", kitSha256: "9b2e4db373424d461e0eec86881cd955f825f72933f96d85c53f81065663c56a" },
      "w412-dpr1.5-s2": { v138Size: "588x333", kitSize: "588x309", v138Sha256: "cfd04541c2002b050cf1608da54a4e73b9ffaa9b8bd13f824dc990b2b6d60d8b", kitSha256: "ee957db7615c96e17fb1f7206a5ea4348df36f1283c1cc20006a3e50a18253cf" },
      "w412-dpr2-s0.8": { v138Size: "784x200", kitSize: "784x248", v138Sha256: "b9189d09ce85efbb83694babc581e12be3cb502010096e2bee4233fcc706b04c", kitSha256: "27f77ed8691741c861b47eb656c0a57ece322cf44e9cba1cbc080acd44373d21" },
      "w412-dpr2-s1": { v138Size: "784x216", kitSize: "784x264", v138Sha256: "98dcf1d8e7cd11f79473b4ee9845529d585db3b6eb3296011ecfeff5e6817976", kitSha256: "b52a13cb2ef0eb0435a6db4afff46b04df38af45cd4fb577cc54f9aa518ba9f1" },
      "w412-dpr2-s1.15": { v138Size: "784x226", kitSize: "784x274", v138Sha256: "9572cd6f5e03fc3a0c461e7e1983f17ae525d73fc8698f0f9ddc1e6956d6a0e8", kitSha256: "0b76e06410dff313d8c195a70b8bd2c17bdc80ff1acee0205fd89b51cbfface6" },
      "w412-dpr2-s1.3": { v138Size: "784x238", kitSize: "784x286", v138Sha256: "f6ebd1c9161a0181d089b32c2c12f6220e93613d8eb595a3a4df74003f06feb0", kitSha256: "50b87b7863e14de7de363758669da07d42af627593ca11c63a2f5a26ad01ca62" },
      "w412-dpr2-s2": { v138Size: "784x444", kitSize: "784x412", v138Sha256: "5ac3a2c4ad404410bb0746cf68bd2cd6aaa6ab655ffb405cee1e8b4277ff2d84", kitSha256: "48cf7c39583e8a03fe8932b038a1a841276890f6400d482fd61379b1a0966e4a" },
      "w412-touch-dpr1-s0.8": { v138Size: "396x100", kitSize: "396x124", v138Sha256: "f3ab0d742372dff72bf80be8f46a150eaaa121ab7ccefaa10cd08175a8c532d9", kitSha256: "c127487e18e075befb82878f7562762c2f867a9fbcf5d65022b8c5f5b87982ee" },
      "w412-touch-dpr1-s1": { v138Size: "396x108", kitSize: "396x132", v138Sha256: "cc1eb0e6bdef9d6e867862cda1d2b7597e7355ee7a7a2649ece2bb0c1720e108", kitSha256: "184172a129de02f2af62c178541af846de0fc9847189573a35689f740c770bee" },
      "w412-touch-dpr1-s1.15": { v138Size: "396x113", kitSize: "396x137", v138Sha256: "907d189b7389094d95f304658d8c6ab4114ee3b4cc2db6dd8bc4e328e7f17cfe", kitSha256: "d65f227cb3598ebeecfbbd4718b066ccead2ffe1cd05fd3276cf2ef1705c4374" },
      "w412-touch-dpr1-s1.3": { v138Size: "396x119", kitSize: "396x143", v138Sha256: "f6c5f7dbc559506dd749c0d06b1af7521b18f3884a9136be34ca83a79f578108", kitSha256: "2b44d188c95e44e659a502e14a3ed51141690b79ae21e6c9250073a749cf3e33" },
      "w412-touch-dpr1-s2": { v138Size: "396x222", kitSize: "396x206", v138Sha256: "6e2ea9e9349b6be50ee60a626743a6184e976d9a549d1e89e69fac6c3b413c1b", kitSha256: "2fbcc7f54f563efce3667e42cc00f297408a923698df5ca82af39939d7dfe86b" },
      "w412-touch-dpr1.25-s0.8": { v138Size: "495x125", kitSize: "495x155", v138Sha256: "db24ff8049a4a05e7b745a5990d02c10383c7314dd3e29c3cdd16657c9d0592b", kitSha256: "d6e6566d518818a31aa098b57ff1c561ba359f28775abb866f2d274e0b0596bb" },
      "w412-touch-dpr1.25-s1": { v138Size: "495x135", kitSize: "495x165", v138Sha256: "d3eacbbb44bc78e57377c43f96d4c45c4590df372c1430b283e00f31db73cf3b", kitSha256: "1a827f34b70c4f0930f0d050ae71e5e5b4c6d06a8ef2721c7d4278647d5f1ab8" },
      "w412-touch-dpr1.25-s1.15": { v138Size: "495x141", kitSize: "495x171", v138Sha256: "8018f0b26a3c5839c4236ea62f4474293f2f82d36d530cbbf06509064be97737", kitSha256: "96b89d9cba9f19db6d86aecfd451d03bc245f3fa74a24ebeba382ccd7fcfaeb2" },
      "w412-touch-dpr1.25-s1.3": { v138Size: "495x149", kitSize: "495x179", v138Sha256: "cd99ba2b38ed44b3d825a560c1f888e9b555151590837369b397928ad39b4e5f", kitSha256: "6408d13fbf2067e676d86c25afe63550a974d7c86bf7d93acb0573fc364735ad" },
      "w412-touch-dpr1.25-s2": { v138Size: "495x278", kitSize: "495x258", v138Sha256: "8e5c662c024b27a321f98b86f8abbec5f1c9d86b31d8a68837e13bf7da19bab7", kitSha256: "71aad1f3e3589067bdb823762e519624bec97937059e7902faef381847537d32" },
      "w412-touch-dpr1.5-s0.8": { v138Size: "594x150", kitSize: "594x186", v138Sha256: "df114af7615ad69dd1545026818202ebbde5940bc5a1219b877514a67ae03631", kitSha256: "114f13ea9fa7fff6d31b7c06ded0e8be915cc351bbdede86762c6a53f91343fe" },
      "w412-touch-dpr1.5-s1": { v138Size: "594x162", kitSize: "594x198", v138Sha256: "2d07d4c8ed17329bce7336f44b48f95bc97cc13b64f656fac87852cf0cbf6283", kitSha256: "f4551fa6fd4a95b688264cbfe82ca0f7da826dd309bce145d441d501c1ebc9b6" },
      "w412-touch-dpr1.5-s1.15": { v138Size: "594x170", kitSize: "594x206", v138Sha256: "fa18235e9f4dd708a55d917da4d9969f341bfa044d204606a1f7fdb1cc47df7a", kitSha256: "04c826404ff9b22877bd1475dda933ce9d805d7c251c5da9aebba07e2d1d051a" },
      "w412-touch-dpr1.5-s1.3": { v138Size: "594x179", kitSize: "594x215", v138Sha256: "1fc4b5185a9be304169207286bc5bf2d9de76b3f91eb3cbaf86d36bb6b8d9cbb", kitSha256: "b3ba08175250440360c87032bc64cd1c90c9aa43bb53c98f631b73ee2b1ce6af" },
      "w412-touch-dpr1.5-s2": { v138Size: "594x333", kitSize: "594x309", v138Sha256: "7216524c0bcc07c1c2e63d48b8f8273b776ee29a86c7602500511df510bf58cd", kitSha256: "4cd8c5a3f1ee18683feefe2bb236da995919da49b354c1b49adf94defaea8932" },
      "w412-touch-dpr2-s0.8": { v138Size: "792x200", kitSize: "792x248", v138Sha256: "de08fcea3c5ec319cfa1aaa76ee6583b0dc169a1734675a9833817ea74a75f0a", kitSha256: "8d176369c6520f0f79390c9d71f2c0ffa8fc6530c43ad16f2485b0a23f44d7e0" },
      "w412-touch-dpr2-s1": { v138Size: "792x216", kitSize: "792x264", v138Sha256: "eb0ddbcd78e57b2f9f3f60f6f617bbb3b7feac04908b322065470ca3e2f60bee", kitSha256: "7ebfc0ced29ef6ff76d5bd2ac01d5d18f2d857bd3df44ec75a9ac8f2bbe7562f" },
      "w412-touch-dpr2-s1.15": { v138Size: "792x226", kitSize: "792x274", v138Sha256: "60cfabe1f3c606b9409ff33273cf6eab88c053495cf59ea297b7d75af4aa458c", kitSha256: "71f33004ba5b6496e865f1c95b068242284a165f80b2e15017a9d43c4b1c1dd3" },
      "w412-touch-dpr2-s1.3": { v138Size: "792x238", kitSize: "792x286", v138Sha256: "3aa7680daa0efe81e0307afa78e059d39ee84ef79494e86b69412c36670db409", kitSha256: "f7f6ab87420b26f47e553bd8b4cc0ccde431bcb431fd900525d9669be3ba4205" },
      "w412-touch-dpr2-s2": { v138Size: "792x444", kitSize: "792x412", v138Sha256: "6381f6ea4007589206c74378c8640b57d666dca32bfd5bcd4c31c0c06db9db17", kitSha256: "1f728740a76ef7afec5f1b82d0e3e1566f266bb0f775c4c8e157a009ea6fa871" },
    } },
    { id: "missing-shortcuts-gallery-pixels-1", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 2,236 px; picture icon edges (A87(3)): 23 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 21 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1-s0.8": { v138Size: "748x480", kitSize: "748x480", v138Sha256: "3ee66e7b3c1fc6ab6bd1fd4b1616778a297f4f0d1f0b99bccc863c669a48aaff", kitSha256: "85b1a54c804f3b825746eabd9522d6cc7289f3d94be246516321c904ec96bcc2" },
    } },
    { id: "missing-shortcuts-gallery-pixels-2", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 2,479 px; picture icon edges (A87(3)): 23 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 21 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1-s1": { v138Size: "748x488", kitSize: "748x488", v138Sha256: "a56a7c774d20a22f6e07128c2b7fdd54924a0e8e6593db160a29620a4113a8ac", kitSha256: "f1241a09a83f2fb88e277cb6b91ddb2cfd1059a9b6a2c88bddfd15def1523398" },
      "w1280-dpr1-s1": { v138Size: "768x488", kitSize: "768x488", v138Sha256: "ac274c70482af431f0861891affe0138512042550823f00713ecff925d3f26c7", kitSha256: "393c22100c6d54f06776d0692e57f3c567a24b75b7f58a65c57a6a397c6560ac" },
      "w1440-dpr1-s1": { v138Size: "768x488", kitSize: "768x488", v138Sha256: "e48f8365315a55b896a9bf995bdf33ac0342f00390c486f49f4301193a3c4d45", kitSha256: "77716b5557be900b69ad980d394cd4417fba063df87fcb219f78ac48993f1af1" },
    } },
    { id: "missing-shortcuts-gallery-pixels-3", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 634 px; picture icon edges (A87(3)): 23 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 21 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1-s1.15": { v138Size: "748x522", kitSize: "748x522", v138Sha256: "439f812172b787280701118005acb320724b129a88ec05dc86964da7c214ae75", kitSha256: "259c2e00e98a26365668568069c2d1bdbf00b3c479bfc668d8f215251a0a5344" },
    } },
    { id: "missing-shortcuts-gallery-pixels-4", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 673 px; picture icon edges (A87(3)): 23 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 21 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1-s1.3": { v138Size: "748x530", kitSize: "748x530", v138Sha256: "145bf3be0509c66e05bb221dcf2c77c69166f7eb824b9081b602c980d7fa6a23", kitSha256: "673f86dc2eb675dfc674b81e21d9e7a85b2126caa2e68fdef1cf7d5044c693fe" },
      "w1280-dpr1-s1.3": { v138Size: "768x530", kitSize: "768x530", v138Sha256: "5943f0e4f40a2844c0c1b9340cb847600e08b569e3326c50e955fdf454168783", kitSha256: "e6baede368e1888d502e21663fbc3f20048cc163a4c1934c05ac66ce3ba6e261" },
      "w1440-dpr1-s1.3": { v138Size: "768x530", kitSize: "768x530", v138Sha256: "2cbebb5934328bcb6d86383eeabc4a2810dad95ad2c1affd9493cee0ceee578e", kitSha256: "25ebb66f3b545ca999d9097095e789a15a3161a6a851ce0c84d8cb8b14c22d73" },
    } },
    { id: "missing-shortcuts-gallery-pixels-5", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 1,480 px; picture icon edges (A87(3)): 23 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 21 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1-s2": { v138Size: "748x608", kitSize: "748x608", v138Sha256: "59cb7b411bbc81a5069e0151bed8c045f7f99f67f21e2b4c7ec18b4a3b2ce80e", kitSha256: "855ae8436c1f3b445134f004475b88690496f87cc1837234659a85de27a1f115" },
      "w1280-dpr1-s2": { v138Size: "768x608", kitSize: "768x608", v138Sha256: "16d5e006781d48430f6c15c9a8e8cbf97b4508e01b1c5ce48af8aeeba996e2a8", kitSha256: "c1997230d6f7c930f90e14a9298f94cc2fa16f326bd29e52f006e614d2b90891" },
      "w1440-dpr1-s2": { v138Size: "768x608", kitSize: "768x608", v138Sha256: "d5c49e79b2c0ae9774937a58cdb28b239bb6d69c35ad55721840aae54f49adb4", kitSha256: "d092cd6d9eea1f6b300d91aa059528ca5ebe439ea7d26c8cba9fa30073fbde6f" },
    } },
    { id: "missing-shortcuts-gallery-pixels-6", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 3,479 px; picture icon edges (A87(3)): 13 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; A48-type frame edge: 1 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.25-s0.8": { v138Size: "935x600", kitSize: "935x600", v138Sha256: "bc79fe82fb47a10045eb97b6cd56f6e8182f188e4bd38fe9e164df1b26481b49", kitSha256: "b566ef38bd124ac56fe7495fc9597d813bd845240ed8372f554a0ba6b55c8d5d" },
    } },
    { id: "missing-shortcuts-gallery-pixels-7", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 3,809 px; picture icon edges (A87(3)): 13 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; A48-type frame edge: 1 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.25-s1": { v138Size: "935x610", kitSize: "935x610", v138Sha256: "85b7de3c5e668d6e46c18310f9d1a06323353d7b748495784a93c1176126ac29", kitSha256: "24dfdde11c24ef027e8dfd8c23e8c22c033537eda2dda615dce0b312ca8ca588" },
    } },
    { id: "missing-shortcuts-gallery-pixels-8", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 2,248 px; picture icon edges (A87(3)): 22 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; A48-type picture edge, values and boxes equal (A216): 734 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.25-s2": { v138Size: "935x760", kitSize: "935x760", v138Sha256: "1912466d64539e9f32ed381cee0cd51cf08e986a1bc0abf478a0a431d8ec128e", kitSha256: "ed380f60e0b07e511391c1384c3c91c0e0d3e485327596f0ca26004f9931f679" },
    } },
    { id: "missing-shortcuts-gallery-pixels-9", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 4,951 px; picture icon edges (A87(3)): 46 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 31 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.5-s0.8": { v138Size: "1122x720", kitSize: "1122x720", v138Sha256: "cbdb3f5a7dbf3eb98923310d6326821ff815a7e834674b3dfc47a2885bd28151", kitSha256: "348b331b241b4636b6994045c329d4dcfc5383c153ff4523d2dd2e0f1415e9e8" },
    } },
    { id: "missing-shortcuts-gallery-pixels-10", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 5,336 px; picture icon edges (A87(3)): 46 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 82 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.5-s1": { v138Size: "1122x732", kitSize: "1122x732", v138Sha256: "c8a73672d4317aeddc786edec9640e6f8e6537d0a833223512ba39eb8b9fd577", kitSha256: "892102b1d8e3b2c9f404842f807d76be194d9fafe3ca662caefb07df2206fcb4" },
    } },
    { id: "missing-shortcuts-gallery-pixels-11", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 2,967 px; picture icon edges (A87(3)): 30 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 48 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr1.5-s2": { v138Size: "1122x912", kitSize: "1122x912", v138Sha256: "f10f60604ae778234ce5ced06431489ca7f7be5d2a21f8eefdf798d5ee74fed9", kitSha256: "6fa3dfa2d4a0dc737b2d5e929a5b94b64d7b73bec713f26360dca642758884b5" },
      "w1280-dpr1.5-s2": { v138Size: "1152x912", kitSize: "1152x912", v138Sha256: "0d3c0005522b2a4ac4c38fdfb1f6543b6582b9b728b79304eb17859486561560", kitSha256: "b149cf560135862c11c8e2f5c2711c81b2482b87a157f771ff71446e30085660" },
      "w1440-dpr1.5-s2": { v138Size: "1152x912", kitSize: "1152x912", v138Sha256: "cc6bfb8a5b892296f344073d5cb52d52e273185051428b3b4145c4756f60a050", kitSha256: "1b876062b42b8d104d4d866fe7229c9603526460f45ca13cdf29c064d70cd1c2" },
    } },
    { id: "missing-shortcuts-gallery-pixels-12", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 8,144 px; picture icon edges (A87(3)): 63 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 72 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr2-s0.8": { v138Size: "1496x960", kitSize: "1496x960", v138Sha256: "995c4162bc06c25bb53c25bcbbb6b9cabc74869d5685318f6786ffabbe19a027", kitSha256: "08be26f0b025a3b496f7ff1b5953b8fddb5dcf089489f719df64bc211703b109" },
    } },
    { id: "missing-shortcuts-gallery-pixels-13", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 8,918 px; picture icon edges (A87(3)): 63 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 73 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr2-s1": { v138Size: "1496x976", kitSize: "1496x976", v138Sha256: "0d787dd5da511dc3b6f7c2b0e084e48ad534262f17c5be515b6cd2a1aa059529", kitSha256: "25fc866d4af51711ed7ff46dad166d63b8a9595dad34de21c0af9ce3c650a980" },
      "w1280-dpr2-s1": { v138Size: "1536x976", kitSize: "1536x976", v138Sha256: "a108fb92e5efde47a1e3bd14066fcf6f62b24f4c3e170d1b5d11b5ebb06decd0", kitSha256: "6917fdb8f56adb14f9ce9235889aae9f34b576909f27b2723f4edc31eeddbbee" },
      "w1440-dpr2-s1": { v138Size: "1536x976", kitSize: "1536x976", v138Sha256: "bbd2e457126fa348386d584dd4d4ad5264115d6be118dce3687ded7e9aa3ef12", kitSha256: "dd16fd62f1de7901840087e3d9c19bce40396ff791f7d16ceab1344be19d9316" },
    } },
    { id: "missing-shortcuts-gallery-pixels-14", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 1,849 px; picture icon edges (A87(3)): 65 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 73 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr2-s1.15": { v138Size: "1496x1044", kitSize: "1496x1044", v138Sha256: "e3d03c949447acb3c26b0aff82ff8e3c07a1ab6a4153bb062a686c894f8225e4", kitSha256: "5d6881703eb1d50b9a123cfecc55307ebfd4001d91310c1a2e82465ca45dbc76" },
    } },
    { id: "missing-shortcuts-gallery-pixels-15", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 2,376 px; picture icon edges (A87(3)): 63 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 73 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr2-s1.3": { v138Size: "1496x1060", kitSize: "1496x1060", v138Sha256: "2056c74a7567efc210a38fa3404b5d7a369782f18969b083f8f4f54bd08c70bf", kitSha256: "21beea1d726ad997ebc5e8e70d0dcc6bd2146865ad1ed8983b406115c920c98d" },
      "w1280-dpr2-s1.3": { v138Size: "1536x1060", kitSize: "1536x1060", v138Sha256: "094b44a65d5796ce24fa740d47840c8bfcda1916c34f9523c8c3a8fd65add3be", kitSha256: "1df3972ffe74ce38a0ea30992ff79a6b0f95769de24e99b7970a9690b666c98f" },
      "w1440-dpr2-s1.3": { v138Size: "1536x1060", kitSize: "1536x1060", v138Sha256: "ad3153b21536363f5bc18f7db1085edb04d88378531fded548bdbe1ffd84d74a", kitSha256: "54b22fd0aaa2f0cfe2d437e12eabb1290c33e8e426bf9577d13b426f82428dcd" },
    } },
    { id: "missing-shortcuts-gallery-pixels-16", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 5,038 px; picture icon edges (A87(3)): 63 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 73 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1024-dpr2-s2": { v138Size: "1496x1216", kitSize: "1496x1216", v138Sha256: "f26ffb3838e662d0297a2a21733be4f40167bcd184c7b1690e5457e55fd605f8", kitSha256: "8be5f1dfdb61e369e782c6a7defbb31e159132049fd719a22d8aa794d0394687" },
      "w1280-dpr2-s2": { v138Size: "1536x1216", kitSize: "1536x1216", v138Sha256: "9f07142d1e18bf3708ee87affd5efc2a6c179ad792a87626df99d4e0bacd91c9", kitSha256: "b9c7ee3e48b3c3150f6e62439ef8fae3fb1bdc557d5459667bb104560e392d70" },
      "w1440-dpr2-s2": { v138Size: "1536x1216", kitSize: "1536x1216", v138Sha256: "38d8cd007179423fd1e0c70d56e0f52e1277ec98f2c17cf756fd2ac0210e33db", kitSha256: "8d1bac9305e61d00cb77c68d7fe867b472467220a664e5df9d794e24ef9f0249" },
    } },
    { id: "missing-shortcuts-gallery-pixels-17", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 2,235 px; picture icon edges (A87(3)): 23 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 21 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1-s0.8": { v138Size: "768x476", kitSize: "768x476", v138Sha256: "e8e4793ad40cd2e4a942ca871bb226a6f1c47e156748ba9fd1c26839761923f7", kitSha256: "a3a02244f4078212e68d75df6f0d72b0ee3db9b018842339591d0d19717b7be4" },
      "w1440-dpr1-s0.8": { v138Size: "768x476", kitSize: "768x476", v138Sha256: "2324fd635e5fa33ad2ce3be7cb7be9bed5cbaddfea879ab5f98742f1929285a1", kitSha256: "ca88895b82a82584fdb9fcea29b0b28f8075729c202e563b467b901325982482" },
    } },
    { id: "missing-shortcuts-gallery-pixels-18", ...MISSING_SHORTCUTS, state: "gallery", cause: "Without the \"?\" (#581) the toolbar has one row less, so everything under it sits higher: 95,467 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1-s1.15": { v138Size: "768x522", kitSize: "768x493", v138Sha256: "8214135cb1662fdd6b8ce8f6ba698d0eff39846600d49a272d317a2bcf0550b5", kitSha256: "5cb23cdfe9d07144e96863e01bce1c050d70b5afdca0aa3b05e199cee900af62" },
    } },
    { id: "missing-shortcuts-gallery-pixels-19", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 3,479 px; picture icon edges (A87(3)): 13 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.25-s0.8": { v138Size: "960x595", kitSize: "960x595", v138Sha256: "7d87a87eefe43a72b4ef3b7b44ebb6372d88a66d59aa66b5289ee975f7775de8", kitSha256: "3a843c279171b5192097fa9c0618d5a86b464ff589773b6893b5ff519ab4e9ba" },
      "w1440-dpr1.25-s0.8": { v138Size: "960x595", kitSize: "960x595", v138Sha256: "65d188e30b7f6db93685ae263d79fb09cad02253e50e9630c565c64ca848cbce", kitSha256: "3efacf6042a39726adeb1fb95c381a05ac1c6292e16d01953c88b04c3aed62e8" },
    } },
    { id: "missing-shortcuts-gallery-pixels-20", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 3,810 px; picture icon edges (A87(3)): 13 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.25-s1": { v138Size: "960x610", kitSize: "960x610", v138Sha256: "fdb4cac4645073e75bbcb68f23d031959aec8470b95fb0a00437b014e649b5ce", kitSha256: "b2c361f942b32f472d77161b1a5a554d53e967c93f4b3eaa12fae26844fb4c44" },
      "w1440-dpr1.25-s1": { v138Size: "960x610", kitSize: "960x610", v138Sha256: "19bffa54657be32eb04e67684d99f1fa56620dd8208efd583ec9e49fd620a690", kitSha256: "23b5cdc9373804016457fbc4c677f1fdf1ed43cb5092a1b70d72faaef5a57335" },
    } },
    { id: "missing-shortcuts-gallery-pixels-21", ...MISSING_SHORTCUTS, state: "gallery", cause: "Without the \"?\" (#581) the toolbar has one row less, so everything under it sits higher: 148,677 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.25-s1.15": { v138Size: "960x653", kitSize: "960x616", v138Sha256: "1d10bf69005bbf95dab79f63eadb66befcc5ef1367dbee536ae26c34a5b98adc", kitSha256: "2558c0d625b5dd031c53b53f853a4167009d7ff240e04fea5d9d69e2f21be2d0" },
    } },
    { id: "missing-shortcuts-gallery-pixels-22", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 2,248 px; picture icon edges (A87(3)): 22 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; A48-type picture edge, values and boxes equal (A216): 646 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.25-s2": { v138Size: "960x760", kitSize: "960x760", v138Sha256: "c577f47e8266c9aa7062a923a690aa8942d8ae100704292887e988299c90b0b8", kitSha256: "7ab6d1929444b481d7a32c1a22e6919d79758d98d9b2b086d5fba3db31e4d8eb" },
    } },
    { id: "missing-shortcuts-gallery-pixels-23", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 4,951 px; picture icon edges (A87(3)): 46 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 18 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.5-s0.8": { v138Size: "1152x714", kitSize: "1152x714", v138Sha256: "c739e745952cdabb76defc19cd0936850aadfc63d8ffc035a3548867059d60f6", kitSha256: "0178b275326ec2a9bd96252e496e79698b98eea1e39d4082d8b71552505bf35d" },
      "w1440-dpr1.5-s0.8": { v138Size: "1152x714", kitSize: "1152x714", v138Sha256: "11326916bac375589b324c79d03190eb9f9b81e5158381da7acd343ee1546711", kitSha256: "a6f131fa4b3ce46dcdddcf03d546d3c42853474ece3ef3933881746ca5562528" },
    } },
    { id: "missing-shortcuts-gallery-pixels-24", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 5,336 px; picture icon edges (A87(3)): 46 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 18 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.5-s1": { v138Size: "1152x732", kitSize: "1152x732", v138Sha256: "b1f2010927c7df65d7cf0d9261f34c591b768d32f1b4c340e79e6b1b5c03a1dc", kitSha256: "2945d35cfabffdc4d5c5cd1285a632bf330c28a28dadd39af6b21a66ed24dbdf" },
      "w1440-dpr1.5-s1": { v138Size: "1152x732", kitSize: "1152x732", v138Sha256: "0423ee52407917a51ea2cc6763921e6517f04f41406a4564c5f27654a97ebe7c", kitSha256: "4414ca5a91ba6a58aacc12cfdef75b395fe29d8ff97066be61a89ddbf920f264" },
    } },
    { id: "missing-shortcuts-gallery-pixels-25", ...MISSING_SHORTCUTS, state: "gallery", cause: "Without the \"?\" (#581) the toolbar has one row less, so everything under it sits higher: 211,914 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr1.5-s1.15": { v138Size: "1152x783", kitSize: "1152x740", v138Sha256: "f6e54ce99848c362a2a8efb8924eb0bfd0978526b8b122980b25e53792a35062", kitSha256: "ea5f247c475a844aa828568edd3ec9ff853152cbe054d8970dd162af09cc4f6d" },
    } },
    { id: "missing-shortcuts-gallery-pixels-26", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 8,144 px; picture icon edges (A87(3)): 63 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 73 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr2-s0.8": { v138Size: "1536x952", kitSize: "1536x952", v138Sha256: "dd181a9811a39e1e1beebbe2f094648c42cd861109def609ef517ee2d809fb33", kitSha256: "2a59726e68a682b4bdc21bbe92ea99eff329c5b169be0b2bc58c36b9d88d7707" },
      "w1440-dpr2-s0.8": { v138Size: "1536x952", kitSize: "1536x952", v138Sha256: "d87bd8e74f443bb2bac2ae72bf381fa35a5386b7a7021fce6f870c58b72b4e97", kitSha256: "6bbd1272edb47c8f5ae96b98abcfa05d40c5b9f5eefc1d96d3e85863036d1b95" },
    } },
    { id: "missing-shortcuts-gallery-pixels-27", ...MISSING_SHORTCUTS, state: "gallery", cause: "Without the \"?\" (#581) the toolbar has one row less, so everything under it sits higher: 368,995 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1280-dpr2-s1.15": { v138Size: "1536x1044", kitSize: "1536x986", v138Sha256: "7ed55fabad6c83a9b0e850844103d5463a85b3c1764066402993104a90a46558", kitSha256: "11b43a9f76bfcda4ec183486eb32f4777a14ae67560220e005c3992d02c8520d" },
    } },
    { id: "missing-shortcuts-gallery-pixels-28", ...MISSING_SHORTCUTS, state: "gallery", cause: "Without the \"?\" (#581) the toolbar has one row less, so everything under it sits higher: 95,546 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1440-dpr1-s1.15": { v138Size: "768x522", kitSize: "768x493", v138Sha256: "c7ed784b399709b68bc41907070e634621bdb6b0e4a5e69151627c05f3e3070f", kitSha256: "abd1119ef3b9c9f9647b8f938b5bf7ebab5639342dd2a730232e290f0c138182" },
    } },
    { id: "missing-shortcuts-gallery-pixels-29", ...MISSING_SHORTCUTS, state: "gallery", cause: "Without the \"?\" (#581) the toolbar has one row less, so everything under it sits higher: 148,731 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1440-dpr1.25-s1.15": { v138Size: "960x653", kitSize: "960x616", v138Sha256: "9c47ce28e26b498d4305b45323f006710b7b694e53ebc78112a41552bafe7713", kitSha256: "30738791e2c78e8895bf37661afdbb8940334230801ed7bff4ffbdfc0338dc14" },
    } },
    { id: "missing-shortcuts-gallery-pixels-30", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 2,248 px; picture icon edges (A87(3)): 22 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; A48-type picture edge, values and boxes equal (A216): 724 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1440-dpr1.25-s2": { v138Size: "960x760", kitSize: "960x760", v138Sha256: "f0c8c6fe3de391ec1f07fe8bcb0d6c9caa934390d2b9cd3120ddc013b1c3f723", kitSha256: "4433598965838b23684d95a23346a292521b5e0bcf4f7d47dc8f4ca00055b5f4" },
    } },
    { id: "missing-shortcuts-gallery-pixels-31", ...MISSING_SHORTCUTS, state: "gallery", cause: "Without the \"?\" (#581) the toolbar has one row less, so everything under it sits higher: 211,879 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1440-dpr1.5-s1.15": { v138Size: "1152x783", kitSize: "1152x740", v138Sha256: "0dcb667f20328101eea2dd92d418876ef75349b99373cff531a7d3aabad572b8", kitSha256: "117ac17ab8aad375abd74958f3079f0ccc32ac773aa1a8061db35d65d67444ad" },
    } },
    { id: "missing-shortcuts-gallery-pixels-32", ...MISSING_SHORTCUTS, state: "gallery", cause: "Without the \"?\" (#581) the toolbar has one row less, so everything under it sits higher: 368,921 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w1440-dpr2-s1.15": { v138Size: "1536x1044", kitSize: "1536x986", v138Sha256: "b6c029c2659b71b7d910c45d15b9fd66c8f1ab3287b259758fccb7d384310f1d", kitSha256: "ed3b5c4a62c8b1707b0b1f24fdbbbc4a1fba7c4b01b7c83c85cb94c7e4aaffe6" },
    } },
    { id: "missing-shortcuts-gallery-pixels-33", ...MISSING_SHORTCUTS, state: "gallery", cause: "Without the \"?\" (#581) the toolbar has one row less, so everything under it sits higher: 69,659 px; picture icon edges (A87(3)): 23 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1-s0.8": { v138Size: "392x610", kitSize: "392x582", v138Sha256: "db3f022f1991c30a8763a39fccc1e2976f1228ed6197fcf85b99089873a9c270", kitSha256: "15139871e00806f4d89e0297f29350c74221ce60b5aa92ca6c26dbcf5ee7d603" },
    } },
    { id: "missing-shortcuts-gallery-pixels-34", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 26 px; picture icon edges (A87(3)): 23 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1-s1": { v138Size: "392x614", kitSize: "392x614", v138Sha256: "b8f1f673feacd8cf6c6f9f6ccf7c2208414cdacb495039d9ef8ab8be7db7b9d6", kitSha256: "8bf8a75b36ef0cf3f76c35dde455709a03235eef5d05cb1937287538b8f67be7" },
      "w412-touch-dpr1-s1": { v138Size: "396x584", kitSize: "396x584", v138Sha256: "7e905c80385e556ea34eb0126daf850fed34d3292ae8342e5435d2eecc08cbe5", kitSha256: "735eb7415a09d7b1d2ee0813284943140759d819cf7f3e076d2dfbf49feddd1a" },
    } },
    { id: "missing-shortcuts-gallery-pixels-35", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 30 px; picture icon edges (A87(3)): 23 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1-s1.15": { v138Size: "392x616", kitSize: "392x616", v138Sha256: "ddae969d2fa672e794c843cbdc67624dcfa30d05e05f346492115767ab200974", kitSha256: "dba504be8938f087192dfbd7efe6aa57388e5a52126278d65180281a882eea43" },
      "w412-touch-dpr1-s1.15": { v138Size: "396x592", kitSize: "396x592", v138Sha256: "a488bed426fe2fb135a2a1529b7fe778ddca64b2d928400a2d715648c50dece1", kitSha256: "5e45d30c77f678a52f6a7a8798afaf60b8a613edd9c272381e5d5cb5aed7eed1" },
    } },
    { id: "missing-shortcuts-gallery-pixels-36", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 36 px; picture icon edges (A87(3)): 23 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1-s1.3": { v138Size: "392x619", kitSize: "392x619", v138Sha256: "d08265f2d6148019379ca150ecb18f9ae144d7c12fc7dedafc98439173ea33e1", kitSha256: "098750197b07bd9c8c349de6650f01c6726ecc7902bef7dfdcc0c1a7eb4dca0f" },
      "w412-touch-dpr1-s1.3": { v138Size: "396x623", kitSize: "396x623", v138Sha256: "6126cc38b0d83750e92a4ad8e96cc0d65622d5fc71d7beb8c87e2abf9d105ead", kitSha256: "53e348b87c33468bdadec9d911504123f48c30cb847fc162298266495d96def0" },
    } },
    { id: "missing-shortcuts-gallery-pixels-37", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 1,480 px; picture icon edges (A87(3)): 23 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 20 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1-s2": { v138Size: "392x816", kitSize: "392x816", v138Sha256: "859b08f59f05e4deff58dbe8bada79669badb5b86a4e231841eb594035676c2f", kitSha256: "c5a1b1cfba1840deb628c0a9766ca01b8738ead4fb255d46453aef0f0b6bd81c" },
      "w412-touch-dpr1-s2": { v138Size: "396x834", kitSize: "396x834", v138Sha256: "29c0f7860b3ee8c178c9723e34a30b0cee1fa54441ebcfbf13e048e0c860c83a", kitSha256: "8cf10c7756bb434cc24f0d01274d64ed6c5838659708485f9a4013088cb026d7" },
    } },
    { id: "missing-shortcuts-gallery-pixels-38", ...MISSING_SHORTCUTS, state: "gallery", cause: "Without the \"?\" (#581) the toolbar has one row less, so everything under it sits higher: 109,882 px; picture icon edges (A87(3)): 19 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.25-s0.8": { v138Size: "490x763", kitSize: "490x728", v138Sha256: "232bd0b0fcd3177d95601f5b7267a7909fc1980fa63cfc27790ea257f933dfe9", kitSha256: "8cc696b33bcb71a325fcc20557ea4539dd6450d79d036558825ac327927f9cb7" },
    } },
    { id: "missing-shortcuts-gallery-pixels-39", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 2,248 px; picture icon edges (A87(3)): 13 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 53 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.25-s2": { v138Size: "490x1020", kitSize: "490x1020", v138Sha256: "31a946af108326f955448fb79fe81bd7e7189efe1735421a78fd665de63508c8", kitSha256: "d6c61304aae26c538eb58be5417feea8365c7bfa95f5103fdd0db86ada06a805" },
    } },
    { id: "missing-shortcuts-gallery-pixels-40", ...MISSING_SHORTCUTS, state: "gallery", cause: "Without the \"?\" (#581) the toolbar has one row less, so everything under it sits higher: 156,262 px; picture icon edges (A87(3)): 30 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.5-s0.8": { v138Size: "588x915", kitSize: "588x873", v138Sha256: "02253d2c73272dfeeaf8e027a14bb5c5007e6217129c277bad8eb9d06faf8d71", kitSha256: "e35ab53b8f92c7fbddaee1b492808f8bf132c93380c01bb30807f5a34653752d" },
    } },
    { id: "missing-shortcuts-gallery-pixels-41", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 2,967 px; picture icon edges (A87(3)): 46 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 12 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr1.5-s2": { v138Size: "588x1224", kitSize: "588x1224", v138Sha256: "9910773df02cbef0962cc66bca4873583c47d666d033c55e357fc357ca8530ee", kitSha256: "9dccb9d5b1093658daa03981a55899ee5093452462e9accbb05d70fa33597bc8" },
      "w412-touch-dpr1.5-s2": { v138Size: "594x1251", kitSize: "594x1251", v138Sha256: "993466ff86629858c8626cf854ad36e9d00d23790364267d5898826e7ed781b9", kitSha256: "fea62f5b655b47339480eaf397dee95a691517b31fe47b876c95371bd99c5df3" },
    } },
    { id: "missing-shortcuts-gallery-pixels-42", ...MISSING_SHORTCUTS, state: "gallery", cause: "Without the \"?\" (#581) the toolbar has one row less, so everything under it sits higher: 269,852 px; picture icon edges (A87(3)): 63 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr2-s0.8": { v138Size: "784x1220", kitSize: "784x1164", v138Sha256: "265d41ec9d17eafbffeb3463ac0d2a5f628e23cb5ff3431c449d7bfc09b1c7ca", kitSha256: "e5ddbf541eeb9b843b111b339333194d52c6ede3e02da4a107501cd8831ef1a7" },
    } },
    { id: "missing-shortcuts-gallery-pixels-43", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 73 px; picture icon edges (A87(3)): 63 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 69 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr2-s1": { v138Size: "784x1228", kitSize: "784x1228", v138Sha256: "f0e3aabfc544c301c617817904fc82ccdb99e8f8311e7d7455ffccc47f4362d0", kitSha256: "410052fdc8e070fc527cfc3dad430376651ef42de7810a403183c5d73bb20577" },
      "w412-touch-dpr2-s1": { v138Size: "792x1168", kitSize: "792x1168", v138Sha256: "9b685bcd8d2f912210900801a922c27cf8db62e6dccd3ee7120937094258806e", kitSha256: "93b861e10d22282a89d9dd7f1f328839fddf89ff8fd17e8c1f04833f7a1f4985" },
    } },
    { id: "missing-shortcuts-gallery-pixels-44", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 94 px; picture icon edges (A87(3)): 63 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 69 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr2-s1.15": { v138Size: "784x1232", kitSize: "784x1232", v138Sha256: "6da557585193810b4d313c19bc7e49a968b23f3fd653f987ca46c65a25c0a8ed", kitSha256: "b1cca19d9077726c429bf4468757d22d10ee7b0f5d4a040b1ba73e8c757c2ad9" },
      "w412-touch-dpr2-s1.15": { v138Size: "792x1184", kitSize: "792x1184", v138Sha256: "2c0f42092300130ebf329e525c53972a759d6e0b8483f13909d2c88cf098c7e3", kitSha256: "d2474f352f30ff7701903f9fa8cf16fe03f27d01c975b5eff5f954700c2f3986" },
    } },
    { id: "missing-shortcuts-gallery-pixels-45", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 107 px; picture icon edges (A87(3)): 63 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 69 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr2-s1.3": { v138Size: "784x1238", kitSize: "784x1238", v138Sha256: "2891088baf75a7392f2b03c78722e20dc41588daeb0e2de94de1f43e91d79adb", kitSha256: "cd7c262fbfe01a2fbec6b71b54eb7fcaddf1f36f1686ef999bd9f7b503641575" },
    } },
    { id: "missing-shortcuts-gallery-pixels-46", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 5,038 px; picture icon edges (A87(3)): 63 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 69 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-dpr2-s2": { v138Size: "784x1632", kitSize: "784x1632", v138Sha256: "d17c3eb0bada52e0f37569774e6a17ddc5d37cde4555c35beb23844615c9bc22", kitSha256: "5ef50e566083da1f08bb13b8eeb908a4d44a0dc29ae87b3f276b36c4a0853cfa" },
      "w412-touch-dpr2-s2": { v138Size: "792x1668", kitSize: "792x1668", v138Sha256: "7bdf3cee48d64851ece72c27ad485976154c050c0b7adecfe43182cbe43f525d", kitSha256: "bea80742b097e782748a35e00914143b7b77aac3f2922bf509f0de6deebeae04" },
    } },
    { id: "missing-shortcuts-gallery-pixels-47", ...MISSING_SHORTCUTS, state: "gallery", cause: "Without the \"?\" (#581) the toolbar has one row less, so everything under it sits higher: 61,674 px; picture icon edges (A87(3)): 23 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1-s0.8": { v138Size: "396x573", kitSize: "396x545", v138Sha256: "dbd8b3add7e4eb779f424870f5bc2c0b9ec32caad73fc4b63115646d9ab2363d", kitSha256: "795a11859d551197bbd0fa4ee2ab4cb2a49b65a3598dbaaec8979f2c39b1eddc" },
    } },
    { id: "missing-shortcuts-gallery-pixels-48", ...MISSING_SHORTCUTS, state: "gallery", cause: "Without the \"?\" (#581) the toolbar has one row less, so everything under it sits higher: 95,298 px; picture icon edges (A87(3)): 19 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.25-s0.8": { v138Size: "495x716", kitSize: "495x681", v138Sha256: "3f38ddd147d7dceca7e507b70cfb27291a576b4809b0bc28eb05d39194f4bdd5", kitSha256: "08fe42a2677fae1481c3f2bcae72f8d0216bf4c03cc908e50a0a56bd2454e893" },
    } },
    { id: "missing-shortcuts-gallery-pixels-49", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 2,248 px; picture icon edges (A87(3)): 13 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 19 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.25-s2": { v138Size: "495x1043", kitSize: "495x1043", v138Sha256: "cb4a8bc5e99faa7cd35ecf1586dd48c700ce2350aaee2a220a3f0c0e65f2867f", kitSha256: "f838305ea013ded10c382ad4bfd76bac678ff90f69652d629329aca939a6afca" },
    } },
    { id: "missing-shortcuts-gallery-pixels-50", ...MISSING_SHORTCUTS, state: "gallery", cause: "Without the \"?\" (#581) the toolbar has one row less, so everything under it sits higher: 135,838 px; picture icon edges (A87(3)): 30 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr1.5-s0.8": { v138Size: "594x860", kitSize: "594x818", v138Sha256: "3336eb7248e6f3f24fa51bfedc8c9d8fe3c18a90f3f11856149eb1fa85823edb", kitSha256: "faa8158173c4fe46b088936cf66139e2731379232b0a323d1a7b9b1e47711a99" },
    } },
    { id: "missing-shortcuts-gallery-pixels-51", ...MISSING_SHORTCUTS, state: "gallery", cause: "Without the \"?\" (#581) the toolbar has one row less, so everything under it sits higher: 236,825 px; picture icon edges (A87(3)): 63 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr2-s0.8": { v138Size: "792x1146", kitSize: "792x1090", v138Sha256: "9fa366f4a6a0607b1fd5be7bf3abc913491939c19f5aac9a652ff0196027c802", kitSha256: "a178b9506359451f0ce92edde03843cd849b0777967b8ea9020e7119dff75044" },
    } },
    { id: "missing-shortcuts-gallery-pixels-52", ...MISSING_SHORTCUTS, state: "gallery", cause: "The missing \"?\" and the buttons it moves (#581): 107 px; picture icon edges (A87(3)): 65 px; left arrow edges (A87(3), D-076 at DPR 1 and 2): 69 px; 0 px unassigned. Cut again when #581 lands.", pixels: {
      "w412-touch-dpr2-s1.3": { v138Size: "792x1246", kitSize: "792x1246", v138Sha256: "96a9d51801124b1c9ddfe2a43d200a85b5b12b7cb97da44b38ed410ac037741e", kitSha256: "a0ff96ff5ebf4237c3d1eaea4d5f66a5da6e29f5e3399eba7d871e9867bc978e" },
    } },
  ],
};
