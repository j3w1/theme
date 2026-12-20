// J3PageHeader against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 2 names one state, "default (layout only)". The v1.38 page draws J3PageHeader three times: the live
// Example (title "Shipments", count 8, level 2, a Refresh action), and the same header at level 3 in the Examples and
// States cards. The tool passes one prop set per description, so the description compares the live Example, the
// documented markup at its documented props, which is also the one level 2 header with its title line. Its frame
// (.example-frame > .usage-spec, html:5651-5652) is page layout (ruling A15): it stretches the header to the frame's
// content width and sets the frame's own text size. The kit fixture applies that width for the viewport, measured in
// Chromium on the pinned page (the same at every DPR and text scale); the kit header sets its own text.
//
// v1.38 draws the count as a J3Badge between the title and the actions; the kit has no count until J3Badge is ported
// (C3), so the kit header has no badge. Parts are selected by structure, which both sides share: the title, the
// actions box (the last child) and its button.
const live = '#example .example-frame > .usage-spec > .j3-page-head';
const kit = "#parity-page-header";
const A23_1 = "A23.1: the docs page wraps the specimen in .j3-prose, whose h2 rule adds 8 px padding-bottom to its title (Chromium: h2 padding-bottom 8px, h2::after content none), so the title box and the header are 8 px taller (removal trigger: the parity tool renders the specimen outside the docs prose wrapper)";
const A23_2 = "A23.2: v1.38 count badge \"8\" narrows title by 23-31 px (removal trigger: J3Badge C3-01 #241)";
const A23_PIXELS = "A23.1 + A23.2: the docs page prose h2 8 px padding-bottom (A23.1, removal trigger: the parity tool renders the specimen outside the docs prose wrapper) and the count badge \"8\" (A23.2, removal trigger: J3Badge C3-01 #241)";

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
      action: { part: "button", text: true },
    },
  },
  parts: {
    root: ":scope",
    title: ":scope > div > h2",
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
    { ruling: A23_1, state: "rest", part: "title", property: "padding-bottom", v138: "8px", kit: "0px" },
    { ruling: A23_1, state: "rest", scale: 0.8, part: "title", property: "height", v138: 26.71875, kit: 18.71875 },
    { ruling: A23_1, state: "rest", scale: 1, part: "title", property: "height", v138: 31.390625, kit: 23.390625 },
    { ruling: A23_1, state: "rest", scale: 2, part: "title", property: "height", v138: 54.796875, kit: 46.796875 },
    { ruling: A23_1, state: "rest", scale: 0.8, part: "root", property: "height", v138: 34.71875, kit: 32 },
    { ruling: A23_1, state: "rest", scale: 1, part: "root", property: "height", v138: 39.390625, kit: 32 },
    { ruling: A23_1, state: "rest", scale: 2, part: "root", property: "height", v138: 62.796875, kit: 54.796875 },
    // A23.2: v1.38 draws the count badge "8" between the title and actions, narrowing the flex-1 title box by 23 px
    // (scale 0.8), 25 px (scale 1) or 31 px (scale 2). Removal trigger: J3Badge C3-01 #241.
    ...[1600, 1440, 1280].flatMap(width => [
      { ruling: A23_2, state: "rest", width, scale: 0.8, part: "title", property: "width", v138: 643, kit: 666 },
      { ruling: A23_2, state: "rest", width, scale: 1, part: "title", property: "width", v138: 634, kit: 659 },
      { ruling: A23_2, state: "rest", width, scale: 2, part: "title", property: "width", v138: 579, kit: 610 },
    ]),
    { ruling: A23_2, state: "rest", width: 1024, scale: 0.8, part: "title", property: "width", v138: 623, kit: 646 },
    { ruling: A23_2, state: "rest", width: 1024, scale: 1, part: "title", property: "width", v138: 614, kit: 639 },
    { ruling: A23_2, state: "rest", width: 1024, scale: 2, part: "title", property: "width", v138: 559, kit: 590 },
    { ruling: A23_2, state: "rest", width: 412, touch: false, scale: 0.8, part: "title", property: "width", v138: 275, kit: 298 },
    { ruling: A23_2, state: "rest", width: 412, touch: false, scale: 1, part: "title", property: "width", v138: 266, kit: 291 },
    { ruling: A23_2, state: "rest", width: 412, touch: false, scale: 2, part: "title", property: "width", v138: 211, kit: 242 },
    { ruling: A23_2, state: "rest", width: 412, touch: true, scale: 0.8, part: "title", property: "width", v138: 271, kit: 294 },
    { ruling: A23_2, state: "rest", width: 412, touch: true, scale: 1, part: "title", property: "width", v138: 262, kit: 287 },
    { ruling: A23_2, state: "rest", width: 412, touch: true, scale: 2, part: "title", property: "width", v138: 207, kit: 238 },
    // Pixels of the same A23.1 (taller crop + prose h2::after line) and A23.2 (count badge "8") differences.
    { ruling: A23_PIXELS, state: "rest", pixels: {
      "w1024-dpr1-s0.8": { v138Size: "722x42", kitSize: "722x40", changed: 3956, kitSha256: "04ad8220cf0d1c8cfba238658c361145ff015f1046b94fe4123eaf422cbae209" },
      "w1024-dpr1-s1": { v138Size: "722x47", kitSize: "722x40", changed: 7027, kitSha256: "3e2884fdebbcf154dcf4b827c33edd6e3801acb3f017c07745e762d140ee8098" },
      "w1024-dpr1-s2": { v138Size: "722x70", kitSize: "722x62", changed: 7971, kitSha256: "eb5ad4f1194ae2adb25459046b9fe285b11727fe0a1b93c79f8deb38a57728ba" },
      "w1024-dpr1.25-s0.8": { v138Size: "903x53", kitSize: "903x50", changed: 7983, kitSha256: "84e05bc8096c3da8936bbaad5b31ec121cea07a14ef845b426a0e7f836fe30fe" },
      "w1024-dpr1.25-s1": { v138Size: "903x59", kitSize: "903x50", changed: 12260, kitSha256: "05480bc90abded502565f6e4638eb2cde2628cfd14042853f55f783a0ed911a5" },
      "w1024-dpr1.25-s2": { v138Size: "903x88", kitSize: "903x78", changed: 13547, kitSha256: "8d0217fbddd457bcb98668509e596b31459fadf51363a79ac572f33bd157e01b" },
      "w1024-dpr1.5-s0.8": { v138Size: "1083x63", kitSize: "1083x60", changed: 9842, kitSha256: "018ae37454aa6a69a0cf93967512e13f36dcbfaf1bf807f34dca137804cffe0f" },
      "w1024-dpr1.5-s1": { v138Size: "1083x71", kitSize: "1083x60", changed: 16655, kitSha256: "154742b21c37913d85f367d3ac86ffb317e4ce584d7742343e6fec088c524af1" },
      "w1024-dpr1.5-s2": { v138Size: "1083x105", kitSize: "1083x93", changed: 18609, kitSha256: "109f2cd317b3365a3113d7f3577463eecb70d088a85510c2e565429c701ebc6f" },
      "w1024-dpr2-s0.8": { v138Size: "1444x84", kitSize: "1444x80", changed: 13864, kitSha256: "bd9922a1e0849f1957191dd0baf44fec6fb0fa0c5f50502d7e67206bfbcb9543" },
      "w1024-dpr2-s1": { v138Size: "1444x94", kitSize: "1444x80", changed: 27138, kitSha256: "5397f631da7fa198f502474dee96b310928efb119af691cbd5623dc0d86f4130" },
      "w1024-dpr2-s2": { v138Size: "1444x140", kitSize: "1444x124", changed: 31380, kitSha256: "e68bba902b2b84b52835206ba38701881ce830995ef6bdf672b39b72bd1e9c7d" },
      "w1280-dpr1-s0.8": { v138Size: "742x42", kitSize: "742x40", changed: 4036, kitSha256: "bbe76427ff67a4bc1710bc862920c54a5ad4e658212b8e3c1b1b9323f0f88df2" },
      "w1280-dpr1-s1": { v138Size: "742x47", kitSize: "742x40", changed: 7187, kitSha256: "203e34043c437103dd2432b0fc8268d1d89b1ba7ee4d6ab683ca0f21105043a6" },
      "w1280-dpr1-s2": { v138Size: "742x70", kitSize: "742x62", changed: 8151, kitSha256: "7067900ae6d5986a46f2a823dd8380d066877eb17fd71dc2d5611661c3abb727" },
      "w1280-dpr1.25-s0.8": { v138Size: "928x53", kitSize: "928x50", changed: 8307, kitSha256: "b86467adbaec1eb264a62514dae9a7bd23ce4fda0fb5ddf4da3b0baf9f156a47" },
      "w1280-dpr1.25-s1": { v138Size: "928x59", kitSize: "928x50", changed: 12277, kitSha256: "92aed6bee40b6403ae3222cfd66fb420410b24a55eea258624536d406c2aacb6" },
      "w1280-dpr1.25-s2": { v138Size: "928x88", kitSize: "928x78", changed: 13860, kitSha256: "c9826a8e4494bcfab2c8fb0f8ea003ce783772430d2672b3f9ee10e4df4e8d00" },
      "w1280-dpr1.5-s0.8": { v138Size: "1113x63", kitSize: "1113x60", changed: 10052, kitSha256: "cf509ac670481b12552138dc48050388df2b60cf1d89ebcef655c173a5e9c009" },
      "w1280-dpr1.5-s1": { v138Size: "1113x71", kitSize: "1113x60", changed: 17045, kitSha256: "439ee21d2afe9bed7ebb783878410f04fc900c51733e1ab59955ebfab2d93095" },
      "w1280-dpr1.5-s2": { v138Size: "1113x105", kitSize: "1113x93", changed: 20699, kitSha256: "b01f5b3afc271bf81949be07c462761b465bf3b96185a969b7e12c7bcf88410a" },
      "w1280-dpr2-s0.8": { v138Size: "1484x84", kitSize: "1484x80", changed: 14144, kitSha256: "a1a21a38378f7987b01c9366ce3c69219fac288814bb7ad0014a9e0369eaf1dc" },
      "w1280-dpr2-s1": { v138Size: "1484x94", kitSize: "1484x80", changed: 27778, kitSha256: "a7cafc335e09598a5d8e94e71b171b4a86de068049a9fc1a3feb93768b6c7aef" },
      "w1280-dpr2-s2": { v138Size: "1484x140", kitSize: "1484x124", changed: 32100, kitSha256: "f753eea92ea8c049d656b4ca081f4c580be3fd523f8f028acf7edb7c5654ea2a" },
      "w1440-dpr1-s0.8": { v138Size: "742x42", kitSize: "742x40", changed: 4036, kitSha256: "bbe76427ff67a4bc1710bc862920c54a5ad4e658212b8e3c1b1b9323f0f88df2" },
      "w1440-dpr1-s1": { v138Size: "742x47", kitSize: "742x40", changed: 7187, kitSha256: "203e34043c437103dd2432b0fc8268d1d89b1ba7ee4d6ab683ca0f21105043a6" },
      "w1440-dpr1-s2": { v138Size: "742x70", kitSize: "742x62", changed: 8151, kitSha256: "7067900ae6d5986a46f2a823dd8380d066877eb17fd71dc2d5611661c3abb727" },
      "w1440-dpr1.25-s0.8": { v138Size: "928x53", kitSize: "928x50", changed: 8307, kitSha256: "b86467adbaec1eb264a62514dae9a7bd23ce4fda0fb5ddf4da3b0baf9f156a47" },
      "w1440-dpr1.25-s1": { v138Size: "928x59", kitSize: "928x50", changed: 12277, kitSha256: "92aed6bee40b6403ae3222cfd66fb420410b24a55eea258624536d406c2aacb6" },
      "w1440-dpr1.25-s2": { v138Size: "928x88", kitSize: "928x78", changed: 13860, kitSha256: "c9826a8e4494bcfab2c8fb0f8ea003ce783772430d2672b3f9ee10e4df4e8d00" },
      "w1440-dpr1.5-s0.8": { v138Size: "1113x63", kitSize: "1113x60", changed: 10052, kitSha256: "cf509ac670481b12552138dc48050388df2b60cf1d89ebcef655c173a5e9c009" },
      "w1440-dpr1.5-s1": { v138Size: "1113x71", kitSize: "1113x60", changed: 17045, kitSha256: "439ee21d2afe9bed7ebb783878410f04fc900c51733e1ab59955ebfab2d93095" },
      "w1440-dpr1.5-s2": { v138Size: "1113x105", kitSize: "1113x93", changed: 20699, kitSha256: "b01f5b3afc271bf81949be07c462761b465bf3b96185a969b7e12c7bcf88410a" },
      "w1440-dpr2-s0.8": { v138Size: "1484x84", kitSize: "1484x80", changed: 14144, kitSha256: "a1a21a38378f7987b01c9366ce3c69219fac288814bb7ad0014a9e0369eaf1dc" },
      "w1440-dpr2-s1": { v138Size: "1484x94", kitSize: "1484x80", changed: 27778, kitSha256: "a7cafc335e09598a5d8e94e71b171b4a86de068049a9fc1a3feb93768b6c7aef" },
      "w1440-dpr2-s2": { v138Size: "1484x140", kitSize: "1484x124", changed: 32100, kitSha256: "f753eea92ea8c049d656b4ca081f4c580be3fd523f8f028acf7edb7c5654ea2a" },
      "w1600-dpr1-s0.8": { v138Size: "742x42", kitSize: "742x40", changed: 4036, kitSha256: "bbe76427ff67a4bc1710bc862920c54a5ad4e658212b8e3c1b1b9323f0f88df2" },
      "w1600-dpr1-s1": { v138Size: "742x47", kitSize: "742x40", changed: 7187, kitSha256: "203e34043c437103dd2432b0fc8268d1d89b1ba7ee4d6ab683ca0f21105043a6" },
      "w1600-dpr1-s2": { v138Size: "742x70", kitSize: "742x62", changed: 8151, kitSha256: "7067900ae6d5986a46f2a823dd8380d066877eb17fd71dc2d5611661c3abb727" },
      "w1600-dpr1.25-s0.8": { v138Size: "928x53", kitSize: "928x50", changed: 8307, kitSha256: "b86467adbaec1eb264a62514dae9a7bd23ce4fda0fb5ddf4da3b0baf9f156a47" },
      "w1600-dpr1.25-s1": { v138Size: "928x59", kitSize: "928x50", changed: 12277, kitSha256: "92aed6bee40b6403ae3222cfd66fb420410b24a55eea258624536d406c2aacb6" },
      "w1600-dpr1.25-s2": { v138Size: "928x88", kitSize: "928x78", changed: 13860, kitSha256: "c9826a8e4494bcfab2c8fb0f8ea003ce783772430d2672b3f9ee10e4df4e8d00" },
      "w1600-dpr1.5-s0.8": { v138Size: "1113x63", kitSize: "1113x60", changed: 10052, kitSha256: "cf509ac670481b12552138dc48050388df2b60cf1d89ebcef655c173a5e9c009" },
      "w1600-dpr1.5-s1": { v138Size: "1113x71", kitSize: "1113x60", changed: 17045, kitSha256: "439ee21d2afe9bed7ebb783878410f04fc900c51733e1ab59955ebfab2d93095" },
      "w1600-dpr1.5-s2": { v138Size: "1113x105", kitSize: "1113x93", changed: 20699, kitSha256: "b01f5b3afc271bf81949be07c462761b465bf3b96185a969b7e12c7bcf88410a" },
      "w1600-dpr2-s0.8": { v138Size: "1484x84", kitSize: "1484x80", changed: 14144, kitSha256: "a1a21a38378f7987b01c9366ce3c69219fac288814bb7ad0014a9e0369eaf1dc" },
      "w1600-dpr2-s1": { v138Size: "1484x94", kitSize: "1484x80", changed: 27778, kitSha256: "a7cafc335e09598a5d8e94e71b171b4a86de068049a9fc1a3feb93768b6c7aef" },
      "w1600-dpr2-s2": { v138Size: "1484x140", kitSize: "1484x124", changed: 32100, kitSha256: "f753eea92ea8c049d656b4ca081f4c580be3fd523f8f028acf7edb7c5654ea2a" },
      "w412-dpr1-s0.8": { v138Size: "374x42", kitSize: "374x40", changed: 2487, kitSha256: "fd23adeb302cf693298ceeb00b38286d102e58e83bccaa158e5e00a0c2cc3250" },
      "w412-dpr1-s1": { v138Size: "374x47", kitSize: "374x40", changed: 3663, kitSha256: "31fe525c3b0efa5b8903d56fc7f57e1934e5226809ec838c1efb2498aa9920ea" },
      "w412-dpr1-s2": { v138Size: "374x70", kitSize: "374x62", changed: 4839, kitSha256: "8a3e7c6c5c265b8232b48a740ca4087ce16461b5278834947548dbe5b585d05e" },
      "w412-dpr1.25-s0.8": { v138Size: "468x53", kitSize: "468x50", changed: 5004, kitSha256: "71a1469f65e0305a7cf611fade7a5142934d1e1bcdd121e66e02315c15e2bc41" },
      "w412-dpr1.25-s1": { v138Size: "468x59", kitSize: "468x50", changed: 6407, kitSha256: "f3fcc76817c3f46d1a7ce1eae9113ec0a838751c1e357ee351c3d01a37c814f7" },
      "w412-dpr1.25-s2": { v138Size: "468x88", kitSize: "468x78", changed: 8392, kitSha256: "627a94a6a061affc55be0a8ba1d3b8f4c138bed1b2722481d44e641bf45b6964" },
      "w412-dpr1.5-s0.8": { v138Size: "561x63", kitSize: "561x60", changed: 6103, kitSha256: "9523770e64b79ffa6db9295973eae24a67b62fe87e7853dbfa4ea1e65f61aa63" },
      "w412-dpr1.5-s1": { v138Size: "561x71", kitSize: "561x60", changed: 8972, kitSha256: "b99bd3e5a7cc8eca92b798d1b2a409f7e4d5a0f77753196eb5cfb75573718d3b" },
      "w412-dpr1.5-s2": { v138Size: "561x105", kitSize: "561x93", changed: 11303, kitSha256: "5345704e7ff8cdcabdeca8902df98f6468a759c1d10db8715894629d4c764b34" },
      "w412-dpr2-s0.8": { v138Size: "748x84", kitSize: "748x80", changed: 8799, kitSha256: "794fabbb6a945f2b2dc499b48f088008eddb354abb4772d28291f9dc40575c4c" },
      "w412-dpr2-s1": { v138Size: "748x94", kitSize: "748x80", changed: 14298, kitSha256: "3f6fd1b7f5f6a0c455167c00874390dc06bbc54d3048bb465230531e4e2e4664" },
      "w412-dpr2-s2": { v138Size: "748x140", kitSize: "748x124", changed: 18852, kitSha256: "3857177ab4305c171229d3f4e4e23dad40cac0c6a5e4e10f8dbb03c441812586" },
      "w412-touch-dpr1-s0.8": { v138Size: "370x42", kitSize: "370x40", changed: 2548, kitSha256: "37798b893465f25f8bc12442f555475544bf27853faecd8848ef5750fc313481" },
      "w412-touch-dpr1-s1": { v138Size: "370x47", kitSize: "370x40", changed: 3631, kitSha256: "fb239ecced5e74304583f7573fbe4840e8b04165044f92ce828fdba679a42d7e" },
      "w412-touch-dpr1-s2": { v138Size: "370x70", kitSize: "370x62", changed: 4803, kitSha256: "eb6ae27c4f04f75a9092cece7e373a9e64b8e59594a657e2b9bfbcafe90a6a05" },
      "w412-touch-dpr1.25-s0.8": { v138Size: "463x53", kitSize: "463x50", changed: 4903, kitSha256: "ca54b63d8e0e04e890655ccff34d8eb477569e65dfee0c2252c96449f30ff069" },
      "w412-touch-dpr1.25-s1": { v138Size: "463x59", kitSize: "463x50", changed: 6352, kitSha256: "5f4e293f3db5d40366ed1991587eb8093397cdaf7f82c59c38b11bc6c9109e18" },
      "w412-touch-dpr1.25-s2": { v138Size: "463x88", kitSize: "463x78", changed: 8332, kitSha256: "8017bfc4e53ccbfd8a4d16f3837ca405f4700e7a3ddc86d9a8558509c993d8a5" },
      "w412-touch-dpr1.5-s0.8": { v138Size: "555x63", kitSize: "555x60", changed: 6146, kitSha256: "6de30e92c416d64045f04c492aafb43e8dcd6f8547db9db31d7f07be8f4fe55a" },
      "w412-touch-dpr1.5-s1": { v138Size: "555x71", kitSize: "555x60", changed: 8894, kitSha256: "27af5f69adce09d2d3a49a884efbeee1c454f2765986cfd4b1d9fabb8efe0cfc" },
      "w412-touch-dpr1.5-s2": { v138Size: "555x105", kitSize: "555x93", changed: 11219, kitSha256: "fceaa6555a0c0a46365eedf19d71642fd8fc0ee3cb7992d3e67df1eb5375894e" },
      "w412-touch-dpr2-s0.8": { v138Size: "740x84", kitSize: "740x80", changed: 8936, kitSha256: "830f01d5b3ecd3691e12ee446781ca6fc5897a8ade1994ae911af2a5c47b4aec" },
      "w412-touch-dpr2-s1": { v138Size: "740x94", kitSize: "740x80", changed: 14170, kitSha256: "68d05b4c4e80e9238e9fcc24a8d6d944ec58bcc2cdb6535f1b82b5a63ed3c692" },
      "w412-touch-dpr2-s2": { v138Size: "740x140", kitSize: "740x124", changed: 18708, kitSha256: "e1f4044b1c6297a947cc9855a9c3857e29c29ebd94345e992fda9ce9da9e3d28" },
    } },
  ],
};
