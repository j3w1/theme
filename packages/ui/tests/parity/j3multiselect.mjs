// C1 row 19. v1.38 state-demo.js uses the same three colours for every state.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-multiple`;
const kit = ".j3-multiselect:has(#parity-multiselect)";
// Analyst A184: the States card draws no open list, so open presses the live Topics example's own chevron and compares
// the real list: filter bar, Clear and checks. .multi-stage beside it is a static copy and is not used.
const topics = "#example .multi-usage > .j3-multiple";
// Analyst A81 (star156, WCAG 1.4.4), follow-up 3: the chip's line box never drops below the font's text box
// (1.2em), so from text scale 1.3 the chip grows past v1.38's fixed 18 px, whose text box already crosses its
// 16 px content box there. Selected and Disabled are pinned at scales 1.3 and 2 only; every other state,
// scale and part stays exact. Pins from hosted parity 50672273069 on 092c0c4f, whose chip CSS this head keeps.
const A81 = {
  ruling: "Analyst A81: chips grow only where v1.38's 18 px chip text would cross its frame",
  cause: "A81: star156 / WCAG 1.4.4; v1.38's chip text overflows its frame there",
  removalTrigger: "permanent",
};
const A81_13 = {
  ...A81,
  cause: "A81: v1.38's ~16.9 px text box already exceeds its 16 px content box there",
};

export default {
  id: "j3multiselect",
  route: "/components/j3multiselect/",
  v138: { hash: "j3multiselect" },
  kit: {
    fixture: "/tests/browser/parity-multiselect.ts",
    component: "J3Multiselect",
    props: { id: "parity-multiselect", label: "Colours", options: ["Red", "Rose", "Mint"], modelValue: ["Red", "Rose"] },
  },
  parts: {
    root: ":scope",
    // Every part exists once in every state. In the open list, label is the filter's text and chevron the first row.
    label: ":scope > :is(.j3-label, .j3-select-label), :scope input",
    chevron: ':scope .j3-chevron, :scope .j3-select-end svg, :scope [role="option"]:first-child',
  },
  states: {
    empty: { inventory: "Empty", drive: "rest", v138: unit(1), kit, props: { modelValue: [] } },
    selected: { inventory: "Selected", drive: "rest", v138: unit(2), kit },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(3), kit, props: { disabled: true } },
    open: {
      inventory: "Open, two of four topics checked (live Example, A184)", drive: "rest", scrollLayer: true,
      v138: `${topics} .j3-fly`,
      v138Open: { trigger: `${topics} button.j3-multi-open`, selector: `${topics} .j3-fly:popover-open`, whenHidden: true },
      kit: ".j3-multiselect .j3-popover-panel",
      props: {
        label: "Topics", searchable: true, options: ["Releases", "Components", "Guides", "App themes"],
        modelValue: ["Releases", "Components"], openList: true,
      },
    },
  },
  allow: [
    { ...A81_13, id: "a81-disabled-root-height-s1-3", state: "disabled", scale: 1.3, part: "root", property: "height", v138: 52.421875, kit: 53.578125 },
    { ...A81, id: "a81-disabled-root-height-s2", state: "disabled", scale: 2, part: "root", property: "height", v138: 64.5, kit: 74.90625 },
    { ...A81_13, id: "a81-selected-root-height-s1-3", state: "selected", scale: 1.3, part: "root", property: "height", v138: 52.421875, kit: 53.578125 },
    { ...A81, id: "a81-selected-root-height-s2", state: "selected", scale: 2, part: "root", property: "height", v138: 64.5, kit: 74.90625 },
    {
      ...A81_13, id: "a81-disabled-pixels-s1-3", state: "disabled",
      pixels: {
        "w1024-dpr1-s1.3": {"v138Size": "165x60", "kitSize": "165x61", "v138Sha256": "857137819791068043c11e116a5b5fc6e441eec335a19504e4d429a5fcbb3ee5", "kitSha256": "a8f7457280a9132f20aaecb1f25eed90298afefd0244ee7a38334b5f2d5b2984", "changed": 853},
        "w1024-dpr1.25-s1.3": {"v138Size": "206x75", "kitSize": "206x76", "v138Sha256": "c137ce9c837276d9c501bdb5377ff9bacd9dde97d2143a3a82641891131683e2", "kitSha256": "58df80408072842011bc6d8a2fad1b1f1b5253ec6cedf3a5025c81e1d3803727", "changed": 1881},
        "w1024-dpr1.5-s1.3": {"v138Size": "248x90", "kitSize": "248x92", "v138Sha256": "27fc2e1c765d014f66c85a1e4e4aacf36adfef90b97cce9fce6fe6e535fd357e", "kitSha256": "ef3b653a359d18c9ea8122f6005672297b56cd4b557ef0a40979f777dea785c0", "changed": 2538},
        "w1024-dpr2-s1.3": {"v138Size": "330x120", "kitSize": "330x122", "v138Sha256": "f6b020e04d479dab0b8ab84d91afd6489abf4ab556ecae855f2540bb24e80b14", "kitSha256": "ed5fd4d4689c93058a883e8c003540e65b21d68eb22c1601324c5cc30cea8b7b", "changed": 3510},
        "w1280-dpr1-s1.3": {"v138Size": "165x60", "kitSize": "165x61", "v138Sha256": "857137819791068043c11e116a5b5fc6e441eec335a19504e4d429a5fcbb3ee5", "kitSha256": "a8f7457280a9132f20aaecb1f25eed90298afefd0244ee7a38334b5f2d5b2984", "changed": 853},
        "w1280-dpr1.25-s1.3": {"v138Size": "206x75", "kitSize": "206x76", "v138Sha256": "c137ce9c837276d9c501bdb5377ff9bacd9dde97d2143a3a82641891131683e2", "kitSha256": "58df80408072842011bc6d8a2fad1b1f1b5253ec6cedf3a5025c81e1d3803727", "changed": 1881},
        "w1280-dpr1.5-s1.3": {"v138Size": "248x90", "kitSize": "248x92", "v138Sha256": "76ff7308ca28a9b6709da7481f2958c8789532abfdcb73b1e755affece344b37", "kitSha256": "4f8b06f6f308ab4ee44440aa83e85d59311373630af176704bd2807d2da3d3be", "changed": 2538},
        "w1280-dpr2-s1.3": {"v138Size": "330x120", "kitSize": "330x122", "v138Sha256": "578a0641a3ef156adda219d56d33e6d19c2a8622cf46b11c89d290cad261f0aa", "kitSha256": "6723427f57d7c362b35d929a8c19b046283e6782469a718a70f36eb50ad5c1eb", "changed": 3500},
        "w1440-dpr1-s1.3": {"v138Size": "165x60", "kitSize": "165x61", "v138Sha256": "857137819791068043c11e116a5b5fc6e441eec335a19504e4d429a5fcbb3ee5", "kitSha256": "a8f7457280a9132f20aaecb1f25eed90298afefd0244ee7a38334b5f2d5b2984", "changed": 853},
        "w1440-dpr1.25-s1.3": {"v138Size": "206x75", "kitSize": "206x76", "v138Sha256": "c137ce9c837276d9c501bdb5377ff9bacd9dde97d2143a3a82641891131683e2", "kitSha256": "58df80408072842011bc6d8a2fad1b1f1b5253ec6cedf3a5025c81e1d3803727", "changed": 1881},
        "w1440-dpr1.5-s1.3": {"v138Size": "248x90", "kitSize": "248x92", "v138Sha256": "d8c3d246d43ecc94e587b1f51cf609f05045f84f5226986c48530228c7244ac8", "kitSha256": "c97a19fe79dbdbd1370058f6d7934cdb64f52bb5e59e695b2759b2c0e1fc3109", "changed": 2538},
        "w1440-dpr2-s1.3": {"v138Size": "330x120", "kitSize": "330x122", "v138Sha256": "578a0641a3ef156adda219d56d33e6d19c2a8622cf46b11c89d290cad261f0aa", "kitSha256": "6723427f57d7c362b35d929a8c19b046283e6782469a718a70f36eb50ad5c1eb", "changed": 3500},
        "w412-dpr1-s1.3": {"v138Size": "165x60", "kitSize": "165x61", "v138Sha256": "857137819791068043c11e116a5b5fc6e441eec335a19504e4d429a5fcbb3ee5", "kitSha256": "a8f7457280a9132f20aaecb1f25eed90298afefd0244ee7a38334b5f2d5b2984", "changed": 853},
        "w412-dpr1.25-s1.3": {"v138Size": "206x75", "kitSize": "206x76", "v138Sha256": "e2240bf68149bc1521b35fb5fbc3ef13206b3169fe1d686bb4efb2de54d4c35d", "kitSha256": "58df80408072842011bc6d8a2fad1b1f1b5253ec6cedf3a5025c81e1d3803727", "changed": 1881},
        "w412-dpr1.5-s1.3": {"v138Size": "248x90", "kitSize": "248x92", "v138Sha256": "d8c3d246d43ecc94e587b1f51cf609f05045f84f5226986c48530228c7244ac8", "kitSha256": "b80aa7c3aaf5747cf4cb2fde17532353ad606b52d4a80aad00a3c434d7121862", "changed": 2538},
        "w412-dpr2-s1.3": {"v138Size": "330x120", "kitSize": "330x122", "v138Sha256": "17cea9fb66110015adc1c213cd5df8be92d8459b1a1df105d11d982d7d800760", "kitSha256": "5a03219f6afaee4edb3807dcfc825fc69963b99db724a4afbdb3ee76e5b29f8a", "changed": 3510},
        "w412-touch-dpr1-s1.3": {"v138Size": "165x60", "kitSize": "165x61", "v138Sha256": "857137819791068043c11e116a5b5fc6e441eec335a19504e4d429a5fcbb3ee5", "kitSha256": "a8f7457280a9132f20aaecb1f25eed90298afefd0244ee7a38334b5f2d5b2984", "changed": 853},
        "w412-touch-dpr1.25-s1.3": {"v138Size": "206x75", "kitSize": "206x76", "v138Sha256": "c137ce9c837276d9c501bdb5377ff9bacd9dde97d2143a3a82641891131683e2", "kitSha256": "58df80408072842011bc6d8a2fad1b1f1b5253ec6cedf3a5025c81e1d3803727", "changed": 1881},
        "w412-touch-dpr1.5-s1.3": {"v138Size": "248x90", "kitSize": "248x92", "v138Sha256": "be1d29335c9aa15457d673713993007e01cc0ca7207c317b1700f6dc927d6b6a", "kitSha256": "79eb51e8be50ba4db234aacdd46d4b270d2008a9cfbedd45ca6f4c2ee644f01b", "changed": 2538},
        "w412-touch-dpr2-s1.3": {"v138Size": "330x120", "kitSize": "330x122", "v138Sha256": "8e79e88a980f24971ed074a996a83120302bb620209cbaff35ada01e97a9d135", "kitSha256": "926cec07bda33c4906c40a87f63e83ce0afeec54d4bb77370b9571839a7d5269", "changed": 3486},
      },
    },
    {
      ...A81, id: "a81-disabled-pixels-s2", state: "disabled",
      pixels: {
        "w1024-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x82", "v138Sha256": "39b8b4c5b22d63d81e1d678526a8c80f74e86e28dd10b386a4e96c6b6e40a0a8", "kitSha256": "0ad42b9c0470277fc42cfd60f9e80092c4029afcec09c5ec802206ff909a26b9", "changed": 3377},
        "w1024-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x103", "v138Sha256": "80967087f8b6ff995386e606c046a3a02cec9b1e5ebd39e7f8339d0b80506290", "kitSha256": "471ebe7140af3bc0f937300830899e937964d280c3573cc9c5b0270335e6ea2b", "changed": 5824},
        "w1024-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x123", "v138Sha256": "c312cbe57d688bfe1df08420f2d5bacdcce57bafa2f1a206098d560240df4676", "kitSha256": "675e8a4c3e015dd6206e1cddbe63c6700d0e6080040f8d731f3b1474781f6003", "changed": 7780},
        "w1024-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x164", "v138Sha256": "90b4fa6eef44f0076b080134f5b9f31698d6db5760be69fc28dd5997e7a54177", "kitSha256": "44675c986a4f0232853c709a17f768c0b4236b1a73586c860b1ebcdc6487db06", "changed": 13189},
        "w1280-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x82", "v138Sha256": "39b8b4c5b22d63d81e1d678526a8c80f74e86e28dd10b386a4e96c6b6e40a0a8", "kitSha256": "0ad42b9c0470277fc42cfd60f9e80092c4029afcec09c5ec802206ff909a26b9", "changed": 3377},
        "w1280-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x103", "v138Sha256": "80967087f8b6ff995386e606c046a3a02cec9b1e5ebd39e7f8339d0b80506290", "kitSha256": "471ebe7140af3bc0f937300830899e937964d280c3573cc9c5b0270335e6ea2b", "changed": 5824},
        "w1280-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x123", "v138Sha256": "ed1de42b2df83e6a13d8a5411c1fec570e3147d29fbc9b3bff12b6323eb6ee55", "kitSha256": "436e0998958b82bbe55d61a0e2dd3c7d3db6981bcd7a09009d318b07130b3d80", "changed": 7779},
        "w1280-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x164", "v138Sha256": "17cc92412c02bd60b78158f4cba66db7d40c25ddb68a99e8195fd668d1366d42", "kitSha256": "dff8dfbfd3ba83b223ba241a670c2116a549394e108b4b0925980e274ea6bea9", "changed": 13189},
        "w1440-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x82", "v138Sha256": "39b8b4c5b22d63d81e1d678526a8c80f74e86e28dd10b386a4e96c6b6e40a0a8", "kitSha256": "0ad42b9c0470277fc42cfd60f9e80092c4029afcec09c5ec802206ff909a26b9", "changed": 3377},
        "w1440-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x103", "v138Sha256": "80967087f8b6ff995386e606c046a3a02cec9b1e5ebd39e7f8339d0b80506290", "kitSha256": "471ebe7140af3bc0f937300830899e937964d280c3573cc9c5b0270335e6ea2b", "changed": 5824},
        "w1440-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x123", "v138Sha256": "ed1de42b2df83e6a13d8a5411c1fec570e3147d29fbc9b3bff12b6323eb6ee55", "kitSha256": "436e0998958b82bbe55d61a0e2dd3c7d3db6981bcd7a09009d318b07130b3d80", "changed": 7779},
        "w1440-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x164", "v138Sha256": "17cc92412c02bd60b78158f4cba66db7d40c25ddb68a99e8195fd668d1366d42", "kitSha256": "dff8dfbfd3ba83b223ba241a670c2116a549394e108b4b0925980e274ea6bea9", "changed": 13189},
        "w412-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x82", "v138Sha256": "39b8b4c5b22d63d81e1d678526a8c80f74e86e28dd10b386a4e96c6b6e40a0a8", "kitSha256": "0ad42b9c0470277fc42cfd60f9e80092c4029afcec09c5ec802206ff909a26b9", "changed": 3377},
        "w412-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x103", "v138Sha256": "80967087f8b6ff995386e606c046a3a02cec9b1e5ebd39e7f8339d0b80506290", "kitSha256": "471ebe7140af3bc0f937300830899e937964d280c3573cc9c5b0270335e6ea2b", "changed": 5824},
        "w412-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x123", "v138Sha256": "b70e4ebff4f3494304135c562912e800253c9f2ce12973e84fdae1559a9921c6", "kitSha256": "d6490e4912c19bb27db06c32b8d52dabffd361e8dda4943f010f976267041203", "changed": 7799},
        "w412-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x164", "v138Sha256": "17cc92412c02bd60b78158f4cba66db7d40c25ddb68a99e8195fd668d1366d42", "kitSha256": "dff8dfbfd3ba83b223ba241a670c2116a549394e108b4b0925980e274ea6bea9", "changed": 13189},
        "w412-touch-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x82", "v138Sha256": "39b8b4c5b22d63d81e1d678526a8c80f74e86e28dd10b386a4e96c6b6e40a0a8", "kitSha256": "0ad42b9c0470277fc42cfd60f9e80092c4029afcec09c5ec802206ff909a26b9", "changed": 3377},
        "w412-touch-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x103", "v138Sha256": "80967087f8b6ff995386e606c046a3a02cec9b1e5ebd39e7f8339d0b80506290", "kitSha256": "471ebe7140af3bc0f937300830899e937964d280c3573cc9c5b0270335e6ea2b", "changed": 5824},
        "w412-touch-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x123", "v138Sha256": "565c1f0b9d9426eb3e619c65e9c71dff263ab5fc81433ca611a7d3541fb2836e", "kitSha256": "597d6edef7c9ec6b65b650077f6b8f8bf5379fc5e8f377c3c695f3eaa3e717f2", "changed": 7801},
        "w412-touch-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x164", "v138Sha256": "d2577e05ab9840c6c5f5c9f69c15a80aa4a0cf83bf0a2c6257bd8536b9d226af", "kitSha256": "aeee30df16d4daa62cc52ce0156da7b939a977cf70bf9bc5be0d002f24b5ad20", "changed": 13157},
      },
    },
    {
      ...A81_13, id: "a81-selected-pixels-s1-3", state: "selected",
      pixels: {
        "w1024-dpr1-s1.3": {"v138Size": "165x60", "kitSize": "165x61", "v138Sha256": "c65260c171b4a9d0b7b8186104ca2a7a2a7c205e8fcf1ccd137e565f5e10eae8", "kitSha256": "feb6ceef17c080967c47b430ac2f6b66013999d75fa508d1b69eb054e14e2e95", "changed": 803},
        "w1024-dpr1.25-s1.3": {"v138Size": "206x75", "kitSize": "206x76", "v138Sha256": "27cacb9f27e06de01f0fdb5765db1d3592bd225cb8574ada2ba7e78655dee204", "kitSha256": "ef7a2ca4f0c5f7c87cea7a845c36009706721794768ad65cba15feb15d89d583", "changed": 1753},
        "w1024-dpr1.5-s1.3": {"v138Size": "248x90", "kitSize": "248x92", "v138Sha256": "3f5dc541c6519c93fb5cf8170a35ef1758985e9fa1d52f5164fa221cd36f9e04", "kitSha256": "3f631e1e982489c99a5d562108facae009a8597c94c20352881ff593f8174c6a", "changed": 2371},
        "w1024-dpr2-s1.3": {"v138Size": "330x120", "kitSize": "330x122", "v138Sha256": "d255afcaf464b9924cc67cb9f369281bcff7a5997f3f8eca06eb498f90537a23", "kitSha256": "9d48e8d71e7fb5c9d97de01ab2ff6bb920b295227f2d54c2d6de4abe15e646c3", "changed": 3254},
        "w1280-dpr1-s1.3": {"v138Size": "165x60", "kitSize": "165x61", "v138Sha256": "c65260c171b4a9d0b7b8186104ca2a7a2a7c205e8fcf1ccd137e565f5e10eae8", "kitSha256": "feb6ceef17c080967c47b430ac2f6b66013999d75fa508d1b69eb054e14e2e95", "changed": 803},
        "w1280-dpr1.25-s1.3": {"v138Size": "206x75", "kitSize": "206x76", "v138Sha256": "27cacb9f27e06de01f0fdb5765db1d3592bd225cb8574ada2ba7e78655dee204", "kitSha256": "ef7a2ca4f0c5f7c87cea7a845c36009706721794768ad65cba15feb15d89d583", "changed": 1753},
        "w1280-dpr1.5-s1.3": {"v138Size": "248x90", "kitSize": "248x92", "v138Sha256": "5b5fe697901224caa3b12b4995e7d8188425cea6712ee9599a7afc18b59897db", "kitSha256": "dddaeb2a87a9b10e3bfe976965e3d660509380254e9a04cec4f15a0fd06ff3de", "changed": 2371},
        "w1280-dpr2-s1.3": {"v138Size": "330x120", "kitSize": "330x122", "v138Sha256": "45a6c5f158e809b443a540e1366eadd0dc1e8ff8ccdf9eb3df672c142a924d72", "kitSha256": "071be3b7e2634d8cd1dedc8e50f0434b6264cba2ee6a74439fe146ece882e41c", "changed": 3252},
        "w1440-dpr1-s1.3": {"v138Size": "165x60", "kitSize": "165x61", "v138Sha256": "c65260c171b4a9d0b7b8186104ca2a7a2a7c205e8fcf1ccd137e565f5e10eae8", "kitSha256": "feb6ceef17c080967c47b430ac2f6b66013999d75fa508d1b69eb054e14e2e95", "changed": 803},
        "w1440-dpr1.25-s1.3": {"v138Size": "206x75", "kitSize": "206x76", "v138Sha256": "27cacb9f27e06de01f0fdb5765db1d3592bd225cb8574ada2ba7e78655dee204", "kitSha256": "ef7a2ca4f0c5f7c87cea7a845c36009706721794768ad65cba15feb15d89d583", "changed": 1753},
        "w1440-dpr1.5-s1.3": {"v138Size": "248x90", "kitSize": "248x92", "v138Sha256": "5059598627ff406a2f06d6602f8652c762506858b74a7482931bf67812cd74bf", "kitSha256": "3cafaf9d31e29a636c38f7779bdaef8d32637feff78f35bbff23b2e603476040", "changed": 2371},
        "w1440-dpr2-s1.3": {"v138Size": "330x120", "kitSize": "330x122", "v138Sha256": "a385513578c38dd47ce704e61dc81cb7759b8cf9f64f90573b47a63c4ba09fce", "kitSha256": "a77f12c24c825367ae3dc6d418d765fe0923435dbd577c26ca038627803ac7d3", "changed": 3251},
        "w412-dpr1-s1.3": {"v138Size": "165x60", "kitSize": "165x61", "v138Sha256": "c65260c171b4a9d0b7b8186104ca2a7a2a7c205e8fcf1ccd137e565f5e10eae8", "kitSha256": "feb6ceef17c080967c47b430ac2f6b66013999d75fa508d1b69eb054e14e2e95", "changed": 803},
        "w412-dpr1.25-s1.3": {"v138Size": "206x75", "kitSize": "206x76", "v138Sha256": "27cacb9f27e06de01f0fdb5765db1d3592bd225cb8574ada2ba7e78655dee204", "kitSha256": "ef7a2ca4f0c5f7c87cea7a845c36009706721794768ad65cba15feb15d89d583", "changed": 1753},
        "w412-dpr1.5-s1.3": {"v138Size": "248x90", "kitSize": "248x92", "v138Sha256": "1b0b96906d2f843cc7f5cd5b455f4224da6041db8c5686e3090a0fe63ca380bc", "kitSha256": "1aac150fb0b2e45f9fc8dc2387dbb54c2c1c63936789c8d397ab4cdad6eca049", "changed": 2371},
        "w412-dpr2-s1.3": {"v138Size": "330x120", "kitSize": "330x122", "v138Sha256": "87a22ec7332ec709c09056745adeeebea8ff4725e1cab844e6b79fe32c9af007", "kitSha256": "5f5f1da46020126f22182584ffd317703cbaea9476299e431f034c369e520cde", "changed": 3254},
        "w412-touch-dpr1-s1.3": {"v138Size": "165x60", "kitSize": "165x61", "v138Sha256": "c65260c171b4a9d0b7b8186104ca2a7a2a7c205e8fcf1ccd137e565f5e10eae8", "kitSha256": "feb6ceef17c080967c47b430ac2f6b66013999d75fa508d1b69eb054e14e2e95", "changed": 803},
        "w412-touch-dpr1.25-s1.3": {"v138Size": "206x75", "kitSize": "206x76", "v138Sha256": "27cacb9f27e06de01f0fdb5765db1d3592bd225cb8574ada2ba7e78655dee204", "kitSha256": "ef7a2ca4f0c5f7c87cea7a845c36009706721794768ad65cba15feb15d89d583", "changed": 1753},
        "w412-touch-dpr1.5-s1.3": {"v138Size": "248x90", "kitSize": "248x92", "v138Sha256": "db502bed03c45a10a9f959fc7776b92725ba86610096932c6485b5b6994650ce", "kitSha256": "35a1d7c34a2e7704f1e6930f98aa7c40a98a39e8396515b0966875a573bee7b1", "changed": 2370},
        "w412-touch-dpr2-s1.3": {"v138Size": "330x120", "kitSize": "330x122", "v138Sha256": "87a22ec7332ec709c09056745adeeebea8ff4725e1cab844e6b79fe32c9af007", "kitSha256": "5f5f1da46020126f22182584ffd317703cbaea9476299e431f034c369e520cde", "changed": 3254},
      },
    },
    {
      ...A81, id: "a81-selected-pixels-s2", state: "selected",
      pixels: {
        "w1024-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x82", "v138Sha256": "6be3ddfb0caade46b12fd315b50f306b7a15ee9d026ca5048c90f56ca31e50d1", "kitSha256": "34822b1d27fefe0e3e62904e964c952181a8fe7a6e4af593d79503b39737cd14", "changed": 3354},
        "w1024-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x103", "v138Sha256": "1ad3460e975db83be17520189e2833fe9a08d820004e271762e746d5a9ed8e2c", "kitSha256": "624b2e9abeb03a27a6a6311a423f0b0c7bd933175bbc40c7def0c16610420e8d", "changed": 5668},
        "w1024-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x123", "v138Sha256": "8a2ca35773c3d0eb5b7aa137df3713240a5dd8004acac4fb0dd3e2cd2c5315e1", "kitSha256": "ab04d7a318dfffcf50709c89a2a67e72401b23aea2443ee0dae7a8f0555001b0", "changed": 7556},
        "w1024-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x164", "v138Sha256": "e7ad02ffddb6c29456a21799abd42d8aa30c536234b0416021ca636b0bde7ee3", "kitSha256": "d46a42ec871449ce267f2b98678ae0ad129a425d0445056bad9f2c704e898361", "changed": 12865},
        "w1280-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x82", "v138Sha256": "6be3ddfb0caade46b12fd315b50f306b7a15ee9d026ca5048c90f56ca31e50d1", "kitSha256": "34822b1d27fefe0e3e62904e964c952181a8fe7a6e4af593d79503b39737cd14", "changed": 3354},
        "w1280-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x103", "v138Sha256": "1ad3460e975db83be17520189e2833fe9a08d820004e271762e746d5a9ed8e2c", "kitSha256": "624b2e9abeb03a27a6a6311a423f0b0c7bd933175bbc40c7def0c16610420e8d", "changed": 5668},
        "w1280-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x123", "v138Sha256": "8a2ca35773c3d0eb5b7aa137df3713240a5dd8004acac4fb0dd3e2cd2c5315e1", "kitSha256": "ab04d7a318dfffcf50709c89a2a67e72401b23aea2443ee0dae7a8f0555001b0", "changed": 7556},
        "w1280-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x164", "v138Sha256": "104b1457080f0f4fb32e55e74c5c3c1ec8cd5078709e1820bdfd782850b6588a", "kitSha256": "a46b89ee313374802295c618ec87f4da8d720a07b3c50a1bce2680c6bb3bdf08", "changed": 12865},
        "w1440-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x82", "v138Sha256": "6be3ddfb0caade46b12fd315b50f306b7a15ee9d026ca5048c90f56ca31e50d1", "kitSha256": "34822b1d27fefe0e3e62904e964c952181a8fe7a6e4af593d79503b39737cd14", "changed": 3354},
        "w1440-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x103", "v138Sha256": "1ad3460e975db83be17520189e2833fe9a08d820004e271762e746d5a9ed8e2c", "kitSha256": "624b2e9abeb03a27a6a6311a423f0b0c7bd933175bbc40c7def0c16610420e8d", "changed": 5668},
        "w1440-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x123", "v138Sha256": "8a2ca35773c3d0eb5b7aa137df3713240a5dd8004acac4fb0dd3e2cd2c5315e1", "kitSha256": "ab04d7a318dfffcf50709c89a2a67e72401b23aea2443ee0dae7a8f0555001b0", "changed": 7556},
        "w1440-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x164", "v138Sha256": "104b1457080f0f4fb32e55e74c5c3c1ec8cd5078709e1820bdfd782850b6588a", "kitSha256": "a46b89ee313374802295c618ec87f4da8d720a07b3c50a1bce2680c6bb3bdf08", "changed": 12865},
        "w412-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x82", "v138Sha256": "6be3ddfb0caade46b12fd315b50f306b7a15ee9d026ca5048c90f56ca31e50d1", "kitSha256": "34822b1d27fefe0e3e62904e964c952181a8fe7a6e4af593d79503b39737cd14", "changed": 3354},
        "w412-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x103", "v138Sha256": "1ad3460e975db83be17520189e2833fe9a08d820004e271762e746d5a9ed8e2c", "kitSha256": "624b2e9abeb03a27a6a6311a423f0b0c7bd933175bbc40c7def0c16610420e8d", "changed": 5668},
        "w412-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x123", "v138Sha256": "6f026c1b7f86877f6a3a897f901e5c56ff7315e4f5ae40a1148c96839080ac34", "kitSha256": "548d9eeb9294e0b1c69e31e885a0c5ffba502a75a66af08c8be46eb733bc721e", "changed": 7581},
        "w412-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x164", "v138Sha256": "d3adf359a9a2492490f21aa8208699c0fa1024d6ef377d6e40b8dfc3e415cab3", "kitSha256": "02e2da0b6bb8fd6bce98134ae57b2ba9a9efe68131f17ebbf2a863f2ee9ba6e8", "changed": 12881},
        "w412-touch-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x82", "v138Sha256": "6be3ddfb0caade46b12fd315b50f306b7a15ee9d026ca5048c90f56ca31e50d1", "kitSha256": "34822b1d27fefe0e3e62904e964c952181a8fe7a6e4af593d79503b39737cd14", "changed": 3354},
        "w412-touch-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x103", "v138Sha256": "1ad3460e975db83be17520189e2833fe9a08d820004e271762e746d5a9ed8e2c", "kitSha256": "624b2e9abeb03a27a6a6311a423f0b0c7bd933175bbc40c7def0c16610420e8d", "changed": 5668},
        "w412-touch-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x123", "v138Sha256": "9834db2c30a647fea1c48e2c6e7b3608c47fc579c63e85d5f9248a4ad1f566b9", "kitSha256": "67c504a142419ea715cefff7df453d816dc6d99a23576b7213c4cf2b41b96ded", "changed": 7581},
        "w412-touch-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x164", "v138Sha256": "104b1457080f0f4fb32e55e74c5c3c1ec8cd5078709e1820bdfd782850b6588a", "kitSha256": "a46b89ee313374802295c618ec87f4da8d720a07b3c50a1bce2680c6bb3bdf08", "changed": 12865},
      },
    },
  ],
};
