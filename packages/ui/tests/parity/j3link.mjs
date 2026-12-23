// J3Link against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 7 (j3w1/theme#220): Default, Hover, Focus-visible, External, Disabled (38%).
// Specimens are the real links of the v1.38 j3link page (#j3link), never a constructed copy, in their own contexts
// (A15): the States card's Default (driven at rest, hover, focus and pressed), External and Disabled specimens
// (.state-render, layout only; the held copies .hold-hover and .hold-focus are not compared), the Example's external
// link (an absolute https destination, in a cluster with 16 px gaps; its holder .usage-spec is layout only) and the
// Examples' link inside a paragraph, inline. The Example's first link carries v1.38's leading icon, which is not
// ported (a J3Link without icon), so it is not compared.
// Hover: the inventory's "#f4eeee" is the held copy's colour (.state-render.hold-hover .j3-link, html:5832, A15
// excludes it); the live cascade keeps the link colour and turns the underline full (html:3206-3227, spec link.text).
// v1.38's disabled specimen keeps its href and is inert, so no pointer reaches it and it is compared at rest only; the
// kit's disabled link (no href, aria-disabled) keeps that look under the pointer in link.spec.mjs (A18 B2).
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-link`;
const live = ["rest", "hover", "focus", "pressed"];
const inventory = { rest: "Default", hover: "Hover", focus: "Focus-visible", pressed: "Pressed" };

const states = {};
const add = (name, label, drive, v138, kit) => { states[name] = { inventory: label, drive, v138, kit }; };
for (const drive of live) add(`default-${drive}`, `${inventory[drive]}, standalone`, drive, unit(1), "#plk-default");
for (const drive of ["rest", "hover", "focus"]) {
  add(`external-${drive}`, `External${drive === "rest" ? "" : `, ${inventory[drive].toLowerCase()}`}`, drive, unit(4), "#plk-external");
}
add("disabled-rest", "Disabled (38%)", "rest", unit(5), "#plk-disabled");
add("absolute-rest", "External (an absolute destination), in a row", "rest", "#example .usage-spec .j3-cluster > .j3-link.external", "#plk-releases");
// In a paragraph the link is inline and draws no box of its own, so Chromium measures it by its ink span (18.78 px
// tall); a focus ring gives it a box, and from then on it measures 14 px, 2.39 px lower, in v1.38 and the kit alike.
// The tool places the kit before it drives it and refuses a root that moves, so the paragraph link is compared at
// rest and under the pointer; its focus ring is the standalone link's, compared above, and link.spec.mjs checks it.
for (const drive of ["rest", "hover"]) {
  add(`prose-${drive}`, `${inventory[drive]}, in a paragraph`, drive, "#examples .case-example > p > .j3-link", "#plk-prose");
}

const A213 = "Analyst A213 + A218 + A238 (A26.2)";
const A213_CAUSE = "The link underline strip dithers differently: equal computed values and rects, max channel delta 1, every changed pixel in the underline, both shas the same in two hosted runs (51446810312, 51446817091)";

export default {
  id: "j3link",
  route: "/components/j3link/",
  v138: { hash: "j3link" },
  kit: {
    fixture: "/tests/browser/parity-link.ts",
    component: "J3Link",
    width: "container",
    props: {},
  },
  parts: { root: ":scope", ink: ".j3-link-ink" },
  states,
  allow: [{
    id: "a213-prose-hover-wrapped",
    kind: "named",
    ruling: "Analyst A213: not compared yet; needs the tool's first-line hover point",
    cause: "At 412 px and text scale 2 the paragraph link wraps, and the centre of its whole box misses the text, so the pointer never reaches v1.38's link.",
    removalTrigger: 593,
    scope: { states: ["prose-hover"], widths: [412], scales: [2] },
    count: 8,
  }, {
    id: "a213-default-rest-underline-dither-pixels",
    ruling: A213,
    cause: A213_CAUSE,
    removalTrigger: "permanent",
    state: "default-rest",
    pixels: {
      "w1440-dpr1-s2": { v138Size: "232x44", kitSize: "232x44", v138Sha256: "7bb9dbe6f0321a68aad4ee2fe4c34c5f87b15947037e5d8e67603d7363381106", kitSha256: "bbc31bd2650d7e0c34737aaf1d52c40447b91079f5dbc90bb9460b1d2187e3dc", changed: 218, maxChannelDelta: 1 },
      "w1280-dpr1-s2": { v138Size: "232x44", kitSize: "232x44", v138Sha256: "7bb9dbe6f0321a68aad4ee2fe4c34c5f87b15947037e5d8e67603d7363381106", kitSha256: "bbc31bd2650d7e0c34737aaf1d52c40447b91079f5dbc90bb9460b1d2187e3dc", changed: 218, maxChannelDelta: 1 },
      "w1024-dpr1-s2": { v138Size: "232x44", kitSize: "232x44", v138Sha256: "7bb9dbe6f0321a68aad4ee2fe4c34c5f87b15947037e5d8e67603d7363381106", kitSha256: "bbc31bd2650d7e0c34737aaf1d52c40447b91079f5dbc90bb9460b1d2187e3dc", changed: 218, maxChannelDelta: 1 },
    },
  }, {
    id: "a213-external-rest-underline-dither-pixels",
    ruling: A213,
    cause: A213_CAUSE,
    removalTrigger: "permanent",
    state: "external-rest",
    pixels: {
      "w1440-dpr1-s2": { v138Size: "220x44", kitSize: "220x44", v138Sha256: "8e6817eb0cefefbaf8d22e038a1d83d58a0c51c663641e3dea5178b6cb47534a", kitSha256: "76ccb74aed46e6210587d5a0efeba8c884dd50469f46e5670593db384a450244", changed: 176, maxChannelDelta: 1 },
      "w1280-dpr1-s2": { v138Size: "220x44", kitSize: "220x44", v138Sha256: "8e6817eb0cefefbaf8d22e038a1d83d58a0c51c663641e3dea5178b6cb47534a", kitSha256: "76ccb74aed46e6210587d5a0efeba8c884dd50469f46e5670593db384a450244", changed: 176, maxChannelDelta: 1 },
      "w1024-dpr1-s2": { v138Size: "220x44", kitSize: "220x44", v138Sha256: "8e6817eb0cefefbaf8d22e038a1d83d58a0c51c663641e3dea5178b6cb47534a", kitSha256: "76ccb74aed46e6210587d5a0efeba8c884dd50469f46e5670593db384a450244", changed: 176, maxChannelDelta: 1 },
    },
  }, {
    id: "a213-absolute-rest-underline-dither-pixels",
    ruling: A213,
    cause: A213_CAUSE,
    removalTrigger: "permanent",
    state: "absolute-rest",
    pixels: {
      "w1024-dpr1-s2": { v138Size: "248x44", kitSize: "248x44", v138Sha256: "0c5aac54d88a77e927d27db7a06f1e9e334bebf6b066fa2e74fd70a3355c243e", kitSha256: "64a11e0cce41f92b963168b4332599f1d386611dc9581f2a3620a89091486e91", changed: 204, maxChannelDelta: 1 },
    },
  }, {
    id: "a213-prose-rest-underline-dither-pixels",
    ruling: A213,
    cause: A213_CAUSE,
    removalTrigger: "permanent",
    state: "prose-rest",
    pixels: {
      "w1440-dpr1-s2": { v138Size: "302x45", kitSize: "302x45", v138Sha256: "9aca74c116c704e321bb921252fcd74941f48ed6436567c71f78f4e24201282d", kitSha256: "a8fc4a6e6590cac7c3d595a2038cf7b59e1edcd3f036126766fb773fb8699dd0", changed: 288, maxChannelDelta: 1 },
      "w1280-dpr1-s2": { v138Size: "302x45", kitSize: "302x45", v138Sha256: "9aca74c116c704e321bb921252fcd74941f48ed6436567c71f78f4e24201282d", kitSha256: "a8fc4a6e6590cac7c3d595a2038cf7b59e1edcd3f036126766fb773fb8699dd0", changed: 288, maxChannelDelta: 1 },
      "w1024-dpr1-s2": { v138Size: "302x45", kitSize: "302x45", v138Sha256: "a8fc4a6e6590cac7c3d595a2038cf7b59e1edcd3f036126766fb773fb8699dd0", kitSha256: "9aca74c116c704e321bb921252fcd74941f48ed6436567c71f78f4e24201282d", changed: 288, maxChannelDelta: 1 },
      "w1440-dpr1.25-s2": { v138Size: "378x56", kitSize: "378x56", v138Sha256: "c5fe018fe2d440e0b360e6b9221f078a27e5aa942459c19f24ad9e27b668aab9", kitSha256: "0321dc92e90c293c97e67bd15bfcc0110c49bafa1ebe9ca5b1a8023a0c015c42", changed: 588, maxChannelDelta: 1 },
      "w1280-dpr1.25-s2": { v138Size: "378x56", kitSize: "378x56", v138Sha256: "c5fe018fe2d440e0b360e6b9221f078a27e5aa942459c19f24ad9e27b668aab9", kitSha256: "c8e8165ec9b4bab53b20f558808b686217bc317428a14c7bd0113060a3debb21", changed: 587, maxChannelDelta: 1 },
      "w1024-dpr1.25-s2": { v138Size: "378x56", kitSize: "378x56", v138Sha256: "33df42bdf710539fa41a641fd7c5173fe2d7fa233c4e30b91c2239527a2ed12c", kitSha256: "8dd68b22f2ce12c5a3ef0455dc18ae915c0e53ef59d53f20a7512fd4f4f44d15", changed: 360, maxChannelDelta: 1 },
    },
  }, {
    id: "a213-prose-hover-underline-dither-pixels",
    ruling: A213,
    cause: A213_CAUSE,
    removalTrigger: "permanent",
    state: "prose-hover",
    pixels: {
      "w1440-dpr1.25-s2": { v138Size: "378x56", kitSize: "378x56", v138Sha256: "d942cc1509bc3ff025e494c0fb592a8131459d432fedad537fccb3a05f5364c4", kitSha256: "533c5697d3edf1f4b8d8c4da7208b593391eb40739cc17ce21f3e7dec156fe29", changed: 271, maxChannelDelta: 1 },
      "w1280-dpr1.25-s2": { v138Size: "378x56", kitSize: "378x56", v138Sha256: "d942cc1509bc3ff025e494c0fb592a8131459d432fedad537fccb3a05f5364c4", kitSha256: "0e111646eeb8ae79aea6d28f1fa417e0857acc5108eb744edda1b097911763db", changed: 270, maxChannelDelta: 1 },
    },
  }],
};
