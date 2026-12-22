// J3ShortcutsDialog against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 24 (Overlays > Dialogs): Grouped rows and Filtered match in #states. v1.38 draws each state as an
// open inline dialog in a 300 px box, so both sides crop that open dialog, as j3dialog.mjs does.
import { buildA87DialogButtonEntries } from "../helpers/a87-dialog-button-guard.mjs";

const A50_RULING = "Analyst A15 + A25 + A50.1 + A53 + A73(1) + D-061, as j3dialog.mjs: v1.38's section.inline-dialog and .dialog-content inherit line-height 1.6 from the docs prose, the kit inherits J3Provider's body line-height";
const A50_CAUSE = "The dialog root and its content wrapper hold no direct text, so this inherited line-height changes no pixel.";
const A87_1_RULING = "A87.1 (as A86.2), as j3dialog.mjs: v1.38 restyles the header close button in a dialog; the kit uses the shipped J3Button unchanged until #450 adds documented tone hooks";
const A87_1_CAUSE = "The header close is the shipped tertiary J3Button (1 px transparent border, text colour) instead of v1.38's dialog override (no border, bright colour).";
const A87_2_RULING = "A87.2, as j3dialog.mjs: v1.38 defect, dialog content overflows its frame at high text scale (WCAG 1.4.4); the kit keeps it inside the frame and wraps the title";
const A87_2_CAUSE = "At text scale 2 v1.38's one-line title makes the header and body wider than the 300 px frame; the kit wraps the title onto a second line (+32 px) and keeps the Close button and keys inside.";
const SIDES = ["top", "right", "bottom", "left"];
const LINE_HEIGHTS = [[0.8, "16.64px", "14.4px"], [1, "20.8px", "18px"], [1.15, "23.92px", "20.7px"], [1.3, "27.04px", "23.4px"], [2, "41.6px", "36px"]];

const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .open-sample > section.inline-dialog`;
const kit = "#parity-shortcuts";

export default {
  id: "j3shortcutsdialog",
  route: "/components/j3shortcutsdialog/",
  v138: { hash: "j3shortcutsdialog" },
  kit: {
    fixture: "/tests/browser/parity-dialog-drawer.ts",
    component: "J3ShortcutsDialog",
    width: "container",
    props: { id: "parity-shortcuts", open: true, stage: "dialog-state" },
  },
  parts: {
    root: ":scope",
    content: ":scope > div",
    header: ":scope > div > header",
    title: ":scope > div > header > h3",
    close: ":scope > div > header > button",
    closeGlyph: ":scope > div > header > button svg",
    body: ":is(.scrolled, .j3-scroll-area-content)",
    row: ":is(.j3-keys, .j3-shortcuts-dialog-row):last-child",
    label: ":is(.j3-keys, .j3-shortcuts-dialog-row):last-child > span:first-child",
    keys: ":is(.j3-keys, .j3-shortcuts-dialog-row):last-child > span:last-child",
    key: ":is(.j3-keys, .j3-shortcuts-dialog-row):last-child > span:last-child > kbd:last-child",
  },
  states: {
    grouped: {
      inventory: "Grouped rows",
      drive: "rest",
      v138: stateUnit(1),
      kit,
      props: {
        title: "Shortcuts",
        items: [{ label: "Search", keys: ["/"] }, { label: "Save", keys: ["Ctrl", "S"] }, { label: "Dismiss", keys: ["Esc"] }],
      },
    },
    filtered: {
      inventory: "Filtered match",
      drive: "rest",
      v138: stateUnit(2),
      kit,
      props: { title: "Shortcuts · “save”", items: [{ label: "Save", keys: ["Ctrl", "S"] }] },
    },
  },
  // Every value difference is one j3dialog.mjs already rules on; J3ShortcutsDialog draws its frame and header with J3Dialog.
  allow: [
    ...["root", "content"].flatMap(part => LINE_HEIGHTS.map(([scale, v138, kitValue]) => ({
      id: `a50-${part}-line-height-s${String(scale).replace(".", "-")}`, ruling: A50_RULING, cause: A50_CAUSE, removalTrigger: "permanent",
      state: "*", scale, part, property: "line-height", v138, kit: kitValue,
    }))),
    ...buildA87DialogButtonEntries([
      ...SIDES.flatMap(side => [["width", "0px", "1px"], ["style", "none", "solid"], ["color", "rgb(255, 162, 167)", "rgba(0, 0, 0, 0)"]].map(([name, v138, kitValue]) => ({
        id: `a87-1-close-border-${side}-${name}`, ruling: A87_1_RULING, cause: A87_1_CAUSE, removalTrigger: 450,
        state: "*", part: "close", property: `border-${side}-${name}`, v138, kit: kitValue,
      }))),
      { id: "a87-1-close-color", ruling: A87_1_RULING, cause: A87_1_CAUSE, removalTrigger: 450, state: "*", part: "close", property: "color", v138: "rgb(255, 162, 167)", kit: "rgb(233, 148, 153)" },
    ]),
    // part, property, then v1.38 and kit px on the desktop widths and at 412 px (one entry where both are the same).
    ...[
      ["root", "height", 110, 142, 102, 134],
      ["content", "height", 108, 140, 100, 132],
      ["header", "width", 360, 298, 352, 298],
      ["header", "height", 40, 72, 40, 72],
      ["title", "width", 288, 226, 288, 234],
      ["title", "height", 36, 72, 36, 72],
      ["body", "width", 360, 298, 352, 298],
      ["row", "width", 328, 266, 328, 274],
      ["label", "width", 219, 157, 219, 165],
    ].flatMap(([part, property, ...px]) => [[undefined, px[0], px[1]], [412, px[2], px[3]]].filter(([width, ...pair]) => !width || pair.join() !== px.slice(0, 2).join()).map(([width, v138, kitValue]) => ({
      id: `a87-2-filtered-${part}-${property}-${width ? "w412" : "desktop"}-s2`, ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent",
      state: "filtered", ...(width ? { width } : {}), scale: 2, touch: false, part, property, v138, kit: kitValue,
    }))),
    {
      id: "a87-2-filtered-overflow-s2-pixels", ruling: A87_2_RULING, removalTrigger: "permanent", state: "filtered",
      cause: A87_2_CAUSE,
      pixels: {
        "w1440-dpr1-s2": { v138Size: "308x118", kitSize: "308x150", changed: 15132, v138Sha256: "58a910e333c76b1ccbe566b5ed244f8bc800e5c404040645d7de10c274b7a26c", kitSha256: "2ba5c60cffc3e37f3f128b3e0ab349b51c91aefbfa777ec7de6c6cb589bb8c34" },
        "w1440-dpr1.25-s2": { v138Size: "385x148", kitSize: "385x188", changed: 24430, v138Sha256: "cdf966231d7ced432a5aeb400edb837a86baa065b69c21bec0d6e8a683efc9c4", kitSha256: "9560ad3f420e47a0f2dc724177c3d7eddcfde9f981e132bc711f6fca217bcd18" },
        "w1440-dpr1.5-s2": { v138Size: "462x177", kitSize: "462x225", changed: 33643, v138Sha256: "0c631d1faffc6eb93d1d415a2579d280c92b3b284d7cbfd3383def1ba7492225", kitSha256: "1387c3490765d0328901c8539fe4deecf3f3603a6d74d11bec70518a8ca14e47" },
        "w1440-dpr2-s2": { v138Size: "616x236", kitSize: "616x300", changed: 56781, v138Sha256: "16966fd64f52f628b27dc2754c91572520f39a28ac959a41e64b1a9421bb9817", kitSha256: "24530f7117ea21027e7a7b83356d0df5cda80082eca2a77b090f36faac314b94" },
        "w1280-dpr1-s2": { v138Size: "308x118", kitSize: "308x150", changed: 15132, v138Sha256: "58a910e333c76b1ccbe566b5ed244f8bc800e5c404040645d7de10c274b7a26c", kitSha256: "dd57fb54ba1ebdb16b9e3b375684180c76abea6d238953b101adea3213eb8ee1" },
        "w1280-dpr1.25-s2": { v138Size: "385x148", kitSize: "385x188", changed: 24430, v138Sha256: "cdf966231d7ced432a5aeb400edb837a86baa065b69c21bec0d6e8a683efc9c4", kitSha256: "9560ad3f420e47a0f2dc724177c3d7eddcfde9f981e132bc711f6fca217bcd18" },
        "w1280-dpr1.5-s2": { v138Size: "462x177", kitSize: "462x225", changed: 33643, v138Sha256: "0c631d1faffc6eb93d1d415a2579d280c92b3b284d7cbfd3383def1ba7492225", kitSha256: "1387c3490765d0328901c8539fe4deecf3f3603a6d74d11bec70518a8ca14e47" },
        "w1280-dpr2-s2": { v138Size: "616x236", kitSize: "616x300", changed: 56781, v138Sha256: "16966fd64f52f628b27dc2754c91572520f39a28ac959a41e64b1a9421bb9817", kitSha256: "24530f7117ea21027e7a7b83356d0df5cda80082eca2a77b090f36faac314b94" },
        "w1024-dpr1-s2": { v138Size: "308x118", kitSize: "308x150", changed: 15132, v138Sha256: "58a910e333c76b1ccbe566b5ed244f8bc800e5c404040645d7de10c274b7a26c", kitSha256: "dd57fb54ba1ebdb16b9e3b375684180c76abea6d238953b101adea3213eb8ee1" },
        "w1024-dpr1.25-s2": { v138Size: "385x148", kitSize: "385x188", changed: 24430, v138Sha256: "cdf966231d7ced432a5aeb400edb837a86baa065b69c21bec0d6e8a683efc9c4", kitSha256: "9560ad3f420e47a0f2dc724177c3d7eddcfde9f981e132bc711f6fca217bcd18" },
        "w1024-dpr1.5-s2": { v138Size: "462x177", kitSize: "462x225", changed: 33643, v138Sha256: "0c631d1faffc6eb93d1d415a2579d280c92b3b284d7cbfd3383def1ba7492225", kitSha256: "8cf1a1629b56a7bf002ea8b45831373896a8b781288416b54628d15a2ed3d6c8" },
        "w1024-dpr2-s2": { v138Size: "616x236", kitSize: "616x300", changed: 56781, v138Sha256: "16966fd64f52f628b27dc2754c91572520f39a28ac959a41e64b1a9421bb9817", kitSha256: "24530f7117ea21027e7a7b83356d0df5cda80082eca2a77b090f36faac314b94" },
        "w412-dpr1-s2": { v138Size: "308x110", kitSize: "308x142", changed: 14912, v138Sha256: "1417e75094ef8abf7b55801629ddc6ae805bf1cc951094afcf515edab9527467", kitSha256: "80937fefbc0af6ba18b230df41af1d56169ca52628867db51e11a219ae8128f5" },
        "w412-dpr1.25-s2": { v138Size: "385x138", kitSize: "385x178", changed: 24072, v138Sha256: "2f126fc0b56b99caca7b90e771c0c52d14578ca3e2b155a6dad03e29f33b345e", kitSha256: "93d411e0697d3d9d201025853cc5ae409bf6097ad4e6f0216007fd43d831e3f6" },
        "w412-dpr1.5-s2": { v138Size: "462x165", kitSize: "462x213", changed: 33472, v138Sha256: "17c051fa82fdebd58e964e32cf4d83a921faca9472f6d7e2c2d7f49467132601", kitSha256: "eca98879f059d0c19d75a6c37560fa6efd72ac3cad4a82d0a361fba2ac5eb162" },
        "w412-dpr2-s2": { v138Size: "616x220", kitSize: "616x284", changed: 55996, v138Sha256: "7a8be5b6cd8eda9e6036e7b1be60ddd9ad49e142ce12f46c254706731eee8d96", kitSha256: "068e7e7c71e97a7e3a2128708b82c45f98bc83479009d6b20b89a90e8f823a50" },
      },
    },
    {
      id: "a112-filtered-dpr1-5-pixels", ruling: "A112; A29; A89, as j3dialog.mjs: fractional-DPR title line and frame seam, attributed per element", removalTrigger: "permanent", state: "filtered",
      cause: "v1.38 draws the title line 1 CSS px thick, the kit one device pixel (A29): 800 px; frame border seam phase (A89): 2 px; 800 + 2 = 802 px, 0 unassigned (region-mask-attribution.mjs).",
      pixels: {
        "w1440-dpr1.5-s0.8": { v138Size: "462x159", kitSize: "462x159", changed: 802, v138Sha256: "96a9e09f13d99cfa1099a420f2c93ee3835e5cecbcd74d2ef984a64ab63fe937", kitSha256: "6d63d1a7a4d4046104b964989799d45af3a1823698279f99c6f18535c8c1c48f" },
        "w1440-dpr1.5-s1": { v138Size: "462x159", kitSize: "462x159", changed: 802, v138Sha256: "27bc7dead2b2096da6d84a08a49d85307826247f42d0cb1a9ab26828396cfef1", kitSha256: "bcd1830cfd53394a4787bedc42c9b6fba4edfe176c4f37e3f393e92d31c0c887" },
        "w1440-dpr1.5-s1.15": { v138Size: "462x159", kitSize: "462x159", changed: 802, v138Sha256: "372213aacc5c4684237316ba86188e37c23167aa9bd091830d0944f371bbb3df", kitSha256: "fe1c9acecfdc2dba8b7146c7c8f624a2350ceb4acf7305418ec0890441abba0a" },
        "w1280-dpr1.5-s0.8": { v138Size: "462x159", kitSize: "462x159", changed: 802, v138Sha256: "96a9e09f13d99cfa1099a420f2c93ee3835e5cecbcd74d2ef984a64ab63fe937", kitSha256: "6d63d1a7a4d4046104b964989799d45af3a1823698279f99c6f18535c8c1c48f" },
        "w1280-dpr1.5-s1": { v138Size: "462x159", kitSize: "462x159", changed: 802, v138Sha256: "27bc7dead2b2096da6d84a08a49d85307826247f42d0cb1a9ab26828396cfef1", kitSha256: "bcd1830cfd53394a4787bedc42c9b6fba4edfe176c4f37e3f393e92d31c0c887" },
        "w1280-dpr1.5-s1.15": { v138Size: "462x159", kitSize: "462x159", changed: 802, v138Sha256: "372213aacc5c4684237316ba86188e37c23167aa9bd091830d0944f371bbb3df", kitSha256: "fe1c9acecfdc2dba8b7146c7c8f624a2350ceb4acf7305418ec0890441abba0a" },
      },
    },
    {
      id: "a112-filtered-w1024-dpr1-5-pixels", ruling: "A112; A29; A89, as j3dialog.mjs: fractional-DPR title line and frame seam, and the close glyph raster phase, attributed per element", removalTrigger: "permanent", state: "filtered",
      cause: "v1.38 draws the title line 1 CSS px thick, the kit one device pixel (A29): 800 px; frame border seam phase (A89): 2 px; close glyph raster phase with equal glyph rects (A112): 114 px; 800 + 2 + 114 = 916 px, 0 unassigned (region-mask-attribution.mjs).",
      pixels: {
        "w1024-dpr1.5-s0.8": { v138Size: "462x159", kitSize: "462x159", changed: 916, v138Sha256: "96a9e09f13d99cfa1099a420f2c93ee3835e5cecbcd74d2ef984a64ab63fe937", kitSha256: "8ae4535eeae93472f4620ecd9c0ee3b9e4bb7010c4613efac0668ab094655694" },
        "w1024-dpr1.5-s1": { v138Size: "462x159", kitSize: "462x159", changed: 916, v138Sha256: "27bc7dead2b2096da6d84a08a49d85307826247f42d0cb1a9ab26828396cfef1", kitSha256: "86063d578ea1662c0152fbdde224be528b5e5f01174d4c09efbd253fd415958f" },
        "w1024-dpr1.5-s1.15": { v138Size: "462x159", kitSize: "462x159", changed: 916, v138Sha256: "372213aacc5c4684237316ba86188e37c23167aa9bd091830d0944f371bbb3df", kitSha256: "6250f9ce468ed8a66fd16d258558a9bcc5f4640c687a778c905f84ca4663e69b" },
      },
    },
  ],
};
