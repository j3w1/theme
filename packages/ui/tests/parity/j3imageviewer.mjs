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
  ],
};
