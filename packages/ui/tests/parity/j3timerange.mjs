// J3TimeRange against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 46 draws Selected · 1M, Custom selected, and Disabled (38%) in the page's States card (#states).
// Delegates to J3Segmented; kit.width: "container" matches v1.38's wrapping width on narrow viewports and coarse-pointer
// horizontal scrolling inside J3ScrollArea. Hover and pressed drives on the chosen period verify D-062 (color.v5.on-hover
// and color.v5.on-press) against v1.38's wine-425 / wine-375 thumb fills.
const A59B =
  "Analyst A59(b) (A67/A77 pattern): w412-dpr2-s2 has 1 changed pixel on the top-left tip of 'Y' in 'YTD' (maxChannelDelta 5, values/rects equal, v1.38 div.state-render dy -0.109375)";
const A59B_CAUSE =
  "v1.38 div.state-render subpixel shift (dy -0.109375) at DPR 2 scale 2 causes 1 Skia glyph-edge antialiasing pixel on 'YTD' while all computed values and rects match exactly (unaffected by #354/#395).";
const unit = (n) => `#states .state-unit:nth-child(${n}) > .state-render .segments`;
const kit = "#parity-time-range";

export default {
  id: "j3timerange",
  route: "/components/j3timerange/",
  v138: { hash: "j3timerange" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3TimeRange",
    width: "container",
    props: { id: "parity-time-range", label: "Time range" },
  },
  parts: {
    root: ":scope",
    thumb: ":scope > span",
    first: ":scope > button:nth-of-type(1)",
    chosen: ':scope > button[aria-checked="true"]',
  },
  states: {
    default: {
      inventory: "Selected · 1M",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { modelValue: "1M" },
    },
    "hover-unchosen": {
      inventory: "Hover on an unchosen period (Selected · 1M specimen)",
      drive: "hover",
      target: "first",
      v138: unit(1),
      kit,
      props: { modelValue: "1M" },
    },
    "hover-chosen": {
      inventory: "Hover on the chosen period (D-062, Selected · 1M specimen)",
      drive: "hover",
      target: "chosen",
      v138: unit(1),
      kit,
      props: { modelValue: "1M" },
    },
    "pressed-chosen": {
      inventory: "Pressed on the chosen period (D-062, Selected · 1M specimen)",
      drive: "pressed",
      target: "chosen",
      v138: unit(1),
      kit,
      props: { modelValue: "1M" },
    },
    focus: {
      inventory: "Focus (Selected · 1M specimen)",
      drive: "focus",
      target: "chosen",
      v138: unit(1),
      kit,
      props: { modelValue: "1M" },
    },
    custom: {
      inventory: "Custom selected",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { modelValue: "Custom" },
    },
    disabled: {
      inventory: "Disabled (38%)",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { modelValue: "1M", disabled: true },
    },
  },
  allow: [
    {
      id: "a59b-default-w412-dpr2-s2-glyph-edge",
      ruling: A59B,
      cause: A59B_CAUSE,
      removalTrigger: "permanent",
      state: "default",
      width: 412,
      touch: false,
      dpr: 2,
      scale: 2,
      pixels: {
        "w412-dpr2-s2": {
          v138Size: "732x284",
          kitSize: "732x284",
          v138Sha256: "a24e9b254119c56210ec9056971f21c633502d728e729e136afde7077cb6cb65",
          kitSha256: "bb3cabe6fd128bdc019a3d7fae26079260665a29906b63b2d2111293b9a85452",
          changed: 1,
          maxChannelDelta: 5,
        },
      },
    },
    {
      id: "a59b-hover-unchosen-w412-dpr2-s2-glyph-edge",
      ruling: A59B,
      cause: A59B_CAUSE,
      removalTrigger: "permanent",
      state: "hover-unchosen",
      width: 412,
      touch: false,
      dpr: 2,
      scale: 2,
      pixels: {
        "w412-dpr2-s2": {
          v138Size: "732x284",
          kitSize: "732x284",
          v138Sha256: "3fe9c1c128e5462934f9c81df7d1b68756e82e5607e55700e80ef958c61c66d1",
          kitSha256: "7b4c701cef8a39acdabd81e9c966b85790deadea84a55468d4f7536054f0ff51",
          changed: 1,
          maxChannelDelta: 5,
        },
      },
    },
    {
      id: "a59b-hover-chosen-w412-dpr2-s2-glyph-edge",
      ruling: A59B,
      cause: A59B_CAUSE,
      removalTrigger: "permanent",
      state: "hover-chosen",
      width: 412,
      touch: false,
      dpr: 2,
      scale: 2,
      pixels: {
        "w412-dpr2-s2": {
          v138Size: "732x284",
          kitSize: "732x284",
          v138Sha256: "944dbb13d1c131eabd7a76132ffe8a37f6f76337366bdba1bc0beb50d785bdc9",
          kitSha256: "e6dcac376e03e5835737639d320e4f8c1e66eddfaef1bbd89bb03d96b0668ad4",
          changed: 1,
          maxChannelDelta: 5,
        },
      },
    },
    {
      id: "a59b-pressed-chosen-w412-dpr2-s2-glyph-edge",
      ruling: A59B,
      cause: A59B_CAUSE,
      removalTrigger: "permanent",
      state: "pressed-chosen",
      width: 412,
      touch: false,
      dpr: 2,
      scale: 2,
      pixels: {
        "w412-dpr2-s2": {
          v138Size: "732x284",
          kitSize: "732x284",
          v138Sha256: "a861c7c29f9397ce3925e84bb17fb9b4196ad9f3fee5deb96d6d2a4bd141294f",
          kitSha256: "f8704bd08b49b6320cf75ab83ce1d70305eac24ddd83ad01f64856553fb9ef98",
          changed: 1,
          maxChannelDelta: 5,
        },
      },
    },
    {
      id: "a59b-focus-w412-dpr2-s2-glyph-edge",
      ruling: A59B,
      cause: A59B_CAUSE,
      removalTrigger: "permanent",
      state: "focus",
      width: 412,
      touch: false,
      dpr: 2,
      scale: 2,
      pixels: {
        "w412-dpr2-s2": {
          v138Size: "732x284",
          kitSize: "732x284",
          v138Sha256: "c5c8b8e5475b74582c1ed629dab0777a29d5784b4f2663e3d43b4c8348733190",
          kitSha256: "b289268fcf4fc6c4d7807b767b663af83f7480aca027acfb3fed98d36e6bc642",
          changed: 1,
          maxChannelDelta: 5,
        },
      },
    },
    {
      id: "a59b-custom-w412-dpr2-s2-glyph-edge",
      ruling: A59B,
      cause: A59B_CAUSE,
      removalTrigger: "permanent",
      state: "custom",
      width: 412,
      touch: false,
      dpr: 2,
      scale: 2,
      pixels: {
        "w412-dpr2-s2": {
          v138Size: "732x284",
          kitSize: "732x284",
          v138Sha256: "42b9581d89b5fb13d5a07f9c8d0b0b12d026a4d24f2dffcb9830de282b2c399c",
          kitSha256: "4782bb03d9e090c3e2e76a506c220b9a4be81a30a3cf1d0914ff6a5e7cb2afba",
          changed: 1,
          maxChannelDelta: 5,
        },
      },
    },
  ],
};
