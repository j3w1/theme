// J3PageHeader against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 2 names one state, "default (layout only)". The v1.38 page draws J3PageHeader three times: the live
// Example (title "Shipments", count 8, level 2, a Refresh action), and the same header at level 3 in the Examples and
// States cards. The tool passes one prop set per description, so the description compares the live Example, the
// documented markup at its documented props, which is also the one level 2 header with its title line. Its frame
// (.example-frame > .usage-spec, html:5651-5652) is page layout (ruling A15): it stretches the header to the frame's
// content width and sets the frame's own text size. The kit fixture applies that width for the viewport, measured in
// Chromium on the pinned page (the same at every DPR and text scale); the kit header sets its own text.
//
// Both sides draw the count as a J3Badge between the title and the actions. Parts are selected by structure, which both
// sides share: the title, the count badge, the actions box (the last child) and its button.
const live = '#example .example-frame > .usage-spec > .j3-page-head';
const kit = "#parity-page-header";
const A23_1 = "A23.1 (A66): the docs page wraps the specimen in .j3-prose, whose h2 rule adds 8 px padding-bottom to its title (Chromium: h2 padding-bottom 8px, h2::after content none), so the title box is 8 px taller and the header taller with it (root 34.71875 vs 32 at scale 0.8, 39.390625 vs 32 at scale 1, 42.90625 vs 34.90625 at scale 1.15, 46.421875 vs 38.421875 at scale 1.3, 62.796875 vs 54.796875 at scale 2)";
const A23_1_CAUSE = "v1.38's docs prose padding leaks into the page-head specimen (A15/A23).";
const A29_TITLE = "A29: at 1.25 and 1.5 dppx v1.38 draws the title line unscaled, 1 CSS px thick (1.25 or 1.5 device px of coverage), whereas the kit scales it to 1 device pixel of coverage (A29)";
const A23_1_A29_CAUSE = "v1.38's docs prose padding leaks into the page-head specimen (A15/A23) and draws an unscaled 1 CSS px title line at 1.25/1.5 DPR where the kit draws a 1-device-pixel hairline (A29).";
const A23_1_TRIGGER = "permanent";

export default {
  id: "j3pageheader",
  route: "/components/j3pageheader/",
  v138: { hash: "j3pageheader" },
  kit: {
    fixture: "/tests/browser/parity-page.ts",
    component: "J3PageHeader",
    props: {
      id: "parity-page-header", level: 2,
      // The v1.38 Example frame's content width in CSS px at each viewport of the Job C matrix ("412-touch": 412 px with
      // touch). Page layout, applied by the fixture.
      cell: { 1600: 734, 1440: 734, 1280: 734, 1024: 714, 412: 366, "412-touch": 362 },
    },
    copy: {
      title: { part: "title", text: true },
      count: { part: "badge", text: true },
      action: { part: "button", text: true },
    },
  },
  parts: {
    root: ":scope",
    title: ":scope > div > h2",
    badge: ":scope > .j3-badge",
    actions: ":scope > div:last-child",
    button: ":scope > div:last-child > button",
  },
  states: {
    rest: { inventory: "default (layout only)", drive: "rest", v138: live, kit },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  allow: [
    // A23.1: v1.38's docs article wraps every specimen in .j3-prose, whose :is(.j3-prose h2, ...) rule leaks 8 px
    // padding-bottom onto the specimen's h2 (its ::after is content none there); the kit's 0 px padding-bottom is right.
    { id: "a23-1-title-padding-bottom", ruling: A23_1, cause: A23_1_CAUSE, removalTrigger: A23_1_TRIGGER, state: "rest", part: "title", property: "padding-bottom", v138: "8px", kit: "0px" },
    { id: "a23-1-title-height-s0-8", ruling: A23_1, cause: A23_1_CAUSE, removalTrigger: A23_1_TRIGGER, state: "rest", scale: 0.8, part: "title", property: "height", v138: 26.71875, kit: 18.71875 },
    { id: "a23-1-title-height-s1", ruling: A23_1, cause: A23_1_CAUSE, removalTrigger: A23_1_TRIGGER, state: "rest", scale: 1, part: "title", property: "height", v138: 31.390625, kit: 23.390625 },
    { id: "a23-1-title-height-s1-15", ruling: A23_1, cause: A23_1_CAUSE, removalTrigger: A23_1_TRIGGER, state: "rest", scale: 1.15, part: "title", property: "height", v138: 34.90625, kit: 26.90625 },
    { id: "a23-1-title-height-s1-3", ruling: A23_1, cause: A23_1_CAUSE, removalTrigger: A23_1_TRIGGER, state: "rest", scale: 1.3, part: "title", property: "height", v138: 38.421875, kit: 30.421875 },
    { id: "a23-1-title-height-s2", ruling: A23_1, cause: A23_1_CAUSE, removalTrigger: A23_1_TRIGGER, state: "rest", scale: 2, part: "title", property: "height", v138: 54.796875, kit: 46.796875 },
    { id: "a23-1-root-height-s0-8", ruling: A23_1, cause: A23_1_CAUSE, removalTrigger: A23_1_TRIGGER, state: "rest", scale: 0.8, part: "root", property: "height", v138: 34.71875, kit: 32 },
    { id: "a23-1-root-height-s1", ruling: A23_1, cause: A23_1_CAUSE, removalTrigger: A23_1_TRIGGER, state: "rest", scale: 1, part: "root", property: "height", v138: 39.390625, kit: 32 },
    { id: "a23-1-root-height-s1-15", ruling: A23_1, cause: A23_1_CAUSE, removalTrigger: A23_1_TRIGGER, state: "rest", scale: 1.15, part: "root", property: "height", v138: 42.90625, kit: 34.90625 },
    { id: "a23-1-root-height-s1-3", ruling: A23_1, cause: A23_1_CAUSE, removalTrigger: A23_1_TRIGGER, state: "rest", scale: 1.3, part: "root", property: "height", v138: 46.421875, kit: 38.421875 },
    { id: "a23-1-root-height-s2", ruling: A23_1, cause: A23_1_CAUSE, removalTrigger: A23_1_TRIGGER, state: "rest", scale: 2, part: "root", property: "height", v138: 62.796875, kit: 54.796875 },
    // Pixels of the same A23.1 difference (taller v1.38 crop from .j3-prose h2 8 px padding-bottom).
    { id: "a23-1-integer-dpr-pixels", ruling: A23_1, cause: A23_1_CAUSE, removalTrigger: A23_1_TRIGGER, state: "rest", pixels: {
      "w1024-dpr1-s0.8": { v138Size: "722x42", kitSize: "722x40", changed: 3997, v138Sha256: "214e716da8798fb8f9f3dcbbbc377f5b881e6caba159295f521e06acbf78e501", kitSha256: "5a429afab4211bfd435f06f5aa1f12c3533e4b507c24743d7f5bbce8776919a7" },
      "w1024-dpr1-s1": { v138Size: "722x47", kitSize: "722x40", changed: 6519, v138Sha256: "2445016ea072e88f0389312c0435e3c1ee4e03de05573691ed368e0ff83f20da", kitSha256: "ccb46f5cd0104f7475c3f6d5e5cfb5e5dfa49bc9b6cc5c1fd7d352c6c34df1d5" },
      "w1024-dpr1-s1.15": { v138Size: "722x50", kitSize: "722x42", changed: 7372, v138Sha256: "4265e9edc02a76bac71ae456df5896d7854bac20805d4707dc15de65f37264ac", kitSha256: "78a2769c7dff22f4d479478f5e6220f595c7117bdb5b830b5e6e18ce1eee689f" },
      "w1024-dpr1-s1.3": { v138Size: "722x54", kitSize: "722x46", changed: 7435, v138Sha256: "88fe91946fcca11f9bc16f4452ab689bd88e941c115b6254a550c3cfbe9b9c40", kitSha256: "84d536d47e0d5d37c5f6b9c410595830241c3be7e39a83764054f100ce0bdb94" },
      "w1024-dpr1-s2": { v138Size: "722x70", kitSize: "722x62", changed: 8032, v138Sha256: "e939f58c7abebc2c36cced2b5f090a9acd1fa364450f15bafdaf4a124d9d641c", kitSha256: "46bf429ca4385ca07d6896bc8d23bc533a93ee922e1048a1342c97088e5caf0c" },
      "w1024-dpr2-s0.8": { v138Size: "1444x84", kitSize: "1444x80", changed: 12508, v138Sha256: "9b3c31d0e532003dbf276a275860a0f4c6024d0524cb5490c780ee04dcfebbe9", kitSha256: "64a5754d7c7340970a3e402b445b8e693d9bec1c7c02aacdf5bf4de6ba80fde4" },
      "w1024-dpr2-s1": { v138Size: "1444x94", kitSize: "1444x80", changed: 24083, v138Sha256: "ef3977dcb92bfe01142f2aa9f980a0f28e8fabc4b923f42136d9bbff679bf411", kitSha256: "d0a50db0d3087bb32545c0910863c99008eb80a59ce57a5b5781ed0a5ee06d10" },
      "w1024-dpr2-s1.15": { v138Size: "1444x100", kitSize: "1444x84", changed: 27550, v138Sha256: "c9134032392d8e9677d099c4a2b0522da0bf2260bf42c988689490ed71157da5", kitSha256: "8d785fe3f1203032a4deb27f87f98a5ebaa8c62d79c0ec5bdafb0026e2b4847f" },
      "w1024-dpr2-s1.3": { v138Size: "1444x108", kitSize: "1444x92", changed: 27926, v138Sha256: "8d359ac94ea6c8d5d6ba6625959baee69717b06c6278c6479e7d83dde01edd87", kitSha256: "b268370d781f7cee13e94d1c50585572bcfea5eb7170b620f3bea29f3278074a" },
      "w1024-dpr2-s2": { v138Size: "1444x140", kitSize: "1444x124", changed: 30166, v138Sha256: "f1043564cf6ac4fed0b93398ffe0363f00efed9bbb8fb45a91c5561d3ffa2a56", kitSha256: "abaf3150d7b587771b490f17c2645463acf2561948eb1ea6f5d5e88784e1380f" },
      "w1280-dpr1-s0.8": { v138Size: "742x42", kitSize: "742x40", changed: 4077, v138Sha256: "b12b466b07d95c6393892af8774dd5fb29b1164d3a113132be49fca141058652", kitSha256: "c7239270d8699b078fa18ea85ea86233cf4547b04f61c801e4e9dff86c456198" },
      "w1280-dpr1-s1": { v138Size: "742x47", kitSize: "742x40", changed: 6679, v138Sha256: "f972232e3a3cf316f8a7b7d32aa641ac05a565b00117014e06c4da21d37005bb", kitSha256: "e552fdee7b277ea57aaf3ca04a2eb1215b73a30bcdb5e41a54a3a2398ace9b7a" },
      "w1280-dpr1-s1.15": { v138Size: "742x50", kitSize: "742x42", changed: 7552, v138Sha256: "4ea1beee1052c0ab0aee65a67356e7753efb618a81a6f87af61201d08f660cce", kitSha256: "966885187ff7b90d1462f94e1e4990cfbd2346f9b620d95dce4b753a2eebd37e" },
      "w1280-dpr1-s1.3": { v138Size: "742x54", kitSize: "742x46", changed: 7615, v138Sha256: "f3e1c822638803a2ef02bbf5e5043e67cd03d1c806cf9d9f4462490e71da1b6a", kitSha256: "f8f32c71dc6c884056e2d0b4a3f04705eedaf2f74d16728ff75ddf5bc31b7bdd" },
      "w1280-dpr1-s2": { v138Size: "742x70", kitSize: "742x62", changed: 8212, v138Sha256: "5926a6bc54a595caec5265efd175f27c9af51a852c6ec94b696c2a9140eb4d5f", kitSha256: "ffd188783253990a6e5bd567834dc9d9c58a2d1c9225bf917fedcb5c573d9a66" },
      "w1280-dpr2-s0.8": { v138Size: "1484x84", kitSize: "1484x80", changed: 12748, v138Sha256: "e3cc64ecda94b901539def2ea20ad7c43303bf03962419a774f5a58d873e7ae8", kitSha256: "a5a571c8dd38d7f29341b3f77e3272af643082d7329f4890ed041551d80ddee0" },
      "w1280-dpr2-s1": { v138Size: "1484x94", kitSize: "1484x80", changed: 24683, v138Sha256: "3fef80eefa252553f7da4aea752671cd3db7970fbd51f77d76aa54c373a5f7bf", kitSha256: "594284c55d172edefebd4f166698f4479d60b4ce4e4d6bd19d26269962be78e5" },
      "w1280-dpr2-s1.15": { v138Size: "1484x100", kitSize: "1484x84", changed: 28230, v138Sha256: "c34ad9cb089a6912cce8f5f3f12c5bb88c3656a62cd7be2439bf16f2d713874e", kitSha256: "455cafece2fd7378b868ab7470ec2229d439914ee1fbad23bdea0d00a9563bb5" },
      "w1280-dpr2-s1.3": { v138Size: "1484x108", kitSize: "1484x92", changed: 28606, v138Sha256: "27be69a16917626620171a0f1a7f6af73aa6264327369c4808922ebd1b7b8f46", kitSha256: "c96f934a5f99648ac96fed9182969d42751862cf7bc89973d2e4e99f16d55a6e" },
      "w1280-dpr2-s2": { v138Size: "1484x140", kitSize: "1484x124", changed: 30846, v138Sha256: "37aea056e12492439ce55106281b00bb5c1dcb22e0ccb4f1690dca6b01aef9de", kitSha256: "fe27695a49a883746f1208785f96f986468fb7350b5f81a9d45838a35a6c6239" },
      "w1440-dpr1-s0.8": { v138Size: "742x42", kitSize: "742x40", changed: 4077, v138Sha256: "b12b466b07d95c6393892af8774dd5fb29b1164d3a113132be49fca141058652", kitSha256: "c7239270d8699b078fa18ea85ea86233cf4547b04f61c801e4e9dff86c456198" },
      "w1440-dpr1-s1": { v138Size: "742x47", kitSize: "742x40", changed: 6679, v138Sha256: "f972232e3a3cf316f8a7b7d32aa641ac05a565b00117014e06c4da21d37005bb", kitSha256: "e552fdee7b277ea57aaf3ca04a2eb1215b73a30bcdb5e41a54a3a2398ace9b7a" },
      "w1440-dpr1-s1.15": { v138Size: "742x50", kitSize: "742x42", changed: 7552, v138Sha256: "4ea1beee1052c0ab0aee65a67356e7753efb618a81a6f87af61201d08f660cce", kitSha256: "966885187ff7b90d1462f94e1e4990cfbd2346f9b620d95dce4b753a2eebd37e" },
      "w1440-dpr1-s1.3": { v138Size: "742x54", kitSize: "742x46", changed: 7615, v138Sha256: "f3e1c822638803a2ef02bbf5e5043e67cd03d1c806cf9d9f4462490e71da1b6a", kitSha256: "f8f32c71dc6c884056e2d0b4a3f04705eedaf2f74d16728ff75ddf5bc31b7bdd" },
      "w1440-dpr1-s2": { v138Size: "742x70", kitSize: "742x62", changed: 8212, v138Sha256: "5926a6bc54a595caec5265efd175f27c9af51a852c6ec94b696c2a9140eb4d5f", kitSha256: "ffd188783253990a6e5bd567834dc9d9c58a2d1c9225bf917fedcb5c573d9a66" },
      "w1440-dpr2-s0.8": { v138Size: "1484x84", kitSize: "1484x80", changed: 12748, v138Sha256: "e3cc64ecda94b901539def2ea20ad7c43303bf03962419a774f5a58d873e7ae8", kitSha256: "a5a571c8dd38d7f29341b3f77e3272af643082d7329f4890ed041551d80ddee0" },
      "w1440-dpr2-s1": { v138Size: "1484x94", kitSize: "1484x80", changed: 24683, v138Sha256: "3fef80eefa252553f7da4aea752671cd3db7970fbd51f77d76aa54c373a5f7bf", kitSha256: "594284c55d172edefebd4f166698f4479d60b4ce4e4d6bd19d26269962be78e5" },
      "w1440-dpr2-s1.15": { v138Size: "1484x100", kitSize: "1484x84", changed: 28230, v138Sha256: "c34ad9cb089a6912cce8f5f3f12c5bb88c3656a62cd7be2439bf16f2d713874e", kitSha256: "455cafece2fd7378b868ab7470ec2229d439914ee1fbad23bdea0d00a9563bb5" },
      "w1440-dpr2-s1.3": { v138Size: "1484x108", kitSize: "1484x92", changed: 28606, v138Sha256: "27be69a16917626620171a0f1a7f6af73aa6264327369c4808922ebd1b7b8f46", kitSha256: "c96f934a5f99648ac96fed9182969d42751862cf7bc89973d2e4e99f16d55a6e" },
      "w1440-dpr2-s2": { v138Size: "1484x140", kitSize: "1484x124", changed: 30846, v138Sha256: "37aea056e12492439ce55106281b00bb5c1dcb22e0ccb4f1690dca6b01aef9de", kitSha256: "fe27695a49a883746f1208785f96f986468fb7350b5f81a9d45838a35a6c6239" },
      "w1600-dpr1-s0.8": { v138Size: "742x42", kitSize: "742x40", changed: 4077, v138Sha256: "b12b466b07d95c6393892af8774dd5fb29b1164d3a113132be49fca141058652", kitSha256: "c7239270d8699b078fa18ea85ea86233cf4547b04f61c801e4e9dff86c456198" },
      "w1600-dpr1-s1": { v138Size: "742x47", kitSize: "742x40", changed: 6679, v138Sha256: "f972232e3a3cf316f8a7b7d32aa641ac05a565b00117014e06c4da21d37005bb", kitSha256: "e552fdee7b277ea57aaf3ca04a2eb1215b73a30bcdb5e41a54a3a2398ace9b7a" },
      "w1600-dpr1-s2": { v138Size: "742x70", kitSize: "742x62", changed: 8212, v138Sha256: "5926a6bc54a595caec5265efd175f27c9af51a852c6ec94b696c2a9140eb4d5f", kitSha256: "ffd188783253990a6e5bd567834dc9d9c58a2d1c9225bf917fedcb5c573d9a66" },
      "w1600-dpr2-s0.8": { v138Size: "1484x84", kitSize: "1484x80", changed: 12748, v138Sha256: "e3cc64ecda94b901539def2ea20ad7c43303bf03962419a774f5a58d873e7ae8", kitSha256: "a5a571c8dd38d7f29341b3f77e3272af643082d7329f4890ed041551d80ddee0" },
      "w1600-dpr2-s1": { v138Size: "1484x94", kitSize: "1484x80", changed: 24683, v138Sha256: "3fef80eefa252553f7da4aea752671cd3db7970fbd51f77d76aa54c373a5f7bf", kitSha256: "594284c55d172edefebd4f166698f4479d60b4ce4e4d6bd19d26269962be78e5" },
      "w1600-dpr2-s2": { v138Size: "1484x140", kitSize: "1484x124", changed: 30846, v138Sha256: "37aea056e12492439ce55106281b00bb5c1dcb22e0ccb4f1690dca6b01aef9de", kitSha256: "fe27695a49a883746f1208785f96f986468fb7350b5f81a9d45838a35a6c6239" },
      "w412-dpr1-s0.8": { v138Size: "374x42", kitSize: "374x40", changed: 2605, v138Sha256: "5770f3f9d8b0f30946ecb9392caa3a8b1a3bd7e8ec939f082861136c963e13d7", kitSha256: "8e2bd473bf7d628e7be94a793aebfcf3a9925a7acc830580d2134ba566ed492e" },
      "w412-dpr1-s1": { v138Size: "374x47", kitSize: "374x40", changed: 3735, v138Sha256: "d2271b51ecee5afec7c37177c902cac088e0ed84c640435e127d76eec9bd9fa4", kitSha256: "943d2a5c6d377422384a6d665b3848f26c91b456b7816753de7f5bf9f39cbf9b" },
      "w412-dpr1-s1.15": { v138Size: "374x50", kitSize: "374x42", changed: 4240, v138Sha256: "5d2008bd5a5d2b3964e388de5392bed60962f55ea69b0f2b13fee3ec20946106", kitSha256: "e15b7964a6d64bb0fa3136a8b783556468cac01f3b0820fed3721f5de3e47023" },
      "w412-dpr1-s1.3": { v138Size: "374x54", kitSize: "374x46", changed: 4303, v138Sha256: "8ba3a70a2150fa54974ccb1609a01a3cb5534637b6bd5ba5c5291c8e5aa7663c", kitSha256: "2b381462b9e4fcafd0315a469f1da9fd07fc95210eae4c4f62f60b5d06d3e790" },
      "w412-dpr1-s2": { v138Size: "374x70", kitSize: "374x62", changed: 4900, v138Sha256: "9eac2c4ecccad3cec5502469182938dd69b94ef16d5924583c54b630c113185e", kitSha256: "8b0f266f59f9a702dae036fe8c1bbc22a319835a5b3d88f947367fd4c359758d" },
      "w412-dpr2-s0.8": { v138Size: "748x84", kitSize: "748x80", changed: 8332, v138Sha256: "b1d1e62dbecbb8ffed57838057d23e14def6fcd1ab760b25eef046e4797823b9", kitSha256: "c5ee608d8043f26deaf11382cab78ecea19ca1b806877796d9389882799d8b12" },
      "w412-dpr2-s1": { v138Size: "748x94", kitSize: "748x80", changed: 13787, v138Sha256: "d45d03886c20d611f10fed60376231514fb00f9025e84f759b1872f3e76cf26a", kitSha256: "2802332384289e94b8db783ad06769359055c80d733ba8202468da012cb77965" },
      "w412-dpr2-s1.15": { v138Size: "748x100", kitSize: "748x84", changed: 15718, v138Sha256: "a09ee871e31c3c15b1a847d548ca665cd640a44d065b50d399c054dbcf5e4ff2", kitSha256: "4cfdf76812065036b893da5565d5748cdfb60ad0957bad358654c38a135578bc" },
      "w412-dpr2-s1.3": { v138Size: "748x108", kitSize: "748x92", changed: 16082, v138Sha256: "6b11bf8c99d8163ad7c05446c46ce3bcd0e596e5f21d2d67e8e740553c9774a8", kitSha256: "84c5ac01131e2e26f6b7f2b410cc2a65ea16e74907274168ab5a11d0e8e0c413" },
      "w412-dpr2-s2": { v138Size: "748x140", kitSize: "748x124", changed: 18334, v138Sha256: "e61091f7f6ca4bfa7960958b1c594ba2b437ead46962bde40faeefc334500c91", kitSha256: "81698a61aef56f57c606c423b8d07e9132b46534eed268139487b178b72f50db" },
      "w412-touch-dpr1-s0.8": { v138Size: "370x42", kitSize: "370x40", changed: 2589, v138Sha256: "371aecacf2085c2eabaec5be25aa6b9df10334938c3467f4013b94ab2c431e47", kitSha256: "98429f3a362790e4eb9904b209792044e0531d1e39e129935da01c9335da09df" },
      "w412-touch-dpr1-s1": { v138Size: "370x47", kitSize: "370x40", changed: 3703, v138Sha256: "ae043fa25f1b94ea9cc12a9e04e8b01253c83e1df81be9634b946fe28a443ab0", kitSha256: "4eca003e090dd50db067bf70fe28335d1116ad2d5f21f6d0f960a8b2fc485dcc" },
      "w412-touch-dpr1-s1.15": { v138Size: "370x50", kitSize: "370x42", changed: 4204, v138Sha256: "dfc562fd61d040464f080fd477a8e7e989f9f990d7132291744ab76f4ece50a6", kitSha256: "949029d1cbca4121c2a531d003ac77d590d1c8fefbf25d3c6e577d4952394716" },
      "w412-touch-dpr1-s1.3": { v138Size: "370x54", kitSize: "370x46", changed: 4267, v138Sha256: "ea6642a240a06f548d8eeb3f8e21025b1ebd1103d14ad65a29de02e65e74f1b6", kitSha256: "b7b28e804e48772bdaf6586081b495253533cd9c7097424e4106836a1ebc8797" },
      "w412-touch-dpr1-s2": { v138Size: "370x70", kitSize: "370x62", changed: 4864, v138Sha256: "5a915c42aa06c8d46a00da3b19bb1ad70cf26a4a8ff0fa5929f4f255a2f55245", kitSha256: "1281314ea47f0383ffebd755d0e250c536bee172cb2c834b7207c33571812427" },
      "w412-touch-dpr2-s0.8": { v138Size: "740x84", kitSize: "740x80", changed: 8284, v138Sha256: "0d2b3acacb991621457fc48f10f99e4d99e2838f2a478771cdafea5701366036", kitSha256: "f154e825cc54de26bbeea370c01fbc36c8c0b13d53b8b3476a11fdd95c57343f" },
      "w412-touch-dpr2-s1": { v138Size: "740x94", kitSize: "740x80", changed: 13667, v138Sha256: "a5dace9fe24cb9869102673627f2e39096fdb069ca2630493793cfe0e395efe0", kitSha256: "c19d3bddad858cf152520f925c0f294c42c966c7d7b6abd81fc381e14f86dd65" },
      "w412-touch-dpr2-s1.15": { v138Size: "740x100", kitSize: "740x84", changed: 15582, v138Sha256: "b968f33217f52630e684c74d6e649e452e218aa8d4b55e2abf75eab2887fec09", kitSha256: "166e98f1e509bd6c41611f9c7556234350daa7da650fb90dc638604f79612149" },
      "w412-touch-dpr2-s1.3": { v138Size: "740x108", kitSize: "740x92", changed: 15946, v138Sha256: "936ff0d9a87c1c8853d0e0fa6b2117e257b313dc4f98c076a052e6ce259a6a9b", kitSha256: "e49d9b08692b68b658f8478f1854764e8835c86a916f54da1d4be3497891a776" },
      "w412-touch-dpr2-s2": { v138Size: "740x140", kitSize: "740x124", changed: 18198, v138Sha256: "b33f7f12ced8b5aebc12be0a623859a4a74e590316e397d2623bb605d9e12bd0", kitSha256: "166dc8d8e5fbcf48c2cb7768dc46dc0c7fd5d70dda52e901deb4ce337878f596" },
    } },
    // The same A23.1 difference at 1.25 and 1.5 dppx also holds A29's unscaled v1.38 title line: both rulings, each with its
    // own removal condition.
    { id: "a23-1-a29-fractional-dpr-pixels", ruling: `${A23_1}; ${A29_TITLE}`, cause: A23_1_A29_CAUSE, removalTrigger: A23_1_TRIGGER, state: "rest", pixels: {
      "w1024-dpr1.25-s0.8": { v138Size: "903x53", kitSize: "903x50", changed: 7210, v138Sha256: "62b59f993c83edb10f6ffaff1f177750663cc8c60c0509d702b071fd798f1f11", kitSha256: "983723833cf3cb9c2e5aa39c7851418eb0d25016aacbfd4a9100d35f27dc0933" },
      "w1024-dpr1.25-s1": { v138Size: "903x59", kitSize: "903x50", changed: 10444, v138Sha256: "21fffbdad772d1af0277cba50bf75d342c5e0e0dac5f73525b97ac308279de8a", kitSha256: "08cf2c0e6320dd9b16924ec3830a1727967373c85b08d4d529254711839d2e11" },
      "w1024-dpr1.25-s1.15": { v138Size: "903x63", kitSize: "903x53", changed: 12455, v138Sha256: "728bc1c496d7ab5d3b39e180fa234c6ffa0703c89fe96da5380f7edce4c5847e", kitSha256: "f3fe57ccb3595eaee4a5f7884e659224117b244203f7fa6a092c6a79b07fb28b" },
      "w1024-dpr1.25-s1.3": { v138Size: "903x68", kitSize: "903x58", changed: 12685, v138Sha256: "6d13b27538b5584509451be0e53819b1bcadc650002872b1fe6ac51f5c26afb9", kitSha256: "1db73c8454034d9b5f1241422001390f39c07b00cb7e5af9f31b90c988333f09" },
      "w1024-dpr1.25-s2": { v138Size: "903x88", kitSize: "903x78", changed: 13651, v138Sha256: "eab52c2281b84dce9d3fe457e29c8feaa496ab8cff317e9527ffbc5439c99a08", kitSha256: "0958216fbc8fd98c7395f21219ef531a303c3150612f38aad47049a92c949337" },
      "w1024-dpr1.5-s0.8": { v138Size: "1083x63", kitSize: "1083x60", changed: 8852, v138Sha256: "e48114a38e28de71ce41acb486e0f3f164275a73d17342e2ffa2325eac665292", kitSha256: "f5648a68d398a387de05ea5cb50a9e6bb37a56fba05ba0635310faf3f0afad42" },
      "w1024-dpr1.5-s1": { v138Size: "1083x71", kitSize: "1083x60", changed: 14804, v138Sha256: "9a4fe1fbce7d0d7432801074670641f77856d345ffe8d1efadafdf855be67350", kitSha256: "808e21a3804aae565ac028a99e071435ad409fee308f5015e9bdd930907f005d" },
      "w1024-dpr1.5-s1.15": { v138Size: "1083x75", kitSize: "1083x63", changed: 17200, v138Sha256: "f542881bcc0f12bac70e3319d4bacd72f762dd3eb9ec7d56ee8f68f24cb09e6c", kitSha256: "dc7d91e55fabfcbf1ea62eb1e170c1e218f2cc50b79cde061d43b27e726bb0bc" },
      "w1024-dpr1.5-s1.3": { v138Size: "1083x81", kitSize: "1083x69", changed: 16390, v138Sha256: "4cb1bac250d6f2f2d2b21ea3d1a02298b7605358bd5431b34369ca73cf2cc101", kitSha256: "94c1663cdfaba327cb6b3c103b0cec595beffe9dc1e55909ba04956dec2fb388" },
      "w1024-dpr1.5-s2": { v138Size: "1083x105", kitSize: "1083x93", changed: 17659, v138Sha256: "b6e6e35061743f6538877840bc7f9b76f704aacafba9e0ada9146bcaed87bb6a", kitSha256: "13017fc730a08238b01ac8e644ab19b07b8c732a81deabb1e0f77ed73213a8e0" },
      "w1280-dpr1.25-s0.8": { v138Size: "928x53", kitSize: "928x50", changed: 7360, v138Sha256: "6af3a56704682f35b5eda1ad8b26c31fb257965edec2b3d3c5456f8b6d4022a0", kitSha256: "690b00b01187189c0cd01a965848f31de4ab64fd316f52defaafc41cb2a9c38c" },
      "w1280-dpr1.25-s1": { v138Size: "928x59", kitSize: "928x50", changed: 10694, v138Sha256: "1381ac116b80b763a0dadad6cc9cbedd22e4179d57dde545c0d871c37d8818e4", kitSha256: "d99bd8a33d2877a9a64a163b6faefd84006d5780cc9713ab0951e1da482168ac" },
      "w1280-dpr1.25-s1.15": { v138Size: "928x63", kitSize: "928x53", changed: 12755, v138Sha256: "40fb81109ae7182994fc69f920c00d69d5a9235af903efc754a0cc8eceef806e", kitSha256: "64ee48e370870b6295799975c4c2831887a94c62226d7cf4b779f3e397dba594" },
      "w1280-dpr1.25-s1.3": { v138Size: "928x68", kitSize: "928x58", changed: 12985, v138Sha256: "d6a238762bf53ab4be055a5ce9f9d50fac2f255ac76d541c56ade56b8eeb3743", kitSha256: "fcc8bc7ec05b4e6e498e8917586a3381f291c1b4763df3856c4238c8c631f38d" },
      "w1280-dpr1.25-s2": { v138Size: "928x88", kitSize: "928x78", changed: 13951, v138Sha256: "350ef29b98f55e832cc444fa5ccfecb8456b71c57c608344fc8360d41d84a42c", kitSha256: "b8c9a6333ba086d21a839d4ebf289b8802c3a28f85fa19af763c7d59831e9b2e" },
      "w1280-dpr1.5-s0.8": { v138Size: "1113x63", kitSize: "1113x60", changed: 9032, v138Sha256: "45718fa8a7e0457f4a090d2d1ef11ea438d6e4508573fc331ca436c9ce7aabea", kitSha256: "fcf3092683956f407f60d54d2e62628b8d655110c0f31c6040fdb3a358987a98" },
      "w1280-dpr1.5-s1": { v138Size: "1113x71", kitSize: "1113x60", changed: 15164, v138Sha256: "67922a69a4c6eee334d0f6dc1ab481d106aa79ff9a35d1e4733861d396a9eeee", kitSha256: "549bb063e5beca688083eab1a3a4c3de5ea4f7465daf0f8899404358e08614ed" },
      "w1280-dpr1.5-s1.15": { v138Size: "1113x75", kitSize: "1113x63", changed: 17620, v138Sha256: "360b8fb4af9d6a68e46877eb8412447a7f16ba5aa7efe6da66c87f2c751d1725", kitSha256: "2dc6335b40bb4321455a0f49affde511af4486ae0851e77c5ae48a88b10bf5ac" },
      "w1280-dpr1.5-s1.3": { v138Size: "1113x81", kitSize: "1113x69", changed: 16780, v138Sha256: "8478755e82c3d07277ae61dc6b65cf133f1c7fe49eeb9bf556346a154ce63792", kitSha256: "1412836fcfe431422c1744809123d4beceac44fa8430bda1e04dab0c5ac1991f" },
      // Re-pinned after #396 (A59b scroll layer on the kit fixture moved kitSha256 and reduced changed px from 20810 to 18049).
      "w1280-dpr1.5-s2": { v138Size: "1113x105", kitSize: "1113x93", changed: 18049, v138Sha256: "f0b43e5ad12ab330353aedd7f766aef3ad6ecaa52c1b5005332f925d617c9deb", kitSha256: "f4f2581f85ded4971c4ce457aaa454dba3f7de3838f3a0bab2be67f1e8f1130a" },
      "w1440-dpr1.25-s0.8": { v138Size: "928x53", kitSize: "928x50", changed: 7360, v138Sha256: "6af3a56704682f35b5eda1ad8b26c31fb257965edec2b3d3c5456f8b6d4022a0", kitSha256: "690b00b01187189c0cd01a965848f31de4ab64fd316f52defaafc41cb2a9c38c" },
      "w1440-dpr1.25-s1": { v138Size: "928x59", kitSize: "928x50", changed: 10694, v138Sha256: "1381ac116b80b763a0dadad6cc9cbedd22e4179d57dde545c0d871c37d8818e4", kitSha256: "d99bd8a33d2877a9a64a163b6faefd84006d5780cc9713ab0951e1da482168ac" },
      "w1440-dpr1.25-s1.15": { v138Size: "928x63", kitSize: "928x53", changed: 12755, v138Sha256: "40fb81109ae7182994fc69f920c00d69d5a9235af903efc754a0cc8eceef806e", kitSha256: "64ee48e370870b6295799975c4c2831887a94c62226d7cf4b779f3e397dba594" },
      "w1440-dpr1.25-s1.3": { v138Size: "928x68", kitSize: "928x58", changed: 12985, v138Sha256: "d6a238762bf53ab4be055a5ce9f9d50fac2f255ac76d541c56ade56b8eeb3743", kitSha256: "fcc8bc7ec05b4e6e498e8917586a3381f291c1b4763df3856c4238c8c631f38d" },
      "w1440-dpr1.25-s2": { v138Size: "928x88", kitSize: "928x78", changed: 13951, v138Sha256: "350ef29b98f55e832cc444fa5ccfecb8456b71c57c608344fc8360d41d84a42c", kitSha256: "b8c9a6333ba086d21a839d4ebf289b8802c3a28f85fa19af763c7d59831e9b2e" },
      "w1440-dpr1.5-s0.8": { v138Size: "1113x63", kitSize: "1113x60", changed: 9032, v138Sha256: "45718fa8a7e0457f4a090d2d1ef11ea438d6e4508573fc331ca436c9ce7aabea", kitSha256: "fcf3092683956f407f60d54d2e62628b8d655110c0f31c6040fdb3a358987a98" },
      "w1440-dpr1.5-s1": { v138Size: "1113x71", kitSize: "1113x60", changed: 15164, v138Sha256: "67922a69a4c6eee334d0f6dc1ab481d106aa79ff9a35d1e4733861d396a9eeee", kitSha256: "549bb063e5beca688083eab1a3a4c3de5ea4f7465daf0f8899404358e08614ed" },
      "w1440-dpr1.5-s1.15": { v138Size: "1113x75", kitSize: "1113x63", changed: 17620, v138Sha256: "360b8fb4af9d6a68e46877eb8412447a7f16ba5aa7efe6da66c87f2c751d1725", kitSha256: "2dc6335b40bb4321455a0f49affde511af4486ae0851e77c5ae48a88b10bf5ac" },
      "w1440-dpr1.5-s1.3": { v138Size: "1113x81", kitSize: "1113x69", changed: 16780, v138Sha256: "8478755e82c3d07277ae61dc6b65cf133f1c7fe49eeb9bf556346a154ce63792", kitSha256: "1412836fcfe431422c1744809123d4beceac44fa8430bda1e04dab0c5ac1991f" },
      // Re-pinned after #396 (A59b scroll layer on the kit fixture moved kitSha256 and reduced changed px from 20810 to 18049).
      "w1440-dpr1.5-s2": { v138Size: "1113x105", kitSize: "1113x93", changed: 18049, v138Sha256: "f0b43e5ad12ab330353aedd7f766aef3ad6ecaa52c1b5005332f925d617c9deb", kitSha256: "f4f2581f85ded4971c4ce457aaa454dba3f7de3838f3a0bab2be67f1e8f1130a" },
      "w1600-dpr1.25-s0.8": { v138Size: "928x53", kitSize: "928x50", changed: 7360, v138Sha256: "6af3a56704682f35b5eda1ad8b26c31fb257965edec2b3d3c5456f8b6d4022a0", kitSha256: "690b00b01187189c0cd01a965848f31de4ab64fd316f52defaafc41cb2a9c38c" },
      "w1600-dpr1.25-s1": { v138Size: "928x59", kitSize: "928x50", changed: 10694, v138Sha256: "1381ac116b80b763a0dadad6cc9cbedd22e4179d57dde545c0d871c37d8818e4", kitSha256: "d99bd8a33d2877a9a64a163b6faefd84006d5780cc9713ab0951e1da482168ac" },
      "w1600-dpr1.25-s2": { v138Size: "928x88", kitSize: "928x78", changed: 13951, v138Sha256: "350ef29b98f55e832cc444fa5ccfecb8456b71c57c608344fc8360d41d84a42c", kitSha256: "b8c9a6333ba086d21a839d4ebf289b8802c3a28f85fa19af763c7d59831e9b2e" },
      "w1600-dpr1.5-s0.8": { v138Size: "1113x63", kitSize: "1113x60", changed: 9032, v138Sha256: "45718fa8a7e0457f4a090d2d1ef11ea438d6e4508573fc331ca436c9ce7aabea", kitSha256: "fcf3092683956f407f60d54d2e62628b8d655110c0f31c6040fdb3a358987a98" },
      "w1600-dpr1.5-s1": { v138Size: "1113x71", kitSize: "1113x60", changed: 15164, v138Sha256: "67922a69a4c6eee334d0f6dc1ab481d106aa79ff9a35d1e4733861d396a9eeee", kitSha256: "549bb063e5beca688083eab1a3a4c3de5ea4f7465daf0f8899404358e08614ed" },
      "w1600-dpr1.5-s2": { v138Size: "1113x105", kitSize: "1113x93", changed: 20810, v138Sha256: "f0b43e5ad12ab330353aedd7f766aef3ad6ecaa52c1b5005332f925d617c9deb", kitSha256: "3c55964776939bc3696b45b1b6243089f2778c6e352f0863dde76b44cc3bfb06" },
      "w412-dpr1.25-s0.8": { v138Size: "468x53", kitSize: "468x50", changed: 4600, v138Sha256: "81c7628dca847f9bac3bb25aea7ef73d3452293a48f1e910a0ce4babae8ebfb7", kitSha256: "66170e17e3588961fca9584141f6329a46c71af284ca46c7808d10a3473a98b4" },
      "w412-dpr1.25-s1": { v138Size: "468x59", kitSize: "468x50", changed: 6094, v138Sha256: "ddebbad588228af74eea411d10d3f651863ef16ecef397bbbde35d49b88c2a0b", kitSha256: "28bf3cb77323e8fa223faba3500f83ff8d62921c447d5646ab7581605978d2a9" },
      "w412-dpr1.25-s1.15": { v138Size: "468x63", kitSize: "468x53", changed: 7235, v138Sha256: "a923e1447392b642631bfc118e512f1a7edf749d90d94f6628885750afcf3348", kitSha256: "76040c41c3f85e8c6b51c76ba80d8f592d4dfcb2490e28d636d39a2d963973b0" },
      "w412-dpr1.25-s1.3": { v138Size: "468x68", kitSize: "468x58", changed: 7465, v138Sha256: "a1251ad6aa27049f033136aa6be24366e5c463c03e90c2164cf44b9ad1a2a353", kitSha256: "fc6730acf8ea1bf44ba70c64ff1e1a5f80a71d44fd8226144fe0c991370d1ea8" },
      "w412-dpr1.25-s2": { v138Size: "468x88", kitSize: "468x78", changed: 8431, v138Sha256: "622486db5fc094e3dc1c3bd12a5262d25d212d72e8eac737f341f6544f736f67", kitSha256: "671548298f38d5a3b754c69691c921d2a9688e95ae733c31995ece7e48e5d51c" },
      "w412-dpr1.5-s0.8": { v138Size: "561x63", kitSize: "561x60", changed: 5720, v138Sha256: "0d08b1125021f036f8307ffa3153ed249bd44340d445bfc48ff1d648e31ccfc0", kitSha256: "fb874856d83567ea77982deff230365c67ee0037c6042d81984bbfe4a30dd0e7" },
      "w412-dpr1.5-s1": { v138Size: "561x71", kitSize: "561x60", changed: 8540, v138Sha256: "20dbb93d41617f707e9b851a6ee29f10e2866e66fcb526f164b3d2091cb1a2c7", kitSha256: "e49e65c83a2907a6afbd16e9034972f266525bd6f771e60deb3f748a98deba0b" },
      "w412-dpr1.5-s1.15": { v138Size: "561x75", kitSize: "561x63", changed: 9892, v138Sha256: "725c34da0808d7d06807f35c72aef12463e9b5a8f01a6ccac49f66902a28caba", kitSha256: "adac23bedd82459c589a9469840480c69f5819a3badec6263875b7ba34b1e17c" },
      "w412-dpr1.5-s1.3": { v138Size: "561x81", kitSize: "561x69", changed: 9604, v138Sha256: "dd9eaae4dad342f439050fe7f382350cd2a28b2c837cfcd83ddd74e2bb7bcc1e", kitSha256: "7b2a0e580dc392f95a6852e8229efb4fd828a2cf5b9ca4b63dd7ac2581532a4f" },
      "w412-dpr1.5-s2": { v138Size: "561x105", kitSize: "561x93", changed: 11416, v138Sha256: "acbb2233827ac067b7a12749c774a282a2608ac0a1af28efc02b9c32f22fe53d", kitSha256: "e697122acedb9015803959829d76cbeaef271217621c881703e5430be7f1716d" },
      "w412-touch-dpr1.25-s0.8": { v138Size: "463x53", kitSize: "463x50", changed: 4570, v138Sha256: "d0c74f616701080a77b4cd4a13d04f1372c9cfde75fa08ecf69b6cab9e126c8e", kitSha256: "5337e2e4f885b22f693c1f6280a0f834b9708c419d424058cd1ae66915ffabb9" },
      "w412-touch-dpr1.25-s1": { v138Size: "463x59", kitSize: "463x50", changed: 6044, v138Sha256: "2ffa47769b97e8922a6cf7ba1bcd4db2a6a9b1a3aa9a154d791e242022e0ccd3", kitSha256: "d4d1836d2a8277e79e9e27a0dc8a326e9e8b95d8c6bf51d47be58a57c28afce1" },
      "w412-touch-dpr1.25-s1.15": { v138Size: "463x63", kitSize: "463x53", changed: 7175, v138Sha256: "e89b39801b132e48614ba4fa05be21fcc4172087041b8f6184914d673bea5840", kitSha256: "421c389522983d2b71a61643cd097717a5c2a89c594ca172eb13d604c3125672" },
      "w412-touch-dpr1.25-s1.3": { v138Size: "463x68", kitSize: "463x58", changed: 7405, v138Sha256: "5d3bd138ecf71a17f98b6b348a2540f0ef94b354999281850852059bc278189d", kitSha256: "4ed78178c4168a3dc59a36dcba976c3ea848fbcd1fe08a8e04ec54fea4910ecd" },
      "w412-touch-dpr1.25-s2": { v138Size: "463x88", kitSize: "463x78", changed: 8371, v138Sha256: "43c200c680127ae0753cc7e06c6e3561d5e51c4982f9828eeb4dcb0f7f1690f6", kitSha256: "b7eb693ce8e283397386094a6697dd8ccf711e782bf8aaa15df8b423e9473e25" },
      "w412-touch-dpr1.5-s0.8": { v138Size: "555x63", kitSize: "555x60", changed: 5684, v138Sha256: "22c31537da323bd5a21f934034a7f1b2fdfdf0a30a3b02a84aab26d9f342c6ff", kitSha256: "3f7b850811b42c094891acd731fa90bcc76dda157f51e039d7be38e76d15bab8" },
      "w412-touch-dpr1.5-s1": { v138Size: "555x71", kitSize: "555x60", changed: 8468, v138Sha256: "75a216c6497a26abf842b8f5fb0d83865459e065ace7c8091047cb9898fb9886", kitSha256: "8dc66deb69792b7f0f85f40948646fdbdc119146ee207eaef5bd9c65e36cda85" },
      "w412-touch-dpr1.5-s1.15": { v138Size: "555x75", kitSize: "555x63", changed: 9808, v138Sha256: "324d4f5996b607e1c7ff2f83f55924b3b51cf1a5169796160d8c776443f690db", kitSha256: "a2e4727b0cf8ccb1b92472ff1fe392cc60bf9d8c83340a5b902706bb006c1490" },
      "w412-touch-dpr1.5-s1.3": { v138Size: "555x81", kitSize: "555x69", changed: 9526, v138Sha256: "7f45de7b0f6aa221f1bba4e5d4c4ab6bfbe66b2a34a9715582d2d76306e89637", kitSha256: "892ef5e4bcd82722c6b1e4b0d8e9e595c9d43dd9187303cea61e1b38fdde93d2" },
      "w412-touch-dpr1.5-s2": { v138Size: "555x105", kitSize: "555x93", changed: 11332, v138Sha256: "f551b0bb0fc590359b2f63252dd815938e988c522e122acb702a0a36f74522a4", kitSha256: "766433fbfda584e0b8e2d6d97a521c296086461583aad0edc85c6433e47bff70" },
    } },
  ],
};
