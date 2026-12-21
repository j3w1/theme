// J3Drawer against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 23 (Overlays > Dialogs): Right side (320 px) and Left side (320 px) in #states.
import { buildA87DialogButtonEntries } from "../helpers/a87-dialog-button-guard.mjs";

const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .open-sample.drawer-stage > section.j3-drawer`;
const kit = "#parity-drawer";
const A50_PROSE_LH =
  "Analyst A15 + A25 + A50.1 + A53 + A73(1): v1.38 section.inline-dialog.j3-drawer and .dialog-content inherit line-height 1.6 from docs article.j3-prose (html:3113) while kit inherits J3Provider body line-height (18px at s1); neither holds direct text (0 changed pixels)";
const A50_CAUSE =
  "Inline drawer root and content wrapper inherit J3Provider body line-height instead of v1.38 docs article .j3-prose 1.6 line-height; neither holds direct text (0 changed pixels).";
const A29_TITLE =
  "A29: at 1.25 and 1.5 dppx v1.38 draws header::after unscaled at 1 CSS px thick (1.25 or 1.5 device px of coverage), whereas the kit scales it to 1 device pixel of coverage (A29)";
const A29_CAUSE =
  "v1.38 draws an unscaled 1 CSS px header::after title line at 1.25/1.5 DPR where the kit draws a 1-device-pixel hairline (A29).";
const A87_1_RULING =
  "A87.1 (as A86.2): v1.38 restyles child buttons in dialog context (docs-site-v1.38.html:1310 header close 0 px border and --bright color); kit uses shipped J3Button unchanged until #450 adds documented tone hooks";
const A87_1_CLOSE_CAUSE =
  "Header close uses shipped tertiary J3Button (1 px transparent border, text color) instead of v1.38 dialog-context override (0 px none border, bright color; 0 changed pixels) until #450 lands.";
const A87_2_RULING =
  "A87.2: v1.38 defect: modal content overflows its frame at high text scale (star 156, WCAG 1.4.4); kit constrains content to the frame and wraps titles without clipping, keeping close and footer buttons inside the frame and the body scrollable (verified in dialog-drawer.spec.mjs)";
const A87_2_CAUSE =
  "v1.38 drawer content overflows its 120 px stage frame at text scale 1.3 and 2 (122-152 px) while kit clamps content cleanly to 118 px and wraps titles without clipping (WCAG 1.4.4).";
const A67_A77_CLOSE_CAUSE =
  "Skia antialiasing of identical close-icon SVG glyph tips on w412-touch DPR 2 (y=39..62, x=186..209; closeGlyph rects equal).";
const A102_B_FRAME_PHASE_RULING =
  "A102(B) case (b) / A89; A29 / A87.4 (permanent): both sides draw a 1 CSS px root border (1px solid rgb(72, 43, 43)) with all 8 part rects equal (only already-ruled A50.1 line-height and A87.1 #450 close values differ; integer DPR is 0 px). On leftSide desktop DPR 1.5 s0.8/s1, v1.38's in-flow div.state-render transform snap (dx=1, dy=-0.6875 at s0.8; dx=1, dy=+0.1875 at s1 onto y=422) vs kit direct integer placement shifts sub-pixel raster phase at the y=7.5 border/content seam (row y=7 x=7..184, 178 px), combined with the A29 header::after title line (row y=66 x=31..160, 130 px; total 308 px, measured maxChannelDelta 63, byte-stable across 4 hosted runs per A54.2)";
const A102_B_FRAME_PHASE_CAUSE =
  "A102(B) case (b) / A89 fractional-DPR 1.5 raster phase of the 1 CSS px top frame border seam (row y=7 x=7..184, 178 px; equal 1 CSS px borders and equal rects, v1.38 div.state-render shift dx=1 dy=-0.6875 at s0.8 / +0.1875 at s1, integer DPR 0 px, byte-stable per A54.2) combined with unscaled v1.38 header::after title line (A29, row y=66 x=31..160, 130 px; measured maxChannelDelta 63).";

const LINE_HEIGHT_SCALES = [
  [0.8, "s0-8", "16.64px", "14.4px"],
  [1, "s1", "20.8px", "18px"],
  [1.15, "s1-15", "23.92px", "20.7px"],
  [1.3, "s1-3", "27.04px", "23.4px"],
  [2, "s2", "41.6px", "36px"],
];
const SIDES = ["top", "right", "bottom", "left"];

const A87_1_ENTRIES = buildA87DialogButtonEntries([
  ...SIDES.flatMap((side) => [
    { id: `a87-1-close-border-${side}-width`, ruling: A87_1_RULING, cause: A87_1_CLOSE_CAUSE, removalTrigger: 450, state: "*", part: "close", property: `border-${side}-width`, v138: "0px", kit: "1px" },
    { id: `a87-1-close-border-${side}-style`, ruling: A87_1_RULING, cause: A87_1_CLOSE_CAUSE, removalTrigger: 450, state: "*", part: "close", property: `border-${side}-style`, v138: "none", kit: "solid" },
    { id: `a87-1-close-border-${side}-color`, ruling: A87_1_RULING, cause: A87_1_CLOSE_CAUSE, removalTrigger: 450, state: "*", part: "close", property: `border-${side}-color`, v138: "rgb(255, 162, 167)", kit: "rgba(0, 0, 0, 0)" },
  ]),
  { id: "a87-1-close-color", ruling: A87_1_RULING, cause: A87_1_CLOSE_CAUSE, removalTrigger: 450, state: "*", part: "close", property: "color", v138: "rgb(255, 162, 167)", kit: "rgb(233, 148, 153)" },
]);

export default {
  id: "j3drawer",
  route: "/components/j3drawer/",
  v138: { hash: "j3drawer" },
  kit: {
    fixture: "/tests/browser/parity-dialog-drawer.ts",
    component: "J3Drawer",
    width: "container",
    props: {
      id: "parity-drawer",
      open: true,
      body: "320 px",
      bodyKind: "small",
      stage: "drawer-state",
    },
  },
  parts: {
    root: ":scope",
    content: ":scope > div",
    header: ":scope > div > header",
    title: ":scope > div > header > h3",
    close: ":scope > div > header > button",
    closeGlyph: ":scope > div > header > button svg",
    body: ":is(.scrolled, .j3-scroll-area-content)",
    text: ":is(.scrolled, .j3-scroll-area-content) > small",
  },
  states: {
    rightSide: {
      inventory: "Right side (320 px)",
      drive: "rest",
      v138: stateUnit(1),
      kit,
      props: {
        side: "right",
        title: "Right",
      },
    },
    leftSide: {
      inventory: "Left side (320 px)",
      drive: "rest",
      v138: stateUnit(2),
      kit,
      props: {
        side: "left",
        title: "Left",
      },
    },
  },
  allow: [
    ...["root", "content"].flatMap((part) =>
      LINE_HEIGHT_SCALES.map(([scale, slug, v138, kitVal]) => ({
        id: `a50-prose-${part}-line-height-${slug}`,
        ruling: A50_PROSE_LH,
        cause: A50_CAUSE,
        removalTrigger: "permanent",
        state: "*",
        scale,
        part,
        property: "line-height",
        v138,
        kit: kitVal,
      })),
    ),
    ...A87_1_ENTRIES,
    ...["content", "header", "body"].flatMap((part) => [
      { id: `a87-2-right-${part}-width-desktop-s1-3`, ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "rightSide", scale: 1.3, touch: false, part, property: "width", v138: 122, kit: 118 },
      { id: `a87-2-right-${part}-width-desktop-s2`, ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "rightSide", scale: 2, touch: false, part, property: "width", v138: 152, kit: 118 },
      { id: `a87-2-right-${part}-width-w412-s2`, ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "rightSide", width: 412, scale: 2, touch: false, part, property: "width", v138: 144, kit: 118 },
      { id: `a87-2-left-${part}-width-desktop-s2`, ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "leftSide", scale: 2, touch: false, part, property: "width", v138: 136, kit: 118 },
      { id: `a87-2-left-${part}-width-w412-s2`, ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "leftSide", width: 412, scale: 2, touch: false, part, property: "width", v138: 128, kit: 118 },
    ]),
    { id: "a87-2-right-title-width-desktop-s1-3", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "rightSide", scale: 1.3, touch: false, part: "title", property: "width", v138: 50, kit: 46 },
    { id: "a87-2-right-title-width-desktop-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "rightSide", scale: 2, touch: false, part: "title", property: "width", v138: 80, kit: 46 },
    { id: "a87-2-right-title-width-w412-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "rightSide", width: 412, scale: 2, touch: false, part: "title", property: "width", v138: 80, kit: 54 },
    { id: "a87-2-left-title-width-desktop-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "leftSide", scale: 2, touch: false, part: "title", property: "width", v138: 64, kit: 46 },
    { id: "a87-2-left-title-width-w412-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "leftSide", width: 412, scale: 2, touch: false, part: "title", property: "width", v138: 64, kit: 54 },
    { id: "a87-2-right-root-height-desktop-s1-3", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "rightSide", scale: 1.3, touch: false, part: "root", property: "height", v138: 97.40625, kit: 104.21875 },
    { id: "a87-2-right-content-height-desktop-s1-3", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "rightSide", scale: 1.3, touch: false, part: "content", property: "height", v138: 95.40625, kit: 102.21875 },
    { id: "a87-2-right-header-height-desktop-s1-3", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "rightSide", scale: 1.3, touch: false, part: "header", property: "height", v138: 40, kit: 46.8125 },
    { id: "a87-2-right-title-height-desktop-s1-3", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "rightSide", scale: 1.3, touch: false, part: "title", property: "height", v138: 23.40625, kit: 46.8125 },
    { id: "a87-2-right-root-height-desktop-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "rightSide", scale: 2, touch: false, part: "root", property: "height", v138: 110, kit: 178 },
    { id: "a87-2-right-content-height-desktop-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "rightSide", scale: 2, touch: false, part: "content", property: "height", v138: 108, kit: 176 },
    { id: "a87-2-right-header-height-desktop-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "rightSide", scale: 2, touch: false, part: "header", property: "height", v138: 40, kit: 108 },
    { id: "a87-2-right-title-height-desktop-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "rightSide", scale: 2, touch: false, part: "title", property: "height", v138: 36, kit: 108 },
    { id: "a87-2-right-root-height-w412-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "rightSide", width: 412, scale: 2, touch: false, part: "root", property: "height", v138: 102, kit: 134 },
    { id: "a87-2-right-content-height-w412-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "rightSide", width: 412, scale: 2, touch: false, part: "content", property: "height", v138: 100, kit: 132 },
    { id: "a87-2-right-header-height-w412-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "rightSide", width: 412, scale: 2, touch: false, part: "header", property: "height", v138: 40, kit: 72 },
    { id: "a87-2-right-title-height-w412-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "rightSide", width: 412, scale: 2, touch: false, part: "title", property: "height", v138: 36, kit: 72 },
    { id: "a87-2-left-root-height-desktop-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "leftSide", scale: 2, touch: false, part: "root", property: "height", v138: 110, kit: 142 },
    { id: "a87-2-left-content-height-desktop-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "leftSide", scale: 2, touch: false, part: "content", property: "height", v138: 108, kit: 140 },
    { id: "a87-2-left-root-height-w412-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "leftSide", width: 412, scale: 2, touch: false, part: "root", property: "height", v138: 102, kit: 134 },
    { id: "a87-2-left-content-height-w412-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "leftSide", width: 412, scale: 2, touch: false, part: "content", property: "height", v138: 100, kit: 132 },
    { id: "a87-2-left-header-height-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "leftSide", scale: 2, touch: false, part: "header", property: "height", v138: 40, kit: 72 },
    { id: "a87-2-left-title-height-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "leftSide", scale: 2, touch: false, part: "title", property: "height", v138: 36, kit: 72 },
    {
      id: "a87-2-right-side-overflow-integer-dpr-pixels",
      ruling: A87_2_RULING,
      cause: A87_2_CAUSE,
      removalTrigger: "permanent",
      state: "rightSide",
      pixels: {
        "w1024-dpr1-s1.3": { v138Size: "128x105", kitSize: "128x112", changed: 2678, v138Sha256: "58f649691d69720b98c8db63b793dfabf96b8b6169593a238a0937c64daff0e7", kitSha256: "7ee1ac54400d391a97fbf7f0d5206fdd79fb11eda88c49a13409ccd20c4b6111" },
        "w1024-dpr1-s2": { v138Size: "128x118", kitSize: "128x186", changed: 11185, v138Sha256: "8257ebbab2048009d55237e3289edfa4848739130967d8fac541b231ad228300", kitSha256: "79e5832bf59b574cbfbea4008da2eb30b69345330aa49ff297e1b784456a45fa" },
        "w1024-dpr2-s1.3": { v138Size: "256x210", kitSize: "256x224", changed: 9698, v138Sha256: "3f9c58e40d1bca6ed511dad427009adfcaf7b88b6b831b1d9b9d0d5bcb351717", kitSha256: "b2bb241011aa1a04a1e056dee010c38e36b96f3a9ee6179bea84e34fd374fbd3" },
        "w1024-dpr2-s2": { v138Size: "256x236", kitSize: "256x372", changed: 43421, v138Sha256: "ce3a1510551ee37dd1c216a207d96d94fc026f0cf5ea99105af03e0e99b5ef98", kitSha256: "e1f11b1695cdf6d7abc8c1ccfdf80ed61be1452a09e9fb7b3dab14a8b6277884" },
        "w1280-dpr1-s1.3": { v138Size: "128x105", kitSize: "128x112", changed: 2678, v138Sha256: "58f649691d69720b98c8db63b793dfabf96b8b6169593a238a0937c64daff0e7", kitSha256: "7ee1ac54400d391a97fbf7f0d5206fdd79fb11eda88c49a13409ccd20c4b6111" },
        "w1280-dpr1-s2": { v138Size: "128x118", kitSize: "128x186", changed: 11185, v138Sha256: "8257ebbab2048009d55237e3289edfa4848739130967d8fac541b231ad228300", kitSha256: "79e5832bf59b574cbfbea4008da2eb30b69345330aa49ff297e1b784456a45fa" },
        "w1280-dpr2-s1.3": { v138Size: "256x210", kitSize: "256x224", changed: 9698, v138Sha256: "3f9c58e40d1bca6ed511dad427009adfcaf7b88b6b831b1d9b9d0d5bcb351717", kitSha256: "b2bb241011aa1a04a1e056dee010c38e36b96f3a9ee6179bea84e34fd374fbd3" },
        "w1280-dpr2-s2": { v138Size: "256x236", kitSize: "256x372", changed: 43421, v138Sha256: "ce3a1510551ee37dd1c216a207d96d94fc026f0cf5ea99105af03e0e99b5ef98", kitSha256: "e1f11b1695cdf6d7abc8c1ccfdf80ed61be1452a09e9fb7b3dab14a8b6277884" },
        "w1440-dpr1-s1.3": { v138Size: "128x105", kitSize: "128x112", changed: 2678, v138Sha256: "58f649691d69720b98c8db63b793dfabf96b8b6169593a238a0937c64daff0e7", kitSha256: "7ee1ac54400d391a97fbf7f0d5206fdd79fb11eda88c49a13409ccd20c4b6111" },
        "w1440-dpr1-s2": { v138Size: "128x118", kitSize: "128x186", changed: 11185, v138Sha256: "8257ebbab2048009d55237e3289edfa4848739130967d8fac541b231ad228300", kitSha256: "79e5832bf59b574cbfbea4008da2eb30b69345330aa49ff297e1b784456a45fa" },
        "w1440-dpr2-s1.3": { v138Size: "256x210", kitSize: "256x224", changed: 9698, v138Sha256: "3f9c58e40d1bca6ed511dad427009adfcaf7b88b6b831b1d9b9d0d5bcb351717", kitSha256: "b2bb241011aa1a04a1e056dee010c38e36b96f3a9ee6179bea84e34fd374fbd3" },
        "w1440-dpr2-s2": { v138Size: "256x236", kitSize: "256x372", changed: 43421, v138Sha256: "ce3a1510551ee37dd1c216a207d96d94fc026f0cf5ea99105af03e0e99b5ef98", kitSha256: "e1f11b1695cdf6d7abc8c1ccfdf80ed61be1452a09e9fb7b3dab14a8b6277884" },
        "w412-dpr1-s2": { v138Size: "128x110", kitSize: "128x142", changed: 6573, v138Sha256: "7b19a28c128cf6bca81c3356f3335ff6c7a62c54b388f270ddc421745db40b84", kitSha256: "67e2cefce0a5242e27f0984a37bf7671bb7a5399ebefb90a05713eb2d51a477a" },
        "w412-dpr2-s2": { v138Size: "256x220", kitSize: "256x284", changed: 24968, v138Sha256: "361c992099d8a3dd39cdcde976518a8f006a06041f106bb0f1fdf93f66a52720", kitSha256: "6b8b597829ba8c3a6cd27d8d8378752766aee6089a571c80bf48de5b40c45993" },
      },
    },
    {
      id: "a87-2-a29-right-side-overflow-fractional-dpr-pixels",
      ruling: `${A87_2_RULING}; ${A29_TITLE}`,
      cause: "v1.38 drawer content overflows its 120 px frame at s1.3/s2 while kit wraps titles without clipping (A87.2), combined with unscaled v1.38 header::after title line at fractional DPR (A29).",
      removalTrigger: "permanent",
      state: "rightSide",
      pixels: {
        "w1024-dpr1.25-s1.3": { v138Size: "160x131", kitSize: "160x140", changed: 4540, v138Sha256: "e856a4cab2096cc5f41f10483dfe8e8cd6901d4fcf0f557cb6eb4221355d88b8", kitSha256: "8f738bf9b8b33377a097b5224cc638664cc852e825e30c3b0d8f95d2e780f587" },
        "w1024-dpr1.25-s2": { v138Size: "160x148", kitSize: "160x233", changed: 17899, v138Sha256: "17b5183ba8851eca571e12bf620e0826c148d7a31ec3c5570d8b48471a1fe1c7", kitSha256: "180452b75811ad4ada38c099c0678dc48b4bf863012ddd44c5196fbb8143111b" },
        "w1024-dpr1.5-s1.3": { v138Size: "192x158", kitSize: "192x168", changed: 5884, v138Sha256: "f20a4c9ae0738e1f1fbdcbc5de6f193d85278ee728903f31d1e6f544c5ac802f", kitSha256: "8a637a18ec3743d1cf7b714bc58e47a0227f5e20fb9d0f5898cc3fcbfc543660" },
        "w1024-dpr1.5-s2": { v138Size: "192x177", kitSize: "192x279", changed: 25155, v138Sha256: "3ee1c24222d72d61b0230212e245d8d8b7f4eb8fb15937c8c1354c2151868b90", kitSha256: "ee408d9b92382325f6273626183b936bfa8025b93b9a063d836ff89ec1e9f6cb" },
        "w1280-dpr1.25-s1.3": { v138Size: "160x131", kitSize: "160x140", changed: 4540, v138Sha256: "e856a4cab2096cc5f41f10483dfe8e8cd6901d4fcf0f557cb6eb4221355d88b8", kitSha256: "8f738bf9b8b33377a097b5224cc638664cc852e825e30c3b0d8f95d2e780f587" },
        "w1280-dpr1.25-s2": { v138Size: "160x148", kitSize: "160x233", changed: 17899, v138Sha256: "17b5183ba8851eca571e12bf620e0826c148d7a31ec3c5570d8b48471a1fe1c7", kitSha256: "180452b75811ad4ada38c099c0678dc48b4bf863012ddd44c5196fbb8143111b" },
        "w1280-dpr1.5-s1.3": { v138Size: "192x158", kitSize: "192x168", changed: 5884, v138Sha256: "f20a4c9ae0738e1f1fbdcbc5de6f193d85278ee728903f31d1e6f544c5ac802f", kitSha256: "8a637a18ec3743d1cf7b714bc58e47a0227f5e20fb9d0f5898cc3fcbfc543660" },
        "w1280-dpr1.5-s2": { v138Size: "192x177", kitSize: "192x279", changed: 25155, v138Sha256: "3ee1c24222d72d61b0230212e245d8d8b7f4eb8fb15937c8c1354c2151868b90", kitSha256: "ee408d9b92382325f6273626183b936bfa8025b93b9a063d836ff89ec1e9f6cb" },
        "w1440-dpr1.25-s1.3": { v138Size: "160x131", kitSize: "160x140", changed: 4540, v138Sha256: "e856a4cab2096cc5f41f10483dfe8e8cd6901d4fcf0f557cb6eb4221355d88b8", kitSha256: "8f738bf9b8b33377a097b5224cc638664cc852e825e30c3b0d8f95d2e780f587" },
        "w1440-dpr1.25-s2": { v138Size: "160x148", kitSize: "160x233", changed: 17899, v138Sha256: "17b5183ba8851eca571e12bf620e0826c148d7a31ec3c5570d8b48471a1fe1c7", kitSha256: "180452b75811ad4ada38c099c0678dc48b4bf863012ddd44c5196fbb8143111b" },
        "w1440-dpr1.5-s1.3": { v138Size: "192x158", kitSize: "192x168", changed: 5884, v138Sha256: "f20a4c9ae0738e1f1fbdcbc5de6f193d85278ee728903f31d1e6f544c5ac802f", kitSha256: "8a637a18ec3743d1cf7b714bc58e47a0227f5e20fb9d0f5898cc3fcbfc543660" },
        "w1440-dpr1.5-s2": { v138Size: "192x177", kitSize: "192x279", changed: 25155, v138Sha256: "322b13f97c31183b8b5ad5fe85278aa8b0ef147c8e42364a6a9b28c181981d7f", kitSha256: "ee408d9b92382325f6273626183b936bfa8025b93b9a063d836ff89ec1e9f6cb" },
        "w412-dpr1.25-s2": { v138Size: "160x138", kitSize: "160x178", changed: 10730, v138Sha256: "0925791f109df5703f35f63bad2a2e29a8f677cda17dcf44e5f14a35699dad40", kitSha256: "b2cf3d1a0a790a4d38c3d6e3724c54962db0ddaae7ecdb8c187ee8883ed41926" },
        "w412-dpr1.5-s2": { v138Size: "192x165", kitSize: "192x213", changed: 15007, v138Sha256: "8dabf378c5062e9fb7aa7ebbc6c64ffc144c9ef696789427942f2df5e7fddf8b", kitSha256: "ccc8f2073532be56058b5bcc54dbf092956ecba99c22db7853404e4a29544c33" },
      },
    },
    {
      id: "a87-2-left-side-overflow-integer-dpr-pixels",
      ruling: A87_2_RULING,
      cause: A87_2_CAUSE,
      removalTrigger: "permanent",
      state: "leftSide",
      pixels: {
        "w1024-dpr1-s2": { v138Size: "128x118", kitSize: "128x150", changed: 6371, v138Sha256: "04f33221361260800f8732d9a0c0ed3098135106a615234371ab7af7a599e307", kitSha256: "12ba54e90a6440d1cb96ca41ef6b47af91a1279397a1061441ef0713c33dfb2f" },
        "w1024-dpr2-s2": { v138Size: "256x236", kitSize: "256x300", changed: 24237, v138Sha256: "1ebe064b343c7c235e188856a1420305dcdc94b3ec55ce5210e77e05b2786462", kitSha256: "461258916c4563fbc9d9ca765d99f42d69899ee442b216dcc40be37705a656ad" },
        "w1280-dpr1-s2": { v138Size: "128x118", kitSize: "128x150", changed: 6371, v138Sha256: "04f33221361260800f8732d9a0c0ed3098135106a615234371ab7af7a599e307", kitSha256: "9c7ebdb3c83b17cfafd5671249969051ca9b24889834eb67d94cd571d7b0c0f5" },
        "w1280-dpr2-s2": { v138Size: "256x236", kitSize: "256x300", changed: 24237, v138Sha256: "1ebe064b343c7c235e188856a1420305dcdc94b3ec55ce5210e77e05b2786462", kitSha256: "461258916c4563fbc9d9ca765d99f42d69899ee442b216dcc40be37705a656ad" },
        "w1440-dpr1-s2": { v138Size: "128x118", kitSize: "128x150", changed: 6371, v138Sha256: "04f33221361260800f8732d9a0c0ed3098135106a615234371ab7af7a599e307", kitSha256: "12ba54e90a6440d1cb96ca41ef6b47af91a1279397a1061441ef0713c33dfb2f" },
        "w1440-dpr2-s2": { v138Size: "256x236", kitSize: "256x300", changed: 24237, v138Sha256: "1ebe064b343c7c235e188856a1420305dcdc94b3ec55ce5210e77e05b2786462", kitSha256: "461258916c4563fbc9d9ca765d99f42d69899ee442b216dcc40be37705a656ad" },
        "w412-dpr1-s2": { v138Size: "128x110", kitSize: "128x142", changed: 6039, v138Sha256: "4d557e0e50ea26226b7c77d0bb948eed061815518fd4ec44ac43602502fc7c52", kitSha256: "e71b710ba45552d536d596972eb76e20faea4259e7c16334e123cf8eacdd8e76" },
        "w412-dpr2-s2": { v138Size: "256x220", kitSize: "256x284", changed: 23137, v138Sha256: "28e60db7b291b577c1a514cdb786adab38dfce9dfd6466b23899fa832836cd91", kitSha256: "4eca5f9791a121f5ec957a7cbd6ad3823531786fd4777642eeaa753ad1e5c9c3" },
      },
    },
    {
      id: "a87-2-a29-left-side-overflow-fractional-dpr-pixels",
      ruling: `${A87_2_RULING}; ${A29_TITLE}`,
      cause: "v1.38 drawer content overflows its 120 px frame at s2 while kit wraps titles without clipping (A87.2), combined with unscaled v1.38 header::after title line at fractional DPR (A29).",
      removalTrigger: "permanent",
      state: "leftSide",
      pixels: {
        "w1024-dpr1.25-s2": { v138Size: "160x148", kitSize: "160x188", changed: 10357, v138Sha256: "1ab471d07d5a8c0d9fc955520846c8b3ed5cba311eeff0ce757416c22e33592b", kitSha256: "e29b17500475c65bd79b418d4b8e4cd1bda05aee9d5a212fbc810cd40cecb566" },
        "w1024-dpr1.5-s2": { v138Size: "192x177", kitSize: "192x225", changed: 14309, v138Sha256: "a4e67e480996d463506595114a19da6a03996170c1b36ad14d19124876e44437", kitSha256: "e684dde1e6a7ef2106a15662fe7aa44ff88e03fcbbe3d0f1968a507fc22e81b9" },
        "w1280-dpr1.25-s2": { v138Size: "160x148", kitSize: "160x188", changed: 10357, v138Sha256: "1ab471d07d5a8c0d9fc955520846c8b3ed5cba311eeff0ce757416c22e33592b", kitSha256: "e29b17500475c65bd79b418d4b8e4cd1bda05aee9d5a212fbc810cd40cecb566" },
        "w1280-dpr1.5-s2": { v138Size: "192x177", kitSize: "192x225", changed: 14309, v138Sha256: "a4e67e480996d463506595114a19da6a03996170c1b36ad14d19124876e44437", kitSha256: "e684dde1e6a7ef2106a15662fe7aa44ff88e03fcbbe3d0f1968a507fc22e81b9" },
        "w1440-dpr1.25-s2": { v138Size: "160x148", kitSize: "160x188", changed: 10357, v138Sha256: "1ab471d07d5a8c0d9fc955520846c8b3ed5cba311eeff0ce757416c22e33592b", kitSha256: "e29b17500475c65bd79b418d4b8e4cd1bda05aee9d5a212fbc810cd40cecb566" },
        "w1440-dpr1.5-s2": { v138Size: "192x177", kitSize: "192x225", changed: 14309, v138Sha256: "a4e67e480996d463506595114a19da6a03996170c1b36ad14d19124876e44437", kitSha256: "e684dde1e6a7ef2106a15662fe7aa44ff88e03fcbbe3d0f1968a507fc22e81b9" },
        "w412-dpr1.25-s2": { v138Size: "160x138", kitSize: "160x178", changed: 9885, v138Sha256: "8dc3d3c6c1e890b5d1ea179a65dbd2d202c94477ac9b8e40bd8a5c8fdd164724", kitSha256: "7c84f854ece78fc14d49c2ab4cc8ddc34376deeb72fc7f0d6caa9187e29d7e43" },
        "w412-dpr1.5-s2": { v138Size: "192x165", kitSize: "192x213", changed: 13887, v138Sha256: "7d19e8f86b81bfdb1f58616d73bdd67eee1e918b46776a4ddffd8419586f9298", kitSha256: "963675281ef43d86e6475e7b5f2e4bb9f2a9a5d9112da9f115ae71e78a414cf9" },
      },
    },
    {
      id: "a67-a77-right-side-close-glyph-w412-touch-dpr2-s0-8",
      ruling: "A67; A77; A87.3 (permanent): w412-touch-dpr2-s0.8 Skia glyph-edge antialiasing on the header close X glyph tips (y=39..62, x=186..209; 14 px, measured maxChannelDelta 13, closeGlyph rects equal)",
      cause: `${A67_A77_CLOSE_CAUSE} (w412-touch-dpr2-s0.8: measured maxChannelDelta 13).`,
      removalTrigger: "permanent",
      state: "rightSide",
      pixels: {
        "w412-touch-dpr2-s0.8": { v138Size: "256x204", kitSize: "256x204", changed: 14, v138Sha256: "c85939965215ae79548a1d11261ce80206c7c8951e8b77d43a0614146b254e4a", kitSha256: "35a188bc71372ab859000372b66356e05b5d11ba18322eb5707ae492f90e0dcb" },
      },
    },
    {
      id: "a67-a77-right-side-close-glyph-w412-touch-dpr2-s1-3",
      ruling: "A67; A77; A87.3 (permanent): w412-touch-dpr2-s1.3 Skia glyph-edge antialiasing on the header close X glyph tips (y=39..62, x=186..209; 14 px, measured maxChannelDelta 13, closeGlyph rects equal)",
      cause: `${A67_A77_CLOSE_CAUSE} (w412-touch-dpr2-s1.3: measured maxChannelDelta 13).`,
      removalTrigger: "permanent",
      state: "rightSide",
      pixels: {
        "w412-touch-dpr2-s1.3": { v138Size: "256x204", kitSize: "256x204", changed: 14, v138Sha256: "63de30d2127067788b4208f6b5ef584036a651efa11a08386937a92ac7c22b1d", kitSha256: "829d41c7f5ae65ccd97572a9ebfeb4b7616138ffa7a4e841140602207a90cb87" },
      },
    },
    {
      id: "a29-right-side-title-line-fractional-dpr-pixels",
      ruling: A29_TITLE,
      cause: A29_CAUSE,
      removalTrigger: "permanent",
      state: "rightSide",
      pixels: {
        "w1024-dpr1.25-s0.8": { v138Size: "160x128", kitSize: "160x128", changed: 117, v138Sha256: "1be9d698dd2d86024e40c04ee5dba31f8cade8635804343cabd92068b13357d5", kitSha256: "c53a9da63626093616afb61563126d3f9527b49d079b4665fe3b84d187b5965e" },
        "w1024-dpr1.25-s1": { v138Size: "160x128", kitSize: "160x128", changed: 108, v138Sha256: "27d6bb5111e503793c1e6019042c87233214038e787a399305937a15e4092aec", kitSha256: "3f3f37b8fdac99b3367be018487e8d987adc440c337795894e5c96ecf45e5f09" },
        "w1024-dpr1.25-s1.15": { v138Size: "160x128", kitSize: "160x128", changed: 108, v138Sha256: "6747fca3169c1af00a8da80fe0f4ae5b01842c1052df04b1fbc8b6d9048fd652", kitSha256: "f7b611ca61362117680905936d982d6d9497b01b413f9be80a03613881cf9f9c" },
        "w1024-dpr1.5-s0.8": { v138Size: "192x153", kitSize: "192x153", changed: 130, v138Sha256: "4b1fb4cebcf42dc231ef33fbc16bcd82817123eb5b0de4920e9a18ab94782e4e", kitSha256: "acb3246a581e2bc8affb5039172516bb566fe82b7b6f49475c41408fe800e2b3" },
        "w1024-dpr1.5-s1": { v138Size: "192x153", kitSize: "192x153", changed: 130, v138Sha256: "319558e401c6bea2855b991333c8e26ebf237f19c34470b262f7c1e1f3984c78", kitSha256: "1b14ab58fb586c4f868caea532e9722e48edf3b36925426a72f8af707a56e75a" },
        "w1024-dpr1.5-s1.15": { v138Size: "192x153", kitSize: "192x153", changed: 130, v138Sha256: "f6f9fe410123a7cc4306ed3fa40605d20102286c11748c7b8b98b1cf18d6f497", kitSha256: "be193ad636a240664a4c730b501a7af2b05a4eb2ee81d25fca495bc33fa4deee" },
        "w1280-dpr1.25-s0.8": { v138Size: "160x128", kitSize: "160x128", changed: 117, v138Sha256: "1be9d698dd2d86024e40c04ee5dba31f8cade8635804343cabd92068b13357d5", kitSha256: "c53a9da63626093616afb61563126d3f9527b49d079b4665fe3b84d187b5965e" },
        "w1280-dpr1.25-s1": { v138Size: "160x128", kitSize: "160x128", changed: 108, v138Sha256: "27d6bb5111e503793c1e6019042c87233214038e787a399305937a15e4092aec", kitSha256: "3f3f37b8fdac99b3367be018487e8d987adc440c337795894e5c96ecf45e5f09" },
        "w1280-dpr1.25-s1.15": { v138Size: "160x128", kitSize: "160x128", changed: 108, v138Sha256: "6747fca3169c1af00a8da80fe0f4ae5b01842c1052df04b1fbc8b6d9048fd652", kitSha256: "f7b611ca61362117680905936d982d6d9497b01b413f9be80a03613881cf9f9c" },
        "w1280-dpr1.5-s0.8": { v138Size: "192x153", kitSize: "192x153", changed: 130, v138Sha256: "4b1fb4cebcf42dc231ef33fbc16bcd82817123eb5b0de4920e9a18ab94782e4e", kitSha256: "acb3246a581e2bc8affb5039172516bb566fe82b7b6f49475c41408fe800e2b3" },
        "w1280-dpr1.5-s1": { v138Size: "192x153", kitSize: "192x153", changed: 130, v138Sha256: "319558e401c6bea2855b991333c8e26ebf237f19c34470b262f7c1e1f3984c78", kitSha256: "1b14ab58fb586c4f868caea532e9722e48edf3b36925426a72f8af707a56e75a" },
        "w1280-dpr1.5-s1.15": { v138Size: "192x153", kitSize: "192x153", changed: 130, v138Sha256: "d91603fb8aff1bc78fcd6cc9b924fd36cd3a53a0e59a9c7700e90013c4cf3a4e", kitSha256: "3c06762dc987ddd4b73381d49c83e68609ce509ef312569fab98257439be77aa" },
        "w1440-dpr1.25-s0.8": { v138Size: "160x128", kitSize: "160x128", changed: 117, v138Sha256: "1be9d698dd2d86024e40c04ee5dba31f8cade8635804343cabd92068b13357d5", kitSha256: "c53a9da63626093616afb61563126d3f9527b49d079b4665fe3b84d187b5965e" },
        "w1440-dpr1.25-s1": { v138Size: "160x128", kitSize: "160x128", changed: 108, v138Sha256: "27d6bb5111e503793c1e6019042c87233214038e787a399305937a15e4092aec", kitSha256: "3f3f37b8fdac99b3367be018487e8d987adc440c337795894e5c96ecf45e5f09" },
        "w1440-dpr1.25-s1.15": { v138Size: "160x128", kitSize: "160x128", changed: 108, v138Sha256: "6747fca3169c1af00a8da80fe0f4ae5b01842c1052df04b1fbc8b6d9048fd652", kitSha256: "f7b611ca61362117680905936d982d6d9497b01b413f9be80a03613881cf9f9c" },
        "w1440-dpr1.5-s0.8": { v138Size: "192x153", kitSize: "192x153", changed: 130, v138Sha256: "4b1fb4cebcf42dc231ef33fbc16bcd82817123eb5b0de4920e9a18ab94782e4e", kitSha256: "acb3246a581e2bc8affb5039172516bb566fe82b7b6f49475c41408fe800e2b3" },
        "w1440-dpr1.5-s1": { v138Size: "192x153", kitSize: "192x153", changed: 130, v138Sha256: "319558e401c6bea2855b991333c8e26ebf237f19c34470b262f7c1e1f3984c78", kitSha256: "1b14ab58fb586c4f868caea532e9722e48edf3b36925426a72f8af707a56e75a" },
        "w1440-dpr1.5-s1.15": { v138Size: "192x153", kitSize: "192x153", changed: 130, v138Sha256: "d91603fb8aff1bc78fcd6cc9b924fd36cd3a53a0e59a9c7700e90013c4cf3a4e", kitSha256: "3c06762dc987ddd4b73381d49c83e68609ce509ef312569fab98257439be77aa" },
        "w412-dpr1.25-s0.8": { v138Size: "160x128", kitSize: "160x128", changed: 127, v138Sha256: "f1999c19f314e8837505fc7cd08bfb52c301b3929778ff579f2fdf80a9abbd9a", kitSha256: "afa1c3da2ebe60351c3052577e5f492a7f88eedfe8bb2b6409ac81508a04c1fc" },
        "w412-dpr1.25-s1": { v138Size: "160x128", kitSize: "160x128", changed: 118, v138Sha256: "0f6b3fb8cd3fbc0134c30bbcbfa51b1659835a31cdbace8a5aae61e316eba4fe", kitSha256: "7998254675cbea9ad5361e0f5a34ac4d8214a23f777f93793101c21378e69ad8" },
        "w412-dpr1.25-s1.15": { v138Size: "160x128", kitSize: "160x128", changed: 118, v138Sha256: "fad01dbf07fe51c2c0b49d88b378164001cc246323074a0953b6035b04f69f4e", kitSha256: "c20a2cef2f63a79d55015ccd845e9217de62097e2c29441dc5dc0d8f2483f73c" },
        "w412-dpr1.25-s1.3": { v138Size: "160x128", kitSize: "160x128", changed: 118, v138Sha256: "4d2c5e538d11db16b5b0bf43a7eeb79890a6fa62ef296cc31afcb0900bbfec6a", kitSha256: "696dedfa9de381a4c4c66d84c07b02202dd898859be7dfafdbf2ea2ce0e6f365" },
        "w412-dpr1.5-s0.8": { v138Size: "192x153", kitSize: "192x153", changed: 142, v138Sha256: "45a1d0880f4e28c0fd9eca6da4b51bdfb11f89d0b8d75a9324bf7aaeeb09b7b6", kitSha256: "a7e185299e4b21263305dbf6a045dcf3850963dbaef4768c219b39768410de93" },
        "w412-dpr1.5-s1": { v138Size: "192x153", kitSize: "192x153", changed: 142, v138Sha256: "a57eb7066bf7cf3456180ce55781a6bbd2984255633622692f90d60b7173977c", kitSha256: "c080d68146c1d8ee3dd95c9c53c63d466c372fa1c87d25052cbf72ab1ad3d48e" },
        "w412-dpr1.5-s1.15": { v138Size: "192x153", kitSize: "192x153", changed: 142, v138Sha256: "7307c473608561de57f5cad1917686723f4e8e29a040a270a9647d25e8162924", kitSha256: "9a53a081b8494d7ea7cbfbe4c1823620f9e7ade0e87b6d3a5b58067045a13347" },
        "w412-dpr1.5-s1.3": { v138Size: "192x153", kitSize: "192x153", changed: 142, v138Sha256: "865cbdca687041e144197a68ab88db681b3c672e47184fe96ef870034ecda227", kitSha256: "c84fa16f72d156acf9bc398bc93517b7b5b7798692dba14da10f05210001233b" },
        "w412-touch-dpr1.25-s0.8": { v138Size: "160x128", kitSize: "160x128", changed: 127, v138Sha256: "745cd0d7aea056cdb4d360bf436b035630130428e455cb1823ea0aac19184f0d", kitSha256: "18bb7232b408b2d60516239be5bd582b51dbc52dbd47a8641f82670e7246b42c" },
        "w412-touch-dpr1.25-s1": { v138Size: "160x128", kitSize: "160x128", changed: 118, v138Sha256: "5e8951055e21a091285e15903cf4b712e9d0e5e398d77b1f18fe042e4d74689e", kitSha256: "25f3323ee968f522553d7a2aff873e89400573ddc76f0fd3c5c95a93d42073b0" },
        "w412-touch-dpr1.25-s1.15": { v138Size: "160x128", kitSize: "160x128", changed: 118, v138Sha256: "87782eafdc1abba679bd139171f33c2e6261d92733e01c7e70eb5c5e83b1050f", kitSha256: "8247f30a2b453d0f83f1e76ff93d8ee5b83014f16523e52e186034eca20cb941" },
        "w412-touch-dpr1.25-s1.3": { v138Size: "160x128", kitSize: "160x128", changed: 118, v138Sha256: "6d373f37ceaed41cc5536bb7fc2812ea853af5512ccb7a43896278016098939b", kitSha256: "d8bf7a6dab39a62b65aa4f56f4e99f9b6cfa0fa0b9bf53748aa33fe66bf95f3d" },
        "w412-touch-dpr1.25-s2": { v138Size: "160x188", kitSize: "160x188", changed: 118, v138Sha256: "bdde96df42b6c3e0641fc08eb5f70b7fe5666cf7013e5391c2e4741e9d7fe1e0", kitSha256: "ff8f9b8e0493787f653fe7b1ca152e6cdbba9f62d3a0d2e6749591f73e93ffac" },
        "w412-touch-dpr1.5-s0.8": { v138Size: "192x153", kitSize: "192x153", changed: 142, v138Sha256: "7d30bdee32a97f1abdb6e8fa2487524e8ad5bfbc1d67b9e154979679816a9ea5", kitSha256: "fdcb984e0b620479980768a0d0adc49623625146248d3ed1383a1b5db309e365" },
        "w412-touch-dpr1.5-s1": { v138Size: "192x153", kitSize: "192x153", changed: 142, v138Sha256: "035c70b4ae7ccb68d0a3fea7d7bfadbc55937175c0495ea633f365af3137f56b", kitSha256: "52968a7e07c4b27cf3a20cd9d79f5e670655858decea3f7dd4ef64bcec5b18ab" },
        "w412-touch-dpr1.5-s1.15": { v138Size: "192x153", kitSize: "192x153", changed: 142, v138Sha256: "bf0a2fdb32dc1133f6c84660f6e844f68a597fa1b2c4181a0470324f95ea7ae4", kitSha256: "3e5bbb08846f03e34e37295d84f7d170e1af3282e2d2a02d4063b30976ba9919" },
        "w412-touch-dpr1.5-s1.3": { v138Size: "192x153", kitSize: "192x153", changed: 142, v138Sha256: "30266d00e19932d1649562789af6619af19ceec2d2d7cb81bd519e95eb7266d5", kitSha256: "ba714181167c9a61a651456cb76a00154760ae2f138ede7a0c168a3ab7a1e179" },
        "w412-touch-dpr1.5-s2": { v138Size: "192x225", kitSize: "192x225", changed: 142, v138Sha256: "274d938a1f9f401d4ca0bcbdec4a70cafb7345718af7caceba7f83c09de3c14f", kitSha256: "24bd812cdc6ed9afeb2080f2eb18d61228603f7f214dbae5a6b00d938503eada" },
      },
    },
    {
      id: "a29-left-side-title-line-fractional-dpr-pixels",
      ruling: A29_TITLE,
      cause: A29_CAUSE,
      removalTrigger: "permanent",
      state: "leftSide",
      pixels: {
        "w1024-dpr1.25-s0.8": { v138Size: "160x128", kitSize: "160x128", changed: 108, v138Sha256: "7f9a5eff95e3d4e2674f8e992329930921645e7215a28c39244c999d324b46a6", kitSha256: "7bab56286a55e7bc67e285d06f2c17995a70b1425358b5c7da427f303181fc38" },
        "w1024-dpr1.25-s1": { v138Size: "160x128", kitSize: "160x128", changed: 108, v138Sha256: "03bf459baf2c06ce9ac994dbb63f6dd706ffe9ce977e1a91c29412ba6baf3c77", kitSha256: "b6415282c77da1b812630606198a32a5dc40f1f6af89b6f6d04ba356606bc0c2" },
        "w1024-dpr1.25-s1.15": { v138Size: "160x128", kitSize: "160x128", changed: 108, v138Sha256: "7a899a9cda3a56cf0db9ccd1b757236f4bfcb88a5405a7fe4d8c8e7869275bd2", kitSha256: "627b6c785109603c5cff4a2ab713a3d6de1e5e392e3459c91729b9086f2d574e" },
        "w1024-dpr1.25-s1.3": { v138Size: "160x131", kitSize: "160x131", changed: 108, v138Sha256: "0c54e79796d8249ef75cf0522747f3f646a1e8a39f497cf85827075ca31d77ce", kitSha256: "6caeb479d7febf05fcfb1352c40c992b2ed5ffc4ec3f42b497e34af1081b6c2a" },
        "w1024-dpr1.5-s1.15": { v138Size: "192x153", kitSize: "192x153", changed: 130, v138Sha256: "11bf17f518173112f687c902bdd0ab71ee6f4b8045691e03e64a7196ad08f751", kitSha256: "7f3e69d1a1c959e3f3187260b58ebd9a083707fa72ef30b92d96ad1683a60c24" },
        "w1024-dpr1.5-s1.3": { v138Size: "192x158", kitSize: "192x158", changed: 130, v138Sha256: "95a1b4003fa033be4404d0009544276664e4ed18f46b51ea2fb6b77f520f0e9d", kitSha256: "02028895100232ab85e2303a9c222a5da05cc6ae0f5753ee51dc7481eb46e75a" },
        "w1280-dpr1.25-s0.8": { v138Size: "160x128", kitSize: "160x128", changed: 108, v138Sha256: "7f9a5eff95e3d4e2674f8e992329930921645e7215a28c39244c999d324b46a6", kitSha256: "7bab56286a55e7bc67e285d06f2c17995a70b1425358b5c7da427f303181fc38" },
        "w1280-dpr1.25-s1": { v138Size: "160x128", kitSize: "160x128", changed: 108, v138Sha256: "03bf459baf2c06ce9ac994dbb63f6dd706ffe9ce977e1a91c29412ba6baf3c77", kitSha256: "b6415282c77da1b812630606198a32a5dc40f1f6af89b6f6d04ba356606bc0c2" },
        "w1280-dpr1.25-s1.15": { v138Size: "160x128", kitSize: "160x128", changed: 108, v138Sha256: "7a899a9cda3a56cf0db9ccd1b757236f4bfcb88a5405a7fe4d8c8e7869275bd2", kitSha256: "627b6c785109603c5cff4a2ab713a3d6de1e5e392e3459c91729b9086f2d574e" },
        "w1280-dpr1.25-s1.3": { v138Size: "160x131", kitSize: "160x131", changed: 108, v138Sha256: "0c54e79796d8249ef75cf0522747f3f646a1e8a39f497cf85827075ca31d77ce", kitSha256: "6caeb479d7febf05fcfb1352c40c992b2ed5ffc4ec3f42b497e34af1081b6c2a" },
        "w1280-dpr1.5-s1.15": { v138Size: "192x153", kitSize: "192x153", changed: 130, v138Sha256: "41c54852eac5a9f7db77d497640328ada64d8922272a203fa8bb015a9484cfaf", kitSha256: "aa5fdcad68377171a574035e2ae9e80b5a83fa772dfdac20923fb867fab8fcdf" },
        "w1280-dpr1.5-s1.3": { v138Size: "192x158", kitSize: "192x158", changed: 130, v138Sha256: "95a1b4003fa033be4404d0009544276664e4ed18f46b51ea2fb6b77f520f0e9d", kitSha256: "02028895100232ab85e2303a9c222a5da05cc6ae0f5753ee51dc7481eb46e75a" },
        "w1440-dpr1.25-s0.8": { v138Size: "160x128", kitSize: "160x128", changed: 108, v138Sha256: "7f9a5eff95e3d4e2674f8e992329930921645e7215a28c39244c999d324b46a6", kitSha256: "7bab56286a55e7bc67e285d06f2c17995a70b1425358b5c7da427f303181fc38" },
        "w1440-dpr1.25-s1": { v138Size: "160x128", kitSize: "160x128", changed: 108, v138Sha256: "03bf459baf2c06ce9ac994dbb63f6dd706ffe9ce977e1a91c29412ba6baf3c77", kitSha256: "b6415282c77da1b812630606198a32a5dc40f1f6af89b6f6d04ba356606bc0c2" },
        "w1440-dpr1.25-s1.15": { v138Size: "160x128", kitSize: "160x128", changed: 108, v138Sha256: "7a899a9cda3a56cf0db9ccd1b757236f4bfcb88a5405a7fe4d8c8e7869275bd2", kitSha256: "627b6c785109603c5cff4a2ab713a3d6de1e5e392e3459c91729b9086f2d574e" },
        "w1440-dpr1.25-s1.3": { v138Size: "160x131", kitSize: "160x131", changed: 108, v138Sha256: "0c54e79796d8249ef75cf0522747f3f646a1e8a39f497cf85827075ca31d77ce", kitSha256: "6caeb479d7febf05fcfb1352c40c992b2ed5ffc4ec3f42b497e34af1081b6c2a" },
        "w1440-dpr1.5-s1.15": { v138Size: "192x153", kitSize: "192x153", changed: 130, v138Sha256: "41c54852eac5a9f7db77d497640328ada64d8922272a203fa8bb015a9484cfaf", kitSha256: "aa5fdcad68377171a574035e2ae9e80b5a83fa772dfdac20923fb867fab8fcdf" },
        "w1440-dpr1.5-s1.3": { v138Size: "192x158", kitSize: "192x158", changed: 130, v138Sha256: "95a1b4003fa033be4404d0009544276664e4ed18f46b51ea2fb6b77f520f0e9d", kitSha256: "02028895100232ab85e2303a9c222a5da05cc6ae0f5753ee51dc7481eb46e75a" },
        "w412-dpr1.25-s0.8": { v138Size: "160x128", kitSize: "160x128", changed: 118, v138Sha256: "05f5570d1ec0913ff56ad08a24315e56275a5b6c156a14f9756095b2bcaf3a43", kitSha256: "a0eda04828fe8751a130cbe465243022085973262fcb4fb487df715907cfbdc0" },
        "w412-dpr1.25-s1": { v138Size: "160x128", kitSize: "160x128", changed: 118, v138Sha256: "fcf131d8539387fa52e516ccaddf5e4ef9c20cf59bc60ff373e65065cb17fd2e", kitSha256: "c936e4f24dc649af89fd476e38fbcfe1a4e2d6dcca4f6b87d7f61ea49671e06b" },
        "w412-dpr1.25-s1.15": { v138Size: "160x128", kitSize: "160x128", changed: 118, v138Sha256: "e829ff6520ab81a00b40615e3f6511977e37aac87c7ea1c3ac0930b5496286eb", kitSha256: "d9beae15857a69d0b9e31c445718a96228517921d4797f83b311be3ee78a709e" },
        "w412-dpr1.25-s1.3": { v138Size: "160x128", kitSize: "160x128", changed: 118, v138Sha256: "a7e2d0e14600c46b0e941426f9656ef3d11f077d19deb767e49525de04d9e9fb", kitSha256: "7907fd1ff29ff1ef2830d784306da6b0117797638b93dce29c2272e10925fc33" },
        "w412-dpr1.5-s0.8": { v138Size: "192x153", kitSize: "192x153", changed: 142, v138Sha256: "a6fa14c6fbd318cd946432e7f7d2cd03c4342726c0363705b592d4ebf3590e24", kitSha256: "323515c7907878b793ba6b9c6f9b1800340bc71ef75b70ee7519057343ccd28a" },
        "w412-dpr1.5-s1": { v138Size: "192x153", kitSize: "192x153", changed: 142, v138Sha256: "78dabc19f2d9103b474c53e5fd62ee62b7465b8deb7f2ceb827203e4e07392c3", kitSha256: "eeac026f726414bbe821f8ec4aa80c378817ebf9c69b17c16ff5d90573d82f84" },
        "w412-dpr1.5-s1.15": { v138Size: "192x153", kitSize: "192x153", changed: 142, v138Sha256: "272eb6795c2ec71096c1d561deba98d6022126cdcee450a35c1d5caae81856c9", kitSha256: "81e941e57293a5c8da80038b86d03e31b335ff6a901ad4b67cd1a54bf1c8d529" },
        "w412-dpr1.5-s1.3": { v138Size: "192x153", kitSize: "192x153", changed: 142, v138Sha256: "fb067f2314d9c26622ee99707c07f769db80f52828e0ee2785dfc9d5d0b6256e", kitSha256: "3d3f1c4dc9be2538e9d5652408ece5101e775a51a1169c830cdb44801a909173" },
        "w412-touch-dpr1.25-s0.8": { v138Size: "160x128", kitSize: "160x128", changed: 118, v138Sha256: "55d3290babeaafaf6aadcb81c419782393e70ba90f24422fc96ec649e6285d77", kitSha256: "d0c4fec21ea0ffcf7d1049f76cd8eb1b14cb7fe0c5ce48b6fa7588567a4bc838" },
        "w412-touch-dpr1.25-s1": { v138Size: "160x128", kitSize: "160x128", changed: 118, v138Sha256: "725dd7cb63c131ac354b06346e6744a526340efc3d94941ef4d681f471da918a", kitSha256: "03d9280638dd50bd0f1a805840075a585e39ae1be2cff31f733d55730328209c" },
        "w412-touch-dpr1.25-s1.15": { v138Size: "160x128", kitSize: "160x128", changed: 118, v138Sha256: "ff6906f81464481cec08161474054495ccd4bf089c5318a952b5829684f27276", kitSha256: "98d037e16f823476a876553acbc4e3beaf770589a2ee055a7ae332f30956e15b" },
        "w412-touch-dpr1.25-s1.3": { v138Size: "160x128", kitSize: "160x128", changed: 118, v138Sha256: "e811d338132b9e965407cd12f182c93eae3c43649998191a1ca6a4c9d43dc5ce", kitSha256: "7894f9c196b6c174278f953f715f8e1ad162ccf0188fff8a064ae7c45a418f31" },
        "w412-touch-dpr1.25-s2": { v138Size: "160x188", kitSize: "160x188", changed: 118, v138Sha256: "17dea1656933fbed55b27b4e3595b09e71a2f929e2361f883878b8f73a4c27c8", kitSha256: "11edd6690374c571303d0d34766fe93bec57e3bd5f103ad40afca7d5b9c7ea35" },
        "w412-touch-dpr1.5-s0.8": { v138Size: "192x153", kitSize: "192x153", changed: 142, v138Sha256: "00c9ca28bf500f991371244d7f02f09a3ef0348e40e39cfcda82bd510611ae08", kitSha256: "953454dccdf8650a430150fa7845e13aaccfbb4c716e293584c3fce61be17fb0" },
        "w412-touch-dpr1.5-s1": { v138Size: "192x153", kitSize: "192x153", changed: 142, v138Sha256: "fad14ab9f8d891b0c934aa48b6f4ad92e42f8112a3a2768c4c3066e0c5eb79c4", kitSha256: "f78c86ab4651abf5c07212cfd6f6ae0bd4d487f7d24a0cc405a052b553776836" },
        "w412-touch-dpr1.5-s1.15": { v138Size: "192x153", kitSize: "192x153", changed: 142, v138Sha256: "a93f4c1d687e5df3c8b12f62120f0f29bb3421d287399f1a298032a598fb5a83", kitSha256: "995e53e614423a1710a3c80d59081ca36f02603ecc09a3498e98df49b4fd36f6" },
        "w412-touch-dpr1.5-s1.3": { v138Size: "192x153", kitSize: "192x153", changed: 142, v138Sha256: "4f0b1796e0408713cc68606373b6432ff6c7184000e556668b73d82eee3115ec", kitSha256: "20cbdd69a30611a164a199ef26275d8423dfae37069992cee125c41170ec1ac8" },
        "w412-touch-dpr1.5-s2": { v138Size: "192x225", kitSize: "192x225", changed: 142, v138Sha256: "4f7187476992bb05d02477521c69862781778afeb38fdfc50d0d4083fc2fc5da", kitSha256: "2c69640d0f4fa6d6313b230d4d5f44efd177cb5253039d12585bb002aa916a16" },
      },
    },
    {
      id: "a102-b-a29-left-side-frame-phase-fractional-dpr-pixels",
      ruling: A102_B_FRAME_PHASE_RULING,
      cause: A102_B_FRAME_PHASE_CAUSE,
      removalTrigger: "permanent",
      state: "leftSide",
      pixels: {
        "w1024-dpr1.5-s0.8": { v138Size: "192x153", kitSize: "192x153", changed: 308, v138Sha256: "d6219025b90f2da97305889e7c030c96d84f1f375ca7be4997ab4ca8720e5196", kitSha256: "bc6f7fbb5025b5728b45b62873f147d3c00ef683926c21b6f4fef1741e451c8b" },
        "w1024-dpr1.5-s1": { v138Size: "192x153", kitSize: "192x153", changed: 308, v138Sha256: "a4f0310d787c406730afde2fbfc8c72f8844576f314dc7de9a61a5130fc28235", kitSha256: "9a7011d58e820cc6ee019390c8d750dcc17a5cd5f5506ddc762695fe3313f5f6" },
        "w1280-dpr1.5-s0.8": { v138Size: "192x153", kitSize: "192x153", changed: 308, v138Sha256: "d6219025b90f2da97305889e7c030c96d84f1f375ca7be4997ab4ca8720e5196", kitSha256: "bc6f7fbb5025b5728b45b62873f147d3c00ef683926c21b6f4fef1741e451c8b" },
        "w1280-dpr1.5-s1": { v138Size: "192x153", kitSize: "192x153", changed: 308, v138Sha256: "a4f0310d787c406730afde2fbfc8c72f8844576f314dc7de9a61a5130fc28235", kitSha256: "9a7011d58e820cc6ee019390c8d750dcc17a5cd5f5506ddc762695fe3313f5f6" },
        "w1440-dpr1.5-s0.8": { v138Size: "192x153", kitSize: "192x153", changed: 308, v138Sha256: "d6219025b90f2da97305889e7c030c96d84f1f375ca7be4997ab4ca8720e5196", kitSha256: "bc6f7fbb5025b5728b45b62873f147d3c00ef683926c21b6f4fef1741e451c8b" },
        "w1440-dpr1.5-s1": { v138Size: "192x153", kitSize: "192x153", changed: 308, v138Sha256: "a4f0310d787c406730afde2fbfc8c72f8844576f314dc7de9a61a5130fc28235", kitSha256: "9a7011d58e820cc6ee019390c8d750dcc17a5cd5f5506ddc762695fe3313f5f6" },
      },
    },
  ],
};
