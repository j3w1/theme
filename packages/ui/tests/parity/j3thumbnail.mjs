// J3Thumbnail against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 13 draws Default, Hover (border #e53935) and Focus in the page's States card.
// Ruling A15 (Dec 19): rules scoped to docs-page containers (.usage-spec, .state-render, .demo-view, .thumb-set,
// .state-render.hold-*) are page layout and state simulation and never define the component. So every state uses
// the v1.38 Default specimen and real input on both sides: at rest, under a real pointer and under a real Tab. The
// held copy (.state-render.hold-hover, border var(--active)) is not compared; v1.38 has no :hover rule for a
// thumbnail, so its real hover keeps the rest border, and the kit's red hover is allowed under A18 B4 (below). The Default specimen's own card rules
// (.state-render>.j3-thumb justify-self:start and max-width:100%, .state-render .j3-thumb height:auto, html:5826-5827)
// equal the unscoped cascade (max-width 100% and height auto at html:972) or are the start alignment the kit
// fixture's holder applies too, so the card adds no value on either side.
const card = "#states .state-render";
const specimen = `${card}:not(.hold-hover, .hold-focus, .hold-pressed) > .j3-thumb`;
const kit = "#parity-thumbnail";

export default {
  id: "j3thumbnail",
  route: "/components/j3thumbnail/",
  v138: { hash: "j3thumbnail" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Thumbnail",
    props: { id: "parity-thumbnail" },
    // The same image bytes and name as the v1.38 specimen.
    copy: { src: { part: "image", attribute: "src" }, alt: { part: "image", attribute: "alt" } },
  },
  parts: { root: ":scope", image: ":scope > img" },
  states: {
    rest: { inventory: "Default", drive: "rest", v138: specimen, kit },
    hover: { inventory: "Hover (border #e53935)", drive: "hover", v138: specimen, kit },
    focus: { inventory: "Focus", drive: "focus", v138: specimen, kit },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  // A18 B4 (Dec 19): the inventory's hover border (#e53935, v5 active) stays, an allowed difference against the live
  // cascade only. v1.38 has no :hover rule for a thumbnail, so under a real pointer it keeps the line border. Touch
  // has no hover, so the entries are scoped to touch false. The pixel pins are the crops at every desktop profile and text scale.
  allow: [
    { ruling: "A18 B4: J3Thumbnail keeps the inventory's red hover border (v5 active); v1.38's real pointer keeps the line border", state: "hover", touch: false, part: "root", property: "border-top-color", v138: "rgb(72, 43, 43)", kit: "rgb(229, 57, 53)" },
    { ruling: "A18 B4: J3Thumbnail keeps the inventory's red hover border (v5 active); v1.38's real pointer keeps the line border", state: "hover", touch: false, part: "root", property: "border-right-color", v138: "rgb(72, 43, 43)", kit: "rgb(229, 57, 53)" },
    { ruling: "A18 B4: J3Thumbnail keeps the inventory's red hover border (v5 active); v1.38's real pointer keeps the line border", state: "hover", touch: false, part: "root", property: "border-bottom-color", v138: "rgb(72, 43, 43)", kit: "rgb(229, 57, 53)" },
    { ruling: "A18 B4: J3Thumbnail keeps the inventory's red hover border (v5 active); v1.38's real pointer keeps the line border", state: "hover", touch: false, part: "root", property: "border-left-color", v138: "rgb(72, 43, 43)", kit: "rgb(229, 57, 53)" },
    {
      ruling: "A18 B4: J3Thumbnail keeps the inventory's red hover border (v5 active); v1.38's real pointer keeps the line border",
      state: "hover",
      touch: false,
      pixels: {
        "w1024-dpr1-s0.8": { v138Size: "168x128", kitSize: "168x128", kitSha256: "7f908f93bc4c600c3cd9068302ee17d11941e7b870cfc23a002ffaf7c7452234" },
        "w1024-dpr1-s1": { v138Size: "168x128", kitSize: "168x128", kitSha256: "7f908f93bc4c600c3cd9068302ee17d11941e7b870cfc23a002ffaf7c7452234" },
        "w1024-dpr1-s2": { v138Size: "168x128", kitSize: "168x128", kitSha256: "d7e17d6c9c73352a3f3440fdb05db0e285ad81434deed4e51a83d90d9e9c027a" },
        "w1024-dpr1.25-s0.8": { v138Size: "210x160", kitSize: "210x160", kitSha256: "0925168d8835cad39eac9895d75a76ed469b024716b560549d565f68812e2a52" },
        "w1024-dpr1.25-s1": { v138Size: "210x160", kitSize: "210x160", kitSha256: "48f4a00517def1d05e310405eca17b353d3997d3b89d3c10258d85f37b81d1cc" },
        "w1024-dpr1.25-s2": { v138Size: "210x160", kitSize: "210x160", kitSha256: "0925168d8835cad39eac9895d75a76ed469b024716b560549d565f68812e2a52" },
        "w1024-dpr1.5-s0.8": { v138Size: "252x192", kitSize: "252x192", kitSha256: "85e3a5fba913db7157262ce4d7c7cc910587229595c4a3c7382eec825c7437cf" },
        "w1024-dpr1.5-s1": { v138Size: "252x192", kitSize: "252x192", kitSha256: "ee5bf289820657bb3ebddce9513f7f7f598f1a32f2bc6f323eabd179a7956a96" },
        "w1024-dpr1.5-s2": { v138Size: "252x192", kitSize: "252x192", kitSha256: "5cc475b17d2e6f701931999b6dd6e9b22f0ccaff8c7eeed91774c4d178bf69e6" },
        "w1024-dpr2-s0.8": { v138Size: "336x256", kitSize: "336x256", kitSha256: "77f238df9c5f4d5f3d74da859de512788602f425e630a9ba68705a405241078c" },
        "w1024-dpr2-s1": { v138Size: "336x256", kitSize: "336x256", kitSha256: "ac227b137f35a0498a9978c9e64eecb542ef03c64d351aaff069cb8d3cdc8968" },
        "w1024-dpr2-s2": { v138Size: "336x256", kitSize: "336x256", kitSha256: "6c4fe0e4cf83e97d65911d8b133fed2fb02f7d2275096d3e29773abcf0001f3c" },
        "w1280-dpr1-s0.8": { v138Size: "168x128", kitSize: "168x128", kitSha256: "7f908f93bc4c600c3cd9068302ee17d11941e7b870cfc23a002ffaf7c7452234" },
        "w1280-dpr1-s1": { v138Size: "168x128", kitSize: "168x128", kitSha256: "7f908f93bc4c600c3cd9068302ee17d11941e7b870cfc23a002ffaf7c7452234" },
        "w1280-dpr1-s2": { v138Size: "168x128", kitSize: "168x128", kitSha256: "8b74bb655bf6a73a93a76a1fe6d80894a15b09eff3798bf0098472904c876588" },
        "w1280-dpr1.25-s0.8": { v138Size: "210x160", kitSize: "210x160", kitSha256: "5860767836d72e57e041685d5ac95323124ee7743f6a2ef0bdc4aa1fbc87d9ee" },
        "w1280-dpr1.25-s1": { v138Size: "210x160", kitSize: "210x160", kitSha256: "0b04453b4e01d00b63095a61bc8aa4cc1bbd438a3f251807af3791c9d49f6319" },
        "w1280-dpr1.25-s2": { v138Size: "210x160", kitSize: "210x160", kitSha256: "1c4719d99871608575323c31315915fefbdf40fc09e92ea66457efd31f60dc34" },
        "w1280-dpr1.5-s0.8": { v138Size: "252x192", kitSize: "252x192", kitSha256: "7fc221861e1c80104496069f1d3b6a33fe718b109b6218fa5d97837f6eea3f3c" },
        "w1280-dpr1.5-s1": { v138Size: "252x192", kitSize: "252x192", kitSha256: "f89468a2da8a061bdb4c44ee71dd8f8c4b3eccbf0feb461a7b561bc338ba1ab5" },
        "w1280-dpr1.5-s2": { v138Size: "252x192", kitSize: "252x192", kitSha256: "ffaaae778726871778986bbb31fd4e7afadadb024abf0edc6ca7bffbecf6ff0f" },
        "w1280-dpr2-s0.8": { v138Size: "336x256", kitSize: "336x256", kitSha256: "2b48ea0561883cd5efca716e255c189b8bc6016f2ea9e23ca75b0bae1fdf46e1" },
        "w1280-dpr2-s1": { v138Size: "336x256", kitSize: "336x256", kitSha256: "8832bc5e6c73c9af1c4753ae8b275f4f2bf84063ce247459403510ddf94b271e" },
        "w1280-dpr2-s2": { v138Size: "336x256", kitSize: "336x256", kitSha256: "d79e0bf45917c8175eb5d66d904b72933e20d8bf3269eb9fd6c0e6c68d556814" },
        "w1440-dpr1-s0.8": { v138Size: "168x128", kitSize: "168x128", kitSha256: "7f908f93bc4c600c3cd9068302ee17d11941e7b870cfc23a002ffaf7c7452234" },
        "w1440-dpr1-s1": { v138Size: "168x128", kitSize: "168x128", kitSha256: "7f908f93bc4c600c3cd9068302ee17d11941e7b870cfc23a002ffaf7c7452234" },
        "w1440-dpr1-s2": { v138Size: "168x128", kitSize: "168x128", kitSha256: "8b74bb655bf6a73a93a76a1fe6d80894a15b09eff3798bf0098472904c876588" },
        "w1440-dpr1.25-s0.8": { v138Size: "210x160", kitSize: "210x160", kitSha256: "28bee8ce04297a1cbc1c81da81ecc43c10b5bda8b5afffff199f062b23f5939d" },
        "w1440-dpr1.25-s1": { v138Size: "210x160", kitSize: "210x160", kitSha256: "4a2a8d829478fadb5d82e543071778f0e2aa62e3198ad378d5197840a7a0d239" },
        "w1440-dpr1.25-s2": { v138Size: "210x160", kitSize: "210x160", kitSha256: "3f823b3bec6857d71abf421bf255bc8ef17c774feff279fc49600b219338fdb2" },
        "w1440-dpr1.5-s0.8": { v138Size: "252x192", kitSize: "252x192", kitSha256: "bf7c574490c758455d912ed732fd87458d05b4c5cb289a3c2f9ea3f31b92e8ba" },
        "w1440-dpr1.5-s1": { v138Size: "252x192", kitSize: "252x192", kitSha256: "fdc93cbc4d5d7dc348b521b1a7a5d2e9fc002f3f2fab515349ea8b1d873ac444" },
        "w1440-dpr1.5-s2": { v138Size: "252x192", kitSize: "252x192", kitSha256: "2f53c4ea333af36be27ac6dc8f8e1dbe994a4693052f225065eff3981b2ab120" },
        "w1440-dpr2-s0.8": { v138Size: "336x256", kitSize: "336x256", kitSha256: "8c452a91946539659a55c71e40e87b4ff42a1a14e212056a36b3a69e9cfc5497" },
        "w1440-dpr2-s1": { v138Size: "336x256", kitSize: "336x256", kitSha256: "e4303d08198bfa52997a809d2cee6b92a5e5f7b2ccbfc4755a481f95f2d347df" },
        "w1440-dpr2-s2": { v138Size: "336x256", kitSize: "336x256", kitSha256: "2029f4285e063d8cfefe3735a3d689ef0954053335a16cf80c9d397a4b0f32d4" },
        "w412-dpr1-s0.8": { v138Size: "168x128", kitSize: "168x128", kitSha256: "7f908f93bc4c600c3cd9068302ee17d11941e7b870cfc23a002ffaf7c7452234" },
        "w412-dpr1-s1": { v138Size: "168x128", kitSize: "168x128", kitSha256: "7f908f93bc4c600c3cd9068302ee17d11941e7b870cfc23a002ffaf7c7452234" },
        "w412-dpr1-s2": { v138Size: "168x128", kitSize: "168x128", kitSha256: "7f908f93bc4c600c3cd9068302ee17d11941e7b870cfc23a002ffaf7c7452234" },
        "w412-dpr1.25-s0.8": { v138Size: "210x160", kitSize: "210x160", kitSha256: "0e0e8d267476281c2cc3a2c021ceca51ae9fc8c691685c0725eab42c8bb48eae" },
        "w412-dpr1.25-s1": { v138Size: "210x160", kitSize: "210x160", kitSha256: "8ee5567c386c655fe6370bc5c4c0d21ba2d499ae3a0496b3ef33d5d1cbf46f75" },
        "w412-dpr1.25-s2": { v138Size: "210x160", kitSize: "210x160", kitSha256: "8ee5567c386c655fe6370bc5c4c0d21ba2d499ae3a0496b3ef33d5d1cbf46f75" },
        "w412-dpr1.5-s0.8": { v138Size: "252x192", kitSize: "252x192", kitSha256: "ee5bf289820657bb3ebddce9513f7f7f598f1a32f2bc6f323eabd179a7956a96" },
        "w412-dpr1.5-s1": { v138Size: "252x192", kitSize: "252x192", kitSha256: "ee5bf289820657bb3ebddce9513f7f7f598f1a32f2bc6f323eabd179a7956a96" },
        "w412-dpr1.5-s2": { v138Size: "252x192", kitSize: "252x192", kitSha256: "ee5bf289820657bb3ebddce9513f7f7f598f1a32f2bc6f323eabd179a7956a96" },
        "w412-dpr2-s0.8": { v138Size: "336x256", kitSize: "336x256", kitSha256: "918eaface4a2516e463a06920efa279a9c5e358670d2336934b34b34f8fdb4bb" },
        "w412-dpr2-s1": { v138Size: "336x256", kitSize: "336x256", kitSha256: "88232b5ce851cd730948de5643b4f9ac0c0d455c9163f6599d7af9621240ea84" },
        "w412-dpr2-s2": { v138Size: "336x256", kitSize: "336x256", kitSha256: "88232b5ce851cd730948de5643b4f9ac0c0d455c9163f6599d7af9621240ea84" },
      },
    },
    { ruling: "A20 B5: on a coarse pointer v1.38's hit-area rule (mobile.css:243) makes the root 120.5 px tall; the kit keeps the exact 4:3 box (j3w1 rule 223), so the bottom edge's row differs", touch: true, part: "root", property: "height", v138: 120.5, kit: 120 },
    {
      ruling: "A20 B5: on a coarse pointer v1.38's hit-area rule (mobile.css:243) makes the root 120.5 px tall; the kit keeps the exact 4:3 box (j3w1 rule 223), so the bottom edge's row differs",
      state: "rest",
      touch: true,
      pixels: {
        "w412-touch-dpr1.25-s1": { v138Size: "210x160", kitSize: "210x160", kitSha256: "532af88d64647a631f27e0bb8f354eaea411f0af85e96874976ec742cedc3054", changed: 197 },
        "w412-touch-dpr1.25-s2": { v138Size: "210x160", kitSize: "210x160", kitSha256: "2e447e93032c684c05849ec869219ed61aa47580ca1ca926346b6c78fe0494e9", changed: 394 },
        "w412-touch-dpr1.5-s0.8": { v138Size: "252x192", kitSize: "252x192", kitSha256: "5bd00a2e29f4edf9c884a5f5d42dfce1fb8f9fe516756448b501b579497e4def", changed: 237 },
        "w412-touch-dpr1.5-s2": { v138Size: "252x192", kitSize: "252x192", kitSha256: "f2081eb6496da75ccf8776df9febcc9860cfd4ce1189c13460e0adc76b88f220", changed: 237 },
      },
    },
    {
      ruling: "A20 B5: on a coarse pointer v1.38's hit-area rule (mobile.css:243) makes the root 120.5 px tall; the kit keeps the exact 4:3 box (j3w1 rule 223), so the bottom edge's row differs",
      state: "hover",
      touch: true,
      pixels: {
        "w412-touch-dpr1.25-s1": { v138Size: "210x160", kitSize: "210x160", kitSha256: "532af88d64647a631f27e0bb8f354eaea411f0af85e96874976ec742cedc3054", changed: 197 },
        "w412-touch-dpr1.25-s2": { v138Size: "210x160", kitSize: "210x160", kitSha256: "2e447e93032c684c05849ec869219ed61aa47580ca1ca926346b6c78fe0494e9", changed: 394 },
        "w412-touch-dpr1.5-s0.8": { v138Size: "252x192", kitSize: "252x192", kitSha256: "5bd00a2e29f4edf9c884a5f5d42dfce1fb8f9fe516756448b501b579497e4def", changed: 237 },
        "w412-touch-dpr1.5-s2": { v138Size: "252x192", kitSize: "252x192", kitSha256: "f2081eb6496da75ccf8776df9febcc9860cfd4ce1189c13460e0adc76b88f220", changed: 237 },
      },
    },
    {
      ruling: "A20 B5: on a coarse pointer v1.38's hit-area rule (mobile.css:243) makes the root 120.5 px tall; the kit keeps the exact 4:3 box (j3w1 rule 223), so the bottom edge's row differs",
      state: "focus",
      touch: true,
      pixels: {
        "w412-touch-dpr1.25-s1": { v138Size: "210x160", kitSize: "210x160", kitSha256: "4d8c574c55a2f95791e901d8d1474f7059e3a2f437125b44bec798a15d2f14a7", changed: 197 },
        "w412-touch-dpr1.25-s2": { v138Size: "210x160", kitSize: "210x160", kitSha256: "7579ebdf6dd3d72d1f3bb276cd4f23ff35aa347f39be7a13999a02d9c82529b6", changed: 394 },
        "w412-touch-dpr1.5-s0.8": { v138Size: "252x192", kitSize: "252x192", kitSha256: "b419e57df2396462ff512e6d05d984348a3d8408495a5690af954c22d04c1978", changed: 237 },
        "w412-touch-dpr1.5-s2": { v138Size: "252x192", kitSize: "252x192", kitSha256: "828d3012464379a22d2329a54b981302adf88d66dbe1cd261c500113c76dd8e3", changed: 237 },
      },
    },
  ],
};
