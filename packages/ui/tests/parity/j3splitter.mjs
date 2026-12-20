// J3Splitter against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 4 names "Rest handle (6 px)" and "Focused / active". The v1.38 page draws the splitter in its States
// card twice: a live specimen (ratio 45 %, limits 15 and 85, panes "Files" and "Details") and a .state-render.hold-focus
// copy. By ruling A15 the held copy is state simulation and is never compared; every state uses the live specimen and
// real input on both sides. Its card (.state-render, html:5825; .state-grid .j3-split min-width 0 and max-width 100%,
// html:5842) is page layout: the splitter stretches to its container, so kit.width "container" gives the kit holder the
// measured width of the specimen's parent content box per capture (A15). The 6 px in the inventory names no measured
// part: v1.38 draws a 10 px divider column with a 1 px line and 4 px dots, and the kit draws the same (ruling 4: the
// pixels decide), so no allowance is needed for it.
//
// Every state compares the whole splitter (frame, both panes and divider) and its divider part, with hover, focus and
// pressed driven on the divider part (P5 state.target). The crop's 4 px margin holds the divider's 1 px focus ring
// 2 px outside the divider (2 px outside the splitter's 1 px border).
const live = "#states .state-render:not(.hold-hover, .hold-focus, .hold-pressed) > .j3-split";
const kit = "#parity-splitter";

export default {
  id: "j3splitter",
  route: "/components/j3splitter/",
  v138: { hash: "j3splitter" },
  kit: {
    fixture: "/tests/browser/parity-splitter.ts",
    component: "J3Splitter",
    width: "container",
    props: {
      id: "parity-splitter",
      // The v1.38 live specimen's v-model, limits and pane texts (its aria-valuenow, aria-valuemin, aria-valuemax).
      modelValue: 45, min: 15, max: 85, first: "Files", second: "Details",
    },
  },
  parts: { root: ":scope", divider: ":scope > [role=separator]" },
  states: {
    rest: { inventory: "Rest handle (6 px)", drive: "rest", v138: live, kit },
    // v1.38 gives hover, press and drag one look: accent line 2 px wide and accent grip (html:2390-2399); hover only
    // where the screen can hover (@media (hover: hover), html:2392), as the kit does.
    hover: { inventory: "Focused / active", drive: "hover", target: "divider", v138: live, kit },
    focus: { inventory: "Focused / active", drive: "focus", target: "divider", v138: live, kit },
    active: { inventory: "Focused / active", drive: "pressed", target: "divider", v138: live, kit },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  // A26: 12 captures at DPR 1.25 scale 2 (widths 1440, 1280, 1024) have equal computed values and rects on both
  // root and divider, with maxChannelDelta 1 from Skia's 1-step ordered dither on the divider's linear-gradient.
  allow: [
    {
      ruling: "A26: equal values and rects, 1-step gradient dither on the divider at DPR 1.25 scale 2 (remove when Chromium/Skia rasterisation or a later parity fix clears the 1-step dither)",
      state: "rest",
      pixels: {
        "w1440-dpr1.25-s2": {
          v138Size: "459x88", kitSize: "459x88",
          v138Sha256: "41bf52b28d528a8c28f4d0c5a2e00c5952bcbf6773f0286df4b636e257409504",
          kitSha256: "467e46dbdf7117b7092ac72ca2d1cb09354ac9e18720f09bfb9b5d514a1b1ce4",
          changed: 123, maxChannelDelta: 1,
        },
        "w1280-dpr1.25-s2": {
          v138Size: "459x88", kitSize: "459x88",
          v138Sha256: "41bf52b28d528a8c28f4d0c5a2e00c5952bcbf6773f0286df4b636e257409504",
          kitSha256: "467e46dbdf7117b7092ac72ca2d1cb09354ac9e18720f09bfb9b5d514a1b1ce4",
          changed: 123, maxChannelDelta: 1,
        },
        "w1024-dpr1.25-s2": {
          v138Size: "446x88", kitSize: "446x88",
          v138Sha256: "d4e4d3fe632a49841e2ccf33b7a9c0a60c39574a5c5b2c7b2821059253672d8e",
          kitSha256: "b410d9c5fb6241db208e00f0bce2f70b186d18ca57dd6071078fdc82568bbafc",
          changed: 125, maxChannelDelta: 1,
        },
      },
    },
    {
      ruling: "A26: equal values and rects, 1-step gradient dither on the divider at DPR 1.25 scale 2 (remove when Chromium/Skia rasterisation or a later parity fix clears the 1-step dither)",
      state: "hover",
      pixels: {
        "w1440-dpr1.25-s2": {
          v138Size: "459x88", kitSize: "459x88",
          v138Sha256: "d4e464081f950b9b905d9f0b01c7311da4b744e3ae714c320e06c2230d470436",
          kitSha256: "e933b6a9ae7cfe553c643ba07647711e7f5c4af33c54fe8aae94d2b7074f96ed",
          changed: 127, maxChannelDelta: 1,
        },
        "w1280-dpr1.25-s2": {
          v138Size: "459x88", kitSize: "459x88",
          v138Sha256: "d4e464081f950b9b905d9f0b01c7311da4b744e3ae714c320e06c2230d470436",
          kitSha256: "e933b6a9ae7cfe553c643ba07647711e7f5c4af33c54fe8aae94d2b7074f96ed",
          changed: 127, maxChannelDelta: 1,
        },
        "w1024-dpr1.25-s2": {
          v138Size: "446x88", kitSize: "446x88",
          v138Sha256: "86f5c81153952a191fd7568ca2eefe64211f52b07bf96899f896116adc1c26ca",
          kitSha256: "9cbb482c38893517b233a2ee087c9bca4a496ef3e2a3815588f55b13f2237f1b",
          changed: 66, maxChannelDelta: 1,
        },
      },
    },
    {
      ruling: "A26: equal values and rects, 1-step gradient dither on the divider at DPR 1.25 scale 2 (remove when Chromium/Skia rasterisation or a later parity fix clears the 1-step dither)",
      state: "focus",
      pixels: {
        "w1440-dpr1.25-s2": {
          v138Size: "459x88", kitSize: "459x88",
          v138Sha256: "d314297ceabf16628c295ee97a38800e1ae63b4ca2b774dfbb169112bd69c43a",
          kitSha256: "c5598096adbe50dd21d3602368a1253112936389b6cd515320150c61d3b449bd",
          changed: 123, maxChannelDelta: 1,
        },
        "w1280-dpr1.25-s2": {
          v138Size: "459x88", kitSize: "459x88",
          v138Sha256: "d314297ceabf16628c295ee97a38800e1ae63b4ca2b774dfbb169112bd69c43a",
          kitSha256: "c5598096adbe50dd21d3602368a1253112936389b6cd515320150c61d3b449bd",
          changed: 123, maxChannelDelta: 1,
        },
        "w1024-dpr1.25-s2": {
          v138Size: "446x88", kitSize: "446x88",
          v138Sha256: "762f4b68c0a955f9a0906b89fe3bb9b5d1db16559b9288a23afeb029d48a492f",
          kitSha256: "de0d7ad6574d02807f1d42e13804307249f9efa14b4e5bbe423cca5da621cedb",
          changed: 125, maxChannelDelta: 1,
        },
      },
    },
    {
      ruling: "A26: equal values and rects, 1-step gradient dither on the divider at DPR 1.25 scale 2 (remove when Chromium/Skia rasterisation or a later parity fix clears the 1-step dither)",
      state: "active",
      pixels: {
        "w1440-dpr1.25-s2": {
          v138Size: "459x88", kitSize: "459x88",
          v138Sha256: "d4e464081f950b9b905d9f0b01c7311da4b744e3ae714c320e06c2230d470436",
          kitSha256: "e933b6a9ae7cfe553c643ba07647711e7f5c4af33c54fe8aae94d2b7074f96ed",
          changed: 127, maxChannelDelta: 1,
        },
        "w1280-dpr1.25-s2": {
          v138Size: "459x88", kitSize: "459x88",
          v138Sha256: "d4e464081f950b9b905d9f0b01c7311da4b744e3ae714c320e06c2230d470436",
          kitSha256: "e933b6a9ae7cfe553c643ba07647711e7f5c4af33c54fe8aae94d2b7074f96ed",
          changed: 127, maxChannelDelta: 1,
        },
        "w1024-dpr1.25-s2": {
          v138Size: "446x88", kitSize: "446x88",
          v138Sha256: "86f5c81153952a191fd7568ca2eefe64211f52b07bf96899f896116adc1c26ca",
          kitSha256: "9cbb482c38893517b233a2ee087c9bca4a496ef3e2a3815588f55b13f2237f1b",
          changed: 66, maxChannelDelta: 1,
        },
      },
    },
  ],
};
