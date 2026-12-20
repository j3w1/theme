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
// h2::after hairline, and A26.2 desktop scale-2 link-underline gradient antialias (byte-stable across hosted runs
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
  "w412-touch-dpr1-s2": { v138Size: "370x864", kitSize: "370x864", changed: 1728, maxChannelDelta: 93, v138Sha256: "fc0a5a0fa7ab903e31848e1bd69618dbfdc0c0961b521f2b34b285d68c7c79ca", kitSha256: "b60ce0ca61fb09c644ed063079e44b08aa3b58055d99a4347de0cd16f4657846" },
  "w412-touch-dpr2-s0.8": { v138Size: "740x796", kitSize: "740x796", changed: 1145, maxChannelDelta: 93, v138Sha256: "caf1b75b284686dc802f52f2277dddeca4e01f96abcf57df92e18c700b893a1b", kitSha256: "f6d3312a533b928f2ac91080c7e473283db1e90e9ab2c0d980874190dc5741ac" },
  "w412-touch-dpr2-s1": { v138Size: "740x924", kitSize: "740x924", changed: 1728, maxChannelDelta: 93, v138Sha256: "405965d616ada47f7694cac95b70072a24ca6563d22767137a923b6b0a4b8956", kitSha256: "4dfb56ad833691cce74b44f25e58afdab4c8547c71e1bb04cda20e7bc81fdf77" },
  "w412-touch-dpr2-s1.15": { v138Size: "740x1004", kitSize: "740x1004", changed: 2267, maxChannelDelta: 93, v138Sha256: "d2c503d7acfec9987999e817476346e664939a2d208a6868f0a043426f52086e", kitSha256: "79a0be5c7bcdb7a89ee81d11337ecac00bdb5c567b92a7b0dc070af42a5ab93f" },
  "w412-touch-dpr2-s1.3": { v138Size: "740x1142", kitSize: "740x1142", changed: 2652, maxChannelDelta: 93, v138Sha256: "6a4db9b78b17c09bdf4a6d41835dad627fa13cdbdf50df46923c58ea4b5fc317", kitSha256: "4c6e5b107fbe429c54e7306f52c72fe854d9c89e62322c35b091cef4d665577a" },
  "w412-touch-dpr2-s2": { v138Size: "740x1728", kitSize: "740x1728", changed: 5586, maxChannelDelta: 93, v138Sha256: "27d2d0a903deffd0a30db541fae71cf9e4cef365f675ef3c6cefd4a36e6c6f7e", kitSha256: "5aa6eb6d84fa3facc52322b2e95e95dd8e5c6820f72edc1dd471e8867ee567d3" },
};

const markdownShellLinkPixels = {
  "w1024-dpr1-s2": { v138Size: "722x739", kitSize: "722x739", changed: 1969, maxChannelDelta: 93, v138Sha256: "1aaa3af27ca212ebec23dcedb4e7824b18a337cfd9abdd5d1a9a962c245c64c7", kitSha256: "a56e80dd24cd7d0e85d9adc4209fcbae34cfca9085d34c44a7f79690adac1db3" },
  "w1280-dpr1-s2": { v138Size: "742x739", kitSize: "742x739", changed: 2029, maxChannelDelta: 93, v138Sha256: "d14a621c4015aaa616752d2b46d87daae1fae6c887b913b8945c0035ca518cfb", kitSha256: "461c753f15ee94528e7b81269555cd36b41e3fa3caf8e257e8e581ad10cd203f" },
  "w1440-dpr1-s2": { v138Size: "742x739", kitSize: "742x739", changed: 2029, maxChannelDelta: 93, v138Sha256: "d9c274d8c0cd253e2cad09fd064926518ecd2590c4f7320c11b2eb922216cd25", kitSha256: "37fa2d8da9ab970a1026b8515e10ffb62abf4cbd17463d2fa7fe3af46e4ed259" },
};

const markdownShellFractionalPixels = {
  "w1024-dpr1.25-s1.3": { v138Size: "903x646", kitSize: "903x646", changed: 2050, maxChannelDelta: 93, v138Sha256: "e46c8d2361209df89c62e7dd862cec02273fccc1f08bd3046f6e9df4498c7cc1", kitSha256: "da3eeabda4065494ee94ac143a0237ba3892bfe53338115eb3a31257bfc3b55b" },
  "w1024-dpr1.25-s2": { v138Size: "903x924", kitSize: "903x924", changed: 3806, maxChannelDelta: 93, v138Sha256: "607e1e0549bd064fdd4aa60667baf1cdeff2dce31d50ea383154ff1bcbaf95cf", kitSha256: "73226a61d52ff5d77899156eb76395f02bf2a183d08dbe3182e94f3b67f2818f" },
  "w1024-dpr1.5-s1.15": { v138Size: "984x717", kitSize: "984x717", changed: 2320, maxChannelDelta: 93, v138Sha256: "eef7a53c3f2217db57202514592797dc39900bcfb9e3845924004a601ef5cdb6", kitSha256: "873d39f45e1845e2cf33c86d953c4ccafe4061b3a64d7e7391480de51bb799a7" },
  "w1024-dpr1.5-s1.3": { v138Size: "1083x776", kitSize: "1083x776", changed: 2616, maxChannelDelta: 93, v138Sha256: "747425c5bcefe28a259c3f6d6fd6ddddb7d65d81ec67b11e4bceea516ad88f73", kitSha256: "148a390e78d92f4f116503c91d9011186383eebbcc4b315f1217aae4306b557c" },
  "w1024-dpr1.5-s2": { v138Size: "1083x1109", kitSize: "1083x1109", changed: 4403, maxChannelDelta: 93, v138Sha256: "8504b1ecaf05a46978cf71056154cdd6d6c29af511f1c2f1886b7f832285bf75", kitSha256: "e0fe3e4f8d55098530f23d35572326842415664d65ae4d1addbd26d0cab01503" },
  "w1280-dpr1.25-s1.3": { v138Size: "910x646", kitSize: "910x646", changed: 2057, maxChannelDelta: 93, v138Sha256: "c23ab71990415dd6aec5c86872f0c6253da972886026a766b8ce69d8fe2b473a", kitSha256: "11082dced5b7694acbf17213a5c0210dd3431ff7ef46c43d718340d8595da032" },
  "w1280-dpr1.25-s2": { v138Size: "928x924", kitSize: "928x924", changed: 3832, maxChannelDelta: 93, v138Sha256: "edca711313abdddfe93acaacada613dbec0756839b1b870e26286392cbdfcbdc", kitSha256: "3ea234671042c8f7909fe4c7ccee89b9aa0a87044562ab7149ead35e435685c8" },
  "w1280-dpr1.5-s1.15": { v138Size: "984x717", kitSize: "984x717", changed: 2320, maxChannelDelta: 93, v138Sha256: "667943f07dc8f5c2d0314aa31ce48a4a0f51ab933ca0c3f57540216c7c93e514", kitSha256: "3bada9002ff516c69c760efc5d59a00a291ade029afa15a6b604b5b9ba5a7081" },
  "w1280-dpr1.5-s1.3": { v138Size: "1092x776", kitSize: "1092x776", changed: 2625, maxChannelDelta: 93, v138Sha256: "24309960cdeac9229f780f217b41a2aa83c754cc3b7839f447be6fc284e98c83", kitSha256: "fdce6961a4e151a152c599a9558e1865e14879d97898db9d3b6213bf1ffc9d6d" },
  "w1280-dpr1.5-s2": { v138Size: "1113x1109", kitSize: "1113x1109", changed: 4433, maxChannelDelta: 93, v138Sha256: "10c4cf6be1938a80ea59f21162d08c38ddc1e37da1990b8512259342243dd9c4", kitSha256: "6c1fb511fc10f322d3430536473d35364e43cdce1ec84b53a4de03e5c86e91e5" },
  "w1440-dpr1.25-s1.3": { v138Size: "910x646", kitSize: "910x646", changed: 2057, maxChannelDelta: 93, v138Sha256: "c23ab71990415dd6aec5c86872f0c6253da972886026a766b8ce69d8fe2b473a", kitSha256: "11082dced5b7694acbf17213a5c0210dd3431ff7ef46c43d718340d8595da032" },
  "w1440-dpr1.25-s2": { v138Size: "928x924", kitSize: "928x924", changed: 3833, maxChannelDelta: 93, v138Sha256: "a4fc919ebae7dd26fb500b716abb99b448c7a82a06d3f544a82dd81eea88ea26", kitSha256: "b7d212eae99f17f32b3b5e7406a969fea2371fc4f2f2761bbfdb69990bb34a57" },
  "w1440-dpr1.5-s1.15": { v138Size: "984x717", kitSize: "984x717", changed: 2320, maxChannelDelta: 93, v138Sha256: "667943f07dc8f5c2d0314aa31ce48a4a0f51ab933ca0c3f57540216c7c93e514", kitSha256: "3bada9002ff516c69c760efc5d59a00a291ade029afa15a6b604b5b9ba5a7081" },
  "w1440-dpr1.5-s1.3": { v138Size: "1092x776", kitSize: "1092x776", changed: 2625, maxChannelDelta: 93, v138Sha256: "551e2048c9a9af41bb741aa701edb0d1b0c6ef944d36bf90fbe50116c8d11920", kitSha256: "c8c92e438f9974cc78df7cd943ed2c0751477804aceceb27e03a6481bacb4752" },
  "w1440-dpr1.5-s2": { v138Size: "1113x1109", kitSize: "1113x1109", changed: 4433, maxChannelDelta: 93, v138Sha256: "0fccdbe1f1bc3bbde52157dedda2b227b42cb7989515061c367aa8e6eec78bab", kitSha256: "fda6266ae3b9f04545a8f7b23f2c275ef03f854a94e885c7b33095f9621cad2a" },
  "w412-dpr1.5-s1.3": { v138Size: "561x857", kitSize: "561x857", changed: 2094, maxChannelDelta: 93, v138Sha256: "79104119da237fffab7a75cf2c86e840bd423907ec0e4779719d3afe1f30cab6", kitSha256: "0be36dd2aae9599b2593800b9072c985a945672c3d1d48d2ea752c011fdb5da0" },
  "w412-touch-dpr1.25-s2": { v138Size: "463x1080", kitSize: "463x1080", changed: 2991, maxChannelDelta: 93, v138Sha256: "8aadd20ca20fb2c3011488abb3154a11db2cb6b641bf05733b1bdb0d9c4a6bbf", kitSha256: "071e7341bd11a7069533a851ef261749e8f0829e47c064702de326ff3e6d9aa0" },
  "w412-touch-dpr1.5-s1.3": { v138Size: "555x857", kitSize: "555x857", changed: 2088, maxChannelDelta: 93, v138Sha256: "ae498d16207cc8e4529d1bca500b16c7a12db76a77858bd7814667b8645d6050", kitSha256: "02564d5c01f6190d14b556b4a3a083441445c5518cc20da5a57e3815c0d947f4" },
  "w412-touch-dpr1.5-s2": { v138Size: "555x1296", kitSize: "555x1296", changed: 3875, maxChannelDelta: 93, v138Sha256: "b0b437cbe138dbe3330c091fc28b09e339da1f889e90b9804556df51be2acc1d", kitSha256: "395ca9a8321d50a2cb768780332053102188ac9db634bee4bc2ca8a89098f448" },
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
    markdown: { inventory: "Standard (68 ch)", drive: "rest", v138: "#example .usage-spec > .j3-prose", kit },
  },
  allow: [
    {
      id: "a25-3b-markdown-w412-s2-not-comparable",
      kind: "named",
      ruling: "A25.3(b) / A32.4: capture taller than the viewport",
      cause: "Not comparable (crop exceeds viewport): the 4 desktop Markdown captures w412-dpr1-s2, w412-dpr1.25-s2, w412-dpr1.5-s2, and w412-dpr2-s2 leave the 412x900 viewport (y=38..40, height=864.328125, bottom 902.33 > 900), are reported apart, and never count as passing.",
      removalTrigger: "permanent",
      scope: { states: ["markdown"], widths: [412], dprs: [1, 1.25, 1.5, 2], scales: [2], touch: [false] },
      count: 4,
    },
    {
      id: "a50-2-a71-markdown-shell-syntax-pixels",
      ruling: "A98 (A50.2 / A71 / decision 293): Shiki shellscript grammar scopes fenced shell command and arguments with role tokens instead of v1.38 regex plain text",
      cause: "A98: Inside J3Prose Markdown's fenced J3Code shell block (pnpm add @j3w1/ui; v1.38 fences it as shell, html:24315), Shiki's shellscript TextMate grammar assigns entity.name.function.call.shell (--color-v5-syntax-function #82b4ff) to pnpm and string.unquoted.argument.shell (--color-v5-syntax-string #82d9a0) to add and @j3w1/ui where v1.38's ember.js regex left them plain #d8bbbe (maxChannelDelta 90-93). Values, rects, sizes and every pixel outside that single code line match v1.38 (0 changed px); byte-stable across hosted runs 50687814597/50687818107 and 50687821690/50687825345.",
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
      cause: "Fractional-DPR (1.25 and 1.5) Markdown captures where Shiki shellscript syntax colouring on pnpm add @j3w1/ui (A98: A50.2 / A71, maxChannelDelta 93) combined with the 1-row A29 h2::after hairline step (1 device px vs v1.38's unscaled 1 CSS px; plus 1-row link-underline antialias on desktop DPR 1.25 scale 2) exceeds A48's 2,000 px raster-only cap. Values, rects, sizes and every other pixel (including everything below the code block) match v1.38; byte-stable across hosted runs 50687814597/50687818107 and 50687821690/50687825345.",
      removalTrigger: "permanent",
      state: "markdown",
      pixels: markdownShellFractionalPixels,
    },
  ],
};
