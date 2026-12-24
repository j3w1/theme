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

const A283_RULING = "Analyst A283 (#586): J3Menu at zoom 1.5 and text size 2";
const A283_CAUSE = "A283: at zoom 1.5 and text size 2, v1.38's static docs sample is drawn off the device pixel grid at 1024 to 1440 px; at 412 px v1.38 matches the kit byte for byte";
const A283_CAUSE_EXAMPLE = "A283: likely the same as disabled and hover: at zoom 1.5 and text size 2, v1.38's static docs sample is drawn off the device pixel grid at 1024 to 1440 px; at 412 px v1.38 matches the kit byte for byte";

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
      v138Open: {
        trigger: "#example .usage-spec[data-example=J3Menu] > :not(.open-sample):not(.popup-stage) button",
        selector: ".j3-fly:popover-open",
        whenHidden: true,
      },
      kit,
      props: {
        label: "File",
        exampleTrigger: true,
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
      id: "a283-disabled-dpr1-5-s2-static-sample",
      ruling: A283_RULING,
      cause: A283_CAUSE,
      removalTrigger: "permanent",
      state: "disabled",
      dpr: 1.5,
      count: 3,
      pixels: {
        "w1024-dpr1.5-s2": { v138Size: "338x57", kitSize: "338x57", v138Sha256: "958ed8079e16337ef98991e18c9ac27d3f9b60a119cc2e40ee27ead9f30e2bb8", kitSha256: "8193c3f9ff2c8da0173021b9ae8a1365e496d30c109a90ee801bf92503e1ebf5", changed: 3344, maxChannelDelta: 100 },
        "w1280-dpr1.5-s2": { v138Size: "338x57", kitSize: "338x57", v138Sha256: "958ed8079e16337ef98991e18c9ac27d3f9b60a119cc2e40ee27ead9f30e2bb8", kitSha256: "8193c3f9ff2c8da0173021b9ae8a1365e496d30c109a90ee801bf92503e1ebf5", changed: 3344, maxChannelDelta: 100 },
        "w1440-dpr1.5-s2": { v138Size: "338x57", kitSize: "338x57", v138Sha256: "958ed8079e16337ef98991e18c9ac27d3f9b60a119cc2e40ee27ead9f30e2bb8", kitSha256: "8193c3f9ff2c8da0173021b9ae8a1365e496d30c109a90ee801bf92503e1ebf5", changed: 3344, maxChannelDelta: 100 },
      },
    },
    {
      id: "a283-example-dpr1-5-s2-static-sample",
      ruling: A283_RULING,
      cause: A283_CAUSE_EXAMPLE,
      removalTrigger: "permanent",
      state: "example",
      dpr: 1.5,
      count: 3,
      pixels: {
        "w1024-dpr1.5-s2": { v138Size: "411x209", kitSize: "411x209", v138Sha256: "afe4a3c77b9662f8230adbca0ca9a001e862dc7480c1bdc0d64fc01319007f61", kitSha256: "295e007a502e4ccaa200fbcbee6f1208038edea0ad39db6c40ef4374c2ad3e35", changed: 9644, maxChannelDelta: 244 },
        "w1280-dpr1.5-s2": { v138Size: "411x209", kitSize: "411x209", v138Sha256: "afe4a3c77b9662f8230adbca0ca9a001e862dc7480c1bdc0d64fc01319007f61", kitSha256: "295e007a502e4ccaa200fbcbee6f1208038edea0ad39db6c40ef4374c2ad3e35", changed: 9644, maxChannelDelta: 244 },
        "w1440-dpr1.5-s2": { v138Size: "411x209", kitSize: "411x209", v138Sha256: "afe4a3c77b9662f8230adbca0ca9a001e862dc7480c1bdc0d64fc01319007f61", kitSha256: "295e007a502e4ccaa200fbcbee6f1208038edea0ad39db6c40ef4374c2ad3e35", changed: 9644, maxChannelDelta: 244 },
      },
    },
    {
      id: "a283-hover-dpr1-5-s2-static-sample",
      ruling: A283_RULING,
      cause: A283_CAUSE,
      removalTrigger: "permanent",
      state: "hover",
      dpr: 1.5,
      count: 3,
      pixels: {
        "w1024-dpr1.5-s2": { v138Size: "276x57", kitSize: "276x57", v138Sha256: "de78517607a5872b7167c4ffb60779b0f328748f7a61ab4e13b04105262cf875", kitSha256: "e85d8bb6951fa7452c5593b965cbb461537cdac3700f35a7b44bf077c213a016", changed: 3066, maxChannelDelta: 233 },
        "w1280-dpr1.5-s2": { v138Size: "276x57", kitSize: "276x57", v138Sha256: "de78517607a5872b7167c4ffb60779b0f328748f7a61ab4e13b04105262cf875", kitSha256: "e85d8bb6951fa7452c5593b965cbb461537cdac3700f35a7b44bf077c213a016", changed: 3066, maxChannelDelta: 233 },
        "w1440-dpr1.5-s2": { v138Size: "276x57", kitSize: "276x57", v138Sha256: "de78517607a5872b7167c4ffb60779b0f328748f7a61ab4e13b04105262cf875", kitSha256: "e85d8bb6951fa7452c5593b965cbb461537cdac3700f35a7b44bf077c213a016", changed: 3066, maxChannelDelta: 233 },
      },
    },
    {
      id: "a12-touch-sheet-scrim",
      ruling: "Analyst A12 (accepted D-055): phone sheets dim the page at 65 % like every dialog and drawer; compared by value under A168",
      cause: "v1.38's popover sheet alone carried a local #0009 (60 %) backdrop; D-055 gives every scrim the one v5 backdrop role, rgb(0 0 0 / 65%).",
      removalTrigger: "permanent",
      state: "example",
      touch: true,
      part: "::backdrop",
      property: "background-color",
      v138: "rgba(0, 0, 0, 0.6)",
      kit: "rgba(0, 0, 0, 0.65)",
    },
    {
      id: "a133-touch-sheet-vs-static",
      kind: "not-comparable",
      reason: "not comparable: kit phone sheet vs v1.38 static specimen (A133)",
      ruling: "Analyst A133 (A47.2, A25 F, approval 326): J3Menu at 412 touch hover/disabled opens as a phone bottom sheet while v1.38's #states menus are static open-sample specimens",
      cause: "v1.38's #states hover and disabled menus are static .open-sample specimens (and pointer hover is unreachable on coarse touch, A25 F) while the kit opens a P1 bottom sheet on phones (approval 326); sheet geometry and item row values are asserted in packages/ui/tests/browser/menu.spec.mjs (A47.2).",
      removalTrigger: "permanent",
      scope: { states: ["hover", "disabled"], widths: [412], touch: [true] },
    },
  ],
};
