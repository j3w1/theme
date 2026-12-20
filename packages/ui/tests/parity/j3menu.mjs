// J3Menu against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 19 (Navigation > Commands) lists two states in the page's States card: Hover (#0d0707 lift) and
// Disabled (38%), plus the Example's full five-item menu (with leading icons, J3Kbd shortcuts, submenu chevron,
// divider, disabled row and danger row). Ruling A15: the States card draws static open-sample copies (.open-sample,
// inert) whose docs-only .open-sample.menu-state .j3-fly .j3-options rule sets min-width: 150px (156 px panel);
// parity-menu.ts passes that width through the anchorWidth fixture input (parityInputs) so J3Popover's real
// min-width = anchor.width matches the specimen floor while J3Menu's component CSS keeps no docs-page min-width.
// The Hover card is a held copy (.state-render.hold-hover), so the kit reaches hover by real pointer input on the
// item (target: "item"). Every specimen renders inside a scroll-container layer (scrollLayer: true, A55.1).
const stateFly = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .open-sample .j3-fly`;
const exampleFly = "#example .usage-spec[data-example=J3Menu] > .open-sample .j3-fly";
const kit = "#parity-menu .j3-popover-panel";

export default {
  id: "j3menu",
  route: "/components/j3menu/",
  v138: { hash: "j3menu" },
  kit: {
    fixture: "/tests/browser/parity-menu.ts",
    component: "J3Menu",
    props: { id: "parity-menu", label: "Actions", items: [] },
  },
  parts: {
    root: ":scope",
    item: ':scope [role="menu"] > [role="menuitem"]:first-child',
    icon: ':scope [role="menu"] > [role="menuitem"]:first-child > span:first-child',
    kbd: ':scope [role="menu"] > [role="menuitem"]:first-child kbd:first-child',
  },
  states: {
    hover: {
      inventory: "Hover (#0d0707 lift)",
      drive: { v138: "rest", kit: "hover" },
      target: "item",
      scrollLayer: true,
      v138: stateFly(1),
      kit,
      props: {
        label: "Actions",
        anchorWidth: 156,
        items: [{ label: "Rename", value: "rename", icon: "edit", keys: ["F2"] }],
      },
    },
    disabled: {
      inventory: "Disabled (38%)",
      drive: "rest",
      scrollLayer: true,
      v138: stateFly(2),
      kit,
      props: {
        label: "Actions",
        anchorWidth: 156,
        items: [{ label: "Paste", value: "paste", icon: "copy", keys: ["Ctrl", "V"], disabled: true }],
      },
    },
    example: {
      inventory: "Rest (Example menu with icons, keys, submenu, divider, disabled, danger)",
      drive: "rest",
      scrollLayer: true,
      v138: exampleFly,
      kit,
      props: {
        label: "File",
        items: [
          { label: "New file", value: "new", icon: "plus", keys: ["N"] },
          { label: "Duplicate", value: "dup", icon: "copy", keys: ["D"] },
          { label: "Export as", value: "export", icon: "layers", submenu: true },
          { divider: true },
          { label: "Archive (locked)", value: "archive", icon: "lock", disabled: true },
          { label: "Delete", value: "delete", icon: "close", danger: true },
        ],
      },
    },
  },
  allow: [
    {
      id: "a55-2-example-top-crop-margin-dpr1",
      ruling: "Analyst A55.2: the example specimen's 4 px top crop margin captures the bottom border of v1.38's static trigger above the open panel; computed values, rects, and panel interior pixels match",
      cause: "v1.38's static trigger paints into the example crop's 4 px top margin above the panel while parity-menu.ts anchors invisibly (A55.2)",
      removalTrigger: "permanent",
      state: "example",
      dpr: 1,
      pixels: {
        "w1440-dpr1-s0.8": { v138Size: "146x139", kitSize: "146x139", v138Sha256: "cdbe873f8e97af46b1271b88c80bd99f661f4ba2888e601428ceac21f90362a1", kitSha256: "18b7761105b50c903f544bbe3b86c7678c99f7cdb210d8086ab31f21cdee36eb", changed: 64, maxChannelDelta: 106 },
        "w1440-dpr1-s1": { v138Size: "162x139", kitSize: "162x139", v138Sha256: "142b2e70d3fa68b87c63e682603fb013d2d6fad4fa23d54721d9ce961eec604b", kitSha256: "fa2135a7f82dc33eaf6d28ceb49fed9f3839bb2d9421655b1181c624c65c1c1a", changed: 68, maxChannelDelta: 106 },
        "w1440-dpr1-s1.15": { v138Size: "178x139", kitSize: "178x139", v138Sha256: "471e5b787a0a574a6b8234d846eb67bec26b25194dd7dd5376ea5ad110543f37", kitSha256: "3da2fd158249b4ebe292eb8e1d495c8dd57f304db96de1be3d928435aafd9f50", changed: 72, maxChannelDelta: 106 },
        "w1440-dpr1-s1.3": { v138Size: "194x139", kitSize: "194x139", v138Sha256: "56733be06d2ac74790d8e0d3d22255b3ea1b53651bfdf959187564bc3428f8a6", kitSha256: "bf853de01c8779565fb30f7f7744e919d05a008fb0977960f9d15b0f283f68ea", changed: 76, maxChannelDelta: 106 },
        "w1440-dpr1-s2": { v138Size: "274x139", kitSize: "274x139", v138Sha256: "ad04a358cde6a6a3f9e0149d0ec5a8047d4af48b4c784f366d6a962548f00047", kitSha256: "f98d8937ab323ffe1220328a60061fa937665e4d239b461b8d87c55d635ee4f6", changed: 96, maxChannelDelta: 106 },
        "w1280-dpr1-s0.8": { v138Size: "146x139", kitSize: "146x139", v138Sha256: "fe401198c91bb9967f0bfd9e6a466cb5b352b9d3b678f7112dda00f2997ced2a", kitSha256: "ea8555ad1ac531de3cbc967f5bd0eb49dc19e073335999de48b3771061196fcb", changed: 64, maxChannelDelta: 106 },
        "w1280-dpr1-s1": { v138Size: "162x139", kitSize: "162x139", v138Sha256: "142b2e70d3fa68b87c63e682603fb013d2d6fad4fa23d54721d9ce961eec604b", kitSha256: "fa2135a7f82dc33eaf6d28ceb49fed9f3839bb2d9421655b1181c624c65c1c1a", changed: 68, maxChannelDelta: 106 },
        "w1280-dpr1-s1.15": { v138Size: "178x139", kitSize: "178x139", v138Sha256: "471e5b787a0a574a6b8234d846eb67bec26b25194dd7dd5376ea5ad110543f37", kitSha256: "3da2fd158249b4ebe292eb8e1d495c8dd57f304db96de1be3d928435aafd9f50", changed: 72, maxChannelDelta: 106 },
        "w1280-dpr1-s1.3": { v138Size: "194x139", kitSize: "194x139", v138Sha256: "56733be06d2ac74790d8e0d3d22255b3ea1b53651bfdf959187564bc3428f8a6", kitSha256: "bf853de01c8779565fb30f7f7744e919d05a008fb0977960f9d15b0f283f68ea", changed: 76, maxChannelDelta: 106 },
        "w1280-dpr1-s2": { v138Size: "274x139", kitSize: "274x139", v138Sha256: "ad04a358cde6a6a3f9e0149d0ec5a8047d4af48b4c784f366d6a962548f00047", kitSha256: "f98d8937ab323ffe1220328a60061fa937665e4d239b461b8d87c55d635ee4f6", changed: 96, maxChannelDelta: 106 },
        "w1024-dpr1-s0.8": { v138Size: "146x139", kitSize: "146x139", v138Sha256: "fe401198c91bb9967f0bfd9e6a466cb5b352b9d3b678f7112dda00f2997ced2a", kitSha256: "ea8555ad1ac531de3cbc967f5bd0eb49dc19e073335999de48b3771061196fcb", changed: 64, maxChannelDelta: 106 },
        "w1024-dpr1-s1": { v138Size: "162x139", kitSize: "162x139", v138Sha256: "142b2e70d3fa68b87c63e682603fb013d2d6fad4fa23d54721d9ce961eec604b", kitSha256: "fa2135a7f82dc33eaf6d28ceb49fed9f3839bb2d9421655b1181c624c65c1c1a", changed: 68, maxChannelDelta: 106 },
        "w1024-dpr1-s1.15": { v138Size: "178x139", kitSize: "178x139", v138Sha256: "471e5b787a0a574a6b8234d846eb67bec26b25194dd7dd5376ea5ad110543f37", kitSha256: "3da2fd158249b4ebe292eb8e1d495c8dd57f304db96de1be3d928435aafd9f50", changed: 72, maxChannelDelta: 106 },
        "w1024-dpr1-s1.3": { v138Size: "194x139", kitSize: "194x139", v138Sha256: "56733be06d2ac74790d8e0d3d22255b3ea1b53651bfdf959187564bc3428f8a6", kitSha256: "bf853de01c8779565fb30f7f7744e919d05a008fb0977960f9d15b0f283f68ea", changed: 76, maxChannelDelta: 106 },
        "w1024-dpr1-s2": { v138Size: "274x139", kitSize: "274x139", v138Sha256: "ad04a358cde6a6a3f9e0149d0ec5a8047d4af48b4c784f366d6a962548f00047", kitSha256: "f98d8937ab323ffe1220328a60061fa937665e4d239b461b8d87c55d635ee4f6", changed: 96, maxChannelDelta: 106 },
      },
    },
    {
      id: "a55-2-a32-example-top-crop-margin-kbd-dpr2",
      ruling: "Analyst A55.2 / A32: the example specimen's 4 px top crop margin captures v1.38's static trigger above the panel and rounded J3Kbd corner antialiasing differs at DPR 2; computed values and rects match",
      cause: "v1.38's static trigger paints into the 4 px top crop margin above the panel and rounded J3Kbd corners antialias differently at DPR 2 (A55.2, A32)",
      removalTrigger: "permanent",
      state: "example",
      dpr: 2,
      pixels: {
        "w1440-dpr2-s0.8": { v138Size: "292x278", kitSize: "292x278", v138Sha256: "3bef0d891c9709fe090e4c1f2ed2388cf81073334ac101672b26c9c98db70f14", kitSha256: "513ec0d5bd014b34aea4478f0adf988d76aff52b40a27ea2e96554ec7bf3bae9", changed: 256, maxChannelDelta: 106 },
        "w1440-dpr2-s1": { v138Size: "324x278", kitSize: "324x278", v138Sha256: "5db959bb2e6c5c3ecf1695e676528d7a9f6cbe9d181a9ae7463d1cfb2c8786ad", kitSha256: "16ffde602a33cb31f3b685d228db661e420857f6eb362118b2181b745a68dfd4", changed: 276, maxChannelDelta: 106 },
        "w1440-dpr2-s1.15": { v138Size: "356x278", kitSize: "356x278", v138Sha256: "af8a1a117f32de583e8627c2243e09de97ab074618b7efd8d698ba42c4c0eed0", kitSha256: "787aae7609d0038d773abf68030c2fe4ea6c349526f532e54cdaf5716b624f5c", changed: 288, maxChannelDelta: 106 },
        "w1440-dpr2-s1.3": { v138Size: "388x278", kitSize: "388x278", v138Sha256: "3b641b7d54962115344c7de2bdbe9ee4efeb17c94af9a0cb9b9a285a44b44c6b", kitSha256: "d2f72d26076afd1dbd69fadce54292f47fdb73ef847509143ca67c723eeda762", changed: 304, maxChannelDelta: 106 },
        "w1440-dpr2-s2": { v138Size: "548x278", kitSize: "548x278", v138Sha256: "c4365ff517ea7be1170d0978fbde75a590e4a34864ce59acaf9593ec3a7a43da", kitSha256: "06e1780f41f0cb92e70cb7cd55c6aa3f49eef5c56acb60bb67f0f7b78ed116fa", changed: 436, maxChannelDelta: 233 },
        "w1280-dpr2-s0.8": { v138Size: "292x278", kitSize: "292x278", v138Sha256: "3bef0d891c9709fe090e4c1f2ed2388cf81073334ac101672b26c9c98db70f14", kitSha256: "513ec0d5bd014b34aea4478f0adf988d76aff52b40a27ea2e96554ec7bf3bae9", changed: 256, maxChannelDelta: 106 },
        "w1280-dpr2-s1": { v138Size: "324x278", kitSize: "324x278", v138Sha256: "5db959bb2e6c5c3ecf1695e676528d7a9f6cbe9d181a9ae7463d1cfb2c8786ad", kitSha256: "16ffde602a33cb31f3b685d228db661e420857f6eb362118b2181b745a68dfd4", changed: 276, maxChannelDelta: 106 },
        "w1280-dpr2-s1.15": { v138Size: "356x278", kitSize: "356x278", v138Sha256: "af8a1a117f32de583e8627c2243e09de97ab074618b7efd8d698ba42c4c0eed0", kitSha256: "787aae7609d0038d773abf68030c2fe4ea6c349526f532e54cdaf5716b624f5c", changed: 288, maxChannelDelta: 106 },
        "w1280-dpr2-s1.3": { v138Size: "388x278", kitSize: "388x278", v138Sha256: "3b641b7d54962115344c7de2bdbe9ee4efeb17c94af9a0cb9b9a285a44b44c6b", kitSha256: "d2f72d26076afd1dbd69fadce54292f47fdb73ef847509143ca67c723eeda762", changed: 304, maxChannelDelta: 106 },
        "w1280-dpr2-s2": { v138Size: "548x278", kitSize: "548x278", v138Sha256: "c4365ff517ea7be1170d0978fbde75a590e4a34864ce59acaf9593ec3a7a43da", kitSha256: "06e1780f41f0cb92e70cb7cd55c6aa3f49eef5c56acb60bb67f0f7b78ed116fa", changed: 436, maxChannelDelta: 233 },
        "w1024-dpr2-s0.8": { v138Size: "292x278", kitSize: "292x278", v138Sha256: "3bef0d891c9709fe090e4c1f2ed2388cf81073334ac101672b26c9c98db70f14", kitSha256: "513ec0d5bd014b34aea4478f0adf988d76aff52b40a27ea2e96554ec7bf3bae9", changed: 256, maxChannelDelta: 106 },
        "w1024-dpr2-s1": { v138Size: "324x278", kitSize: "324x278", v138Sha256: "5db959bb2e6c5c3ecf1695e676528d7a9f6cbe9d181a9ae7463d1cfb2c8786ad", kitSha256: "16ffde602a33cb31f3b685d228db661e420857f6eb362118b2181b745a68dfd4", changed: 276, maxChannelDelta: 106 },
        "w1024-dpr2-s1.15": { v138Size: "356x278", kitSize: "356x278", v138Sha256: "af8a1a117f32de583e8627c2243e09de97ab074618b7efd8d698ba42c4c0eed0", kitSha256: "787aae7609d0038d773abf68030c2fe4ea6c349526f532e54cdaf5716b624f5c", changed: 288, maxChannelDelta: 106 },
        "w1024-dpr2-s1.3": { v138Size: "388x278", kitSize: "388x278", v138Sha256: "3b641b7d54962115344c7de2bdbe9ee4efeb17c94af9a0cb9b9a285a44b44c6b", kitSha256: "d2f72d26076afd1dbd69fadce54292f47fdb73ef847509143ca67c723eeda762", changed: 304, maxChannelDelta: 106 },
        "w1024-dpr2-s2": { v138Size: "548x278", kitSize: "548x278", v138Sha256: "7e9e1c0423ce6b42befb3628da29b45dfa8b2fb60f0114fe0eba552e0731b602", kitSha256: "e429975b37dff1ceade4a5aeb4a2727536da245c325544947ba1c8d12635801a", changed: 393, maxChannelDelta: 124 },
      },
    },
    {
      id: "a47-2-example-w412-no-reference",
      kind: "named",
      ruling: "Analyst A55.3 / A47.2: v1.38 hides the open J3Menu example sample at 600 px and below, so w412 and w412-touch examples are excluded as having no v1.38 reference; phone menu behaviour is covered by browser specs",
      cause: "v1.38 hides the open example sample at 600 px and below, leaving no reference at w412 or w412-touch",
      removalTrigger: "permanent",
      scope: { states: ["example"], widths: [412], touch: [false, true] },
    },
    {
      id: "a25-f-hover-touch-unreachable",
      kind: "named",
      ruling: "Analyst A55.4 / A25 F: touch profiles have no pointer hover, so w412-touch hover is unreachable and skipped",
      cause: "Pointer hover is unreachable on coarse-pointer touch profiles (w412-touch)",
      removalTrigger: "permanent",
      scope: { states: ["hover"], widths: [412], touch: [true] },
    },
    {
      id: "a55-4-disabled-touch-bottom-sheet",
      kind: "named",
      ruling: "Analyst A55.4 (owner approval 326): on coarse-pointer touch profiles J3Menu opens as the P1 bottom sheet (placed at 0,869 against v1.38's anchored popup at 25,466); values inside the sheet match and the backdrop is D-055",
      cause: "Touch menus open as a P1 bottom sheet at 0,869 instead of v1.38's anchored popup at 25,466 (approval 326); values inside the sheet match",
      removalTrigger: "permanent",
      scope: { states: ["disabled"], widths: [412], touch: [true] },
    },
  ],
};
