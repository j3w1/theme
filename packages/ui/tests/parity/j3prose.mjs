// J3Prose against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 7 draws Standard (68 ch) and Compact (cards) in the page's States card: two article specimens
// holding the same sentence, the second with the unscoped .held-compact rule (12 / 18 px, 6 px padding), which is
// the component's own compact look, not a docs-page simulation. The kit side copies the sentence into the default
// slot and the class into the compact prop (parity-prose.ts, P5 parityInputs ["v138Class", "cell", "usage"]). Both
// specimens fill their States card cell (.state-render, html:5825), which is page layout (A15): the fixture applies
// the cell's layout and its measured width for the viewport, so the prose fills a box of the same width on both sides.
// Standard (72/72) and Compact (72/72) pass with equal values, equal rects and 0 changed pixels across the full Job C
// matrix. Markdown (66/72 comparable; 6 at 412 scale 2 exceed the viewport and stay unpinned per A25.3(b) / A32.4;
// 1 capture w412-touch-dpr2-s0.8 varies in whole-pixel placement between runs and stays unpinned per A54)
// has equal computed values except the 2 CSS px root height from v1.38's .component-doc .source margin reset (A25.3(a) / A15).
const card = "#states .state-render";
const A25_3A_CAUSE = "v1.38's docs page resets .component-doc .source margin to 0 (html:5662), which is docs-page layout (A15); the kit keeps the component's 14 px 0 margin (html:409), so the Markdown root is 2 CSS px taller";
const kit = "#parity .j3-prose";

// A25.3(a,c): integer DPR 1 and 2 captures where every pixel above the fenced code block is 0 changed and every pixel
// below the fence is 0 changed after the exact +2 CSS px (+2 / +4 device px) margin shift.
const markdownCleanPixels = {
  "w1024-dpr1-s0.8": { v138Size: "440x398", kitSize: "440x400", changed: 7537, v138Sha256: "48dfdff0769038c0b2d80530386df20569e52a955e8ac431aa6c86cb80ba6d91", kitSha256: "c06252fb961b8c6dd9e3146e2246f7c9bac590e12bc4b39e3d2b2c0e2623ed65" },
  "w1024-dpr1-s1": { v138Size: "584x441", kitSize: "584x443", changed: 9998, v138Sha256: "6778e5027b8d678e432bde540fcdab24e027c55fa4499b1ee710fae4d0bf4286", kitSha256: "314c86d411c16b5d1b67b55c2dbe5e1eb1b9b01da658919981af7eb1ccbdc7dc" },
  "w1024-dpr2-s0.8": { v138Size: "880x796", kitSize: "880x800", changed: 27902, v138Sha256: "6352a488d628ada86bb43976495eab534993f2bd23f230659219adfc09704779", kitSha256: "cefd3e2c53f4c54d2877a7214aa01c84f57dbc75bfe24bdeb0c177651097826c" },
  "w1024-dpr2-s1": { v138Size: "1168x882", kitSize: "1168x886", changed: 37368, v138Sha256: "e0bc35a307ed3749c25cf12ca06c0b90325df5ed9549e3f17518599eea7aa09a", kitSha256: "31653cba992c98359b607b4c16c4a7675e4e95893981c14892d343861375d3d3" },
  "w1024-dpr2-s2": { v138Size: "1444x1478", kitSize: "1444x1482", changed: 58474, v138Sha256: "8718f90615f84ddf7bcd2788ee1195656e7b41a3595463608d21929bb0af927d", kitSha256: "fb221106a46b5717e8b1666cb84eaff0d7c8dd760390cddcff88a94defc99448" },
  "w1280-dpr1-s0.8": { v138Size: "440x398", kitSize: "440x400", changed: 7537, v138Sha256: "17897994e1267b8b7f1f3e2cfe41158693233c4ec541fc75f333632a6ef7920c", kitSha256: "9ea6c9715131262111625f558b2c8a88260b804bee952c80af39f61e462a1b31" },
  "w1280-dpr1-s1": { v138Size: "584x441", kitSize: "584x443", changed: 9998, v138Sha256: "fccff423208509a7a20c6a13b01be3c4f40710c303d449feb828666567ddbcc0", kitSha256: "64acc11e13ebd9282938e46ffdc2312ae76de259b2bba65d667104a2ab1c236a" },
  "w1280-dpr2-s1": { v138Size: "1168x882", kitSize: "1168x886", changed: 37368, v138Sha256: "e0bc35a307ed3749c25cf12ca06c0b90325df5ed9549e3f17518599eea7aa09a", kitSha256: "31653cba992c98359b607b4c16c4a7675e4e95893981c14892d343861375d3d3" },
  "w1280-dpr2-s2": { v138Size: "1484x1478", kitSize: "1484x1482", changed: 59434, v138Sha256: "08f02fb0461b86dd6674b4fb167562b41e7d64d369c2595402a8dfdf01e8f17a", kitSha256: "efc1ed73c57d682fbe51807ebebd10574ba13f4c8a756c517363e6a4b6063f49" },
  "w1440-dpr1-s0.8": { v138Size: "440x398", kitSize: "440x400", changed: 7537, v138Sha256: "17897994e1267b8b7f1f3e2cfe41158693233c4ec541fc75f333632a6ef7920c", kitSha256: "9ea6c9715131262111625f558b2c8a88260b804bee952c80af39f61e462a1b31" },
  "w1440-dpr1-s1": { v138Size: "584x441", kitSize: "584x443", changed: 9998, v138Sha256: "7293af3399863f2947b13c63ab7984b945f844ff2ffc84065cec9167ef49b3b5", kitSha256: "a8c10488b73ca339c74caaa2e386b2d681134a274787b61bf51d847311f7e1c1" },
  "w1440-dpr2-s1": { v138Size: "1168x882", kitSize: "1168x886", changed: 37368, v138Sha256: "e0bc35a307ed3749c25cf12ca06c0b90325df5ed9549e3f17518599eea7aa09a", kitSha256: "31653cba992c98359b607b4c16c4a7675e4e95893981c14892d343861375d3d3" },
  "w1440-dpr2-s2": { v138Size: "1484x1478", kitSize: "1484x1482", changed: 59434, v138Sha256: "08f02fb0461b86dd6674b4fb167562b41e7d64d369c2595402a8dfdf01e8f17a", kitSha256: "efc1ed73c57d682fbe51807ebebd10574ba13f4c8a756c517363e6a4b6063f49" },
  "w1600-dpr1-s0.8": { v138Size: "488x398", kitSize: "488x400", changed: 8113, v138Sha256: "5f4de71edce1056448b16275783c1b73f6963cb909bf4ef18f64a8777b5317a7", kitSha256: "c63ca9e3a0d81279d6db9a0aa0d09ccd3f12cfb2c93347fcf1f90304660d2006" },
  "w1600-dpr1-s1": { v138Size: "648x441", kitSize: "648x443", changed: 10766, v138Sha256: "210f004cad924cf0de4c634cae1449c54ab1d75de9beeb42ddd34c86b5727707", kitSha256: "4f547f3fb57b9db5387d99bade423e0dfc14e00181f2114c591f3916042805aa" },
  "w1600-dpr2-s1": { v138Size: "1296x882", kitSize: "1296x886", changed: 40440, v138Sha256: "0b7991af4ef36ad81a68620df3d6694e5e566bf6b49a7111d878702b8bbaacf4", kitSha256: "ad55ace53e917ad355273e6f1f323110f07718fe7aaa9e5ca66fc216c2eb2625" },
  "w1600-dpr2-s2": { v138Size: "1484x1478", kitSize: "1484x1482", changed: 59434, v138Sha256: "08f02fb0461b86dd6674b4fb167562b41e7d64d369c2595402a8dfdf01e8f17a", kitSha256: "efc1ed73c57d682fbe51807ebebd10574ba13f4c8a756c517363e6a4b6063f49" },
  "w412-dpr1-s0.8": { v138Size: "374x398", kitSize: "374x400", changed: 6745, v138Sha256: "4cf592ed54391344fac911c931a6fc84ee96d562a82012d06fc2988823296332", kitSha256: "d6b73a51a467b608484f53dbe7dbd755e26b535c496eed53cba78496e0715cd1" },
  "w412-dpr1-s1": { v138Size: "374x462", kitSize: "374x464", changed: 7478, v138Sha256: "05f5939d0638d63a60ca5a0329437ab42347de7c59064ee9fb4c35cf11354e70", kitSha256: "5930c10aeeccaf034220f8ac16e06640468fad13c582b8f0106a58a445c9daad" },
  "w412-dpr2-s0.8": { v138Size: "748x796", kitSize: "748x800", changed: 24734, v138Sha256: "c95d81ea3b646107040f6707bd0cfdb2d23b1189f683f3010fb8adbac95f2165", kitSha256: "9776f91382481d05480e05710695e6812bc178c9f3e7077abf53f1afada24426" },
  "w412-dpr2-s1": { v138Size: "748x924", kitSize: "748x928", changed: 27288, v138Sha256: "f510cc5169f173b05dadac89f6e7cf3e2a974ce0e9713fd5bc9cbb93919d18e7", kitSha256: "e49b252c6a5b29f694969cb0f3f8452d0693a14de4d5de97c7e592b3c7499a5c" },
  "w412-touch-dpr1-s0.8": { v138Size: "370x398", kitSize: "370x400", changed: 6697, v138Sha256: "d0e18a6cdad777f5db294d9f7641157725f784072644b45ceb56acb5d20e2d8b", kitSha256: "cfa9a4a859d1ac0dae989649cf5c2d6b706fd5866dcc4107f187810bf2e10795" },
  "w412-touch-dpr1-s1": { v138Size: "370x462", kitSize: "370x464", changed: 7430, v138Sha256: "d9be3c67e71925424248c139958170fad6b10ae57098b8fa04ad3e1d08c84fec", kitSha256: "15a42e3f7ffb1465bf50da528a6407532b9e70d78f69fb486e92a3a352cebca9" },
  "w412-touch-dpr2-s1": { v138Size: "740x924", kitSize: "740x928", changed: 27096, v138Sha256: "405965d616ada47f7694cac95b70072a24ca6563d22767137a923b6b0a4b8956", kitSha256: "c049208d48e6b47357223fd2b1010cac3aa5efd004900f8b43726cf9595103ba" },
};

// A25.3(a,c) + A26.2 / A32.3: integer DPR 1 scale 2 and DPR 2 scale 0.8 captures whose only difference outside the
// fenced code block and +2 CSS px shift is 1-level (max channel delta 1) link-underline linear-gradient antialiasing
// above the fence (241-302 px at y=148 for DPR 1 s2; 49-137 px at y=114 for DPR 2 s0.8; 0 px below after shift).
const markdownAntialiasPixels = {
  "w1024-dpr1-s2": { v138Size: "722x739", kitSize: "722x741", changed: 16274, v138Sha256: "1aaa3af27ca212ebec23dcedb4e7824b18a337cfd9abdd5d1a9a962c245c64c7", kitSha256: "30b78aa1aa0e8fb8648637e06c65280cd757311d340ee6d11527b39ebb82a226" },
  "w1280-dpr1-s2": { v138Size: "742x739", kitSize: "742x741", changed: 16574, v138Sha256: "d14a621c4015aaa616752d2b46d87daae1fae6c887b913b8945c0035ca518cfb", kitSha256: "164cd97cf8ed9ed8ac1011194a2826a0a8e5f28e227fe643be402287d3c2be62" },
  "w1280-dpr2-s0.8": { v138Size: "880x796", kitSize: "880x800", changed: 27960, v138Sha256: "c706e40cb4d609b7967ffc091ccf42b75b14dee370bf3f2f45b0f65f6a1c7ef7", kitSha256: "55409a54bc3fdfc79c0bb5c05955dda0d866ab3287dbbbeac28f8a5f2196603c" },
  "w1440-dpr1-s2": { v138Size: "742x739", kitSize: "742x741", changed: 16574, v138Sha256: "d9c274d8c0cd253e2cad09fd064926518ecd2590c4f7320c11b2eb922216cd25", kitSha256: "164cd97cf8ed9ed8ac1011194a2826a0a8e5f28e227fe643be402287d3c2be62" },
  "w1440-dpr2-s0.8": { v138Size: "880x796", kitSize: "880x800", changed: 27951, v138Sha256: "3edb8d69d94caba1f3f89e1d1395daebb58e768b83d109dd5fb014c1322db284", kitSha256: "0cd20ef4d3c0c8dfa66c74f5084ff36973b9ef2492316084981d567913072681" },
  "w1600-dpr1-s2": { v138Size: "742x739", kitSize: "742x741", changed: 16575, v138Sha256: "ad701e57e6c74fb6a9fdccca7b12cd7bb45393dc0401e1ae49a340ca650d9c78", kitSha256: "164cd97cf8ed9ed8ac1011194a2826a0a8e5f28e227fe643be402287d3c2be62" },
  "w1600-dpr2-s0.8": { v138Size: "976x796", kitSize: "976x800", changed: 30343, v138Sha256: "20057cb108a2c1bb4d481ea632924a11b3b84c4b906b3b5015ed4206f1787a3f", kitSha256: "5b8b43bf00d8183c8f5d1c6af27eea388427b7b5788030f8f0478c4c50700960" },
};

// A54: w412-touch-dpr2-s0.8 (A32.5 approved 6 px list-disc edge) is NOT sha-pinned because its whole-pixel placement
// on div.usage-spec varies between runs (whole=true vs whole=false, shifting both PNGs' SHAs while changed stays 24548).

// A25.3(a,c) + A29 / A32.1 / A32.3: DPR 1.5 captures where the kit scales H2 and code-bar title lines to 1 device px
// (scaleY(calc(1 / 1.5)) vs v1.38's unscaled 1.5 device px; a7a3be17); elsewhere 0 px or max channel delta 1 (link
// underline on s0.8 and 1 px on th+th::before below the +3 device px shift).
const markdownDpr15HairlinePixels = {
  "w1024-dpr1.5-s0.8": { v138Size: "660x597", kitSize: "660x600", changed: 19513, v138Sha256: "e0d02cf1594cd3787c44a315553c5b99a61e6f3a4238bec071b68d111088d65a", kitSha256: "6e5b4d66834c2c5c7a1a11d2199e7c4fa00b2c756d821e8e9ccf46196d16d41b" },
  "w1024-dpr1.5-s1": { v138Size: "876x662", kitSize: "876x665", changed: 25878, v138Sha256: "765b1d9303da2176986376e0898502fef4c69eae81f7eece0ce8541316c3ab56", kitSha256: "a23534a8d63fc7affab34b34085430d7e6cac9307f9c8316c785ce3013e961bc" },
  "w1024-dpr1.5-s2": { v138Size: "1083x1109", kitSize: "1083x1112", changed: 39303, v138Sha256: "8504b1ecaf05a46978cf71056154cdd6d6c29af511f1c2f1886b7f832285bf75", kitSha256: "996bc821ca818694a7d5656119ee90dca9303ab7b5d147e21a74547f91df4b0b" },
  "w1280-dpr1.5-s0.8": { v138Size: "660x597", kitSize: "660x600", changed: 19627, v138Sha256: "9ae9bef60547a84a844dfcc579771a9bfb5cd3840098052c3ef9ae141a937967", kitSha256: "464fb30a5d72e1f62181987e710823cb10d7383fe896d478082b6fd1beee663e" },
  "w1280-dpr1.5-s1": { v138Size: "876x662", kitSize: "876x665", changed: 25878, v138Sha256: "32c21147735fdc945d71eafd1719d254a8bbad3a9dfe6ea3e77838d974ae1e01", kitSha256: "a0f44ecb1ea5cdd9cc2d5a2acd7a3e5970fb134c2229204d73443ad109bf5d77" },
  "w1280-dpr1.5-s2": { v138Size: "1113x1109", kitSize: "1113x1112", changed: 39993, v138Sha256: "10c4cf6be1938a80ea59f21162d08c38ddc1e37da1990b8512259342243dd9c4", kitSha256: "f904d2685ed485f632d2e64d2147427957924ed8872ce457538d65b6d572f6ef" },
  "w1440-dpr1.5-s0.8": { v138Size: "660x597", kitSize: "660x600", changed: 19551, v138Sha256: "68f503c8eb1f117ba288d36504f1c862bc1d8f2fe7302b768056675ef23e4e2e", kitSha256: "0497e61ae3e3fa8ae3974ef8ac0f57dfddd2bf0b9ca0e83b0b64a924b74b8094" },
  "w1440-dpr1.5-s1": { v138Size: "876x662", kitSize: "876x665", changed: 25878, v138Sha256: "82e8c8aea87487849e2105efa4ead9b104010f330f79a723cdee2a3d830d2ae8", kitSha256: "d65525f3fe88e7807d362a2442c68e7f86a007f527dcfb03cb638eaf6705130f" },
  "w1440-dpr1.5-s2": { v138Size: "1113x1109", kitSize: "1113x1112", changed: 39993, v138Sha256: "0fccdbe1f1bc3bbde52157dedda2b227b42cb7989515061c367aa8e6eec78bab", kitSha256: "10bf7de8a91f3b559c6d9805f17aa9758142070a6d9be37f01f262fffc0171c2" },
  "w1600-dpr1.5-s0.8": { v138Size: "732x597", kitSize: "732x600", changed: 21196, v138Sha256: "3f2843d6fb731b94026dba2a70e172ee02dd2381ae9fa45939d1089990924062", kitSha256: "5a41f093fa22d45db7f22976613aa6fc6671f2c1fd08ea23849c9431c17da8e9" },
  "w1600-dpr1.5-s1": { v138Size: "972x662", kitSize: "972x665", changed: 28086, v138Sha256: "1ca39b777c5efa1590d37bd4814ea1096a642eec77fb6037ca860c328c40c4e1", kitSha256: "5c343b3aac8cdfa994155d523b2a72939846baf2b4231c49bf789c789f988cf2" },
  "w1600-dpr1.5-s2": { v138Size: "1113x1109", kitSize: "1113x1112", changed: 39993, v138Sha256: "0fccdbe1f1bc3bbde52157dedda2b227b42cb7989515061c367aa8e6eec78bab", kitSha256: "10bf7de8a91f3b559c6d9805f17aa9758142070a6d9be37f01f262fffc0171c2" },
  "w412-dpr1.5-s0.8": { v138Size: "561x597", kitSize: "561x600", changed: 17236, v138Sha256: "dbf14f4bef094fbdcc7f641487cff27c3b39409b71f54e2f6ed15e772ea0d332", kitSha256: "607d6c2932171c4db908da9d9e4690e4b9bb5023478ee3b1f9bc3c63f492fa3a" },
  "w412-dpr1.5-s1": { v138Size: "561x693", kitSize: "561x696", changed: 18691, v138Sha256: "410c6b3f19028b07592c1f854c1e9f546819ffdf642c867a63f8a3e73c47c83e", kitSha256: "083f37a4a1e41795b0f63d41cd6bacf8fcfaaf627a1a038a6e567b5a263d31f3" },
  "w412-touch-dpr1.5-s0.8": { v138Size: "555x597", kitSize: "555x600", changed: 17098, v138Sha256: "f3f3ff72619b1e9771056425cbc9cfdfac6b7b32b5f9f04156640fe25c7c02c9", kitSha256: "a4f552cd328324d59c1dd11ee29bc5c87db811bb18c249bd38b06aa97ee60b5e" },
  "w412-touch-dpr1.5-s1": { v138Size: "555x693", kitSize: "555x696", changed: 18553, v138Sha256: "d2a1256958c386649dc6d7a35698a4c9ac65c9924f8ebbf7917388cf7a4fe8c2", kitSha256: "3205caec1e45591b393ab69d26c541d7047839e56535b50b3e0fe52745f847b8" },
  "w412-touch-dpr1.5-s2": { v138Size: "555x1296", kitSize: "555x1299", changed: 27157, v138Sha256: "b0b437cbe138dbe3330c091fc28b09e339da1f889e90b9804556df51be2acc1d", kitSha256: "61b122464ff52048325974039b923b9e2d1ed529680e4df22d9512e425b3c8b2" },
};

// A25.3(a,c) + A29 / A32.1 / A32.2 / A32.3: DPR 1.25 captures combining A29 title-line 1-device-px scaling
// (scaleY(calc(1 / 1.25)) vs v1.38's 1.25 device px) with the A32.2 2.5-device-px fractional shift below the fence
// caused by A25.3(a)'s +2 CSS px margin (and max channel delta 1 link underline on desktop s2 above the fence).
const markdownDpr125ShiftPixels = {
  "w1024-dpr1.25-s0.8": { v138Size: "550x498", kitSize: "550x500", changed: 14838, v138Sha256: "f613bf0782504a47c18f35cde49b6305e4a38273141e0d7e6e783ab418198293", kitSha256: "ebb2add12aab3afc9154432e19c05c550726b8a8d2fc615c169b9b4e37c08257" },
  "w1024-dpr1.25-s1": { v138Size: "730x551", kitSize: "730x554", changed: 20164, v138Sha256: "76211cbb392847c4870783cc7794a8daeca35b5425396350dd280ad03653e0fa", kitSha256: "27401c1b3633ca27e9c712b40529de3c215347320ab4b38c3a4c7b27c22f848e" },
  "w1024-dpr1.25-s2": { v138Size: "903x924", kitSize: "903x926", changed: 30823, v138Sha256: "607e1e0549bd064fdd4aa60667baf1cdeff2dce31d50ea383154ff1bcbaf95cf", kitSha256: "d7ef8048ce8deb8ba205a3f40e8d62116a42d128e910edb80b352c9dbd27aa52" },
  "w1280-dpr1.25-s0.8": { v138Size: "550x498", kitSize: "550x500", changed: 14838, v138Sha256: "6d90ea2171ae983e9eb32647ee6aaa58d7cffda51a032f0491111825a4881857", kitSha256: "4f004f037463c1cbc3f37ddcbb888ce05b19f2df97899c69eedcfe62aebb2024" },
  "w1280-dpr1.25-s1": { v138Size: "730x551", kitSize: "730x554", changed: 20163, v138Sha256: "4bf09254d701e03d4718fd8696b0176ff0ede4e1bd46abe6b3a0141250ae0ccc", kitSha256: "7fc58d641a04143259f7ea38085dea7d87f180af7de2f9aa668f158533ad8a27" },
  "w1280-dpr1.25-s2": { v138Size: "928x924", kitSize: "928x926", changed: 31374, v138Sha256: "edca711313abdddfe93acaacada613dbec0756839b1b870e26286392cbdfcbdc", kitSha256: "6c1e4e3224ed4ff97056c321ed15102dd5ec32c3263123feff86309c12c38aa2" },
  "w1440-dpr1.25-s0.8": { v138Size: "550x498", kitSize: "550x500", changed: 14838, v138Sha256: "f9c346fa54d930d6168c9ee02abb93536403add43922dc24b756eaea093d478b", kitSha256: "d59894186b89c7b407f56284e6727dd337d5e9d448278bfe4f460392d9b04f7c" },
  "w1440-dpr1.25-s1": { v138Size: "730x551", kitSize: "730x554", changed: 20164, v138Sha256: "1adcec624708939074e2197472898fffbdf28ccc644f49ae26699df25740eca4", kitSha256: "8789f3a1e9107c85361efd3400fdf92f22653f938f4f9e9b037ea17fd84ec2e8" },
  "w1440-dpr1.25-s2": { v138Size: "928x924", kitSize: "928x926", changed: 31375, v138Sha256: "a4fc919ebae7dd26fb500b716abb99b448c7a82a06d3f544a82dd81eea88ea26", kitSha256: "5553d4e372ed94941e4f1bff2efd381bc9e3ecb0db717be4b565d5197c075ae2" },
  "w1600-dpr1.25-s0.8": { v138Size: "610x498", kitSize: "610x500", changed: 16098, v138Sha256: "07347a0fbb3cde4c8cdc8ea5796e478c058754270158ec6d87b4c6cd1c647c63", kitSha256: "c57a711cce9b2135900cbd23d043c64fb38fd1e4320fbe847ee190a12f5d19cd" },
  "w1600-dpr1.25-s1": { v138Size: "810x551", kitSize: "810x554", changed: 21924, v138Sha256: "3d2b7c462a386ab65acf6334e521b10e78c8fb46a40bfa18b0bdb7190580ea17", kitSha256: "1b363cf74d8ee835adb1c6f5830c89f3172f574ecdd021e27d9cb2541e37820b" },
  "w1600-dpr1.25-s2": { v138Size: "928x924", kitSize: "928x926", changed: 31376, v138Sha256: "daeaa28d2a2daaa403e4bd27f15cda756baf69661d9cc9b8d71f785499bc7d5d", kitSha256: "ac24d0edb5b2d19a1c51e34c5b655a7a3cb809201c5949969c02232d9721892a" },
  "w412-dpr1.25-s0.8": { v138Size: "468x498", kitSize: "468x500", changed: 13128, v138Sha256: "29059e51822261ba17b100620d0257ffb8d9c33bb084507c7832f94141457f35", kitSha256: "a1e18035ff2bc9f6875c66633207493f6b147ab4ad5d6f98462b9ce93018e682" },
  "w412-dpr1.25-s1": { v138Size: "468x578", kitSize: "468x580", changed: 14287, v138Sha256: "60c03d8b9ff2d84ac63781c0748a13cd67c0413c75bc782bfff0c70b3fdb263f", kitSha256: "f098043aea1d013f73238c2f39cbc63c4062465f8ff4cf9a964741264ac6a339" },
  "w412-touch-dpr1.25-s0.8": { v138Size: "463x498", kitSize: "463x500", changed: 12869, v138Sha256: "43d48dc243bf545c9a5d3f1adc8513e5849bd33a7db9db65a372787dfb59749f", kitSha256: "a358757b9e30f538c766a8d231cdada7c4a71e67ca823d0a98dd02db8b7a85f0" },
  "w412-touch-dpr1.25-s1": { v138Size: "463x578", kitSize: "463x580", changed: 14236, v138Sha256: "1971d3ef35e40a78d0836ebb39957f6cfe1f8327f11f31680b70f6ba12dc92cd", kitSha256: "c841d782baaa179cbee48338ae23a402b10178a002e2f6e322210c020c7fb086" },
  "w412-touch-dpr1.25-s2": { v138Size: "463x1080", kitSize: "463x1083", changed: 21728, v138Sha256: "8aadd20ca20fb2c3011488abb3154a11db2cb6b641bf05733b1bdb0d9c4a6bbf", kitSha256: "3ad6b67d3f43914d2859c69749264909baa0e35e956355c6c84e239e0c1413b0" },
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
  // A25.3(b) / A32.4. At 412px and scale 2 (w412-dpr{1,1.25,1.5,2}-s2, w412-touch-dpr{1,2}-s2) the tool
  // cannot tile a crop that runs below the viewport; those 6 captures are not comparable and stay unpinned.
  allow: [
    ...[
      [0.8, 390.46875, 392.46875],
      [1, 433.96875, 435.96875],
      [1, 454.765625, 456.765625],
      [2, 731.546875, 733.546875],
      [2, 856.328125, 858.328125],
    ].map(([scale, v138, kitHeight], i) => ({
      id: `a25-3a-markdown-root-height-${i + 1}`,
      ruling: "A25.3(a) / A15",
      cause: A25_3A_CAUSE,
      removalTrigger: "permanent",
      state: "markdown", part: "root", property: "height", scale, v138, kit: kitHeight,
    })),
    {
      id: "a25-3ac-markdown-clean-pixels",
      ruling: "A25.3(a,c)",
      cause: "J3Code's toolbar and syntax colours inside the fenced block are held until J3Code lands (A25.3(c)), and every row below the fence sits 2 CSS px lower from the docs page's .source margin reset (A25.3(a)); 0 changed pixels above the fence and 0 below it after the shift",
      removalTrigger: 296,
      state: "markdown", pixels: markdownCleanPixels,
    },
    {
      id: "a25-3ac-a26-2-markdown-antialias-pixels",
      ruling: "A25.3(a,c) + A26.2 / A32.3",
      cause: "The held J3Code fence (A25.3(c)) and the 2 CSS px .source margin shift (A25.3(a)), plus link-underline gradient antialiasing above the fence with max channel delta 1 (A26.2 / A32.3); 0 changed pixels below the fence after the shift",
      removalTrigger: 296,
      state: "markdown", pixels: markdownAntialiasPixels,
    },
    {
      id: "a25-3ac-a29-markdown-dpr1-5-pixels",
      ruling: "A25.3(a,c) + A29 / A32.1 / A32.3",
      cause: "The held J3Code fence (A25.3(c)) and the 2 CSS px .source margin shift (A25.3(a)), plus the A29 title-line hairline step at 1.5 dppx, where v1.38 draws 1 CSS px and the kit 1 device px (max channel delta 1 elsewhere)",
      removalTrigger: 296,
      state: "markdown", pixels: markdownDpr15HairlinePixels,
    },
    {
      id: "a25-3ac-a29-markdown-dpr1-25-pixels",
      ruling: "A25.3(a,c) + A29 / A32.1 / A32.2 / A32.3",
      cause: "The held J3Code fence (A25.3(c)) and the 2 CSS px .source margin shift (A25.3(a)), 2.5 device px below the fence at 1.25 dppx, plus the A29 title-line hairline step where v1.38 draws 1 CSS px and the kit 1 device px (max channel delta 1 elsewhere)",
      removalTrigger: 296,
      state: "markdown", pixels: markdownDpr125ShiftPixels,
    },
  ],
};
