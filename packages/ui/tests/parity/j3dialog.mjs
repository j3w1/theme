// J3Dialog against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 21 (Overlays > Dialogs): Standard (400 px) and Submitting (busy) in #states.

const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .open-sample > section.inline-dialog`;
const kit = "#parity-dialog";
const A50_PROSE_LH =
  "Analyst A15 + A25 + A50.1 + A53 + A73(1) + D-061: v1.38 section.inline-dialog and .dialog-content inherit line-height 1.6 from docs article.j3-prose (html:3113) while kit inherits J3Provider D-061 body line-height calc(1.384615rem * 0.8125) (18px at s1, 23.4px at s1.3); neither holds direct text (0 changed pixels)";
const A50_CAUSE =
  "Inline dialog root and content wrapper inherit J3Provider body line-height instead of v1.38 docs article .j3-prose 1.6 line-height; neither holds direct text (0 changed pixels).";
const A29_TITLE =
  "A29: at 1.25 and 1.5 dppx v1.38 draws header::after unscaled at 1 CSS px thick (1.25 or 1.5 device px of coverage), whereas the kit scales it to 1 device pixel of coverage (A29)";
const A29_CAUSE =
  "v1.38 draws an unscaled 1 CSS px header::after title line at 1.25/1.5 DPR where the kit draws a 1-device-pixel hairline (A29).";
const A87_2_RULING =
  "A87.2: v1.38 defect: modal content overflows its frame at high text scale (star 156, WCAG 1.4.4); kit constrains content to the frame and wraps titles without clipping, keeping close and footer buttons inside the frame and the body scrollable (verified in dialog-drawer.spec.mjs)";
const A87_2_CAUSE =
  "v1.38 modal content overflows its 300 px frame at text scale 2 (360 px desktop / 352 px at 412 px) while kit clamps content cleanly to 298 px and wraps the title without clipping (72 px header/title height, +32 px frame height; WCAG 1.4.4).";
const A67_A77_CLOSE_CAUSE =
  "Skia antialiasing of identical close-icon SVG glyph tips at DPR 2 (y=39..62, x=530..553; closeGlyph rects equal).";
const A32_5_SPINNER_CAUSE =
  "Skia round-mark antialiasing of identical 12 px circular busy spinner arc at DPR 2 (y=205..240, x=497..540; busyArc rects equal).";

const LINE_HEIGHT_SCALES = [
  [0.8, "s0-8", "16.64px", "14.4px"],
  [1, "s1", "20.8px", "18px"],
  [1.15, "s1-15", "23.92px", "20.7px"],
  [1.3, "s1-3", "27.04px", "23.4px"],
  [2, "s2", "41.6px", "36px"],
];

export default {
  id: "j3dialog",
  route: "/components/j3dialog/",
  v138: { hash: "j3dialog" },
  kit: {
    fixture: "/tests/browser/parity-dialog-drawer.ts",
    component: "J3Dialog",
    width: "container",
    props: {
      id: "parity-dialog",
      open: true,
      stage: "dialog-state",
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
    footer: ":scope > div > footer",
    cancel: ":scope > div > footer > button:first-child",
    confirm: ":scope > div > footer > button:last-child",
    busyArc: ":scope > div > footer > button:last-child > svg, :scope > div > footer > button:last-child:not(:has(> svg))",
  },
  states: {
    standard: {
      inventory: "Standard (400 px)",
      drive: "rest",
      v138: stateUnit(1),
      kit,
      props: {
        title: "Save draft?",
        body: "Review the draft before saving.",
        cancelLabel: "Cancel",
        confirmLabel: "Save",
        confirmBusy: false,
      },
    },
    submitting: {
      inventory: "Submitting (busy)",
      drive: "rest",
      v138: stateUnit(2),
      kit,
      props: {
        title: "Publishing release",
        body: "Uploading j3w1-ui-5.0.0.tgz.",
        cancelLabel: "Cancel",
        confirmLabel: "Publish",
        confirmBusy: true,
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
    ...["header", "body", "footer"].flatMap((part) => [
      { id: `a87-2-submitting-${part}-width-desktop-s2`, ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", scale: 2, touch: false, part, property: "width", v138: 360, kit: 298 },
      { id: `a87-2-submitting-${part}-width-w412-s2`, ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", width: 412, scale: 2, touch: false, part, property: "width", v138: 352, kit: 298 },
    ]),
    { id: "a87-2-submitting-title-width-desktop-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", scale: 2, touch: false, part: "title", property: "width", v138: 288, kit: 226 },
    { id: "a87-2-submitting-title-width-w412-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", width: 412, scale: 2, touch: false, part: "title", property: "width", v138: 288, kit: 234 },
    { id: "a87-2-submitting-root-height-desktop-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", scale: 2, touch: false, part: "root", property: "height", v138: 186, kit: 218 },
    { id: "a87-2-submitting-content-height-desktop-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", scale: 2, touch: false, part: "content", property: "height", v138: 184, kit: 216 },
    { id: "a87-2-submitting-root-height-w412-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", width: 412, scale: 2, touch: false, part: "root", property: "height", v138: 178, kit: 210 },
    { id: "a87-2-submitting-content-height-w412-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", width: 412, scale: 2, touch: false, part: "content", property: "height", v138: 176, kit: 208 },
    { id: "a87-2-submitting-header-height-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", scale: 2, touch: false, part: "header", property: "height", v138: 40, kit: 72 },
    { id: "a87-2-submitting-title-height-s2", ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent", state: "submitting", scale: 2, touch: false, part: "title", property: "height", v138: 36, kit: 72 },
    {
      id: "a87-2-submitting-overflow-integer-dpr-pixels",
      ruling: A87_2_RULING,
      cause: A87_2_CAUSE,
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w1024-dpr1-s2": { v138Size: "308x194", kitSize: "308x226", changed: 21456, v138Sha256: "5133761f22eb72afd35b75759a7e370578f04ee22b683efaafc6d3ad9eb7166c", kitSha256: "eb33d84a169b3ebcb78070f9092af16dd5cca03208cb48cff8868efed292e199" },
        "w1024-dpr2-s2": { v138Size: "616x388", kitSize: "616x452", changed: 79208, v138Sha256: "a0bf4dff431d7ed0cbc0bddd8ec26623f6d7c9a263e0c7e95935711f35073aa4", kitSha256: "9c87350c79a66909ecb89d58ebb52bce7e0ee8d783ca7ff2ae9b9c0523ebc44d" },
        "w1280-dpr1-s2": { v138Size: "308x194", kitSize: "308x226", changed: 21456, v138Sha256: "5133761f22eb72afd35b75759a7e370578f04ee22b683efaafc6d3ad9eb7166c", kitSha256: "eb33d84a169b3ebcb78070f9092af16dd5cca03208cb48cff8868efed292e199" },
        "w1280-dpr2-s2": { v138Size: "616x388", kitSize: "616x452", changed: 79208, v138Sha256: "a0bf4dff431d7ed0cbc0bddd8ec26623f6d7c9a263e0c7e95935711f35073aa4", kitSha256: "9c87350c79a66909ecb89d58ebb52bce7e0ee8d783ca7ff2ae9b9c0523ebc44d" },
        "w1440-dpr1-s2": { v138Size: "308x194", kitSize: "308x226", changed: 21456, v138Sha256: "5133761f22eb72afd35b75759a7e370578f04ee22b683efaafc6d3ad9eb7166c", kitSha256: "eb33d84a169b3ebcb78070f9092af16dd5cca03208cb48cff8868efed292e199" },
        "w1440-dpr2-s2": { v138Size: "616x388", kitSize: "616x452", changed: 79208, v138Sha256: "a0bf4dff431d7ed0cbc0bddd8ec26623f6d7c9a263e0c7e95935711f35073aa4", kitSha256: "9c87350c79a66909ecb89d58ebb52bce7e0ee8d783ca7ff2ae9b9c0523ebc44d" },
        "w412-dpr1-s2": { v138Size: "308x186", kitSize: "308x218", changed: 21513, v138Sha256: "297c2bf0434e59899c00b1cf393e528f0f4073c70673fb18cb7772c5b39d54ea", kitSha256: "59d5d2ef6c03a780af9e17f308b4ed9cb3c367d84d1db86af1aa16e8b8bb710b" },
        "w412-dpr2-s2": { v138Size: "616x372", kitSize: "616x436", changed: 79748, v138Sha256: "db4b1d941feee16c5e060f59a4b73d26900a566765626a2d20f6eea1c38a58c8", kitSha256: "8a64b0ecd034e1f8f8dbddb3d1b55b8c051f630e363c8474c53c61368f6c2466" },
      },
    },
    {
      id: "a87-2-a29-submitting-overflow-fractional-dpr-pixels",
      ruling: `${A87_2_RULING}; ${A29_TITLE}`,
      cause: "v1.38 modal content overflows its 300 px frame at scale 2 while kit wraps the title without clipping (A87.2), combined with unscaled v1.38 header::after title line at fractional DPR (A29).",
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w1024-dpr1.25-s2": { v138Size: "385x243", kitSize: "385x283", changed: 34075, v138Sha256: "06df95912fea4efb51520008c5c6bef084daaeb9f389a3d8a348ba7174a300f7", kitSha256: "b4d4b417795fb91980f199ddc4c34075f044b8c604d4053107b57d37454ebbed" },
        "w1024-dpr1.5-s2": { v138Size: "462x291", kitSize: "462x339", changed: 47000, v138Sha256: "481cb3b2db1d6c69297212dc7e8c170ac101501ae39c92f009e35b4c5a91fde9", kitSha256: "2c9889bbc6d086990128eeb6392ef55de17c20c39e4aed9b1f0aa0bf5fc06113" },
        "w1280-dpr1.25-s2": { v138Size: "385x243", kitSize: "385x283", changed: 34075, v138Sha256: "06df95912fea4efb51520008c5c6bef084daaeb9f389a3d8a348ba7174a300f7", kitSha256: "b4d4b417795fb91980f199ddc4c34075f044b8c604d4053107b57d37454ebbed" },
        "w1280-dpr1.5-s2": { v138Size: "462x291", kitSize: "462x339", changed: 47000, v138Sha256: "481cb3b2db1d6c69297212dc7e8c170ac101501ae39c92f009e35b4c5a91fde9", kitSha256: "c3b697abddd4282b0050d1b54898d2ab1909e3c34b97e2efe3a0545f3b8125bf" },
        "w1440-dpr1.25-s2": { v138Size: "385x243", kitSize: "385x283", changed: 34075, v138Sha256: "06df95912fea4efb51520008c5c6bef084daaeb9f389a3d8a348ba7174a300f7", kitSha256: "b4d4b417795fb91980f199ddc4c34075f044b8c604d4053107b57d37454ebbed" },
        "w1440-dpr1.5-s2": { v138Size: "462x291", kitSize: "462x339", changed: 47000, v138Sha256: "481cb3b2db1d6c69297212dc7e8c170ac101501ae39c92f009e35b4c5a91fde9", kitSha256: "c3b697abddd4282b0050d1b54898d2ab1909e3c34b97e2efe3a0545f3b8125bf" },
        "w412-dpr1.25-s2": { v138Size: "385x233", kitSize: "385x273", changed: 34179, v138Sha256: "cfff79cb365aa87a302ab05c2e7c2d256603cb0ca049ddbbe061a4fd3344243b", kitSha256: "03dc372e4970037308284c09c46f6ac8c148e21d9406d6f494ee80bd503183b9" },
        "w412-dpr1.5-s2": { v138Size: "462x279", kitSize: "462x327", changed: 47515, v138Sha256: "1a25a1810a7eccb7fdd1638d592ea9db5309caf4bf0aaee6e0170e0f7b1086cd", kitSha256: "b13b8c5a062e2c45a55817d9e6140b5991c5d33f9f2cd34fdf578249eba3e794" },
      },
    },
    {
      id: "a67-a77-submitting-close-glyph-w1024-dpr2-s1-15",
      ruling: "A67; A77; A87.3 (permanent): w1024-dpr2-s1.15 Skia glyph-edge antialiasing on the header close X glyph tips (y=39..62, x=530..553; 51 px, measured maxChannelDelta 14, closeGlyph rects equal)",
      cause: `${A67_A77_CLOSE_CAUSE} (w1024-dpr2-s1.15: measured maxChannelDelta 14).`,
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w1024-dpr2-s1.15": { v138Size: "616x284", kitSize: "616x284", changed: 51, v138Sha256: "b0c367324c9cca6f061b75b1d725a5a53c917ab8ea6cfba110ed119491395fd2", kitSha256: "2416ed966aa0e8f5468d09b4ae66f39e625f4f59e3e7b0d96e6e1f2a4b6dc21e" },
      },
    },
    {
      id: "a67-a77-submitting-close-glyph-w1280-dpr2-s1-15",
      ruling: "A67; A77; A87.3 (permanent): w1280-dpr2-s1.15 Skia glyph-edge antialiasing on the header close X glyph tips (y=39..62, x=530..553; 14 px, measured maxChannelDelta 13, closeGlyph rects equal)",
      cause: `${A67_A77_CLOSE_CAUSE} (w1280-dpr2-s1.15: measured maxChannelDelta 13).`,
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w1280-dpr2-s1.15": { v138Size: "616x284", kitSize: "616x284", changed: 14, v138Sha256: "733b2f9cb7682e31b110d21fa8aba36a77cee987ee9f0fd815600bfa923368c0", kitSha256: "2416ed966aa0e8f5468d09b4ae66f39e625f4f59e3e7b0d96e6e1f2a4b6dc21e" },
      },
    },
    {
      id: "a67-a77-submitting-close-glyph-w1440-dpr2-s1-15",
      ruling: "A67; A77; A87.3 (permanent): w1440-dpr2-s1.15 Skia glyph-edge antialiasing on the header close X glyph tips (y=39..62, x=530..553; 14 px, measured maxChannelDelta 13, closeGlyph rects equal)",
      cause: `${A67_A77_CLOSE_CAUSE} (w1440-dpr2-s1.15: measured maxChannelDelta 13).`,
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w1440-dpr2-s1.15": { v138Size: "616x284", kitSize: "616x284", changed: 14, v138Sha256: "733b2f9cb7682e31b110d21fa8aba36a77cee987ee9f0fd815600bfa923368c0", kitSha256: "2416ed966aa0e8f5468d09b4ae66f39e625f4f59e3e7b0d96e6e1f2a4b6dc21e" },
      },
    },
    {
      id: "a32-5-submitting-spinner-arc-w1024-dpr2-s1",
      ruling: "A32.5; A87.3 (permanent): w1024-dpr2-s1 round-mark antialiasing on the Submitting busy spinner arc (y=205..240, x=497..540; 44 px, measured maxChannelDelta 35, busyArc rects equal)",
      cause: `${A32_5_SPINNER_CAUSE} (w1024-dpr2-s1: measured maxChannelDelta 35).`,
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w1024-dpr2-s1": { v138Size: "616x280", kitSize: "616x280", changed: 44, v138Sha256: "0ebf1c09b5feb78bdbf9f33c06ec67c1870a597d8f24b0a90c3765e5a66b133c", kitSha256: "86332af6e407a1b3f3e0d96cb97922297eeba00d9e7f9f6509a17b442d8f89d1" },
      },
    },
    {
      id: "a32-5-submitting-spinner-arc-w412-dpr2-s0-8",
      ruling: "A32.5; A87.3 (permanent): w412-dpr2-s0.8 round-mark antialiasing on the Submitting busy spinner arc (y=205..240, x=497..540; 59 px, measured maxChannelDelta 35, busyArc rects equal)",
      cause: `${A32_5_SPINNER_CAUSE} (w412-dpr2-s0.8: measured maxChannelDelta 35).`,
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w412-dpr2-s0.8": { v138Size: "616x256", kitSize: "616x256", changed: 59, v138Sha256: "4db5442c78f2b64f4f2137b5adbd8352d2203cbe9c69922aa2342a6a25f9dd03", kitSha256: "2108e8edccc514cb5ec04787399f31ec461f9658083068802d04221cd6a6f01c" },
      },
    },
    {
      id: "a32-5-submitting-spinner-arc-w412-touch-dpr2-s0-8",
      ruling: "A32.5; A87.3 (permanent): w412-touch-dpr2-s0.8 round-mark antialiasing on the Submitting busy spinner arc (y=205..240, x=497..540; 43 px, measured maxChannelDelta 32, busyArc rects equal)",
      cause: `${A32_5_SPINNER_CAUSE} (w412-touch-dpr2-s0.8: measured maxChannelDelta 32).`,
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w412-touch-dpr2-s0.8": { v138Size: "616x256", kitSize: "616x256", changed: 43, v138Sha256: "ba451aff9ad4d7bd2251ee9e7bf01cf522bccda4fe607aa09d25222dbcfa8912", kitSha256: "5e07182d4be5b3d1307c49ec93fe3877e5316e5e79f5687eb17fc79547871e88" },
      },
    },
    {
      id: "a32-5-submitting-spinner-arc-w412-touch-dpr2-s1-15",
      ruling: "A32.5; A87.3 (permanent): w412-touch-dpr2-s1.15 round-mark antialiasing on the Submitting busy spinner arc (y=205..240, x=497..540; 44 px, measured maxChannelDelta 31, busyArc rects equal)",
      cause: `${A32_5_SPINNER_CAUSE} (w412-touch-dpr2-s1.15: measured maxChannelDelta 31).`,
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w412-touch-dpr2-s1.15": { v138Size: "616x268", kitSize: "616x268", changed: 44, v138Sha256: "6d1432573f2ad08e6b8a7cca2360b2431ce99fc3b95d3ae4be1510371d7f378c", kitSha256: "75b3ed859e43df9e7fb6586ba6ade91b75f788eb777952380375cde758a5d1c4" },
      },
    },
    {
      id: "a178-submitting-cancel-border-and-arc-w412-dpr2-s1",
      ruling: "A178; A87.3; A32.5 (permanent): submitting w412-dpr2-s1 (252 + 48 = 300 px, 0 unassigned; disabled Cancel top border: 252 px (x=312..431, y=191..195), own maxChannelDelta 1; busy spinner arc: 48 px (x=507..524, y=204..225), maxChannelDelta 35; values and rects equal; byte-stable over 3 hosted runs)",
      cause: "A178: top-edge raster of the disabled Cancel at DPR 2; values and rects equal; cause not established (252 px). Skia round-mark antialiasing of the identical 12 px circular busy spinner arc at DPR 2; busyArc rects equal (48 px).",
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w412-dpr2-s1": { v138Size: "616x264", kitSize: "616x264", changed: 300, v138Sha256: "819bf403dbf8a7cfce6548fafe75f42d54a16536b5ecf0397c49a40cc1b876d4", kitSha256: "f47b5460bc08305bcb5468e7c6cbf1a2c1152cb3b03c5c5e239532f711a3657e" },
      },
    },
    {
      id: "a178-submitting-cancel-border-and-arc-w412-touch-dpr2-s1",
      ruling: "A178; A87.3; A32.5 (permanent): submitting w412-touch-dpr2-s1 (252 + 27 = 279 px, 0 unassigned; disabled Cancel top border: 252 px (x=320..439, y=191..195), own maxChannelDelta 1; busy spinner arc: 27 px (x=515..533, y=219..225), maxChannelDelta 36; values and rects equal; byte-stable over 3 hosted runs)",
      cause: "A178: top-edge raster of the disabled Cancel at DPR 2; values and rects equal; cause not established (252 px). Skia round-mark antialiasing of the identical 12 px circular busy spinner arc at DPR 2; busyArc rects equal (27 px).",
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w412-touch-dpr2-s1": { v138Size: "616x264", kitSize: "616x264", changed: 279, v138Sha256: "2464735f07ce04a829cb94e8d2943c43f4f7f5635ec83a8a34f44ef3906289a7", kitSha256: "001d35184314a2fb0aef10d181b22cc238d9b47c74f2906106db4b01ab1b3236" },
      },
    },
    {
      id: "a29-submitting-title-line-fractional-dpr-pixels",
      ruling: A29_TITLE,
      cause: A29_CAUSE,
      removalTrigger: "permanent",
      state: "submitting",
      pixels: {
        "w1024-dpr1.25-s0.8": { v138Size: "385x170", kitSize: "385x170", changed: 333, v138Sha256: "cd9bf7ea0a5440b8c52e272a76d9f1cbd463cb93156c355a96ec6706e94268c4", kitSha256: "b95bbf566ad646e9c497cf975c4835c5ff11a2dc6a87f0d520565fcd8ef19624" },
        "w1024-dpr1.25-s1": { v138Size: "385x175", kitSize: "385x175", changed: 333, v138Sha256: "66cf3e2f3dd01f3f1b7a25b491aee4452f7bf2c8301ac903fc58a47f16b60946", kitSha256: "47419127a0b3d5f4c39919ae87cba808099d04df035fa771bddabf2d1019bc78" },
        "w1024-dpr1.25-s1.15": { v138Size: "385x178", kitSize: "385x178", changed: 333, v138Sha256: "2d1020e215c2884e58eafbc2c0193233164b4594cefafc3bcbf63bddfee8a333", kitSha256: "f55b008ae0102e1f7084070214319be7f3fcf0eed510d6c0a36c2421abbd436f" },
        "w1024-dpr1.25-s1.3": { v138Size: "385x181", kitSize: "385x181", changed: 333, v138Sha256: "86635c591aba60379c838f48eb01a931cf39652957c9c8c7651b3763182a7a85", kitSha256: "7004fc3c38f20db9bf93413fa386cfabee3c01f870aa0e9b1e120d14c3c2b27e" },
        "w1024-dpr1.5-s0.8": { v138Size: "462x204", kitSize: "462x204", changed: 400, v138Sha256: "81cf51789c1e3b8d4a66b20b524574ad89f5956fcf7965ef47fc8ed99fad5eaa", kitSha256: "08d2c1dcd26dd7410bf7b652c511bb6ac2c30d607724e0d61f377f03d6739c6c" },
        "w1024-dpr1.5-s1.15": { v138Size: "462x213", kitSize: "462x213", changed: 400, v138Sha256: "f4e936eea04c6cb3631a1e8d09f7ca4694ca4e123f0800fda25723a8627316d0", kitSha256: "26db03f0fedcd1b5d02673f1d26fa581fc5dcd71bff7c96a8e918bfc6f3f5bc1" },
        "w1280-dpr1.25-s0.8": { v138Size: "385x170", kitSize: "385x170", changed: 333, v138Sha256: "72fc530e8e690f689726b9aabd240cc3894787c4091f7f7908a07fe6331d59aa", kitSha256: "9d98eb52ca09a3f8faea7aceee013b201730296fcc1103bba5e81874a66b46db" },
        "w1280-dpr1.25-s1": { v138Size: "385x175", kitSize: "385x175", changed: 333, v138Sha256: "66cf3e2f3dd01f3f1b7a25b491aee4452f7bf2c8301ac903fc58a47f16b60946", kitSha256: "47419127a0b3d5f4c39919ae87cba808099d04df035fa771bddabf2d1019bc78" },
        "w1280-dpr1.25-s1.15": { v138Size: "385x178", kitSize: "385x178", changed: 333, v138Sha256: "2d1020e215c2884e58eafbc2c0193233164b4594cefafc3bcbf63bddfee8a333", kitSha256: "f55b008ae0102e1f7084070214319be7f3fcf0eed510d6c0a36c2421abbd436f" },
        "w1280-dpr1.25-s1.3": { v138Size: "385x181", kitSize: "385x181", changed: 333, v138Sha256: "86635c591aba60379c838f48eb01a931cf39652957c9c8c7651b3763182a7a85", kitSha256: "7004fc3c38f20db9bf93413fa386cfabee3c01f870aa0e9b1e120d14c3c2b27e" },
        "w1280-dpr1.5-s0.8": { v138Size: "462x204", kitSize: "462x204", changed: 400, v138Sha256: "6ba776892cb135571dce719d5e4cf34cb0bf3c82b03b7988d5b67df999e54105", kitSha256: "2551991538d83d337455bdd86d7bd6b78962febb0b2e4a04445036ea5b71d93b" },
        "w1280-dpr1.5-s1.15": { v138Size: "462x213", kitSize: "462x213", changed: 400, v138Sha256: "d4207a641ea59b3e458f8586266020983ef7a8019eec66f4ed1ae65f79bd5ae2", kitSha256: "c2476991bc0bccb2a1d426c314af3c0767dabd53fd417131148fbe2468370901" },
        "w1440-dpr1.25-s0.8": { v138Size: "385x170", kitSize: "385x170", changed: 333, v138Sha256: "ecf824829ee9033a5c6cc6157cc6fc1f22ccd2dc13680479707426ae232d560b", kitSha256: "b7675300d4cfc0b8e73b36c3b14328d74420c94509f742ac870aa6ba53a3927a" },
        "w1440-dpr1.25-s1": { v138Size: "385x175", kitSize: "385x175", changed: 333, v138Sha256: "66cf3e2f3dd01f3f1b7a25b491aee4452f7bf2c8301ac903fc58a47f16b60946", kitSha256: "47419127a0b3d5f4c39919ae87cba808099d04df035fa771bddabf2d1019bc78" },
        "w1440-dpr1.25-s1.15": { v138Size: "385x178", kitSize: "385x178", changed: 333, v138Sha256: "2d1020e215c2884e58eafbc2c0193233164b4594cefafc3bcbf63bddfee8a333", kitSha256: "f55b008ae0102e1f7084070214319be7f3fcf0eed510d6c0a36c2421abbd436f" },
        "w1440-dpr1.25-s1.3": { v138Size: "385x181", kitSize: "385x181", changed: 333, v138Sha256: "86635c591aba60379c838f48eb01a931cf39652957c9c8c7651b3763182a7a85", kitSha256: "7004fc3c38f20db9bf93413fa386cfabee3c01f870aa0e9b1e120d14c3c2b27e" },
        "w1440-dpr1.5-s0.8": { v138Size: "462x204", kitSize: "462x204", changed: 400, v138Sha256: "6ba776892cb135571dce719d5e4cf34cb0bf3c82b03b7988d5b67df999e54105", kitSha256: "2551991538d83d337455bdd86d7bd6b78962febb0b2e4a04445036ea5b71d93b" },
        "w1440-dpr1.5-s1.15": { v138Size: "462x213", kitSize: "462x213", changed: 400, v138Sha256: "d4207a641ea59b3e458f8586266020983ef7a8019eec66f4ed1ae65f79bd5ae2", kitSha256: "c2476991bc0bccb2a1d426c314af3c0767dabd53fd417131148fbe2468370901" },
        "w412-dpr1.25-s0.8": { v138Size: "385x160", kitSize: "385x160", changed: 343, v138Sha256: "1a6a2835e4c751dfb0efa379bea0c3d49ef34d82e76f20fd9421ea37f9064f06", kitSha256: "137c2a174a8708d88b32db608979bfe1200ca0e0e2253dab55b2748f26f7df4d" },
        "w412-dpr1.25-s1": { v138Size: "385x165", kitSize: "385x165", changed: 343, v138Sha256: "a246ca9644d6f18f61412e1f742dec0fe4ba4dc48ccfaf1eb7b1d3a3ed34634d", kitSha256: "e64714917c5d13c379bc480d75127ef23fc85dd1e5a31296e456dc3f2e689b8d" },
        "w412-dpr1.25-s1.15": { v138Size: "385x168", kitSize: "385x168", changed: 343, v138Sha256: "31ce53cbd203806da6c09c441ab3e507ff3e53f792d1454049af389bd3cdda61", kitSha256: "eb120ad549aac7dbee130301308d46cbc6ef356574522dac61c13b182adc90c4" },
        "w412-dpr1.25-s1.3": { v138Size: "385x171", kitSize: "385x171", changed: 343, v138Sha256: "fa93ab5343952abacaa2fcdeda82388a87a69db6ed11371312c8fd3083d2a7a2", kitSha256: "562cbe35d05e9e96ae332837e81ad7da048cc5b3a84b3c1c330baab63eca3949" },
        "w412-dpr1.5-s1": { v138Size: "462x198", kitSize: "462x198", changed: 412, v138Sha256: "178db1d5383f4414825473076e0241420b3d2a124f7400b35813ab14515508b2", kitSha256: "f9f2b1f6a192ff0a34579b37745c76ef15d359b56697909ab1e1098e79b55331" },
        "w412-dpr1.5-s1.3": { v138Size: "462x206", kitSize: "462x206", changed: 412, v138Sha256: "6db960f1f4125e9aeeb1ad3cc5618a2eb7ea04015a7b8b328dc044c52cf4116e", kitSha256: "8b06ac1aeb00478f40d79e1e1ea01e3a4599f4ffb9c434e132c5198a71720339" },
        "w412-touch-dpr1.25-s1.15": { v138Size: "385x168", kitSize: "385x168", changed: 343, v138Sha256: "9ac10a42aef9ec67c753bd21daf46bcc84c1d549769d2517a4beae2ee9fa879f", kitSha256: "6955065862663df5ac820b496faee54bcb6ff6b09a27004d65bed2b9bbc8de6c" },
        "w412-touch-dpr1.25-s1.3": { v138Size: "385x171", kitSize: "385x171", changed: 343, v138Sha256: "5292fe8a5303219a17c311c65c876d3a159ce257e8445f511c1324cbd6cd86cb", kitSha256: "57892ebde0e9b4f3bf6e96252680d11e02486c8a9cedf9909fc8d289ac419083" },
        "w412-touch-dpr1.5-s1": { v138Size: "462x198", kitSize: "462x198", changed: 412, v138Sha256: "dcae5893d7f908b474e26eabfd5d5315cc02f4b0a72004571f9a3bcd7a1f262c", kitSha256: "55027030cf79863e0782c4e0e2306fa909165bf64a805eb372ff1efe4b609bf1" },
        "w412-touch-dpr1.5-s1.3": { v138Size: "462x206", kitSize: "462x206", changed: 412, v138Sha256: "f07d707f903ec099bacdf16a0fead3c5844ca1adb396d0a715f85a4a42cabb8f", kitSha256: "c7ed39c796c0bd2390029073fd3eede1fa2c57105b402f45444290df2bfa0164" },
      },
    },
    {
      id: "a112-composite-standard-w412-touch-dpr1-25-s0-8",
      ruling: "A112; A29; A89; A87.2: standard w412-touch-dpr1.25-s0.8 composite (343 + 523 + 6 = 872 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 343 px (x=21..363, y=55..55); A89-class frame border seam phase: 523 px (x=6..379, y=103..153); A87.2 title left-bearing overhang (overflow: visible vs v1.38 overflow: hidden): 6 px (x=16..16, y=28..35); measured maxChannelDelta 31; byte-stable over 3 hosted runs)",
      cause: "standard w412-touch-dpr1.25-s0.8 fractional-DPR composite (343 + 523 + 6 = 872 px, 0 unassigned): A29 title line: 343 px (x=21..363, y=55..55); A89-class frame border seam phase: 523 px (x=6..379, y=103..153); A87.2 title left-bearing overhang (overflow: visible vs v1.38 overflow: hidden): 6 px (x=16..16, y=28..35).",
      removalTrigger: 451,
      state: "standard",
      pixels: {
        "w412-touch-dpr1.25-s0.8": { v138Size: "385x160", kitSize: "385x160", changed: 872, v138Sha256: "dc3b6cce7babf62bf1f14b0dbc811b50afec53d1ebb3fffaae6f70db7d9124aa", kitSha256: "13803b6664e347c8f7bdb63fac416f2388009ab09934ed95f59e475b41b600bc" },
      },
    },
    {
      id: "a112-composite-submitting-w1024-dpr1-5-s1",
      ruling: "A112; A29; A89; A32.5; A54.2: submitting w1024-dpr1.5-s1 composite (400 + 2 + 27 = 429 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 400 px (x=31..430, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=142..142); A32.5 spinner arc: 27 px (x=373..388, y=172..180); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w1024-dpr1.5-s1 fractional-DPR composite (400 + 2 + 27 = 429 px, 0 unassigned): A29 title line: 400 px (x=31..430, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=142..142); A32.5 spinner arc: 27 px (x=373..388, y=172..180). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w1024-dpr1.5-s1": { v138Size: "462x210", kitSize: "462x210", changed: 429, v138Sha256: "5c8650af73455daf2b12d4271ba10868ae207c783cbcbcdc54a23b7d8b46da8e", kitSha256: "04ffa2f881e79a50baf295d26abaf6bef4eeeae48a0cd98669e192dee6722e49" },
      },
    },
    {
      id: "a112-composite-submitting-w1024-dpr1-5-s1-3",
      ruling: "A112; A29; A89; A50.1; A53; A73.1; A54.2: submitting w1024-dpr1.5-s1.3 composite (800 + 2 + 114 = 916 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 800 px (x=31..430, y=66..67); A89-class frame border seam phase: 2 px (x=7..454, y=67..67); A112: close-glyph raster phase at fractional DPR (A89 class): 114 px (x=397..415, y=29..45); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands. Throwaway local probe setting kit .j3-dialog-close to v1.38 color rgb(255, 162, 167) and border 0px none eliminated all 13 close value diffs (15 -> 2) while leaving kitSha256 byte-identical (a590e870364487cb1813e4c8a01174604446fc8f47f1ba70fe2b6401c9bf7b92) and all 114 closeGlyph pixels unchanged (maxChannelDelta 29; both sides draw closeGlyph SVG in rgb(244, 238, 238)), proving A112: close-glyph raster phase at fractional DPR (A89 class). Root/content line-height at s1.3 (27.04px vs 23.4px) is covered by A50.1/A53/A73(1) + D-061 (docs article.j3-prose 1.6 vs J3Provider calc(1.384615rem * 0.8125) = 23.4px; 0 changed px).",
      cause: "submitting w1024-dpr1.5-s1.3 fractional-DPR composite (800 + 2 + 114 = 916 px, 0 unassigned): A29 title line: 800 px (x=31..430, y=66..67); A89-class frame border seam phase: 2 px (x=7..454, y=67..67); A112: close-glyph raster phase at fractional DPR (A89 class): 114 px (x=397..415, y=29..45). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands. Throwaway local probe setting kit .j3-dialog-close to v1.38 color rgb(255, 162, 167) and border 0px none eliminated all 13 close value diffs (15 -> 2) while leaving kitSha256 byte-identical (a590e870364487cb1813e4c8a01174604446fc8f47f1ba70fe2b6401c9bf7b92) and all 114 closeGlyph pixels unchanged (maxChannelDelta 29; both sides draw closeGlyph SVG in rgb(244, 238, 238)), proving A112: close-glyph raster phase at fractional DPR (A89 class). Root/content line-height at s1.3 (27.04px vs 23.4px) is covered by A50.1/A53/A73(1) + D-061 (docs article.j3-prose 1.6 vs J3Provider calc(1.384615rem * 0.8125) = 23.4px; 0 changed px).",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w1024-dpr1.5-s1.3": { v138Size: "462x218", kitSize: "462x218", changed: 916, v138Sha256: "235364781805b4f3450c72264e29cf0858132fb91c72d669efb6b83a45daf401", kitSha256: "a590e870364487cb1813e4c8a01174604446fc8f47f1ba70fe2b6401c9bf7b92" },
      },
    },
    {
      id: "a112-composite-submitting-w1280-dpr1-5-s1",
      ruling: "A112; A29; A89; A54.2: submitting w1280-dpr1.5-s1 composite (400 + 2 = 402 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 400 px (x=31..430, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=142..142); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w1280-dpr1.5-s1 fractional-DPR composite (400 + 2 = 402 px, 0 unassigned): A29 title line: 400 px (x=31..430, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=142..142). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w1280-dpr1.5-s1": { v138Size: "462x210", kitSize: "462x210", changed: 402, v138Sha256: "8d8db71f3b3e35660482adac32383969691b6a3b0a770fbca37fdcdc1645742b", kitSha256: "2cdcc088aaad99c5d3acf81d0fa029b4266d9002dacb7401451bb05dbe501406" },
      },
    },
    {
      id: "a112-composite-submitting-w1280-dpr1-5-s1-3",
      ruling: "A112; A29; A89; A54.2: submitting w1280-dpr1.5-s1.3 composite (800 + 2 = 802 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 800 px (x=31..430, y=66..67); A89-class frame border seam phase: 2 px (x=7..454, y=67..67); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w1280-dpr1.5-s1.3 fractional-DPR composite (800 + 2 = 802 px, 0 unassigned): A29 title line: 800 px (x=31..430, y=66..67); A89-class frame border seam phase: 2 px (x=7..454, y=67..67). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w1280-dpr1.5-s1.3": { v138Size: "462x218", kitSize: "462x218", changed: 802, v138Sha256: "235364781805b4f3450c72264e29cf0858132fb91c72d669efb6b83a45daf401", kitSha256: "fbd949ae588851ec7f5d85f16e7195091a22ebcb1ca7c744b02cd146c8af6ed4" },
      },
    },
    {
      id: "a112-composite-submitting-w1440-dpr1-5-s1",
      ruling: "A112; A29; A89; A54.2: submitting w1440-dpr1.5-s1 composite (400 + 2 = 402 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 400 px (x=31..430, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=142..142); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w1440-dpr1.5-s1 fractional-DPR composite (400 + 2 = 402 px, 0 unassigned): A29 title line: 400 px (x=31..430, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=142..142). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w1440-dpr1.5-s1": { v138Size: "462x210", kitSize: "462x210", changed: 402, v138Sha256: "8d8db71f3b3e35660482adac32383969691b6a3b0a770fbca37fdcdc1645742b", kitSha256: "2cdcc088aaad99c5d3acf81d0fa029b4266d9002dacb7401451bb05dbe501406" },
      },
    },
    {
      id: "a112-composite-submitting-w1440-dpr1-5-s1-3",
      ruling: "A112; A29; A89; A54.2: submitting w1440-dpr1.5-s1.3 composite (800 + 2 = 802 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 800 px (x=31..430, y=66..67); A89-class frame border seam phase: 2 px (x=7..454, y=67..67); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w1440-dpr1.5-s1.3 fractional-DPR composite (800 + 2 = 802 px, 0 unassigned): A29 title line: 800 px (x=31..430, y=66..67); A89-class frame border seam phase: 2 px (x=7..454, y=67..67). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w1440-dpr1.5-s1.3": { v138Size: "462x218", kitSize: "462x218", changed: 802, v138Sha256: "235364781805b4f3450c72264e29cf0858132fb91c72d669efb6b83a45daf401", kitSha256: "fbd949ae588851ec7f5d85f16e7195091a22ebcb1ca7c744b02cd146c8af6ed4" },
      },
    },
    {
      id: "a112-composite-submitting-w412-dpr1-5-s0-8",
      ruling: "A112; A29; A89; A54.2: submitting w412-dpr1.5-s0.8 composite (412 + 2 = 414 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 412 px (x=25..436, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=124..124); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w412-dpr1.5-s0.8 fractional-DPR composite (412 + 2 = 414 px, 0 unassigned): A29 title line: 412 px (x=25..436, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=124..124). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w412-dpr1.5-s0.8": { v138Size: "462x192", kitSize: "462x192", changed: 414, v138Sha256: "a5931e5f84109e82ce917960fe7de76547c74ee17ed549fe78e66410bad096c1", kitSha256: "62676259b4230271a4e8144ffc4e799c5f7c900b6f4b67d3e27638bf3d121e73" },
      },
    },
    {
      id: "a112-composite-submitting-w412-dpr1-5-s1-15",
      ruling: "A112; A29; A89; A54.2: submitting w412-dpr1.5-s1.15 composite (412 + 72 = 484 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 412 px (x=25..436, y=66..66); A89-class Cancel border phase: 72 px (x=214..215, y=147..182); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w412-dpr1.5-s1.15 fractional-DPR composite (412 + 72 = 484 px, 0 unassigned): A29 title line: 412 px (x=25..436, y=66..66); A89-class Cancel border phase: 72 px (x=214..215, y=147..182). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w412-dpr1.5-s1.15": { v138Size: "462x201", kitSize: "462x201", changed: 484, v138Sha256: "0114853627d32182864be6937457513e4073cbed51cd024d2608d9ac15a46431", kitSha256: "bf5f7ca465917197bcf96211f43d25e74cc81f91af1e2449a5ec3beba2b26201" },
      },
    },
    {
      id: "a112-composite-submitting-w412-touch-dpr1-25-s0-8",
      ruling: "A112; A29; A89; A54.2: submitting w412-touch-dpr1.25-s0.8 composite (343 + 524 = 867 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 343 px (x=21..363, y=55..55); A89-class frame border seam phase: 524 px (x=6..379, y=103..153); measured maxChannelDelta 31; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w412-touch-dpr1.25-s0.8 fractional-DPR composite (343 + 524 = 867 px, 0 unassigned): A29 title line: 343 px (x=21..363, y=55..55); A89-class frame border seam phase: 524 px (x=6..379, y=103..153). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w412-touch-dpr1.25-s0.8": { v138Size: "385x160", kitSize: "385x160", changed: 867, v138Sha256: "3f5b75802981a9559d34df10ea5f90bad26e17d65324545e3de2cd63aa71f7a4", kitSha256: "93b7edf3ecc4b0eec86679f1e3e882baf3da6cbd78dadec8cce34f395ce9799e" },
      },
    },
    {
      id: "a112-composite-submitting-w412-touch-dpr1-25-s1",
      ruling: "A112; A29; A32.5; A54.2: submitting w412-touch-dpr1.25-s1 composite (343 + 12 = 355 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 343 px (x=21..363, y=55..55); A32.5 spinner arc: 12 px (x=321..333, y=134..138); measured maxChannelDelta 31; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w412-touch-dpr1.25-s1 fractional-DPR composite (343 + 12 = 355 px, 0 unassigned): A29 title line: 343 px (x=21..363, y=55..55); A32.5 spinner arc: 12 px (x=321..333, y=134..138). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w412-touch-dpr1.25-s1": { v138Size: "385x165", kitSize: "385x165", changed: 355, v138Sha256: "ea913df1450dee1029b7214b4e4f4ba446fdde87a90ac800d4d40707d5a75b57", kitSha256: "75d89bd28878a3f8b843709ced4631ed51391b85a47a5a6f6e3b153d46c854dc" },
      },
    },
    {
      id: "a112-composite-submitting-w412-touch-dpr1-25-s2",
      ruling: "A112; A29; A89; A54.2: submitting w412-touch-dpr1.25-s2 composite (343 + 31 = 374 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 343 px (x=21..363, y=105..105); A89-class Cancel border phase: 31 px (x=86..86, y=236..266); measured maxChannelDelta 31; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w412-touch-dpr1.25-s2 fractional-DPR composite (343 + 31 = 374 px, 0 unassigned): A29 title line: 343 px (x=21..363, y=105..105); A89-class Cancel border phase: 31 px (x=86..86, y=236..266). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w412-touch-dpr1.25-s2": { v138Size: "385x283", kitSize: "385x283", changed: 374, v138Sha256: "cdf5db358dc33c12922e104847419c7b3062ad350a4774e412a71f6dd9108ebe", kitSha256: "d4a0854857bc29cea3a9b08a6b4e8a4aedb1bdcf42e82d851123be5af68fe3b6" },
      },
    },
    {
      id: "a112-composite-submitting-w412-touch-dpr1-5-s0-8",
      ruling: "A112; A29; A89; A54.2: submitting w412-touch-dpr1.5-s0.8 composite (412 + 2 = 414 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 412 px (x=25..436, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=124..124); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w412-touch-dpr1.5-s0.8 fractional-DPR composite (412 + 2 = 414 px, 0 unassigned): A29 title line: 412 px (x=25..436, y=66..66); A89-class frame border seam phase: 2 px (x=7..454, y=124..124). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w412-touch-dpr1.5-s0.8": { v138Size: "462x192", kitSize: "462x192", changed: 414, v138Sha256: "aef5bdce145e21651b71b9c1f6cae1797aa94badd1ccec70e633b664241e71f7", kitSha256: "45fd50ce474fe966ec34cfe25cfad911e69cddca600cabca1c5ddd1206e6d64b" },
      },
    },
    {
      id: "a112-composite-submitting-w412-touch-dpr1-5-s1-15",
      ruling: "A112; A29; A89; A54.2: submitting w412-touch-dpr1.5-s1.15 composite (412 + 72 = 484 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 412 px (x=25..436, y=66..66); A89-class Cancel border phase: 72 px (x=220..221, y=147..182); measured maxChannelDelta 63; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w412-touch-dpr1.5-s1.15 fractional-DPR composite (412 + 72 = 484 px, 0 unassigned): A29 title line: 412 px (x=25..436, y=66..66); A89-class Cancel border phase: 72 px (x=220..221, y=147..182). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w412-touch-dpr1.5-s1.15": { v138Size: "462x201", kitSize: "462x201", changed: 484, v138Sha256: "36dbeac640c63cb5158ce9ef802cbdd22d4d474e00f7891b518ad5a678544b63", kitSha256: "ca7c9034b3fa154b0b2ae074648a1aced02960551f71d3c012629431eeeebd74" },
      },
    },
    {
      id: "a112-composite-submitting-w412-touch-dpr1-5-s2",
      ruling: "A112; A29; A89; A54.2: submitting w412-touch-dpr1.5-s2 composite (412 + 121 + 37 + 37 = 607 px, 0 unassigned via packages/ui/tests/parity/tools/region-mask-attribution.mjs; A29 title line: 412 px (x=25..436, y=126..126); A89-class frame border seam phase: 121 px (x=7..7, y=7..127); A89-class Cancel border phase: 37 px (x=103..103, y=283..319); A89-class Confirm border phase: 37 px (x=442..442, y=283..319); measured maxChannelDelta 73; byte-stable over 4 hosted runs per A54.2). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      cause: "submitting w412-touch-dpr1.5-s2 fractional-DPR composite (412 + 121 + 37 + 37 = 607 px, 0 unassigned): A29 title line: 412 px (x=25..436, y=126..126); A89-class frame border seam phase: 121 px (x=7..7, y=7..127); A89-class Cancel border phase: 37 px (x=103..103, y=283..319); A89-class Confirm border phase: 37 px (x=442..442, y=283..319). Permanent-cause composite: removed when #451 (per-cause pins / placement pass-through) lands.",
      removalTrigger: 451,
      state: "submitting",
      pixels: {
        "w412-touch-dpr1.5-s2": { v138Size: "462x339", kitSize: "462x339", changed: 607, v138Sha256: "726521f560c827f8d05cf05ad83edb7a207a4ae4aea50264954f230aa59b9cd9", kitSha256: "a17085e3e21e9feaa38d87b0774264d3d1d1845eb0f940b8c79d58f00edb99a5" },
      },
    },
    // A271: exactly these two values, mouse only; the coarse-pointer footer keeps v1.38's padding.
    ...["padding-top", "padding-bottom"].map((property) => ({
      id: `a262-footer-${property}`,
      ruling: "A262; A271: the dialog footer keeps 8 px above and below its buttons; its height stays checked",
      cause: "A262: v1.38's stacked footer buttons touch the edges; the kit keeps 8 px above and below. With one line of buttons nothing moves: 8 + 24 + 8 = 40.",
      removalTrigger: "permanent", state: "*", touch: false, part: "footer", property, v138: "0px", kit: "8px",
    })),
  ],
};
