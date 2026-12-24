// J3Field against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 26 draws With help, Invalid and Disabled (38%) in the page's States card. Ruling A15: rules scoped to
// docs-page containers never define the component; each specimen is compared at rest by its own computed cascade.
// The kit side holds a J3TextField, as v1.38's specimens do (tests/browser/parity-field.ts), at the width of the card's
// cell.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-field`;
const kit = "#parity-field";

export default {
  id: "j3field",
  route: "/components/j3field/",
  v138: { hash: "j3field" },
  kit: {
    fixture: "/tests/browser/parity-field.ts",
    component: "J3Field",
    width: "container",
    props: { id: "parity-field" },
    copy: { label: { part: "label", text: true } },
  },
  // The required mark and the counter appear only in the usage specimens, not in an inventory state, and every part
  // must match once in every state; field.spec.mjs measures them against v1.38.
  parts: { root: ":scope", label: ":scope > .j3-field-head > label", message: ":scope > :last-child" },
  states: {
    help: { inventory: "With help", drive: "rest", v138: unit(1), kit, props: { hint: "Protected default." } },
    invalid: { inventory: "Invalid", drive: "rest", v138: unit(2), kit, props: { error: "No spaces allowed." } },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(3), kit, props: { hint: "Locked by policy.", disabled: true } },
  },
  // Pinned from hosted runs 51549731784 and 51557815647, which gave the same bytes. Only the value's letters differ; every
  // computed value and box is equal. Another 20 disabled captures pass as raster-only and need no entry.
  allow: [{
    id: "a375-disabled-value-fade-pixels",
    ruling: "Analyst A375 (permanent; ✔184, ★66): every disabled control is drawn at 38 %",
    cause: "A375 (✔184, ★66): v1.38 fades the value twice inside J3Field; the kit fades it once, to 38 %",
    removalTrigger: "permanent",
    state: "disabled",
    pixels: {
      "w1440-dpr1-s0.8": { v138Size: "242x67", kitSize: "242x67", v138Sha256: "0b6d911932751525b9b753f636740b52e39f3ee1854fee868152811996ee003d", kitSha256: "d14e2caa0f1d5155775ecf6c170570d54d46559fb49f03b7aa9b79cbe80d543e", changed: 87, maxChannelDelta: 54 },
      "w1440-dpr1-s1": { v138Size: "242x74", kitSize: "242x74", v138Sha256: "14764b5e404712426467ed87e2287e011370bcb9f6cfd4f0aa2df0216cb1675f", kitSha256: "7717defffd3b8b0e7fed34c556fd7aa013658d37c30707c5fcf9673b0a1121c2", changed: 126, maxChannelDelta: 58 },
      "w1440-dpr1-s2": { v138Size: "242x108", kitSize: "242x108", v138Sha256: "0012e35a902016567e87fb4dbf41ed4a5d888a461eaf326c1daaa77e6a3a21b5", kitSha256: "fdce6006aa7d08325e9df9cc6a09a683b137dee5189359d83e52f96bb4648fc6", changed: 370, maxChannelDelta: 58 },
      "w1440-dpr1.25-s2": { v138Size: "303x135", kitSize: "303x135", v138Sha256: "7e5b66fb52a620c6b211549064f009bae4e35add3f4eb9271213b1e404290432", kitSha256: "74d1d3c3ed9e95ea494ffc9380a7d6fa1b00646d6f5fcee2766326a757e7a827", changed: 534, maxChannelDelta: 58 },
      "w1440-dpr1.5-s2": { v138Size: "363x162", kitSize: "363x162", v138Sha256: "894f5951a55ea894c5dc2f5cca118e7c01f8be9da3d34e39b7a5859ed85e791b", kitSha256: "8993bc5cac835f2e7b40932dfbebdeb140b1c6298cd1671e6c9bb71ce8cbf1a8", changed: 733, maxChannelDelta: 58 },
      "w1440-dpr2-s0.8": { v138Size: "484x134", kitSize: "484x134", v138Sha256: "da61bf39c60bb47d34b46836695db2fdb23a42980e224f9e3ada99c2e334c792", kitSha256: "30c7d141ad83ec3fb8c610400a2a76d5659484b68e710efeaa1c642785a3d9c5", changed: 274, maxChannelDelta: 58 },
      "w1440-dpr2-s1": { v138Size: "484x148", kitSize: "484x148", v138Sha256: "70529c6288aacf449b3796a5502abefc807c4f4f31d623e82a2fcc30f3ed4f62", kitSha256: "b870f446985ac71036d3dee20c4f0fc0c7a44652b2e5ca7755dc0bac9854adc7", changed: 371, maxChannelDelta: 58 },
      "w1440-dpr2-s2": { v138Size: "484x216", kitSize: "484x216", v138Sha256: "56bb180dc17007d22c06b021fde2245cced654e9f193b3f317e27f45b74f62d5", kitSha256: "b9bf6e3d2b6a312752a200a819526527abfb17f3a21b7a632fb1b9b487c0ecb0", changed: 1263, maxChannelDelta: 58 },
      "w1280-dpr1-s0.8": { v138Size: "242x67", kitSize: "242x67", v138Sha256: "f3256a0d8fed77d9eb94c1c9c87ca83538b56f6e36388a4bd59cf599a1b5e1da", kitSha256: "12ba251bc5661b612236e952e12620bef9674258ee0227e212e3c4933b595b89", changed: 87, maxChannelDelta: 54 },
      "w1280-dpr1-s1": { v138Size: "242x74", kitSize: "242x74", v138Sha256: "f0485f562755a5fb5520874df0271aff823ca24d2e1a9c9279ad8c49369253a1", kitSha256: "49d865bf14a685198d8e98e0c48626588b3ed04ee33e166028ffa7cc9c8a84f6", changed: 126, maxChannelDelta: 58 },
      "w1280-dpr1-s2": { v138Size: "242x108", kitSize: "242x108", v138Sha256: "576d305cc82e47ebc90963e2d07c8d9e4616f67721d10ced976fdca03fbb7cf2", kitSha256: "cc67a45d55844fded40f602c7212d1276776f16e8e1f3b528d44e3e451a85da9", changed: 370, maxChannelDelta: 58 },
      "w1280-dpr1.25-s2": { v138Size: "303x135", kitSize: "303x135", v138Sha256: "3aacb1d2e33dfbdc6132b4e657bd3d14af0c085f75fa0d4c7dcf34ee24b8ca3c", kitSha256: "ba2b58532bce8c6cc3b229dc0fece22ec86b5fda93c3e85804360dc81517da86", changed: 534, maxChannelDelta: 58 },
      "w1280-dpr1.5-s2": { v138Size: "363x162", kitSize: "363x162", v138Sha256: "aa6528a3ceb766d176412bd9952e6e33b11e37fe883adf5b4c2432cf16ac28a5", kitSha256: "c4fba37d2c4b3a2136a4f2d8026727ca01a308030ceaa3ab2420611e98523b32", changed: 733, maxChannelDelta: 58 },
      "w1280-dpr2-s0.8": { v138Size: "484x134", kitSize: "484x134", v138Sha256: "7d7274d4368e4ba123af959949d72d9411d222a783dac8d5f73da4a50097639c", kitSha256: "3256cbbb8137eba75022285d7cc66b33edfb4753818c043fb75b65592a91b21a", changed: 274, maxChannelDelta: 58 },
      "w1280-dpr2-s1": { v138Size: "484x148", kitSize: "484x148", v138Sha256: "25b77b84a1ebb0bba7ddf309cd8c94396ef40756574f6b209582f2a789e48bdf", kitSha256: "bda51954c38de16b335a5d61dff4e11536fbaf06f1782a0347201cc9a011f9bb", changed: 371, maxChannelDelta: 58 },
      "w1280-dpr2-s2": { v138Size: "484x216", kitSize: "484x216", v138Sha256: "54098588273cb699cab880b6e1eba815da10515aaeaed611ab8a2d05829398e0", kitSha256: "6c295a3f5d54c977402ef2719a60ba1077e88563644dd9ed405fa932689c310c", changed: 1263, maxChannelDelta: 58 },
      "w1024-dpr1-s0.8": { v138Size: "235x67", kitSize: "235x67", v138Sha256: "9513b942a81991dc58cf0b0589d10f924d257d204db7f0dc460b8786145bea41", kitSha256: "df13259f0c16d64a298d6c53b2bc29b1dc02c971d1d8ef7d08dca3ca54d29d3f", changed: 87, maxChannelDelta: 54 },
      "w1024-dpr1-s1": { v138Size: "235x74", kitSize: "235x74", v138Sha256: "0039165a7ab0bf9de8659ea6cd1c8a89db67a8de550cb88a9a1dee2e66fafbea", kitSha256: "c555eb13e4afd50c28cc8568a5168909fb0621655b505b9a24cf5fd8a5fcf2c3", changed: 126, maxChannelDelta: 58 },
      "w1024-dpr1-s2": { v138Size: "235x108", kitSize: "235x108", v138Sha256: "9dc995c6d35be7173d09679b37552e6b6c107f537cdd346cd070bbc567a4a6b3", kitSha256: "a57f14e54886c87c9e5d8bd9bbb4a4a0483d1a1a5351afe95a23d062feff1e9b", changed: 370, maxChannelDelta: 58 },
      "w1024-dpr1.25-s2": { v138Size: "294x135", kitSize: "294x135", v138Sha256: "5d36e7ccb4495a69e0c24e7ba426c17310b79461602285d1875d41c82b69bafe", kitSha256: "ae587641e31b044d6df7a091338cfebab91026a06cdead513b2a059c7179be3e", changed: 534, maxChannelDelta: 58 },
      "w1024-dpr1.5-s2": { v138Size: "353x162", kitSize: "353x162", v138Sha256: "8a999eadf1a87542950bcb78e5ea6a17fc6ad4ebd3620b268e4bd44a3e612748", kitSha256: "70f7a36c1745b465ca4ed43fdeedd2b20c2fd20e5df8bc07a8acf5954dbb8f79", changed: 733, maxChannelDelta: 58 },
      "w1024-dpr2-s0.8": { v138Size: "470x134", kitSize: "470x134", v138Sha256: "c137773377b3d73cc2b8d4491fd37fe611d32da52001812e338c7c2806c01073", kitSha256: "e55aa7d9b8218ea7f2e4efdc8f9ea602d061afec547605da7982d099e363e2d3", changed: 264, maxChannelDelta: 58 },
      "w1024-dpr2-s1": { v138Size: "470x148", kitSize: "470x148", v138Sha256: "fb65635c282e57356a01ff2187346c4d9d88ca262ffc31d7c9fe97926979c14b", kitSha256: "28160ba68ce9cff6843f1a5e3640573513fb13c872af99bf8c7a114593b2492a", changed: 371, maxChannelDelta: 58 },
      "w1024-dpr2-s2": { v138Size: "470x216", kitSize: "470x216", v138Sha256: "0feab956139251cd4299a8a3749e9cdbf02718d6216f604367cbed506c92c7f8", kitSha256: "e745a2d676644a68c5fb424150e552226e1eb1ba6a0eee7cb582d250ece6c861", changed: 1263, maxChannelDelta: 58 },
      "w412-dpr1-s0.8": { v138Size: "248x67", kitSize: "248x67", v138Sha256: "be3ccc7e93bad1707dd2539777b72260c10d8a82007a1094fd55a438bcec23e6", kitSha256: "2ce07464dc73a97b44f63c31a411da9ad0fa5a814da5927a40bf7011c8ddaa36", changed: 87, maxChannelDelta: 54 },
      "w412-dpr1-s1": { v138Size: "248x74", kitSize: "248x74", v138Sha256: "40b78ff4eb063b58b35f6d3c13763625c6c07c2b30dcc8f4454117ada0582d46", kitSha256: "d8d27eebfc47d915140c5ef89d343fa2297d21328ff4aace1779388dbfdf89b3", changed: 126, maxChannelDelta: 58 },
      "w412-dpr1-s2": { v138Size: "248x108", kitSize: "248x108", v138Sha256: "c146c067f6d273f379f24ddd44b3848330f87dae1035a9a444d2968f78b13017", kitSha256: "2d199f382ab9f9d7e7ae7ef74b12d52afbeb0a0cc48cad4d723980397b0e1051", changed: 370, maxChannelDelta: 58 },
      "w412-dpr1.25-s2": { v138Size: "310x135", kitSize: "310x135", v138Sha256: "2c92c53d4657949531a9532e9db76e5d82dc72cf8c649f1c662ab06c037ad40f", kitSha256: "81338c1267d1c7056fe9b8144fe64915e41078a84f493aa39d5d834b1f5bea71", changed: 534, maxChannelDelta: 58 },
      "w412-dpr1.5-s2": { v138Size: "372x162", kitSize: "372x162", v138Sha256: "f8feb3c6725be65fdeb8d10d677ebe4c9309ef3c0755d69d4c13acb017fecc58", kitSha256: "d4620b7bb3335c9deebe09918c1cc322675dec72da1865fef0781fb20b5a4ee1", changed: 733, maxChannelDelta: 58 },
      "w412-dpr2-s0.8": { v138Size: "496x134", kitSize: "496x134", v138Sha256: "539771861fdf9e42aeb3230d657da6996b36fe4dfa64b959ad2510dff2162e02", kitSha256: "1df2497e12c92954ad579fec1d9c4a2938a6cf8542109436b34e741481152dc2", changed: 274, maxChannelDelta: 58 },
      "w412-dpr2-s1": { v138Size: "496x148", kitSize: "496x148", v138Sha256: "b061071c5a1c966e3209e54f65471d111ff49e890b3223a4883d0c930f77802e", kitSha256: "8b38d0cfc23fa3004023773dc3df77bf4ec698a62a72f303fdf49d37c4655390", changed: 371, maxChannelDelta: 58 },
      "w412-dpr2-s2": { v138Size: "496x216", kitSize: "496x216", v138Sha256: "00975e211f6e888bfda572d992f42a5739eb461e339211cf1ce9b56758091dfc", kitSha256: "684c44bbbda5806063dfd7c6bb412fc9dcb3993ba204dfb82214104fca782d05", changed: 1263, maxChannelDelta: 58 },
      "w412-touch-dpr1-s0.8": { v138Size: "248x67", kitSize: "248x67", v138Sha256: "32429fd99ad3666f9d78c6a58a3ab8b2a909cf763ed21c131c7421cdaacb0d10", kitSha256: "3d01c41a8f42a04ebf8a3e9d57f8d3afd2cf04337d28b1c9802364b482371343", changed: 87, maxChannelDelta: 54 },
      "w412-touch-dpr1-s1": { v138Size: "248x74", kitSize: "248x74", v138Sha256: "44e9995146f59be026daa9d54c4d4058bdc41c229bf61ca1e010a7bb464010c4", kitSha256: "937a26286b3dd2252200dbd86fd8ecd1ab203ddc786fbfe0c9da0a32b49c9335", changed: 126, maxChannelDelta: 58 },
      "w412-touch-dpr1-s2": { v138Size: "248x108", kitSize: "248x108", v138Sha256: "28e836ca4a0d35dface7eefa2807a5f8d1d1df28c1be58e2878b0c87b5dbfdba", kitSha256: "a908bfde2b1d8a7c4d0efcf6cc0bb381db0512f7d198cc69cebb15a21b4664d8", changed: 370, maxChannelDelta: 58 },
      "w412-touch-dpr1.25-s2": { v138Size: "310x135", kitSize: "310x135", v138Sha256: "3d2b100bd6fb36b913a39e8a346373ed012d680bd85eb52d35d302912e505778", kitSha256: "0db9a19879a8309a4b385826531fc15b7a41af405970e2c60b8986570efeec32", changed: 534, maxChannelDelta: 58 },
      "w412-touch-dpr1.5-s2": { v138Size: "372x162", kitSize: "372x162", v138Sha256: "3516e81e1fe966a1677db091cfe308527ae6847279a22a35ea1c3e2bcf3049b8", kitSha256: "f730cc2dfd98bcda3a2e02ade83d22149c4e6d51c8f117339f19edce43d2e745", changed: 733, maxChannelDelta: 58 },
      "w412-touch-dpr2-s0.8": { v138Size: "496x134", kitSize: "496x134", v138Sha256: "b31ba3222eb0a5bbc242539dd4cf2fff26e31fbd30a42cf69bf03b82a402ae60", kitSha256: "330a8dd7cb6a5962a18d489005d944299aab1070384685cce10a31ee8b876718", changed: 274, maxChannelDelta: 58 },
      "w412-touch-dpr2-s1": { v138Size: "496x148", kitSize: "496x148", v138Sha256: "bcb9b5923a442bb817a046b25a5f9156fec7f03dd5cc8c5a26d36d3f9a7e4b6c", kitSha256: "ad3562c1855b5cf5f7a070ffb7879a29c9defc9ac232dd7af5f9980c277f3b5a", changed: 371, maxChannelDelta: 58 },
      "w412-touch-dpr2-s2": { v138Size: "496x216", kitSize: "496x216", v138Sha256: "de5a28ae6ee16f121ee02bb635e08592c9f55ec65e89f1bf8c4d5d8c113e72a2", kitSha256: "d8f9e1fc0e18bf67fbaebc9670fb6be8bbe5d3a8b9a2f4dc54009552be103fc7", changed: 1263, maxChannelDelta: 58 },
    },
  }],
};
