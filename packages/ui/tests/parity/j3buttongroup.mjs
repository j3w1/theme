// A15: v1.38 state-demo.js renders live History groups. The state card aligns each at the start.
// The Visible labels example also compares the on and off toggle faces in the joined row.
const history = (index, name) => ({
  inventory: name + " member", drive: "rest",
  v138: `#states .state-unit:nth-child(${index}) > .state-render > .j3-button-group`,
  kit: "#parity-group-" + name,
});

export default {
  id: "j3buttongroup",
  route: "/components/j3buttongroup/",
  v138: { hash: "j3buttongroup" },
  kit: { fixture: "/tests/browser/parity-actions.ts", component: "J3ButtonGroup", props: { id: "parity-group" } },
  parts: { root: ":scope", first: ":scope > button:first-child", last: ":scope > button:last-child" },
  states: {
    default: history(1, "default"),
    disabled: history(2, "disabled"),
    busy: history(3, "busy"),
    toggles: { inventory: "On and off", drive: "rest", v138: "#examples .j3-button-group.toggle-sample", kit: "#parity-group-toggles" },
  },
  allow: [
    // A107: j3w1 kept the local scroll ("Keep the scroll"), so the root is a scroll container where v1.38 overflows visibly.
    // At fractional DPR its labels rasterise differently with equal values and rects. Exact pins from hosted runs on
    // cba04aa1 and 06fc5115 that repeat byte for byte (A54.2).
    {
      id: "a107-default-scroll-container-pixels",
      ruling: "A107: kit group is a local scroll container (overflow-x:auto, j3w1 card option A); v1.38 overflow visible",
      cause: "A107: kit group is a local scroll container (overflow-x:auto, j3w1 card option A); v1.38 overflow visible",
      removalTrigger: "permanent",
      state: "default",
      pixels: {
        "w1024-dpr1.25-s0.8": { v138Size: "113x40", kitSize: "113x40", v138Sha256: "9112facbcad0539860996ee0cf45cda6d6a9910e19cf288fc8e7e6a9ef39414f", kitSha256: "a1129d3eb7280440b9c758b2df45a6ef9188abfb81be2cf2cf6c2cdfbf5e206c", changed: 254, maxChannelDelta: 15 },
        "w1024-dpr1.25-s1": { v138Size: "123x40", kitSize: "123x40", v138Sha256: "a9d071e260e0a250803c14d649dd078eee16ffc0ec1d09911ff6923548dad8c6", kitSha256: "eddef96410f7333c659b30e280d6436265e256dd6ec74c0cbb105fba741b51c4", changed: 274, maxChannelDelta: 15 },
        "w1024-dpr1.25-s1.15": { v138Size: "133x40", kitSize: "133x40", v138Sha256: "6089f8187c95dcd6a07aed44360b858fc5b165f61ce72892d8cc2b62880d990c", kitSha256: "4b0e4dbfa453399e39debdea4e1fe62b4939085824790d3f68fa18c6acf51108", changed: 294, maxChannelDelta: 15 },
        "w1024-dpr1.25-s1.3": { v138Size: "143x40", kitSize: "143x40", v138Sha256: "661296b9a3705e4370467ff324af4577c87e75bd9f67477e238d1ce2b3b417e9", kitSha256: "c91769ad3233faecf2311f5b1f7f56ca65450cc356416d09d6ced045b7ab3c6b", changed: 314, maxChannelDelta: 15 },
        "w1024-dpr1.5-s0.8": { v138Size: "135x48", kitSize: "135x48", v138Sha256: "1df62a7f1b9e6c63b4b5a37ce1b594a9238447ba8088e6145f7459630d06dec9", kitSha256: "812594bac3fcd54783580f33d04a052ff5c74046cf5fb2bec0783d29b862d526", changed: 306, maxChannelDelta: 15 },
        "w1024-dpr1.5-s1": { v138Size: "147x48", kitSize: "147x48", v138Sha256: "d5b9b99b1af25c124ed7fd36033942cd2a16a2d04e48a626ce633fea9653f5e1", kitSha256: "a910f5cf6dead785be9fac28979a8abdffe2c2eac4d40ed8d098d1c2b4185465", changed: 330, maxChannelDelta: 15 },
        "w1024-dpr1.5-s1.15": { v138Size: "159x48", kitSize: "159x48", v138Sha256: "b112b94b5438de49d89771764923107d02dc0bc5dcc6e5a0394dee0795e89020", kitSha256: "ee26f29b3599ba4260304b2f60e1a18eeb23d374542edde69171e685ccc18e78", changed: 354, maxChannelDelta: 15 },
        "w1024-dpr1.5-s1.3": { v138Size: "171x48", kitSize: "171x48", v138Sha256: "1c5c24af32774079d9b45c4f01cd5bd5fdc0c0e32a5b09fa619627c3167cff33", kitSha256: "7bd745979b172d394fb3fb84231b0bc106d5a82f5297a0750fc2d40f7fa2d6d4", changed: 378, maxChannelDelta: 15 },
        "w1280-dpr1.25-s0.8": { v138Size: "113x40", kitSize: "113x40", v138Sha256: "231427550d4d5181b1384c9148984ba33e96dd10473454a0bb1af939d6fefda7", kitSha256: "44d08724143749baa2735e266e5d495a70c0032a1c0822969bb11b8ed66576f1", changed: 254, maxChannelDelta: 15 },
        "w1280-dpr1.25-s1": { v138Size: "123x40", kitSize: "123x40", v138Sha256: "603ca05639b9a425fcd2c134bb3823f72702dce6ae2f78b2dd97a3e555aed13d", kitSha256: "8a120d49a2aa9ae9886bb6ddbb415cd13210cf9301fb4b72292f2c3a2ffe930b", changed: 274, maxChannelDelta: 15 },
        "w1280-dpr1.25-s1.15": { v138Size: "133x40", kitSize: "133x40", v138Sha256: "270c7d7ce3862a50ef8ac33913a7eb81cc5cdb08adf791efde2ce88cb5163e6a", kitSha256: "233b2c115a9dd450d68aadb70855b3588d67d0c10b3382c9068e25ad8723003b", changed: 294, maxChannelDelta: 15 },
        "w1280-dpr1.25-s1.3": { v138Size: "143x40", kitSize: "143x40", v138Sha256: "a573bf28d9ef75b11842b45a2627d3eb10f4fd38896cba3f1850c01556f6e532", kitSha256: "79c82bf9d53a0ba20bbea45d42cabf56ee6d773ba881cedcce310ccbe6519dc6", changed: 314, maxChannelDelta: 15 },
        "w1280-dpr1.5-s0.8": { v138Size: "135x48", kitSize: "135x48", v138Sha256: "dc958fd23a10b976d485903da07a52810e36f40a63addb95f20654e58630399d", kitSha256: "4bfa2148c97d0fb8aa7761c1f0237b0c1876050a7eb46e35ddff3cb3a61bd082", changed: 306, maxChannelDelta: 15 },
        "w1280-dpr1.5-s1": { v138Size: "147x48", kitSize: "147x48", v138Sha256: "51c5fd88287c9b5d9f8cf8f349c59b662a7924aa67151882e8e8af45ea3ec31d", kitSha256: "20f10929c39b5bec95a3bdfb241b816eefa819c759735d4a1b00a69d7aa2b9ac", changed: 330, maxChannelDelta: 15 },
        "w1280-dpr1.5-s1.15": { v138Size: "159x48", kitSize: "159x48", v138Sha256: "01add02a0b6ce8ac04532e46b58722f81198fb75b1a6cff2f0f7b0e9833bfa29", kitSha256: "32c0cb43f52b5af27adeda5dd17a1cae253819b84b90fc37b4a889349a899d60", changed: 354, maxChannelDelta: 15 },
        "w1280-dpr1.5-s1.3": { v138Size: "171x48", kitSize: "171x48", v138Sha256: "b3b7b5294a1af550c4e549260a10c18faef1188c0dbc8975a90735f0625e528f", kitSha256: "09d8802e3ef6eb1e5d9e1bab3ed8fb9e6941e694845b3e2f4482a1c71a707f98", changed: 378, maxChannelDelta: 15 },
        "w1440-dpr1.25-s0.8": { v138Size: "113x40", kitSize: "113x40", v138Sha256: "fadace893b4816d3a73765d324c641ca30758cf329829198aea862a9054c6df4", kitSha256: "7b42c17d2511eecd813d457d5e8ca3ed5f8e6ccdc19d1f17b1686963382fa705", changed: 254, maxChannelDelta: 15 },
        "w1440-dpr1.25-s1": { v138Size: "123x40", kitSize: "123x40", v138Sha256: "883a2d4a04d3a27f2ce5a34cd93a58c4da735197f3f89e533f738161218e5bbb", kitSha256: "1adebe71340ee4f049ade92764a6286b56552606999393c88c07e7c561df8e1a", changed: 274, maxChannelDelta: 15 },
        "w1440-dpr1.25-s1.15": { v138Size: "133x40", kitSize: "133x40", v138Sha256: "0d70db8eb5dfd4ec5bf154ffbfc9d29aef91ebbb84d0e2155e69c6f7b1cf6754", kitSha256: "2db18f36183e584ce20fd24607d14735d24e782f9903ead97ed80604960396eb", changed: 294, maxChannelDelta: 15 },
        "w1440-dpr1.25-s1.3": { v138Size: "143x40", kitSize: "143x40", v138Sha256: "449e113f2bfde3aaf51f27d807b6d2c7f04f619197be5eb14ac675a6e888e405", kitSha256: "77a5e0b1ca0a0f2b79144641331c53283982e31412f18cf8f498511186a43a2d", changed: 314, maxChannelDelta: 15 },
        "w1440-dpr1.5-s0.8": { v138Size: "135x48", kitSize: "135x48", v138Sha256: "a29a20985c6fedc0ad44495176c0cae02542e31a4bcfa3b740a5e75563e8100a", kitSha256: "1635e6a0bb3604b5a84989d8d6769e2b67f22afabdcbb69be84e854a4b5c162f", changed: 306, maxChannelDelta: 15 },
        "w1440-dpr1.5-s1": { v138Size: "147x48", kitSize: "147x48", v138Sha256: "4b4ed3e2a04e2e6bbc095fd6208bd21b9a6d04c4a742a3004c7011590e6431ca", kitSha256: "b308a1785ad2120f1c9d21bd9c5e19d98ad343916b10f8538976cc5b5987dbdc", changed: 330, maxChannelDelta: 15 },
        "w1440-dpr1.5-s1.15": { v138Size: "159x48", kitSize: "159x48", v138Sha256: "1d7b0a40d0ba8caa77ad83e9044f6f5a5f063adb213c3b5e5dac57985d05158d", kitSha256: "fd2f8de0525c7a5eed3ad509dcea4cdb897442d554a3235ef2c051312dbb9080", changed: 354, maxChannelDelta: 15 },
        "w1440-dpr1.5-s1.3": { v138Size: "171x48", kitSize: "171x48", v138Sha256: "b3b7b5294a1af550c4e549260a10c18faef1188c0dbc8975a90735f0625e528f", kitSha256: "09d8802e3ef6eb1e5d9e1bab3ed8fb9e6941e694845b3e2f4482a1c71a707f98", changed: 378, maxChannelDelta: 15 },
        "w412-dpr1.25-s0.8": { v138Size: "113x40", kitSize: "113x40", v138Sha256: "26ed1aa0abe59cbbec0cb378dde853e1a95b29a7b13753f53f8e3ac68bb3ebcf", kitSha256: "32db19d9c867ee3279dd5f4978e6f8f5bc3d55496a7401359e143c473251eb6a", changed: 254, maxChannelDelta: 15 },
        "w412-dpr1.25-s1": { v138Size: "123x40", kitSize: "123x40", v138Sha256: "973731410da963e8696d36fbb2879d840652f63a4491d26762ffb3228a81415a", kitSha256: "db675f2abff32ec4233f7b016b7d5f10c8ce31e276137d74bdbcfbbe87785edc", changed: 274, maxChannelDelta: 15 },
        "w412-dpr1.25-s1.15": { v138Size: "133x40", kitSize: "133x40", v138Sha256: "b21ad0534c9c7a0f8a75d7575af5836f3bb1e71994d73fa8cb5562fbf64980a0", kitSha256: "385c5f014030fc1ca02b8bb46472a8f01a4c4f60e79a5d20622abdad724ad62b", changed: 294, maxChannelDelta: 15 },
        "w412-dpr1.25-s1.3": { v138Size: "143x40", kitSize: "143x40", v138Sha256: "d417299b532d64bd95c37449ffaa381dec1c66f5f429c470bd3e956b781c6e7d", kitSha256: "a480ab7efcfd7ffae08cc818a62ad43720398ad93ba109b480bbd365823a7335", changed: 314, maxChannelDelta: 15 },
        "w412-dpr1.5-s0.8": { v138Size: "135x48", kitSize: "135x48", v138Sha256: "c67978d37b909864b3171e83fac6aa386aaea672f82474f5696e47757352f801", kitSha256: "965c09c94aba75e876b315e49e5fed1fb40370ce29a9704606ff0bd6da8a3bcd", changed: 306, maxChannelDelta: 15 },
        "w412-dpr1.5-s1": { v138Size: "147x48", kitSize: "147x48", v138Sha256: "1ab459f2909ccfb10dcbeedc5653b9d4e9bc70b606e726025c40e34f8ce693bf", kitSha256: "e65647d2decaea6b760f8d87af185203b5ce2b8ba123e7ab422600eebfe15344", changed: 330, maxChannelDelta: 15 },
        "w412-dpr1.5-s1.15": { v138Size: "159x48", kitSize: "159x48", v138Sha256: "330f36de819b60554840035f21a38d0376e46edc66419b38a18858e4b2bdd91f", kitSha256: "a1739737449ad0e2181ef70214daac069d8049701bb678d69782564606c98255", changed: 354, maxChannelDelta: 15 },
        "w412-dpr1.5-s1.3": { v138Size: "171x48", kitSize: "171x48", v138Sha256: "6af2d3682b89e606744da3ee38ae7582d70f9ab0f13ffcd21b67db6dd79e8c47", kitSha256: "6ef139ece0637e91a06e26e723248fb1675350ee3e8a679812df6856bdaaa395", changed: 378, maxChannelDelta: 15 },
        "w412-touch-dpr1.25-s0.8": { v138Size: "113x40", kitSize: "113x40", v138Sha256: "dc55170115bb54117f195cf3572e31d1552cb4e461538e0bff2521d5dcbeac7c", kitSha256: "5c623763461200a0f8958aba8bc5e5b90358975a7844330c8f1631a8f0db6805", changed: 254, maxChannelDelta: 15 },
        "w412-touch-dpr1.25-s1": { v138Size: "123x40", kitSize: "123x40", v138Sha256: "603ca05639b9a425fcd2c134bb3823f72702dce6ae2f78b2dd97a3e555aed13d", kitSha256: "8a120d49a2aa9ae9886bb6ddbb415cd13210cf9301fb4b72292f2c3a2ffe930b", changed: 274, maxChannelDelta: 15 },
        "w412-touch-dpr1.25-s1.15": { v138Size: "133x40", kitSize: "133x40", v138Sha256: "90512cd9e25e82534c61a4e2937e51f9bf7cd368137c6254a896049151311bcd", kitSha256: "d21542e2f3fc0462630226f06c8557ba50afa96d8c635cbc970c30d2474d76f7", changed: 294, maxChannelDelta: 15 },
        "w412-touch-dpr1.25-s1.3": { v138Size: "143x40", kitSize: "143x40", v138Sha256: "687c82e77ff0cbcc3d9b6aac8e5371dfdb7b908e9e283f54e8eb4933c8e29541", kitSha256: "dcb98e296218937d58ab7bb9d3d0b899637e71ec116c6e068a8fbf06cbe54bf8", changed: 314, maxChannelDelta: 15 },
        "w412-touch-dpr1.5-s0.8": { v138Size: "135x48", kitSize: "135x48", v138Sha256: "84d38106da0f0e23c4f2d67f56939325d9d1a762dcf26a321e50d1e4c6ad8838", kitSha256: "2826f5ff50c01b67c20af39b79c07c189cd728a901057ae0a512e4488c8d13bb", changed: 306, maxChannelDelta: 15 },
        "w412-touch-dpr1.5-s1": { v138Size: "147x48", kitSize: "147x48", v138Sha256: "ffb03da8c494b7a9a72de1186b579ff1718048e8e003e3bf1ca9f493d4d62352", kitSha256: "20aec1ecfc4d9c875a372b17094c7d694ff6b64ef7563d23f6f90fdccc84478f", changed: 330, maxChannelDelta: 15 },
        "w412-touch-dpr1.5-s1.15": { v138Size: "159x48", kitSize: "159x48", v138Sha256: "9859ef47c94a9e9d087f660d86fdd782bcfb9fcab28090efd814c28321dfdf56", kitSha256: "f859fe8b1d7c09a29c83d382d94d1ca744f40e9382c29984e4b03ecb7ed4cd8b", changed: 354, maxChannelDelta: 15 },
        "w412-touch-dpr1.5-s1.3": { v138Size: "171x48", kitSize: "171x48", v138Sha256: "375d7352705a96859fe49a081050c70ccc7abb3766b2f1b123d4f9c8c4aea204", kitSha256: "be7d6ac42d6387c8a499e1d5795b277987264b91ec0b78497c7bb1cfa1502330", changed: 378, maxChannelDelta: 15 },
      },
    },
    {
      id: "a107-disabled-scroll-container-pixels",
      ruling: "A107: kit group is a local scroll container (overflow-x:auto, j3w1 card option A); v1.38 overflow visible",
      cause: "A107: kit group is a local scroll container (overflow-x:auto, j3w1 card option A); v1.38 overflow visible",
      removalTrigger: "permanent",
      state: "disabled",
      pixels: {
        "w1024-dpr1.25-s0.8": { v138Size: "113x40", kitSize: "113x40", v138Sha256: "edc8024c892af7c18553fc59940313207bdc6dc770c5597a3ed840b7cb145c9e", kitSha256: "7948b9d606a460a0c5323bd3b49c1ca49be2e0e2bdf954bec7bcad9025e7bfe6", changed: 128, maxChannelDelta: 11 },
        "w1024-dpr1.25-s1": { v138Size: "123x40", kitSize: "123x40", v138Sha256: "1a3cc4e1fbe9ca011e1ec274882d5f2ba67800af1743f8bbd6f029e83ad49f3c", kitSha256: "e57fe5694cb039a83eee53bc0c82b6d25a5ab94692211b1781c55f922e85aebb", changed: 138, maxChannelDelta: 11 },
        "w1024-dpr1.25-s1.15": { v138Size: "133x40", kitSize: "133x40", v138Sha256: "45518ce8f99480e7dc00ae281af9a6f71191a6b4ef49c195b26856b2c8e8afc4", kitSha256: "32f568785646c28ac81eeaa00d511ed2d0587ccd4c5f50ed21935013822180a8", changed: 148, maxChannelDelta: 11 },
        "w1024-dpr1.25-s1.3": { v138Size: "143x40", kitSize: "143x40", v138Sha256: "2a85d13ba0f220ff9a64e2e81d028e5a295cd40f8595acb869d7369faf7e6d4a", kitSha256: "0ac21132a062d2e99dae611397d40e79d134bbe14903ab54c9fc98ea63073856", changed: 158, maxChannelDelta: 11 },
        "w1024-dpr1.5-s0.8": { v138Size: "135x48", kitSize: "135x48", v138Sha256: "3211f3238620edfcef5d0ded734d3f2f2462b97f1dfc6c26cebc54ddf6e58d7e", kitSha256: "e955723cc929edb274e7028d9b09d5ece311f36b7de2c53ca74994a20bdd3741", changed: 154, maxChannelDelta: 15 },
        "w1024-dpr1.5-s1": { v138Size: "147x48", kitSize: "147x48", v138Sha256: "d3808ca54db734f36edd2273f9f47bab41f6fd64746a87a23eeafe4af289816b", kitSha256: "eb8113d604aa3067ceb12109300f61cd057dc11db43bc1edbb56d938261dcd75", changed: 166, maxChannelDelta: 15 },
        "w1024-dpr1.5-s1.15": { v138Size: "159x48", kitSize: "159x48", v138Sha256: "159f10f86514317bdd80e87eae864f59a3686974e4b2fb358b7b5ee9e5d11f23", kitSha256: "ec67347e76665ec40fb773d29b1083d5e384d7d69eb084d91148070b10c04420", changed: 178, maxChannelDelta: 15 },
        "w1024-dpr1.5-s1.3": { v138Size: "171x48", kitSize: "171x48", v138Sha256: "b0e9181cd537941c9d2989e22f1ec16f4525594e490a1c7e8133d989b5a8df2b", kitSha256: "159f6abb41dc0f1282f27304de4ea636fc140ea4f46423d03735dfe36bf9c841", changed: 190, maxChannelDelta: 15 },
        "w1280-dpr1.25-s0.8": { v138Size: "113x40", kitSize: "113x40", v138Sha256: "7c46925786608e630e598dce540c7dd7205062b714f8ebf2584dd5a4aa624f01", kitSha256: "87874e5de9f437d2afd41f619a33721e877cbacee457dc4902db7ee9c4eed6b3", changed: 128, maxChannelDelta: 11 },
        "w1280-dpr1.25-s1": { v138Size: "123x40", kitSize: "123x40", v138Sha256: "083c007d1b6a677ffb8f3547a286a58153327514d65ce44679bf7c14ff9b6410", kitSha256: "a853155a163a104a8bf8b93486ca614adf7fc5e70fdce6299b8c7b54ee973a28", changed: 138, maxChannelDelta: 11 },
        "w1280-dpr1.25-s1.15": { v138Size: "133x40", kitSize: "133x40", v138Sha256: "881d9091e451720fcc9fc14808522c8ab0aa66d4f44e0f43c1a4554aa2314738", kitSha256: "aaa4974411ef026f7ff5d24d013a83af9d3dade0a96a7ad29d1cc044d87b2ea1", changed: 148, maxChannelDelta: 11 },
        "w1280-dpr1.25-s1.3": { v138Size: "143x40", kitSize: "143x40", v138Sha256: "830ef6dcf72862b8c8c57ba2553a1b1271b7e869e1d0c45eb4c47cc18f6e6c5e", kitSha256: "89f206f25bae3ef7bf9761055fd85a645b1fa2ddabc2bcc28636ef9bfa51c566", changed: 158, maxChannelDelta: 11 },
        "w1280-dpr1.5-s0.8": { v138Size: "135x48", kitSize: "135x48", v138Sha256: "9073033ee6667d3596e8f27ff2e0c05bf7f260a46f85a577e3f85b28cc26c3d8", kitSha256: "dcf51caf2db3278953ee963752b30e837d2c5406b7b6a4d9202b8aab9edce700", changed: 154, maxChannelDelta: 15 },
        "w1280-dpr1.5-s1": { v138Size: "147x48", kitSize: "147x48", v138Sha256: "a49c7d963c0080c77e2b212a0f4d0d8fc04d60c3829e0d46e48ddd03f9a50896", kitSha256: "5cd9e6ef0bb845eb491f0323fbb9a76e90eb99a26734b55a66a718623554026a", changed: 166, maxChannelDelta: 15 },
        "w1280-dpr1.5-s1.15": { v138Size: "159x48", kitSize: "159x48", v138Sha256: "2ebfedc06604ba841ba740a23e20240f94f4a3e642bb811d812c961de601877b", kitSha256: "881987c216d017596b8b3adfed7a2faa86305b7eb005f49addf572e1ca4f4b8c", changed: 178, maxChannelDelta: 15 },
        "w1280-dpr1.5-s1.3": { v138Size: "171x48", kitSize: "171x48", v138Sha256: "7f7273bec8304a5537a54abd29d5721e378e11d5da10e080fbead63281274ff2", kitSha256: "bd239cb2ec6378f55cb6d1abd385df575b1c4c0e020e7bc92d803345f38ce986", changed: 190, maxChannelDelta: 15 },
        "w1440-dpr1.25-s0.8": { v138Size: "113x40", kitSize: "113x40", v138Sha256: "8d5e00a0904442762079c1a45ff0d89ac9a062910881c465fd65a2399ae0630a", kitSha256: "ea80b9e6d77dca94a9f84aea7a6d7905d5a3611650312410f2f9cc31eea952c4", changed: 128, maxChannelDelta: 11 },
        "w1440-dpr1.25-s1": { v138Size: "123x40", kitSize: "123x40", v138Sha256: "980009b4f06e9fcf0e100230c8a8992a057d68e209776ecf042fa944aa956a50", kitSha256: "8ed2ae67aaf898a31a2a4f2a606264b7228d6a2ea4d3e9d74340a1c949c6ff2c", changed: 138, maxChannelDelta: 11 },
        "w1440-dpr1.25-s1.15": { v138Size: "133x40", kitSize: "133x40", v138Sha256: "70346fe3e54b250f39604b5fdf96f3a9bd885a464343e8e08c3d5fe92f0c1afa", kitSha256: "963719cb142f867407f78a6fbf4aad204a8e250c7ae4f608f3948f55169f42f6", changed: 148, maxChannelDelta: 11 },
        "w1440-dpr1.25-s1.3": { v138Size: "143x40", kitSize: "143x40", v138Sha256: "095c5876d769b5615cea087a7d0d3de83c51b802235dc2a0387b52bc0ff8a236", kitSha256: "a1d40d61ee55c7af6b5b41c5c1d780deb4a115c3b4248605ce85d152978054cc", changed: 158, maxChannelDelta: 11 },
        "w1440-dpr1.5-s0.8": { v138Size: "135x48", kitSize: "135x48", v138Sha256: "9073033ee6667d3596e8f27ff2e0c05bf7f260a46f85a577e3f85b28cc26c3d8", kitSha256: "dcf51caf2db3278953ee963752b30e837d2c5406b7b6a4d9202b8aab9edce700", changed: 154, maxChannelDelta: 15 },
        "w1440-dpr1.5-s1": { v138Size: "147x48", kitSize: "147x48", v138Sha256: "a49c7d963c0080c77e2b212a0f4d0d8fc04d60c3829e0d46e48ddd03f9a50896", kitSha256: "5cd9e6ef0bb845eb491f0323fbb9a76e90eb99a26734b55a66a718623554026a", changed: 166, maxChannelDelta: 15 },
        "w1440-dpr1.5-s1.15": { v138Size: "159x48", kitSize: "159x48", v138Sha256: "2ebfedc06604ba841ba740a23e20240f94f4a3e642bb811d812c961de601877b", kitSha256: "881987c216d017596b8b3adfed7a2faa86305b7eb005f49addf572e1ca4f4b8c", changed: 178, maxChannelDelta: 15 },
        "w1440-dpr1.5-s1.3": { v138Size: "171x48", kitSize: "171x48", v138Sha256: "7f7273bec8304a5537a54abd29d5721e378e11d5da10e080fbead63281274ff2", kitSha256: "bd239cb2ec6378f55cb6d1abd385df575b1c4c0e020e7bc92d803345f38ce986", changed: 190, maxChannelDelta: 15 },
        "w412-dpr1.25-s0.8": { v138Size: "113x40", kitSize: "113x40", v138Sha256: "2d4cf1e3bc8b976d3e8f3ba5c114167779e553876ad77fc1643c45ca62067904", kitSha256: "e5e47ca6d829be58fa1c18c3ab1f95d2edcc07749663537206f421e284f4a637", changed: 128, maxChannelDelta: 11 },
        "w412-dpr1.25-s1": { v138Size: "123x40", kitSize: "123x40", v138Sha256: "ea3dfbe4db53e3151c766a20a2b47c6d116a8bbd0c1178752bcbc8a5fd89998c", kitSha256: "cdaf56d5823db9a2c82a68f813e1f334cac35cb94f5980f89884fb885e27bbcd", changed: 138, maxChannelDelta: 11 },
        "w412-dpr1.25-s1.15": { v138Size: "133x40", kitSize: "133x40", v138Sha256: "ffa619329166d5fbfeb7c2df67abbf5b62035d3a79b3321bbaad57eb0d35ab0d", kitSha256: "67967428b2e36af03617e632a201ccb3002efaec556a51030064cecc8bbe067d", changed: 148, maxChannelDelta: 11 },
        "w412-dpr1.25-s1.3": { v138Size: "143x40", kitSize: "143x40", v138Sha256: "9d4bbb22047c60d1961ba9c310d5df65a2c734fe778a705d8a613eaeb3ec1f80", kitSha256: "5ac32ef480167affef0137a6535500c1ce6ba98ae7e434cd25559e1334f59c48", changed: 158, maxChannelDelta: 11 },
        "w412-dpr1.5-s0.8": { v138Size: "135x48", kitSize: "135x48", v138Sha256: "415f8d18db7c78baae34c750e96c5c6ad8046aa833cfc81d3973f8f8be8edb3f", kitSha256: "cdced1e8954aa6972794f99202b8308de1caaa1ff82c98562c58f96ad7928dba", changed: 154, maxChannelDelta: 15 },
        "w412-dpr1.5-s1": { v138Size: "147x48", kitSize: "147x48", v138Sha256: "d64d326b595d51bc035c4ea627beb0e2a59cd303ae8634fbe6eb1567ac0feda5", kitSha256: "f4744976d03545a51d4aecad0b60112f73919e6f6d7ca361115411f67acbef8d", changed: 166, maxChannelDelta: 15 },
        "w412-dpr1.5-s1.15": { v138Size: "159x48", kitSize: "159x48", v138Sha256: "0f3b5ee623a2b52715f0130e2847fa54b0874b055680ff1f4a1ba207d397f67a", kitSha256: "daae170227abdb21b3520bd27f97220fd7a1c8c0027a45a7ec876b7169d2c92f", changed: 178, maxChannelDelta: 15 },
        "w412-dpr1.5-s1.3": { v138Size: "171x48", kitSize: "171x48", v138Sha256: "7b5db7eb26afe5c4bd91b7443732898a9608bbd0eb48e997ae3f6430d514c09f", kitSha256: "30800ec29f5fb42a9f2f52000ca2aa1580c870d50b7fbf349dcdfe9a7becab04", changed: 190, maxChannelDelta: 15 },
        "w412-touch-dpr1.25-s0.8": { v138Size: "113x40", kitSize: "113x40", v138Sha256: "c3e33daed9f9be22d9835c6f8d12498689876797d8ebec0518acc8584d5f4123", kitSha256: "5a07052104e46032293811871c51a03928362b37d2785cfd068557b91806baf4", changed: 128, maxChannelDelta: 11 },
        "w412-touch-dpr1.25-s1": { v138Size: "123x40", kitSize: "123x40", v138Sha256: "54a22f6c1ba85aab6ea2389296624ede20e84f062d8d87c943bed9369f349c4f", kitSha256: "0ca23e2e1742923396a6fc0c37e10bb6c8f01d768b96ddd2c073832593441830", changed: 138, maxChannelDelta: 11 },
        "w412-touch-dpr1.25-s1.15": { v138Size: "133x40", kitSize: "133x40", v138Sha256: "02fe1198cd718c7de46085989ae1fda258ec2fc2767e45220972e225694ff00e", kitSha256: "2b51224bd4e0ed736801a0db7f1f3c854f058a924fd7514e1e914f1eaca14d33", changed: 148, maxChannelDelta: 11 },
        "w412-touch-dpr1.25-s1.3": { v138Size: "143x40", kitSize: "143x40", v138Sha256: "830ef6dcf72862b8c8c57ba2553a1b1271b7e869e1d0c45eb4c47cc18f6e6c5e", kitSha256: "89f206f25bae3ef7bf9761055fd85a645b1fa2ddabc2bcc28636ef9bfa51c566", changed: 158, maxChannelDelta: 11 },
        "w412-touch-dpr1.5-s0.8": { v138Size: "135x48", kitSize: "135x48", v138Sha256: "69795d9c183c753cdea65fc856115f99d4ab6afa4f74d1a23c4d939f7cc99893", kitSha256: "deb4ea1e8b0281a86ea31dfe4dbc2930ef75b2bffde2717838487f880e075451", changed: 154, maxChannelDelta: 15 },
        "w412-touch-dpr1.5-s1": { v138Size: "147x48", kitSize: "147x48", v138Sha256: "d64d326b595d51bc035c4ea627beb0e2a59cd303ae8634fbe6eb1567ac0feda5", kitSha256: "f4744976d03545a51d4aecad0b60112f73919e6f6d7ca361115411f67acbef8d", changed: 166, maxChannelDelta: 15 },
        "w412-touch-dpr1.5-s1.15": { v138Size: "159x48", kitSize: "159x48", v138Sha256: "b4097acd8370a4448b30eb84f4da59d6afe9a81ce0cda1fa28649b1012f1d91c", kitSha256: "7a43acff826ded045cc92c7f0ce2197acdd4deaeda74ac73dc7b8d1fdb30e97c", changed: 178, maxChannelDelta: 15 },
        "w412-touch-dpr1.5-s1.3": { v138Size: "171x48", kitSize: "171x48", v138Sha256: "7f7273bec8304a5537a54abd29d5721e378e11d5da10e080fbead63281274ff2", kitSha256: "bd239cb2ec6378f55cb6d1abd385df575b1c4c0e020e7bc92d803345f38ce986", changed: 190, maxChannelDelta: 15 },
      },
    },
    {
      id: "a107-busy-scroll-container-pixels",
      ruling: "A107: kit group is a local scroll container (overflow-x:auto, j3w1 card option A); v1.38 overflow visible",
      cause: "A107: kit group is a local scroll container (overflow-x:auto, j3w1 card option A); v1.38 overflow visible",
      removalTrigger: "permanent",
      state: "busy",
      pixels: {
        "w1024-dpr1.25-s0.8": { v138Size: "113x40", kitSize: "113x40", v138Sha256: "e8bd63c6bc1f40d5b7fd9bce89d9ea3aa794fd824cac8f4858b4ebd7ed554a19", kitSha256: "bb1432543c3e0d03158f1fd7f3f90461939e2233cd6a08d95e785cbd085f30ff", changed: 254, maxChannelDelta: 15 },
        "w1024-dpr1.25-s1": { v138Size: "123x40", kitSize: "123x40", v138Sha256: "c447335a6df9c4b5bdbaa249cc4fe8bb1830c0ca112d16c3c22212fe5df4b6d2", kitSha256: "24d235fdac36f4c495887aa1c890dedf9ab43ef270cea0df6e729e10262f9af1", changed: 274, maxChannelDelta: 15 },
        "w1024-dpr1.25-s1.15": { v138Size: "133x40", kitSize: "133x40", v138Sha256: "d75dc54469cb2bd4fde4d3eb3a2b8fe482bb8641460ba6cd7b5d01517bd27546", kitSha256: "665228d8a0d18939d2910ba45110a81cdf7d8b3301810485e9108ce2edbb1de6", changed: 294, maxChannelDelta: 15 },
        "w1024-dpr1.25-s1.3": { v138Size: "143x40", kitSize: "143x40", v138Sha256: "1ea0132e572694e3308da51615ad2807bdb005eda6bc5716beaf670ed507e4eb", kitSha256: "1b3b6645e8d1c1d8838d44aae040f3dcdd5f946f57c97480374f85e7c9546fd6", changed: 314, maxChannelDelta: 15 },
        "w1024-dpr1.5-s0.8": { v138Size: "135x48", kitSize: "135x48", v138Sha256: "808b0a2954a1f47cebd95c8ca058ab25c86aee2f2936bf8b94698fc8e5f4a677", kitSha256: "0f008b207d006983f7f6b9015b31556502683c15c2f7ff566e5c44190c6f7431", changed: 306, maxChannelDelta: 15 },
        "w1024-dpr1.5-s1": { v138Size: "147x48", kitSize: "147x48", v138Sha256: "b649b291c7b6bf43a4a077ccbb2898eb015314083a03e2e2f28c90a2b7610d03", kitSha256: "58a040836ca2dfeaf5d4bdce0a1e0a2ed9d341c49eb02abacec88a588420e8d5", changed: 330, maxChannelDelta: 15 },
        "w1024-dpr1.5-s1.15": { v138Size: "159x48", kitSize: "159x48", v138Sha256: "fc240609b940b72fdc42857e4fe9adc5d3db87952eba0bdf03531c614e047b82", kitSha256: "5391c2114dc28c53d1d8d2ddd5a7a6ad741cc7d51ffeecc8dc6ca9fec19bf718", changed: 354, maxChannelDelta: 15 },
        "w1024-dpr1.5-s1.3": { v138Size: "171x48", kitSize: "171x48", v138Sha256: "94dde39ff502fe506e3f4e574be3689d963cdbabf26ace4ea0ecc4d106a7c199", kitSha256: "1d616bb8bce28dc7eca1e468df3097dd73d4a7cd545c792e4c5adc1f2e4d7235", changed: 378, maxChannelDelta: 15 },
        "w1280-dpr1.25-s0.8": { v138Size: "113x40", kitSize: "113x40", v138Sha256: "a2374051c060343bc48d92059ef3e38abd8e5df0c4c13f0795ca8c3dddeded22", kitSha256: "bfb9357e35a8ecc6e200a371f2fd91dfe17c445bcd90800d33fcf0bf67977353", changed: 254, maxChannelDelta: 15 },
        "w1280-dpr1.25-s1": { v138Size: "123x40", kitSize: "123x40", v138Sha256: "8eea21111f55fc5a9edd6c3472fd799ac07694b049a3f2204f35497f733542e6", kitSha256: "80d2f11157990db8d47998f2dd6b91f83b1910be77f7b84e62278e95fc60692e", changed: 274, maxChannelDelta: 15 },
        "w1280-dpr1.25-s1.15": { v138Size: "133x40", kitSize: "133x40", v138Sha256: "d1f32ba765d62a6b3c4500f56fc4b21470483effaa9dbda0d6bb4918e613916d", kitSha256: "fe88edc581fc30ce9c6baeae46558a29b6706a52492811aa73482ef68ada2cb0", changed: 294, maxChannelDelta: 15 },
        "w1280-dpr1.25-s1.3": { v138Size: "143x40", kitSize: "143x40", v138Sha256: "1ea0132e572694e3308da51615ad2807bdb005eda6bc5716beaf670ed507e4eb", kitSha256: "1b3b6645e8d1c1d8838d44aae040f3dcdd5f946f57c97480374f85e7c9546fd6", changed: 314, maxChannelDelta: 15 },
        "w1280-dpr1.5-s0.8": { v138Size: "135x48", kitSize: "135x48", v138Sha256: "5448473db6f65c14279758c28bbf0ee5724dba150cb36b373dbf9f6489af924f", kitSha256: "e66f04c762bfb5999ad71929ac830ccf6057e40c67f87bb9863a11331cadd27c", changed: 306, maxChannelDelta: 15 },
        "w1280-dpr1.5-s1": { v138Size: "147x48", kitSize: "147x48", v138Sha256: "154e2c8805a59fb1e8aa504a4c99d3963621a053d0dd5478a4f13d14c777bb05", kitSha256: "c26437dedcb8913c0c1e0d6e0f2a40a8f8711bdbd492059593c7ea27f15589e3", changed: 330, maxChannelDelta: 15 },
        "w1280-dpr1.5-s1.15": { v138Size: "159x48", kitSize: "159x48", v138Sha256: "d9a67733180488da5eaa5000b6f499bb59cc9207b34f630515cdc3ac9306ac70", kitSha256: "66772c9295b4c4a6e74554179e85e433083ea20fc3ac64770fcc01df2aec5925", changed: 354, maxChannelDelta: 15 },
        "w1280-dpr1.5-s1.3": { v138Size: "171x48", kitSize: "171x48", v138Sha256: "786e8ab12016a507d6687109f5a09f222d7009c03b265f73040b31e7ab1c2f6c", kitSha256: "8124fe4971abb45aff4f76b336c74aa0852766a1257809ef393d7842af1e75ad", changed: 378, maxChannelDelta: 15 },
        "w1440-dpr1.25-s0.8": { v138Size: "113x40", kitSize: "113x40", v138Sha256: "a2374051c060343bc48d92059ef3e38abd8e5df0c4c13f0795ca8c3dddeded22", kitSha256: "bfb9357e35a8ecc6e200a371f2fd91dfe17c445bcd90800d33fcf0bf67977353", changed: 254, maxChannelDelta: 15 },
        "w1440-dpr1.25-s1": { v138Size: "123x40", kitSize: "123x40", v138Sha256: "28751b59c6c1c77a73205b18edc8c772878034c635c901018263ee6acf77ec62", kitSha256: "7eb942846d412a31eb4aceeff3e6dcec9b32c0b5a5c6077918a94fde207faeae", changed: 274, maxChannelDelta: 15 },
        "w1440-dpr1.25-s1.15": { v138Size: "133x40", kitSize: "133x40", v138Sha256: "a5408e602aeb13a130bd3323e410edae250c892bd687eed1d262acc5fef054d7", kitSha256: "9fd18997497caab685b12985eb4d74bca9df0e049a892d54781ae1e376127d4c", changed: 294, maxChannelDelta: 15 },
        "w1440-dpr1.25-s1.3": { v138Size: "143x40", kitSize: "143x40", v138Sha256: "6a4af252072c0321f347333cdeec2344995998c60a275b96fba2d18e9f993e02", kitSha256: "6e94a427ee9c28e09dfdb4823868ff2d1d22a0d4228b86472ae2030bcabe8a2b", changed: 314, maxChannelDelta: 15 },
        "w1440-dpr1.5-s0.8": { v138Size: "135x48", kitSize: "135x48", v138Sha256: "50f7fab726340a57d2017edc3eb2cf8b2fcf0b7036464eda03da794e203c6f6d", kitSha256: "95cae06c8c4277bca677f53a895cf60f8c1e8c6de4615260400d6ec777af65d1", changed: 306, maxChannelDelta: 15 },
        "w1440-dpr1.5-s1": { v138Size: "147x48", kitSize: "147x48", v138Sha256: "154e2c8805a59fb1e8aa504a4c99d3963621a053d0dd5478a4f13d14c777bb05", kitSha256: "c26437dedcb8913c0c1e0d6e0f2a40a8f8711bdbd492059593c7ea27f15589e3", changed: 330, maxChannelDelta: 15 },
        "w1440-dpr1.5-s1.15": { v138Size: "159x48", kitSize: "159x48", v138Sha256: "06dea5b71c122d5d5384857c2dff389d2ec7663306d11eb654dc56fb879851dd", kitSha256: "c414aaec94044cc8e6f913efc2542d45b782fe535e32130c52a63160d1e89cb5", changed: 354, maxChannelDelta: 15 },
        "w1440-dpr1.5-s1.3": { v138Size: "171x48", kitSize: "171x48", v138Sha256: "822088bf3f7daf63d4a3b4a0ff1848c375975f8e140b112fdcd7353142707ba7", kitSha256: "95fba1c7bbfd20f666f820a71b2781e5c77117aacff3e8f11bfe52b4e4e2ae72", changed: 378, maxChannelDelta: 15 },
        "w412-dpr1.25-s0.8": { v138Size: "113x40", kitSize: "113x40", v138Sha256: "e8bd63c6bc1f40d5b7fd9bce89d9ea3aa794fd824cac8f4858b4ebd7ed554a19", kitSha256: "bb1432543c3e0d03158f1fd7f3f90461939e2233cd6a08d95e785cbd085f30ff", changed: 254, maxChannelDelta: 15 },
        "w412-dpr1.25-s1": { v138Size: "123x40", kitSize: "123x40", v138Sha256: "9006852f38b2e37f386bace0a5a1681fe0c345e7f9569f7afc078bc3eeb72462", kitSha256: "cc0f8ebee7bd9e4490947bb70f2e8cf09d31d5319365a7b8018074998741105e", changed: 274, maxChannelDelta: 15 },
        "w412-dpr1.25-s1.15": { v138Size: "133x40", kitSize: "133x40", v138Sha256: "0f036f67f6bb381988cfb49d332619385439a5ead58d7f41b1a107e501c16f9f", kitSha256: "949ecc112f8a388574b8177069841db0279451b06a5c21eff7fbb19e98c055b8", changed: 294, maxChannelDelta: 15 },
        "w412-dpr1.25-s1.3": { v138Size: "143x40", kitSize: "143x40", v138Sha256: "74139103cc8f301077ffa653cdb7241a39638e123ecfa0f8ffc1d7a7e5a236c0", kitSha256: "1e605524bba9c0f8c1740946dd8c8bc8f0d642f25e081e771e15a1538c2fc5fe", changed: 314, maxChannelDelta: 15 },
        "w412-dpr1.5-s0.8": { v138Size: "135x48", kitSize: "135x48", v138Sha256: "f8630f93dc93778281c8c5f4120ca40d05896b6cba97f73f87a5569cf5f7c4a1", kitSha256: "63551c0de122f3ed00138a9d5b00095ec07820047908f5f9f0390a69387e0b85", changed: 306, maxChannelDelta: 15 },
        "w412-dpr1.5-s1": { v138Size: "147x48", kitSize: "147x48", v138Sha256: "040a410ded05def20fc63eccb687fa04b0be319421893c0834b98d35d12665f4", kitSha256: "7dd0adeb4fee684aa8bedccc3f7535f7648885f652d35b236da7f60e688fa47b", changed: 330, maxChannelDelta: 15 },
        "w412-dpr1.5-s1.15": { v138Size: "159x48", kitSize: "159x48", v138Sha256: "e7fe4f54fe3a8eb535530d893b32c5d3c599fae2ea5091a88f8a7ded68cb3481", kitSha256: "2b382933182ac2f190ad8927ce7629840d58cce57343f7cc7966bebf476b15be", changed: 354, maxChannelDelta: 15 },
        "w412-dpr1.5-s1.3": { v138Size: "171x48", kitSize: "171x48", v138Sha256: "53bdfd64d1b57cc913d35b783249ed0f7a9449c816fc0bb65e48edad9e93498c", kitSha256: "f7116d5a233f26a0a28d65feebfa1bf246385acb84fd6f86cfc1fdf80b827fec", changed: 378, maxChannelDelta: 15 },
        "w412-touch-dpr1.25-s0.8": { v138Size: "113x40", kitSize: "113x40", v138Sha256: "bb55da5a17ac419739c36fe70058f46698534ac4f3ba674e68d85a21884fe014", kitSha256: "20e43db9e104c69611f2b1e5f4fa3a04c1faa74c200a011b437e37b00b7b8bf4", changed: 254, maxChannelDelta: 15 },
        "w412-touch-dpr1.25-s1": { v138Size: "123x40", kitSize: "123x40", v138Sha256: "d475874151d89446db6c48abcda75abc3af8bd4d960af81599df3dc94b28e60d", kitSha256: "90c600a7f030c062be5455a6d6411f47498d873b96f08f4912492709babf7867", changed: 274, maxChannelDelta: 15 },
        "w412-touch-dpr1.25-s1.15": { v138Size: "133x40", kitSize: "133x40", v138Sha256: "b3183cbc28c81001748196b8cef6c6eaaac6c12d60102bed57a92ee7b1ab94b7", kitSha256: "1640fbaf929d680985046f7d9f05f33b9eb083c713c4792fd50ab5e3761e3211", changed: 294, maxChannelDelta: 15 },
        "w412-touch-dpr1.25-s1.3": { v138Size: "143x40", kitSize: "143x40", v138Sha256: "08008ae6efeaa59c5b8ca51fec690cf9366c7202da949f405c0edde4f2814089", kitSha256: "74c7d57c84ee8c835db823724f8215a04cdac5b35a2e98b45bdf29ad425a3c41", changed: 314, maxChannelDelta: 15 },
        "w412-touch-dpr1.5-s0.8": { v138Size: "135x48", kitSize: "135x48", v138Sha256: "f8630f93dc93778281c8c5f4120ca40d05896b6cba97f73f87a5569cf5f7c4a1", kitSha256: "63551c0de122f3ed00138a9d5b00095ec07820047908f5f9f0390a69387e0b85", changed: 306, maxChannelDelta: 15 },
        "w412-touch-dpr1.5-s1": { v138Size: "147x48", kitSize: "147x48", v138Sha256: "98995d2bd2e0cddabc7bfc8f3dcf62e7845541947b53cfea8d219643c788b1a1", kitSha256: "0a166ac061082a65e66c9953290a07217f9f0f1d88723b44cb2902836afcace1", changed: 330, maxChannelDelta: 15 },
        "w412-touch-dpr1.5-s1.15": { v138Size: "159x48", kitSize: "159x48", v138Sha256: "2b5ef54428d5d43259f0ff000f7d6990be5c34756e2c25c908b080a4f82be87f", kitSha256: "ce711724c1bb3a7ffe1fa88d767a1c9c5b68585ecdefc70e1801a4c7edd8119f", changed: 354, maxChannelDelta: 15 },
        "w412-touch-dpr1.5-s1.3": { v138Size: "171x48", kitSize: "171x48", v138Sha256: "2fd79863e547786adb72e49ca802db31d510e06cb70a35bfd9d33d36f622e170", kitSha256: "58ccf56a8719327b267f3eabb010ae653af068d67c6ce0f2aa53c586506d3e6f", changed: 378, maxChannelDelta: 15 },
      },
    },
    {
      id: "a107-toggles-scroll-container-pixels",
      ruling: "A107: kit group is a local scroll container (overflow-x:auto, j3w1 card option A); v1.38 overflow visible",
      cause: "A107: kit group is a local scroll container (overflow-x:auto, j3w1 card option A); v1.38 overflow visible",
      removalTrigger: "permanent",
      state: "toggles",
      pixels: {
        "w1024-dpr1.25-s0.8": { v138Size: "128x40", kitSize: "128x40", v138Sha256: "4ea0eb03cebec9ea7fb0ca21bd0b14869276878d29fa4d8c4d3006f281bef307", kitSha256: "0429b46053be4a8aa3d9aee79f052cfca0730c4449294539791f7bdf775928ec", changed: 313, maxChannelDelta: 15 },
        "w1024-dpr1.25-s1": { v138Size: "140x40", kitSize: "140x40", v138Sha256: "3e4161cbd2b395c266b07a732c1cd1b67e3d20e3a88a9f7441d028293e91362a", kitSha256: "9328aca9fd25b8d1abcd25be57b646bd8e3687319d07c3f44e445e8a0494c3fd", changed: 182, maxChannelDelta: 15 },
        "w1024-dpr1.25-s1.15": { v138Size: "153x40", kitSize: "153x40", v138Sha256: "d6af21b5107aec9b1f6748d3c3b4b754ed317b1a6b23ca53ddcc2e147ef119c2", kitSha256: "2d2ac9d70118eeb0870bd700c559ffb62913d97983a48c9d5bd3c96eed4b435d", changed: 360, maxChannelDelta: 15 },
        "w1024-dpr1.25-s1.3": { v138Size: "165x40", kitSize: "165x40", v138Sha256: "35d2a98af0866adbd894f439788cc3cf1d660445234efdcb181228d9e09757e7", kitSha256: "2f09ee99c2118f9834fbc961b7c8ffb7447d07b5c99f7c88de34a5c32a78eb4c", changed: 384, maxChannelDelta: 17 },
        "w1024-dpr1.5-s0.8": { v138Size: "153x48", kitSize: "153x48", v138Sha256: "dc8eab32be3fdedad5118daede0da77f15c408fd353c2fb3e9c3b236725054c6", kitSha256: "ce3c52d606213c179a5183bcb35664e1a2300a3748140e3cf99890c566c582ab", changed: 374, maxChannelDelta: 17 },
        "w1024-dpr1.5-s1.15": { v138Size: "183x48", kitSize: "183x48", v138Sha256: "18219dc949c0662b7508b10b7d64896d883377de5bbd1f493596f1104ad1278d", kitSha256: "abe25cbdb40534f5403ff7c56785b09a2d4875d45a32cbd3ffe9399abf79cbfa", changed: 434, maxChannelDelta: 17 },
        "w1024-dpr1.5-s1.3": { v138Size: "198x48", kitSize: "198x48", v138Sha256: "355cf06bb0fe33c3191d8bda86dd0e31f9a50b6f4938b0d8613462ad51cf2b23", kitSha256: "63a0dcef9804730026c0fe83d2a8a6c005cac67cc110974184989ddc7c6a4043", changed: 432, maxChannelDelta: 15 },
        "w1280-dpr1.25-s0.8": { v138Size: "128x40", kitSize: "128x40", v138Sha256: "dcd4f0facc95485ca012914354595fc06e920667b65ca5fbe380e49cec406a61", kitSha256: "d275b5c885f60591596fe221c8f110c49d54d88892d1c2afd11c6255a5f4f048", changed: 310, maxChannelDelta: 12 },
        "w1280-dpr1.25-s1": { v138Size: "140x40", kitSize: "140x40", v138Sha256: "ee63da622319189f5c9adcfe04a060e323b7b6899ab43f0aed797801a508e8fd", kitSha256: "469076eb9335fc910ebfd0223cb050bdce435269ca98afb525e3d7ae3c31f237", changed: 210, maxChannelDelta: 17 },
        "w1280-dpr1.25-s1.15": { v138Size: "153x40", kitSize: "153x40", v138Sha256: "b152a8395e51c6184ccd8cce31a77102f54d77550be4418bed7a749493aaeff4", kitSha256: "98c9681ccf69ced09d886d8c6dadd12a958e73568f51abf74214529590b71f70", changed: 363, maxChannelDelta: 15 },
        "w1280-dpr1.25-s1.3": { v138Size: "165x40", kitSize: "165x40", v138Sha256: "2d2ad5fe40ebdb0a82e25ea1553e94e0a2e1760912287d0f8d10121d089de13f", kitSha256: "b5488c99ebe7bed7eb6f2cd0b138e26c2345d780b091cdb41113af38a6b099ac", changed: 208, maxChannelDelta: 15 },
        "w1280-dpr1.5-s0.8": { v138Size: "153x48", kitSize: "153x48", v138Sha256: "dc8eab32be3fdedad5118daede0da77f15c408fd353c2fb3e9c3b236725054c6", kitSha256: "ce3c52d606213c179a5183bcb35664e1a2300a3748140e3cf99890c566c582ab", changed: 374, maxChannelDelta: 17 },
        "w1280-dpr1.5-s1.15": { v138Size: "183x48", kitSize: "183x48", v138Sha256: "18219dc949c0662b7508b10b7d64896d883377de5bbd1f493596f1104ad1278d", kitSha256: "abe25cbdb40534f5403ff7c56785b09a2d4875d45a32cbd3ffe9399abf79cbfa", changed: 434, maxChannelDelta: 17 },
        "w1440-dpr1.25-s0.8": { v138Size: "128x40", kitSize: "128x40", v138Sha256: "dcd4f0facc95485ca012914354595fc06e920667b65ca5fbe380e49cec406a61", kitSha256: "d275b5c885f60591596fe221c8f110c49d54d88892d1c2afd11c6255a5f4f048", changed: 310, maxChannelDelta: 12 },
        "w1440-dpr1.25-s1": { v138Size: "140x40", kitSize: "140x40", v138Sha256: "ee63da622319189f5c9adcfe04a060e323b7b6899ab43f0aed797801a508e8fd", kitSha256: "469076eb9335fc910ebfd0223cb050bdce435269ca98afb525e3d7ae3c31f237", changed: 210, maxChannelDelta: 17 },
        "w1440-dpr1.25-s1.15": { v138Size: "153x40", kitSize: "153x40", v138Sha256: "b152a8395e51c6184ccd8cce31a77102f54d77550be4418bed7a749493aaeff4", kitSha256: "98c9681ccf69ced09d886d8c6dadd12a958e73568f51abf74214529590b71f70", changed: 363, maxChannelDelta: 15 },
        "w1440-dpr1.25-s1.3": { v138Size: "165x40", kitSize: "165x40", v138Sha256: "2d2ad5fe40ebdb0a82e25ea1553e94e0a2e1760912287d0f8d10121d089de13f", kitSha256: "b5488c99ebe7bed7eb6f2cd0b138e26c2345d780b091cdb41113af38a6b099ac", changed: 208, maxChannelDelta: 15 },
        "w1440-dpr1.5-s0.8": { v138Size: "153x48", kitSize: "153x48", v138Sha256: "dc8eab32be3fdedad5118daede0da77f15c408fd353c2fb3e9c3b236725054c6", kitSha256: "ce3c52d606213c179a5183bcb35664e1a2300a3748140e3cf99890c566c582ab", changed: 374, maxChannelDelta: 17 },
        "w1440-dpr1.5-s1.15": { v138Size: "183x48", kitSize: "183x48", v138Sha256: "18219dc949c0662b7508b10b7d64896d883377de5bbd1f493596f1104ad1278d", kitSha256: "abe25cbdb40534f5403ff7c56785b09a2d4875d45a32cbd3ffe9399abf79cbfa", changed: 434, maxChannelDelta: 17 },
        "w412-dpr1.25-s0.8": { v138Size: "128x40", kitSize: "128x40", v138Sha256: "4ea0eb03cebec9ea7fb0ca21bd0b14869276878d29fa4d8c4d3006f281bef307", kitSha256: "0429b46053be4a8aa3d9aee79f052cfca0730c4449294539791f7bdf775928ec", changed: 313, maxChannelDelta: 15 },
        "w412-dpr1.25-s1": { v138Size: "140x40", kitSize: "140x40", v138Sha256: "a42d0243809f4fa8dab043477a72a7da6454f34b7d174f54b6577cc546ce02ad", kitSha256: "87e20cd24eeec707a21b575638edc9fa64b15af98634c3cd353d415e95260e60", changed: 182, maxChannelDelta: 15 },
        "w412-dpr1.25-s1.15": { v138Size: "153x40", kitSize: "153x40", v138Sha256: "51ebf203eedd818058abd14387fe3c4d73624bac845c779bdc918b4e89a76945", kitSha256: "eace232ddc9040fddce44867b318ed6c54cd6619d4c176e1f27d1d38b306e9a5", changed: 363, maxChannelDelta: 15 },
        "w412-dpr1.25-s1.3": { v138Size: "165x40", kitSize: "165x40", v138Sha256: "585bcadd1596e61c2874bad89724bf29d63abbf93f8944cf0dd14fc3ffcf780e", kitSha256: "13ada9cb195050a4258f0df56cbfa1df63d3db7d0294df88a79a8e34d867c393", changed: 234, maxChannelDelta: 17 },
        "w412-dpr1.5-s0.8": { v138Size: "153x48", kitSize: "153x48", v138Sha256: "dc8eab32be3fdedad5118daede0da77f15c408fd353c2fb3e9c3b236725054c6", kitSha256: "ce3c52d606213c179a5183bcb35664e1a2300a3748140e3cf99890c566c582ab", changed: 374, maxChannelDelta: 17 },
        "w412-dpr1.5-s1.15": { v138Size: "183x48", kitSize: "183x48", v138Sha256: "18219dc949c0662b7508b10b7d64896d883377de5bbd1f493596f1104ad1278d", kitSha256: "abe25cbdb40534f5403ff7c56785b09a2d4875d45a32cbd3ffe9399abf79cbfa", changed: 434, maxChannelDelta: 17 },
        "w412-touch-dpr1.25-s0.8": { v138Size: "128x40", kitSize: "128x40", v138Sha256: "4ea0eb03cebec9ea7fb0ca21bd0b14869276878d29fa4d8c4d3006f281bef307", kitSha256: "0429b46053be4a8aa3d9aee79f052cfca0730c4449294539791f7bdf775928ec", changed: 313, maxChannelDelta: 15 },
        "w412-touch-dpr1.25-s1": { v138Size: "140x40", kitSize: "140x40", v138Sha256: "a42d0243809f4fa8dab043477a72a7da6454f34b7d174f54b6577cc546ce02ad", kitSha256: "87e20cd24eeec707a21b575638edc9fa64b15af98634c3cd353d415e95260e60", changed: 182, maxChannelDelta: 15 },
        "w412-touch-dpr1.25-s1.15": { v138Size: "153x40", kitSize: "153x40", v138Sha256: "51ebf203eedd818058abd14387fe3c4d73624bac845c779bdc918b4e89a76945", kitSha256: "eace232ddc9040fddce44867b318ed6c54cd6619d4c176e1f27d1d38b306e9a5", changed: 363, maxChannelDelta: 15 },
        "w412-touch-dpr1.25-s1.3": { v138Size: "165x40", kitSize: "165x40", v138Sha256: "0f059dc4772e64068df8eeec31479c8d1455f82fb111bccc9e5382fd0e3e566a", kitSha256: "09ba2da190e34f98decc8ce9c603563c48edafb27029ac4fc5143196b86f9fff", changed: 387, maxChannelDelta: 17 },
        "w412-touch-dpr1.5-s0.8": { v138Size: "153x48", kitSize: "153x48", v138Sha256: "dc8eab32be3fdedad5118daede0da77f15c408fd353c2fb3e9c3b236725054c6", kitSha256: "ce3c52d606213c179a5183bcb35664e1a2300a3748140e3cf99890c566c582ab", changed: 374, maxChannelDelta: 17 },
        "w412-touch-dpr1.5-s1.15": { v138Size: "183x48", kitSize: "183x48", v138Sha256: "18219dc949c0662b7508b10b7d64896d883377de5bbd1f493596f1104ad1278d", kitSha256: "abe25cbdb40534f5403ff7c56785b09a2d4875d45a32cbd3ffe9399abf79cbfa", changed: 434, maxChannelDelta: 17 },
        "w412-touch-dpr1.5-s1.3": { v138Size: "198x48", kitSize: "198x48", v138Sha256: "355cf06bb0fe33c3191d8bda86dd0e31f9a50b6f4938b0d8613462ad51cf2b23", kitSha256: "63a0dcef9804730026c0fe83d2a8a6c005cac67cc110974184989ddc7c6a4043", changed: 432, maxChannelDelta: 15 },
      },
    },
    // A110: at text scale 2 and fractional DPR the frame and divider rows rasterise differently (delta 20 to 118) with equal
    // values and rects; the frame is drawn on all four edges on both pages (measured). Permanent exact pins, past A26.2 and
    // D-076 by explicit exception for these named captures only; caps unchanged for everything else.
    {
      id: "a110-default-frame-divider-pixels",
      ruling: "A110: A107: kit group is a local scroll container (overflow-x:auto, j3w1 option A); frame and divider rows rasterise differently at fractional DPR",
      cause: "A107: kit group is a local scroll container (overflow-x:auto, j3w1 option A); frame and divider rows rasterise differently at fractional DPR",
      removalTrigger: "permanent",
      state: "default",
      pixels: {
        "w1024-dpr1.25-s2": { v138Size: "193x40", kitSize: "193x40", v138Sha256: "e5cf42a7d4a5943f9a26eaf31f68d66f033526e16dd27ac7e69bca3856490263", kitSha256: "fddaa227d047909bc8cd9e52952949d961f6b769611a15078c2cbd2545c2d47f", changed: 433, maxChannelDelta: 20 }, // maxChannelDelta 20
        "w1280-dpr1.25-s2": { v138Size: "193x40", kitSize: "193x40", v138Sha256: "b47dd35714b6c253f439c094cd53e71333c0dca2fa41cdd30e5e4ff5cfea658e", kitSha256: "fddaa227d047909bc8cd9e52952949d961f6b769611a15078c2cbd2545c2d47f", changed: 419, maxChannelDelta: 20 }, // maxChannelDelta 20
        "w1440-dpr1.25-s2": { v138Size: "193x40", kitSize: "193x40", v138Sha256: "e87a8c3fb9345ee337736e6398ba3579f772b455a17eea2a43ec1acfed806d80", kitSha256: "fddaa227d047909bc8cd9e52952949d961f6b769611a15078c2cbd2545c2d47f", changed: 420, maxChannelDelta: 20 }, // maxChannelDelta 20
        "w412-dpr1.25-s2": { v138Size: "193x40", kitSize: "193x40", v138Sha256: "ee3d6ca63b100dc5b1398cd3e543d1b95d8c3717e5e248f0cb45cb6699f9831c", kitSha256: "fddaa227d047909bc8cd9e52952949d961f6b769611a15078c2cbd2545c2d47f", changed: 416, maxChannelDelta: 20 }, // maxChannelDelta 20
        "w412-dpr1.5-s2": { v138Size: "231x48", kitSize: "231x48", v138Sha256: "48d2340532e276887c1cfaa32ce13046712b813b25a489e93b2599c2581e1bb7", kitSha256: "5cf9b06cce5f09506b508467d46668ea0e8ca03ea0585e625b6a27f5f74685dd", changed: 504, maxChannelDelta: 59 }, // maxChannelDelta 59
        "w412-touch-dpr1.25-s2": { v138Size: "193x40", kitSize: "193x40", v138Sha256: "7e545e22e46faef19b2cee410184a773b72a376121fcd606e20afc369415b1a7", kitSha256: "fddaa227d047909bc8cd9e52952949d961f6b769611a15078c2cbd2545c2d47f", changed: 419, maxChannelDelta: 20 }, // maxChannelDelta 20
        "w412-touch-dpr1.5-s2": { v138Size: "231x48", kitSize: "231x48", v138Sha256: "48d2340532e276887c1cfaa32ce13046712b813b25a489e93b2599c2581e1bb7", kitSha256: "5cf9b06cce5f09506b508467d46668ea0e8ca03ea0585e625b6a27f5f74685dd", changed: 504, maxChannelDelta: 59 }, // maxChannelDelta 59
      },
    },
    {
      id: "a110-disabled-frame-divider-pixels",
      ruling: "A110: A107: kit group is a local scroll container (overflow-x:auto, j3w1 option A); frame and divider rows rasterise differently at fractional DPR",
      cause: "A107: kit group is a local scroll container (overflow-x:auto, j3w1 option A); frame and divider rows rasterise differently at fractional DPR",
      removalTrigger: "permanent",
      state: "disabled",
      pixels: {
        "w1024-dpr1.25-s2": { v138Size: "193x40", kitSize: "193x40", v138Sha256: "442b277b075b62bd7458ce1144b0450f8a9f4e2472b249f4732c40f3a46c8fda", kitSha256: "6a6ad2f6b2f521b929b76e6220eb07203581d66da2571dd199a44a2b80bae726", changed: 392, maxChannelDelta: 26 }, // maxChannelDelta 26
        "w1280-dpr1.25-s2": { v138Size: "193x40", kitSize: "193x40", v138Sha256: "442b277b075b62bd7458ce1144b0450f8a9f4e2472b249f4732c40f3a46c8fda", kitSha256: "6a6ad2f6b2f521b929b76e6220eb07203581d66da2571dd199a44a2b80bae726", changed: 392, maxChannelDelta: 26 }, // maxChannelDelta 26
        "w1440-dpr1.25-s2": { v138Size: "193x40", kitSize: "193x40", v138Sha256: "442b277b075b62bd7458ce1144b0450f8a9f4e2472b249f4732c40f3a46c8fda", kitSha256: "6a6ad2f6b2f521b929b76e6220eb07203581d66da2571dd199a44a2b80bae726", changed: 392, maxChannelDelta: 26 }, // maxChannelDelta 26
        "w412-dpr1.25-s2": { v138Size: "193x40", kitSize: "193x40", v138Sha256: "fa9109c014da64fe28aea92ba7b86579a9074d5531623f94d3212c9b702f2765", kitSha256: "6a6ad2f6b2f521b929b76e6220eb07203581d66da2571dd199a44a2b80bae726", changed: 404, maxChannelDelta: 26 }, // maxChannelDelta 26
        "w412-dpr1.5-s2": { v138Size: "231x48", kitSize: "231x48", v138Sha256: "e30ccc53eb0a3b75ef47065f5e2e0df0706466f92d4fbf7a7c1ceb07e89e905f", kitSha256: "b25c072749fec4a5d51d10036204ccb31b0ff9e878abaf961a9fc8d75a0e758e", changed: 391, maxChannelDelta: 79 }, // maxChannelDelta 79
        "w412-touch-dpr1.25-s2": { v138Size: "193x40", kitSize: "193x40", v138Sha256: "88d0397b05228b5bcd0be761e94213fb0884d5ea3957b4cc0386b07e2d6ec3a5", kitSha256: "6a6ad2f6b2f521b929b76e6220eb07203581d66da2571dd199a44a2b80bae726", changed: 402, maxChannelDelta: 26 }, // maxChannelDelta 26
        "w412-touch-dpr1.5-s2": { v138Size: "231x48", kitSize: "231x48", v138Sha256: "4dcc1d4b409f52f47d76b28f1d50965db64525c30823dc6bfeb1696f7c8aae63", kitSha256: "b25c072749fec4a5d51d10036204ccb31b0ff9e878abaf961a9fc8d75a0e758e", changed: 390, maxChannelDelta: 79 }, // maxChannelDelta 79
      },
    },
    {
      id: "a110-busy-frame-divider-pixels",
      ruling: "A110: A107: kit group is a local scroll container (overflow-x:auto, j3w1 option A); frame and divider rows rasterise differently at fractional DPR; A87(3) spinner arc",
      cause: "A107: kit group is a local scroll container (overflow-x:auto, j3w1 option A); frame and divider rows rasterise differently at fractional DPR; A87(3) spinner arc",
      removalTrigger: "permanent",
      state: "busy",
      pixels: {
        "w1024-dpr1.25-s2": { v138Size: "193x40", kitSize: "193x40", v138Sha256: "b9a572f45c64d34e5d2ae9bb565a5d52ac49f59f10ba17703723865fcf0788c8", kitSha256: "74bfd4ad2b2bc5411756b3719e304eacbe4cd2e0dd558b573b6712b7c8381bcc", changed: 433, maxChannelDelta: 20 }, // maxChannelDelta 20
        "w1024-dpr1.5-s2": { v138Size: "231x48", kitSize: "231x48", v138Sha256: "4d2e6fee4bbad4171d9c32d7043fcd27ee32dec2da4bd75828f3c897cfdee9b5", kitSha256: "e2cde7b1abcac710f4a97f5563643e0ac9afcb149a0f8b45ee97c7606483ea90", changed: 167, maxChannelDelta: 118 }, // maxChannelDelta 118
        "w1280-dpr1.25-s2": { v138Size: "193x40", kitSize: "193x40", v138Sha256: "b9a572f45c64d34e5d2ae9bb565a5d52ac49f59f10ba17703723865fcf0788c8", kitSha256: "74bfd4ad2b2bc5411756b3719e304eacbe4cd2e0dd558b573b6712b7c8381bcc", changed: 433, maxChannelDelta: 20 }, // maxChannelDelta 20
        "w1280-dpr1.5-s2": { v138Size: "231x48", kitSize: "231x48", v138Sha256: "8920d53474445e24c033e830fc76e15282b32996416b2351dcb4d9abe4d74274", kitSha256: "e2cde7b1abcac710f4a97f5563643e0ac9afcb149a0f8b45ee97c7606483ea90", changed: 167, maxChannelDelta: 118 }, // maxChannelDelta 118
        "w1440-dpr1.25-s2": { v138Size: "193x40", kitSize: "193x40", v138Sha256: "b9a572f45c64d34e5d2ae9bb565a5d52ac49f59f10ba17703723865fcf0788c8", kitSha256: "74bfd4ad2b2bc5411756b3719e304eacbe4cd2e0dd558b573b6712b7c8381bcc", changed: 433, maxChannelDelta: 20 }, // maxChannelDelta 20
        "w1440-dpr1.5-s2": { v138Size: "231x48", kitSize: "231x48", v138Sha256: "c378b8d6ac8839f3bf01525a2ba81bbb6ef6ce1adf88098efd25def1332f1c5d", kitSha256: "e2cde7b1abcac710f4a97f5563643e0ac9afcb149a0f8b45ee97c7606483ea90", changed: 167, maxChannelDelta: 118 }, // maxChannelDelta 118
        "w412-dpr1.25-s2": { v138Size: "193x40", kitSize: "193x40", v138Sha256: "d3a6e20eb046fc60df62e8fa398030288b43228fb8455db3bc98e7261ae30dee", kitSha256: "74bfd4ad2b2bc5411756b3719e304eacbe4cd2e0dd558b573b6712b7c8381bcc", changed: 416, maxChannelDelta: 20 }, // maxChannelDelta 20
        "w412-dpr1.5-s2": { v138Size: "231x48", kitSize: "231x48", v138Sha256: "bc9b9480fbb4ad4b9f8dfbfa356de86bb04bb504cd4f8849162a535eb59438b9", kitSha256: "74dcd3a99426089c83c336969ed8feb3f115a27a38bb88fa33758356d0b8fa40", changed: 504, maxChannelDelta: 59 }, // maxChannelDelta 59
        "w412-touch-dpr1.25-s2": { v138Size: "193x40", kitSize: "193x40", v138Sha256: "3d42b52512992fdef9ec0785581075dfe9c347d42913bf5f3815a803ab2baae9", kitSha256: "74bfd4ad2b2bc5411756b3719e304eacbe4cd2e0dd558b573b6712b7c8381bcc", changed: 429, maxChannelDelta: 20 }, // maxChannelDelta 20
        "w412-touch-dpr1.5-s2": { v138Size: "231x48", kitSize: "231x48", v138Sha256: "bc9b9480fbb4ad4b9f8dfbfa356de86bb04bb504cd4f8849162a535eb59438b9", kitSha256: "74dcd3a99426089c83c336969ed8feb3f115a27a38bb88fa33758356d0b8fa40", changed: 504, maxChannelDelta: 59 }, // maxChannelDelta 59
      },
    },
    // A105(b), extended by A110 to the named toggles captures below: equal values and rects; v1.38 sits in the docs
    // scroller, which the tool shifts by the measured fractional offset recorded on each capture (hosted values.json).
    // Past A26.2 and D-076 by explicit exception for these named captures only.
    {
      id: "a105-toggles-container-offset-pixels",
      ruling: "A105: glyph raster phase of the overflowing grouped label at fractional DPR; container offset differs (A15)",
      cause: "A105: glyph raster phase of the overflowing grouped label at fractional DPR; container offset differs (A15)",
      removalTrigger: "permanent",
      state: "toggles",
      pixels: {
        "w1024-dpr1.25-s2": { v138Size: "228x40", kitSize: "228x40", v138Sha256: "4504dddeeb23d54678f7c7a90180cf92a9f974d7ee09b47ed587372448c147df", kitSha256: "3653b9c29846ffb29617b3cd20f11dd7d7ee99a33d6ae28a90034a5dbe9252a0", changed: 619, maxChannelDelta: 59 }, // measured docs-scroller shift dx 0, dy 1.640625 CSS px; maxChannelDelta 59
        "w1024-dpr1.5-s2": { v138Size: "273x48", kitSize: "273x48", v138Sha256: "f38388d81e7254c2d4fef1c0e172c6f49f37622c003a426c050553c78bcb8561", kitSha256: "2cab7d800976eac7b810838acef3ec96f8177d6ce17838849564a818756736b4", changed: 3085, maxChannelDelta: 233 }, // measured docs-scroller shift dx 0, dy 0.640625 CSS px; maxChannelDelta 233
        "w1280-dpr1.25-s2": { v138Size: "228x40", kitSize: "228x40", v138Sha256: "047067e7d7b5cd7ac71d01d5c9776be745f7b6cc9070dca58c5bc98dc68ea0dc", kitSha256: "dda6c7dc7eb00b5cda67ea9e99800d85bff19150c9feca9b4a2cbbce85bd2824", changed: 1287, maxChannelDelta: 228 }, // measured docs-scroller shift dx 2, dy 1.515625 CSS px; maxChannelDelta 228
        "w1280-dpr1.5-s2": { v138Size: "273x48", kitSize: "273x48", v138Sha256: "f38388d81e7254c2d4fef1c0e172c6f49f37622c003a426c050553c78bcb8561", kitSha256: "2cab7d800976eac7b810838acef3ec96f8177d6ce17838849564a818756736b4", changed: 3085, maxChannelDelta: 233 }, // measured docs-scroller shift dx 0, dy 0.515625 CSS px; maxChannelDelta 233
        "w1440-dpr1.25-s2": { v138Size: "228x40", kitSize: "228x40", v138Sha256: "047067e7d7b5cd7ac71d01d5c9776be745f7b6cc9070dca58c5bc98dc68ea0dc", kitSha256: "dda6c7dc7eb00b5cda67ea9e99800d85bff19150c9feca9b4a2cbbce85bd2824", changed: 1287, maxChannelDelta: 228 }, // measured docs-scroller shift dx 2, dy 1.515625 CSS px; maxChannelDelta 228
        "w1440-dpr1.5-s2": { v138Size: "273x48", kitSize: "273x48", v138Sha256: "f38388d81e7254c2d4fef1c0e172c6f49f37622c003a426c050553c78bcb8561", kitSha256: "2cab7d800976eac7b810838acef3ec96f8177d6ce17838849564a818756736b4", changed: 3085, maxChannelDelta: 233 }, // measured docs-scroller shift dx 0, dy 0.515625 CSS px; maxChannelDelta 233
        "w412-dpr1.25-s2": { v138Size: "228x40", kitSize: "228x40", v138Sha256: "0dac586f45eee715bba7c229cd772d47ad422fc1f896c2fa7823bf4ddee0114a", kitSha256: "24053b73ccab5d990b6cddf44651322fb36c91db5724b1421ee3a7257f107059", changed: 403, maxChannelDelta: 29 }, // measured docs-scroller shift dx 0, dy -1.296875 CSS px; maxChannelDelta 29
        "w412-dpr1.5-s2": { v138Size: "273x48", kitSize: "273x48", v138Sha256: "4369eba24c26c61f0ff07de627ab362509629df9db3bd5c49ee5295d4fd8ee36", kitSha256: "544d7cc3dff18760f047270e41b790f8918e9bf7c823d2529cca514a80c73018", changed: 227, maxChannelDelta: 66 }, // measured docs-scroller shift dx 0, dy 0.703125 CSS px; maxChannelDelta 66
        "w412-touch-dpr1.25-s2": { v138Size: "228x40", kitSize: "228x40", v138Sha256: "4504dddeeb23d54678f7c7a90180cf92a9f974d7ee09b47ed587372448c147df", kitSha256: "3653b9c29846ffb29617b3cd20f11dd7d7ee99a33d6ae28a90034a5dbe9252a0", changed: 619, maxChannelDelta: 59 }, // measured docs-scroller shift dx 0, dy 1.984375 CSS px; maxChannelDelta 59
        "w412-touch-dpr1.5-s2": { v138Size: "273x48", kitSize: "273x48", v138Sha256: "da407bf96de16458307111a61d633ed96d79daa1f9278fe8cf8436b17b4f437a", kitSha256: "2cab7d800976eac7b810838acef3ec96f8177d6ce17838849564a818756736b4", changed: 614, maxChannelDelta: 59 }, // measured docs-scroller shift dx 0, dy -0.015625 CSS px; maxChannelDelta 59
      },
    },
    // A106 item 5: the busy arc rasterises differently at DPR 2 (values and rects equal), plus five delta-1 glyph-edge pixels.
    {
      id: "a106-busy-arc-dpr2-pixels",
      ruling: "A87(3) spinner arc (11 px, delta 33) + A106 delta-1 label glyph edge (5 px)",
      cause: "A87(3) spinner arc (11 px, delta 33) + A106 delta-1 label glyph edge (5 px)",
      removalTrigger: "permanent",
      state: "busy",
      pixels: {
        "w412-touch-dpr2-s2": { v138Size: "308x64", kitSize: "308x64", v138Sha256: "04217af720a752be928ad367d5da04f4d2b0ae30c3e4bae94214101a55b09bea", kitSha256: "96219040851b4f6c2de5c995cc3d3c20c95ebfdfd606a42f9b24e3a98b5a14ed", changed: 16, maxChannelDelta: 33 },
      },
    },
  ],
};
