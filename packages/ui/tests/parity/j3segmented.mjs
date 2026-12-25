// J3Segmented against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 17 draws, in the page's States card: Default, Disabled option (38%) and Disabled group, each View: All
// chosen, New, Changed. Ruling A15: rules scoped to docs-page containers never define the component; the card's
// specimens are compared at rest, and hover, press and focus are driven by real input on the Default specimen (the
// pointer at the root's centre rests on New, an unchosen segment). On a coarse pointer both sides scroll the intact
// group sideways in a scroll area, so the selectors find the group inside it too. The parts are the root, the thumb and
// the three segments with their text; the dividers are pseudo-elements, which the crop covers.
// What the v5 tool cannot express yet (issue #225, Dec 19): the Disabled option state's own items and the focus drive's
// target segment come with P5 #214. Until then Disabled option renders Changed enabled on the kit side and differs, and
// Focus cannot reach :focus-visible from the root, which takes no focus; Default, Hover, Pressed and Disabled group
// (its disabled copied from v1.38) are expressible now. Analyst A77 approves four exact per-capture glyph-edge pins
// at w1024-dpr2-s2 (one device pixel at (193, 70) on the bottom-left foot of label 'A', maxChannelDelta 37, values
// and rects equal; A67 pattern).
const A77 =
  "Analyst A77 (A67 pattern): w1024-dpr2-s2 has 1 changed pixel at (193, 70) bottom-left foot of label 'A' (maxChannelDelta 37, values/rects equal); exact per-capture glyph-edge pin";
const A77_CAUSE = "Skia glyph antialiasing at integer DPR";
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render .segments`;
const kit = "#parity-segmented";
const segment = n => `:scope > button:nth-of-type(${n})`;

export default {
  id: "j3segmented",
  route: "/components/j3segmented/",
  v138: { hash: "j3segmented" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Segmented",
    width: "container",
    props: { id: "parity-segmented", items: ["All", "New", "Changed"], modelValue: "All" },
    // The group's name and the disabled group of each v1.38 specimen.
    copy: { label: { part: "root", attribute: "aria-label" }, disabled: { part: "first", attribute: "disabled" } },
  },
  parts: {
    root: ":scope",
    thumb: ":scope > span",
    first: segment(1),
    firstText: `${segment(1)} > span > span`,
    second: segment(2),
    secondText: `${segment(2)} > span > span`,
    third: segment(3),
    thirdText: `${segment(3)} > span > span`,
  },
  states: {
    default: { inventory: "Default", drive: "rest", v138: unit(1), kit },
    hover: { inventory: "Hover on an unchosen segment (Default specimen)", drive: "hover", v138: unit(1), kit },
    pressed: { inventory: "Pressed on an unchosen segment (Default specimen)", drive: "pressed", v138: unit(1), kit },
    // P5: Tab focuses the chosen segment, so the drive targets that part; the v5 tool focuses the root and cannot.
    focus: { inventory: "Focus (Default specimen)", drive: "focus", target: "first", v138: unit(1), kit },
    "disabled-option": {
      inventory: "Disabled option (38%)", drive: "rest", v138: unit(2), kit,
      props: { items: ["All", "New", { label: "Changed", disabled: true }] },
    },
    "disabled-group": { inventory: "Disabled group", drive: "rest", v138: unit(3), kit },
  },
  allow: [
    {
      id: "a77-default-w1024-dpr2-s2-glyph-edge",
      ruling: A77,
      cause: A77_CAUSE,
      removalTrigger: "permanent",
      state: "default",
      pixels: {
        "w1024-dpr2-s2": {
          v138Size: "470x284",
          kitSize: "470x284",
          v138Sha256: "efd4a7dea4e531d368ec5493f7ff0ded0a3ba032f3951d1f70e53a18d6140df8",
          kitSha256: "0a9b94661a7bc44d3004f4619e8b793038d0deb88dcb5fedb6ba0d9e4a82741b",
          changed: 1,
          maxChannelDelta: 37,
        },
      },
    },
    {
      id: "a77-hover-w1024-dpr2-s2-glyph-edge",
      ruling: A77,
      cause: A77_CAUSE,
      removalTrigger: "permanent",
      state: "hover",
      pixels: {
        "w1024-dpr2-s2": {
          v138Size: "470x284",
          kitSize: "470x284",
          v138Sha256: "a4be45edb47d02daffe94a03a5ee8f61b9918cd88c5ec81168d33df94dc8a081",
          kitSha256: "1b94d8e8f37d3a67b47e83d7d6e5209c81f2c1348fd3fdb6ccf1447537afa9c0",
          changed: 1,
          maxChannelDelta: 37,
        },
      },
    },
    {
      id: "a77-pressed-w1024-dpr2-s2-glyph-edge",
      ruling: A77,
      cause: A77_CAUSE,
      removalTrigger: "permanent",
      state: "pressed",
      pixels: {
        "w1024-dpr2-s2": {
          v138Size: "470x284",
          kitSize: "470x284",
          v138Sha256: "b7ea81a6160cb74ccff2baa9572edcf577f54fc6db107ef4acdbd309db8af78c",
          kitSha256: "62b84ce3d86181e1fe263a2cc6fe6ef8819f5952e832bc4fcccd6f7ad269998b",
          changed: 1,
          maxChannelDelta: 37,
        },
      },
    },
    {
      id: "a77-focus-w1024-dpr2-s2-glyph-edge",
      ruling: A77,
      cause: A77_CAUSE,
      removalTrigger: "permanent",
      state: "focus",
      pixels: {
        "w1024-dpr2-s2": {
          v138Size: "470x284",
          kitSize: "470x284",
          v138Sha256: "38ca8ea464a568f3b7504a04372c428e338ab43871110fac2f38550fd1ad3a81",
          kitSha256: "d3d56840c785d342f6e2db2d694550b90bd07117cac10e2c2f251195c55bcb06",
          changed: 1,
          maxChannelDelta: 37,
        },
      },
    },
  ],
};
