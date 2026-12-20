// J3TagInput against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C1 row 12 draws Empty, Populated and Disabled (38%) in the page's States card (#j3taginput).
// All three specimens stretch to their .state-render cell (kit.width: "container", A15). Per-state props set the
// tags and disabled flag (#214), using declared props plus the id hook only (#267). Hover and focus are real input
// driven on the box and input parts. Chips reuse J3Chip as-is (A78/A81); suggestions and invalid/readonly states
// are verified in packages/ui/tests/browser/tag-input.spec.mjs.
// A18 B2: disabled controls stay visually unchanged under a hovering pointer; v1.38's span.j3-chip:hover leaks
// --color-v5-hover onto the disabled "Draft" chip where the box centre falls on it on non-touch widths.
const B2 = "A18 B2, permanent: a disabled tag input keeps its chips unchanged under the pointer instead of v1.38's leaked span.j3-chip:hover fill";
const B2Cause = "Disabled tag input chips keep --color-v5-canvas under hover (A18 B2) while v1.38's span.j3-chip:hover leaks --color-v5-hover onto the chip under the box centre on non-touch captures.";
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-field`;
const kit = '[data-j3-cmp="J3TagInput"]:has(#parity-tag-input)';

export default {
  id: "j3taginput",
  route: "/components/j3taginput/",
  v138: { hash: "j3taginput" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3TagInput",
    props: { id: "parity-tag-input", label: "Labels" },
    width: "container",
  },
  parts: {
    root: ":scope",
    box: ":scope > div",
    control: ":scope > div > input",
  },
  states: {
    empty: { inventory: "Empty", drive: "rest", v138: unit(1), kit, props: { modelValue: [] } },
    "empty-hover": { inventory: "Empty (hover)", drive: "hover", target: "box", v138: unit(1), kit, props: { modelValue: [] } },
    "empty-focus": { inventory: "Empty (focus)", drive: "focus", target: "control", v138: unit(1), kit, props: { modelValue: [] } },
    populated: { inventory: "Populated", drive: "rest", v138: unit(2), kit, props: { modelValue: ["Review", "Draft"] } },
    "populated-focus": { inventory: "Populated (focus)", drive: "focus", target: "control", v138: unit(2), kit, props: { modelValue: ["Review", "Draft"] } },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(3), kit, props: { modelValue: ["Review", "Draft"], disabled: true } },
    "disabled-hover": { inventory: "Disabled (38%) under pointer", drive: "hover", target: "box", v138: unit(3), kit, props: { modelValue: ["Review", "Draft"], disabled: true } },
  },
  allow: [
    { id: "a18-b2-disabled-chip-hover-s1", ruling: B2, cause: B2Cause, removalTrigger: "permanent", state: "disabled-hover", scale: 1, pixels: {
      "w1024-dpr1-s1": { v138Size: "235x57", kitSize: "235x57", v138Sha256: "094c8d06404b52a09a33068edba0fbaf5524d28ee47fa4c5f1914e8c06a459bd", kitSha256: "21e50ecde96509bd09ca7edab9c90a206b20b6fd476539b63bb13c555928cf77", changed: 970 },
      "w1024-dpr1.25-s1": { v138Size: "294x71", kitSize: "294x71", v138Sha256: "42e2483a4d9c4385180fb49612b414c9e731aff73c3b94337a4e83d0ea31df6c", kitSha256: "a8aedddd709d1151b050da52b873f7af200558cec3db5387c59b7d38d007c9bf", changed: 1622 },
      "w1024-dpr1.5-s1": { v138Size: "353x86", kitSize: "353x86", v138Sha256: "709272c9acfde88846a692dbd37e1a4e4981f657cc22c6775743487bb1613d16", kitSha256: "d2a081d7ebb5b84c7fcb706bdcdfa23acf98e967c4f3dbbfde6b04bab1fa3164", changed: 2254 },
      "w1024-dpr2-s1": { v138Size: "470x114", kitSize: "470x114", v138Sha256: "da2cc4b8c1057879ed4efee3ac999f961f18fec89fdaf7afa7b51690e3f016d2", kitSha256: "e7f998e8cb80a6d25953a5fd06357e53a70ea307deb4b2e4fa1244f28dba787f", changed: 3748 },
      "w1280-dpr1-s1": { v138Size: "242x57", kitSize: "242x57", v138Sha256: "5119bf7125b666fe1a851977f34220ab5b2f07486a1e46428cfc861e2c7ee53d", kitSha256: "7dbe5febc8eecd55c11152aaa2442355906eb83493e080f77c697a6ed74a0b1a", changed: 970 },
      "w1280-dpr1.25-s1": { v138Size: "303x71", kitSize: "303x71", v138Sha256: "5fbdf865aa4be407856fdcc1266d429f7960914b8e9fd506cb0b233d7aaa3308", kitSha256: "eeb27c511c44421aab34fbedfb7096df20e64b255758183bc06ca9b9e87255d0", changed: 1622 },
      "w1280-dpr1.5-s1": { v138Size: "363x86", kitSize: "363x86", v138Sha256: "80c1f5cf5f00746fbc404fc8c3563673986359342f2526e9a24ab0477a43c5c9", kitSha256: "7b56e8a70f944814f0884b9f1cc5fb8f485700c7320d44d7a47bda827f497ef3", changed: 2254 },
      "w1280-dpr2-s1": { v138Size: "484x114", kitSize: "484x114", v138Sha256: "1f86b45c2f840ee3538c347834e4e31c1f4a2e8cf5f8d101911571812c0897e5", kitSha256: "8db6c14d319bd3077188da2f3902d0d3133dddfba26c1438c48520630501d7b2", changed: 3748 },
      "w1440-dpr1-s1": { v138Size: "242x57", kitSize: "242x57", v138Sha256: "5119bf7125b666fe1a851977f34220ab5b2f07486a1e46428cfc861e2c7ee53d", kitSha256: "7dbe5febc8eecd55c11152aaa2442355906eb83493e080f77c697a6ed74a0b1a", changed: 970 },
      "w1440-dpr1.25-s1": { v138Size: "303x71", kitSize: "303x71", v138Sha256: "5fbdf865aa4be407856fdcc1266d429f7960914b8e9fd506cb0b233d7aaa3308", kitSha256: "eeb27c511c44421aab34fbedfb7096df20e64b255758183bc06ca9b9e87255d0", changed: 1622 },
      "w1440-dpr1.5-s1": { v138Size: "363x86", kitSize: "363x86", v138Sha256: "80c1f5cf5f00746fbc404fc8c3563673986359342f2526e9a24ab0477a43c5c9", kitSha256: "7b56e8a70f944814f0884b9f1cc5fb8f485700c7320d44d7a47bda827f497ef3", changed: 2254 },
      "w1440-dpr2-s1": { v138Size: "484x114", kitSize: "484x114", v138Sha256: "1f86b45c2f840ee3538c347834e4e31c1f4a2e8cf5f8d101911571812c0897e5", kitSha256: "8db6c14d319bd3077188da2f3902d0d3133dddfba26c1438c48520630501d7b2", changed: 3748 },
    } },
    { id: "a18-b2-disabled-chip-hover-s1-15", ruling: B2, cause: B2Cause, removalTrigger: "permanent", state: "disabled-hover", scale: 1.15, pixels: {
      "w1024-dpr1-s1.15": { v138Size: "235x59", kitSize: "235x59", v138Sha256: "906752ea2739eec8699f3c50b7a8fd8fdb7869a4a4068f2ab9c81dd079daaecd", kitSha256: "a33d895520cace3e0d791b453104ddc71d466413a22db5d29e8998efc779c9b8", changed: 1026 },
      "w1024-dpr1.25-s1.15": { v138Size: "294x74", kitSize: "294x74", v138Sha256: "75213b769d5fa978f1906d41acd3cf4ab87740351b43841be1a396ed07511017", kitSha256: "cdaee0d653d912a7b84749f577684455eabfdc1b386fa90d41e965318abe1865", changed: 1820 },
      "w1024-dpr1.5-s1.15": { v138Size: "353x89", kitSize: "353x89", v138Sha256: "b017d8cbf207d0a103b0d2e742f3b5863d4626d34883cef41edbb20bdeda07d4", kitSha256: "4b0bae862240b82f9e12b3637bf0b69c1f1a4136a063190fb70e427abedc1618", changed: 2542 },
      "w1024-dpr2-s1.15": { v138Size: "470x118", kitSize: "470x118", v138Sha256: "08d96bca3b347e117fc48a5c059e77e021801aeb5625970813e91f5c489e65b2", kitSha256: "b5d0801ef54be2e145c84036bb39a3d80ea0ae81576d07a72bdb8d3660544c27", changed: 4038 },
      "w1280-dpr1-s1.15": { v138Size: "242x59", kitSize: "242x59", v138Sha256: "d178f582a8ade54b5d7b688cd65eb017885e7e17b2dbb8cbcefdd7550d60d189", kitSha256: "029fc15cc5b1d4d8ccf244f77ef19406b359b35e1834d478df10832545f65952", changed: 1026 },
      "w1280-dpr1.25-s1.15": { v138Size: "303x74", kitSize: "303x74", v138Sha256: "18bd8737b9d69040d82ab722bda35bd1331087d946cc5e76b09d4e52e09964f1", kitSha256: "1c3a10aa2129c3323341e955c0caf6c4bf222d650fbaee385efb635aa33e447b", changed: 1820 },
      "w1280-dpr1.5-s1.15": { v138Size: "363x89", kitSize: "363x89", v138Sha256: "e56350fdacb1814d806658642baf111b24abe36ef1d2a71630425d1427969faa", kitSha256: "83677bacbfbf11a271dce576eb9998795924ed8410e35bf93bb2c0cf2fb5cf99", changed: 2542 },
      "w1280-dpr2-s1.15": { v138Size: "484x118", kitSize: "484x118", v138Sha256: "11f2c6657640b0adb9d2d887050f0670ba3c03c7e498758477aa91efc1d51553", kitSha256: "75ae4a52ebbc8a9ce96e35963c6183fb5a4e8b07e20ed22d8414cd36d2950bd7", changed: 4038 },
      "w1440-dpr1-s1.15": { v138Size: "242x59", kitSize: "242x59", v138Sha256: "d178f582a8ade54b5d7b688cd65eb017885e7e17b2dbb8cbcefdd7550d60d189", kitSha256: "029fc15cc5b1d4d8ccf244f77ef19406b359b35e1834d478df10832545f65952", changed: 1026 },
      "w1440-dpr1.25-s1.15": { v138Size: "303x74", kitSize: "303x74", v138Sha256: "18bd8737b9d69040d82ab722bda35bd1331087d946cc5e76b09d4e52e09964f1", kitSha256: "1c3a10aa2129c3323341e955c0caf6c4bf222d650fbaee385efb635aa33e447b", changed: 1820 },
      "w1440-dpr1.5-s1.15": { v138Size: "363x89", kitSize: "363x89", v138Sha256: "e56350fdacb1814d806658642baf111b24abe36ef1d2a71630425d1427969faa", kitSha256: "83677bacbfbf11a271dce576eb9998795924ed8410e35bf93bb2c0cf2fb5cf99", changed: 2542 },
      "w1440-dpr2-s1.15": { v138Size: "484x118", kitSize: "484x118", v138Sha256: "11f2c6657640b0adb9d2d887050f0670ba3c03c7e498758477aa91efc1d51553", kitSha256: "75ae4a52ebbc8a9ce96e35963c6183fb5a4e8b07e20ed22d8414cd36d2950bd7", changed: 4038 },
    } },
    { id: "a18-b2-disabled-chip-hover-s1-3", ruling: B2, cause: B2Cause, removalTrigger: "permanent", state: "disabled-hover", scale: 1.3, pixels: {
      "w1024-dpr1-s1.3": { v138Size: "235x62", kitSize: "235x62", v138Sha256: "c137c748844d2ed260636fdd548359a750c385743876c3fc095245e89fb26f91", kitSha256: "63fdadfb29d6a071444a95e2c202526ff4a8d61c5a24e64be56f9d8c090bd1de", changed: 1123 },
      "w1024-dpr1.25-s1.3": { v138Size: "294x78", kitSize: "294x78", v138Sha256: "cf499a8f8c5a2f99290002d794f52f564cb8a5543e0030b9dd18081cd6c4d0b7", kitSha256: "01dfbecee84164960226316c39e67d3ac1ec3ce08bb6325df2621f90d67967b6", changed: 2049 },
      "w1024-dpr1.5-s1.3": { v138Size: "353x93", kitSize: "353x93", v138Sha256: "318d1cb805a7e0616b2c75ee6b9711d64379927efdbed756de63cf2c54ec074f", kitSha256: "6627e962e3640bf1ddc4c647fb1a0f04312155e97feedeb1f16ec49dcded6a75", changed: 2727 },
      "w1024-dpr2-s1.3": { v138Size: "470x124", kitSize: "470x124", v138Sha256: "3834b475971449e7dbe49227e763e32cf45c84515a6d39c054b9568bba154ed1", kitSha256: "ff02d4ed39bafb4a996ec071a767239e560566c037b8a8c306d4ea4b87e9c920", changed: 4369 },
      "w1280-dpr1-s1.3": { v138Size: "242x62", kitSize: "242x62", v138Sha256: "746eec1bcfe9c7070024154d637ce5df361e3bb51d1c94c52e02a99c069f0137", kitSha256: "0c26f05d06a4e91a81e67c8e845ae5ae217f5aff5154661a265acd7b4e06f07e", changed: 1123 },
      "w1280-dpr1.25-s1.3": { v138Size: "303x78", kitSize: "303x78", v138Sha256: "532296edf422be69f410ee48bc17aba55949ccee272771354648e84970e8345f", kitSha256: "d56770f996e2a05a84611624a104f9d4a437180a91dbf70d7e92417bee8ea5e7", changed: 2049 },
      "w1280-dpr1.5-s1.3": { v138Size: "363x93", kitSize: "363x93", v138Sha256: "b0bb57f46b5d560c41af43ed4a6ea0964336defb9d9349904e69ea69ca9daac9", kitSha256: "d04399701e60a9660c4bccc6ef520b49d932e4a7500f38b89e36fe495985b73a", changed: 2727 },
      "w1280-dpr2-s1.3": { v138Size: "484x124", kitSize: "484x124", v138Sha256: "a02094af9f2d880ef4063fbb0b68afb63c68b752820041ec09cfde8220701e62", kitSha256: "2c12acd14a3c6e129ebc239f87a9486f0bd4e849dd960b055ea68085d02c76ea", changed: 4369 },
      "w1440-dpr1-s1.3": { v138Size: "242x62", kitSize: "242x62", v138Sha256: "746eec1bcfe9c7070024154d637ce5df361e3bb51d1c94c52e02a99c069f0137", kitSha256: "0c26f05d06a4e91a81e67c8e845ae5ae217f5aff5154661a265acd7b4e06f07e", changed: 1123 },
      "w1440-dpr1.25-s1.3": { v138Size: "303x78", kitSize: "303x78", v138Sha256: "532296edf422be69f410ee48bc17aba55949ccee272771354648e84970e8345f", kitSha256: "d56770f996e2a05a84611624a104f9d4a437180a91dbf70d7e92417bee8ea5e7", changed: 2049 },
      "w1440-dpr1.5-s1.3": { v138Size: "363x93", kitSize: "363x93", v138Sha256: "b0bb57f46b5d560c41af43ed4a6ea0964336defb9d9349904e69ea69ca9daac9", kitSha256: "d04399701e60a9660c4bccc6ef520b49d932e4a7500f38b89e36fe495985b73a", changed: 2727 },
      "w1440-dpr2-s1.3": { v138Size: "484x124", kitSize: "484x124", v138Sha256: "a02094af9f2d880ef4063fbb0b68afb63c68b752820041ec09cfde8220701e62", kitSha256: "2c12acd14a3c6e129ebc239f87a9486f0bd4e849dd960b055ea68085d02c76ea", changed: 4369 },
    } },
    { id: "a18-b2-disabled-chip-hover-s2", ruling: B2, cause: B2Cause, removalTrigger: "permanent", state: "disabled-hover", scale: 2, pixels: {
      "w1280-dpr1-s2": { v138Size: "242x98", kitSize: "242x98", v138Sha256: "b7d4b18e2163f48e405cb2a53311334a8d02201d8b278e668eb107dbc6f8fe61", kitSha256: "2925df20c65952c779742c7a01badbcbad8364c5ffaa9d8294901ad6cecb3ef5", changed: 1408 },
      "w1280-dpr1.25-s2": { v138Size: "303x123", kitSize: "303x123", v138Sha256: "3ab6eb4eafb50a648adf7a85ad172193267d79c8833d83620b421306cc3d08b2", kitSha256: "5afe9cf3e6187537f312b4d56a481625f025eeb2aa4944956297aa9ab5392591", changed: 2421 },
      "w1280-dpr1.5-s2": { v138Size: "363x147", kitSize: "363x147", v138Sha256: "5af6a201f3fbeb1b2fc53206390542b51d0835168f72ec70fdc9137454cf9bbe", kitSha256: "8313f497c60457ea8fe7a8be59c3f44b8dfbc6b6fa3a43fcf634afc1f9acb209", changed: 3376 },
      "w1280-dpr2-s2": { v138Size: "484x196", kitSize: "484x196", v138Sha256: "939746562c8034aa327b5dbb3c52948bd9d4041698b32c1dccd8e0038ab5be71", kitSha256: "87f1d168da9a39e25b29ddca1426d244f6e1886d7b823eceaa87d8a955e380e6", changed: 5351 },
      "w1440-dpr1-s2": { v138Size: "242x98", kitSize: "242x98", v138Sha256: "b7d4b18e2163f48e405cb2a53311334a8d02201d8b278e668eb107dbc6f8fe61", kitSha256: "2925df20c65952c779742c7a01badbcbad8364c5ffaa9d8294901ad6cecb3ef5", changed: 1408 },
      "w1440-dpr1.25-s2": { v138Size: "303x123", kitSize: "303x123", v138Sha256: "3ab6eb4eafb50a648adf7a85ad172193267d79c8833d83620b421306cc3d08b2", kitSha256: "5afe9cf3e6187537f312b4d56a481625f025eeb2aa4944956297aa9ab5392591", changed: 2421 },
      "w1440-dpr1.5-s2": { v138Size: "363x147", kitSize: "363x147", v138Sha256: "5af6a201f3fbeb1b2fc53206390542b51d0835168f72ec70fdc9137454cf9bbe", kitSha256: "8313f497c60457ea8fe7a8be59c3f44b8dfbc6b6fa3a43fcf634afc1f9acb209", changed: 3376 },
      "w1440-dpr2-s2": { v138Size: "484x196", kitSize: "484x196", v138Sha256: "939746562c8034aa327b5dbb3c52948bd9d4041698b32c1dccd8e0038ab5be71", kitSha256: "87f1d168da9a39e25b29ddca1426d244f6e1886d7b823eceaa87d8a955e380e6", changed: 5351 },
      "w412-dpr1-s2": { v138Size: "366x74", kitSize: "366x74", v138Sha256: "822794d3f1d02834a154f924c758004c2f97fc451cf2145bbee5cec1f5e6573a", kitSha256: "44a0c524dd0f32c7c8347d6c10a9f3938a7d46bd6c37a3686e6d83840b33ce85", changed: 1408 },
      "w412-dpr1.25-s2": { v138Size: "458x93", kitSize: "458x93", v138Sha256: "f521148b7fe6fbdb3fee69bc48dceed16125672a10ef0fb1e22833c182aafcb7", kitSha256: "fabb1ea7ecee3ba70b3d094de5886ddd88ea5b580c5bfcbd6a968dcd30aadaa4", changed: 2421 },
      "w412-dpr1.5-s2": { v138Size: "549x111", kitSize: "549x111", v138Sha256: "a50e3e794d353b176515221c4a20f04a9322d4f65db7d10c2c0ce6b70f54e2dc", kitSha256: "09c30e3e8138ae801267142d075363dfe996c1a8f50ace58dd422933f2879e40", changed: 3251 },
      "w412-dpr2-s2": { v138Size: "732x148", kitSize: "732x148", v138Sha256: "0ab1aaec7621256bf914d5521223259eae0730baed9ac3941ec385567648c45e", kitSha256: "0f5f6339f9427a701a0d938cf9bd86c85b7d950c4668db4969fee2943a720be2", changed: 5351 },
    } },
  ],
};
