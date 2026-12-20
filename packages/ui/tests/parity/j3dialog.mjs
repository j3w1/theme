// J3Dialog against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 21 (Overlays > Dialogs): Standard (400 px) and Submitting (busy) in #states.
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .open-sample > section.inline-dialog`;
const kit = "#parity-dialog";
const A50_PROSE_LH =
  "Analyst A15 + A25 + A50.1 + A53 + A73(1): v1.38 section.inline-dialog and .dialog-content inherit line-height 1.6 from docs article.j3-prose (html:3113) while kit inherits J3Provider body line-height (18px at s1); neither holds direct text (0 changed pixels)";
const A50_CAUSE =
  "Inline dialog root and content wrapper inherit J3Provider body line-height instead of v1.38 docs article .j3-prose 1.6 line-height; neither holds direct text (0 changed pixels).";
const A29_TITLE =
  "A29: at 1.25 and 1.5 dppx v1.38 draws header::after unscaled at 1 CSS px thick (1.25 or 1.5 device px of coverage), whereas the kit scales it to 1 device pixel of coverage (A29)";
const A29_CAUSE =
  "v1.38 draws an unscaled 1 CSS px header::after title line at 1.25/1.5 DPR where the kit draws a 1-device-pixel hairline (A29).";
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
    body: ":is(.scrolled, .j3-scroll-area-content)",
    footer: ":scope > div > footer",
    cancel: ":scope > div > footer > button:first-child",
    confirm: ":scope > div > footer > button:last-child",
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
  ],
};
