// C1 row 19. v1.38 state-demo.js uses the same three colours for every state.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-multiple`;
const kit = ".j3-multiselect:has(#parity-multiselect)";
// Analyst A81 (star156, WCAG 1.4.4): at text scale 2 the chip grows past v1.38's fixed 18 px, whose text
// would cross the chip frame there. Selected and Disabled are pinned at scale 2 only; every other state,
// scale and part stays exact. Pins from hosted parity 50660299303, whose chip declarations render
// identically to this head (only a comment differs).
const A81 = {
  ruling: "Analyst A81: chips grow only where v1.38's 18 px chip text would cross its frame",
  cause: "A81: star156 / WCAG 1.4.4; v1.38's chip text overflows its frame there",
  removalTrigger: "permanent",
};

export default {
  id: "j3multiselect",
  route: "/components/j3multiselect/",
  v138: { hash: "j3multiselect" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Multiselect",
    props: { id: "parity-multiselect", label: "Colours", options: ["Red", "Rose", "Mint"], modelValue: ["Red", "Rose"] },
  },
  parts: {
    root: ":scope",
    label: ":scope > :is(.j3-label, .j3-select-label)",
    chevron: ":scope .j3-chevron, :scope .j3-select-end svg",
  },
  states: {
    empty: { inventory: "Empty", drive: "rest", v138: unit(1), kit, props: { modelValue: [] } },
    selected: { inventory: "Selected", drive: "rest", v138: unit(2), kit },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(3), kit, props: { disabled: true } },
  },
  allow: [
    { ...A81, id: "a81-disabled-root-height-s2", state: "disabled", scale: 2, part: "root", property: "height", v138: 64.5, kit: 70.5 },
    { ...A81, id: "a81-selected-root-height-s2", state: "selected", scale: 2, part: "root", property: "height", v138: 64.5, kit: 70.5 },
    {
      ...A81, id: "a81-disabled-pixels-s2", state: "disabled",
      pixels: {
        "w1024-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x78", "v138Sha256": "39b8b4c5b22d63d81e1d678526a8c80f74e86e28dd10b386a4e96c6b6e40a0a8", "kitSha256": "f93c2b067f35042ae76c13ec93ad019991c1ee23178bbfaa1b4b7bd1a702a588", "changed": 2679},
        "w1024-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x98", "v138Sha256": "80967087f8b6ff995386e606c046a3a02cec9b1e5ebd39e7f8339d0b80506290", "kitSha256": "2396d1b08eab6318c5d3fab93ac34b0c15e613d11e21e28854184136550c1c94", "changed": 4911},
        "w1024-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x117", "v138Sha256": "c312cbe57d688bfe1df08420f2d5bacdcce57bafa2f1a206098d560240df4676", "kitSha256": "30c1437b1b490dfb34e33731718c1e3f297e50b862b90d0c0030a189e6286d73", "changed": 6391},
        "w1024-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x156", "v138Sha256": "90b4fa6eef44f0076b080134f5b9f31698d6db5760be69fc28dd5997e7a54177", "kitSha256": "c4241946164e6a1648418f8c2f9e81a0652daebdebebea23bc0f4ac339579e2d", "changed": 10568},
        "w1280-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x78", "v138Sha256": "39b8b4c5b22d63d81e1d678526a8c80f74e86e28dd10b386a4e96c6b6e40a0a8", "kitSha256": "f93c2b067f35042ae76c13ec93ad019991c1ee23178bbfaa1b4b7bd1a702a588", "changed": 2679},
        "w1280-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x98", "v138Sha256": "80967087f8b6ff995386e606c046a3a02cec9b1e5ebd39e7f8339d0b80506290", "kitSha256": "2396d1b08eab6318c5d3fab93ac34b0c15e613d11e21e28854184136550c1c94", "changed": 4911},
        "w1280-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x117", "v138Sha256": "ed1de42b2df83e6a13d8a5411c1fec570e3147d29fbc9b3bff12b6323eb6ee55", "kitSha256": "32957d720b5cbd05b3f3bb0097e9f313d6c998872e29c604bd368b985fececba", "changed": 6390},
        "w1280-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x156", "v138Sha256": "17cc92412c02bd60b78158f4cba66db7d40c25ddb68a99e8195fd668d1366d42", "kitSha256": "97e467742b051661d42278e41a1a4636c68b424c7b226c367b894ad3b5ed56de", "changed": 10568},
        "w1440-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x78", "v138Sha256": "39b8b4c5b22d63d81e1d678526a8c80f74e86e28dd10b386a4e96c6b6e40a0a8", "kitSha256": "f93c2b067f35042ae76c13ec93ad019991c1ee23178bbfaa1b4b7bd1a702a588", "changed": 2679},
        "w1440-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x98", "v138Sha256": "80967087f8b6ff995386e606c046a3a02cec9b1e5ebd39e7f8339d0b80506290", "kitSha256": "2396d1b08eab6318c5d3fab93ac34b0c15e613d11e21e28854184136550c1c94", "changed": 4911},
        "w1440-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x117", "v138Sha256": "ed1de42b2df83e6a13d8a5411c1fec570e3147d29fbc9b3bff12b6323eb6ee55", "kitSha256": "32957d720b5cbd05b3f3bb0097e9f313d6c998872e29c604bd368b985fececba", "changed": 6390},
        "w1440-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x156", "v138Sha256": "17cc92412c02bd60b78158f4cba66db7d40c25ddb68a99e8195fd668d1366d42", "kitSha256": "97e467742b051661d42278e41a1a4636c68b424c7b226c367b894ad3b5ed56de", "changed": 10568},
        "w412-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x78", "v138Sha256": "39b8b4c5b22d63d81e1d678526a8c80f74e86e28dd10b386a4e96c6b6e40a0a8", "kitSha256": "f93c2b067f35042ae76c13ec93ad019991c1ee23178bbfaa1b4b7bd1a702a588", "changed": 2679},
        "w412-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x98", "v138Sha256": "80967087f8b6ff995386e606c046a3a02cec9b1e5ebd39e7f8339d0b80506290", "kitSha256": "2396d1b08eab6318c5d3fab93ac34b0c15e613d11e21e28854184136550c1c94", "changed": 4911},
        "w412-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x117", "v138Sha256": "b70e4ebff4f3494304135c562912e800253c9f2ce12973e84fdae1559a9921c6", "kitSha256": "352cfb83cb4d0ec5149fc9b35ffd183ec1bf1bb3b16004aec071472c4551b088", "changed": 6315},
        "w412-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x156", "v138Sha256": "17cc92412c02bd60b78158f4cba66db7d40c25ddb68a99e8195fd668d1366d42", "kitSha256": "97e467742b051661d42278e41a1a4636c68b424c7b226c367b894ad3b5ed56de", "changed": 10568},
        "w412-touch-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x78", "v138Sha256": "39b8b4c5b22d63d81e1d678526a8c80f74e86e28dd10b386a4e96c6b6e40a0a8", "kitSha256": "f93c2b067f35042ae76c13ec93ad019991c1ee23178bbfaa1b4b7bd1a702a588", "changed": 2679},
        "w412-touch-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x98", "v138Sha256": "80967087f8b6ff995386e606c046a3a02cec9b1e5ebd39e7f8339d0b80506290", "kitSha256": "2396d1b08eab6318c5d3fab93ac34b0c15e613d11e21e28854184136550c1c94", "changed": 4911},
        "w412-touch-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x117", "v138Sha256": "565c1f0b9d9426eb3e619c65e9c71dff263ab5fc81433ca611a7d3541fb2836e", "kitSha256": "9b6eddf9793c7e5dc77b183ed9fb627f6ecbbefa8b67cccad226268b95e80f86", "changed": 6316},
        "w412-touch-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x156", "v138Sha256": "d2577e05ab9840c6c5f5c9f69c15a80aa4a0cf83bf0a2c6257bd8536b9d226af", "kitSha256": "1731bc118aeb243204824eb4eefc4261bdc1d6bebcb8e447162679a53bcca5fd", "changed": 10564},
      },
    },
    {
      ...A81, id: "a81-selected-pixels-s2", state: "selected",
      pixels: {
        "w1024-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x78", "v138Sha256": "6be3ddfb0caade46b12fd315b50f306b7a15ee9d026ca5048c90f56ca31e50d1", "kitSha256": "9807ebebe61653b27ea71656f4816ac75610dede23ae835ef4be1f01b34c9f09", "changed": 2627},
        "w1024-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x98", "v138Sha256": "1ad3460e975db83be17520189e2833fe9a08d820004e271762e746d5a9ed8e2c", "kitSha256": "fce27e3abbf13801d87ddbb8ba9bbbce72feafd3223226f76cad8cc948df5928", "changed": 4715},
        "w1024-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x117", "v138Sha256": "8a2ca35773c3d0eb5b7aa137df3713240a5dd8004acac4fb0dd3e2cd2c5315e1", "kitSha256": "fb47fbb41ea455b96d6855702ef1bcc3396b4956b1d78497bd916f9307964e63", "changed": 6145},
        "w1024-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x156", "v138Sha256": "e7ad02ffddb6c29456a21799abd42d8aa30c536234b0416021ca636b0bde7ee3", "kitSha256": "e64d715be08f1605e39fb4818756b03842cd4c9d7a318d3c4c3f0e0f10be3113", "changed": 10223},
        "w1280-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x78", "v138Sha256": "6be3ddfb0caade46b12fd315b50f306b7a15ee9d026ca5048c90f56ca31e50d1", "kitSha256": "9807ebebe61653b27ea71656f4816ac75610dede23ae835ef4be1f01b34c9f09", "changed": 2627},
        "w1280-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x98", "v138Sha256": "1ad3460e975db83be17520189e2833fe9a08d820004e271762e746d5a9ed8e2c", "kitSha256": "fce27e3abbf13801d87ddbb8ba9bbbce72feafd3223226f76cad8cc948df5928", "changed": 4715},
        "w1280-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x117", "v138Sha256": "8a2ca35773c3d0eb5b7aa137df3713240a5dd8004acac4fb0dd3e2cd2c5315e1", "kitSha256": "fb47fbb41ea455b96d6855702ef1bcc3396b4956b1d78497bd916f9307964e63", "changed": 6145},
        "w1280-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x156", "v138Sha256": "104b1457080f0f4fb32e55e74c5c3c1ec8cd5078709e1820bdfd782850b6588a", "kitSha256": "0fb52d88bbfc8a4a71da7255179eea5dfb01e2a5413e105f43472b64aa0e2b00", "changed": 10223},
        "w1440-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x78", "v138Sha256": "6be3ddfb0caade46b12fd315b50f306b7a15ee9d026ca5048c90f56ca31e50d1", "kitSha256": "9807ebebe61653b27ea71656f4816ac75610dede23ae835ef4be1f01b34c9f09", "changed": 2627},
        "w1440-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x98", "v138Sha256": "1ad3460e975db83be17520189e2833fe9a08d820004e271762e746d5a9ed8e2c", "kitSha256": "fce27e3abbf13801d87ddbb8ba9bbbce72feafd3223226f76cad8cc948df5928", "changed": 4715},
        "w1440-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x117", "v138Sha256": "8a2ca35773c3d0eb5b7aa137df3713240a5dd8004acac4fb0dd3e2cd2c5315e1", "kitSha256": "fb47fbb41ea455b96d6855702ef1bcc3396b4956b1d78497bd916f9307964e63", "changed": 6145},
        "w1440-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x156", "v138Sha256": "104b1457080f0f4fb32e55e74c5c3c1ec8cd5078709e1820bdfd782850b6588a", "kitSha256": "0fb52d88bbfc8a4a71da7255179eea5dfb01e2a5413e105f43472b64aa0e2b00", "changed": 10223},
        "w412-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x78", "v138Sha256": "6be3ddfb0caade46b12fd315b50f306b7a15ee9d026ca5048c90f56ca31e50d1", "kitSha256": "9807ebebe61653b27ea71656f4816ac75610dede23ae835ef4be1f01b34c9f09", "changed": 2627},
        "w412-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x98", "v138Sha256": "1ad3460e975db83be17520189e2833fe9a08d820004e271762e746d5a9ed8e2c", "kitSha256": "fce27e3abbf13801d87ddbb8ba9bbbce72feafd3223226f76cad8cc948df5928", "changed": 4715},
        "w412-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x117", "v138Sha256": "6f026c1b7f86877f6a3a897f901e5c56ff7315e4f5ae40a1148c96839080ac34", "kitSha256": "85b75f4a2501f132a92d3e8ecdd6a70874d6f819038b6f7645c34f502af8734e", "changed": 6046},
        "w412-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x156", "v138Sha256": "d3adf359a9a2492490f21aa8208699c0fa1024d6ef377d6e40b8dfc3e415cab3", "kitSha256": "c9bdccafe41d3ea04585614ce59789a3f4177fd0183b18e30dfae91694ff6e0c", "changed": 10219},
        "w412-touch-dpr1-s2": {"v138Size": "193x72", "kitSize": "193x78", "v138Sha256": "6be3ddfb0caade46b12fd315b50f306b7a15ee9d026ca5048c90f56ca31e50d1", "kitSha256": "9807ebebe61653b27ea71656f4816ac75610dede23ae835ef4be1f01b34c9f09", "changed": 2627},
        "w412-touch-dpr1.25-s2": {"v138Size": "241x90", "kitSize": "241x98", "v138Sha256": "1ad3460e975db83be17520189e2833fe9a08d820004e271762e746d5a9ed8e2c", "kitSha256": "fce27e3abbf13801d87ddbb8ba9bbbce72feafd3223226f76cad8cc948df5928", "changed": 4715},
        "w412-touch-dpr1.5-s2": {"v138Size": "290x108", "kitSize": "290x117", "v138Sha256": "9834db2c30a647fea1c48e2c6e7b3608c47fc579c63e85d5f9248a4ad1f566b9", "kitSha256": "c9b52f53a3be1eab66bd302ca54c7d7de30c5767ba19d8d088bd87d08b27a791", "changed": 6051},
        "w412-touch-dpr2-s2": {"v138Size": "386x144", "kitSize": "386x156", "v138Sha256": "104b1457080f0f4fb32e55e74c5c3c1ec8cd5078709e1820bdfd782850b6588a", "kitSha256": "0fb52d88bbfc8a4a71da7255179eea5dfb01e2a5413e105f43472b64aa0e2b00", "changed": 10223},
      },
    },
  ],
};
