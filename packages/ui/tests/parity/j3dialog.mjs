// J3Dialog against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 21 (Overlays > Dialogs): Standard (400 px) and Submitting (busy) in #states.
import { buildA87DialogButtonEntries } from "../helpers/a87-dialog-button-guard.mjs";

const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .open-sample > section.inline-dialog`;
const kit = "#parity-dialog";
const A50_PROSE_LH =
  "Analyst A15 + A25 + A50.1 + A53 + A73(1) + D-061: v1.38 section.inline-dialog and .dialog-content inherit line-height 1.6 from docs article.j3-prose (html:3113) while kit inherits J3Provider D-061 body line-height calc(1.384615rem * 0.8125) (18px at s1, 23.4px at s1.3); neither holds direct text (0 changed pixels)";
const A50_CAUSE =
  "Inline dialog root and content wrapper inherit J3Provider body line-height instead of v1.38 docs article .j3-prose 1.6 line-height; neither holds direct text (0 changed pixels).";
const A29_TITLE =
  "A29: at 1.25 and 1.5 dppx v1.38 draws header::after unscaled at 1 CSS px thick (1.25 or 1.5 device px of coverage), whereas the kit scales it to 1 device pixel of coverage (A29)";
const A29_CAUSE =
  "v1.38 draws an unscaled 1 CSS px header::after title line at 1.25/1.5 DPR where the kit draws a 1-device-pixel hairline (A29).";
const A87_1_RULING =
  "A87.1 (as A86.2): v1.38 restyles child buttons in dialog context (docs-site-v1.38.html:1310 header close 0 px border and --bright color; html:1314 footer Cancel --bright color and border); kit uses shipped J3Button unchanged until #450 adds documented tone hooks";
const A87_1_CLOSE_CAUSE =
  "Header close uses shipped tertiary J3Button (1 px transparent border, text color) instead of v1.38 dialog-context override (0 px none border, bright color; 0 changed pixels) until #450 lands.";
const A87_1_CANCEL_CAUSE =
  "Footer Cancel uses shipped secondary J3Button text color (rgb(233, 148, 153)) instead of v1.38 dialog-context override (rgb(255, 162, 167)) until #450 lands.";
const A87_2_RULING =
  "A87.2: v1.38 defect: modal content overflows its frame at high text scale (star 156, WCAG 1.4.4); kit constrains content to the frame and wraps titles without clipping, keeping close and footer buttons inside the frame and the body scrollable (verified in dialog-drawer.spec.mjs)";
const A87_2_CAUSE =
  "v1.38 modal content overflows its 300 px frame at text scale 2 (360 px desktop / 352 px at 412 px) while kit clamps content cleanly to 298 px and wraps the title without clipping (72 px header/title height, +32 px frame height; WCAG 1.4.4).";
const A67_A77_CLOSE_CAUSE =
  "Skia antialiasing of identical close-icon SVG glyph tips at DPR 2 (y=39..62, x=530..553; closeGlyph rects equal).";
const A32_5_SPINNER_CAUSE =
  "Skia round-mark antialiasing of identical 12 px circular busy spinner arc at DPR 2 (y=205..240, x=497..540; busyArc rects equal).";
const A87_1_A32_5_RULING =
  "A87.1 (as A86.2); A32.5: Cancel top border from v1.38 dialog-context footer override (y=191..195, x=312..439; #450) combined with DPR 2 busy spinner arc round-mark antialiasing (y=204..225, x=514..533; busyArc rects equal)";
const A87_1_A32_5_CAUSE =
  "Cancel top border difference in Submitting state (#450) combined with DPR 2 busy spinner arc antialiasing (busyArc rects equal).";

const LINE_HEIGHT_SCALES = [
  [0.8, "s0-8", "16.64px", "14.4px"],
  [1, "s1", "20.8px", "18px"],
  [1.15, "s1-15", "23.92px", "20.7px"],
  [1.3, "s1-3", "27.04px", "23.4px"],
  [2, "s2", "41.6px", "36px"],
];
const SIDES = ["top", "right", "bottom", "left"];

const A87_1_ENTRIES = buildA87DialogButtonEntries([
  ...SIDES.flatMap((side) => [
    { id: `a87-1-close-border-${side}-width`, ruling: A87_1_RULING, cause: A87_1_CLOSE_CAUSE, removalTrigger: 450, state: "*", part: "close", property: `border-${side}-width`, v138: "0px", kit: "1px" },
    { id: `a87-1-close-border-${side}-style`, ruling: A87_1_RULING, cause: A87_1_CLOSE_CAUSE, removalTrigger: 450, state: "*", part: "close", property: `border-${side}-style`, v138: "none", kit: "solid" },
    { id: `a87-1-close-border-${side}-color`, ruling: A87_1_RULING, cause: A87_1_CLOSE_CAUSE, removalTrigger: 450, state: "*", part: "close", property: `border-${side}-color`, v138: "rgb(255, 162, 167)", kit: "rgba(0, 0, 0, 0)" },
  ]),
  { id: "a87-1-close-color", ruling: A87_1_RULING, cause: A87_1_CLOSE_CAUSE, removalTrigger: 450, state: "*", part: "close", property: "color", v138: "rgb(255, 162, 167)", kit: "rgb(233, 148, 153)" },
  { id: "a87-1-standard-cancel-color", ruling: A87_1_RULING, cause: A87_1_CANCEL_CAUSE, removalTrigger: 450, state: "standard", part: "cancel", property: "color", v138: "rgb(255, 162, 167)", kit: "rgb(233, 148, 153)" },
  {
    id: "a87-1-standard-cancel-integer-dpr-pixels",
    ruling: A87_1_RULING,
    cause: A87_1_CANCEL_CAUSE,
    removalTrigger: 450,
    state: "standard",
    pixels: {
      "w1024-dpr1-s0.8": { v138Size: "308x136", kitSize: "308x136", changed: 114, v138Sha256: "e172f4ab9ab10e676f399c97a0d9e5481bbb956fd27cdf7289495c9ae9f08af3", kitSha256: "3ae84087a45f09248732945092cb48288e15ae020e61a83221f90a4aa7198614" },
      "w1024-dpr1-s1": { v138Size: "308x140", kitSize: "308x140", changed: 181, v138Sha256: "6fd866a18aabf1969fe25ab1cf2a172bb65b3d33cce0df520084c5954afc427b", kitSha256: "7215c94245061249d79b51a92656cfeb759b88aa6c081db11a12b6515cd99485" },
      "w1024-dpr1-s1.15": { v138Size: "308x142", kitSize: "308x142", changed: 222, v138Sha256: "41e68aad41024c880b8bc41d179bb204fade3f481b11ad49398a61fc3ed7577d", kitSha256: "e4b3ce6ebc7c3ba179bed3778e92294fa0c2b793fd4d8670cbc876f9cc06983c" },
      "w1024-dpr1-s1.3": { v138Size: "308x168", kitSize: "308x168", changed: 239, v138Sha256: "781bfaac9979a487e08f659cac4f4dcc1f589efa2fd4b65f183323f27ebbe4f4", kitSha256: "834cbcecbfa0f63cd125874f876a60631ae81d55fe3b6c70afb4e44ceb120c5a" },
      "w1024-dpr1-s2": { v138Size: "308x194", kitSize: "308x194", changed: 524, v138Sha256: "2db77bdb3a6ae8a2cecda5fc60df01ac23b94a6e692c5efa48a49d46770d705d", kitSha256: "1aa58768594385a5440d2910a3b87176b6c8a77b7064bdced21e48ba4874c5f2" },
      "w1024-dpr2-s0.8": { v138Size: "616x272", kitSize: "616x272", changed: 355, v138Sha256: "55d4713e887cf73fe74ed6eac896416508253367b92696aec980a358cf55b970", kitSha256: "6f909f81f8e61a473700b6d5036f7ff90f719a9cb65b19c661b8af4e80ed5955" },
      "w1024-dpr2-s1": { v138Size: "616x280", kitSize: "616x280", changed: 527, v138Sha256: "cd2831e5a7ad7d202001bd25bddd8caa0a291abd4051dcba98218ca738e161bd", kitSha256: "8681add3bdd92bfa0655eb1fb02a3cc49d2a3c47ad67be7ad9d8d20bf77e11ac" },
      "w1024-dpr2-s1.15": { v138Size: "616x284", kitSize: "616x284", changed: 663, v138Sha256: "a2fd79c30d5547b8386a5cb5d96092b2107b6c36fcde0c9efeb5bc689eac4412", kitSha256: "dea8b776a93d1d4fdedb37958c9f6b09dfdde069fce6fff532ac3b6ea1324a5b" },
      "w1024-dpr2-s1.3": { v138Size: "616x336", kitSize: "616x336", changed: 845, v138Sha256: "2a8dd383684adf89c9929b21baa51c46dccf96aff5a58f5bf32d96554a0105df", kitSha256: "a1f65b313875c9644222c0e83b6e6c5d7eb2d17501e0d809be0dd8aa25f94988" },
      "w1024-dpr2-s2": { v138Size: "616x388", kitSize: "616x388", changed: 1808, v138Sha256: "80a4391f40b64b814dbfdf210c64936730ae3ebcbe6b625c6a2dd6f9b110263b", kitSha256: "bf59aebeae862c89155bdc918742dae9ef3c0caacd704c4d5ccd61ee0cf53087" },
      "w1280-dpr1-s0.8": { v138Size: "308x136", kitSize: "308x136", changed: 114, v138Sha256: "e172f4ab9ab10e676f399c97a0d9e5481bbb956fd27cdf7289495c9ae9f08af3", kitSha256: "3ae84087a45f09248732945092cb48288e15ae020e61a83221f90a4aa7198614" },
      "w1280-dpr1-s1": { v138Size: "308x140", kitSize: "308x140", changed: 181, v138Sha256: "6fd866a18aabf1969fe25ab1cf2a172bb65b3d33cce0df520084c5954afc427b", kitSha256: "7215c94245061249d79b51a92656cfeb759b88aa6c081db11a12b6515cd99485" },
      "w1280-dpr1-s1.15": { v138Size: "308x142", kitSize: "308x142", changed: 222, v138Sha256: "41e68aad41024c880b8bc41d179bb204fade3f481b11ad49398a61fc3ed7577d", kitSha256: "e4b3ce6ebc7c3ba179bed3778e92294fa0c2b793fd4d8670cbc876f9cc06983c" },
      "w1280-dpr1-s1.3": { v138Size: "308x168", kitSize: "308x168", changed: 239, v138Sha256: "781bfaac9979a487e08f659cac4f4dcc1f589efa2fd4b65f183323f27ebbe4f4", kitSha256: "834cbcecbfa0f63cd125874f876a60631ae81d55fe3b6c70afb4e44ceb120c5a" },
      "w1280-dpr1-s2": { v138Size: "308x194", kitSize: "308x194", changed: 524, v138Sha256: "2db77bdb3a6ae8a2cecda5fc60df01ac23b94a6e692c5efa48a49d46770d705d", kitSha256: "1aa58768594385a5440d2910a3b87176b6c8a77b7064bdced21e48ba4874c5f2" },
      "w1280-dpr2-s0.8": { v138Size: "616x272", kitSize: "616x272", changed: 355, v138Sha256: "55d4713e887cf73fe74ed6eac896416508253367b92696aec980a358cf55b970", kitSha256: "6f909f81f8e61a473700b6d5036f7ff90f719a9cb65b19c661b8af4e80ed5955" },
      "w1280-dpr2-s1": { v138Size: "616x280", kitSize: "616x280", changed: 527, v138Sha256: "fe222db5a3e500fc5570ec2e1d9c050f43a89fff7dd6873fba387a238a5e4343", kitSha256: "6aa9f0556758b3ee26611528b4b3ff0f214372257eabe3eddefb17abccce4dca" },
      "w1280-dpr2-s1.15": { v138Size: "616x284", kitSize: "616x284", changed: 663, v138Sha256: "a2fd79c30d5547b8386a5cb5d96092b2107b6c36fcde0c9efeb5bc689eac4412", kitSha256: "dea8b776a93d1d4fdedb37958c9f6b09dfdde069fce6fff532ac3b6ea1324a5b" },
      "w1280-dpr2-s1.3": { v138Size: "616x336", kitSize: "616x336", changed: 845, v138Sha256: "2a8dd383684adf89c9929b21baa51c46dccf96aff5a58f5bf32d96554a0105df", kitSha256: "a1f65b313875c9644222c0e83b6e6c5d7eb2d17501e0d809be0dd8aa25f94988" },
      "w1280-dpr2-s2": { v138Size: "616x388", kitSize: "616x388", changed: 1808, v138Sha256: "80a4391f40b64b814dbfdf210c64936730ae3ebcbe6b625c6a2dd6f9b110263b", kitSha256: "bf59aebeae862c89155bdc918742dae9ef3c0caacd704c4d5ccd61ee0cf53087" },
      "w1440-dpr1-s0.8": { v138Size: "308x136", kitSize: "308x136", changed: 114, v138Sha256: "e172f4ab9ab10e676f399c97a0d9e5481bbb956fd27cdf7289495c9ae9f08af3", kitSha256: "3ae84087a45f09248732945092cb48288e15ae020e61a83221f90a4aa7198614" },
      "w1440-dpr1-s1": { v138Size: "308x140", kitSize: "308x140", changed: 181, v138Sha256: "6fd866a18aabf1969fe25ab1cf2a172bb65b3d33cce0df520084c5954afc427b", kitSha256: "7215c94245061249d79b51a92656cfeb759b88aa6c081db11a12b6515cd99485" },
      "w1440-dpr1-s1.15": { v138Size: "308x142", kitSize: "308x142", changed: 222, v138Sha256: "41e68aad41024c880b8bc41d179bb204fade3f481b11ad49398a61fc3ed7577d", kitSha256: "e4b3ce6ebc7c3ba179bed3778e92294fa0c2b793fd4d8670cbc876f9cc06983c" },
      "w1440-dpr1-s1.3": { v138Size: "308x168", kitSize: "308x168", changed: 239, v138Sha256: "781bfaac9979a487e08f659cac4f4dcc1f589efa2fd4b65f183323f27ebbe4f4", kitSha256: "834cbcecbfa0f63cd125874f876a60631ae81d55fe3b6c70afb4e44ceb120c5a" },
      "w1440-dpr1-s2": { v138Size: "308x194", kitSize: "308x194", changed: 524, v138Sha256: "2db77bdb3a6ae8a2cecda5fc60df01ac23b94a6e692c5efa48a49d46770d705d", kitSha256: "1aa58768594385a5440d2910a3b87176b6c8a77b7064bdced21e48ba4874c5f2" },
      "w1440-dpr2-s0.8": { v138Size: "616x272", kitSize: "616x272", changed: 355, v138Sha256: "55d4713e887cf73fe74ed6eac896416508253367b92696aec980a358cf55b970", kitSha256: "6f909f81f8e61a473700b6d5036f7ff90f719a9cb65b19c661b8af4e80ed5955" },
      "w1440-dpr2-s1": { v138Size: "616x280", kitSize: "616x280", changed: 527, v138Sha256: "fe222db5a3e500fc5570ec2e1d9c050f43a89fff7dd6873fba387a238a5e4343", kitSha256: "6aa9f0556758b3ee26611528b4b3ff0f214372257eabe3eddefb17abccce4dca" },
      "w1440-dpr2-s1.15": { v138Size: "616x284", kitSize: "616x284", changed: 663, v138Sha256: "a2fd79c30d5547b8386a5cb5d96092b2107b6c36fcde0c9efeb5bc689eac4412", kitSha256: "dea8b776a93d1d4fdedb37958c9f6b09dfdde069fce6fff532ac3b6ea1324a5b" },
      "w1440-dpr2-s1.3": { v138Size: "616x336", kitSize: "616x336", changed: 845, v138Sha256: "2a8dd383684adf89c9929b21baa51c46dccf96aff5a58f5bf32d96554a0105df", kitSha256: "a1f65b313875c9644222c0e83b6e6c5d7eb2d17501e0d809be0dd8aa25f94988" },
      "w1440-dpr2-s2": { v138Size: "616x388", kitSize: "616x388", changed: 1808, v138Sha256: "80a4391f40b64b814dbfdf210c64936730ae3ebcbe6b625c6a2dd6f9b110263b", kitSha256: "bf59aebeae862c89155bdc918742dae9ef3c0caacd704c4d5ccd61ee0cf53087" },
      "w412-dpr1-s0.8": { v138Size: "308x128", kitSize: "308x128", changed: 114, v138Sha256: "d79778bd58a9eb995715fe61d981910de0676f4cd4dbf5a4c93b06d845cdb43d", kitSha256: "eb90357e4ad4d315e5bb9b4e8d3857a4b45ddd04861780ba0f801248bcf60ebb" },
      "w412-dpr1-s1": { v138Size: "308x132", kitSize: "308x132", changed: 181, v138Sha256: "0b793c76a01fd71609cf55402253a677320450bce8b006aeabdae1f69db5921a", kitSha256: "1c76d4a0f5f2e9fa70c6a5787895e750bf03040f74d2464d3bc1fdcc5dadd268" },
      "w412-dpr1-s1.15": { v138Size: "308x134", kitSize: "308x134", changed: 222, v138Sha256: "7715e42ccd3157e961ec8845e9303fff5692bd1008ad2bc0b0f0a54cba036c68", kitSha256: "e3038ddc9a9fe32b09c47dab473e899fab244da0126554dcaa45f3ebd86db821" },
      "w412-dpr1-s1.3": { v138Size: "308x160", kitSize: "308x160", changed: 239, v138Sha256: "bbcb7db45c8509f5146fd3397cf82c09420dd3bde3ba3fd2d76f305e68bf15cd", kitSha256: "8c4f9c42d5e6e89dfef543859b22ed2ce2841014ca042ad84927d48e1e8eedd3" },
      "w412-dpr1-s2": { v138Size: "308x186", kitSize: "308x186", changed: 524, v138Sha256: "9be0917c389bcae7f8ec8f77ea92cfbda51ce380609b8c5e57b57ff0d5df1cb3", kitSha256: "a9a4ac48f4bec9da7d226e474fb76dcacd71cb5cd874f559378cef8141589150" },
      "w412-dpr2-s0.8": { v138Size: "616x256", kitSize: "616x256", changed: 355, v138Sha256: "f971bf2ba021987c7a507c0a9ee5ea6efe7dc04061f0513580c8353e040755da", kitSha256: "012e0516a8c37e30e059502ad911c11f015bfd90128de961f68d567d74e58841" },
      "w412-dpr2-s1": { v138Size: "616x264", kitSize: "616x264", changed: 527, v138Sha256: "78e42f7d3a2c9f87e1c978a000d1c369645864c9a421c9696d2cae918bf07c8c", kitSha256: "3194bdb2a9579ce6aa27e3ec09e37c40f0308474cf306de2abd2768bb5c88ffa" },
      "w412-dpr2-s1.15": { v138Size: "616x268", kitSize: "616x268", changed: 663, v138Sha256: "cd9395b27cfee13a9fb796acb931f82765b133fc9d51cfb53b2c656fb519fbae", kitSha256: "90ac4fc508cd9b5818266db5024e01ad8da6489f4b41dd1e33379718764dcb3c" },
      "w412-dpr2-s1.3": { v138Size: "616x320", kitSize: "616x320", changed: 845, v138Sha256: "eed656ea271974e0d03481c69bf6899dafbeac462a596b751bbb6d6f547b126b", kitSha256: "77ac0a483b8e2b05d432fc0d283bec900cdb43419408eec05f4e7da65b3e3ec0" },
      "w412-dpr2-s2": { v138Size: "616x372", kitSize: "616x372", changed: 1808, v138Sha256: "4b5f18ff73dbd60a5e4ebd14768ca339e696df483a8f1c501da83fb793fe571b", kitSha256: "ee270266c3490137836b1b464466cca9bb3983398166331028f75717386970f8" },
      "w412-touch-dpr1-s0.8": { v138Size: "308x128", kitSize: "308x128", changed: 114, v138Sha256: "9e8460cf749dee4e8a7624dbd2c6b54391d95896460f5307ce15d59bf2de65ca", kitSha256: "b88d8e3147a1e7ddebdf3a001b490a88e200b813ff37b01dbbe9b7046936e1f9" },
      "w412-touch-dpr1-s1": { v138Size: "308x132", kitSize: "308x132", changed: 181, v138Sha256: "44a3743f196bb2f5ede14c247f748c6f7d8b8e8d6ca6718cb6f6ebb5df9a2785", kitSha256: "3e81f084018e6f2fd94158075f0a3fe5d24c672907576c7db1ffe641b75e062d" },
      "w412-touch-dpr1-s1.15": { v138Size: "308x134", kitSize: "308x134", changed: 222, v138Sha256: "3f67e9bc02c4406b68d4d02347047a6f88d1086087481e812a5e2702f265c1e7", kitSha256: "7938854d33f3033c539ebaf262082d4c070235f77dee69e132da5d7c7f22134d" },
      "w412-touch-dpr1-s1.3": { v138Size: "308x160", kitSize: "308x160", changed: 239, v138Sha256: "1851446bd9460fe84bf3ef99af541b29bd0e64d1cb703b1ed3cc5d463ed16601", kitSha256: "27f51e68887ff94f1548d94fbd49e6617782b25b2627243bf8a0f438fcad6ae0" },
      "w412-touch-dpr1-s2": { v138Size: "308x190", kitSize: "308x190", changed: 524, v138Sha256: "6d9d987698978821fc6b682695e611c4cd8b108a0fcb76f2ac9961748389d79d", kitSha256: "ee91e1baf948a67c91ac71045b646a124043420e77be4daa7f4a1ac730bdda63" },
      "w412-touch-dpr2-s0.8": { v138Size: "616x256", kitSize: "616x256", changed: 355, v138Sha256: "4b5b739acb3ff07999ae1cfd383a35a9542ac5c5f3f52beae536cc34777decf3", kitSha256: "a882403e32925c7b0273d037ce6c02c717fd634d99e97a50e08977c924c1f33b" },
      "w412-touch-dpr2-s1": { v138Size: "616x264", kitSize: "616x264", changed: 527, v138Sha256: "9ee35e18efad6876a24e5b2c28104e3c91d6f7f7b90f6c18b497aa22bc3cae3a", kitSha256: "980c52d283a8f95d4e9c425d4c5879e0bfc0a20499b052e477c4c27d4f23db50" },
      "w412-touch-dpr2-s1.15": { v138Size: "616x268", kitSize: "616x268", changed: 663, v138Sha256: "84f743b9902d9a98ecd57a675539ab0a37c152acccad15b7d913ffcaea622b97", kitSha256: "55e8f23c59e887140d777792631123da6cf3cdade56ecfbf51b5971cf8f5cdf6" },
      "w412-touch-dpr2-s1.3": { v138Size: "616x320", kitSize: "616x320", changed: 845, v138Sha256: "551b3faa146b4ffcccb3768f7dd41b58d488492a1345c63e9fe37754a56662fe", kitSha256: "5a08bfc6031f02031a26d56fb218ad2890cb0d07c745fc654a3441ecadba0653" },
      "w412-touch-dpr2-s2": { v138Size: "616x380", kitSize: "616x380", changed: 1808, v138Sha256: "7894d9dadafa1f066fa1e3eb39ca2cc1004eef7e9e9197b85cb80cb1b1d093e7", kitSha256: "72e76141e81d356f72981e013f6918def8a7df72574bfdda6fa3d723586839f7" },
    },
  },
  {
    id: "a87-1-a29-standard-fractional-dpr-pixels",
    ruling: `A112; ${A87_1_RULING}; ${A29_TITLE} (35 pure A29 title line + #450 Cancel text captures verified via packages/ui/tests/parity/tools/region-mask-attribution.mjs with 0 unassigned pixels; temporary composite: re-cut when #450 or #451 lands, whichever comes first)`,
    cause: "Footer Cancel label color (#450) combined with unscaled v1.38 header::after title line at fractional DPR (A29; 0 unassigned pixels via region-mask attribution; re-cut when #450 or #451 lands, whichever comes first).",
    removalTrigger: 450,
    state: "standard",
    pixels: {
      "w1024-dpr1.25-s1": { v138Size: "385x175", kitSize: "385x175", changed: 565, v138Sha256: "e57212615e714432a5f425666e5e0dd3627359d365fd77a3bd9af4ea8fc5e682", kitSha256: "61d4a9781af36d6505e848f06e45fff9e00af7fdfc97d41d216be09a7b549ad7" },
      "w1024-dpr1.25-s1.15": { v138Size: "385x178", kitSize: "385x178", changed: 637, v138Sha256: "93e91ba8a018d8ae1468d82b014ab9c96e5451d38234261e0f7fb80e903ab0dd", kitSha256: "db8da8f976833ac44722c3c256a64fc08bca1acc868f3c0ee2707b68fbea4402" },
      "w1024-dpr1.25-s1.3": { v138Size: "385x210", kitSize: "385x210", changed: 726, v138Sha256: "56e30a64953784cf000f72d62b0dabaeb3cc3fcc94b7bd6e460b0e69ba1077e8", kitSha256: "8374c25ddeaf40e5bb0f306cdb2ba3de680a7f0a81be63a0b6d570ff2559866f" },
      "w1024-dpr1.25-s2": { v138Size: "385x243", kitSize: "385x243", changed: 1113, v138Sha256: "32bed66fdc255a4b7e4e8bc774874eeb1d45635e5b34efe8e72e30b2e9766487", kitSha256: "4ef5ca840804f1a99cdd37a6fb0679aead40cf0b36c18e82df1d0ec7abb556d0" },
      "w1024-dpr1.5-s1": { v138Size: "462x210", kitSize: "462x210", changed: 726, v138Sha256: "60784f9a88ecf0f9d5b2f4b6576e70d7de752317d61998f63629cf25854ce61e", kitSha256: "a93a96c1f520718834b418e2745cf1140fa6218801659f30be13b46473e468cc" },
      "w1024-dpr1.5-s1.15": { v138Size: "462x213", kitSize: "462x213", changed: 811, v138Sha256: "2fade7caf0cde8f0b606a9a61620f0027b6ca560aa6deb563ce2d7405b3bb80a", kitSha256: "79bddebf4ff3f0d9039dd7e85f0c557b7230bb2fdb83ed09fafd23366a905d12" },
      "w1024-dpr1.5-s1.3": { v138Size: "462x252", kitSize: "462x252", changed: 908, v138Sha256: "3b005fbd07882899197fa8b16dbcb84a222b0b7a62919709f87ccc16a6c4a8c7", kitSha256: "e64760126b8212d594590f3dde2e7f26863fb4574ca4f29d5993c2c206b20923" },
      "w1280-dpr1.25-s1": { v138Size: "385x175", kitSize: "385x175", changed: 565, v138Sha256: "e57212615e714432a5f425666e5e0dd3627359d365fd77a3bd9af4ea8fc5e682", kitSha256: "61d4a9781af36d6505e848f06e45fff9e00af7fdfc97d41d216be09a7b549ad7" },
      "w1280-dpr1.25-s1.15": { v138Size: "385x178", kitSize: "385x178", changed: 637, v138Sha256: "93e91ba8a018d8ae1468d82b014ab9c96e5451d38234261e0f7fb80e903ab0dd", kitSha256: "db8da8f976833ac44722c3c256a64fc08bca1acc868f3c0ee2707b68fbea4402" },
      "w1280-dpr1.25-s1.3": { v138Size: "385x210", kitSize: "385x210", changed: 726, v138Sha256: "56e30a64953784cf000f72d62b0dabaeb3cc3fcc94b7bd6e460b0e69ba1077e8", kitSha256: "8374c25ddeaf40e5bb0f306cdb2ba3de680a7f0a81be63a0b6d570ff2559866f" },
      "w1280-dpr1.25-s2": { v138Size: "385x243", kitSize: "385x243", changed: 1113, v138Sha256: "32bed66fdc255a4b7e4e8bc774874eeb1d45635e5b34efe8e72e30b2e9766487", kitSha256: "4ef5ca840804f1a99cdd37a6fb0679aead40cf0b36c18e82df1d0ec7abb556d0" },
      "w1280-dpr1.5-s1": { v138Size: "462x210", kitSize: "462x210", changed: 726, v138Sha256: "60784f9a88ecf0f9d5b2f4b6576e70d7de752317d61998f63629cf25854ce61e", kitSha256: "a93a96c1f520718834b418e2745cf1140fa6218801659f30be13b46473e468cc" },
      "w1280-dpr1.5-s1.15": { v138Size: "462x213", kitSize: "462x213", changed: 811, v138Sha256: "00f93847ff9e5aa2e29b3caf153fbd59deecea0752cc256abc376938b31cfcfe", kitSha256: "81c46166cb7291df5ecf968d6a2973c61c2f2b8c99957de2726ec87dbfc099cd" },
      "w1280-dpr1.5-s1.3": { v138Size: "462x252", kitSize: "462x252", changed: 908, v138Sha256: "3b005fbd07882899197fa8b16dbcb84a222b0b7a62919709f87ccc16a6c4a8c7", kitSha256: "e64760126b8212d594590f3dde2e7f26863fb4574ca4f29d5993c2c206b20923" },
      "w1440-dpr1.25-s1": { v138Size: "385x175", kitSize: "385x175", changed: 565, v138Sha256: "e57212615e714432a5f425666e5e0dd3627359d365fd77a3bd9af4ea8fc5e682", kitSha256: "61d4a9781af36d6505e848f06e45fff9e00af7fdfc97d41d216be09a7b549ad7" },
      "w1440-dpr1.25-s1.15": { v138Size: "385x178", kitSize: "385x178", changed: 637, v138Sha256: "93e91ba8a018d8ae1468d82b014ab9c96e5451d38234261e0f7fb80e903ab0dd", kitSha256: "db8da8f976833ac44722c3c256a64fc08bca1acc868f3c0ee2707b68fbea4402" },
      "w1440-dpr1.25-s1.3": { v138Size: "385x210", kitSize: "385x210", changed: 726, v138Sha256: "56e30a64953784cf000f72d62b0dabaeb3cc3fcc94b7bd6e460b0e69ba1077e8", kitSha256: "8374c25ddeaf40e5bb0f306cdb2ba3de680a7f0a81be63a0b6d570ff2559866f" },
      "w1440-dpr1.25-s2": { v138Size: "385x243", kitSize: "385x243", changed: 1113, v138Sha256: "32bed66fdc255a4b7e4e8bc774874eeb1d45635e5b34efe8e72e30b2e9766487", kitSha256: "4ef5ca840804f1a99cdd37a6fb0679aead40cf0b36c18e82df1d0ec7abb556d0" },
      "w1440-dpr1.5-s1": { v138Size: "462x210", kitSize: "462x210", changed: 726, v138Sha256: "60784f9a88ecf0f9d5b2f4b6576e70d7de752317d61998f63629cf25854ce61e", kitSha256: "a93a96c1f520718834b418e2745cf1140fa6218801659f30be13b46473e468cc" },
      "w1440-dpr1.5-s1.15": { v138Size: "462x213", kitSize: "462x213", changed: 811, v138Sha256: "00f93847ff9e5aa2e29b3caf153fbd59deecea0752cc256abc376938b31cfcfe", kitSha256: "81c46166cb7291df5ecf968d6a2973c61c2f2b8c99957de2726ec87dbfc099cd" },
      "w1440-dpr1.5-s1.3": { v138Size: "462x252", kitSize: "462x252", changed: 908, v138Sha256: "3b005fbd07882899197fa8b16dbcb84a222b0b7a62919709f87ccc16a6c4a8c7", kitSha256: "e64760126b8212d594590f3dde2e7f26863fb4574ca4f29d5993c2c206b20923" },
      "w412-dpr1.25-s1": { v138Size: "385x165", kitSize: "385x165", changed: 575, v138Sha256: "96fc0f47ba5c5a29557f506458e3d0050cf90c1702c84974b15cb6b850ad2173", kitSha256: "e68de8cc1d11e4e51cf58a16812732e1e409787a95a5a9d56ca43a8c6848ac63" },
      "w412-dpr1.25-s1.15": { v138Size: "385x168", kitSize: "385x168", changed: 647, v138Sha256: "e5dc79136a5169135261f29f059877678658b590897b614d7a3c42da14c7b6e0", kitSha256: "0c2ed07d025158d167463643db21f3363183c4f6c345efe84872c876fda714a2" },
      "w412-dpr1.25-s1.3": { v138Size: "385x200", kitSize: "385x200", changed: 736, v138Sha256: "9183ca43b297f38b2185e81c71a115803ec3734e66b6d23c3fc1ebc8c2370fba", kitSha256: "ac2044460387a1b99051ea90b93b14bff91bfcacaa9d8183a2449d975194bfa0" },
      "w412-dpr1.25-s2": { v138Size: "385x233", kitSize: "385x233", changed: 1123, v138Sha256: "66fc359eef562dcc599e276dfa9314a2374a119845854556096ca2d953760e0b", kitSha256: "8e44afb528918b6bea175055f23e8d306b0ebbf3457fea493f20acfe9ab88cd7" },
      "w412-dpr1.5-s1": { v138Size: "462x198", kitSize: "462x198", changed: 738, v138Sha256: "f40be9fb3bbd873dfafcf7ea77fc6d21ff4d83d6ae5875cce4e219e8cd920575", kitSha256: "c331f6be12b0ab0977ba2aa4c2a6263bd895a1eef1c0a3a13552020bfe1fa08f" },
      "w412-dpr1.5-s1.15": { v138Size: "462x201", kitSize: "462x201", changed: 823, v138Sha256: "a16026cc809ee1ea63cf701f6c0f5ec20cb96bf3b0dd8f657fd7bf084de67842", kitSha256: "3eb013bbfd25a6cefd6c21f2b2bd6aa46fe2d635f8c4680031633d8d328e644d" },
      "w412-dpr1.5-s1.3": { v138Size: "462x240", kitSize: "462x240", changed: 920, v138Sha256: "9ac2c4ae4110843782ed8de2e549f9f2cf20ce3bc3da2d716e46888f3833d2e8", kitSha256: "2a6ddadbacbaadf88cfa08229cc68b5b004a27957622377c5de3cb4e2bb6aed7" },
      "w412-dpr1.5-s2": { v138Size: "462x279", kitSize: "462x279", changed: 1446, v138Sha256: "d02f4b1e45ab7d63c40d412842a9e78b8eea8d6acc222e723c96a8abf8537145", kitSha256: "0fa4321ae34318cba3a49b1eca904db5cfac6350f3363d7b9e66152e3bc3995e" },
      "w412-touch-dpr1.25-s1": { v138Size: "385x165", kitSize: "385x165", changed: 575, v138Sha256: "d63e183e134f9021cf1431857a5a03c0ff680dcc7abffeb4200aff5d87e29b46", kitSha256: "967ef99ed69c5a65e0ca6236d3c0c5ea4c8c939e98749cbc21bf3374515546ac" },
      "w412-touch-dpr1.25-s1.15": { v138Size: "385x168", kitSize: "385x168", changed: 647, v138Sha256: "1b5d0d04804abf8fb499c9b26fe8e6cf90637460e8181833172c84df68513822", kitSha256: "7b712c7e586d1927fdb623a0c1a74adf84ca1eeccb9a1bb35d4119b7b387c05c" },
      "w412-touch-dpr1.25-s1.3": { v138Size: "385x200", kitSize: "385x200", changed: 736, v138Sha256: "1d1cc2173f5821bea6cb9a7409c06e47168ba605bad3a205696e1235bb8d6036", kitSha256: "053cdc9724e656eb6297e0f4a5931fe475b33e0de37702e844a1c4de4eb300fe" },
      "w412-touch-dpr1.5-s1": { v138Size: "462x198", kitSize: "462x198", changed: 738, v138Sha256: "82a10ff546a604b5d8c527c5ca95118f84f46b021862a9d4d563b58181c7c92f", kitSha256: "d9107dbbf16b8920e8ee315042ebf1e11ef5984dca3aaf6dd715bbe313cf6e83" },
      "w412-touch-dpr1.5-s1.15": { v138Size: "462x201", kitSize: "462x201", changed: 823, v138Sha256: "b73db5b89dcbddfd95d521e8a9aea7042c3b18274836a9cb1706de57b0cd07d0", kitSha256: "cd9ef4c30957f17e84eb638af6b82bc0d7a44e66fe5aa0b55ff0604a66060f09" },
      "w412-touch-dpr1.5-s1.3": { v138Size: "462x240", kitSize: "462x240", changed: 920, v138Sha256: "20b5d471cd98fd50043636df90f0afb12a2371a1acbbb991db90044088b82bd8", kitSha256: "9b37ca8bab12519ae201510c406d52c1bff1bfb7ec94c72e66bbf608b4dec627" },
    },
  },
  {
    id: "a87-1-a32-5-submitting-w412-dpr2-s1-pixels",
    ruling: `${A87_1_A32_5_RULING} (w412-dpr2-s1: 300 px, measured maxChannelDelta 35)`,
    cause: `${A87_1_A32_5_CAUSE} (w412-dpr2-s1: measured maxChannelDelta 35).`,
    removalTrigger: 450,
    state: "submitting",
    pixels: {
      "w412-dpr2-s1": { v138Size: "616x264", kitSize: "616x264", changed: 300, v138Sha256: "819bf403dbf8a7cfce6548fafe75f42d54a16536b5ecf0397c49a40cc1b876d4", kitSha256: "f47b5460bc08305bcb5468e7c6cbf1a2c1152cb3b03c5c5e239532f711a3657e" },
    },
  },
  {
    id: "a87-1-a32-5-submitting-w412-touch-dpr2-s1-pixels",
    ruling: `${A87_1_A32_5_RULING} (w412-touch-dpr2-s1: 279 px, measured maxChannelDelta 36)`,
    cause: `${A87_1_A32_5_CAUSE} (w412-touch-dpr2-s1: measured maxChannelDelta 36).`,
    removalTrigger: 450,
    state: "submitting",
    pixels: {
      "w412-touch-dpr2-s1": { v138Size: "616x264", kitSize: "616x264", changed: 279, v138Sha256: "2464735f07ce04a829cb94e8d2943c43f4f7f5635ec83a8a34f44ef3906289a7", kitSha256: "001d35184314a2fb0aef10d181b22cc238d9b47c74f2906106db4b01ab1b3236" },
    },
  },
  {
    id: "a112-composite-standard-w1024-dpr1-25-s0-8",
    ruling: "A112; A29; A87.1; A87.2; A54.2: standard w1024-dpr1.25-s0.8 composite (333 + 181 + 6 = 520 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 333 px (x=26..358, y=55..55); #450 Cancel text color: 181 px (x=240..283, y=134..143); A87.2 title left-bearing overhang (overflow: visible vs v1.38 overflow: hidden): 6 px (x=26..26, y=28..35); measured maxChannelDelta 31; byte-stable over 4 hosted runs per A54.2). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    cause: "standard w1024-dpr1.25-s0.8 fractional-DPR composite (333 + 181 + 6 = 520 px, 0 unassigned): A29 title line: 333 px (x=26..358, y=55..55); #450 Cancel text color: 181 px (x=240..283, y=134..143); A87.2 title left-bearing overhang (overflow: visible vs v1.38 overflow: hidden): 6 px (x=26..26, y=28..35). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    removalTrigger: 450,
    state: "standard",
    pixels: {
      "w1024-dpr1.25-s0.8": { v138Size: "385x170", kitSize: "385x170", changed: 520, v138Sha256: "72aa7b43795a4e9a32ce5ee1ef85f3403050a37453959b01872800e5d9cc7df9", kitSha256: "c966f1ecef5069b22cfac3780f2bb66d9dcbac9795ae8007efc1e0134dbd0048" },
    },
  },
  {
    id: "a112-composite-standard-w1024-dpr1-5-s0-8",
    ruling: "A112; A29; A89; A87.1; A54.2: standard w1024-dpr1.5-s0.8 composite (400 + 62 + 235 = 697 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 400 px (x=31..430, y=66..66); A89-class frame border seam phase: 62 px (x=7..454, y=136..196); #450 Cancel text color: 235 px (x=288..340, y=162..172); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    cause: "standard w1024-dpr1.5-s0.8 fractional-DPR composite (400 + 62 + 235 = 697 px, 0 unassigned): A29 title line: 400 px (x=31..430, y=66..66); A89-class frame border seam phase: 62 px (x=7..454, y=136..196); #450 Cancel text color: 235 px (x=288..340, y=162..172). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    removalTrigger: 450,
    state: "standard",
    pixels: {
      "w1024-dpr1.5-s0.8": { v138Size: "462x204", kitSize: "462x204", changed: 697, v138Sha256: "9be0e2f5dec08c390bedf75e028ba5d573b77a792960e4147b3aa9dc850cc0bc", kitSha256: "8296d6770a442dbbc4cf351441b61b14b55de5fd647304400951049e91c0d59a" },
    },
  },
  {
    id: "a112-composite-standard-w1024-dpr1-5-s2",
    ruling: "A112; A29; A89; A87.1; A54.2: standard w1024-dpr1.5-s2 composite (400 + 36 + 1034 + 36 = 1506 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 400 px (x=31..430, y=65..65); A89-class Cancel border phase: 36 px (x=154..154, y=235..270); #450 Cancel text color: 1034 px (x=170..290, y=239..264); A89-class Confirm border phase: 36 px (x=430..430, y=235..270); measured maxChannelDelta 73; byte-stable over 4 hosted runs per A54.2). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    cause: "standard w1024-dpr1.5-s2 fractional-DPR composite (400 + 36 + 1034 + 36 = 1506 px, 0 unassigned): A29 title line: 400 px (x=31..430, y=65..65); A89-class Cancel border phase: 36 px (x=154..154, y=235..270); #450 Cancel text color: 1034 px (x=170..290, y=239..264); A89-class Confirm border phase: 36 px (x=430..430, y=235..270). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    removalTrigger: 450,
    state: "standard",
    pixels: {
      "w1024-dpr1.5-s2": { v138Size: "462x291", kitSize: "462x291", changed: 1506, v138Sha256: "6ee9d2a7b13326561963465b86a451c52964bd88387d932b7d9d69229d1ab0fc", kitSha256: "d8e8d141c680618d935587f243f039716327e9073afd034f919a0d965cbf4550" },
    },
  },
  {
    id: "a112-composite-standard-w1280-dpr1-25-s0-8",
    ruling: "A112; A29; A87.1; A87.2; A54.2: standard w1280-dpr1.25-s0.8 composite (333 + 181 + 6 = 520 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 333 px (x=26..358, y=55..55); #450 Cancel text color: 181 px (x=240..283, y=134..143); A87.2 title left-bearing overhang (overflow: visible vs v1.38 overflow: hidden): 6 px (x=26..26, y=28..35); measured maxChannelDelta 31; byte-stable over 4 hosted runs per A54.2). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    cause: "standard w1280-dpr1.25-s0.8 fractional-DPR composite (333 + 181 + 6 = 520 px, 0 unassigned): A29 title line: 333 px (x=26..358, y=55..55); #450 Cancel text color: 181 px (x=240..283, y=134..143); A87.2 title left-bearing overhang (overflow: visible vs v1.38 overflow: hidden): 6 px (x=26..26, y=28..35). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    removalTrigger: 450,
    state: "standard",
    pixels: {
      "w1280-dpr1.25-s0.8": { v138Size: "385x170", kitSize: "385x170", changed: 520, v138Sha256: "72aa7b43795a4e9a32ce5ee1ef85f3403050a37453959b01872800e5d9cc7df9", kitSha256: "c966f1ecef5069b22cfac3780f2bb66d9dcbac9795ae8007efc1e0134dbd0048" },
    },
  },
  {
    id: "a112-composite-standard-w1280-dpr1-5-s0-8",
    ruling: "A112; A29; A89; A87.1; A54.2: standard w1280-dpr1.5-s0.8 composite (400 + 62 + 235 = 697 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 400 px (x=31..430, y=66..66); A89-class frame border seam phase: 62 px (x=7..454, y=136..196); #450 Cancel text color: 235 px (x=288..340, y=162..172); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    cause: "standard w1280-dpr1.5-s0.8 fractional-DPR composite (400 + 62 + 235 = 697 px, 0 unassigned): A29 title line: 400 px (x=31..430, y=66..66); A89-class frame border seam phase: 62 px (x=7..454, y=136..196); #450 Cancel text color: 235 px (x=288..340, y=162..172). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    removalTrigger: 450,
    state: "standard",
    pixels: {
      "w1280-dpr1.5-s0.8": { v138Size: "462x204", kitSize: "462x204", changed: 697, v138Sha256: "9be0e2f5dec08c390bedf75e028ba5d573b77a792960e4147b3aa9dc850cc0bc", kitSha256: "8296d6770a442dbbc4cf351441b61b14b55de5fd647304400951049e91c0d59a" },
    },
  },
  {
    id: "a112-composite-standard-w1280-dpr1-5-s2",
    ruling: "A112; A29; A89; A87.1; A54.2: standard w1280-dpr1.5-s2 composite (400 + 36 + 1034 + 36 = 1506 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 400 px (x=31..430, y=65..65); A89-class Cancel border phase: 36 px (x=154..154, y=235..270); #450 Cancel text color: 1034 px (x=170..290, y=239..264); A89-class Confirm border phase: 36 px (x=430..430, y=235..270); measured maxChannelDelta 73; byte-stable over 4 hosted runs per A54.2). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    cause: "standard w1280-dpr1.5-s2 fractional-DPR composite (400 + 36 + 1034 + 36 = 1506 px, 0 unassigned): A29 title line: 400 px (x=31..430, y=65..65); A89-class Cancel border phase: 36 px (x=154..154, y=235..270); #450 Cancel text color: 1034 px (x=170..290, y=239..264); A89-class Confirm border phase: 36 px (x=430..430, y=235..270). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    removalTrigger: 450,
    state: "standard",
    pixels: {
      "w1280-dpr1.5-s2": { v138Size: "462x291", kitSize: "462x291", changed: 1506, v138Sha256: "6ee9d2a7b13326561963465b86a451c52964bd88387d932b7d9d69229d1ab0fc", kitSha256: "d8e8d141c680618d935587f243f039716327e9073afd034f919a0d965cbf4550" },
    },
  },
  {
    id: "a112-composite-standard-w1440-dpr1-25-s0-8",
    ruling: "A112; A29; A87.1; A87.2; A54.2: standard w1440-dpr1.25-s0.8 composite (333 + 181 + 6 = 520 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 333 px (x=26..358, y=55..55); #450 Cancel text color: 181 px (x=240..283, y=134..143); A87.2 title left-bearing overhang (overflow: visible vs v1.38 overflow: hidden): 6 px (x=26..26, y=28..35); measured maxChannelDelta 31; byte-stable over 4 hosted runs per A54.2). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    cause: "standard w1440-dpr1.25-s0.8 fractional-DPR composite (333 + 181 + 6 = 520 px, 0 unassigned): A29 title line: 333 px (x=26..358, y=55..55); #450 Cancel text color: 181 px (x=240..283, y=134..143); A87.2 title left-bearing overhang (overflow: visible vs v1.38 overflow: hidden): 6 px (x=26..26, y=28..35). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    removalTrigger: 450,
    state: "standard",
    pixels: {
      "w1440-dpr1.25-s0.8": { v138Size: "385x170", kitSize: "385x170", changed: 520, v138Sha256: "72aa7b43795a4e9a32ce5ee1ef85f3403050a37453959b01872800e5d9cc7df9", kitSha256: "c966f1ecef5069b22cfac3780f2bb66d9dcbac9795ae8007efc1e0134dbd0048" },
    },
  },
  {
    id: "a112-composite-standard-w1440-dpr1-5-s0-8",
    ruling: "A112; A29; A89; A87.1; A54.2: standard w1440-dpr1.5-s0.8 composite (400 + 62 + 235 = 697 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 400 px (x=31..430, y=66..66); A89-class frame border seam phase: 62 px (x=7..454, y=136..196); #450 Cancel text color: 235 px (x=288..340, y=162..172); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    cause: "standard w1440-dpr1.5-s0.8 fractional-DPR composite (400 + 62 + 235 = 697 px, 0 unassigned): A29 title line: 400 px (x=31..430, y=66..66); A89-class frame border seam phase: 62 px (x=7..454, y=136..196); #450 Cancel text color: 235 px (x=288..340, y=162..172). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    removalTrigger: 450,
    state: "standard",
    pixels: {
      "w1440-dpr1.5-s0.8": { v138Size: "462x204", kitSize: "462x204", changed: 697, v138Sha256: "9be0e2f5dec08c390bedf75e028ba5d573b77a792960e4147b3aa9dc850cc0bc", kitSha256: "8296d6770a442dbbc4cf351441b61b14b55de5fd647304400951049e91c0d59a" },
    },
  },
  {
    id: "a112-composite-standard-w1440-dpr1-5-s2",
    ruling: "A112; A29; A89; A87.1; A54.2: standard w1440-dpr1.5-s2 composite (400 + 36 + 1034 + 36 = 1506 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 400 px (x=31..430, y=65..65); A89-class Cancel border phase: 36 px (x=154..154, y=235..270); #450 Cancel text color: 1034 px (x=170..290, y=239..264); A89-class Confirm border phase: 36 px (x=430..430, y=235..270); measured maxChannelDelta 73; byte-stable over 4 hosted runs per A54.2). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    cause: "standard w1440-dpr1.5-s2 fractional-DPR composite (400 + 36 + 1034 + 36 = 1506 px, 0 unassigned): A29 title line: 400 px (x=31..430, y=65..65); A89-class Cancel border phase: 36 px (x=154..154, y=235..270); #450 Cancel text color: 1034 px (x=170..290, y=239..264); A89-class Confirm border phase: 36 px (x=430..430, y=235..270). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    removalTrigger: 450,
    state: "standard",
    pixels: {
      "w1440-dpr1.5-s2": { v138Size: "462x291", kitSize: "462x291", changed: 1506, v138Sha256: "6ee9d2a7b13326561963465b86a451c52964bd88387d932b7d9d69229d1ab0fc", kitSha256: "d8e8d141c680618d935587f243f039716327e9073afd034f919a0d965cbf4550" },
    },
  },
  {
    id: "a112-composite-standard-w412-dpr1-25-s0-8",
    ruling: "A112; A29; A87.1; A87.2; A54.2: standard w412-dpr1.25-s0.8 composite (343 + 181 + 6 = 530 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 343 px (x=21..363, y=55..55); #450 Cancel text color: 181 px (x=245..288, y=124..133); A87.2 title left-bearing overhang (overflow: visible vs v1.38 overflow: hidden): 6 px (x=21..21, y=28..35); measured maxChannelDelta 31; byte-stable over 4 hosted runs per A54.2). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    cause: "standard w412-dpr1.25-s0.8 fractional-DPR composite (343 + 181 + 6 = 530 px, 0 unassigned): A29 title line: 343 px (x=21..363, y=55..55); #450 Cancel text color: 181 px (x=245..288, y=124..133); A87.2 title left-bearing overhang (overflow: visible vs v1.38 overflow: hidden): 6 px (x=21..21, y=28..35). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    removalTrigger: 450,
    state: "standard",
    pixels: {
      "w412-dpr1.25-s0.8": { v138Size: "385x160", kitSize: "385x160", changed: 530, v138Sha256: "d4f8c260636fa0be9901fae2e0e29daf404e7d8451c2e5a7445e16d95a9ddd1f", kitSha256: "34f5d0e81b0addafdc9984e58a60f1b45e2c91b29e889652193a787b4b100529" },
    },
  },
  {
    id: "a112-composite-standard-w412-dpr1-5-s0-8",
    ruling: "A112; A29; A89; A87.1; A54.2: standard w412-dpr1.5-s0.8 composite (412 + 2 + 235 = 649 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 412 px (x=25..436, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=124..124); #450 Cancel text color: 235 px (x=294..346, y=150..160); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    cause: "standard w412-dpr1.5-s0.8 fractional-DPR composite (412 + 2 + 235 = 649 px, 0 unassigned): A29 title line: 412 px (x=25..436, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=124..124); #450 Cancel text color: 235 px (x=294..346, y=150..160). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    removalTrigger: 450,
    state: "standard",
    pixels: {
      "w412-dpr1.5-s0.8": { v138Size: "462x192", kitSize: "462x192", changed: 649, v138Sha256: "136625f651a2e0b074addb82dc679ce4c9d90290a7115baf31fcd4d893e2728a", kitSha256: "2e1f8089cd668cca197fb04bae16504d8762d0f13455aef1bd91d19a479c3425" },
    },
  },
  {
    id: "a112-composite-standard-w412-touch-dpr1-25-s0-8",
    ruling: "A112; A29; A89; A87.1; A87.2; A54.2: standard w412-touch-dpr1.25-s0.8 composite (343 + 523 + 181 + 6 = 1053 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 343 px (x=21..363, y=55..55); A89-class frame border seam phase: 523 px (x=6..379, y=103..153); #450 Cancel text color: 181 px (x=250..293, y=124..133); A87.2 title left-bearing overhang (overflow: visible vs v1.38 overflow: hidden): 6 px (x=16..16, y=28..35); measured maxChannelDelta 31; byte-stable over 4 hosted runs per A54.2). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    cause: "standard w412-touch-dpr1.25-s0.8 fractional-DPR composite (343 + 523 + 181 + 6 = 1053 px, 0 unassigned): A29 title line: 343 px (x=21..363, y=55..55); A89-class frame border seam phase: 523 px (x=6..379, y=103..153); #450 Cancel text color: 181 px (x=250..293, y=124..133); A87.2 title left-bearing overhang (overflow: visible vs v1.38 overflow: hidden): 6 px (x=16..16, y=28..35). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    removalTrigger: 450,
    state: "standard",
    pixels: {
      "w412-touch-dpr1.25-s0.8": { v138Size: "385x160", kitSize: "385x160", changed: 1053, v138Sha256: "dc3b6cce7babf62bf1f14b0dbc811b50afec53d1ebb3fffaae6f70db7d9124aa", kitSha256: "233a975cfffc0f05bfbaf4cab0c424699efb07d2133c77aa7c7227413d9ebdfb" },
    },
  },
  {
    id: "a112-composite-standard-w412-touch-dpr1-25-s2",
    ruling: "A112; A29; A89; A87.1; A54.2: standard w412-touch-dpr1.25-s2 composite (343 + 31 + 780 + 31 = 1185 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 343 px (x=21..363, y=60..60); A89-class Cancel border phase: 31 px (x=138..138, y=191..221); #450 Cancel text color: 780 px (x=151..252, y=194..215); A89-class Confirm border phase: 31 px (x=368..368, y=191..221); measured maxChannelDelta 48; byte-stable over 4 hosted runs per A54.2). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    cause: "standard w412-touch-dpr1.25-s2 fractional-DPR composite (343 + 31 + 780 + 31 = 1185 px, 0 unassigned): A29 title line: 343 px (x=21..363, y=60..60); A89-class Cancel border phase: 31 px (x=138..138, y=191..221); #450 Cancel text color: 780 px (x=151..252, y=194..215); A89-class Confirm border phase: 31 px (x=368..368, y=191..221). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    removalTrigger: 450,
    state: "standard",
    pixels: {
      "w412-touch-dpr1.25-s2": { v138Size: "385x238", kitSize: "385x238", changed: 1185, v138Sha256: "124de6d9a38d2e431630efef3313499c61824abb3cb7d331aba2fc9f24369b3d", kitSha256: "36fef5c4b65821dea736e7753c3142a063a2934d1b810e3b491edefcd63f50c4" },
    },
  },
  {
    id: "a112-composite-standard-w412-touch-dpr1-5-s0-8",
    ruling: "A112; A29; A89; A87.1; A54.2: standard w412-touch-dpr1.5-s0.8 composite (412 + 2 + 235 = 649 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 412 px (x=25..436, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=124..124); #450 Cancel text color: 235 px (x=300..352, y=150..160); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    cause: "standard w412-touch-dpr1.5-s0.8 fractional-DPR composite (412 + 2 + 235 = 649 px, 0 unassigned): A29 title line: 412 px (x=25..436, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=124..124); #450 Cancel text color: 235 px (x=300..352, y=150..160). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    removalTrigger: 450,
    state: "standard",
    pixels: {
      "w412-touch-dpr1.5-s0.8": { v138Size: "462x192", kitSize: "462x192", changed: 649, v138Sha256: "0a89d7078e01ca8da796adf92cb467d1bf4ebefcd3256fad6e54733daa880c47", kitSha256: "6637e8b9bb4335946c7f6513caa82339f76c364b74d085df09d8aae9ff507625" },
    },
  },
  {
    id: "a112-composite-standard-w412-touch-dpr1-5-s2",
    ruling: "A112; A29; A89; A87.1; A54.2: standard w412-touch-dpr1.5-s2 composite (412 + 37 + 1034 + 37 = 1520 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 412 px (x=25..436, y=72..72); A89-class Cancel border phase: 37 px (x=166..166, y=229..265); #450 Cancel text color: 1034 px (x=182..302, y=234..259); A89-class Confirm border phase: 37 px (x=442..442, y=229..265); measured maxChannelDelta 73; byte-stable over 4 hosted runs per A54.2). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    cause: "standard w412-touch-dpr1.5-s2 fractional-DPR composite (412 + 37 + 1034 + 37 = 1520 px, 0 unassigned): A29 title line: 412 px (x=25..436, y=72..72); A89-class Cancel border phase: 37 px (x=166..166, y=229..265); #450 Cancel text color: 1034 px (x=182..302, y=234..259); A89-class Confirm border phase: 37 px (x=442..442, y=229..265). Temporary composite (includes #450 / A87.1 Cancel text): re-cut when #450 (J3Button dialog tone hooks) or #451 (per-cause pins / placement pass-through) lands, whichever comes first.",
    removalTrigger: 450,
    state: "standard",
    pixels: {
      "w412-touch-dpr1.5-s2": { v138Size: "462x285", kitSize: "462x285", changed: 1520, v138Sha256: "a331dd86a92a74109226945902028aa1c6bb35725c3ec1e88ace1913b67fffe6", kitSha256: "e683fe0183ce895ef7010b22061c9a78628cc5549a71cec542de16009c490504" },
    },
  },
]);

export default {
  id: "j3dialog",
  route: "/components/j3dialog/",
  v138: { hash: "j3dialog" },
  kit: {
    fixture: "/tests/browser/parity-dialog-drawer.ts",
    component: "J3Dialog",
    width: "container",
    props: {
      id: "parity-dialog",
      open: true,
      stage: "dialog-state",
    },
  },
  parts: {
    root: ":scope",
    content: ":scope > div",
    header: ":scope > div > header",
    title: ":scope > div > header > h3",
    close: ":scope > div > header > button",
    closeGlyph: ":scope > div > header > button svg",
    body: ":is(.scrolled, .j3-scroll-area-content)",
    footer: ":scope > div > footer",
    cancel: ":scope > div > footer > button:first-child",
    confirm: ":scope > div > footer > button:last-child",
    busyArc: ":scope > div > footer > button:last-child > svg, :scope > div > footer > button:last-child:not(:has(> svg))",
  },
  states: {
    standard: {
      inventory: "Standard (400 px)",
      drive: "rest",
      v138: stateUnit(1),
      kit,
      props: {
        title: "Save draft?",
        body: "Review the draft before saving.",
        cancelLabel: "Cancel",
        confirmLabel: "Save",
        confirmBusy: false,
      },
    },
    submitting: {
      inventory: "Submitting (busy)",
      drive: "rest",
      v138: stateUnit(2),
      kit,
      props: {
        title: "Publishing release",
        body: "Uploading j3w1-ui-5.0.0.tgz.",
        cancelLabel: "Cancel",
        confirmLabel: "Publish",
        confirmBusy: true,
      },
    },
  },
  allow: [
    ...["root", "content"].flatMap((part) =>
      LINE_HEIGHT_SCALES.map(([scale, slug, v138, kitVal]) => ({
        id: `a50-prose-${part}-line-height-${slug}`,
        ruling: A50_PROSE_LH,
        cause: A50_CAUSE,
        removalTrigger: "permanent",
        state: "*",
        scale,
        part,
        property: "line-height",
        v138,
        kit: kitVal,
      })),
    ),
    ...A87_1_ENTRIES,
    ...["header", "body", "footer"].flatMap((part) => [
      { id: `a87-2-submitting-${part}-width-desktop-s2`, ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", scale: 2, touch: false, part, property: "width", v138: 360, kit: 298 },
      { id: `a87-2-submitting-${part}-width-w412-s2`, ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", width: 412, scale: 2, touch: false, part, property: "width", v138: 352, kit: 298 },
    ]),
    { id: "a87-2-submitting-title-width-desktop-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", scale: 2, touch: false, part: "title", property: "width", v138: 288, kit: 226 },
    { id: "a87-2-submitting-title-width-w412-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", width: 412, scale: 2, touch: false, part: "title", property: "width", v138: 288, kit: 234 },
    { id: "a87-2-submitting-root-height-desktop-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", scale: 2, touch: false, part: "root", property: "height", v138: 186, kit: 218 },
    { id: "a87-2-submitting-content-height-desktop-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", scale: 2, touch: false, part: "content", property: "height", v138: 184, kit: 216 },
    { id: "a87-2-submitting-root-height-w412-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", width: 412, scale: 2, touch: false, part: "root", property: "height", v138: 178, kit: 210 },
    { id: "a87-2-submitting-content-height-w412-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", width: 412, scale: 2, touch: false, part: "content", property: "height", v138: 176, kit: 208 },
    { id: "a87-2-submitting-header-height-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", scale: 2, touch: false, part: "header", property: "height", v138: 40, kit: 72 },
    { id: "a87-2-submitting-title-height-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", scale: 2, touch: false, part: "title", property: "height", v138: 36, kit: 72 },
    {
      id: "a87-2-submitting-overflow-integer-dpr-pixels",
      ruling: A87_2_RULING,
      cause: A87_2_CAUSE,
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w1024-dpr1-s2": { v138Size: "308x194", kitSize: "308x226", changed: 21456, v138Sha256: "5133761f22eb72afd35b75759a7e370578f04ee22b683efaafc6d3ad9eb7166c", kitSha256: "eb33d84a169b3ebcb78070f9092af16dd5cca03208cb48cff8868efed292e199" },
        "w1024-dpr2-s2": { v138Size: "616x388", kitSize: "616x452", changed: 79208, v138Sha256: "a0bf4dff431d7ed0cbc0bddd8ec26623f6d7c9a263e0c7e95935711f35073aa4", kitSha256: "9c87350c79a66909ecb89d58ebb52bce7e0ee8d783ca7ff2ae9b9c0523ebc44d" },
        "w1280-dpr1-s2": { v138Size: "308x194", kitSize: "308x226", changed: 21456, v138Sha256: "5133761f22eb72afd35b75759a7e370578f04ee22b683efaafc6d3ad9eb7166c", kitSha256: "eb33d84a169b3ebcb78070f9092af16dd5cca03208cb48cff8868efed292e199" },
        "w1280-dpr2-s2": { v138Size: "616x388", kitSize: "616x452", changed: 79208, v138Sha256: "a0bf4dff431d7ed0cbc0bddd8ec26623f6d7c9a263e0c7e95935711f35073aa4", kitSha256: "9c87350c79a66909ecb89d58ebb52bce7e0ee8d783ca7ff2ae9b9c0523ebc44d" },
        "w1440-dpr1-s2": { v138Size: "308x194", kitSize: "308x226", changed: 21456, v138Sha256: "5133761f22eb72afd35b75759a7e370578f04ee22b683efaafc6d3ad9eb7166c", kitSha256: "eb33d84a169b3ebcb78070f9092af16dd5cca03208cb48cff8868efed292e199" },
        "w1440-dpr2-s2": { v138Size: "616x388", kitSize: "616x452", changed: 79208, v138Sha256: "a0bf4dff431d7ed0cbc0bddd8ec26623f6d7c9a263e0c7e95935711f35073aa4", kitSha256: "9c87350c79a66909ecb89d58ebb52bce7e0ee8d783ca7ff2ae9b9c0523ebc44d" },
        "w412-dpr1-s2": { v138Size: "308x186", kitSize: "308x218", changed: 21513, v138Sha256: "297c2bf0434e59899c00b1cf393e528f0f4073c70673fb18cb7772c5b39d54ea", kitSha256: "59d5d2ef6c03a780af9e17f308b4ed9cb3c367d84d1db86af1aa16e8b8bb710b" },
        "w412-dpr2-s2": { v138Size: "616x372", kitSize: "616x436", changed: 79748, v138Sha256: "db4b1d941feee16c5e060f59a4b73d26900a566765626a2d20f6eea1c38a58c8", kitSha256: "8a64b0ecd034e1f8f8dbddb3d1b55b8c051f630e363c8474c53c61368f6c2466" },
      },
    },
    {
      id: "a87-2-a29-submitting-overflow-fractional-dpr-pixels",
      ruling: `${A87_2_RULING}; ${A29_TITLE}`,
      cause: "v1.38 modal content overflows its 300 px frame at scale 2 while kit wraps the title without clipping (A87.2), combined with unscaled v1.38 header::after title line at fractional DPR (A29).",
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w1024-dpr1.25-s2": { v138Size: "385x243", kitSize: "385x283", changed: 34075, v138Sha256: "06df95912fea4efb51520008c5c6bef084daaeb9f389a3d8a348ba7174a300f7", kitSha256: "b4d4b417795fb91980f199ddc4c34075f044b8c604d4053107b57d37454ebbed" },
        "w1024-dpr1.5-s2": { v138Size: "462x291", kitSize: "462x339", changed: 47000, v138Sha256: "481cb3b2db1d6c69297212dc7e8c170ac101501ae39c92f009e35b4c5a91fde9", kitSha256: "2c9889bbc6d086990128eeb6392ef55de17c20c39e4aed9b1f0aa0bf5fc06113" },
        "w1280-dpr1.25-s2": { v138Size: "385x243", kitSize: "385x283", changed: 34075, v138Sha256: "06df95912fea4efb51520008c5c6bef084daaeb9f389a3d8a348ba7174a300f7", kitSha256: "b4d4b417795fb91980f199ddc4c34075f044b8c604d4053107b57d37454ebbed" },
        "w1280-dpr1.5-s2": { v138Size: "462x291", kitSize: "462x339", changed: 47000, v138Sha256: "481cb3b2db1d6c69297212dc7e8c170ac101501ae39c92f009e35b4c5a91fde9", kitSha256: "c3b697abddd4282b0050d1b54898d2ab1909e3c34b97e2efe3a0545f3b8125bf" },
        "w1440-dpr1.25-s2": { v138Size: "385x243", kitSize: "385x283", changed: 34075, v138Sha256: "06df95912fea4efb51520008c5c6bef084daaeb9f389a3d8a348ba7174a300f7", kitSha256: "b4d4b417795fb91980f199ddc4c34075f044b8c604d4053107b57d37454ebbed" },
        "w1440-dpr1.5-s2": { v138Size: "462x291", kitSize: "462x339", changed: 47000, v138Sha256: "481cb3b2db1d6c69297212dc7e8c170ac101501ae39c92f009e35b4c5a91fde9", kitSha256: "c3b697abddd4282b0050d1b54898d2ab1909e3c34b97e2efe3a0545f3b8125bf" },
        "w412-dpr1.25-s2": { v138Size: "385x233", kitSize: "385x273", changed: 34179, v138Sha256: "cfff79cb365aa87a302ab05c2e7c2d256603cb0ca049ddbbe061a4fd3344243b", kitSha256: "03dc372e4970037308284c09c46f6ac8c148e21d9406d6f494ee80bd503183b9" },
        "w412-dpr1.5-s2": { v138Size: "462x279", kitSize: "462x327", changed: 47515, v138Sha256: "1a25a1810a7eccb7fdd1638d592ea9db5309caf4bf0aaee6e0170e0f7b1086cd", kitSha256: "b13b8c5a062e2c45a55817d9e6140b5991c5d33f9f2cd34fdf578249eba3e794" },
      },
    },
    {
      id: "a67-a77-submitting-close-glyph-w1024-dpr2-s1-15",
      ruling: "A67; A77; A87.3 (permanent): w1024-dpr2-s1.15 Skia glyph-edge antialiasing on the header close X glyph tips (y=39..62, x=530..553; 51 px, measured maxChannelDelta 14, closeGlyph rects equal)",
      cause: `${A67_A77_CLOSE_CAUSE} (w1024-dpr2-s1.15: measured maxChannelDelta 14).`,
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w1024-dpr2-s1.15": { v138Size: "616x284", kitSize: "616x284", changed: 51, v138Sha256: "b0c367324c9cca6f061b75b1d725a5a53c917ab8ea6cfba110ed119491395fd2", kitSha256: "2416ed966aa0e8f5468d09b4ae66f39e625f4f59e3e7b0d96e6e1f2a4b6dc21e" },
      },
    },
    {
      id: "a67-a77-submitting-close-glyph-w1280-dpr2-s1-15",
      ruling: "A67; A77; A87.3 (permanent): w1280-dpr2-s1.15 Skia glyph-edge antialiasing on the header close X glyph tips (y=39..62, x=530..553; 14 px, measured maxChannelDelta 13, closeGlyph rects equal)",
      cause: `${A67_A77_CLOSE_CAUSE} (w1280-dpr2-s1.15: measured maxChannelDelta 13).`,
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w1280-dpr2-s1.15": { v138Size: "616x284", kitSize: "616x284", changed: 14, v138Sha256: "733b2f9cb7682e31b110d21fa8aba36a77cee987ee9f0fd815600bfa923368c0", kitSha256: "2416ed966aa0e8f5468d09b4ae66f39e625f4f59e3e7b0d96e6e1f2a4b6dc21e" },
      },
    },
    {
      id: "a67-a77-submitting-close-glyph-w1440-dpr2-s1-15",
      ruling: "A67; A77; A87.3 (permanent): w1440-dpr2-s1.15 Skia glyph-edge antialiasing on the header close X glyph tips (y=39..62, x=530..553; 14 px, measured maxChannelDelta 13, closeGlyph rects equal)",
      cause: `${A67_A77_CLOSE_CAUSE} (w1440-dpr2-s1.15: measured maxChannelDelta 13).`,
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w1440-dpr2-s1.15": { v138Size: "616x284", kitSize: "616x284", changed: 14, v138Sha256: "733b2f9cb7682e31b110d21fa8aba36a77cee987ee9f0fd815600bfa923368c0", kitSha256: "2416ed966aa0e8f5468d09b4ae66f39e625f4f59e3e7b0d96e6e1f2a4b6dc21e" },
      },
    },
    {
      id: "a32-5-submitting-spinner-arc-w1024-dpr2-s1",
      ruling: "A32.5; A87.3 (permanent): w1024-dpr2-s1 round-mark antialiasing on the Submitting busy spinner arc (y=205..240, x=497..540; 44 px, measured maxChannelDelta 35, busyArc rects equal)",
      cause: `${A32_5_SPINNER_CAUSE} (w1024-dpr2-s1: measured maxChannelDelta 35).`,
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w1024-dpr2-s1": { v138Size: "616x280", kitSize: "616x280", changed: 44, v138Sha256: "0ebf1c09b5feb78bdbf9f33c06ec67c1870a597d8f24b0a90c3765e5a66b133c", kitSha256: "86332af6e407a1b3f3e0d96cb97922297eeba00d9e7f9f6509a17b442d8f89d1" },
      },
    },
    {
      id: "a32-5-submitting-spinner-arc-w412-dpr2-s0-8",
      ruling: "A32.5; A87.3 (permanent): w412-dpr2-s0.8 round-mark antialiasing on the Submitting busy spinner arc (y=205..240, x=497..540; 59 px, measured maxChannelDelta 35, busyArc rects equal)",
      cause: `${A32_5_SPINNER_CAUSE} (w412-dpr2-s0.8: measured maxChannelDelta 35).`,
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w412-dpr2-s0.8": { v138Size: "616x256", kitSize: "616x256", changed: 59, v138Sha256: "4db5442c78f2b64f4f2137b5adbd8352d2203cbe9c69922aa2342a6a25f9dd03", kitSha256: "2108e8edccc514cb5ec04787399f31ec461f9658083068802d04221cd6a6f01c" },
      },
    },
    {
      id: "a32-5-submitting-spinner-arc-w412-touch-dpr2-s0-8",
      ruling: "A32.5; A87.3 (permanent): w412-touch-dpr2-s0.8 round-mark antialiasing on the Submitting busy spinner arc (y=205..240, x=497..540; 43 px, measured maxChannelDelta 32, busyArc rects equal)",
      cause: `${A32_5_SPINNER_CAUSE} (w412-touch-dpr2-s0.8: measured maxChannelDelta 32).`,
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w412-touch-dpr2-s0.8": { v138Size: "616x256", kitSize: "616x256", changed: 43, v138Sha256: "ba451aff9ad4d7bd2251ee9e7bf01cf522bccda4fe607aa09d25222dbcfa8912", kitSha256: "5e07182d4be5b3d1307c49ec93fe3877e5316e5e79f5687eb17fc79547871e88" },
      },
    },
    {
      id: "a32-5-submitting-spinner-arc-w412-touch-dpr2-s1-15",
      ruling: "A32.5; A87.3 (permanent): w412-touch-dpr2-s1.15 round-mark antialiasing on the Submitting busy spinner arc (y=205..240, x=497..540; 44 px, measured maxChannelDelta 31, busyArc rects equal)",
      cause: `${A32_5_SPINNER_CAUSE} (w412-touch-dpr2-s1.15: measured maxChannelDelta 31).`,
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w412-touch-dpr2-s1.15": { v138Size: "616x268", kitSize: "616x268", changed: 44, v138Sha256: "6d1432573f2ad08e6b8a7cca2360b2431ce99fc3b95d3ae4be1510371d7f378c", kitSha256: "75b3ed859e43df9e7fb6586ba6ade91b75f788eb777952380375cde758a5d1c4" },
      },
    },
    {
      id: "a29-submitting-title-line-fractional-dpr-pixels",
      ruling: A29_TITLE,
      cause: A29_CAUSE,
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w1024-dpr1.25-s0.8": { v138Size: "385x170", kitSize: "385x170", changed: 333, v138Sha256: "cd9bf7ea0a5440b8c52e272a76d9f1cbd463cb93156c355a96ec6706e94268c4", kitSha256: "b95bbf566ad646e9c497cf975c4835c5ff11a2dc6a87f0d520565fcd8ef19624" },
        "w1024-dpr1.25-s1": { v138Size: "385x175", kitSize: "385x175", changed: 333, v138Sha256: "66cf3e2f3dd01f3f1b7a25b491aee4452f7bf2c8301ac903fc58a47f16b60946", kitSha256: "47419127a0b3d5f4c39919ae87cba808099d04df035fa771bddabf2d1019bc78" },
        "w1024-dpr1.25-s1.15": { v138Size: "385x178", kitSize: "385x178", changed: 333, v138Sha256: "2d1020e215c2884e58eafbc2c0193233164b4594cefafc3bcbf63bddfee8a333", kitSha256: "f55b008ae0102e1f7084070214319be7f3fcf0eed510d6c0a36c2421abbd436f" },
        "w1024-dpr1.25-s1.3": { v138Size: "385x181", kitSize: "385x181", changed: 333, v138Sha256: "86635c591aba60379c838f48eb01a931cf39652957c9c8c7651b3763182a7a85", kitSha256: "7004fc3c38f20db9bf93413fa386cfabee3c01f870aa0e9b1e120d14c3c2b27e" },
        "w1024-dpr1.5-s0.8": { v138Size: "462x204", kitSize: "462x204", changed: 400, v138Sha256: "81cf51789c1e3b8d4a66b20b524574ad89f5956fcf7965ef47fc8ed99fad5eaa", kitSha256: "08d2c1dcd26dd7410bf7b652c511bb6ac2c30d607724e0d61f377f03d6739c6c" },
        "w1024-dpr1.5-s1.15": { v138Size: "462x213", kitSize: "462x213", changed: 400, v138Sha256: "f4e936eea04c6cb3631a1e8d09f7ca4694ca4e123f0800fda25723a8627316d0", kitSha256: "26db03f0fedcd1b5d02673f1d26fa581fc5dcd71bff7c96a8e918bfc6f3f5bc1" },
        "w1280-dpr1.25-s0.8": { v138Size: "385x170", kitSize: "385x170", changed: 333, v138Sha256: "72fc530e8e690f689726b9aabd240cc3894787c4091f7f7908a07fe6331d59aa", kitSha256: "9d98eb52ca09a3f8faea7aceee013b201730296fcc1103bba5e81874a66b46db" },
        "w1280-dpr1.25-s1": { v138Size: "385x175", kitSize: "385x175", changed: 333, v138Sha256: "66cf3e2f3dd01f3f1b7a25b491aee4452f7bf2c8301ac903fc58a47f16b60946", kitSha256: "47419127a0b3d5f4c39919ae87cba808099d04df035fa771bddabf2d1019bc78" },
        "w1280-dpr1.25-s1.15": { v138Size: "385x178", kitSize: "385x178", changed: 333, v138Sha256: "2d1020e215c2884e58eafbc2c0193233164b4594cefafc3bcbf63bddfee8a333", kitSha256: "f55b008ae0102e1f7084070214319be7f3fcf0eed510d6c0a36c2421abbd436f" },
        "w1280-dpr1.25-s1.3": { v138Size: "385x181", kitSize: "385x181", changed: 333, v138Sha256: "86635c591aba60379c838f48eb01a931cf39652957c9c8c7651b3763182a7a85", kitSha256: "7004fc3c38f20db9bf93413fa386cfabee3c01f870aa0e9b1e120d14c3c2b27e" },
        "w1280-dpr1.5-s0.8": { v138Size: "462x204", kitSize: "462x204", changed: 400, v138Sha256: "6ba776892cb135571dce719d5e4cf34cb0bf3c82b03b7988d5b67df999e54105", kitSha256: "2551991538d83d337455bdd86d7bd6b78962febb0b2e4a04445036ea5b71d93b" },
        "w1280-dpr1.5-s1.15": { v138Size: "462x213", kitSize: "462x213", changed: 400, v138Sha256: "d4207a641ea59b3e458f8586266020983ef7a8019eec66f4ed1ae65f79bd5ae2", kitSha256: "c2476991bc0bccb2a1d426c314af3c0767dabd53fd417131148fbe2468370901" },
        "w1440-dpr1.25-s0.8": { v138Size: "385x170", kitSize: "385x170", changed: 333, v138Sha256: "ecf824829ee9033a5c6cc6157cc6fc1f22ccd2dc13680479707426ae232d560b", kitSha256: "b7675300d4cfc0b8e73b36c3b14328d74420c94509f742ac870aa6ba53a3927a" },
        "w1440-dpr1.25-s1": { v138Size: "385x175", kitSize: "385x175", changed: 333, v138Sha256: "66cf3e2f3dd01f3f1b7a25b491aee4452f7bf2c8301ac903fc58a47f16b60946", kitSha256: "47419127a0b3d5f4c39919ae87cba808099d04df035fa771bddabf2d1019bc78" },
        "w1440-dpr1.25-s1.15": { v138Size: "385x178", kitSize: "385x178", changed: 333, v138Sha256: "2d1020e215c2884e58eafbc2c0193233164b4594cefafc3bcbf63bddfee8a333", kitSha256: "f55b008ae0102e1f7084070214319be7f3fcf0eed510d6c0a36c2421abbd436f" },
        "w1440-dpr1.25-s1.3": { v138Size: "385x181", kitSize: "385x181", changed: 333, v138Sha256: "86635c591aba60379c838f48eb01a931cf39652957c9c8c7651b3763182a7a85", kitSha256: "7004fc3c38f20db9bf93413fa386cfabee3c01f870aa0e9b1e120d14c3c2b27e" },
        "w1440-dpr1.5-s0.8": { v138Size: "462x204", kitSize: "462x204", changed: 400, v138Sha256: "6ba776892cb135571dce719d5e4cf34cb0bf3c82b03b7988d5b67df999e54105", kitSha256: "2551991538d83d337455bdd86d7bd6b78962febb0b2e4a04445036ea5b71d93b" },
        "w1440-dpr1.5-s1.15": { v138Size: "462x213", kitSize: "462x213", changed: 400, v138Sha256: "d4207a641ea59b3e458f8586266020983ef7a8019eec66f4ed1ae65f79bd5ae2", kitSha256: "c2476991bc0bccb2a1d426c314af3c0767dabd53fd417131148fbe2468370901" },
        "w412-dpr1.25-s0.8": { v138Size: "385x160", kitSize: "385x160", changed: 343, v138Sha256: "1a6a2835e4c751dfb0efa379bea0c3d49ef34d82e76f20fd9421ea37f9064f06", kitSha256: "137c2a174a8708d88b32db608979bfe1200ca0e0e2253dab55b2748f26f7df4d" },
        "w412-dpr1.25-s1": { v138Size: "385x165", kitSize: "385x165", changed: 343, v138Sha256: "a246ca9644d6f18f61412e1f742dec0fe4ba4dc48ccfaf1eb7b1d3a3ed34634d", kitSha256: "e64714917c5d13c379bc480d75127ef23fc85dd1e5a31296e456dc3f2e689b8d" },
        "w412-dpr1.25-s1.15": { v138Size: "385x168", kitSize: "385x168", changed: 343, v138Sha256: "31ce53cbd203806da6c09c441ab3e507ff3e53f792d1454049af389bd3cdda61", kitSha256: "eb120ad549aac7dbee130301308d46cbc6ef356574522dac61c13b182adc90c4" },
        "w412-dpr1.25-s1.3": { v138Size: "385x171", kitSize: "385x171", changed: 343, v138Sha256: "fa93ab5343952abacaa2fcdeda82388a87a69db6ed11371312c8fd3083d2a7a2", kitSha256: "562cbe35d05e9e96ae332837e81ad7da048cc5b3a84b3c1c330baab63eca3949" },
        "w412-dpr1.5-s1": { v138Size: "462x198", kitSize: "462x198", changed: 412, v138Sha256: "178db1d5383f4414825473076e0241420b3d2a124f7400b35813ab14515508b2", kitSha256: "f9f2b1f6a192ff0a34579b37745c76ef15d359b56697909ab1e1098e79b55331" },
        "w412-dpr1.5-s1.3": { v138Size: "462x206", kitSize: "462x206", changed: 412, v138Sha256: "6db960f1f4125e9aeeb1ad3cc5618a2eb7ea04015a7b8b328dc044c52cf4116e", kitSha256: "8b06ac1aeb00478f40d79e1e1ea01e3a4599f4ffb9c434e132c5198a71720339" },
        "w412-touch-dpr1.25-s1.15": { v138Size: "385x168", kitSize: "385x168", changed: 343, v138Sha256: "9ac10a42aef9ec67c753bd21daf46bcc84c1d549769d2517a4beae2ee9fa879f", kitSha256: "6955065862663df5ac820b496faee54bcb6ff6b09a27004d65bed2b9bbc8de6c" },
        "w412-touch-dpr1.25-s1.3": { v138Size: "385x171", kitSize: "385x171", changed: 343, v138Sha256: "5292fe8a5303219a17c311c65c876d3a159ce257e8445f511c1324cbd6cd86cb", kitSha256: "57892ebde0e9b4f3bf6e96252680d11e02486c8a9cedf9909fc8d289ac419083" },
        "w412-touch-dpr1.5-s1": { v138Size: "462x198", kitSize: "462x198", changed: 412, v138Sha256: "dcae5893d7f908b474e26eabfd5d5315cc02f4b0a72004571f9a3bcd7a1f262c", kitSha256: "55027030cf79863e0782c4e0e2306fa909165bf64a805eb372ff1efe4b609bf1" },
        "w412-touch-dpr1.5-s1.3": { v138Size: "462x206", kitSize: "462x206", changed: 412, v138Sha256: "f07d707f903ec099bacdf16a0fead3c5844ca1adb396d0a715f85a4a42cabb8f", kitSha256: "c7ed39c796c0bd2390029073fd3eede1fa2c57105b402f45444290df2bfa0164" },
      },
    },
    {
      id: "a112-composite-submitting-w1024-dpr1-5-s1",
      ruling: "A112; A29; A89; A32.5; A54.2: submitting w1024-dpr1.5-s1 composite (400 + 2 + 27 = 429 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 400 px (x=31..430, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=142..142); A32.5 spinner arc: 27 px (x=373..388, y=172..180); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w1024-dpr1.5-s1 fractional-DPR composite (400 + 2 + 27 = 429 px, 0 unassigned): A29 title line: 400 px (x=31..430, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=142..142); A32.5 spinner arc: 27 px (x=373..388, y=172..180). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w1024-dpr1.5-s1": { v138Size: "462x210", kitSize: "462x210", changed: 429, v138Sha256: "5c8650af73455daf2b12d4271ba10868ae207c783cbcbcdc54a23b7d8b46da8e", kitSha256: "04ffa2f881e79a50baf295d26abaf6bef4eeeae48a0cd98669e192dee6722e49" },
      },
    },
    {
      id: "a112-composite-submitting-w1024-dpr1-5-s1-3",
      ruling: "A112; A29; A89; A50.1; A53; A73.1; A54.2: submitting w1024-dpr1.5-s1.3 composite (800 + 2 + 114 = 916 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 800 px (x=31..430, y=66..67); A89-class frame border seam phase: 2 px (x=7..454, y=67..67); A112: close-glyph raster phase at fractional DPR (A89 class): 114 px (x=397..415, y=29..45); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands. Throwaway local probe setting kit .j3-dialog-close to v1.38 color rgb(255, 162, 167) and border 0px none eliminated all 13 close value diffs (15 -> 2) while leaving kitSha256 byte-identical (a590e870364487cb1813e4c8a01174604446fc8f47f1ba70fe2b6401c9bf7b92) and all 114 closeGlyph pixels unchanged (maxChannelDelta 29; both sides draw closeGlyph SVG in rgb(244, 238, 238)), proving A112: close-glyph raster phase at fractional DPR (A89 class). Root/content line-height at s1.3 (27.04px vs 23.4px) is covered by A50.1/A53/A73(1) + D-061 (docs article.j3-prose 1.6 vs J3Provider calc(1.384615rem * 0.8125) = 23.4px; 0 changed px).",
      cause: "submitting w1024-dpr1.5-s1.3 fractional-DPR composite (800 + 2 + 114 = 916 px, 0 unassigned): A29 title line: 800 px (x=31..430, y=66..67); A89-class frame border seam phase: 2 px (x=7..454, y=67..67); A112: close-glyph raster phase at fractional DPR (A89 class): 114 px (x=397..415, y=29..45). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands. Throwaway local probe setting kit .j3-dialog-close to v1.38 color rgb(255, 162, 167) and border 0px none eliminated all 13 close value diffs (15 -> 2) while leaving kitSha256 byte-identical (a590e870364487cb1813e4c8a01174604446fc8f47f1ba70fe2b6401c9bf7b92) and all 114 closeGlyph pixels unchanged (maxChannelDelta 29; both sides draw closeGlyph SVG in rgb(244, 238, 238)), proving A112: close-glyph raster phase at fractional DPR (A89 class). Root/content line-height at s1.3 (27.04px vs 23.4px) is covered by A50.1/A53/A73(1) + D-061 (docs article.j3-prose 1.6 vs J3Provider calc(1.384615rem * 0.8125) = 23.4px; 0 changed px).",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w1024-dpr1.5-s1.3": { v138Size: "462x218", kitSize: "462x218", changed: 916, v138Sha256: "235364781805b4f3450c72264e29cf0858132fb91c72d669efb6b83a45daf401", kitSha256: "a590e870364487cb1813e4c8a01174604446fc8f47f1ba70fe2b6401c9bf7b92" },
      },
    },
    {
      id: "a112-composite-submitting-w1280-dpr1-5-s1",
      ruling: "A112; A29; A89; A54.2: submitting w1280-dpr1.5-s1 composite (400 + 2 = 402 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 400 px (x=31..430, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=142..142); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w1280-dpr1.5-s1 fractional-DPR composite (400 + 2 = 402 px, 0 unassigned): A29 title line: 400 px (x=31..430, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=142..142). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w1280-dpr1.5-s1": { v138Size: "462x210", kitSize: "462x210", changed: 402, v138Sha256: "8d8db71f3b3e35660482adac32383969691b6a3b0a770fbca37fdcdc1645742b", kitSha256: "2cdcc088aaad99c5d3acf81d0fa029b4266d9002dacb7401451bb05dbe501406" },
      },
    },
    {
      id: "a112-composite-submitting-w1280-dpr1-5-s1-3",
      ruling: "A112; A29; A89; A54.2: submitting w1280-dpr1.5-s1.3 composite (800 + 2 = 802 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 800 px (x=31..430, y=66..67); A89-class frame border seam phase: 2 px (x=7..454, y=67..67); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w1280-dpr1.5-s1.3 fractional-DPR composite (800 + 2 = 802 px, 0 unassigned): A29 title line: 800 px (x=31..430, y=66..67); A89-class frame border seam phase: 2 px (x=7..454, y=67..67). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w1280-dpr1.5-s1.3": { v138Size: "462x218", kitSize: "462x218", changed: 802, v138Sha256: "235364781805b4f3450c72264e29cf0858132fb91c72d669efb6b83a45daf401", kitSha256: "fbd949ae588851ec7f5d85f16e7195091a22ebcb1ca7c744b02cd146c8af6ed4" },
      },
    },
    {
      id: "a112-composite-submitting-w1440-dpr1-5-s1",
      ruling: "A112; A29; A89; A54.2: submitting w1440-dpr1.5-s1 composite (400 + 2 = 402 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 400 px (x=31..430, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=142..142); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w1440-dpr1.5-s1 fractional-DPR composite (400 + 2 = 402 px, 0 unassigned): A29 title line: 400 px (x=31..430, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=142..142). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w1440-dpr1.5-s1": { v138Size: "462x210", kitSize: "462x210", changed: 402, v138Sha256: "8d8db71f3b3e35660482adac32383969691b6a3b0a770fbca37fdcdc1645742b", kitSha256: "2cdcc088aaad99c5d3acf81d0fa029b4266d9002dacb7401451bb05dbe501406" },
      },
    },
    {
      id: "a112-composite-submitting-w1440-dpr1-5-s1-3",
      ruling: "A112; A29; A89; A54.2: submitting w1440-dpr1.5-s1.3 composite (800 + 2 = 802 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 800 px (x=31..430, y=66..67); A89-class frame border seam phase: 2 px (x=7..454, y=67..67); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w1440-dpr1.5-s1.3 fractional-DPR composite (800 + 2 = 802 px, 0 unassigned): A29 title line: 800 px (x=31..430, y=66..67); A89-class frame border seam phase: 2 px (x=7..454, y=67..67). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w1440-dpr1.5-s1.3": { v138Size: "462x218", kitSize: "462x218", changed: 802, v138Sha256: "235364781805b4f3450c72264e29cf0858132fb91c72d669efb6b83a45daf401", kitSha256: "fbd949ae588851ec7f5d85f16e7195091a22ebcb1ca7c744b02cd146c8af6ed4" },
      },
    },
    {
      id: "a112-composite-submitting-w412-dpr1-5-s0-8",
      ruling: "A112; A29; A89; A54.2: submitting w412-dpr1.5-s0.8 composite (412 + 2 = 414 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 412 px (x=25..436, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=124..124); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w412-dpr1.5-s0.8 fractional-DPR composite (412 + 2 = 414 px, 0 unassigned): A29 title line: 412 px (x=25..436, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=124..124). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w412-dpr1.5-s0.8": { v138Size: "462x192", kitSize: "462x192", changed: 414, v138Sha256: "a5931e5f84109e82ce917960fe7de76547c74ee17ed549fe78e66410bad096c1", kitSha256: "62676259b4230271a4e8144ffc4e799c5f7c900b6f4b67d3e27638bf3d121e73" },
      },
    },
    {
      id: "a112-composite-submitting-w412-dpr1-5-s1-15",
      ruling: "A112; A29; A89; A54.2: submitting w412-dpr1.5-s1.15 composite (412 + 72 = 484 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 412 px (x=25..436, y=66..66); A89-class Cancel border phase: 72 px (x=214..215, y=147..182); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w412-dpr1.5-s1.15 fractional-DPR composite (412 + 72 = 484 px, 0 unassigned): A29 title line: 412 px (x=25..436, y=66..66); A89-class Cancel border phase: 72 px (x=214..215, y=147..182). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w412-dpr1.5-s1.15": { v138Size: "462x201", kitSize: "462x201", changed: 484, v138Sha256: "0114853627d32182864be6937457513e4073cbed51cd024d2608d9ac15a46431", kitSha256: "bf5f7ca465917197bcf96211f43d25e74cc81f91af1e2449a5ec3beba2b26201" },
      },
    },
    {
      id: "a112-composite-submitting-w412-touch-dpr1-25-s0-8",
      ruling: "A112; A29; A89; A54.2: submitting w412-touch-dpr1.25-s0.8 composite (343 + 524 = 867 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 343 px (x=21..363, y=55..55); A89-class frame border seam phase: 524 px (x=6..379, y=103..153); measured maxChannelDelta 31; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w412-touch-dpr1.25-s0.8 fractional-DPR composite (343 + 524 = 867 px, 0 unassigned): A29 title line: 343 px (x=21..363, y=55..55); A89-class frame border seam phase: 524 px (x=6..379, y=103..153). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w412-touch-dpr1.25-s0.8": { v138Size: "385x160", kitSize: "385x160", changed: 867, v138Sha256: "3f5b75802981a9559d34df10ea5f90bad26e17d65324545e3de2cd63aa71f7a4", kitSha256: "93b7edf3ecc4b0eec86679f1e3e882baf3da6cbd78dadec8cce34f395ce9799e" },
      },
    },
    {
      id: "a112-composite-submitting-w412-touch-dpr1-25-s1",
      ruling: "A112; A29; A32.5; A54.2: submitting w412-touch-dpr1.25-s1 composite (343 + 12 = 355 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 343 px (x=21..363, y=55..55); A32.5 spinner arc: 12 px (x=321..333, y=134..138); measured maxChannelDelta 31; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w412-touch-dpr1.25-s1 fractional-DPR composite (343 + 12 = 355 px, 0 unassigned): A29 title line: 343 px (x=21..363, y=55..55); A32.5 spinner arc: 12 px (x=321..333, y=134..138). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w412-touch-dpr1.25-s1": { v138Size: "385x165", kitSize: "385x165", changed: 355, v138Sha256: "ea913df1450dee1029b7214b4e4f4ba446fdde87a90ac800d4d40707d5a75b57", kitSha256: "75d89bd28878a3f8b843709ced4631ed51391b85a47a5a6f6e3b153d46c854dc" },
      },
    },
    {
      id: "a112-composite-submitting-w412-touch-dpr1-25-s2",
      ruling: "A112; A29; A89; A54.2: submitting w412-touch-dpr1.25-s2 composite (343 + 31 = 374 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 343 px (x=21..363, y=105..105); A89-class Cancel border phase: 31 px (x=86..86, y=236..266); measured maxChannelDelta 31; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w412-touch-dpr1.25-s2 fractional-DPR composite (343 + 31 = 374 px, 0 unassigned): A29 title line: 343 px (x=21..363, y=105..105); A89-class Cancel border phase: 31 px (x=86..86, y=236..266). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w412-touch-dpr1.25-s2": { v138Size: "385x283", kitSize: "385x283", changed: 374, v138Sha256: "cdf5db358dc33c12922e104847419c7b3062ad350a4774e412a71f6dd9108ebe", kitSha256: "d4a0854857bc29cea3a9b08a6b4e8a4aedb1bdcf42e82d851123be5af68fe3b6" },
      },
    },
    {
      id: "a112-composite-submitting-w412-touch-dpr1-5-s0-8",
      ruling: "A112; A29; A89; A54.2: submitting w412-touch-dpr1.5-s0.8 composite (412 + 2 = 414 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 412 px (x=25..436, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=124..124); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w412-touch-dpr1.5-s0.8 fractional-DPR composite (412 + 2 = 414 px, 0 unassigned): A29 title line: 412 px (x=25..436, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=124..124). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w412-touch-dpr1.5-s0.8": { v138Size: "462x192", kitSize: "462x192", changed: 414, v138Sha256: "aef5bdce145e21651b71b9c1f6cae1797aa94badd1ccec70e633b664241e71f7", kitSha256: "45fd50ce474fe966ec34cfe25cfad911e69cddca600cabca1c5ddd1206e6d64b" },
      },
    },
    {
      id: "a112-composite-submitting-w412-touch-dpr1-5-s1-15",
      ruling: "A112; A29; A89; A54.2: submitting w412-touch-dpr1.5-s1.15 composite (412 + 72 = 484 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 412 px (x=25..436, y=66..66); A89-class Cancel border phase: 72 px (x=220..221, y=147..182); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w412-touch-dpr1.5-s1.15 fractional-DPR composite (412 + 72 = 484 px, 0 unassigned): A29 title line: 412 px (x=25..436, y=66..66); A89-class Cancel border phase: 72 px (x=220..221, y=147..182). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w412-touch-dpr1.5-s1.15": { v138Size: "462x201", kitSize: "462x201", changed: 484, v138Sha256: "36dbeac640c63cb5158ce9ef802cbdd22d4d474e00f7891b518ad5a678544b63", kitSha256: "ca7c9034b3fa154b0b2ae074648a1aced02960551f71d3c012629431eeeebd74" },
      },
    },
    {
      id: "a112-composite-submitting-w412-touch-dpr1-5-s2",
      ruling: "A112; A29; A89; A54.2: submitting w412-touch-dpr1.5-s2 composite (412 + 121 + 37 + 37 = 607 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 412 px (x=25..436, y=126..126); A89-class frame border seam phase: 121 px (x=7..7, y=7..127); A89-class Cancel border phase: 37 px (x=103..103, y=283..319); A89-class Confirm border phase: 37 px (x=442..442, y=283..319); measured maxChannelDelta 73; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w412-touch-dpr1.5-s2 fractional-DPR composite (412 + 121 + 37 + 37 = 607 px, 0 unassigned): A29 title line: 412 px (x=25..436, y=126..126); A89-class frame border seam phase: 121 px (x=7..7, y=7..127); A89-class Cancel border phase: 37 px (x=103..103, y=283..319); A89-class Confirm border phase: 37 px (x=442..442, y=283..319). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w412-touch-dpr1.5-s2": { v138Size: "462x339", kitSize: "462x339", changed: 607, v138Sha256: "726521f560c827f8d05cf05ad83edb7a207a4ae4aea50264954f230aa59b9cd9", kitSha256: "a17085e3e21e9feaa38d87b0774264d3d1d1845eb0f940b8c79d58f00edb99a5" },
      },
    },
  ],
};
