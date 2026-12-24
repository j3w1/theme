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
      "ruling": "Analyst A121 R4 (permanent, j3w1/theme#388): the primary main half's focus ring sits 1 px inside it (A14); its width matches",
      "cause": "A121: html:1521 specificity over A14/html:3596 puts v1.38's primary main focus ring 1 px outside the half.",
      "removalTrigger": "permanent",
      "state": "primary-focus-main",
      "part": "main",
      "property": "outline-offset",
      "v138": "1px",
      "kit": "-1px"
    },
    {
      "id": "a324-focus-main-color",
      "ruling": "Analyst A324 (permanent, j3w1/theme#766): the ring on a primary half is v5 heading, 3:1 on its red fill; offsets and width unchanged",
      "cause": "A324: 3:1 for the ring (WCAG 1.4.11); v1.38 draws red on red.",
      "removalTrigger": "permanent",
      "state": "primary-focus-main",
      "part": "main",
      "property": "outline-color",
      "v138": "rgb(229, 57, 53)",
      "kit": "rgb(244, 238, 238)"
    },
    {
      "id": "a324-a121-r4-focus-main-pixels",
      "ruling": "Analyst A324 and A121 R4 (permanent, j3w1/theme#766, j3w1/theme#388): the primary main half's ring is v5 heading and sits 1 px inside it (A14); its width matches",
      "cause": "A324: 3:1 for the ring (WCAG 1.4.11); v1.38 draws red on red. A121: html:1521 specificity over A14/html:3596 puts v1.38's primary main focus ring 1 px outside the half. A362: at 412 px and text 1.15, v1.38's own picture has two forms at the chevron's tip; the kit's is always the same. The largest colour step against the kit is 229.",
      "removalTrigger": "permanent",
      "state": "primary-focus-main",
      "pixels": {
        "w1024-dpr1-s0.8": {
          "v138Size": "100x32",
          "kitSize": "100x32",
          "v138Sha256": "54aa45efe16dbe3451752096ee586fe609385b83bb5658bbedba4dfd46aee251",
          "kitSha256": "afb25f3f8aa2ff74e2ab16f50ebaaa6ec18814c42c597eebde8e3d523ef1a328",
          "changed": 352
        },
        "w1024-dpr1-s1": {
          "v138Size": "108x32",
          "kitSize": "108x32",
          "v138Sha256": "224ca166ec5839f111fb1df7a043fd59e9ddfedb8efb5f2ad8d280aee51a80e2",
          "kitSha256": "79b27bb0a769aee2625e8131cadbd0d47974b5f0ab498fe537c3e28623dc9324",
          "changed": 384
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "116x32",
          "kitSize": "116x32",
          "v138Sha256": "48807b80a165d741b92d625f3d1b11e57cba94b3691b0cd5c6dcbb87e0d4e3c2",
          "kitSha256": "50fe9d5805687e1772e70942275824f2aeb54b1ca54ff3679b919d81c7a3020c",
          "changed": 416
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "124x32",
          "kitSize": "124x32",
          "v138Sha256": "3e3805d50f3dc561af0329260d1e1b6c65cdfeee1517b613acb8304706cf3dfa",
          "kitSha256": "87e22b1b53dec9dab62a14fd6cee9806c08b1deed04a77a6a64edd61a10a736a",
          "changed": 448
        },
        "w1024-dpr1-s2": {
          "v138Size": "164x32",
          "kitSize": "164x32",
          "v138Sha256": "bd6e558ac4f94dfd2f314e6649d4b7f819aeba10e9c94cdd50c37128bffbb1d8",
          "kitSha256": "5e87e5687bb4eafef21a33038801d5f1af69913d69d7c09468add9c7ad0233a2",
          "changed": 606
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "125x40",
          "kitSize": "125x40",
          "v138Sha256": "ad81229c84d4d5336962f63dae4beb87ba8252ab925ba150cd03bdbbb0003566",
          "kitSha256": "de02574b92d57e052a6e4d5ea9aaf2b5044315e5942d26d75c116a0b1e8bbee6",
          "changed": 884
        },
        "w1024-dpr1.25-s1": {
          "v138Size": "135x40",
          "kitSize": "135x40",
          "v138Sha256": "c73751859e8462399aaa0fa5362f69fe64a36bb393e87225bcf42f0637519d5c",
          "kitSha256": "a84d5aae6424f492414ae0d2d71230099ed594d2a90241c19b78e9992915b307",
          "changed": 964
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "145x40",
          "kitSize": "145x40",
          "v138Sha256": "26f8f776e7df425f1aa514e40d909db875d8c1243d92340c6e9e56ccdbf9ee33",
          "kitSha256": "99daa2af5510ba1cfeb4454ff67b650c5a49fa896106202d6e15dc6ef649b44e",
          "changed": 1044
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "155x40",
          "kitSize": "155x40",
          "v138Sha256": "32d285dee627eec39f1f5163d4aa45b194b234031e7a46315aeff25c2372556e",
          "kitSha256": "2e496f41d8312c9d1ca588c2809fedd7a91be3a46b7eee3f9619044470d50fe5",
          "changed": 1124
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "205x40",
          "kitSize": "205x40",
          "v138Sha256": "1e393dedd74c25f67feaf4a09a1f7e8e6ecaf03f945412092e5933fc3f6905de",
          "kitSha256": "54a76c7bcd173d1c44b00f04ce7b09f5febca3df6cb3d332257daabe54f805b6",
          "changed": 1514
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "150x48",
          "kitSize": "150x48",
          "v138Sha256": "7b56f6a6d1f76d13455fcc2567b8af654148385326e64edfd4b4b29eead826ec",
          "kitSha256": "00ff31e20507f348f5b579cf7801dab0b13e7a9c3a1fa6d690dab7437ec71a3a",
          "changed": 1064
        },
        "w1024-dpr1.5-s1": {
          "v138Size": "162x48",
          "kitSize": "162x48",
          "v138Sha256": "a03368f90749bee96e0e0f07f2c8583a850cad15c4b952804cff321358cd4b04",
          "kitSha256": "7f97a0c09c84b1465ce0edd8621ce90747d2fa6b61fa7e6bc9f185fa91b3828b",
          "changed": 1160
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "174x48",
          "kitSize": "174x48",
          "v138Sha256": "e6644363a4ea99220f20e6d93c5174c0d81abc1637f2d03d19911ffc6ca52c3c",
          "kitSha256": "1fbb8a01133980e8c8188250cb7545d3461e58a552863e9e80080232ecd832a5",
          "changed": 1256
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "186x48",
          "kitSize": "186x48",
          "v138Sha256": "fb30805911fc88651622f55c22c48b368e1f9bd6f86e556a8b73991e72596804",
          "kitSha256": "2f2170b98fee0c7056731b8b4ed8892c60829990a8a424c46f2b0a4305b55c93",
          "changed": 1352
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "246x48",
          "kitSize": "246x48",
          "v138Sha256": "79c6ec576d79e626128367fc1521f52b8eac8a1fc6a9ca10198ee778bfc2bea9",
          "kitSha256": "e894b4d5bf4093f257b44524eb8fef07ab09850e3e1ee8828f5c4328ee9ce672",
          "changed": 1813
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "200x64",
          "kitSize": "200x64",
          "v138Sha256": "99c596636e4b315843df34d5f18f02a080ac3afca39922c2c470983d26aff56b",
          "kitSha256": "2cc1793033bbeb18c456ad896b5809f77d12b777d40b4be9f31e61f5586c31f4",
          "changed": 1408
        },
        "w1024-dpr2-s1": {
          "v138Size": "216x64",
          "kitSize": "216x64",
          "v138Sha256": "93790d493eb3cdb02265dab3874830a653d516ac93ee8a072294e4f79b2071ca",
          "kitSha256": "d8ce5733092fd7bd12c29462205619362f6ae14c6f3bd4d499d1cf22e3666366",
          "changed": 1536
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "232x64",
          "kitSize": "232x64",
          "v138Sha256": "a18b1ed2574cab8f9de094cb07481b9414a36663b17b43e2834b8a5048dfa259",
          "kitSha256": "c09762105983a035fe8011df8bea321250f1502dfdd0d800ef1e35c042d939e5",
          "changed": 1664
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "248x64",
          "kitSize": "248x64",
          "v138Sha256": "dd6c06dac81cfac2502562b0189dd32da9503d0beb92b372b6dc44d4947bdfb6",
          "kitSha256": "91779f265d3c434cd51d848ae3b6fb30c479f8a974e9009de20247f4a11062d7",
          "changed": 1792
        },
        "w1024-dpr2-s2": {
          "v138Size": "328x64",
          "kitSize": "328x64",
          "v138Sha256": "07cd53b1e3c6e5a582a0e05bf331fc71bcd3380c44d16a26adcc217207dfbc88",
          "kitSha256": "994afa3acf1ad07622c2250a5de08dbb85d86b7b9ece60a57ca3bcffb47a8f2a",
          "changed": 2416
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "100x32",
          "kitSize": "100x32",
          "v138Sha256": "54aa45efe16dbe3451752096ee586fe609385b83bb5658bbedba4dfd46aee251",
          "kitSha256": "afb25f3f8aa2ff74e2ab16f50ebaaa6ec18814c42c597eebde8e3d523ef1a328",
          "changed": 352
        },
        "w1280-dpr1-s1": {
          "v138Size": "108x32",
          "kitSize": "108x32",
          "v138Sha256": "224ca166ec5839f111fb1df7a043fd59e9ddfedb8efb5f2ad8d280aee51a80e2",
          "kitSha256": "79b27bb0a769aee2625e8131cadbd0d47974b5f0ab498fe537c3e28623dc9324",
          "changed": 384
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "116x32",
          "kitSize": "116x32",
          "v138Sha256": "48807b80a165d741b92d625f3d1b11e57cba94b3691b0cd5c6dcbb87e0d4e3c2",
          "kitSha256": "50fe9d5805687e1772e70942275824f2aeb54b1ca54ff3679b919d81c7a3020c",
          "changed": 416
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "124x32",
          "kitSize": "124x32",
          "v138Sha256": "3e3805d50f3dc561af0329260d1e1b6c65cdfeee1517b613acb8304706cf3dfa",
          "kitSha256": "87e22b1b53dec9dab62a14fd6cee9806c08b1deed04a77a6a64edd61a10a736a",
          "changed": 448
        },
        "w1280-dpr1-s2": {
          "v138Size": "164x32",
          "kitSize": "164x32",
          "v138Sha256": "bd6e558ac4f94dfd2f314e6649d4b7f819aeba10e9c94cdd50c37128bffbb1d8",
          "kitSha256": "5e87e5687bb4eafef21a33038801d5f1af69913d69d7c09468add9c7ad0233a2",
          "changed": 606
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "125x40",
          "kitSize": "125x40",
          "v138Sha256": "ad81229c84d4d5336962f63dae4beb87ba8252ab925ba150cd03bdbbb0003566",
          "kitSha256": "de02574b92d57e052a6e4d5ea9aaf2b5044315e5942d26d75c116a0b1e8bbee6",
          "changed": 884
        },
        "w1280-dpr1.25-s1": {
          "v138Size": "135x40",
          "kitSize": "135x40",
          "v138Sha256": "c73751859e8462399aaa0fa5362f69fe64a36bb393e87225bcf42f0637519d5c",
          "kitSha256": "a84d5aae6424f492414ae0d2d71230099ed594d2a90241c19b78e9992915b307",
          "changed": 964
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "145x40",
          "kitSize": "145x40",
          "v138Sha256": "26f8f776e7df425f1aa514e40d909db875d8c1243d92340c6e9e56ccdbf9ee33",
          "kitSha256": "99daa2af5510ba1cfeb4454ff67b650c5a49fa896106202d6e15dc6ef649b44e",
          "changed": 1044
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "155x40",
          "kitSize": "155x40",
          "v138Sha256": "97be34743ece555d3cb3cb3d78f12ca984c4fa448cfe80bb2f5f29380dd6a973",
          "kitSha256": "e2037da187e089760acb153689891889cbebeafd554901806921ec2893f31867",
          "changed": 1124
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "205x40",
          "kitSize": "205x40",
          "v138Sha256": "1e393dedd74c25f67feaf4a09a1f7e8e6ecaf03f945412092e5933fc3f6905de",
          "kitSha256": "54a76c7bcd173d1c44b00f04ce7b09f5febca3df6cb3d332257daabe54f805b6",
          "changed": 1514
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "150x48",
          "kitSize": "150x48",
          "v138Sha256": "7b56f6a6d1f76d13455fcc2567b8af654148385326e64edfd4b4b29eead826ec",
          "kitSha256": "00ff31e20507f348f5b579cf7801dab0b13e7a9c3a1fa6d690dab7437ec71a3a",
          "changed": 1064
        },
        "w1280-dpr1.5-s1": {
          "v138Size": "162x48",
          "kitSize": "162x48",
          "v138Sha256": "a03368f90749bee96e0e0f07f2c8583a850cad15c4b952804cff321358cd4b04",
          "kitSha256": "7f97a0c09c84b1465ce0edd8621ce90747d2fa6b61fa7e6bc9f185fa91b3828b",
          "changed": 1160
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "174x48",
          "kitSize": "174x48",
          "v138Sha256": "3b32a916cefdf74b1909216c146c28ccfdc0a8dc0d30a597c22c89d9570ba29f",
          "kitSha256": "3af152d5ac15f7d3b43645a058d95db04f3f91c8f6c910f0432e32f08548fe30",
          "changed": 1256
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "186x48",
          "kitSize": "186x48",
          "v138Sha256": "3c48110df68b45c5e9224fe824629d3ee93b796735f586888a1b509c4ee73aa6",
          "kitSha256": "0e25631cf3677d3119f3e337e99d1a624f0e29a943adb36fcf8404bb6426f238",
          "changed": 1352
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "246x48",
          "kitSize": "246x48",
          "v138Sha256": "5ff6872fe959a70684b0cbfabb06d703e61ba7028405ba0f6ba9aa37ca763049",
          "kitSha256": "e64116359bab908ff9b7e45200a6caba3f2c82b85a8c3dbebcc0a1009e280f1f",
          "changed": 1817
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "200x64",
          "kitSize": "200x64",
          "v138Sha256": "7199a5bbcb22c8fc5d6d3ebd255279bd4af3aeceb5e88c5d05c098761d0bc1f5",
          "kitSha256": "c7806759f4baf7af0484120107c39e4139b01ede932b5957d278d87f1b467cf2",
          "changed": 1408
        },
        "w1280-dpr2-s1": {
          "v138Size": "216x64",
          "kitSize": "216x64",
          "v138Sha256": "aea98440ee51f0b0fad2cd97b4b061638ccaf9c39872701c9329bee97bec2cb4",
          "kitSha256": "053f090dc7f71738af3d4c13f74383929f195eb57b6ebb2c882e38eaac214332",
          "changed": 1536
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "232x64",
          "kitSize": "232x64",
          "v138Sha256": "a18b1ed2574cab8f9de094cb07481b9414a36663b17b43e2834b8a5048dfa259",
          "kitSha256": "c09762105983a035fe8011df8bea321250f1502dfdd0d800ef1e35c042d939e5",
          "changed": 1664
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "248x64",
          "kitSize": "248x64",
          "v138Sha256": "dd6c06dac81cfac2502562b0189dd32da9503d0beb92b372b6dc44d4947bdfb6",
          "kitSha256": "91779f265d3c434cd51d848ae3b6fb30c479f8a974e9009de20247f4a11062d7",
          "changed": 1792
        },
        "w1280-dpr2-s2": {
          "v138Size": "328x64",
          "kitSize": "328x64",
          "v138Sha256": "4c69c407197dd003a2fddd2bdc4df18072c4d877cae1ea243bf2b3d3f43ef8e7",
          "kitSha256": "7b2543673534b860e83875a3ae79274b1823f928f03d14e161936373df0582b4",
          "changed": 2416
        },
        "w1440-dpr1-s0.8": {
          "v138Size": "100x32",
          "kitSize": "100x32",
          "v138Sha256": "54aa45efe16dbe3451752096ee586fe609385b83bb5658bbedba4dfd46aee251",
          "kitSha256": "afb25f3f8aa2ff74e2ab16f50ebaaa6ec18814c42c597eebde8e3d523ef1a328",
          "changed": 352
        },
        "w1440-dpr1-s1": {
          "v138Size": "108x32",
          "kitSize": "108x32",
          "v138Sha256": "224ca166ec5839f111fb1df7a043fd59e9ddfedb8efb5f2ad8d280aee51a80e2",
          "kitSha256": "79b27bb0a769aee2625e8131cadbd0d47974b5f0ab498fe537c3e28623dc9324",
          "changed": 384
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "116x32",
          "kitSize": "116x32",
          "v138Sha256": "48807b80a165d741b92d625f3d1b11e57cba94b3691b0cd5c6dcbb87e0d4e3c2",
          "kitSha256": "50fe9d5805687e1772e70942275824f2aeb54b1ca54ff3679b919d81c7a3020c",
          "changed": 416
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "124x32",
          "kitSize": "124x32",
          "v138Sha256": "3e3805d50f3dc561af0329260d1e1b6c65cdfeee1517b613acb8304706cf3dfa",
          "kitSha256": "87e22b1b53dec9dab62a14fd6cee9806c08b1deed04a77a6a64edd61a10a736a",
          "changed": 448
        },
        "w1440-dpr1-s2": {
          "v138Size": "164x32",
          "kitSize": "164x32",
          "v138Sha256": "bd6e558ac4f94dfd2f314e6649d4b7f819aeba10e9c94cdd50c37128bffbb1d8",
          "kitSha256": "5e87e5687bb4eafef21a33038801d5f1af69913d69d7c09468add9c7ad0233a2",
          "changed": 606
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "125x40",
          "kitSize": "125x40",
          "v138Sha256": "ad81229c84d4d5336962f63dae4beb87ba8252ab925ba150cd03bdbbb0003566",
          "kitSha256": "de02574b92d57e052a6e4d5ea9aaf2b5044315e5942d26d75c116a0b1e8bbee6",
          "changed": 884
        },
        "w1440-dpr1.25-s1": {
          "v138Size": "135x40",
          "kitSize": "135x40",
          "v138Sha256": "c73751859e8462399aaa0fa5362f69fe64a36bb393e87225bcf42f0637519d5c",
          "kitSha256": "a84d5aae6424f492414ae0d2d71230099ed594d2a90241c19b78e9992915b307",
          "changed": 964
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "145x40",
          "kitSize": "145x40",
          "v138Sha256": "26f8f776e7df425f1aa514e40d909db875d8c1243d92340c6e9e56ccdbf9ee33",
          "kitSha256": "99daa2af5510ba1cfeb4454ff67b650c5a49fa896106202d6e15dc6ef649b44e",
          "changed": 1044
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "155x40",
          "kitSize": "155x40",
          "v138Sha256": "32d285dee627eec39f1f5163d4aa45b194b234031e7a46315aeff25c2372556e",
          "kitSha256": "2e496f41d8312c9d1ca588c2809fedd7a91be3a46b7eee3f9619044470d50fe5",
          "changed": 1124
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "205x40",
          "kitSize": "205x40",
          "v138Sha256": "1e393dedd74c25f67feaf4a09a1f7e8e6ecaf03f945412092e5933fc3f6905de",
          "kitSha256": "54a76c7bcd173d1c44b00f04ce7b09f5febca3df6cb3d332257daabe54f805b6",
          "changed": 1514
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "150x48",
          "kitSize": "150x48",
          "v138Sha256": "7b56f6a6d1f76d13455fcc2567b8af654148385326e64edfd4b4b29eead826ec",
          "kitSha256": "00ff31e20507f348f5b579cf7801dab0b13e7a9c3a1fa6d690dab7437ec71a3a",
          "changed": 1064
        },
        "w1440-dpr1.5-s1": {
          "v138Size": "162x48",
          "kitSize": "162x48",
          "v138Sha256": "a03368f90749bee96e0e0f07f2c8583a850cad15c4b952804cff321358cd4b04",
          "kitSha256": "7f97a0c09c84b1465ce0edd8621ce90747d2fa6b61fa7e6bc9f185fa91b3828b",
          "changed": 1160
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "174x48",
          "kitSize": "174x48",
          "v138Sha256": "3b32a916cefdf74b1909216c146c28ccfdc0a8dc0d30a597c22c89d9570ba29f",
          "kitSha256": "3af152d5ac15f7d3b43645a058d95db04f3f91c8f6c910f0432e32f08548fe30",
          "changed": 1256
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "186x48",
          "kitSize": "186x48",
          "v138Sha256": "fb30805911fc88651622f55c22c48b368e1f9bd6f86e556a8b73991e72596804",
          "kitSha256": "2f2170b98fee0c7056731b8b4ed8892c60829990a8a424c46f2b0a4305b55c93",
          "changed": 1352
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "246x48",
          "kitSize": "246x48",
          "v138Sha256": "5ff6872fe959a70684b0cbfabb06d703e61ba7028405ba0f6ba9aa37ca763049",
          "kitSha256": "e64116359bab908ff9b7e45200a6caba3f2c82b85a8c3dbebcc0a1009e280f1f",
          "changed": 1817
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "200x64",
          "kitSize": "200x64",
          "v138Sha256": "7199a5bbcb22c8fc5d6d3ebd255279bd4af3aeceb5e88c5d05c098761d0bc1f5",
          "kitSha256": "c7806759f4baf7af0484120107c39e4139b01ede932b5957d278d87f1b467cf2",
          "changed": 1408
        },
        "w1440-dpr2-s1": {
          "v138Size": "216x64",
          "kitSize": "216x64",
          "v138Sha256": "aea98440ee51f0b0fad2cd97b4b061638ccaf9c39872701c9329bee97bec2cb4",
          "kitSha256": "053f090dc7f71738af3d4c13f74383929f195eb57b6ebb2c882e38eaac214332",
          "changed": 1536
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "232x64",
          "kitSize": "232x64",
          "v138Sha256": "a18b1ed2574cab8f9de094cb07481b9414a36663b17b43e2834b8a5048dfa259",
          "kitSha256": "c09762105983a035fe8011df8bea321250f1502dfdd0d800ef1e35c042d939e5",
          "changed": 1664
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "248x64",
          "kitSize": "248x64",
          "v138Sha256": "dd6c06dac81cfac2502562b0189dd32da9503d0beb92b372b6dc44d4947bdfb6",
          "kitSha256": "91779f265d3c434cd51d848ae3b6fb30c479f8a974e9009de20247f4a11062d7",
          "changed": 1792
        },
        "w1440-dpr2-s2": {
          "v138Size": "328x64",
          "kitSize": "328x64",
          "v138Sha256": "4c69c407197dd003a2fddd2bdc4df18072c4d877cae1ea243bf2b3d3f43ef8e7",
          "kitSha256": "7b2543673534b860e83875a3ae79274b1823f928f03d14e161936373df0582b4",
          "changed": 2416
        },
        "w412-dpr1-s0.8": {
          "v138Size": "100x32",
          "kitSize": "100x32",
          "v138Sha256": "54aa45efe16dbe3451752096ee586fe609385b83bb5658bbedba4dfd46aee251",
          "kitSha256": "afb25f3f8aa2ff74e2ab16f50ebaaa6ec18814c42c597eebde8e3d523ef1a328",
          "changed": 352
        },
        "w412-dpr1-s1": {
          "v138Size": "108x32",
          "kitSize": "108x32",
          "v138Sha256": "224ca166ec5839f111fb1df7a043fd59e9ddfedb8efb5f2ad8d280aee51a80e2",
          "kitSha256": "79b27bb0a769aee2625e8131cadbd0d47974b5f0ab498fe537c3e28623dc9324",
          "changed": 384
        },
        "w412-dpr1-s1.15": {
          "v138Size": "116x32",
          "kitSize": "116x32",
          "v138Sha256": [
            "48807b80a165d741b92d625f3d1b11e57cba94b3691b0cd5c6dcbb87e0d4e3c2",
            "ac4c76c6545084d9611d8928cea6d84063e4dd1f6c3966ae8e56d6c75f46c6b5"
          ],
          "kitSha256": "50fe9d5805687e1772e70942275824f2aeb54b1ca54ff3679b919d81c7a3020c",
          "changed": [
            416,
            418
          ]
        },
        "w412-dpr1-s1.3": {
          "v138Size": "124x32",
          "kitSize": "124x32",
          "v138Sha256": "3e3805d50f3dc561af0329260d1e1b6c65cdfeee1517b613acb8304706cf3dfa",
          "kitSha256": "87e22b1b53dec9dab62a14fd6cee9806c08b1deed04a77a6a64edd61a10a736a",
          "changed": 448
        },
        "w412-dpr1-s2": {
          "v138Size": "164x32",
          "kitSize": "164x32",
          "v138Sha256": "bd6e558ac4f94dfd2f314e6649d4b7f819aeba10e9c94cdd50c37128bffbb1d8",
          "kitSha256": "5e87e5687bb4eafef21a33038801d5f1af69913d69d7c09468add9c7ad0233a2",
          "changed": 606
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "125x40",
          "kitSize": "125x40",
          "v138Sha256": "ad81229c84d4d5336962f63dae4beb87ba8252ab925ba150cd03bdbbb0003566",
          "kitSha256": "de02574b92d57e052a6e4d5ea9aaf2b5044315e5942d26d75c116a0b1e8bbee6",
          "changed": 884
        },
        "w412-dpr1.25-s1": {
          "v138Size": "135x40",
          "kitSize": "135x40",
          "v138Sha256": "c73751859e8462399aaa0fa5362f69fe64a36bb393e87225bcf42f0637519d5c",
          "kitSha256": "a84d5aae6424f492414ae0d2d71230099ed594d2a90241c19b78e9992915b307",
          "changed": 964
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "145x40",
          "kitSize": "145x40",
          "v138Sha256": "26f8f776e7df425f1aa514e40d909db875d8c1243d92340c6e9e56ccdbf9ee33",
          "kitSha256": "99daa2af5510ba1cfeb4454ff67b650c5a49fa896106202d6e15dc6ef649b44e",
          "changed": 1044
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "155x40",
          "kitSize": "155x40",
          "v138Sha256": "32d285dee627eec39f1f5163d4aa45b194b234031e7a46315aeff25c2372556e",
          "kitSha256": "2e496f41d8312c9d1ca588c2809fedd7a91be3a46b7eee3f9619044470d50fe5",
          "changed": 1124
        },
        "w412-dpr1.25-s2": {
          "v138Size": "205x40",
          "kitSize": "205x40",
          "v138Sha256": "1e393dedd74c25f67feaf4a09a1f7e8e6ecaf03f945412092e5933fc3f6905de",
          "kitSha256": "54a76c7bcd173d1c44b00f04ce7b09f5febca3df6cb3d332257daabe54f805b6",
          "changed": 1514
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "150x48",
          "kitSize": "150x48",
          "v138Sha256": "7b56f6a6d1f76d13455fcc2567b8af654148385326e64edfd4b4b29eead826ec",
          "kitSha256": "00ff31e20507f348f5b579cf7801dab0b13e7a9c3a1fa6d690dab7437ec71a3a",
          "changed": 1064
        },
        "w412-dpr1.5-s1": {
          "v138Size": "162x48",
          "kitSize": "162x48",
          "v138Sha256": "a03368f90749bee96e0e0f07f2c8583a850cad15c4b952804cff321358cd4b04",
          "kitSha256": "7f97a0c09c84b1465ce0edd8621ce90747d2fa6b61fa7e6bc9f185fa91b3828b",
          "changed": 1160
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "174x48",
          "kitSize": "174x48",
          "v138Sha256": "3b32a916cefdf74b1909216c146c28ccfdc0a8dc0d30a597c22c89d9570ba29f",
          "kitSha256": "3af152d5ac15f7d3b43645a058d95db04f3f91c8f6c910f0432e32f08548fe30",
          "changed": 1256
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "186x48",
          "kitSize": "186x48",
          "v138Sha256": "fb30805911fc88651622f55c22c48b368e1f9bd6f86e556a8b73991e72596804",
          "kitSha256": "2f2170b98fee0c7056731b8b4ed8892c60829990a8a424c46f2b0a4305b55c93",
          "changed": 1352
        },
        "w412-dpr1.5-s2": {
          "v138Size": "246x48",
          "kitSize": "246x48",
          "v138Sha256": "b7f259f2c387c2c8bfd508b59187d789f3c6039b8af81c0cc1279266b98c788d",
          "kitSha256": "19730e1496e1dc74171d2a8dfed90d6d545377ceaabafbb01c616dba95327c47",
          "changed": 1817
        },
        "w412-dpr2-s0.8": {
          "v138Size": "200x64",
          "kitSize": "200x64",
          "v138Sha256": "7199a5bbcb22c8fc5d6d3ebd255279bd4af3aeceb5e88c5d05c098761d0bc1f5",
          "kitSha256": "c7806759f4baf7af0484120107c39e4139b01ede932b5957d278d87f1b467cf2",
          "changed": 1408
        },
        "w412-dpr2-s1": {
          "v138Size": "216x64",
          "kitSize": "216x64",
          "v138Sha256": "93790d493eb3cdb02265dab3874830a653d516ac93ee8a072294e4f79b2071ca",
          "kitSha256": "d8ce5733092fd7bd12c29462205619362f6ae14c6f3bd4d499d1cf22e3666366",
          "changed": 1536
        },
        "w412-dpr2-s1.15": {
          "v138Size": "232x64",
          "kitSize": "232x64",
          "v138Sha256": "a18b1ed2574cab8f9de094cb07481b9414a36663b17b43e2834b8a5048dfa259",
          "kitSha256": "c09762105983a035fe8011df8bea321250f1502dfdd0d800ef1e35c042d939e5",
          "changed": 1664
        },
        "w412-dpr2-s1.3": {
          "v138Size": "248x64",
          "kitSize": "248x64",
          "v138Sha256": "c78e15cb3676797659df8887307751f37313f2e7290ef252ca5a68e842061139",
          "kitSha256": "50c6f8748d08742772034e8a7cdd4596b2ef20c16d11a26f72c37aec02e63396",
          "changed": 1792
        },
        "w412-dpr2-s2": {
          "v138Size": "328x64",
          "kitSize": "328x64",
          "v138Sha256": "4c69c407197dd003a2fddd2bdc4df18072c4d877cae1ea243bf2b3d3f43ef8e7",
          "kitSha256": "7b2543673534b860e83875a3ae79274b1823f928f03d14e161936373df0582b4",
          "changed": 2416
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "100x32",
          "kitSize": "100x32",
          "v138Sha256": "54aa45efe16dbe3451752096ee586fe609385b83bb5658bbedba4dfd46aee251",
          "kitSha256": "afb25f3f8aa2ff74e2ab16f50ebaaa6ec18814c42c597eebde8e3d523ef1a328",
          "changed": 352
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "108x32",
          "kitSize": "108x32",
          "v138Sha256": "224ca166ec5839f111fb1df7a043fd59e9ddfedb8efb5f2ad8d280aee51a80e2",
          "kitSha256": "79b27bb0a769aee2625e8131cadbd0d47974b5f0ab498fe537c3e28623dc9324",
          "changed": 384
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "116x32",
          "kitSize": "116x32",
          "v138Sha256": "48807b80a165d741b92d625f3d1b11e57cba94b3691b0cd5c6dcbb87e0d4e3c2",
          "kitSha256": "50fe9d5805687e1772e70942275824f2aeb54b1ca54ff3679b919d81c7a3020c",
          "changed": 416
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "124x32",
          "kitSize": "124x32",
          "v138Sha256": "3e3805d50f3dc561af0329260d1e1b6c65cdfeee1517b613acb8304706cf3dfa",
          "kitSha256": "87e22b1b53dec9dab62a14fd6cee9806c08b1deed04a77a6a64edd61a10a736a",
          "changed": 448
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "164x32",
          "kitSize": "164x32",
          "v138Sha256": "bd6e558ac4f94dfd2f314e6649d4b7f819aeba10e9c94cdd50c37128bffbb1d8",
          "kitSha256": "5e87e5687bb4eafef21a33038801d5f1af69913d69d7c09468add9c7ad0233a2",
          "changed": 606
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "125x40",
          "kitSize": "125x40",
          "v138Sha256": "ad81229c84d4d5336962f63dae4beb87ba8252ab925ba150cd03bdbbb0003566",
          "kitSha256": "de02574b92d57e052a6e4d5ea9aaf2b5044315e5942d26d75c116a0b1e8bbee6",
          "changed": 884
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "135x40",
          "kitSize": "135x40",
          "v138Sha256": "c73751859e8462399aaa0fa5362f69fe64a36bb393e87225bcf42f0637519d5c",
          "kitSha256": "a84d5aae6424f492414ae0d2d71230099ed594d2a90241c19b78e9992915b307",
          "changed": 964
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "145x40",
          "kitSize": "145x40",
          "v138Sha256": "26f8f776e7df425f1aa514e40d909db875d8c1243d92340c6e9e56ccdbf9ee33",
          "kitSha256": "99daa2af5510ba1cfeb4454ff67b650c5a49fa896106202d6e15dc6ef649b44e",
          "changed": 1044
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "155x40",
          "kitSize": "155x40",
          "v138Sha256": "32d285dee627eec39f1f5163d4aa45b194b234031e7a46315aeff25c2372556e",
          "kitSha256": "2e496f41d8312c9d1ca588c2809fedd7a91be3a46b7eee3f9619044470d50fe5",
          "changed": 1124
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "205x40",
          "kitSize": "205x40",
          "v138Sha256": "1e393dedd74c25f67feaf4a09a1f7e8e6ecaf03f945412092e5933fc3f6905de",
          "kitSha256": "54a76c7bcd173d1c44b00f04ce7b09f5febca3df6cb3d332257daabe54f805b6",
          "changed": 1514
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "150x48",
          "kitSize": "150x48",
          "v138Sha256": "7b56f6a6d1f76d13455fcc2567b8af654148385326e64edfd4b4b29eead826ec",
          "kitSha256": "00ff31e20507f348f5b579cf7801dab0b13e7a9c3a1fa6d690dab7437ec71a3a",
          "changed": 1064
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "162x48",
          "kitSize": "162x48",
          "v138Sha256": "a03368f90749bee96e0e0f07f2c8583a850cad15c4b952804cff321358cd4b04",
          "kitSha256": "7f97a0c09c84b1465ce0edd8621ce90747d2fa6b61fa7e6bc9f185fa91b3828b",
          "changed": 1160
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "174x48",
          "kitSize": "174x48",
          "v138Sha256": "3b32a916cefdf74b1909216c146c28ccfdc0a8dc0d30a597c22c89d9570ba29f",
          "kitSha256": "3af152d5ac15f7d3b43645a058d95db04f3f91c8f6c910f0432e32f08548fe30",
          "changed": 1256
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "186x48",
          "kitSize": "186x48",
          "v138Sha256": "47574c74769b7d93097c0df25d2f805c597cd33f97462293d46b3e67ae229a65",
          "kitSha256": "528813030b04663f90194a38274d5ba423166d9666bb7de1970a7da59bc8d952",
          "changed": 1352
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "246x48",
          "kitSize": "246x48",
          "v138Sha256": "b7f259f2c387c2c8bfd508b59187d789f3c6039b8af81c0cc1279266b98c788d",
          "kitSha256": "19730e1496e1dc74171d2a8dfed90d6d545377ceaabafbb01c616dba95327c47",
          "changed": 1817
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "200x64",
          "kitSize": "200x64",
          "v138Sha256": "7199a5bbcb22c8fc5d6d3ebd255279bd4af3aeceb5e88c5d05c098761d0bc1f5",
          "kitSha256": "c7806759f4baf7af0484120107c39e4139b01ede932b5957d278d87f1b467cf2",
          "changed": 1408
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "216x64",
          "kitSize": "216x64",
          "v138Sha256": "93790d493eb3cdb02265dab3874830a653d516ac93ee8a072294e4f79b2071ca",
          "kitSha256": "d8ce5733092fd7bd12c29462205619362f6ae14c6f3bd4d499d1cf22e3666366",
          "changed": 1536
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "232x64",
          "kitSize": "232x64",
          "v138Sha256": "a18b1ed2574cab8f9de094cb07481b9414a36663b17b43e2834b8a5048dfa259",
          "kitSha256": "c09762105983a035fe8011df8bea321250f1502dfdd0d800ef1e35c042d939e5",
          "changed": 1664
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "248x64",
          "kitSize": "248x64",
          "v138Sha256": "c78e15cb3676797659df8887307751f37313f2e7290ef252ca5a68e842061139",
          "kitSha256": "50c6f8748d08742772034e8a7cdd4596b2ef20c16d11a26f72c37aec02e63396",
          "changed": 1792
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "328x64",
          "kitSize": "328x64",
          "v138Sha256": "07cd53b1e3c6e5a582a0e05bf331fc71bcd3380c44d16a26adcc217207dfbc88",
          "kitSha256": "994afa3acf1ad07622c2250a5de08dbb85d86b7b9ece60a57ca3bcffb47a8f2a",
          "changed": 2416
        }
      }
    },
    {
      "id": "a324-focus-trigger-color",
      "ruling": "Analyst A324 (permanent, j3w1/theme#766): the ring on a primary half is v5 heading, 3:1 on its red fill; offsets and width unchanged",
      "cause": "A324: 3:1 for the ring (WCAG 1.4.11); v1.38 draws red on red.",
      "removalTrigger": "permanent",
      "state": "primary-focus-trigger",
      "part": "trigger",
      "property": "outline-color",
      "v138": "rgb(229, 57, 53)",
      "kit": "rgb(244, 238, 238)"
    },
    {
      "id": "a324-focus-trigger-pixels",
      "ruling": "Analyst A324 (permanent, j3w1/theme#766): the ring on a primary half is v5 heading, 3:1 on its red fill; offsets and width unchanged",
      "cause": "A324: 3:1 for the ring (WCAG 1.4.11); v1.38 draws red on red.",
      "removalTrigger": "permanent",
      "state": "primary-focus-trigger",
      "pixels": {
        "w1024-dpr1-s0.8": {
          "v138Size": "100x32",
          "kitSize": "100x32",
          "v138Sha256": "5f5dc5523f83b644deb96972bfd900f2afdac9b17c31b3dbac27917d4ea504ce",
          "kitSha256": "f4cc57e64aff93a8e534990a322fb2eba1f67256972097a4694d6f08272d2096",
          "changed": 78
        },
        "w1024-dpr1-s1": {
          "v138Size": "108x32",
          "kitSize": "108x32",
          "v138Sha256": "b6280dc4f5f41dd9c08032146467acf904299ef50fb9f76419c5039b8f99e8c4",
          "kitSha256": "bf9f2e0f02169a5ca1fd9feb8b1967619e913d9bfc81f97bce292ebf16872d37",
          "changed": 78
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "116x32",
          "kitSize": "116x32",
          "v138Sha256": "5c9874784b4ff52fff1b15c2eeecf5fa35a99d66393dc61d380d337f9b62df32",
          "kitSha256": "26f4bd1e4a9d5d7713dc6c2e9a1214d61ef2a0d0d1c27581eebc29c06da51b9a",
          "changed": 78
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "124x32",
          "kitSize": "124x32",
          "v138Sha256": "00ba184940a92cfad9450ec18b963b37d29ce607cdf3813f343175163f89b9b3",
          "kitSha256": "77a8d145ef49089ee37b7fcac0907f321d94819180bd6fbac4c8339e070c5747",
          "changed": 78
        },
        "w1024-dpr1-s2": {
          "v138Size": "164x32",
          "kitSize": "164x32",
          "v138Sha256": "55f5b8664880adeb17f2eed0a1b21c75977fffa800680b7dd8d9ede4e7bab53b",
          "kitSha256": "a0fc653cdba1d190c40c8a8777030f54dc4332483d77ecf6b13d3186b5350053",
          "changed": 78
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "125x40",
          "kitSize": "125x40",
          "v138Sha256": "c9adaef9f5e2ec7ee3a535489ac134f654877fb4279179d207e614d1c9c11411",
          "kitSha256": "46b6b5c0c700e21cd918c8cc8f77de6e9bb2d5aaf047cb6202272189540d876d",
          "changed": 228
        },
        "w1024-dpr1.25-s1": {
          "v138Size": "135x40",
          "kitSize": "135x40",
          "v138Sha256": "2c6727d80ffd49fa9a1dc70eeb44951459b0dff8a16535fde5eac3a8646b0cd1",
          "kitSha256": "7adc7e8fcef007fb3e634f25fb6d4b3e175fa6ed8c01637d5158e5e05a1410cf",
          "changed": 228
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "145x40",
          "kitSize": "145x40",
          "v138Sha256": "571b4d48ef27cfe01a4db5db3fcfa873475575e2e35d043df2c4e6707c92fd2a",
          "kitSha256": "17d82443193e34f1406f5659ddfb33fabe55884f833d028d803e1776fc95f142",
          "changed": 228
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "155x40",
          "kitSize": "155x40",
          "v138Sha256": "324215b18bef8e17815d6d15639177e6ecb6953bc2c47cef780ecc0638aba024",
          "kitSha256": "47228f367f8fb4df6e75e6f754a963b9b3972fa324b53783327decd3a491c4e0",
          "changed": 228
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "205x40",
          "kitSize": "205x40",
          "v138Sha256": "8e166fedfc783d75da7d76c40cc8c1b894dfb2bf8fad51280765c0afa4e3b031",
          "kitSha256": "fa6e7188d164ff38cf877f24f6bb11d4c37fdd4b1d615f010aa9c62d7739ea4d",
          "changed": 228
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "150x48",
          "kitSize": "150x48",
          "v138Sha256": "deeba1f624f1e0e3be94fbe9f2e50e176ca0e4ae05f2fa605e9d28e18edf368d",
          "kitSha256": "e778c0f1109956e36abc1cd35f04620fe9deae54bc76c66a0447656459cc5efd",
          "changed": 260
        },
        "w1024-dpr1.5-s1": {
          "v138Size": "162x48",
          "kitSize": "162x48",
          "v138Sha256": "c280d3f341053dfa7f07b95d20d89f21941e8cd434ebd83d923ccdfc1b7a9d40",
          "kitSha256": "408bba3d3e8ab868c7179b07973cc2ca0e78d95ce9f8ecd4cd7a7d3c7d939448",
          "changed": 260
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "174x48",
          "kitSize": "174x48",
          "v138Sha256": "bd42d1c74dcfb8b7ff26150b0194594ee1c2ed04880d48f59dd6c81541327ba9",
          "kitSha256": "e1dc4bf223b64a4454c9a66f45f15f5b86d69df872b4f28d978845710b951ce9",
          "changed": 260
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "186x48",
          "kitSize": "186x48",
          "v138Sha256": "fea80327e2e725a983cc0d4f2d30c5e0f771d981aafa166bf9d908c61ab77cf1",
          "kitSha256": "00db7d96ea41ef57be3de03767ba6efc5ede3199c55dda8631e4eee02881418b",
          "changed": 260
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "246x48",
          "kitSize": "246x48",
          "v138Sha256": "06dd91a16723b1d17aafda22d0c6782e518fffa5f0f36aa932b56fb076d6be29",
          "kitSha256": "b754df9001d4e41678141131ece5df6889c54ffa01123b1f548d668cd77c4d45",
          "changed": 255
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "200x64",
          "kitSize": "200x64",
          "v138Sha256": "cbaa0f1bcfeae46bba8e1a5b0768558f5f2bc9020738c8933e4fd32e91b8a6df",
          "kitSha256": "c71bb31f7c27d29b4b3e00caffd277afe128ce51bf4b896c672d549d0ad141a9",
          "changed": 312
        },
        "w1024-dpr2-s1": {
          "v138Size": "216x64",
          "kitSize": "216x64",
          "v138Sha256": "2d6e990127d717ee1074738e96a4865e341ab5f7e28f8892e60da708792e9bbe",
          "kitSha256": "3d168a893fe1573f4e5145a500ef42846bf88b1bc3b2a7a50d6fa3102a4a7717",
          "changed": 312
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "232x64",
          "kitSize": "232x64",
          "v138Sha256": "38c77066dd5677ce21cbef9d1a420d7dea196fb152a636ae0b266ce54e7920d3",
          "kitSha256": "74cd4970192bfa69b5fcf2c89549fe5969d3a23af1e0ef2ac2a833c0f586234a",
          "changed": 312
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "248x64",
          "kitSize": "248x64",
          "v138Sha256": "c3cf64bf0b2eabeb0a7866ab1532d743a3c8c41ce601c837649e99953870cded",
          "kitSha256": "a1126054efb4a79de08b2de494770fe9ddaebf9ca0d7b5937fa49031de1d0ed2",
          "changed": 316
        },
        "w1024-dpr2-s2": {
          "v138Size": "328x64",
          "kitSize": "328x64",
          "v138Sha256": "66a048be7754ec0fbc688c623c326b6a084bdddb9ff81f8e539cb5fa549dc1aa",
          "kitSha256": "a722a976d7c4555418b159df5a5a0a9b5ade5230e82bdd4a4f0e1e1308a3b9d0",
          "changed": 312
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "100x32",
          "kitSize": "100x32",
          "v138Sha256": "5f5dc5523f83b644deb96972bfd900f2afdac9b17c31b3dbac27917d4ea504ce",
          "kitSha256": "f4cc57e64aff93a8e534990a322fb2eba1f67256972097a4694d6f08272d2096",
          "changed": 78
        },
        "w1280-dpr1-s1": {
          "v138Size": "108x32",
          "kitSize": "108x32",
          "v138Sha256": "b6280dc4f5f41dd9c08032146467acf904299ef50fb9f76419c5039b8f99e8c4",
          "kitSha256": "bf9f2e0f02169a5ca1fd9feb8b1967619e913d9bfc81f97bce292ebf16872d37",
          "changed": 78
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "116x32",
          "kitSize": "116x32",
          "v138Sha256": "5c9874784b4ff52fff1b15c2eeecf5fa35a99d66393dc61d380d337f9b62df32",
          "kitSha256": "26f4bd1e4a9d5d7713dc6c2e9a1214d61ef2a0d0d1c27581eebc29c06da51b9a",
          "changed": 78
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "124x32",
          "kitSize": "124x32",
          "v138Sha256": "00ba184940a92cfad9450ec18b963b37d29ce607cdf3813f343175163f89b9b3",
          "kitSha256": "77a8d145ef49089ee37b7fcac0907f321d94819180bd6fbac4c8339e070c5747",
          "changed": 78
        },
        "w1280-dpr1-s2": {
          "v138Size": "164x32",
          "kitSize": "164x32",
          "v138Sha256": "55f5b8664880adeb17f2eed0a1b21c75977fffa800680b7dd8d9ede4e7bab53b",
          "kitSha256": "a0fc653cdba1d190c40c8a8777030f54dc4332483d77ecf6b13d3186b5350053",
          "changed": 78
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "125x40",
          "kitSize": "125x40",
          "v138Sha256": "c9adaef9f5e2ec7ee3a535489ac134f654877fb4279179d207e614d1c9c11411",
          "kitSha256": "46b6b5c0c700e21cd918c8cc8f77de6e9bb2d5aaf047cb6202272189540d876d",
          "changed": 228
        },
        "w1280-dpr1.25-s1": {
          "v138Size": "135x40",
          "kitSize": "135x40",
          "v138Sha256": "2c6727d80ffd49fa9a1dc70eeb44951459b0dff8a16535fde5eac3a8646b0cd1",
          "kitSha256": "7adc7e8fcef007fb3e634f25fb6d4b3e175fa6ed8c01637d5158e5e05a1410cf",
          "changed": 228
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "145x40",
          "kitSize": "145x40",
          "v138Sha256": "571b4d48ef27cfe01a4db5db3fcfa873475575e2e35d043df2c4e6707c92fd2a",
          "kitSha256": "17d82443193e34f1406f5659ddfb33fabe55884f833d028d803e1776fc95f142",
          "changed": 228
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "155x40",
          "kitSize": "155x40",
          "v138Sha256": "1570e8e54cb3ab6f190a39248b435519c5d942a4ff52632c9509e8ee6bc51ab1",
          "kitSha256": "797814bab7ee6581b59ea4a61aec172ce7d06a4f341b59e88429d4e1f1e2e743",
          "changed": 228
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "205x40",
          "kitSize": "205x40",
          "v138Sha256": "8e166fedfc783d75da7d76c40cc8c1b894dfb2bf8fad51280765c0afa4e3b031",
          "kitSha256": "fa6e7188d164ff38cf877f24f6bb11d4c37fdd4b1d615f010aa9c62d7739ea4d",
          "changed": 228
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "150x48",
          "kitSize": "150x48",
          "v138Sha256": "deeba1f624f1e0e3be94fbe9f2e50e176ca0e4ae05f2fa605e9d28e18edf368d",
          "kitSha256": "e778c0f1109956e36abc1cd35f04620fe9deae54bc76c66a0447656459cc5efd",
          "changed": 260
        },
        "w1280-dpr1.5-s1": {
          "v138Size": "162x48",
          "kitSize": "162x48",
          "v138Sha256": "c280d3f341053dfa7f07b95d20d89f21941e8cd434ebd83d923ccdfc1b7a9d40",
          "kitSha256": "408bba3d3e8ab868c7179b07973cc2ca0e78d95ce9f8ecd4cd7a7d3c7d939448",
          "changed": 260
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "174x48",
          "kitSize": "174x48",
          "v138Sha256": "d3051150f78d39c25435765204553ae644b24a21db4687d51842eeb47c028cd8",
          "kitSha256": "a2afeaf78d85713e1131bf98553c7a99259260e7310bdb8e6b5daeffd9654cf2",
          "changed": 260
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "186x48",
          "kitSize": "186x48",
          "v138Sha256": "4d4a39820d615f1e7fe8ba155cadf124dfdc92074831d317a08af59b80671359",
          "kitSha256": "0eeeaffa1a4f15019178bf4b8eb721413e3fc3ddb94322f34289f105251bab38",
          "changed": 260
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "246x48",
          "kitSize": "246x48",
          "v138Sha256": "e096158a8bf9919759f3cef5273160ea7d11537bc826e80af8716da9950c3713",
          "kitSha256": "e81761fc3a12b02acddc333d4901f4a2e4ac94de47a0bb4a477b4c0e800d3793",
          "changed": 260
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "200x64",
          "kitSize": "200x64",
          "v138Sha256": "727eb7a861cd9ac1636fea5027db231c7368f84fb5d70569bc7754a09b00ade3",
          "kitSha256": "c009bd3bb0ab10ee22bb7c02235f99cde9e4bfdbc544b40f0dc616d0bf5798f1",
          "changed": 312
        },
        "w1280-dpr2-s1": {
          "v138Size": "216x64",
          "kitSize": "216x64",
          "v138Sha256": "fb59e98bd65371f919b92e08287e6070e4ad87dc5be317a6be44f78f631e4c33",
          "kitSha256": "f7fcef796fd0105fcef1eb25b630aa556d6d7d9a9acfa1e6a92131c31fe7e7b1",
          "changed": 312
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "232x64",
          "kitSize": "232x64",
          "v138Sha256": "38c77066dd5677ce21cbef9d1a420d7dea196fb152a636ae0b266ce54e7920d3",
          "kitSha256": "74cd4970192bfa69b5fcf2c89549fe5969d3a23af1e0ef2ac2a833c0f586234a",
          "changed": 312
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "248x64",
          "kitSize": "248x64",
          "v138Sha256": "c3cf64bf0b2eabeb0a7866ab1532d743a3c8c41ce601c837649e99953870cded",
          "kitSha256": "a1126054efb4a79de08b2de494770fe9ddaebf9ca0d7b5937fa49031de1d0ed2",
          "changed": 316
        },
        "w1280-dpr2-s2": {
          "v138Size": "328x64",
          "kitSize": "328x64",
          "v138Sha256": "ba9242fcfa14095e37e1317eb5277e111b7cd59a20760473d4764ff8298851be",
          "kitSha256": "0306b8758574d43c04b449c3af80be641ed87fd2688f45c9071ebe326f5fead6",
          "changed": 316
        },
        "w1440-dpr1-s0.8": {
          "v138Size": "100x32",
          "kitSize": "100x32",
          "v138Sha256": "5f5dc5523f83b644deb96972bfd900f2afdac9b17c31b3dbac27917d4ea504ce",
          "kitSha256": "f4cc57e64aff93a8e534990a322fb2eba1f67256972097a4694d6f08272d2096",
          "changed": 78
        },
        "w1440-dpr1-s1": {
          "v138Size": "108x32",
          "kitSize": "108x32",
          "v138Sha256": "b6280dc4f5f41dd9c08032146467acf904299ef50fb9f76419c5039b8f99e8c4",
          "kitSha256": "bf9f2e0f02169a5ca1fd9feb8b1967619e913d9bfc81f97bce292ebf16872d37",
          "changed": 78
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "116x32",
          "kitSize": "116x32",
          "v138Sha256": "5c9874784b4ff52fff1b15c2eeecf5fa35a99d66393dc61d380d337f9b62df32",
          "kitSha256": "26f4bd1e4a9d5d7713dc6c2e9a1214d61ef2a0d0d1c27581eebc29c06da51b9a",
          "changed": 78
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "124x32",
          "kitSize": "124x32",
          "v138Sha256": "00ba184940a92cfad9450ec18b963b37d29ce607cdf3813f343175163f89b9b3",
          "kitSha256": "77a8d145ef49089ee37b7fcac0907f321d94819180bd6fbac4c8339e070c5747",
          "changed": 78
        },
        "w1440-dpr1-s2": {
          "v138Size": "164x32",
          "kitSize": "164x32",
          "v138Sha256": "55f5b8664880adeb17f2eed0a1b21c75977fffa800680b7dd8d9ede4e7bab53b",
          "kitSha256": "a0fc653cdba1d190c40c8a8777030f54dc4332483d77ecf6b13d3186b5350053",
          "changed": 78
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "125x40",
          "kitSize": "125x40",
          "v138Sha256": "c9adaef9f5e2ec7ee3a535489ac134f654877fb4279179d207e614d1c9c11411",
          "kitSha256": "46b6b5c0c700e21cd918c8cc8f77de6e9bb2d5aaf047cb6202272189540d876d",
          "changed": 228
        },
        "w1440-dpr1.25-s1": {
          "v138Size": "135x40",
          "kitSize": "135x40",
          "v138Sha256": "2c6727d80ffd49fa9a1dc70eeb44951459b0dff8a16535fde5eac3a8646b0cd1",
          "kitSha256": "7adc7e8fcef007fb3e634f25fb6d4b3e175fa6ed8c01637d5158e5e05a1410cf",
          "changed": 228
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "145x40",
          "kitSize": "145x40",
          "v138Sha256": "571b4d48ef27cfe01a4db5db3fcfa873475575e2e35d043df2c4e6707c92fd2a",
          "kitSha256": "17d82443193e34f1406f5659ddfb33fabe55884f833d028d803e1776fc95f142",
          "changed": 228
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "155x40",
          "kitSize": "155x40",
          "v138Sha256": "324215b18bef8e17815d6d15639177e6ecb6953bc2c47cef780ecc0638aba024",
          "kitSha256": "47228f367f8fb4df6e75e6f754a963b9b3972fa324b53783327decd3a491c4e0",
          "changed": 228
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "205x40",
          "kitSize": "205x40",
          "v138Sha256": "8e166fedfc783d75da7d76c40cc8c1b894dfb2bf8fad51280765c0afa4e3b031",
          "kitSha256": "fa6e7188d164ff38cf877f24f6bb11d4c37fdd4b1d615f010aa9c62d7739ea4d",
          "changed": 228
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "150x48",
          "kitSize": "150x48",
          "v138Sha256": "deeba1f624f1e0e3be94fbe9f2e50e176ca0e4ae05f2fa605e9d28e18edf368d",
          "kitSha256": "e778c0f1109956e36abc1cd35f04620fe9deae54bc76c66a0447656459cc5efd",
          "changed": 260
        },
        "w1440-dpr1.5-s1": {
          "v138Size": "162x48",
          "kitSize": "162x48",
          "v138Sha256": "c280d3f341053dfa7f07b95d20d89f21941e8cd434ebd83d923ccdfc1b7a9d40",
          "kitSha256": "408bba3d3e8ab868c7179b07973cc2ca0e78d95ce9f8ecd4cd7a7d3c7d939448",
          "changed": 260
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "174x48",
          "kitSize": "174x48",
          "v138Sha256": "d3051150f78d39c25435765204553ae644b24a21db4687d51842eeb47c028cd8",
          "kitSha256": "a2afeaf78d85713e1131bf98553c7a99259260e7310bdb8e6b5daeffd9654cf2",
          "changed": 260
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "186x48",
          "kitSize": "186x48",
          "v138Sha256": "fea80327e2e725a983cc0d4f2d30c5e0f771d981aafa166bf9d908c61ab77cf1",
          "kitSha256": "00db7d96ea41ef57be3de03767ba6efc5ede3199c55dda8631e4eee02881418b",
          "changed": 260
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "246x48",
          "kitSize": "246x48",
          "v138Sha256": "e096158a8bf9919759f3cef5273160ea7d11537bc826e80af8716da9950c3713",
          "kitSha256": "e81761fc3a12b02acddc333d4901f4a2e4ac94de47a0bb4a477b4c0e800d3793",
          "changed": 260
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "200x64",
          "kitSize": "200x64",
          "v138Sha256": "727eb7a861cd9ac1636fea5027db231c7368f84fb5d70569bc7754a09b00ade3",
          "kitSha256": "c009bd3bb0ab10ee22bb7c02235f99cde9e4bfdbc544b40f0dc616d0bf5798f1",
          "changed": 312
        },
        "w1440-dpr2-s1": {
          "v138Size": "216x64",
          "kitSize": "216x64",
          "v138Sha256": "fb59e98bd65371f919b92e08287e6070e4ad87dc5be317a6be44f78f631e4c33",
          "kitSha256": "f7fcef796fd0105fcef1eb25b630aa556d6d7d9a9acfa1e6a92131c31fe7e7b1",
          "changed": 312
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "232x64",
          "kitSize": "232x64",
          "v138Sha256": "38c77066dd5677ce21cbef9d1a420d7dea196fb152a636ae0b266ce54e7920d3",
          "kitSha256": "74cd4970192bfa69b5fcf2c89549fe5969d3a23af1e0ef2ac2a833c0f586234a",
          "changed": 312
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "248x64",
          "kitSize": "248x64",
          "v138Sha256": "c3cf64bf0b2eabeb0a7866ab1532d743a3c8c41ce601c837649e99953870cded",
          "kitSha256": "a1126054efb4a79de08b2de494770fe9ddaebf9ca0d7b5937fa49031de1d0ed2",
          "changed": 316
        },
        "w1440-dpr2-s2": {
          "v138Size": "328x64",
          "kitSize": "328x64",
          "v138Sha256": "ba9242fcfa14095e37e1317eb5277e111b7cd59a20760473d4764ff8298851be",
          "kitSha256": "0306b8758574d43c04b449c3af80be641ed87fd2688f45c9071ebe326f5fead6",
          "changed": 316
        },
        "w412-dpr1-s0.8": {
          "v138Size": "100x32",
          "kitSize": "100x32",
          "v138Sha256": "5f5dc5523f83b644deb96972bfd900f2afdac9b17c31b3dbac27917d4ea504ce",
          "kitSha256": "f4cc57e64aff93a8e534990a322fb2eba1f67256972097a4694d6f08272d2096",
          "changed": 78
        },
        "w412-dpr1-s1": {
          "v138Size": "108x32",
          "kitSize": "108x32",
          "v138Sha256": "b6280dc4f5f41dd9c08032146467acf904299ef50fb9f76419c5039b8f99e8c4",
          "kitSha256": "bf9f2e0f02169a5ca1fd9feb8b1967619e913d9bfc81f97bce292ebf16872d37",
          "changed": 78
        },
        "w412-dpr1-s1.15": {
          "v138Size": "116x32",
          "kitSize": "116x32",
          "v138Sha256": "5c9874784b4ff52fff1b15c2eeecf5fa35a99d66393dc61d380d337f9b62df32",
          "kitSha256": "26f4bd1e4a9d5d7713dc6c2e9a1214d61ef2a0d0d1c27581eebc29c06da51b9a",
          "changed": 78
        },
        "w412-dpr1-s1.3": {
          "v138Size": "124x32",
          "kitSize": "124x32",
          "v138Sha256": "00ba184940a92cfad9450ec18b963b37d29ce607cdf3813f343175163f89b9b3",
          "kitSha256": "77a8d145ef49089ee37b7fcac0907f321d94819180bd6fbac4c8339e070c5747",
          "changed": 78
        },
        "w412-dpr1-s2": {
          "v138Size": "164x32",
          "kitSize": "164x32",
          "v138Sha256": "55f5b8664880adeb17f2eed0a1b21c75977fffa800680b7dd8d9ede4e7bab53b",
          "kitSha256": "a0fc653cdba1d190c40c8a8777030f54dc4332483d77ecf6b13d3186b5350053",
          "changed": 78
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "125x40",
          "kitSize": "125x40",
          "v138Sha256": "c9adaef9f5e2ec7ee3a535489ac134f654877fb4279179d207e614d1c9c11411",
          "kitSha256": "46b6b5c0c700e21cd918c8cc8f77de6e9bb2d5aaf047cb6202272189540d876d",
          "changed": 228
        },
        "w412-dpr1.25-s1": {
          "v138Size": "135x40",
          "kitSize": "135x40",
          "v138Sha256": "2c6727d80ffd49fa9a1dc70eeb44951459b0dff8a16535fde5eac3a8646b0cd1",
          "kitSha256": "7adc7e8fcef007fb3e634f25fb6d4b3e175fa6ed8c01637d5158e5e05a1410cf",
          "changed": 228
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "145x40",
          "kitSize": "145x40",
          "v138Sha256": "571b4d48ef27cfe01a4db5db3fcfa873475575e2e35d043df2c4e6707c92fd2a",
          "kitSha256": "17d82443193e34f1406f5659ddfb33fabe55884f833d028d803e1776fc95f142",
          "changed": 228
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "155x40",
          "kitSize": "155x40",
          "v138Sha256": "324215b18bef8e17815d6d15639177e6ecb6953bc2c47cef780ecc0638aba024",
          "kitSha256": "47228f367f8fb4df6e75e6f754a963b9b3972fa324b53783327decd3a491c4e0",
          "changed": 228
        },
        "w412-dpr1.25-s2": {
          "v138Size": "205x40",
          "kitSize": "205x40",
          "v138Sha256": "8e166fedfc783d75da7d76c40cc8c1b894dfb2bf8fad51280765c0afa4e3b031",
          "kitSha256": "fa6e7188d164ff38cf877f24f6bb11d4c37fdd4b1d615f010aa9c62d7739ea4d",
          "changed": 228
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "150x48",
          "kitSize": "150x48",
          "v138Sha256": "deeba1f624f1e0e3be94fbe9f2e50e176ca0e4ae05f2fa605e9d28e18edf368d",
          "kitSha256": "e778c0f1109956e36abc1cd35f04620fe9deae54bc76c66a0447656459cc5efd",
          "changed": 260
        },
        "w412-dpr1.5-s1": {
          "v138Size": "162x48",
          "kitSize": "162x48",
          "v138Sha256": "c280d3f341053dfa7f07b95d20d89f21941e8cd434ebd83d923ccdfc1b7a9d40",
          "kitSha256": "408bba3d3e8ab868c7179b07973cc2ca0e78d95ce9f8ecd4cd7a7d3c7d939448",
          "changed": 260
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "174x48",
          "kitSize": "174x48",
          "v138Sha256": "d3051150f78d39c25435765204553ae644b24a21db4687d51842eeb47c028cd8",
          "kitSha256": "a2afeaf78d85713e1131bf98553c7a99259260e7310bdb8e6b5daeffd9654cf2",
          "changed": 260
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "186x48",
          "kitSize": "186x48",
          "v138Sha256": "fea80327e2e725a983cc0d4f2d30c5e0f771d981aafa166bf9d908c61ab77cf1",
          "kitSha256": "00db7d96ea41ef57be3de03767ba6efc5ede3199c55dda8631e4eee02881418b",
          "changed": 260
        },
        "w412-dpr1.5-s2": {
          "v138Size": "246x48",
          "kitSize": "246x48",
          "v138Sha256": "627be0f8ac91486dc6664b3a3da29ed5e6199e4bc4c5d41471d6b8740db47e14",
          "kitSha256": "0388982ca3e6a012455930911478044e35880af9e3ee9be0f081885c64870d41",
          "changed": 260
        },
        "w412-dpr2-s0.8": {
          "v138Size": "200x64",
          "kitSize": "200x64",
          "v138Sha256": "727eb7a861cd9ac1636fea5027db231c7368f84fb5d70569bc7754a09b00ade3",
          "kitSha256": "c009bd3bb0ab10ee22bb7c02235f99cde9e4bfdbc544b40f0dc616d0bf5798f1",
          "changed": 312
        },
        "w412-dpr2-s1": {
          "v138Size": "216x64",
          "kitSize": "216x64",
          "v138Sha256": "2d6e990127d717ee1074738e96a4865e341ab5f7e28f8892e60da708792e9bbe",
          "kitSha256": "3d168a893fe1573f4e5145a500ef42846bf88b1bc3b2a7a50d6fa3102a4a7717",
          "changed": 312
        },
        "w412-dpr2-s1.15": {
          "v138Size": "232x64",
          "kitSize": "232x64",
          "v138Sha256": "38c77066dd5677ce21cbef9d1a420d7dea196fb152a636ae0b266ce54e7920d3",
          "kitSha256": "74cd4970192bfa69b5fcf2c89549fe5969d3a23af1e0ef2ac2a833c0f586234a",
          "changed": 312
        },
        "w412-dpr2-s1.3": {
          "v138Size": "248x64",
          "kitSize": "248x64",
          "v138Sha256": "1cbb2f75b1f0dcf72429841aa9ac1153ac6ebc80b7a772c0e0c0d544f0aef0c2",
          "kitSha256": "a766571ca05fedc04681c83b09db4fa69931c158a1f46d625bb6e25e3f66f4b4",
          "changed": 316
        },
        "w412-dpr2-s2": {
          "v138Size": "328x64",
          "kitSize": "328x64",
          "v138Sha256": "ba9242fcfa14095e37e1317eb5277e111b7cd59a20760473d4764ff8298851be",
          "kitSha256": "0306b8758574d43c04b449c3af80be641ed87fd2688f45c9071ebe326f5fead6",
          "changed": 316
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "100x32",
          "kitSize": "100x32",
          "v138Sha256": "5f5dc5523f83b644deb96972bfd900f2afdac9b17c31b3dbac27917d4ea504ce",
          "kitSha256": "f4cc57e64aff93a8e534990a322fb2eba1f67256972097a4694d6f08272d2096",
          "changed": 78
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "108x32",
          "kitSize": "108x32",
          "v138Sha256": "b6280dc4f5f41dd9c08032146467acf904299ef50fb9f76419c5039b8f99e8c4",
          "kitSha256": "bf9f2e0f02169a5ca1fd9feb8b1967619e913d9bfc81f97bce292ebf16872d37",
          "changed": 78
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "116x32",
          "kitSize": "116x32",
          "v138Sha256": "5c9874784b4ff52fff1b15c2eeecf5fa35a99d66393dc61d380d337f9b62df32",
          "kitSha256": "26f4bd1e4a9d5d7713dc6c2e9a1214d61ef2a0d0d1c27581eebc29c06da51b9a",
          "changed": 78
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "124x32",
          "kitSize": "124x32",
          "v138Sha256": "00ba184940a92cfad9450ec18b963b37d29ce607cdf3813f343175163f89b9b3",
          "kitSha256": "77a8d145ef49089ee37b7fcac0907f321d94819180bd6fbac4c8339e070c5747",
          "changed": 78
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "164x32",
          "kitSize": "164x32",
          "v138Sha256": "55f5b8664880adeb17f2eed0a1b21c75977fffa800680b7dd8d9ede4e7bab53b",
          "kitSha256": "a0fc653cdba1d190c40c8a8777030f54dc4332483d77ecf6b13d3186b5350053",
          "changed": 78
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "125x40",
          "kitSize": "125x40",
          "v138Sha256": "c9adaef9f5e2ec7ee3a535489ac134f654877fb4279179d207e614d1c9c11411",
          "kitSha256": "46b6b5c0c700e21cd918c8cc8f77de6e9bb2d5aaf047cb6202272189540d876d",
          "changed": 228
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "135x40",
          "kitSize": "135x40",
          "v138Sha256": "2c6727d80ffd49fa9a1dc70eeb44951459b0dff8a16535fde5eac3a8646b0cd1",
          "kitSha256": "7adc7e8fcef007fb3e634f25fb6d4b3e175fa6ed8c01637d5158e5e05a1410cf",
          "changed": 228
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "145x40",
          "kitSize": "145x40",
          "v138Sha256": "571b4d48ef27cfe01a4db5db3fcfa873475575e2e35d043df2c4e6707c92fd2a",
          "kitSha256": "17d82443193e34f1406f5659ddfb33fabe55884f833d028d803e1776fc95f142",
          "changed": 228
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "155x40",
          "kitSize": "155x40",
          "v138Sha256": "324215b18bef8e17815d6d15639177e6ecb6953bc2c47cef780ecc0638aba024",
          "kitSha256": "47228f367f8fb4df6e75e6f754a963b9b3972fa324b53783327decd3a491c4e0",
          "changed": 228
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "205x40",
          "kitSize": "205x40",
          "v138Sha256": "8e166fedfc783d75da7d76c40cc8c1b894dfb2bf8fad51280765c0afa4e3b031",
          "kitSha256": "fa6e7188d164ff38cf877f24f6bb11d4c37fdd4b1d615f010aa9c62d7739ea4d",
          "changed": 228
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "150x48",
          "kitSize": "150x48",
          "v138Sha256": "deeba1f624f1e0e3be94fbe9f2e50e176ca0e4ae05f2fa605e9d28e18edf368d",
          "kitSha256": "e778c0f1109956e36abc1cd35f04620fe9deae54bc76c66a0447656459cc5efd",
          "changed": 260
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "162x48",
          "kitSize": "162x48",
          "v138Sha256": "c280d3f341053dfa7f07b95d20d89f21941e8cd434ebd83d923ccdfc1b7a9d40",
          "kitSha256": "408bba3d3e8ab868c7179b07973cc2ca0e78d95ce9f8ecd4cd7a7d3c7d939448",
          "changed": 260
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "174x48",
          "kitSize": "174x48",
          "v138Sha256": "d3051150f78d39c25435765204553ae644b24a21db4687d51842eeb47c028cd8",
          "kitSha256": "a2afeaf78d85713e1131bf98553c7a99259260e7310bdb8e6b5daeffd9654cf2",
          "changed": 260
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "186x48",
          "kitSize": "186x48",
          "v138Sha256": "3feae6244bd6167efddc54564cd8b8188d354a87cdf8a8a773d5e8f3d549d05c",
          "kitSha256": "481965256a75ece8077dcd9d9d60e97abb35b84556fb0b11555be843694f02dd",
          "changed": 260
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "246x48",
          "kitSize": "246x48",
          "v138Sha256": "627be0f8ac91486dc6664b3a3da29ed5e6199e4bc4c5d41471d6b8740db47e14",
          "kitSha256": "0388982ca3e6a012455930911478044e35880af9e3ee9be0f081885c64870d41",
          "changed": 260
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "200x64",
          "kitSize": "200x64",
          "v138Sha256": "727eb7a861cd9ac1636fea5027db231c7368f84fb5d70569bc7754a09b00ade3",
          "kitSha256": "c009bd3bb0ab10ee22bb7c02235f99cde9e4bfdbc544b40f0dc616d0bf5798f1",
          "changed": 312
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "216x64",
          "kitSize": "216x64",
          "v138Sha256": "2d6e990127d717ee1074738e96a4865e341ab5f7e28f8892e60da708792e9bbe",
          "kitSha256": "3d168a893fe1573f4e5145a500ef42846bf88b1bc3b2a7a50d6fa3102a4a7717",
          "changed": 312
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "232x64",
          "kitSize": "232x64",
          "v138Sha256": "38c77066dd5677ce21cbef9d1a420d7dea196fb152a636ae0b266ce54e7920d3",
          "kitSha256": "74cd4970192bfa69b5fcf2c89549fe5969d3a23af1e0ef2ac2a833c0f586234a",
          "changed": 312
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "248x64",
          "kitSize": "248x64",
          "v138Sha256": "1cbb2f75b1f0dcf72429841aa9ac1153ac6ebc80b7a772c0e0c0d544f0aef0c2",
          "kitSha256": "a766571ca05fedc04681c83b09db4fa69931c158a1f46d625bb6e25e3f66f4b4",
          "changed": 316
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "328x64",
          "kitSize": "328x64",
          "v138Sha256": "66a048be7754ec0fbc688c623c326b6a084bdddb9ff81f8e539cb5fa549dc1aa",
          "kitSha256": "a722a976d7c4555418b159df5a5a0a9b5ade5230e82bdd4a4f0e1e1308a3b9d0",
          "changed": 312
        }
      }
    }
  ],
};
