// C1 row 3: J3SplitButton against the pinned v1.38 docs page (#j3splitbutton).
// Specimens are the real split buttons in #example:
// - nth-of-type(1): primary "Sync now" (options: From a date, Full history)
// - nth-of-type(3): outline "Study" (options: Study new, Re-study)
// Analyst A121 (j3w1/theme#388):
// - R1: the frame follows v1.38 as built (1 px structure at rest, control red only while open).
// - R2 (extended to the danger trigger and danger main half): under the pointer with the menu closed they take the
//   intended hover red; v1.38 paints the selected fill because html:3516 outranks html:3613. Permanent named entries
//   on the primary trigger's background and ink (heading, R3) in that state, with pixel pins; the page draws no
//   danger split button, so the danger halves are verified in split-button.spec.mjs (R5).
// - R3: the chevron is heading white on the primary and danger fills (html:3798); decision 223's rose chevron is
//   the outline split button's, and both specimens below check it.
// - R4: the primary main half's focus ring sits 1 px inside it (A14); v1.38 draws it 1 px outside because
//   html:1521 outranks html:3596. Permanent named entry on the ring's offset only; its colour and width must match.
// - R5 (A47.2): v1.38's page draws no danger, disabled, loading or menu-open split button. Those states are verified
//   against the v1.38 cascade values in packages/ui/tests/split-button.test.ts and
//   packages/ui/tests/browser/split-button.spec.mjs, never reported here as passing.
// - R6: the second example ("Refresh", icon-only) uses an example-local glyph (data.js exGlyph, docs content per
//   A15); the kit example uses the rotate icon. It is not compared here.
const primaryV138 = "#example .j3-split-button:nth-of-type(1)";
const outlineV138 = "#example .j3-split-button:nth-of-type(3)";
const kit = "#parity-split-button";

const primaryProps = {
  label: "Sync now",
  variant: "primary",
  options: ["From a date", "Full history"],
};
const outlineProps = {
  label: "Study",
  variant: "outline",
  options: ["Study new", "Re-study"],
};

export default {
  id: "j3splitbutton",
  route: "/components/j3splitbutton/",
  v138: { hash: "j3splitbutton" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3SplitButton",
    props: { id: "parity-split-button", ...primaryProps },
  },
  parts: {
    root: ":scope",
    main: ":scope > button:first-child",
    trigger: 'button[aria-haspopup="menu"]',
    chevron: 'button[aria-haspopup="menu"] svg',
  },
  states: {
    "primary-rest": {
      inventory: "Primary · rest",
      drive: "rest",
      v138: primaryV138,
      kit,
      props: primaryProps,
    },
    "primary-hover-main": {
      inventory: "Primary · hover main half",
      drive: "hover",
      target: "main",
      v138: primaryV138,
      kit,
      props: primaryProps,
    },
    "primary-pressed-main": {
      inventory: "Primary · pressed main half",
      drive: "pressed",
      target: "main",
      v138: primaryV138,
      kit,
      props: primaryProps,
    },
    "primary-hover-trigger": {
      inventory: "Primary · hover trigger half (A121 R2)",
      drive: "hover",
      target: "trigger",
      v138: primaryV138,
      kit,
      props: primaryProps,
    },
    "primary-pressed-trigger": {
      inventory: "Primary · pressed trigger half",
      drive: "pressed",
      target: "trigger",
      v138: primaryV138,
      kit,
      props: primaryProps,
    },
    "primary-focus-main": {
      inventory: "Primary · keyboard focus main (A121 R4)",
      drive: "focus",
      target: "main",
      v138: primaryV138,
      kit,
      props: primaryProps,
    },
    "primary-focus-trigger": {
      inventory: "Primary · keyboard focus trigger",
      drive: "focus",
      target: "trigger",
      v138: primaryV138,
      kit,
      props: primaryProps,
    },
    "outline-rest": {
      inventory: "Outline · rest",
      drive: "rest",
      v138: outlineV138,
      kit,
      props: outlineProps,
    },
    "outline-hover-main": {
      inventory: "Outline · hover main half",
      drive: "hover",
      target: "main",
      v138: outlineV138,
      kit,
      props: outlineProps,
    },
    "outline-hover-trigger": {
      inventory: "Outline · hover trigger half",
      drive: "hover",
      target: "trigger",
      v138: outlineV138,
      kit,
      props: outlineProps,
    },
    "outline-pressed-main": {
      inventory: "Outline · pressed main half",
      drive: "pressed",
      target: "main",
      v138: outlineV138,
      kit,
      props: outlineProps,
    },
    "outline-pressed-trigger": {
      inventory: "Outline · pressed trigger half",
      drive: "pressed",
      target: "trigger",
      v138: outlineV138,
      kit,
      props: outlineProps,
    },
    "outline-focus-main": {
      inventory: "Outline · keyboard focus main",
      drive: "focus",
      target: "main",
      v138: outlineV138,
      kit,
      props: outlineProps,
    },
    "outline-focus-trigger": {
      inventory: "Outline · keyboard focus trigger",
      drive: "focus",
      target: "trigger",
      v138: outlineV138,
      kit,
      props: outlineProps,
    },
  },
  allow: [
    {
      "id": "a121-r2-hover-trigger-background",
      "ruling": "Analyst A121 R2 (permanent, j3w1/theme#388): the trigger under the pointer with the menu closed takes the intended active red; star 223 the button brightens on hover",
      "cause": "A121: v1.38 html:3516 specificity over html:3613 paints the selected fill and the secondary hover ink on the primary trigger; the kit keeps the intended active red and heading ink (R3).",
      "removalTrigger": "permanent",
      "state": "primary-hover-trigger",
      "part": "trigger",
      "property": "background-color",
      "v138": "rgb(20, 8, 8)",
      "kit": "rgb(229, 57, 53)"
    },
    {
      "id": "a121-r2-hover-trigger-color",
      "ruling": "Analyst A121 R2 (permanent, j3w1/theme#388): the trigger under the pointer with the menu closed takes the intended active red; star 223 the button brightens on hover",
      "cause": "A121: v1.38 html:3516 specificity over html:3613 paints the selected fill and the secondary hover ink on the primary trigger; the kit keeps the intended active red and heading ink (R3).",
      "removalTrigger": "permanent",
      "state": "primary-hover-trigger",
      "part": "trigger",
      "property": "color",
      "v138": "rgb(255, 162, 167)",
      "kit": "rgb(244, 238, 238)"
    },
    {
      "id": "a121-r2-hover-trigger-pixels",
      "ruling": "Analyst A121 R2 (permanent, j3w1/theme#388): the trigger under the pointer with the menu closed takes the intended active red; star 223 the button brightens on hover",
      "cause": "A121: v1.38 html:3516 specificity over html:3613 paints the selected fill and the secondary hover ink on the primary trigger; the kit keeps the intended active red and heading ink (R3).",
      "removalTrigger": "permanent",
      "state": "primary-hover-trigger",
      "pixels": {
        "w1024-dpr1-s0.8": {
          "v138Size": "100x32",
          "kitSize": "100x32",
          "v138Sha256": "b8f472a088033952359f9ce4dcd8ec17b80468f94326a6ef68a092638e18a91a",
          "kitSha256": "31a7e206a02b5d6f2f7592cddc4672764bb561b112a95b3111914d8af88c62d1",
          "changed": 554
        },
        "w1024-dpr1-s1": {
          "v138Size": "108x32",
          "kitSize": "108x32",
          "v138Sha256": "da7e9887cd3d4844b906fe0672a5026dd65fc02c562efca3581ad790c94ab73f",
          "kitSha256": "f37d46f502ca50a3f23cb623bc9902e4b996bc23ab99c98debb3c09e03db0ded",
          "changed": 554
        },
        "w1024-dpr1-s2": {
          "v138Size": "164x32",
          "kitSize": "164x32",
          "v138Sha256": "a74a4d18fe550ccbcc34e0f43826a6a25ae60c9e564b78b7272541102fe28200",
          "kitSha256": "2a43bacfac2a2cac0ac83ccc62cfd1056abbe428cf5cccaa56a7cf96119ee6a2",
          "changed": 554
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "125x40",
          "kitSize": "125x40",
          "v138Sha256": "3f8bb4158c07c8d13029a987007a276b6c97baab0b1a5a1cd902a9b5b8c56ec0",
          "kitSha256": "632c6838f11fba932e8a75794c61ad0f0a46c8a21e15ca19c515010afb1708c3",
          "changed": 912
        },
        "w1024-dpr1.25-s1": {
          "v138Size": "135x40",
          "kitSize": "135x40",
          "v138Sha256": "06841585e5b339c0c7574f38a45e31e967bb62af2545df51e908165b7adfe77c",
          "kitSha256": "4054e34e77c5d203c2fab6da86afcf435842983d58362495334dbb142052c888",
          "changed": 912
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "205x40",
          "kitSize": "205x40",
          "v138Sha256": "a2331a7a957010787540751d535f4a317b0eb31a80e8fca33880710e8cef33ba",
          "kitSha256": "4bd435a7649950d6794f04c4afb1cc650d4bc5e64d10c3410931b1a42e07558b",
          "changed": 912
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "150x48",
          "kitSize": "150x48",
          "v138Sha256": "f72b92b5e0aa91a42c61203408b02171cda52bad2539454c8b51a511e3dcaa35",
          "kitSha256": "23c2a85f4e45bfb3420675a621959e6940d5108a6ef1826221e51087b969865f",
          "changed": 1318
        },
        "w1024-dpr1.5-s1": {
          "v138Size": "162x48",
          "kitSize": "162x48",
          "v138Sha256": "14191039001607ebb0bc74e15b286c92514174b6cfd7dba0b78614a5cb4b063b",
          "kitSha256": "c373b37638840d50c909483460be9468669c78a37473cb3bd1d517d55504ba3e",
          "changed": 1318
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "246x48",
          "kitSize": "246x48",
          "v138Sha256": "e27908436b8c362477eea176206071cf8c3b12512cbd6c92abf251e0fd0939c9",
          "kitSha256": "50d64b138c3d4d2877cbf768145b1fe59f3cd4ed653915880c432099c7a34942",
          "changed": 1278
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "200x64",
          "kitSize": "200x64",
          "v138Sha256": "36d7be72dbdc380ea805012a1e5f2d8791f585a221d558b1e5b199a5a521ea07",
          "kitSha256": "8bb1e1e28d2d3fe72a4b0773f3ca162b80e16a812b2907c21fd7e3002ba160ac",
          "changed": 2194
        },
        "w1024-dpr2-s1": {
          "v138Size": "216x64",
          "kitSize": "216x64",
          "v138Sha256": "ffc104f66871d2d872d3ad7df42e3ec78444685930c7a8c732a7c66631438ce5",
          "kitSha256": "55778f9931d6eabd67b99bdc091f2abfd4b90843894099a3bbe17bf45b78a4cc",
          "changed": 2194
        },
        "w1024-dpr2-s2": {
          "v138Size": "328x64",
          "kitSize": "328x64",
          "v138Sha256": "17b7d2ba65c8b6a9235d95c1fa04977e39d665cd927e6dce47956114f723504b",
          "kitSha256": "55c267e0b1d52b1f9c777512d42d8c2a934c5c43fad09aa1c667527ae51a0d39",
          "changed": 2194
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "100x32",
          "kitSize": "100x32",
          "v138Sha256": "b8f472a088033952359f9ce4dcd8ec17b80468f94326a6ef68a092638e18a91a",
          "kitSha256": "31a7e206a02b5d6f2f7592cddc4672764bb561b112a95b3111914d8af88c62d1",
          "changed": 554
        },
        "w1280-dpr1-s1": {
          "v138Size": "108x32",
          "kitSize": "108x32",
          "v138Sha256": "da7e9887cd3d4844b906fe0672a5026dd65fc02c562efca3581ad790c94ab73f",
          "kitSha256": "f37d46f502ca50a3f23cb623bc9902e4b996bc23ab99c98debb3c09e03db0ded",
          "changed": 554
        },
        "w1280-dpr1-s2": {
          "v138Size": "164x32",
          "kitSize": "164x32",
          "v138Sha256": "a74a4d18fe550ccbcc34e0f43826a6a25ae60c9e564b78b7272541102fe28200",
          "kitSha256": "2a43bacfac2a2cac0ac83ccc62cfd1056abbe428cf5cccaa56a7cf96119ee6a2",
          "changed": 554
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "125x40",
          "kitSize": "125x40",
          "v138Sha256": "3f8bb4158c07c8d13029a987007a276b6c97baab0b1a5a1cd902a9b5b8c56ec0",
          "kitSha256": "632c6838f11fba932e8a75794c61ad0f0a46c8a21e15ca19c515010afb1708c3",
          "changed": 912
        },
        "w1280-dpr1.25-s1": {
          "v138Size": "135x40",
          "kitSize": "135x40",
          "v138Sha256": "06841585e5b339c0c7574f38a45e31e967bb62af2545df51e908165b7adfe77c",
          "kitSha256": "4054e34e77c5d203c2fab6da86afcf435842983d58362495334dbb142052c888",
          "changed": 912
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "205x40",
          "kitSize": "205x40",
          "v138Sha256": "a2331a7a957010787540751d535f4a317b0eb31a80e8fca33880710e8cef33ba",
          "kitSha256": "4bd435a7649950d6794f04c4afb1cc650d4bc5e64d10c3410931b1a42e07558b",
          "changed": 912
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "150x48",
          "kitSize": "150x48",
          "v138Sha256": "f72b92b5e0aa91a42c61203408b02171cda52bad2539454c8b51a511e3dcaa35",
          "kitSha256": "23c2a85f4e45bfb3420675a621959e6940d5108a6ef1826221e51087b969865f",
          "changed": 1318
        },
        "w1280-dpr1.5-s1": {
          "v138Size": "162x48",
          "kitSize": "162x48",
          "v138Sha256": "14191039001607ebb0bc74e15b286c92514174b6cfd7dba0b78614a5cb4b063b",
          "kitSha256": "c373b37638840d50c909483460be9468669c78a37473cb3bd1d517d55504ba3e",
          "changed": 1318
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "246x48",
          "kitSize": "246x48",
          "v138Sha256": "88d3d93650fcb3d0600399ef1bfce6647a2118b601f96366d1e953701662e925",
          "kitSha256": "a358b844960b5eb2e690bbfc6a18177b6a17877f7aa85c6546a5bdea3cb9b9ff",
          "changed": 1318
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "200x64",
          "kitSize": "200x64",
          "v138Sha256": "ad0995e2d5f9bc56660ef9c2a394096f381558485713c0140afd58903f7944f3",
          "kitSha256": "156eaffbe8fb34ce17e7539d459af8f9f9ae0dca33599ee29942c61c1f846b29",
          "changed": 2194
        },
        "w1280-dpr2-s1": {
          "v138Size": "216x64",
          "kitSize": "216x64",
          "v138Sha256": "abe908ca491947a463de85646ece43ca20b7960058f1cdcc6babe9bc4aea51a1",
          "kitSha256": "55778f9931d6eabd67b99bdc091f2abfd4b90843894099a3bbe17bf45b78a4cc",
          "changed": 2194
        },
        "w1280-dpr2-s2": {
          "v138Size": "328x64",
          "kitSize": "328x64",
          "v138Sha256": "26204cc58f7c93caa2ea6bde213e34b912b2df0c431aef17fc5ccec1bf4ad403",
          "kitSha256": "e9edb772d5cb9fd6c87546d7dbc10b7f16c8da9316cab989bbe8ffd120e58fbf",
          "changed": 2198
        },
        "w1440-dpr1-s0.8": {
          "v138Size": "100x32",
          "kitSize": "100x32",
          "v138Sha256": "b8f472a088033952359f9ce4dcd8ec17b80468f94326a6ef68a092638e18a91a",
          "kitSha256": "31a7e206a02b5d6f2f7592cddc4672764bb561b112a95b3111914d8af88c62d1",
          "changed": 554
        },
        "w1440-dpr1-s1": {
          "v138Size": "108x32",
          "kitSize": "108x32",
          "v138Sha256": "da7e9887cd3d4844b906fe0672a5026dd65fc02c562efca3581ad790c94ab73f",
          "kitSha256": "f37d46f502ca50a3f23cb623bc9902e4b996bc23ab99c98debb3c09e03db0ded",
          "changed": 554
        },
        "w1440-dpr1-s2": {
          "v138Size": "164x32",
          "kitSize": "164x32",
          "v138Sha256": "a74a4d18fe550ccbcc34e0f43826a6a25ae60c9e564b78b7272541102fe28200",
          "kitSha256": "2a43bacfac2a2cac0ac83ccc62cfd1056abbe428cf5cccaa56a7cf96119ee6a2",
          "changed": 554
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "125x40",
          "kitSize": "125x40",
          "v138Sha256": "3f8bb4158c07c8d13029a987007a276b6c97baab0b1a5a1cd902a9b5b8c56ec0",
          "kitSha256": "632c6838f11fba932e8a75794c61ad0f0a46c8a21e15ca19c515010afb1708c3",
          "changed": 912
        },
        "w1440-dpr1.25-s1": {
          "v138Size": "135x40",
          "kitSize": "135x40",
          "v138Sha256": "06841585e5b339c0c7574f38a45e31e967bb62af2545df51e908165b7adfe77c",
          "kitSha256": "4054e34e77c5d203c2fab6da86afcf435842983d58362495334dbb142052c888",
          "changed": 912
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "205x40",
          "kitSize": "205x40",
          "v138Sha256": "a2331a7a957010787540751d535f4a317b0eb31a80e8fca33880710e8cef33ba",
          "kitSha256": "4bd435a7649950d6794f04c4afb1cc650d4bc5e64d10c3410931b1a42e07558b",
          "changed": 912
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "150x48",
          "kitSize": "150x48",
          "v138Sha256": "f72b92b5e0aa91a42c61203408b02171cda52bad2539454c8b51a511e3dcaa35",
          "kitSha256": "23c2a85f4e45bfb3420675a621959e6940d5108a6ef1826221e51087b969865f",
          "changed": 1318
        },
        "w1440-dpr1.5-s1": {
          "v138Size": "162x48",
          "kitSize": "162x48",
          "v138Sha256": "14191039001607ebb0bc74e15b286c92514174b6cfd7dba0b78614a5cb4b063b",
          "kitSha256": "c373b37638840d50c909483460be9468669c78a37473cb3bd1d517d55504ba3e",
          "changed": 1318
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "246x48",
          "kitSize": "246x48",
          "v138Sha256": "88d3d93650fcb3d0600399ef1bfce6647a2118b601f96366d1e953701662e925",
          "kitSha256": "a358b844960b5eb2e690bbfc6a18177b6a17877f7aa85c6546a5bdea3cb9b9ff",
          "changed": 1318
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "200x64",
          "kitSize": "200x64",
          "v138Sha256": "ad0995e2d5f9bc56660ef9c2a394096f381558485713c0140afd58903f7944f3",
          "kitSha256": "156eaffbe8fb34ce17e7539d459af8f9f9ae0dca33599ee29942c61c1f846b29",
          "changed": 2194
        },
        "w1440-dpr2-s1": {
          "v138Size": "216x64",
          "kitSize": "216x64",
          "v138Sha256": "abe908ca491947a463de85646ece43ca20b7960058f1cdcc6babe9bc4aea51a1",
          "kitSha256": "55778f9931d6eabd67b99bdc091f2abfd4b90843894099a3bbe17bf45b78a4cc",
          "changed": 2194
        },
        "w1440-dpr2-s2": {
          "v138Size": "328x64",
          "kitSize": "328x64",
          "v138Sha256": "26204cc58f7c93caa2ea6bde213e34b912b2df0c431aef17fc5ccec1bf4ad403",
          "kitSha256": "e9edb772d5cb9fd6c87546d7dbc10b7f16c8da9316cab989bbe8ffd120e58fbf",
          "changed": 2198
        },
        "w412-dpr1-s0.8": {
          "v138Size": "100x32",
          "kitSize": "100x32",
          "v138Sha256": "b8f472a088033952359f9ce4dcd8ec17b80468f94326a6ef68a092638e18a91a",
          "kitSha256": "31a7e206a02b5d6f2f7592cddc4672764bb561b112a95b3111914d8af88c62d1",
          "changed": 554
        },
        "w412-dpr1-s1": {
          "v138Size": "108x32",
          "kitSize": "108x32",
          "v138Sha256": "da7e9887cd3d4844b906fe0672a5026dd65fc02c562efca3581ad790c94ab73f",
          "kitSha256": "f37d46f502ca50a3f23cb623bc9902e4b996bc23ab99c98debb3c09e03db0ded",
          "changed": 554
        },
        "w412-dpr1-s2": {
          "v138Size": "164x32",
          "kitSize": "164x32",
          "v138Sha256": "a74a4d18fe550ccbcc34e0f43826a6a25ae60c9e564b78b7272541102fe28200",
          "kitSha256": "2a43bacfac2a2cac0ac83ccc62cfd1056abbe428cf5cccaa56a7cf96119ee6a2",
          "changed": 554
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "125x40",
          "kitSize": "125x40",
          "v138Sha256": "3f8bb4158c07c8d13029a987007a276b6c97baab0b1a5a1cd902a9b5b8c56ec0",
          "kitSha256": "632c6838f11fba932e8a75794c61ad0f0a46c8a21e15ca19c515010afb1708c3",
          "changed": 912
        },
        "w412-dpr1.25-s1": {
          "v138Size": "135x40",
          "kitSize": "135x40",
          "v138Sha256": "06841585e5b339c0c7574f38a45e31e967bb62af2545df51e908165b7adfe77c",
          "kitSha256": "4054e34e77c5d203c2fab6da86afcf435842983d58362495334dbb142052c888",
          "changed": 912
        },
        "w412-dpr1.25-s2": {
          "v138Size": "205x40",
          "kitSize": "205x40",
          "v138Sha256": "a2331a7a957010787540751d535f4a317b0eb31a80e8fca33880710e8cef33ba",
          "kitSha256": "4bd435a7649950d6794f04c4afb1cc650d4bc5e64d10c3410931b1a42e07558b",
          "changed": 912
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "150x48",
          "kitSize": "150x48",
          "v138Sha256": "f72b92b5e0aa91a42c61203408b02171cda52bad2539454c8b51a511e3dcaa35",
          "kitSha256": "23c2a85f4e45bfb3420675a621959e6940d5108a6ef1826221e51087b969865f",
          "changed": 1318
        },
        "w412-dpr1.5-s1": {
          "v138Size": "162x48",
          "kitSize": "162x48",
          "v138Sha256": "14191039001607ebb0bc74e15b286c92514174b6cfd7dba0b78614a5cb4b063b",
          "kitSha256": "c373b37638840d50c909483460be9468669c78a37473cb3bd1d517d55504ba3e",
          "changed": 1318
        },
        "w412-dpr1.5-s2": {
          "v138Size": "246x48",
          "kitSize": "246x48",
          "v138Sha256": "4dab38b74d39d5ca42010994729909f7d0743241fb27856feb89bdebfc843e37",
          "kitSha256": "579839e8577faf5ce52b5159f5f73857d9f19d64d69a380dfe069a9f51e65abc",
          "changed": 1318
        },
        "w412-dpr2-s0.8": {
          "v138Size": "200x64",
          "kitSize": "200x64",
          "v138Sha256": "ad0995e2d5f9bc56660ef9c2a394096f381558485713c0140afd58903f7944f3",
          "kitSha256": "156eaffbe8fb34ce17e7539d459af8f9f9ae0dca33599ee29942c61c1f846b29",
          "changed": 2194
        },
        "w412-dpr2-s1": {
          "v138Size": "216x64",
          "kitSize": "216x64",
          "v138Sha256": "ffc104f66871d2d872d3ad7df42e3ec78444685930c7a8c732a7c66631438ce5",
          "kitSha256": "55778f9931d6eabd67b99bdc091f2abfd4b90843894099a3bbe17bf45b78a4cc",
          "changed": 2194
        },
        "w412-dpr2-s2": {
          "v138Size": "328x64",
          "kitSize": "328x64",
          "v138Sha256": "26204cc58f7c93caa2ea6bde213e34b912b2df0c431aef17fc5ccec1bf4ad403",
          "kitSha256": "e9edb772d5cb9fd6c87546d7dbc10b7f16c8da9316cab989bbe8ffd120e58fbf",
          "changed": 2198
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "116x32",
          "kitSize": "116x32",
          "v138Sha256": "a73374fc19bb5b732ebd28bb55fadbdf53b6284c079980cb244e582ac04684ae",
          "kitSha256": "944c86af43896640f0740581f22f0d7bc95311dc6a6019cd7d9d2a2f032e065b",
          "changed": 554
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "124x32",
          "kitSize": "124x32",
          "v138Sha256": "cd903158154c7d241daeab12802b21e72b028b1aa2194d1135df4a3565f2a61b",
          "kitSha256": "dd10a00245c62da18f3704f6030d46d25451d08eff389cd3fcf2d55ec460270f",
          "changed": 554
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "145x40",
          "kitSize": "145x40",
          "v138Sha256": "5cbc556ee501a47e5ff2f602368a84f565d72fe22978603ad745354fe50cbec5",
          "kitSha256": "c836154fda82e10cce0576f14271b1738cccdc3ddf1b156e7ca8e5885680a36c",
          "changed": 912
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "155x40",
          "kitSize": "155x40",
          "v138Sha256": "2628b74dc77e6bbe1e8da62480fd5462076c65a4535b4d333d6fa2e3c4612ca0",
          "kitSha256": "8c41164a1923d373cfb64557a34b5d41e6f6700350bba82db0c5f4655d732248",
          "changed": 912
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "174x48",
          "kitSize": "174x48",
          "v138Sha256": "fcd6b93f22675eb0e0aebfdf17df285e1a61740ea43fe43c2e9f3366cf75009d",
          "kitSha256": "3d1189c093e9a57b123a5f91d13b4b071ff2375def2b6139ef609bd72ea45af2",
          "changed": 1318
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "186x48",
          "kitSize": "186x48",
          "v138Sha256": "2ae3755d5fe683175167e83942fe97ad8445d163bbeab8a8902c9757827a6a9d",
          "kitSha256": "64cc1f330b97e4273f44f745c6f355c600d42e1fe5877b9506703bffb6ea51d9",
          "changed": 1318
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "232x64",
          "kitSize": "232x64",
          "v138Sha256": "56a3da3266e0f6260dd78cc0ec254a6274061c88d30ad0b633738cbbdf27357b",
          "kitSha256": "1053eeee51bb726d994e88414f7eba863b635c7ba9c2d0813defaa532f385dd4",
          "changed": 2194
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "248x64",
          "kitSize": "248x64",
          "v138Sha256": "5cfa473fa371778b5b6fd62e3f840788bd9ecce897ab0f0b306974b533608236",
          "kitSha256": "ef2e4553b5a9beb7c4b7d355601eb421aab6b8ea4d163372162364d5015b6e57",
          "changed": 2198
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "116x32",
          "kitSize": "116x32",
          "v138Sha256": "a73374fc19bb5b732ebd28bb55fadbdf53b6284c079980cb244e582ac04684ae",
          "kitSha256": "944c86af43896640f0740581f22f0d7bc95311dc6a6019cd7d9d2a2f032e065b",
          "changed": 554
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "124x32",
          "kitSize": "124x32",
          "v138Sha256": "cd903158154c7d241daeab12802b21e72b028b1aa2194d1135df4a3565f2a61b",
          "kitSha256": "dd10a00245c62da18f3704f6030d46d25451d08eff389cd3fcf2d55ec460270f",
          "changed": 554
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "145x40",
          "kitSize": "145x40",
          "v138Sha256": "5cbc556ee501a47e5ff2f602368a84f565d72fe22978603ad745354fe50cbec5",
          "kitSha256": "c836154fda82e10cce0576f14271b1738cccdc3ddf1b156e7ca8e5885680a36c",
          "changed": 912
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "155x40",
          "kitSize": "155x40",
          "v138Sha256": "9eea4889673378fd7e60e9dcba21fa6e9f2c115b8be417d9c6d1f07f53cc2d03",
          "kitSha256": "a4e11e3c0f05d3971df98aa5a647781800fe0542f420eb1e6c8a322177e525dc",
          "changed": 912
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "174x48",
          "kitSize": "174x48",
          "v138Sha256": "68e09a5b2b0afa9e4c1337e4ca7f0d62ad6776dbf47c2fc9374544158e7c2f20",
          "kitSha256": "917dc3c8f41eba3c4b9c32f9e56b70c76b80acae05cb509ac433bd302d35bf52",
          "changed": 1318
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "186x48",
          "kitSize": "186x48",
          "v138Sha256": "7d90a72a12556e0d56f9afd021f368477cc1b21f15ab25453aad7526b07b0d4c",
          "kitSha256": "5b968ada30bd4e74aa2f606145a0781a27f84e512cbeee028738d3673d517596",
          "changed": 1318
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "232x64",
          "kitSize": "232x64",
          "v138Sha256": "56a3da3266e0f6260dd78cc0ec254a6274061c88d30ad0b633738cbbdf27357b",
          "kitSha256": "1053eeee51bb726d994e88414f7eba863b635c7ba9c2d0813defaa532f385dd4",
          "changed": 2194
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "248x64",
          "kitSize": "248x64",
          "v138Sha256": "5cfa473fa371778b5b6fd62e3f840788bd9ecce897ab0f0b306974b533608236",
          "kitSha256": "ef2e4553b5a9beb7c4b7d355601eb421aab6b8ea4d163372162364d5015b6e57",
          "changed": 2198
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "116x32",
          "kitSize": "116x32",
          "v138Sha256": "a73374fc19bb5b732ebd28bb55fadbdf53b6284c079980cb244e582ac04684ae",
          "kitSha256": "944c86af43896640f0740581f22f0d7bc95311dc6a6019cd7d9d2a2f032e065b",
          "changed": 554
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "124x32",
          "kitSize": "124x32",
          "v138Sha256": "cd903158154c7d241daeab12802b21e72b028b1aa2194d1135df4a3565f2a61b",
          "kitSha256": "dd10a00245c62da18f3704f6030d46d25451d08eff389cd3fcf2d55ec460270f",
          "changed": 554
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "145x40",
          "kitSize": "145x40",
          "v138Sha256": "5cbc556ee501a47e5ff2f602368a84f565d72fe22978603ad745354fe50cbec5",
          "kitSha256": "c836154fda82e10cce0576f14271b1738cccdc3ddf1b156e7ca8e5885680a36c",
          "changed": 912
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "155x40",
          "kitSize": "155x40",
          "v138Sha256": "2628b74dc77e6bbe1e8da62480fd5462076c65a4535b4d333d6fa2e3c4612ca0",
          "kitSha256": "8c41164a1923d373cfb64557a34b5d41e6f6700350bba82db0c5f4655d732248",
          "changed": 912
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "174x48",
          "kitSize": "174x48",
          "v138Sha256": "68e09a5b2b0afa9e4c1337e4ca7f0d62ad6776dbf47c2fc9374544158e7c2f20",
          "kitSha256": "917dc3c8f41eba3c4b9c32f9e56b70c76b80acae05cb509ac433bd302d35bf52",
          "changed": 1318
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "186x48",
          "kitSize": "186x48",
          "v138Sha256": "2ae3755d5fe683175167e83942fe97ad8445d163bbeab8a8902c9757827a6a9d",
          "kitSha256": "64cc1f330b97e4273f44f745c6f355c600d42e1fe5877b9506703bffb6ea51d9",
          "changed": 1318
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "232x64",
          "kitSize": "232x64",
          "v138Sha256": "56a3da3266e0f6260dd78cc0ec254a6274061c88d30ad0b633738cbbdf27357b",
          "kitSha256": "1053eeee51bb726d994e88414f7eba863b635c7ba9c2d0813defaa532f385dd4",
          "changed": 2194
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "248x64",
          "kitSize": "248x64",
          "v138Sha256": "5cfa473fa371778b5b6fd62e3f840788bd9ecce897ab0f0b306974b533608236",
          "kitSha256": "ef2e4553b5a9beb7c4b7d355601eb421aab6b8ea4d163372162364d5015b6e57",
          "changed": 2198
        },
        "w412-dpr1-s1.15": {
          "v138Size": "116x32",
          "kitSize": "116x32",
          "v138Sha256": "a73374fc19bb5b732ebd28bb55fadbdf53b6284c079980cb244e582ac04684ae",
          "kitSha256": "944c86af43896640f0740581f22f0d7bc95311dc6a6019cd7d9d2a2f032e065b",
          "changed": 554
        },
        "w412-dpr1-s1.3": {
          "v138Size": "124x32",
          "kitSize": "124x32",
          "v138Sha256": "cd903158154c7d241daeab12802b21e72b028b1aa2194d1135df4a3565f2a61b",
          "kitSha256": "dd10a00245c62da18f3704f6030d46d25451d08eff389cd3fcf2d55ec460270f",
          "changed": 554
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "145x40",
          "kitSize": "145x40",
          "v138Sha256": "5cbc556ee501a47e5ff2f602368a84f565d72fe22978603ad745354fe50cbec5",
          "kitSha256": "c836154fda82e10cce0576f14271b1738cccdc3ddf1b156e7ca8e5885680a36c",
          "changed": 912
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "155x40",
          "kitSize": "155x40",
          "v138Sha256": "2628b74dc77e6bbe1e8da62480fd5462076c65a4535b4d333d6fa2e3c4612ca0",
          "kitSha256": "8c41164a1923d373cfb64557a34b5d41e6f6700350bba82db0c5f4655d732248",
          "changed": 912
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "174x48",
          "kitSize": "174x48",
          "v138Sha256": "68e09a5b2b0afa9e4c1337e4ca7f0d62ad6776dbf47c2fc9374544158e7c2f20",
          "kitSha256": "917dc3c8f41eba3c4b9c32f9e56b70c76b80acae05cb509ac433bd302d35bf52",
          "changed": 1318
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "186x48",
          "kitSize": "186x48",
          "v138Sha256": "2ae3755d5fe683175167e83942fe97ad8445d163bbeab8a8902c9757827a6a9d",
          "kitSha256": "64cc1f330b97e4273f44f745c6f355c600d42e1fe5877b9506703bffb6ea51d9",
          "changed": 1318
        },
        "w412-dpr2-s1.15": {
          "v138Size": "232x64",
          "kitSize": "232x64",
          "v138Sha256": "56a3da3266e0f6260dd78cc0ec254a6274061c88d30ad0b633738cbbdf27357b",
          "kitSha256": "1053eeee51bb726d994e88414f7eba863b635c7ba9c2d0813defaa532f385dd4",
          "changed": 2194
        },
        "w412-dpr2-s1.3": {
          "v138Size": "248x64",
          "kitSize": "248x64",
          "v138Sha256": "b21a0f9247417dced6fda21a4e9499a320cbb23b5e6f8157f9f9992a36ad7ff4",
          "kitSha256": "3743d7d657a9b1fec06a1b1363cbcba01a3522a933dd2745fefbaac055048734",
          "changed": 2198
        }
      }
    },
    {
      "id": "a121-r3-pressed-trigger-color",
      "ruling": "Analyst A121 R2/R3 (permanent, j3w1/theme#388): the chevron and ink stay heading on the primary fill in every enabled state",
      "cause": "A121: v1.38 html:3516 specificity over html:3798 gives the held primary trigger the secondary hover ink; the chevron still paints heading (0 changed pixels).",
      "removalTrigger": "permanent",
      "state": "primary-pressed-trigger",
      "part": "trigger",
      "property": "color",
      "v138": "rgb(255, 162, 167)",
      "kit": "rgb(244, 238, 238)"
    },
    {
      "id": "a121-r4-focus-main-offset",
      "ruling": "Analyst A121 R4 (permanent, j3w1/theme#388): the primary main half's focus ring sits 1 px inside it (A14); colour and width match",
      "cause": "A121: html:1521 specificity over A14/html:3596 puts v1.38's primary main focus ring 1 px outside the half.",
      "removalTrigger": "permanent",
      "state": "primary-focus-main",
      "part": "main",
      "property": "outline-offset",
      "v138": "1px",
      "kit": "-1px"
    },
    {
      "id": "a121-r4-focus-main-pixels",
      "ruling": "Analyst A121 R4 (permanent, j3w1/theme#388): the primary main half's focus ring sits 1 px inside it (A14); colour and width match",
      "cause": "A121: html:1521 specificity over A14/html:3596 puts v1.38's primary main focus ring 1 px outside the half.",
      "removalTrigger": "permanent",
      "state": "primary-focus-main",
      "pixels": {
        "w1024-dpr1-s0.8": {
          "v138Size": "100x32",
          "kitSize": "100x32",
          "v138Sha256": "54aa45efe16dbe3451752096ee586fe609385b83bb5658bbedba4dfd46aee251",
          "kitSha256": "f260b57025e8ed5736db1c435198762158b9ec2d0bcabb97ed852199bbe1c584",
          "changed": 352
        },
        "w1024-dpr1-s1": {
          "v138Size": "108x32",
          "kitSize": "108x32",
          "v138Sha256": "224ca166ec5839f111fb1df7a043fd59e9ddfedb8efb5f2ad8d280aee51a80e2",
          "kitSha256": "d5364aeae223a86c8e201dcf1fc626cb1a9ea3311983cab41f51588b8056c50c",
          "changed": 384
        },
        "w1024-dpr1-s2": {
          "v138Size": "164x32",
          "kitSize": "164x32",
          "v138Sha256": "bd6e558ac4f94dfd2f314e6649d4b7f819aeba10e9c94cdd50c37128bffbb1d8",
          "kitSha256": "b2288501ac1d50afeca740cb8f8b053e1083ace7add4e4de4e02eff1f43cf13b",
          "changed": 608
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "125x40",
          "kitSize": "125x40",
          "v138Sha256": "ad81229c84d4d5336962f63dae4beb87ba8252ab925ba150cd03bdbbb0003566",
          "kitSha256": "477297610a7ac9f449f0a3737d43d64de37aa5f7f462290c66bd43dd447f1309",
          "changed": 884
        },
        "w1024-dpr1.25-s1": {
          "v138Size": "135x40",
          "kitSize": "135x40",
          "v138Sha256": "c73751859e8462399aaa0fa5362f69fe64a36bb393e87225bcf42f0637519d5c",
          "kitSha256": "06d0437a356071c4a56f29a2311ecf2ddd674f93c691936f74f6c1a78865dff6",
          "changed": 964
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "205x40",
          "kitSize": "205x40",
          "v138Sha256": "1e393dedd74c25f67feaf4a09a1f7e8e6ecaf03f945412092e5933fc3f6905de",
          "kitSha256": "cb27735ff55a72ccee58fcb1008809881d35e8f6f63dfeb039a8c2bac5fe8b54",
          "changed": 1524
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "150x48",
          "kitSize": "150x48",
          "v138Sha256": "7b56f6a6d1f76d13455fcc2567b8af654148385326e64edfd4b4b29eead826ec",
          "kitSha256": "74414febc41e8029f65d9e05e85b5bc9b8eba96936609975874b607c96b49f48",
          "changed": 1064
        },
        "w1024-dpr1.5-s1": {
          "v138Size": "162x48",
          "kitSize": "162x48",
          "v138Sha256": "a03368f90749bee96e0e0f07f2c8583a850cad15c4b952804cff321358cd4b04",
          "kitSha256": "e0d14de8bcc3107757aeb68a6af087ba75294e6f84d88402f29726c83519a4b5",
          "changed": 1160
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "246x48",
          "kitSize": "246x48",
          "v138Sha256": "79c6ec576d79e626128367fc1521f52b8eac8a1fc6a9ca10198ee778bfc2bea9",
          "kitSha256": "78058925f6a0098ea37590f5b3d7e4494703f2d7c436d0f66e365219779ddd35",
          "changed": 1824
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "200x64",
          "kitSize": "200x64",
          "v138Sha256": "99c596636e4b315843df34d5f18f02a080ac3afca39922c2c470983d26aff56b",
          "kitSha256": "44d8f7a25dba72bc9a1fd32b0e32272aa2c2867704e567f91dcd505653ee93ef",
          "changed": 1408
        },
        "w1024-dpr2-s1": {
          "v138Size": "216x64",
          "kitSize": "216x64",
          "v138Sha256": "93790d493eb3cdb02265dab3874830a653d516ac93ee8a072294e4f79b2071ca",
          "kitSha256": "7067efc5685ea3b84d780501d2937806441ff8709765af77809ced71a52907f5",
          "changed": 1536
        },
        "w1024-dpr2-s2": {
          "v138Size": "328x64",
          "kitSize": "328x64",
          "v138Sha256": "07cd53b1e3c6e5a582a0e05bf331fc71bcd3380c44d16a26adcc217207dfbc88",
          "kitSha256": "dfb0e8145b4447657a276baebd44e46d8f7b6f8cbbe92dfb3fc6c475940028e8",
          "changed": 2432
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "100x32",
          "kitSize": "100x32",
          "v138Sha256": "54aa45efe16dbe3451752096ee586fe609385b83bb5658bbedba4dfd46aee251",
          "kitSha256": "f260b57025e8ed5736db1c435198762158b9ec2d0bcabb97ed852199bbe1c584",
          "changed": 352
        },
        "w1280-dpr1-s1": {
          "v138Size": "108x32",
          "kitSize": "108x32",
          "v138Sha256": "224ca166ec5839f111fb1df7a043fd59e9ddfedb8efb5f2ad8d280aee51a80e2",
          "kitSha256": "d5364aeae223a86c8e201dcf1fc626cb1a9ea3311983cab41f51588b8056c50c",
          "changed": 384
        },
        "w1280-dpr1-s2": {
          "v138Size": "164x32",
          "kitSize": "164x32",
          "v138Sha256": "bd6e558ac4f94dfd2f314e6649d4b7f819aeba10e9c94cdd50c37128bffbb1d8",
          "kitSha256": "b2288501ac1d50afeca740cb8f8b053e1083ace7add4e4de4e02eff1f43cf13b",
          "changed": 608
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "125x40",
          "kitSize": "125x40",
          "v138Sha256": "ad81229c84d4d5336962f63dae4beb87ba8252ab925ba150cd03bdbbb0003566",
          "kitSha256": "477297610a7ac9f449f0a3737d43d64de37aa5f7f462290c66bd43dd447f1309",
          "changed": 884
        },
        "w1280-dpr1.25-s1": {
          "v138Size": "135x40",
          "kitSize": "135x40",
          "v138Sha256": "c73751859e8462399aaa0fa5362f69fe64a36bb393e87225bcf42f0637519d5c",
          "kitSha256": "06d0437a356071c4a56f29a2311ecf2ddd674f93c691936f74f6c1a78865dff6",
          "changed": 964
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "205x40",
          "kitSize": "205x40",
          "v138Sha256": "1e393dedd74c25f67feaf4a09a1f7e8e6ecaf03f945412092e5933fc3f6905de",
          "kitSha256": "cb27735ff55a72ccee58fcb1008809881d35e8f6f63dfeb039a8c2bac5fe8b54",
          "changed": 1524
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "150x48",
          "kitSize": "150x48",
          "v138Sha256": "7b56f6a6d1f76d13455fcc2567b8af654148385326e64edfd4b4b29eead826ec",
          "kitSha256": "74414febc41e8029f65d9e05e85b5bc9b8eba96936609975874b607c96b49f48",
          "changed": 1064
        },
        "w1280-dpr1.5-s1": {
          "v138Size": "162x48",
          "kitSize": "162x48",
          "v138Sha256": "a03368f90749bee96e0e0f07f2c8583a850cad15c4b952804cff321358cd4b04",
          "kitSha256": "e0d14de8bcc3107757aeb68a6af087ba75294e6f84d88402f29726c83519a4b5",
          "changed": 1160
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "246x48",
          "kitSize": "246x48",
          "v138Sha256": "5ff6872fe959a70684b0cbfabb06d703e61ba7028405ba0f6ba9aa37ca763049",
          "kitSha256": "a23271a25caf59b6f0ad9f80b628b5204f3ed27a3e0095b735a1feca2888f20c",
          "changed": 1832
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "200x64",
          "kitSize": "200x64",
          "v138Sha256": "7199a5bbcb22c8fc5d6d3ebd255279bd4af3aeceb5e88c5d05c098761d0bc1f5",
          "kitSha256": "94a45a7e2b3b19cc05e190f02a57dae349ab3becc2f72a08fb5b985a002ac45f",
          "changed": 1408
        },
        "w1280-dpr2-s1": {
          "v138Size": "216x64",
          "kitSize": "216x64",
          "v138Sha256": "aea98440ee51f0b0fad2cd97b4b061638ccaf9c39872701c9329bee97bec2cb4",
          "kitSha256": "bcec8297fa23acfadbdd040216425f634f360d68598aa262031ac8623b440cad",
          "changed": 1536
        },
        "w1280-dpr2-s2": {
          "v138Size": "328x64",
          "kitSize": "328x64",
          "v138Sha256": "4c69c407197dd003a2fddd2bdc4df18072c4d877cae1ea243bf2b3d3f43ef8e7",
          "kitSha256": "79dd30bca8e87f6697bf4206f3ed8c66192915299409737b4c9ba5ce5805c9aa",
          "changed": 2432
        },
        "w1440-dpr1-s0.8": {
          "v138Size": "100x32",
          "kitSize": "100x32",
          "v138Sha256": "54aa45efe16dbe3451752096ee586fe609385b83bb5658bbedba4dfd46aee251",
          "kitSha256": "f260b57025e8ed5736db1c435198762158b9ec2d0bcabb97ed852199bbe1c584",
          "changed": 352
        },
        "w1440-dpr1-s1": {
          "v138Size": "108x32",
          "kitSize": "108x32",
          "v138Sha256": "224ca166ec5839f111fb1df7a043fd59e9ddfedb8efb5f2ad8d280aee51a80e2",
          "kitSha256": "d5364aeae223a86c8e201dcf1fc626cb1a9ea3311983cab41f51588b8056c50c",
          "changed": 384
        },
        "w1440-dpr1-s2": {
          "v138Size": "164x32",
          "kitSize": "164x32",
          "v138Sha256": "bd6e558ac4f94dfd2f314e6649d4b7f819aeba10e9c94cdd50c37128bffbb1d8",
          "kitSha256": "b2288501ac1d50afeca740cb8f8b053e1083ace7add4e4de4e02eff1f43cf13b",
          "changed": 608
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "125x40",
          "kitSize": "125x40",
          "v138Sha256": "ad81229c84d4d5336962f63dae4beb87ba8252ab925ba150cd03bdbbb0003566",
          "kitSha256": "477297610a7ac9f449f0a3737d43d64de37aa5f7f462290c66bd43dd447f1309",
          "changed": 884
        },
        "w1440-dpr1.25-s1": {
          "v138Size": "135x40",
          "kitSize": "135x40",
          "v138Sha256": "c73751859e8462399aaa0fa5362f69fe64a36bb393e87225bcf42f0637519d5c",
          "kitSha256": "06d0437a356071c4a56f29a2311ecf2ddd674f93c691936f74f6c1a78865dff6",
          "changed": 964
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "205x40",
          "kitSize": "205x40",
          "v138Sha256": "1e393dedd74c25f67feaf4a09a1f7e8e6ecaf03f945412092e5933fc3f6905de",
          "kitSha256": "cb27735ff55a72ccee58fcb1008809881d35e8f6f63dfeb039a8c2bac5fe8b54",
          "changed": 1524
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "150x48",
          "kitSize": "150x48",
          "v138Sha256": "7b56f6a6d1f76d13455fcc2567b8af654148385326e64edfd4b4b29eead826ec",
          "kitSha256": "74414febc41e8029f65d9e05e85b5bc9b8eba96936609975874b607c96b49f48",
          "changed": 1064
        },
        "w1440-dpr1.5-s1": {
          "v138Size": "162x48",
          "kitSize": "162x48",
          "v138Sha256": "a03368f90749bee96e0e0f07f2c8583a850cad15c4b952804cff321358cd4b04",
          "kitSha256": "e0d14de8bcc3107757aeb68a6af087ba75294e6f84d88402f29726c83519a4b5",
          "changed": 1160
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "246x48",
          "kitSize": "246x48",
          "v138Sha256": "5ff6872fe959a70684b0cbfabb06d703e61ba7028405ba0f6ba9aa37ca763049",
          "kitSha256": "a23271a25caf59b6f0ad9f80b628b5204f3ed27a3e0095b735a1feca2888f20c",
          "changed": 1832
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "200x64",
          "kitSize": "200x64",
          "v138Sha256": "7199a5bbcb22c8fc5d6d3ebd255279bd4af3aeceb5e88c5d05c098761d0bc1f5",
          "kitSha256": "94a45a7e2b3b19cc05e190f02a57dae349ab3becc2f72a08fb5b985a002ac45f",
          "changed": 1408
        },
        "w1440-dpr2-s1": {
          "v138Size": "216x64",
          "kitSize": "216x64",
          "v138Sha256": "aea98440ee51f0b0fad2cd97b4b061638ccaf9c39872701c9329bee97bec2cb4",
          "kitSha256": "bcec8297fa23acfadbdd040216425f634f360d68598aa262031ac8623b440cad",
          "changed": 1536
        },
        "w1440-dpr2-s2": {
          "v138Size": "328x64",
          "kitSize": "328x64",
          "v138Sha256": "4c69c407197dd003a2fddd2bdc4df18072c4d877cae1ea243bf2b3d3f43ef8e7",
          "kitSha256": "79dd30bca8e87f6697bf4206f3ed8c66192915299409737b4c9ba5ce5805c9aa",
          "changed": 2432
        },
        "w412-dpr1-s0.8": {
          "v138Size": "100x32",
          "kitSize": "100x32",
          "v138Sha256": "54aa45efe16dbe3451752096ee586fe609385b83bb5658bbedba4dfd46aee251",
          "kitSha256": "f260b57025e8ed5736db1c435198762158b9ec2d0bcabb97ed852199bbe1c584",
          "changed": 352
        },
        "w412-dpr1-s1": {
          "v138Size": "108x32",
          "kitSize": "108x32",
          "v138Sha256": "224ca166ec5839f111fb1df7a043fd59e9ddfedb8efb5f2ad8d280aee51a80e2",
          "kitSha256": "d5364aeae223a86c8e201dcf1fc626cb1a9ea3311983cab41f51588b8056c50c",
          "changed": 384
        },
        "w412-dpr1-s2": {
          "v138Size": "164x32",
          "kitSize": "164x32",
          "v138Sha256": "bd6e558ac4f94dfd2f314e6649d4b7f819aeba10e9c94cdd50c37128bffbb1d8",
          "kitSha256": "b2288501ac1d50afeca740cb8f8b053e1083ace7add4e4de4e02eff1f43cf13b",
          "changed": 608
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "125x40",
          "kitSize": "125x40",
          "v138Sha256": "ad81229c84d4d5336962f63dae4beb87ba8252ab925ba150cd03bdbbb0003566",
          "kitSha256": "477297610a7ac9f449f0a3737d43d64de37aa5f7f462290c66bd43dd447f1309",
          "changed": 884
        },
        "w412-dpr1.25-s1": {
          "v138Size": "135x40",
          "kitSize": "135x40",
          "v138Sha256": "c73751859e8462399aaa0fa5362f69fe64a36bb393e87225bcf42f0637519d5c",
          "kitSha256": "06d0437a356071c4a56f29a2311ecf2ddd674f93c691936f74f6c1a78865dff6",
          "changed": 964
        },
        "w412-dpr1.25-s2": {
          "v138Size": "205x40",
          "kitSize": "205x40",
          "v138Sha256": "1e393dedd74c25f67feaf4a09a1f7e8e6ecaf03f945412092e5933fc3f6905de",
          "kitSha256": "cb27735ff55a72ccee58fcb1008809881d35e8f6f63dfeb039a8c2bac5fe8b54",
          "changed": 1524
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "150x48",
          "kitSize": "150x48",
          "v138Sha256": "7b56f6a6d1f76d13455fcc2567b8af654148385326e64edfd4b4b29eead826ec",
          "kitSha256": "74414febc41e8029f65d9e05e85b5bc9b8eba96936609975874b607c96b49f48",
          "changed": 1064
        },
        "w412-dpr1.5-s1": {
          "v138Size": "162x48",
          "kitSize": "162x48",
          "v138Sha256": "a03368f90749bee96e0e0f07f2c8583a850cad15c4b952804cff321358cd4b04",
          "kitSha256": "e0d14de8bcc3107757aeb68a6af087ba75294e6f84d88402f29726c83519a4b5",
          "changed": 1160
        },
        "w412-dpr1.5-s2": {
          "v138Size": "246x48",
          "kitSize": "246x48",
          "v138Sha256": "b7f259f2c387c2c8bfd508b59187d789f3c6039b8af81c0cc1279266b98c788d",
          "kitSha256": "8de5a5504494f6756014a750c3386bd8024ca9558d431061aca922f4d7ab1330",
          "changed": 1832
        },
        "w412-dpr2-s0.8": {
          "v138Size": "200x64",
          "kitSize": "200x64",
          "v138Sha256": "7199a5bbcb22c8fc5d6d3ebd255279bd4af3aeceb5e88c5d05c098761d0bc1f5",
          "kitSha256": "94a45a7e2b3b19cc05e190f02a57dae349ab3becc2f72a08fb5b985a002ac45f",
          "changed": 1408
        },
        "w412-dpr2-s1": {
          "v138Size": "216x64",
          "kitSize": "216x64",
          "v138Sha256": "93790d493eb3cdb02265dab3874830a653d516ac93ee8a072294e4f79b2071ca",
          "kitSha256": "7067efc5685ea3b84d780501d2937806441ff8709765af77809ced71a52907f5",
          "changed": 1536
        },
        "w412-dpr2-s2": {
          "v138Size": "328x64",
          "kitSize": "328x64",
          "v138Sha256": "4c69c407197dd003a2fddd2bdc4df18072c4d877cae1ea243bf2b3d3f43ef8e7",
          "kitSha256": "79dd30bca8e87f6697bf4206f3ed8c66192915299409737b4c9ba5ce5805c9aa",
          "changed": 2432
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "100x32",
          "kitSize": "100x32",
          "v138Sha256": "54aa45efe16dbe3451752096ee586fe609385b83bb5658bbedba4dfd46aee251",
          "kitSha256": "f260b57025e8ed5736db1c435198762158b9ec2d0bcabb97ed852199bbe1c584",
          "changed": 352
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "108x32",
          "kitSize": "108x32",
          "v138Sha256": "224ca166ec5839f111fb1df7a043fd59e9ddfedb8efb5f2ad8d280aee51a80e2",
          "kitSha256": "d5364aeae223a86c8e201dcf1fc626cb1a9ea3311983cab41f51588b8056c50c",
          "changed": 384
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "164x32",
          "kitSize": "164x32",
          "v138Sha256": "bd6e558ac4f94dfd2f314e6649d4b7f819aeba10e9c94cdd50c37128bffbb1d8",
          "kitSha256": "b2288501ac1d50afeca740cb8f8b053e1083ace7add4e4de4e02eff1f43cf13b",
          "changed": 608
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "125x40",
          "kitSize": "125x40",
          "v138Sha256": "ad81229c84d4d5336962f63dae4beb87ba8252ab925ba150cd03bdbbb0003566",
          "kitSha256": "477297610a7ac9f449f0a3737d43d64de37aa5f7f462290c66bd43dd447f1309",
          "changed": 884
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "135x40",
          "kitSize": "135x40",
          "v138Sha256": "c73751859e8462399aaa0fa5362f69fe64a36bb393e87225bcf42f0637519d5c",
          "kitSha256": "06d0437a356071c4a56f29a2311ecf2ddd674f93c691936f74f6c1a78865dff6",
          "changed": 964
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "205x40",
          "kitSize": "205x40",
          "v138Sha256": "1e393dedd74c25f67feaf4a09a1f7e8e6ecaf03f945412092e5933fc3f6905de",
          "kitSha256": "cb27735ff55a72ccee58fcb1008809881d35e8f6f63dfeb039a8c2bac5fe8b54",
          "changed": 1524
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "150x48",
          "kitSize": "150x48",
          "v138Sha256": "7b56f6a6d1f76d13455fcc2567b8af654148385326e64edfd4b4b29eead826ec",
          "kitSha256": "74414febc41e8029f65d9e05e85b5bc9b8eba96936609975874b607c96b49f48",
          "changed": 1064
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "162x48",
          "kitSize": "162x48",
          "v138Sha256": "a03368f90749bee96e0e0f07f2c8583a850cad15c4b952804cff321358cd4b04",
          "kitSha256": "e0d14de8bcc3107757aeb68a6af087ba75294e6f84d88402f29726c83519a4b5",
          "changed": 1160
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "246x48",
          "kitSize": "246x48",
          "v138Sha256": "b7f259f2c387c2c8bfd508b59187d789f3c6039b8af81c0cc1279266b98c788d",
          "kitSha256": "8de5a5504494f6756014a750c3386bd8024ca9558d431061aca922f4d7ab1330",
          "changed": 1832
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "200x64",
          "kitSize": "200x64",
          "v138Sha256": "7199a5bbcb22c8fc5d6d3ebd255279bd4af3aeceb5e88c5d05c098761d0bc1f5",
          "kitSha256": "94a45a7e2b3b19cc05e190f02a57dae349ab3becc2f72a08fb5b985a002ac45f",
          "changed": 1408
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "216x64",
          "kitSize": "216x64",
          "v138Sha256": "93790d493eb3cdb02265dab3874830a653d516ac93ee8a072294e4f79b2071ca",
          "kitSha256": "7067efc5685ea3b84d780501d2937806441ff8709765af77809ced71a52907f5",
          "changed": 1536
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "328x64",
          "kitSize": "328x64",
          "v138Sha256": "07cd53b1e3c6e5a582a0e05bf331fc71bcd3380c44d16a26adcc217207dfbc88",
          "kitSha256": "dfb0e8145b4447657a276baebd44e46d8f7b6f8cbbe92dfb3fc6c475940028e8",
          "changed": 2432
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "116x32",
          "kitSize": "116x32",
          "v138Sha256": "48807b80a165d741b92d625f3d1b11e57cba94b3691b0cd5c6dcbb87e0d4e3c2",
          "kitSha256": "107610dc80920ba2845d89d54cc98d3ac101898135c448d21733d70020e58e54",
          "changed": 416
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "124x32",
          "kitSize": "124x32",
          "v138Sha256": "3e3805d50f3dc561af0329260d1e1b6c65cdfeee1517b613acb8304706cf3dfa",
          "kitSha256": "abd65452b5c5c4e5458c91c43d47da0555de25782abf6f5c94ff8bd86bfc8b9b",
          "changed": 448
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "145x40",
          "kitSize": "145x40",
          "v138Sha256": "26f8f776e7df425f1aa514e40d909db875d8c1243d92340c6e9e56ccdbf9ee33",
          "kitSha256": "19dfa28e8b89f55af4b816be8cc93ba774509f52cd4a970d40e526d016cdfc40",
          "changed": 1044
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "155x40",
          "kitSize": "155x40",
          "v138Sha256": "32d285dee627eec39f1f5163d4aa45b194b234031e7a46315aeff25c2372556e",
          "kitSha256": "cd393cc20a030c950d91e836d33973b6b79bfeaeb42d7afd03f4d35879275168",
          "changed": 1124
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "174x48",
          "kitSize": "174x48",
          "v138Sha256": "e6644363a4ea99220f20e6d93c5174c0d81abc1637f2d03d19911ffc6ca52c3c",
          "kitSha256": "19deed9bb5ef221c76bf9c42867dc01d428ff2a0faf3b14b1e0639edf3c98f89",
          "changed": 1256
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "186x48",
          "kitSize": "186x48",
          "v138Sha256": "fb30805911fc88651622f55c22c48b368e1f9bd6f86e556a8b73991e72596804",
          "kitSha256": "cd87c438d38e76ff8757e95473632d0f43c422944b34ad04b251ae3319f2d09d",
          "changed": 1352
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "232x64",
          "kitSize": "232x64",
          "v138Sha256": "a18b1ed2574cab8f9de094cb07481b9414a36663b17b43e2834b8a5048dfa259",
          "kitSha256": "43c47695ef170f81be02eeb14035928b116b62c718d76ca2b7985b73ab2a04c7",
          "changed": 1664
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "248x64",
          "kitSize": "248x64",
          "v138Sha256": "dd6c06dac81cfac2502562b0189dd32da9503d0beb92b372b6dc44d4947bdfb6",
          "kitSha256": "4b7cffb8168123abb72964ec55434c5af9cc65114972ee70414e6bce93996fba",
          "changed": 1792
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "116x32",
          "kitSize": "116x32",
          "v138Sha256": "48807b80a165d741b92d625f3d1b11e57cba94b3691b0cd5c6dcbb87e0d4e3c2",
          "kitSha256": "107610dc80920ba2845d89d54cc98d3ac101898135c448d21733d70020e58e54",
          "changed": 416
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "124x32",
          "kitSize": "124x32",
          "v138Sha256": "3e3805d50f3dc561af0329260d1e1b6c65cdfeee1517b613acb8304706cf3dfa",
          "kitSha256": "abd65452b5c5c4e5458c91c43d47da0555de25782abf6f5c94ff8bd86bfc8b9b",
          "changed": 448
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "145x40",
          "kitSize": "145x40",
          "v138Sha256": "26f8f776e7df425f1aa514e40d909db875d8c1243d92340c6e9e56ccdbf9ee33",
          "kitSha256": "19dfa28e8b89f55af4b816be8cc93ba774509f52cd4a970d40e526d016cdfc40",
          "changed": 1044
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "155x40",
          "kitSize": "155x40",
          "v138Sha256": "97be34743ece555d3cb3cb3d78f12ca984c4fa448cfe80bb2f5f29380dd6a973",
          "kitSha256": "7ca9bd7f7edc763a39b895c5be76cdd37bbe255bb78360f4f04dfca12f5742b5",
          "changed": 1124
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "174x48",
          "kitSize": "174x48",
          "v138Sha256": "3b32a916cefdf74b1909216c146c28ccfdc0a8dc0d30a597c22c89d9570ba29f",
          "kitSha256": "adb22f8f75dddcbb315224b98ba88920e2341bc5cfb912b1a66707217fff89d9",
          "changed": 1256
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "186x48",
          "kitSize": "186x48",
          "v138Sha256": "3c48110df68b45c5e9224fe824629d3ee93b796735f586888a1b509c4ee73aa6",
          "kitSha256": "ffff0ce79be437b1912bd03caa056c0bbb8ad15d8bb010983483bf4a45284804",
          "changed": 1352
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "232x64",
          "kitSize": "232x64",
          "v138Sha256": "a18b1ed2574cab8f9de094cb07481b9414a36663b17b43e2834b8a5048dfa259",
          "kitSha256": "43c47695ef170f81be02eeb14035928b116b62c718d76ca2b7985b73ab2a04c7",
          "changed": 1664
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "248x64",
          "kitSize": "248x64",
          "v138Sha256": "dd6c06dac81cfac2502562b0189dd32da9503d0beb92b372b6dc44d4947bdfb6",
          "kitSha256": "4b7cffb8168123abb72964ec55434c5af9cc65114972ee70414e6bce93996fba",
          "changed": 1792
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "116x32",
          "kitSize": "116x32",
          "v138Sha256": "48807b80a165d741b92d625f3d1b11e57cba94b3691b0cd5c6dcbb87e0d4e3c2",
          "kitSha256": "107610dc80920ba2845d89d54cc98d3ac101898135c448d21733d70020e58e54",
          "changed": 416
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "124x32",
          "kitSize": "124x32",
          "v138Sha256": "3e3805d50f3dc561af0329260d1e1b6c65cdfeee1517b613acb8304706cf3dfa",
          "kitSha256": "abd65452b5c5c4e5458c91c43d47da0555de25782abf6f5c94ff8bd86bfc8b9b",
          "changed": 448
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "145x40",
          "kitSize": "145x40",
          "v138Sha256": "26f8f776e7df425f1aa514e40d909db875d8c1243d92340c6e9e56ccdbf9ee33",
          "kitSha256": "19dfa28e8b89f55af4b816be8cc93ba774509f52cd4a970d40e526d016cdfc40",
          "changed": 1044
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "155x40",
          "kitSize": "155x40",
          "v138Sha256": "32d285dee627eec39f1f5163d4aa45b194b234031e7a46315aeff25c2372556e",
          "kitSha256": "cd393cc20a030c950d91e836d33973b6b79bfeaeb42d7afd03f4d35879275168",
          "changed": 1124
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "174x48",
          "kitSize": "174x48",
          "v138Sha256": "3b32a916cefdf74b1909216c146c28ccfdc0a8dc0d30a597c22c89d9570ba29f",
          "kitSha256": "adb22f8f75dddcbb315224b98ba88920e2341bc5cfb912b1a66707217fff89d9",
          "changed": 1256
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "186x48",
          "kitSize": "186x48",
          "v138Sha256": "fb30805911fc88651622f55c22c48b368e1f9bd6f86e556a8b73991e72596804",
          "kitSha256": "cd87c438d38e76ff8757e95473632d0f43c422944b34ad04b251ae3319f2d09d",
          "changed": 1352
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "232x64",
          "kitSize": "232x64",
          "v138Sha256": "a18b1ed2574cab8f9de094cb07481b9414a36663b17b43e2834b8a5048dfa259",
          "kitSha256": "43c47695ef170f81be02eeb14035928b116b62c718d76ca2b7985b73ab2a04c7",
          "changed": 1664
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "248x64",
          "kitSize": "248x64",
          "v138Sha256": "dd6c06dac81cfac2502562b0189dd32da9503d0beb92b372b6dc44d4947bdfb6",
          "kitSha256": "4b7cffb8168123abb72964ec55434c5af9cc65114972ee70414e6bce93996fba",
          "changed": 1792
        },
        "w412-dpr1-s1.15": {
          "v138Size": "116x32",
          "kitSize": "116x32",
          "v138Sha256": "48807b80a165d741b92d625f3d1b11e57cba94b3691b0cd5c6dcbb87e0d4e3c2",
          "kitSha256": "107610dc80920ba2845d89d54cc98d3ac101898135c448d21733d70020e58e54",
          "changed": 416
        },
        "w412-dpr1-s1.3": {
          "v138Size": "124x32",
          "kitSize": "124x32",
          "v138Sha256": "3e3805d50f3dc561af0329260d1e1b6c65cdfeee1517b613acb8304706cf3dfa",
          "kitSha256": "abd65452b5c5c4e5458c91c43d47da0555de25782abf6f5c94ff8bd86bfc8b9b",
          "changed": 448
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "145x40",
          "kitSize": "145x40",
          "v138Sha256": "26f8f776e7df425f1aa514e40d909db875d8c1243d92340c6e9e56ccdbf9ee33",
          "kitSha256": "19dfa28e8b89f55af4b816be8cc93ba774509f52cd4a970d40e526d016cdfc40",
          "changed": 1044
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "155x40",
          "kitSize": "155x40",
          "v138Sha256": "32d285dee627eec39f1f5163d4aa45b194b234031e7a46315aeff25c2372556e",
          "kitSha256": "cd393cc20a030c950d91e836d33973b6b79bfeaeb42d7afd03f4d35879275168",
          "changed": 1124
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "174x48",
          "kitSize": "174x48",
          "v138Sha256": "3b32a916cefdf74b1909216c146c28ccfdc0a8dc0d30a597c22c89d9570ba29f",
          "kitSha256": "adb22f8f75dddcbb315224b98ba88920e2341bc5cfb912b1a66707217fff89d9",
          "changed": 1256
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "186x48",
          "kitSize": "186x48",
          "v138Sha256": "fb30805911fc88651622f55c22c48b368e1f9bd6f86e556a8b73991e72596804",
          "kitSha256": "cd87c438d38e76ff8757e95473632d0f43c422944b34ad04b251ae3319f2d09d",
          "changed": 1352
        },
        "w412-dpr2-s1.15": {
          "v138Size": "232x64",
          "kitSize": "232x64",
          "v138Sha256": "a18b1ed2574cab8f9de094cb07481b9414a36663b17b43e2834b8a5048dfa259",
          "kitSha256": "43c47695ef170f81be02eeb14035928b116b62c718d76ca2b7985b73ab2a04c7",
          "changed": 1664
        },
        "w412-dpr2-s1.3": {
          "v138Size": "248x64",
          "kitSize": "248x64",
          "v138Sha256": "c78e15cb3676797659df8887307751f37313f2e7290ef252ca5a68e842061139",
          "kitSha256": "3773a60b8dee571ccc932945f0412d1a9e00192ca22ef0aae501fa8355afe0a1",
          "changed": 1792
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "116x32",
          "kitSize": "116x32",
          "v138Sha256": "48807b80a165d741b92d625f3d1b11e57cba94b3691b0cd5c6dcbb87e0d4e3c2",
          "kitSha256": "107610dc80920ba2845d89d54cc98d3ac101898135c448d21733d70020e58e54",
          "changed": 416
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "124x32",
          "kitSize": "124x32",
          "v138Sha256": "3e3805d50f3dc561af0329260d1e1b6c65cdfeee1517b613acb8304706cf3dfa",
          "kitSha256": "abd65452b5c5c4e5458c91c43d47da0555de25782abf6f5c94ff8bd86bfc8b9b",
          "changed": 448
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "145x40",
          "kitSize": "145x40",
          "v138Sha256": "26f8f776e7df425f1aa514e40d909db875d8c1243d92340c6e9e56ccdbf9ee33",
          "kitSha256": "19dfa28e8b89f55af4b816be8cc93ba774509f52cd4a970d40e526d016cdfc40",
          "changed": 1044
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "155x40",
          "kitSize": "155x40",
          "v138Sha256": "32d285dee627eec39f1f5163d4aa45b194b234031e7a46315aeff25c2372556e",
          "kitSha256": "cd393cc20a030c950d91e836d33973b6b79bfeaeb42d7afd03f4d35879275168",
          "changed": 1124
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "174x48",
          "kitSize": "174x48",
          "v138Sha256": "3b32a916cefdf74b1909216c146c28ccfdc0a8dc0d30a597c22c89d9570ba29f",
          "kitSha256": "adb22f8f75dddcbb315224b98ba88920e2341bc5cfb912b1a66707217fff89d9",
          "changed": 1256
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "186x48",
          "kitSize": "186x48",
          "v138Sha256": "47574c74769b7d93097c0df25d2f805c597cd33f97462293d46b3e67ae229a65",
          "kitSha256": "9c6c5bcc2125810ffc633df9569c6c6a23d649ed6ae088a54d2f9ffcb8931756",
          "changed": 1352
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "232x64",
          "kitSize": "232x64",
          "v138Sha256": "a18b1ed2574cab8f9de094cb07481b9414a36663b17b43e2834b8a5048dfa259",
          "kitSha256": "43c47695ef170f81be02eeb14035928b116b62c718d76ca2b7985b73ab2a04c7",
          "changed": 1664
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "248x64",
          "kitSize": "248x64",
          "v138Sha256": "c78e15cb3676797659df8887307751f37313f2e7290ef252ca5a68e842061139",
          "kitSha256": "3773a60b8dee571ccc932945f0412d1a9e00192ca22ef0aae501fa8355afe0a1",
          "changed": 1792
        }
      }
    }
  ],
};
