// J3Breadcrumbs against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 14 names "Default trail" and "Focused link". The v1.38 page's States card draws a live trail (Home
// linked, Projects plain, Theme current) and a .state-render.hold-focus copy; by ruling A15 the held copy is state
// simulation and is never compared, so both states use the live trail and real input on both sides. The trail is
// compared at rest with its own root, whose crop holds every level, separator and pixel; the link is compared at rest,
// under the pointer and on keyboard focus (focus(), then Shift+Tab and Tab), rooted on the link itself. A touch
// screen never hovers (A25 F), so a hover capture on the touch profile is reported as not reachable, never as a pass.
// Held: the collapsed state (v1.38's Examples overflow trail and its collapse button) arrives with J3Menu (C2-12);
// until then J3Breadcrumbs always renders the full trail and the collapsed state is not compared.
// On a touch screen v1.38 shows only the parent level (navigation.js:322, isPhone), and the kit keeps the same
// parent-only look visually (with the current page visually hidden in the landmark for assistive technology): the
// States trail's parent (Projects, no link) is a native button, so the link selector names the one control the trail
// shows on each profile (Home link on desktop, Projects button on touch).
// The States card cell is page layout (A15): one grid column of the cell's width with items at the top (.state-render
// html:5825), which the kit fixture applies with the cell's measured width for the viewport.
const card = "#states .state-render:not(.hold-hover, .hold-focus, .hold-pressed) > nav.j3-crumbs";
const kit = "#parity-breadcrumbs";
const link = { v138: `${card} > :is(a, button)`, kit: `${kit} :is(a, button)` };
const A26 = "A26.2";
const A26_CAUSE = "The link underline strip dithers differently at scale 2: equal computed values and rects, max channel delta 1 (A26.2 limit 3), exact changed count and both shas, the same in two independent runs (A54)";

export default {
  id: "j3breadcrumbs",
  route: "/components/j3breadcrumbs/",
  v138: { hash: "j3breadcrumbs" },
  kit: {
    fixture: "/tests/browser/parity-skip-breadcrumbs.ts",
    component: "J3Breadcrumbs",
    props: {
      id: "parity-breadcrumbs",
      // The v1.38 States card's live trail.
      items: [{ label: "Home", href: "#home" }, { label: "Projects" }, { label: "Theme" }],
      // The v1.38 States card cell's width in CSS px, measured in Chromium on the pinned page at each viewport of the
      // Job C matrix ("412-touch": 412 px with touch); the same at every DPR and text scale. Page layout.
      cell: { 1440: 359, 1280: 359, 1024: 349, 412: 358, "412-touch": 362 },
    },
  },
  parts: { root: ":scope" },
  states: {
    rest: { inventory: "Default trail", drive: "rest", v138: card, kit },
    "link-rest": { inventory: "Default trail", drive: "rest", ...link },
    "link-hover": { inventory: "Default trail", drive: "hover", ...link },
    "link-focus": { inventory: "Focused link", drive: "focus", ...link },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  allow: [
    {
      id: "a26-2-rest-underline-dither-pixels",
      ruling: A26,
      cause: A26_CAUSE,
      removalTrigger: "permanent",
      state: "rest",
      pixels: {
        "w1440-dpr1-s2": { v138Size: "367x44", kitSize: "367x44", v138Sha256: "ef909ed8a1695232398dc61d303b7a91c0749927b9319546b8df8bb26b2227ad", kitSha256: "23e6f344e033216ff9e5cca8e38a1c16dae7441ddd1b18fc21a32da821cf5e62", changed: 29, maxChannelDelta: 1 },
        "w1440-dpr1.25-s2": { v138Size: "459x55", kitSize: "459x55", v138Sha256: "572054ac9cb70b4745604b5addad1fdb49152f85054b21922468443a323fb678", kitSha256: "2bcf66983df2275d39e8b535efaa05f2cf6fde4409d042d7a91ef8177ed36903", changed: 93, maxChannelDelta: 1 },
        "w1280-dpr1-s2": { v138Size: "367x44", kitSize: "367x44", v138Sha256: "ef909ed8a1695232398dc61d303b7a91c0749927b9319546b8df8bb26b2227ad", kitSha256: "23e6f344e033216ff9e5cca8e38a1c16dae7441ddd1b18fc21a32da821cf5e62", changed: 29, maxChannelDelta: 1 },
        "w1280-dpr1.25-s2": { v138Size: "459x55", kitSize: "459x55", v138Sha256: "5976a49dfccdf0d3c2b52605c8be2708705f7cf736c8a3d9bd2465d0917c0a7e", kitSha256: "2bcf66983df2275d39e8b535efaa05f2cf6fde4409d042d7a91ef8177ed36903", changed: 95, maxChannelDelta: 1 },
        "w1024-dpr1-s2": { v138Size: "357x44", kitSize: "357x44", v138Sha256: "7ade73dd65eab3ec1b4bc6a260c6539c34e4ff6240e26834a0312531d524fc3f", kitSha256: "4cbe999c46d0ef575fb0830868fb851be97ae0d7d2eb0027e7d6c20df4b14013", changed: 29, maxChannelDelta: 1 },
        "w1024-dpr1.25-s2": { v138Size: "446x55", kitSize: "446x55", v138Sha256: "0101f12d00c1e2fda566e8b21daa9b94106f9456e7848311f565a94da9cf9ddf", kitSha256: "84a97bff6a6f9d39dfe77957755b50eaee3f73021947cf338c2923fca432346b", changed: 94, maxChannelDelta: 1 },
      },
    },
    {
      id: "a26-2-link-rest-underline-dither-pixels",
      ruling: A26,
      cause: A26_CAUSE,
      removalTrigger: "permanent",
      state: "link-rest",
      pixels: {
        "w1440-dpr1-s2": { v138Size: "60x44", kitSize: "60x44", v138Sha256: "f17c629a248ab3cbefdb63d291ef0f9f956ab9c90529c3d6a930f9883adc8267", kitSha256: "ea1e4b5dcbd02f6f247d8c4925d903ec60ec7214d6d6e087987e28642b72c3b4", changed: 29, maxChannelDelta: 1 },
        "w1440-dpr1.25-s2": { v138Size: "75x55", kitSize: "75x55", v138Sha256: "69c8f1481c74906ad2faf18bfe9221bcbb132e559ccad0b03190bd466bab4605", kitSha256: "4530599fb9ce25189d680aa046c28b490d0047346a0aec1c4b4226a70acc31f7", changed: 93, maxChannelDelta: 1 },
        "w1280-dpr1-s2": { v138Size: "60x44", kitSize: "60x44", v138Sha256: "f17c629a248ab3cbefdb63d291ef0f9f956ab9c90529c3d6a930f9883adc8267", kitSha256: "ea1e4b5dcbd02f6f247d8c4925d903ec60ec7214d6d6e087987e28642b72c3b4", changed: 29, maxChannelDelta: 1 },
        "w1280-dpr1.25-s2": { v138Size: "75x55", kitSize: "75x55", v138Sha256: "a06945af77486422b4b55fafb4a5aa9936d39488be546be67251da348b001e6f", kitSha256: "4530599fb9ce25189d680aa046c28b490d0047346a0aec1c4b4226a70acc31f7", changed: 95, maxChannelDelta: 1 },
        "w1024-dpr1-s2": { v138Size: "60x44", kitSize: "60x44", v138Sha256: "394156e45a0a15b43102f04c7052bf8368c692a9f6abde5b31f3b143af3b2729", kitSha256: "7702622d34c0a14c638ba52d919542923f8ea884a0683129ecd57ec3280bcca6", changed: 29, maxChannelDelta: 1 },
        "w1024-dpr1.25-s2": { v138Size: "75x55", kitSize: "75x55", v138Sha256: "0bdbd0b955da8c3bdc08e76082d129ad7bd10cefd17d8b97d4abe682d296d600", kitSha256: "1be9a405713f7d4ed1ab14e6c6a886d06dfa14f2ab79e0003b26b9c6cfaede60", changed: 94, maxChannelDelta: 1 },
      },
    },
    {
      id: "a26-2-link-hover-underline-dither-pixels",
      ruling: A26,
      cause: A26_CAUSE,
      removalTrigger: "permanent",
      state: "link-hover",
      pixels: {
        "w1440-dpr1-s2": { v138Size: "60x44", kitSize: "60x44", v138Sha256: "b790e12541b6bc8c1c384ffeceac63281deea6fc81f949d1fd447c9bab82fef8", kitSha256: "d86366f796343cb72045833d4a294c2b5eb05025e2cf2ac243155d02306a8500", changed: 1, maxChannelDelta: 1 },
        "w1440-dpr1.25-s2": { v138Size: "75x55", kitSize: "75x55", v138Sha256: "b910c00d8f7c9da948cbbcc9e8ccf522bbb699454f2f446bf7b89af568e45190", kitSha256: "7075dd7ddeaeecdc2b5f0dd755380c7647a745ee6075a72572f970e6d821fbe6", changed: 2, maxChannelDelta: 1 },
        "w1280-dpr1-s2": { v138Size: "60x44", kitSize: "60x44", v138Sha256: "b790e12541b6bc8c1c384ffeceac63281deea6fc81f949d1fd447c9bab82fef8", kitSha256: "d86366f796343cb72045833d4a294c2b5eb05025e2cf2ac243155d02306a8500", changed: 1, maxChannelDelta: 1 },
        "w1280-dpr1.25-s2": { v138Size: "75x55", kitSize: "75x55", v138Sha256: "b910c00d8f7c9da948cbbcc9e8ccf522bbb699454f2f446bf7b89af568e45190", kitSha256: "7075dd7ddeaeecdc2b5f0dd755380c7647a745ee6075a72572f970e6d821fbe6", changed: 2, maxChannelDelta: 1 },
        "w1024-dpr1-s2": { v138Size: "60x44", kitSize: "60x44", v138Sha256: "b790e12541b6bc8c1c384ffeceac63281deea6fc81f949d1fd447c9bab82fef8", kitSha256: "d86366f796343cb72045833d4a294c2b5eb05025e2cf2ac243155d02306a8500", changed: 1, maxChannelDelta: 1 },
        "w1024-dpr1.25-s2": { v138Size: "75x55", kitSize: "75x55", v138Sha256: "7075dd7ddeaeecdc2b5f0dd755380c7647a745ee6075a72572f970e6d821fbe6", kitSha256: "2abd480db24a66eb19f7614f8732d333bf3d1291eb90d8c885777691d4e26550", changed: 2, maxChannelDelta: 1 },
      },
    },
    {
      id: "a26-2-link-focus-underline-dither-pixels",
      ruling: A26,
      cause: A26_CAUSE,
      removalTrigger: "permanent",
      state: "link-focus",
      pixels: {
        "w1440-dpr1-s2": { v138Size: "60x44", kitSize: "60x44", v138Sha256: "f399cf1a48b20cc862e5014b4e288955841ca363ea21024f2334866787bd05b5", kitSha256: "ab22a66f58557eedc6d2ea668d21b88b5adbba9684bb18857f162cd9fc261ab6", changed: 1, maxChannelDelta: 1 },
        "w1440-dpr1.25-s2": { v138Size: "75x55", kitSize: "75x55", v138Sha256: "f6f8a3294508220651ca3ab7c18fc7024f73e274b10eb549a871984032720fbc", kitSha256: "bd2c9e2e7c17754a50294dce48931d05ad75810e4cb015500de026a356c15f1b", changed: 2, maxChannelDelta: 1 },
        "w1280-dpr1-s2": { v138Size: "60x44", kitSize: "60x44", v138Sha256: "f399cf1a48b20cc862e5014b4e288955841ca363ea21024f2334866787bd05b5", kitSha256: "ab22a66f58557eedc6d2ea668d21b88b5adbba9684bb18857f162cd9fc261ab6", changed: 1, maxChannelDelta: 1 },
        "w1280-dpr1.25-s2": { v138Size: "75x55", kitSize: "75x55", v138Sha256: "f6f8a3294508220651ca3ab7c18fc7024f73e274b10eb549a871984032720fbc", kitSha256: "bd2c9e2e7c17754a50294dce48931d05ad75810e4cb015500de026a356c15f1b", changed: 2, maxChannelDelta: 1 },
        "w1024-dpr1-s2": { v138Size: "60x44", kitSize: "60x44", v138Sha256: "f399cf1a48b20cc862e5014b4e288955841ca363ea21024f2334866787bd05b5", kitSha256: "ab22a66f58557eedc6d2ea668d21b88b5adbba9684bb18857f162cd9fc261ab6", changed: 1, maxChannelDelta: 1 },
        "w1024-dpr1.25-s2": { v138Size: "75x55", kitSize: "75x55", v138Sha256: "bd2c9e2e7c17754a50294dce48931d05ad75810e4cb015500de026a356c15f1b", kitSha256: "89079d13df436900a033ac78776165557349d2a8b46e83d37298842bbddbfbbe", changed: 2, maxChannelDelta: 1 },
      },
    },
  ],
};
