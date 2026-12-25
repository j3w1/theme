// J3Prose against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 7 draws Standard (68 ch) and Compact (cards) in the page's States card: two article specimens
// holding the same sentence, the second with the unscoped .held-compact rule (12 / 18 px, 6 px padding), which is
// the component's own compact look, not a docs-page simulation. The kit side copies the sentence into the default
// slot and the class into the compact prop (parity-prose.ts, P5 parityInputs ["v138Class", "cell", "usage"]). Both
// specimens fill their States card cell (.state-render, html:5825), which is page layout (A15): the fixture applies
// the cell's layout and its measured width for the viewport, so the prose fills a box of the same width on both sides.
// Standard and Compact pass with equal values, equal rects and 0 changed pixels across the full Job C matrix
// (all 5 scales 0.8, 1, 1.15, 1.3, 2). Markdown renders fenced code through J3Code (A25.3(c), #296 closed),
// matching v1.38's root height, values, rects and every pixel outside the shell code line, A29 fractional-DPR
// heading and fence header hairlines, and A26.2 desktop scale-2 link-underline gradient antialias (byte-stable across hosted runs
// 50687814597/50687818107 and 50687821690/50687825345). parts stays { root: ":scope" } because
// scripts/tooling/parity.mjs requires every listed part to match 1 node in every state, and Standard/Compact hold
// only text with zero child elements.
const card = "#states .state-render";
const kit = "#parity .j3-prose";

const markdownShellSyntaxPixels = {
  "w1024-dpr1-s0.8": { v138Size: "440x398", kitSize: "440x398", changed: 406, maxChannelDelta: 90, v138Sha256: "48dfdff0769038c0b2d80530386df20569e52a955e8ac431aa6c86cb80ba6d91", kitSha256: "6719a111365106e0a48f2b1fa4c428a4c4414a1beb990a1cad5f2f3facb67bdb" },
  "w1024-dpr1-s1": { v138Size: "584x441", kitSize: "584x441", changed: 559, maxChannelDelta: 90, v138Sha256: "6778e5027b8d678e432bde540fcdab24e027c55fa4499b1ee710fae4d0bf4286", kitSha256: "93212f5b2e3dec319031bee871970cdba227c7d5edd46da97900d4d3580515b2" },
  "w1024-dpr1-s1.15": { v138Size: "656x478", kitSize: "656x478", changed: 710, maxChannelDelta: 93, v138Sha256: "6ce210ecf0df1b47eb8280ad9be77e8455f147a4190bc3507c01d862d140fb75", kitSha256: "456a09128f6c4a2a7654de312f305a364fa20940d6e4b15384099e116b9a8107" },
  "w1024-dpr1-s1.3": { v138Size: "722x517", kitSize: "722x517", changed: 819, maxChannelDelta: 93, v138Sha256: "5bed3a60672a94d63d805bfcca3b964e2c1267241b778720ccc092fcad102bd4", kitSha256: "1209a0ba47f481f9cc3774cdd90d95777a597b8e4a6b9f46449924f79c5ef86c" },
  "w1024-dpr2-s0.8": { v138Size: "880x796", kitSize: "880x796", changed: 1145, maxChannelDelta: 93, v138Sha256: "6352a488d628ada86bb43976495eab534993f2bd23f230659219adfc09704779", kitSha256: "31618a24f688953ca9fbcad584b5278baeafcf773cec1a065bcb41c076ea0ffc" },
  "w1024-dpr2-s1": { v138Size: "1168x882", kitSize: "1168x882", changed: 1728, maxChannelDelta: 93, v138Sha256: "e0bc35a307ed3749c25cf12ca06c0b90325df5ed9549e3f17518599eea7aa09a", kitSha256: "2ba454fd9577b6f24e35f93fa9161f03efbe739c8a9ea5e696b5d1662d09b288" },
  "w1024-dpr2-s1.15": { v138Size: "1312x956", kitSize: "1312x956", changed: 2267, maxChannelDelta: 93, v138Sha256: "e35d62b23041049e87ef1034cf58a809ca333e345ae11fef742f7017574d8f69", kitSha256: "9f3474921c1224c66ba887dcdebca8559e9043460c9daa96f94c2bffcc3a406e" },
  "w1024-dpr2-s1.3": { v138Size: "1444x1034", kitSize: "1444x1034", changed: 2652, maxChannelDelta: 93, v138Sha256: "db4f31ebc22526cbefce505809bcde0081e83eaecdb0218492a4e2422d3f3645", kitSha256: "d38858ec262b4026024610bd6fde5a267126fb4111d1fe49be1d7689e721ba87" },
  "w1024-dpr2-s2": { v138Size: "1444x1478", kitSize: "1444x1478", changed: 5586, maxChannelDelta: 93, v138Sha256: "8718f90615f84ddf7bcd2788ee1195656e7b41a3595463608d21929bb0af927d", kitSha256: "c367be1641bd0a6ef014c7612042dfd6ae86e4b9a2c351bd2e1d6eeb5f76ad1e" },
  "w1280-dpr1-s0.8": { v138Size: "440x398", kitSize: "440x398", changed: 406, maxChannelDelta: 90, v138Sha256: "17897994e1267b8b7f1f3e2cfe41158693233c4ec541fc75f333632a6ef7920c", kitSha256: "5e6054ce03262edbec4d455c6dacdbbbecb9dcdff732f1a39f9194f22b36e776" },
  "w1280-dpr1-s1": { v138Size: "584x441", kitSize: "584x441", changed: 559, maxChannelDelta: 90, v138Sha256: "fccff423208509a7a20c6a13b01be3c4f40710c303d449feb828666567ddbcc0", kitSha256: "f1c8aa021d69366ff472762d0e25334e8dfb4d56d329871a6830efec7b55f6f3" },
  "w1280-dpr1-s1.15": { v138Size: "656x478", kitSize: "656x478", changed: 710, maxChannelDelta: 93, v138Sha256: "aaf71b0babfa321d9bb213f29b1f14f63af529f6e8ccac130cd3db951e932f35", kitSha256: "6f655a8dda36e008b3751faa926bf08cb7b4a8c887ce93f99961db5f4b2395ed" },
  "w1280-dpr1-s1.3": { v138Size: "728x517", kitSize: "728x517", changed: 819, maxChannelDelta: 93, v138Sha256: "15fa03afec8b08111e409e33cdf32022f760e76cf7e94128bc7aa508bce226df", kitSha256: "37b8909bdf103d9a3712d33214b145ef0c6f42fa8a0f2d3e9a2b1c9b2eed71fc" },
  "w1280-dpr2-s0.8": { v138Size: "880x796", kitSize: "880x796", changed: 1145, maxChannelDelta: 93, v138Sha256: "c706e40cb4d609b7967ffc091ccf42b75b14dee370bf3f2f45b0f65f6a1c7ef7", kitSha256: "18a904c9db6ec6c373038123c0d2658b96def33b508b85bc4327ac36692a6bc6" },
  "w1280-dpr2-s1": { v138Size: "1168x882", kitSize: "1168x882", changed: 1728, maxChannelDelta: 93, v138Sha256: "e0bc35a307ed3749c25cf12ca06c0b90325df5ed9549e3f17518599eea7aa09a", kitSha256: "2ba454fd9577b6f24e35f93fa9161f03efbe739c8a9ea5e696b5d1662d09b288" },
  "w1280-dpr2-s1.15": { v138Size: "1312x956", kitSize: "1312x956", changed: 2267, maxChannelDelta: 93, v138Sha256: "3cfd311b5345fb17882d5032927e4cd8b4b1d6160ba70cee61e6e7507b03ec00", kitSha256: "6757a67f3c24be2fbb753ce7f634485aaf7c9af5c68cc7ade3bdfa9d3f769f7f" },
  "w1280-dpr2-s1.3": { v138Size: "1456x1034", kitSize: "1456x1034", changed: 2652, maxChannelDelta: 93, v138Sha256: "a77c60ef69d61b4795f9deff4a8d08295731d5d05579ec6e06ef69b96cf6728e", kitSha256: "e8485dad555506b414071a9b6ed9b6202ac992662bc99df927c3a45cc06281a3" },
  "w1280-dpr2-s2": { v138Size: "1484x1478", kitSize: "1484x1478", changed: 5586, maxChannelDelta: 93, v138Sha256: "08f02fb0461b86dd6674b4fb167562b41e7d64d369c2595402a8dfdf01e8f17a", kitSha256: "3e10ec68d93e7233f9d14c5f9a0f56a55d09eb7bdeaae8fe999e8063989d88b6" },
  "w1440-dpr1-s0.8": { v138Size: "440x398", kitSize: "440x398", changed: 406, maxChannelDelta: 90, v138Sha256: "17897994e1267b8b7f1f3e2cfe41158693233c4ec541fc75f333632a6ef7920c", kitSha256: "5e6054ce03262edbec4d455c6dacdbbbecb9dcdff732f1a39f9194f22b36e776" },
  "w1440-dpr1-s1": { v138Size: "584x441", kitSize: "584x441", changed: 559, maxChannelDelta: 90, v138Sha256: "7293af3399863f2947b13c63ab7984b945f844ff2ffc84065cec9167ef49b3b5", kitSha256: "c441311b035fc72aaaeb6b77882d60e61051e85a4846432a660d27bbe2a5feb5" },
  "w1440-dpr1-s1.15": { v138Size: "656x478", kitSize: "656x478", changed: 710, maxChannelDelta: 93, v138Sha256: "8cca34c2c419c2154240c6ef58bad8b5d10a8be67fca65ebd85854f0e4fa2ffb", kitSha256: "e6801c4ed0ea7e3e1da9b69c15e364c2bee3381ab2e950da024cf5f0d0fb35be" },
  "w1440-dpr1-s1.3": { v138Size: "728x517", kitSize: "728x517", changed: 819, maxChannelDelta: 93, v138Sha256: "15fa03afec8b08111e409e33cdf32022f760e76cf7e94128bc7aa508bce226df", kitSha256: "37b8909bdf103d9a3712d33214b145ef0c6f42fa8a0f2d3e9a2b1c9b2eed71fc" },
  "w1440-dpr2-s0.8": { v138Size: "880x796", kitSize: "880x796", changed: 1145, maxChannelDelta: 93, v138Sha256: "3edb8d69d94caba1f3f89e1d1395daebb58e768b83d109dd5fb014c1322db284", kitSha256: "a1dc8d4a045a2d0082dda92bbeb9b6d307818437330c256dde2012cc9557e469" },
  "w1440-dpr2-s1": { v138Size: "1168x882", kitSize: "1168x882", changed: 1728, maxChannelDelta: 93, v138Sha256: "e0bc35a307ed3749c25cf12ca06c0b90325df5ed9549e3f17518599eea7aa09a", kitSha256: "2ba454fd9577b6f24e35f93fa9161f03efbe739c8a9ea5e696b5d1662d09b288" },
  "w1440-dpr2-s1.15": { v138Size: "1312x956", kitSize: "1312x956", changed: 2267, maxChannelDelta: 93, v138Sha256: "f2fc3983ebe127403e7ea135b7555d48600b3c6caa2c1422a97a61f9e8afb664", kitSha256: "eabeaf8d0a8274f4a2f3ae04939847b8178dc6c9894ac8fdc6b532d57d3312df" },
  "w1440-dpr2-s1.3": { v138Size: "1456x1034", kitSize: "1456x1034", changed: 2652, maxChannelDelta: 93, v138Sha256: "7d363b2d7d39cd206d5b24b77634ff17647483d8c4f8eae9ffe0ab80b0b88d5f", kitSha256: "3d549e32ba264c266f1ae6c6189e629440992f6e9c55cfbb0560bd0c2159c65c" },
  "w1440-dpr2-s2": { v138Size: "1484x1478", kitSize: "1484x1478", changed: 5586, maxChannelDelta: 93, v138Sha256: "08f02fb0461b86dd6674b4fb167562b41e7d64d369c2595402a8dfdf01e8f17a", kitSha256: "3e10ec68d93e7233f9d14c5f9a0f56a55d09eb7bdeaae8fe999e8063989d88b6" },
  "w412-dpr1-s0.8": { v138Size: "374x398", kitSize: "374x398", changed: 406, maxChannelDelta: 90, v138Sha256: "4cf592ed54391344fac911c931a6fc84ee96d562a82012d06fc2988823296332", kitSha256: "0211ebec30b437a1c249b14220bb959c01c3c082218d11c19179df34d38c50ea" },
  "w412-dpr1-s1": { v138Size: "374x462", kitSize: "374x462", changed: 559, maxChannelDelta: 90, v138Sha256: "05f5939d0638d63a60ca5a0329437ab42347de7c59064ee9fb4c35cf11354e70", kitSha256: "41c2e3c9f5e8c12c30d19fca63f4e02764735afd784fe7cfc31bfae40cb9a6e5" },
  "w412-dpr1-s1.15": { v138Size: "374x502", kitSize: "374x502", changed: 710, maxChannelDelta: 93, v138Sha256: "0d8b9b3c60f1b767a8aa1a22cfd3f870216b3d88a5c0457fc320844239fd5c4d", kitSha256: "0766050969f48f806d2d2201e351f87c0b495a821ea07356dd42fe22d036be7f" },
  "w412-dpr1-s1.3": { v138Size: "374x571", kitSize: "374x571", changed: 819, maxChannelDelta: 93, v138Sha256: "fab51f7f4dca1cf5fc1cc2e9c60e6eb4618794014566a1758a92edb867439779", kitSha256: "73bd12a0ddcc9dd144cf061f37301f0837cebf28d5a695b2536f384776009a81" },
  "w412-dpr2-s0.8": { v138Size: "748x796", kitSize: "748x796", changed: 1145, maxChannelDelta: 93, v138Sha256: "c95d81ea3b646107040f6707bd0cfdb2d23b1189f683f3010fb8adbac95f2165", kitSha256: "5959fb0219bb0bf694e6cd31c1a34d93d0a3d33c0a7751035fa389e0e5e70cbc" },
  "w412-dpr2-s1": { v138Size: "748x924", kitSize: "748x924", changed: 1728, maxChannelDelta: 93, v138Sha256: "f510cc5169f173b05dadac89f6e7cf3e2a974ce0e9713fd5bc9cbb93919d18e7", kitSha256: "0c63c4b7268116d9255f83933abb540f76984063151f2b0bd9e01ad063eeb33e" },
  "w412-dpr2-s1.15": { v138Size: "748x1004", kitSize: "748x1004", changed: 2267, maxChannelDelta: 93, v138Sha256: "9230349b6bb4c0f9a32f2905c40a5cbcd0bf44b8d945bf8323e60f96adfe00e8", kitSha256: "06d0fb5b7d6a737a53b35fc8270ead6297beaec6e855c6d745bee9b0a3e37b8f" },
  "w412-dpr2-s1.3": { v138Size: "748x1142", kitSize: "748x1142", changed: 2652, maxChannelDelta: 93, v138Sha256: "8eab2fa0b35e5ead91255c097545d5e8c8412017be28fbd1d04efc93af84fa29", kitSha256: "500a448db1ae96204e73436f159868a22767459deb94244111d06ec8d0014125" },
  "w412-touch-dpr1-s0.8": { v138Size: "370x398", kitSize: "370x398", changed: 406, maxChannelDelta: 90, v138Sha256: "d0e18a6cdad777f5db294d9f7641157725f784072644b45ceb56acb5d20e2d8b", kitSha256: "40488297e0a65c483acc241bdc3d376aea72bcbabb09d53ace9134b476a0d733" },
  "w412-touch-dpr1-s1": { v138Size: "370x462", kitSize: "370x462", changed: 559, maxChannelDelta: 90, v138Sha256: "d9be3c67e71925424248c139958170fad6b10ae57098b8fa04ad3e1d08c84fec", kitSha256: "33360b1c4ea569b2f5d2f00180dc04ab77e95adbb8003dd4dcedc56be097bb60" },
  "w412-touch-dpr1-s1.15": { v138Size: "370x502", kitSize: "370x502", changed: 710, maxChannelDelta: 93, v138Sha256: "92f4dc3ce354e17d580ebcd96e8d12de9d51f2492bd8e05319b3e907efb24148", kitSha256: "10fb4fb94cd27b13135dc60876ccf198c8f94eec924b81dfb57a7a98ef468fa9" },
  "w412-touch-dpr1-s1.3": { v138Size: "370x571", kitSize: "370x571", changed: 819, maxChannelDelta: 93, v138Sha256: "29038df5dc21f142a7984e6365472595a2f25b0c007be7bcf44b66bba9a1d7f9", kitSha256: "90843cd6221f6a86ef4eca35bd3f9dd6ea74e42ffa539e9a95551827c80be578" },
  "w412-dpr1-s2": { v138Size: "374x864", kitSize: "374x864", changed: 1728, maxChannelDelta: 93, v138Sha256: "e286f6d86df29e08a0b29bd5ac27844415c511d72e6b258efbd42baccc3e3217", kitSha256: "235dfaf527b51b6754fe0bb0e899af879d1fb7f4b689c0be3fac47871cb83fbc" },
  "w412-touch-dpr1-s2": { v138Size: "370x864", kitSize: "370x864", changed: 1728, maxChannelDelta: 93, v138Sha256: "fc0a5a0fa7ab903e31848e1bd69618dbfdc0c0961b521f2b34b285d68c7c79ca", kitSha256: "b60ce0ca61fb09c644ed063079e44b08aa3b58055d99a4347de0cd16f4657846" },
  "w412-touch-dpr2-s0.8": { v138Size: "740x796", kitSize: "740x796", changed: 1145, maxChannelDelta: 93, v138Sha256: "caf1b75b284686dc802f52f2277dddeca4e01f96abcf57df92e18c700b893a1b", kitSha256: "f6d3312a533b928f2ac91080c7e473283db1e90e9ab2c0d980874190dc5741ac" },
  "w412-touch-dpr2-s1": { v138Size: "740x924", kitSize: "740x924", changed: 1728, maxChannelDelta: 93, v138Sha256: "405965d616ada47f7694cac95b70072a24ca6563d22767137a923b6b0a4b8956", kitSha256: "4dfb56ad833691cce74b44f25e58afdab4c8547c71e1bb04cda20e7bc81fdf77" },
  "w412-touch-dpr2-s1.15": { v138Size: "740x1004", kitSize: "740x1004", changed: 2267, maxChannelDelta: 93, v138Sha256: "d2c503d7acfec9987999e817476346e664939a2d208a6868f0a043426f52086e", kitSha256: "79a0be5c7bcdb7a89ee81d11337ecac00bdb5c567b92a7b0dc070af42a5ab93f" },
  "w412-touch-dpr2-s1.3": { v138Size: "740x1142", kitSize: "740x1142", changed: 2652, maxChannelDelta: 93, v138Sha256: "6a4db9b78b17c09bdf4a6d41835dad627fa13cdbdf50df46923c58ea4b5fc317", kitSha256: "4c6e5b107fbe429c54e7306f52c72fe854d9c89e62322c35b091cef4d665577a" },
  "w412-dpr2-s2": { v138Size: "748x1728", kitSize: "748x1728", changed: 5586, maxChannelDelta: 93, v138Sha256: "cc86943fbc369a880576a07c2c42de381d80d54fd2ff21691853d6b79a59b08a", kitSha256: "785e99c0a8793b27aeecbe084e59b0eeebd49085b5475fd6446c5bfe40ab8b9f" },
  "w412-touch-dpr2-s2": { v138Size: "740x1728", kitSize: "740x1728", changed: 5586, maxChannelDelta: 93, v138Sha256: "27d2d0a903deffd0a30db541fae71cf9e4cef365f675ef3c6cefd4a36e6c6f7e", kitSha256: "5aa6eb6d84fa3facc52322b2e95e95dd8e5c6820f72edc1dd471e8867ee567d3" },
};

const markdownShellLinkPixels = {
  "w1024-dpr1-s2": { v138Size: "722x739", kitSize: "722x739", changed: 1969, maxChannelDelta: 93, v138Sha256: "1aaa3af27ca212ebec23dcedb4e7824b18a337cfd9abdd5d1a9a962c245c64c7", kitSha256: "a56e80dd24cd7d0e85d9adc4209fcbae34cfca9085d34c44a7f79690adac1db3" },
  "w1280-dpr1-s2": { v138Size: "742x739", kitSize: "742x739", changed: 2029, maxChannelDelta: 93, v138Sha256: "d14a621c4015aaa616752d2b46d87daae1fae6c887b913b8945c0035ca518cfb", kitSha256: "461c753f15ee94528e7b81269555cd36b41e3fa3caf8e257e8e581ad10cd203f" },
  "w1440-dpr1-s2": { v138Size: "742x739", kitSize: "742x739", changed: 2029, maxChannelDelta: 93, v138Sha256: "d9c274d8c0cd253e2cad09fd064926518ecd2590c4f7320c11b2eb922216cd25", kitSha256: "37fa2d8da9ab970a1026b8515e10ffb62abf4cbd17463d2fa7fe3af46e4ed259" },
};

const markdownShellFractionalPixels = {
  "w1024-dpr1.25-s1.3": { v138Size: "903x646", kitSize: "903x646", changed: 2912, maxChannelDelta: 93, v138Sha256: "e46c8d2361209df89c62e7dd862cec02273fccc1f08bd3046f6e9df4498c7cc1", kitSha256: "fb703854b2716c7afc8c979e64b583372e7cac26d806fbce1cfb1b3d0bb3ddbc" },
  "w1024-dpr1.25-s2": { v138Size: "903x924", kitSize: "903x924", changed: 4667, maxChannelDelta: 93, v138Sha256: "607e1e0549bd064fdd4aa60667baf1cdeff2dce31d50ea383154ff1bcbaf95cf", kitSha256: "27c83e14f6d1ec71ca6fac0a790deed5c207531af3889bd1fe55d9a5fc2d8e1f" },
  "w1024-dpr1.5-s1.15": { v138Size: "984x717", kitSize: "984x717", changed: 3254, maxChannelDelta: 93, v138Sha256: "eef7a53c3f2217db57202514592797dc39900bcfb9e3845924004a601ef5cdb6", kitSha256: "52cc8ca8cc9e77983c2f9e886201203938e1e8b4784362f0437b3ef23e8b03ec" },
  "w1024-dpr1.5-s1.3": { v138Size: "1083x776", kitSize: "1083x776", changed: 3649, maxChannelDelta: 93, v138Sha256: "747425c5bcefe28a259c3f6d6fd6ddddb7d65d81ec67b11e4bceea516ad88f73", kitSha256: "3417bb7a3be06a3e26fd8e1ee2454d352b19f3523e62e978f1ea721dd136589d" },
  "w1024-dpr1.5-s2": { v138Size: "1083x1109", kitSize: "1083x1109", changed: 5436, maxChannelDelta: 93, v138Sha256: "8504b1ecaf05a46978cf71056154cdd6d6c29af511f1c2f1886b7f832285bf75", kitSha256: "020cdebb12607718245190f2b9f6057746ec8780522ba60093d040f45829e213" },
  "w1280-dpr1.25-s1.3": { v138Size: "910x646", kitSize: "910x646", changed: 2927, maxChannelDelta: 93, v138Sha256: "c23ab71990415dd6aec5c86872f0c6253da972886026a766b8ce69d8fe2b473a", kitSha256: "ffd0c2a78cbecbcf160c7311c4a59a010fd29724cce56e870a88173b08f5ee16" },
  "w1280-dpr1.25-s2": { v138Size: "928x924", kitSize: "928x924", changed: 4718, maxChannelDelta: 93, v138Sha256: "edca711313abdddfe93acaacada613dbec0756839b1b870e26286392cbdfcbdc", kitSha256: "8a4cbbb14cdfcc150682b3919dd53dfda19286df2c256b3b1c5d090ab2db5508" },
  "w1280-dpr1.5-s1.15": { v138Size: "984x717", kitSize: "984x717", changed: 3254, maxChannelDelta: 93, v138Sha256: "667943f07dc8f5c2d0314aa31ce48a4a0f51ab933ca0c3f57540216c7c93e514", kitSha256: "e42b7e90a2a3a9fa4cf9c7ec5325f9db81a38c6b9c1df7c011d291b668b5c92c" },
  "w1280-dpr1.5-s1.3": { v138Size: "1092x776", kitSize: "1092x776", changed: 3667, maxChannelDelta: 93, v138Sha256: "24309960cdeac9229f780f217b41a2aa83c754cc3b7839f447be6fc284e98c83", kitSha256: "192732581bf4d640afac28b35492a09bfccabe73967a7a1b3540b1a857a9e9fc" },
  "w1280-dpr1.5-s2": { v138Size: "1113x1109", kitSize: "1113x1109", changed: 5496, maxChannelDelta: 93, v138Sha256: "10c4cf6be1938a80ea59f21162d08c38ddc1e37da1990b8512259342243dd9c4", kitSha256: "4568a7c9d91f4badd22caf8d79bf0121d22d80959062982ba8414b6676bb2a18" },
  "w1440-dpr1.25-s1.3": { v138Size: "910x646", kitSize: "910x646", changed: 2927, maxChannelDelta: 93, v138Sha256: "c23ab71990415dd6aec5c86872f0c6253da972886026a766b8ce69d8fe2b473a", kitSha256: "ffd0c2a78cbecbcf160c7311c4a59a010fd29724cce56e870a88173b08f5ee16" },
  "w1440-dpr1.25-s2": { v138Size: "928x924", kitSize: "928x924", changed: 4719, maxChannelDelta: 93, v138Sha256: "a4fc919ebae7dd26fb500b716abb99b448c7a82a06d3f544a82dd81eea88ea26", kitSha256: "16f18ff30a23e00e682734fc0feeb5bcddd4efb211a1c137b9ebbeb59fb57b4f" },
  "w1440-dpr1.5-s1.15": { v138Size: "984x717", kitSize: "984x717", changed: 3254, maxChannelDelta: 93, v138Sha256: "667943f07dc8f5c2d0314aa31ce48a4a0f51ab933ca0c3f57540216c7c93e514", kitSha256: "e42b7e90a2a3a9fa4cf9c7ec5325f9db81a38c6b9c1df7c011d291b668b5c92c" },
  "w1440-dpr1.5-s1.3": { v138Size: "1092x776", kitSize: "1092x776", changed: 3667, maxChannelDelta: 93, v138Sha256: "551e2048c9a9af41bb741aa701edb0d1b0c6ef944d36bf90fbe50116c8d11920", kitSha256: "672f879b54a0b9d4982fb71833623438f2cf99a568d021dca558e216db9daeeb" },
  "w1440-dpr1.5-s2": { v138Size: "1113x1109", kitSize: "1113x1109", changed: 5496, maxChannelDelta: 93, v138Sha256: "0fccdbe1f1bc3bbde52157dedda2b227b42cb7989515061c367aa8e6eec78bab", kitSha256: "d76d51276eda6e948dd15ebfcb1c3640e8e35c8ebe2e5aa5606810be2856f6d8" },
  "w412-dpr1.5-s1.3": { v138Size: "561x857", kitSize: "561x857", changed: 2605, maxChannelDelta: 93, v138Sha256: "79104119da237fffab7a75cf2c86e840bd423907ec0e4779719d3afe1f30cab6", kitSha256: "a755d80744100a3123d33d3c24aeab8e57de22804f71cca09241086c3fdfd6fe" },
  "w412-dpr1.25-s2": { v138Size: "468x1080", kitSize: "468x1080", changed: 3423, maxChannelDelta: 93, v138Sha256: "13886d06e3dec430837756faf3e5851f6e1f685ad6995bf0be9922b41ca06ff1", kitSha256: "0df69e706dc54d0b4704589be501a27f81ee9336757160e67e23b8ac3be019e4" },
  "w412-touch-dpr1.25-s2": { v138Size: "463x1080", kitSize: "463x1080", changed: 3413, maxChannelDelta: 93, v138Sha256: "8aadd20ca20fb2c3011488abb3154a11db2cb6b641bf05733b1bdb0d9c4a6bbf", kitSha256: "84f138f889dfc27bfdb7e57394ef98e49dfdfba2f7a506b2226e16ffc774a825" },
  "w412-touch-dpr1.5-s1.3": { v138Size: "555x857", kitSize: "555x857", changed: 2593, maxChannelDelta: 93, v138Sha256: "ae498d16207cc8e4529d1bca500b16c7a12db76a77858bd7814667b8645d6050", kitSha256: "8d8241a9899e300d60afbc58501b6d672213a5c0ef2655a2c5686901a9952d14" },
  "w412-dpr1.5-s2": { v138Size: "561x1296", kitSize: "561x1296", changed: 4392, maxChannelDelta: 93, v138Sha256: "3e5f3419c263b6e6a74169cab6cc5cab7802e18c5c21d4b205b9f85c12bb1ab3", kitSha256: "d66b56482b528240b00598e956b6c23645fc864e387b6dac2f823339a180fed9" },
  "w412-touch-dpr1.5-s2": { v138Size: "555x1296", kitSize: "555x1296", changed: 4380, maxChannelDelta: 93, v138Sha256: "b0b437cbe138dbe3330c091fc28b09e339da1f889e90b9804556df51be2acc1d", kitSha256: "0f67d04ad44850228e75ec0b4a25a2c75d21128ed89e8cff49155d962db09d25" },
};

export default {
  id: "j3prose",
  route: "/components/j3prose/",
  v138: { hash: "j3prose" },
  kit: {
    fixture: "/tests/browser/parity-prose.ts",
    component: "J3Prose",
    props: {
      // The v1.38 States card cell's width in CSS px, measured in Chromium on the pinned page at each viewport of the
      // Job C matrix ("412-touch": 412 px with touch); the same at every DPR and at scales 0.8, 1 and 2.
      cell: { 1600: 359, 1440: 359, 1280: 359, 1024: 349, 412: 358, "412-touch": 362 },
      // The usage frame's content width (.usage-spec, one grid column), measured the same way.
      usage: { 1600: 734, 1440: 734, 1280: 734, 1024: 714, 412: 366, "412-touch": 362 },
    },
    copy: { slot: { part: "root", text: true }, v138Class: { part: "root", attribute: "class" } },
  },
  parts: { root: ":scope" },
  states: {
    standard: { inventory: "Standard (68 ch)", drive: "rest", v138: `${card} > .j3-prose:not(.held-compact)`, kit },
    compact: { inventory: "Compact (cards)", drive: "rest", v138: `${card} > .j3-prose.held-compact`, kit },
    // The Standard state with Markdown: v1.38's usage sample (heading, emphasis, links, list, inline code, quote,
    // fenced code, table, callout) in its usage frame; no v1.38 specimen holds a task item or a rule.
    // At 412 px and text scale 2 it ends just below the usual 900 px window, so both sides get a taller one (#782).
    markdown: { inventory: "Standard (68 ch)", drive: "rest", v138: "#example .usage-spec > .j3-prose", kit, viewportHeight: { 2: { 412: 1000 } } },
  },
  allow: [
    {
      id: "a50-2-a71-markdown-shell-syntax-pixels",
      ruling: "A98 (A50.2 / A71 / decision 293): Shiki shellscript grammar scopes fenced shell command and arguments with role tokens instead of v1.38 regex plain text",
      cause: "A98: Inside J3Prose Markdown's fenced J3Code shell block (pnpm add @j3w1/ui; v1.38 fences it as shell, html:24315), Shiki's shellscript TextMate grammar assigns entity.name.function.call.shell (--color-v5-syntax-function #82b4ff) to pnpm and string.unquoted.argument.shell (--color-v5-syntax-string #82d9a0) to add and @j3w1/ui where v1.38's ember.js regex left them plain #d8bbbe (maxChannelDelta 90-93). Values, rects, sizes and every pixel outside that single code line match v1.38 (0 changed px); byte-stable across hosted runs 50687814597/50687818107 and 50687821690/50687825345; w412 mouse captures at scale 2 (A352) across 51530931144/51533375054.",
      removalTrigger: "permanent",
      state: "markdown",
      pixels: markdownShellSyntaxPixels,
    },
    {
      id: "a50-2-a71-a26-2-markdown-shell-link-pixels",
      ruling: "A98 (A50.2 / A71 / decision 293) + A26.2 / A32.3",
      cause: "Shiki shellscript syntax colouring on pnpm add @j3w1/ui inside J3Code (A98: A50.2 / A71, maxChannelDelta 93) plus 1-level link-underline linear-gradient antialiasing at y=148 on desktop DPR 1 scale 2 (241-301 px, A26.2 / A32.3). Values, rects, sizes and every other pixel match v1.38; byte-stable across hosted runs 50687818107 and 50687825345.",
      removalTrigger: "permanent",
      state: "markdown",
      pixels: markdownShellLinkPixels,
    },
    {
      id: "a50-2-a71-a29-markdown-shell-fractional-pixels",
      ruling: "A98 (A50.2 / A71 / decision 293) + A29 / A32.1 / A32.3",
      cause: "Fractional-DPR (1.25 and 1.5) Markdown captures where Shiki shellscript syntax colouring on pnpm add @j3w1/ui (A98: A50.2 / A71, maxChannelDelta 93) combined with the A152-verified A29 heading and Markdown fence header hairline steps (1 device px vs v1.38's unscaled 1 CSS px; plus 1-row link-underline antialias on desktop DPR 1.25 scale 2) exceeds A48's 2,000 px raster-only cap. Values, rects, sizes and every other pixel (including everything below the code block) match v1.38; byte-stable across hosted runs 50835134481/50835141089, 50838089273/50838096352 and 50843585488/50843593946; w412 mouse captures at scale 2 (A352) across 51530931144/51533375054.",
      removalTrigger: "permanent",
      state: "markdown",
      pixels: markdownShellFractionalPixels,
    },
    {
      id: "a155-markdown-w1024-dpr1-25-s1",
      ruling: "A155: A29 device-pixel rule and fence lines at fractional DPR (v1.38 draws 1 CSS px); layout and values equal. A112 composite with A98 shell glyph colours, verified under A152 and A54.2.",
      cause: "w1024-dpr1.25-s1: A29 heading rule 720 px (x=5..724, y=42..42), A29 fence header 688 px (x=21..708, y=281..281), A98 shell glyphs 808 px (x=22..168, y=298..312). 720 + 688 + 808 = 2216 px, 0 unassigned, 0 overlaps (region-mask-attribution.mjs).",
      removalTrigger: "permanent",
      state: "markdown",
      pixels: { "w1024-dpr1.25-s1": { v138Size: "730x551", kitSize: "730x551", changed: 2216, maxChannelDelta: 93, v138Sha256: "76211cbb392847c4870783cc7794a8daeca35b5425396350dd280ad03653e0fa", kitSha256: "64a94ea62725ef247dedc284b04c7fc0f21630587db813ff49f5f08b5daccf16" } },
    },
    {
      id: "a155-markdown-w1024-dpr1-25-s1-15",
      ruling: "A155: A29 device-pixel rule and fence lines at fractional DPR (v1.38 draws 1 CSS px); layout and values equal. A112 composite with A98 shell glyph colours, verified under A152 and A54.2.",
      cause: "w1024-dpr1.25-s1.15: A29 heading rule 810 px (x=5..814, y=47..47), A29 fence header 778 px (x=21..798, y=306..306), A98 shell glyphs 977 px (x=22..190, y=324..341). 810 + 778 + 977 = 2565 px, 0 unassigned, 0 overlaps (region-mask-attribution.mjs).",
      removalTrigger: "permanent",
      state: "markdown",
      pixels: { "w1024-dpr1.25-s1.15": { v138Size: "820x598", kitSize: "820x598", changed: 2565, maxChannelDelta: 93, v138Sha256: "9f24b58dd1ac2cb0314240f71e0a5195b4c5adcf21b156d2238550c3598c7892", kitSha256: "a78380d5ca71673f35f62e4a7a54a0911056536a6b37c9ea44ff65c1385cc257" } },
    },
    {
      id: "a155-markdown-w1024-dpr1-5-s1",
      ruling: "A155: A29 device-pixel rule and fence lines at fractional DPR (v1.38 draws 1 CSS px); layout and values equal. A112 composite with A98 shell glyph colours, verified under A152 and A54.2.",
      cause: "w1024-dpr1.5-s1: A29 heading rule 864 px (x=6..869, y=51..51), A29 fence header 826 px (x=25..850, y=337..337), A98 shell glyphs 1067 px (x=27..203, y=358..375). 864 + 826 + 1067 = 2757 px, 0 unassigned, 0 overlaps (region-mask-attribution.mjs).",
      removalTrigger: "permanent",
      state: "markdown",
      pixels: { "w1024-dpr1.5-s1": { v138Size: "876x662", kitSize: "876x662", changed: 2757, maxChannelDelta: 93, v138Sha256: "765b1d9303da2176986376e0898502fef4c69eae81f7eece0ce8541316c3ab56", kitSha256: "999672694760ef22b1ae2b4bc0ea9c4a5736c9a8ed0f2b6cce1eb43e047cc098" } },
    },
    {
      id: "a155-markdown-w1280-dpr1-25-s1",
      ruling: "A155: A29 device-pixel rule and fence lines at fractional DPR (v1.38 draws 1 CSS px); layout and values equal. A112 composite with A98 shell glyph colours, verified under A152 and A54.2.",
      cause: "w1280-dpr1.25-s1: A29 heading rule 720 px (x=5..724, y=42..42), A29 fence header 688 px (x=21..708, y=281..281), A98 shell glyphs 808 px (x=22..168, y=298..312). 720 + 688 + 808 = 2216 px, 0 unassigned, 0 overlaps (region-mask-attribution.mjs).",
      removalTrigger: "permanent",
      state: "markdown",
      pixels: { "w1280-dpr1.25-s1": { v138Size: "730x551", kitSize: "730x551", changed: 2216, maxChannelDelta: 93, v138Sha256: "4bf09254d701e03d4718fd8696b0176ff0ede4e1bd46abe6b3a0141250ae0ccc", kitSha256: "769867195189e1fc9c2aeeeb00037dcbc0b4a2125b0667e4d2866d9e14de74e0" } },
    },
    {
      id: "a155-markdown-w1280-dpr1-25-s1-15",
      ruling: "A155: A29 device-pixel rule and fence lines at fractional DPR (v1.38 draws 1 CSS px); layout and values equal. A112 composite with A98 shell glyph colours, verified under A152 and A54.2.",
      cause: "w1280-dpr1.25-s1.15: A29 heading rule 810 px (x=5..814, y=47..47), A29 fence header 778 px (x=21..798, y=306..306), A98 shell glyphs 977 px (x=22..190, y=324..341). 810 + 778 + 977 = 2565 px, 0 unassigned, 0 overlaps (region-mask-attribution.mjs).",
      removalTrigger: "permanent",
      state: "markdown",
      pixels: { "w1280-dpr1.25-s1.15": { v138Size: "820x598", kitSize: "820x598", changed: 2565, maxChannelDelta: 93, v138Sha256: "e926f1e901e860425c67e5b4e104f8cdebce284a7fe096b86a41526ef57589e0", kitSha256: "52cbd32de83b7a2b3505eefde6d9c49f521d805e1fae4242a8c39e9521dab7c0" } },
    },
    {
      id: "a155-markdown-w1280-dpr1-5-s1",
      ruling: "A155: A29 device-pixel rule and fence lines at fractional DPR (v1.38 draws 1 CSS px); layout and values equal. A112 composite with A98 shell glyph colours, verified under A152 and A54.2.",
      cause: "w1280-dpr1.5-s1: A29 heading rule 864 px (x=6..869, y=51..51), A29 fence header 826 px (x=25..850, y=337..337), A98 shell glyphs 1067 px (x=27..203, y=358..375). 864 + 826 + 1067 = 2757 px, 0 unassigned, 0 overlaps (region-mask-attribution.mjs).",
      removalTrigger: "permanent",
      state: "markdown",
      pixels: { "w1280-dpr1.5-s1": { v138Size: "876x662", kitSize: "876x662", changed: 2757, maxChannelDelta: 93, v138Sha256: "32c21147735fdc945d71eafd1719d254a8bbad3a9dfe6ea3e77838d974ae1e01", kitSha256: "087336cb3438f4e7cdc0c624d6472d5df57c20ae6e81164e4bf9bc28e06344e4" } },
    },
    {
      id: "a155-markdown-w1440-dpr1-25-s1",
      ruling: "A155: A29 device-pixel rule and fence lines at fractional DPR (v1.38 draws 1 CSS px); layout and values equal. A112 composite with A98 shell glyph colours, verified under A152 and A54.2.",
      cause: "w1440-dpr1.25-s1: A29 heading rule 720 px (x=5..724, y=42..42), A29 fence header 688 px (x=21..708, y=281..281), A98 shell glyphs 808 px (x=22..168, y=298..312). 720 + 688 + 808 = 2216 px, 0 unassigned, 0 overlaps (region-mask-attribution.mjs).",
      removalTrigger: "permanent",
      state: "markdown",
      pixels: { "w1440-dpr1.25-s1": { v138Size: "730x551", kitSize: "730x551", changed: 2216, maxChannelDelta: 93, v138Sha256: "1adcec624708939074e2197472898fffbdf28ccc644f49ae26699df25740eca4", kitSha256: "4987afce627d79379a0eee8f6f77d1eb96bc30b62ef5131b0e4beb9c6cf0064d" } },
    },
    {
      id: "a155-markdown-w1440-dpr1-25-s1-15",
      ruling: "A155: A29 device-pixel rule and fence lines at fractional DPR (v1.38 draws 1 CSS px); layout and values equal. A112 composite with A98 shell glyph colours, verified under A152 and A54.2.",
      cause: "w1440-dpr1.25-s1.15: A29 heading rule 810 px (x=5..814, y=47..47), A29 fence header 778 px (x=21..798, y=306..306), A98 shell glyphs 977 px (x=22..190, y=324..341). 810 + 778 + 977 = 2565 px, 0 unassigned, 0 overlaps (region-mask-attribution.mjs).",
      removalTrigger: "permanent",
      state: "markdown",
      pixels: { "w1440-dpr1.25-s1.15": { v138Size: "820x598", kitSize: "820x598", changed: 2565, maxChannelDelta: 93, v138Sha256: "848b31cc7117b903792103a7162817da5f4ec848a2686e1fef062011e3ad765d", kitSha256: "24cc13444435774fde402483f9dee60b883586d7b9d9770dddf3d8f19ad4470c" } },
    },
    {
      id: "a155-markdown-w1440-dpr1-5-s1",
      ruling: "A155: A29 device-pixel rule and fence lines at fractional DPR (v1.38 draws 1 CSS px); layout and values equal. A112 composite with A98 shell glyph colours, verified under A152 and A54.2.",
      cause: "w1440-dpr1.5-s1: A29 heading rule 864 px (x=6..869, y=51..51), A29 fence header 826 px (x=25..850, y=337..337), A98 shell glyphs 1067 px (x=27..203, y=358..375). 864 + 826 + 1067 = 2757 px, 0 unassigned, 0 overlaps (region-mask-attribution.mjs).",
      removalTrigger: "permanent",
      state: "markdown",
      pixels: { "w1440-dpr1.5-s1": { v138Size: "876x662", kitSize: "876x662", changed: 2757, maxChannelDelta: 93, v138Sha256: "82e8c8aea87487849e2105efa4ead9b104010f330f79a723cdee2a3d830d2ae8", kitSha256: "d232632257d46caf61b234104c494002116254393a74205949fa39407ab599e9" } },
    },
    {
      id: "a155-markdown-w412-dpr1-5-s1",
      ruling: "A155: A29 device-pixel rule and fence lines at fractional DPR (v1.38 draws 1 CSS px); layout and values equal. A112 composite with A98 shell glyph colours, verified under A152 and A54.2.",
      cause: "w412-dpr1.5-s1: A29 heading rule 549 px (x=6..554, y=51..51), A29 fence header 511 px (x=25..535, y=369..369), A98 shell glyphs 1067 px (x=27..203, y=390..407). 549 + 511 + 1067 = 2127 px, 0 unassigned, 0 overlaps (region-mask-attribution.mjs).",
      removalTrigger: "permanent",
      state: "markdown",
      pixels: { "w412-dpr1.5-s1": { v138Size: "561x693", kitSize: "561x693", changed: 2127, maxChannelDelta: 93, v138Sha256: "410c6b3f19028b07592c1f854c1e9f546819ffdf642c867a63f8a3e73c47c83e", kitSha256: "87867e0efb37b96c64a16d8ea8095ff1ebb7f88ada67d85df27e065e2e2005cb" } },
    },
    {
      id: "a155-markdown-w412-dpr1-5-s1-15",
      ruling: "A155: A29 device-pixel rule and fence lines at fractional DPR (v1.38 draws 1 CSS px); layout and values equal. A112 composite with A98 shell glyph colours, verified under A152 and A54.2.",
      cause: "w412-dpr1.5-s1.15: A29 heading rule 549 px (x=6..554, y=57..57), A29 fence header 511 px (x=25..535, y=403..403), A98 shell glyphs 1348 px (x=27..229, y=425..444). 549 + 511 + 1348 = 2408 px, 0 unassigned, 0 overlaps (region-mask-attribution.mjs).",
      removalTrigger: "permanent",
      state: "markdown",
      pixels: { "w412-dpr1.5-s1.15": { v138Size: "561x753", kitSize: "561x753", changed: 2408, maxChannelDelta: 93, v138Sha256: "aa36b73253dd48562c3060a04a5c20a4576d46abc87cf52874a662e2ef947b99", kitSha256: "e00b514ceb43d6c0db34ae8d8b8b91f32bd652fa670d98b4f1ea579314c666c4" } },
    },
    {
      id: "a155-markdown-w412-touch-dpr1-5-s1",
      ruling: "A155: A29 device-pixel rule and fence lines at fractional DPR (v1.38 draws 1 CSS px); layout and values equal. A112 composite with A98 shell glyph colours, verified under A152 and A54.2.",
      cause: "w412-touch-dpr1.5-s1: A29 heading rule 543 px (x=6..548, y=51..51), A29 fence header 505 px (x=25..529, y=369..369), A98 shell glyphs 1067 px (x=27..203, y=390..407). 543 + 505 + 1067 = 2115 px, 0 unassigned, 0 overlaps (region-mask-attribution.mjs).",
      removalTrigger: "permanent",
      state: "markdown",
      pixels: { "w412-touch-dpr1.5-s1": { v138Size: "555x693", kitSize: "555x693", changed: 2115, maxChannelDelta: 93, v138Sha256: "d2a1256958c386649dc6d7a35698a4c9ac65c9924f8ebbf7917388cf7a4fe8c2", kitSha256: "041bc78a7bcbc16f3b640d04aa095118637506e7be5a7b150166ac497fd12331" } },
    },
    {
      id: "a155-markdown-w412-touch-dpr1-5-s1-15",
      ruling: "A155: A29 device-pixel rule and fence lines at fractional DPR (v1.38 draws 1 CSS px); layout and values equal. A112 composite with A98 shell glyph colours, verified under A152 and A54.2.",
      cause: "w412-touch-dpr1.5-s1.15: A29 heading rule 543 px (x=6..548, y=57..57), A29 fence header 505 px (x=25..529, y=403..403), A98 shell glyphs 1348 px (x=27..229, y=425..444). 543 + 505 + 1348 = 2396 px, 0 unassigned, 0 overlaps (region-mask-attribution.mjs).",
      removalTrigger: "permanent",
      state: "markdown",
      pixels: { "w412-touch-dpr1.5-s1.15": { v138Size: "555x753", kitSize: "555x753", changed: 2396, maxChannelDelta: 93, v138Sha256: "7681651306a49b066005a38bd259583e7936d24695dee1b36bab387a02268539", kitSha256: "962a3a939374e96363c79f1152a0b520fb122cf111238492cae499b55a22d675" } },
    },
    {
      id: "a155-markdown-w412-dpr1-25-s1-3",
      ruling: "A155: A29 device-pixel rule and fence lines at fractional DPR (v1.38 draws 1 CSS px); layout and values equal. A112 composite with A98 shell glyph colours, verified under A152 and A54.2.",
      cause: "w412-dpr1.25-s1.3: A29 heading rule 458 px (x=5..462, y=51..51), A29 fence header 426 px (x=21..446, y=401..401), A98 shell glyphs 1157 px (x=22..211, y=420..438). 458 + 426 + 1157 = 2041 px, 0 unassigned, 0 overlaps (region-mask-attribution.mjs).",
      removalTrigger: "permanent",
      state: "markdown",
      pixels: { "w412-dpr1.25-s1.3": { v138Size: "468x714", kitSize: "468x714", changed: 2041, maxChannelDelta: 93, v138Sha256: "675a64805e766132bde95a8e765b82d656598dcb5aaf9c7464b4fd3993752fe8", kitSha256: "527ef02e99d697ef38a5eb18df22e7baa3af20c5031ba3221265d5da65d649f2" } },
    },
    {
      id: "a155-markdown-w412-touch-dpr1-25-s1-3",
      ruling: "A155: A29 device-pixel rule and fence lines at fractional DPR (v1.38 draws 1 CSS px); layout and values equal. A112 composite with A98 shell glyph colours, verified under A152 and A54.2.",
      cause: "w412-touch-dpr1.25-s1.3: A29 heading rule 453 px (x=5..457, y=51..51), A29 fence header 421 px (x=21..441, y=401..401), A98 shell glyphs 1157 px (x=22..211, y=420..438). 453 + 421 + 1157 = 2031 px, 0 unassigned, 0 overlaps (region-mask-attribution.mjs).",
      removalTrigger: "permanent",
      state: "markdown",
      pixels: { "w412-touch-dpr1.25-s1.3": { v138Size: "463x714", kitSize: "463x714", changed: 2031, maxChannelDelta: 93, v138Sha256: "b614031387bb2a9f5577f0a5e49d35c42c0ee794ee1e511da9de3552610e2754", kitSha256: "812d863a1f1e9fd78416bb109b1fc2cd13a2650b098ebd92629e7c7ea098b247" } },
    },
  ],
};
