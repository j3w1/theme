// J3Range against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 23 draws Default, Focus (held copy) and Disabled (38%) in the States card: "Preview volume", 0 to 100
// at 40. Ruling A15: held copies (.hold-focus) are never compared, so Focus is driven by real Tab onto the Default
// specimen's slider handle. A73.3: kit.width "container" mirrors the parent cell so narrow widths and scale 2 wrap
// identically; per-state props and the id hook stay within the declared contract (#267).
const A26_2_RULING =
  "A26.2 (lead guidance, run 50671858665): w412-touch-dpr1-s0.8 default has 30 changed pixels (0.33% of 280x32) at x 156..165, y 9..22 on the circular thumb edge (x=175.1875, maxChannelDelta=2, values and rects identical); exact per-capture pin";
const A26_2_CAUSE =
  "A26.2: Skia circular border-radius:50% thumb edge antialiasing (maxChannelDelta=2) at fractional X (175.1875) on integer DPR 1";
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-range`;
const kit = '[data-j3-cmp="J3Range"]:has(#parity-range)';

export default {
  id: "j3range",
  route: "/components/j3range/",
  v138: { hash: "j3range" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Range",
    props: { id: "parity-range", modelValue: 40 },
    copy: { label: { part: "label", text: true } },
    width: "container",
  },
  parts: {
    root: ":scope",
    label: ":scope > span:first-child",
    track: ":scope > div",
    fill: ":scope > div > i",
    thumb: ":scope > div > button",
    output: ":scope > output",
  },
  states: {
    default: { inventory: "Default", drive: "rest", v138: unit(1), kit },
    focus: { inventory: "Focus", drive: "focus", target: "thumb", v138: unit(1), kit },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(3), kit, props: { disabled: true } },
  },
  allow: [
    {
      id: "a26-2-default-w412-touch-dpr1-s0-8-thumb-edge",
      ruling: A26_2_RULING,
      cause: A26_2_CAUSE,
      removalTrigger: "permanent",
      state: "default",
      pixels: {
        "w412-touch-dpr1-s0.8": {
          v138Size: "280x32",
          kitSize: "280x32",
          v138Sha256: "4e593ea9888200dc00433070648991a4ead04b6a43df3e78b13266dd047f206e",
          kitSha256: "190811fba692ee64a0538c41b7f8b5115e8c99741c4dc9d4f6fc21c68a53cdd3",
          changed: 30,
          maxChannelDelta: 2,
        },
      },
    },
  ],
};
