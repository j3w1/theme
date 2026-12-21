// J3Button against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 1 (j3w1/theme#200): every level at rest, hover, focus-visible and pressed, disabled, loading, the
// with-icon and icon-only forms, and the row look (A18 B1).
// Specimens are the real buttons of the v1.38 j3button page (#j3button), never a constructed copy, in their own
// contexts (A15): #examples is not a docs-page container, and its only rules on a button are the start alignment and
// max-width of .case-example > .btn, which the kit holder applies too.
// - Variants: the four levels in a cluster with 8 px gaps (primary with the save icon, danger with the trash icon),
//   so each is in a row (in-action-row) and shows the row look; driven at rest, hover, focus and pressed.
// - With an icon: a secondary button with the download icon, alone, so it shows the standalone look.
// - Standalone primary: the States card's Default specimen (.state-render, html:5826 justify-self:start and
//   max-width:100%, layout only, as for J3Thumbnail). The held copies and the anatomy figure (.hold-*) are not compared.
// - Busy: the four levels and an icon-only secondary in a row, at rest, hover, focus and pressed (a busy button keeps
//   its level's look, its row look and its tertiary arc in the label colour). The arc's turn is one infinite
//   animation; the tool's screenshot cancels it to its first frame on both sides and the kit stops it under the run's
//   reduced motion, so the crop compares the arc at its start position and the values compare the root.
// - Disabled: the four levels and an icon-only secondary in a row, at rest and under the pointer (A18 B2). A disabled
//   button takes no focus and no press.
// The page has no enabled icon-only J3Button: its enabled icon-only buttons sit in the code bars (.source-bar
// .code-actions), whose rules make them 20 px squares, so they are not specimens. The icon-only form is compared busy
// and disabled. The pressed drive is the tool's held mouse button; Space held, busy or not, is in button.spec.mjs.
const examples = "#examples .case-example";
const variants = `${examples} > div.j3-cluster:nth-of-type(1)`;
const busy = `${examples} > div.j3-cluster:nth-of-type(2)`;
const disabled = `${examples} > div.j3-cluster:nth-of-type(3)`;
const B2 = "A18 B2: a disabled button keeps its look under the pointer";
const levels = ["primary", "secondary", "tertiary", "danger"];
const live = ["rest", "hover", "focus", "pressed"];

const inventory = { rest: "Default", hover: "Hover", focus: "Focus-visible", pressed: "Pressed" };
const states = {};
const add = (name, label, drive, v138, kit) => { states[name] = { inventory: label, drive, v138, kit }; };
for (const level of levels) {
  for (const drive of live) add(`row-${level}-${drive}`, `${inventory[drive]}, ${level}, in a row`, drive, `${variants} > .btn.${level}`, `#pb-row-${level}`);
}
for (const drive of live) {
  add(`alone-secondary-${drive}`, `${inventory[drive]}, secondary with an icon, standalone`, drive, `${examples} > button.btn.secondary`, "#pb-alone-secondary");
  add(`alone-primary-${drive}`, `${inventory[drive]}, primary, standalone`, drive,
    "#states .state-render:not(.hold-hover, .hold-focus, .hold-pressed) > .btn.primary", "#pb-alone-primary");
}
for (const level of levels) {
  add(`busy-${level}`, `Loading, ${level}, in a row`, "rest", `${busy} > .btn.${level}:not(.icon-only)`, `#pb-busy-${level}`);
  for (const drive of live.slice(1)) {
    add(`busy-${level}-${drive}`, `Loading, ${inventory[drive]}, ${level}, in a row`, drive, `${busy} > .btn.${level}:not(.icon-only)`, `#pb-busy-${level}`);
  }
}
add("busy-icon-only", "Loading, icon-only secondary, in a row", "rest", `${busy} > .btn.secondary.icon-only`, "#pb-busy-icon");
for (const drive of live.slice(1)) {
  add(`busy-icon-only-${drive}`, `Loading, ${inventory[drive]}, icon-only secondary, in a row`, drive, `${busy} > .btn.secondary.icon-only`, "#pb-busy-icon");
}
for (const level of levels) {
  for (const drive of ["rest", "hover"]) {
    add(`disabled-${level}-${drive}`, `Disabled${drive === "hover" ? " under the pointer" : ""}, ${level}, in a row`, drive,
      `${disabled} > .btn.${level}:not(.icon-only)`, `#pb-disabled-${level}`);
  }
}
for (const drive of ["rest", "hover"]) {
  add(`disabled-icon-only-${drive}`, `Disabled${drive === "hover" ? " under the pointer" : ""}, icon-only secondary, in a row`, drive,
    `${disabled} > .btn.secondary.icon-only`, "#pb-disabled-icon");
}

export default {
  id: "j3button",
  route: "/components/j3button/",
  v138: { hash: "j3button" },
  kit: {
    // The v1.38 specimens' own markup is rebuilt there with J3Button, with their labels and icons.
    fixture: "/tests/browser/parity-button.ts",
    component: "J3Button",
    props: {},
  },
  parts: { root: ":scope" },
  states,
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  // A18 B2: v1.38's .btn:disabled:hover turns a disabled secondary or danger label rose under the pointer (a mockup
  // leak); the kit keeps the disabled look, as spec button.states says (no fill or hover when disabled).
  allow: [
    ...["disabled-secondary-hover", "disabled-icon-only-hover"].map(state => ({
      id: `a18-b2-${state}-color`,
      ruling: B2,
      cause: `Disabled ${state === "disabled-icon-only-hover" ? "icon-only secondary" : "secondary"} button keeps its rest label colour under hover instead of v1.38's leaked rose hover colour.`,
      removalTrigger: "permanent",
      state,
      part: "root",
      property: "color",
      v138: "rgb(233, 148, 153)",
      kit: "rgb(255, 162, 167)",
    })),
    {
      id: "a18-b2-disabled-danger-hover-color",
      ruling: B2,
      cause: "Disabled danger button keeps its rest danger label colour under hover instead of v1.38's leaked rose hover colour.",
      removalTrigger: "permanent",
      state: "disabled-danger-hover",
      part: "root",
      property: "color",
      v138: "rgb(233, 148, 153)",
      kit: "rgb(240, 113, 120)",
    },
    // The same rose label in the crop, pinned at every profile where the label colour differs (no touch profile:
    // v1.38's rule needs a hovering pointer). With D-061 the labels measure the same, so labelled crops are pinned
    // like the icon-only one. Raster-only differences at non-integer DPR are A48's, not pins.
    {
      id: "a18-b2-disabled-icon-only-hover-pixels",
      ruling: B2,
      cause: "Disabled icon-only secondary button keeps its rest label colour under hover instead of v1.38's rose hover colour (v138Sha256 backfill tracked in #337).",
      removalTrigger: 337,
      state: "disabled-icon-only-hover",
      pixels: {
      "w1024-dpr1-s0.8": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1024-dpr1-s1": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1024-dpr1-s2": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1024-dpr1.25-s0.8": { v138Size: "50x50", kitSize: "50x50", kitSha256: "7b3747d07904fdbabb9a1c97533aeb0f1fc5a18dae33096cd80413c8a4ba4169" },
      "w1024-dpr1.25-s1": { v138Size: "50x50", kitSize: "50x50", kitSha256: "932cfa911aabd7e4d1163a719b07696036fba1f4ae2c6e6171eb10d0a7878005" },
      "w1024-dpr1.25-s2": { v138Size: "50x50", kitSize: "50x50", kitSha256: "1d3620c0cdefda2d64082e82992bb45ea2835bc5c8e7c003083aaf531966852f" },
      "w1024-dpr1.5-s0.8": { v138Size: "60x60", kitSize: "60x60", kitSha256: "4895b386f9de3b4d8ebab54a43e52d231dd873e7c315a4dee0b600451f3b90a4" },
      "w1024-dpr1.5-s1": { v138Size: "60x60", kitSize: "60x60", kitSha256: "d0a380fcb04b7847be77079a5637622c11c89cbdf7c64524eac4b4925c594298" },
      "w1024-dpr1.5-s2": { v138Size: "60x60", kitSize: "60x60", kitSha256: "2e5944cd0fbfb9c35c68ad59ddcf9f1abd6dc2324d35d32681e2a5882368dd69" },
      "w1024-dpr2-s0.8": { v138Size: "80x80", kitSize: "80x80", kitSha256: "f4b0e3603ef83c1db09edaaef6e241ace096e83528e4a6be0792842ed527aa75" },
      "w1024-dpr2-s1": { v138Size: "80x80", kitSize: "80x80", kitSha256: "68df17a0773859c491e53eb0f8472e6c7149feb6747af7e94fd2dfdca12fd57b" },
      "w1024-dpr2-s2": { v138Size: "80x80", kitSize: "80x80", kitSha256: "b8407c2f9cdcf862b102b4e37982932bc483f0e09317c131e005faa2da948650" },
      "w1280-dpr1-s0.8": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1280-dpr1-s1": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1280-dpr1-s2": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1280-dpr1.25-s0.8": { v138Size: "50x50", kitSize: "50x50", kitSha256: "6782bb37834b53ed7f1438aa55f6dad7f6f3429ca75f4ebb1296f330fc1df401" },
      "w1280-dpr1.25-s1": { v138Size: "50x50", kitSize: "50x50", kitSha256: "5ee9f35358e4ad2189a1c1cea4e4666269dcdd76b385b3c40d493bc5a0f4aac1" },
      "w1280-dpr1.25-s2": { v138Size: "50x50", kitSize: "50x50", kitSha256: "a20b1336ce708828b349ab7bdcfdec9ac50834d7e484b67b98ff22e1f263ce07" },
      "w1280-dpr1.5-s0.8": { v138Size: "60x60", kitSize: "60x60", kitSha256: "1d54a06e38fa7089a723fc35f4130f5d6e4976f0b46cedad0fc24f49b6904b0b" },
      "w1280-dpr1.5-s1": { v138Size: "60x60", kitSize: "60x60", kitSha256: "d856f9988f8912fb5f3b1a739d9f7d96a45815d98b4a6813f5d08509f6ba11f4" },
      "w1280-dpr1.5-s2": { v138Size: "60x60", kitSize: "60x60", kitSha256: "2e5944cd0fbfb9c35c68ad59ddcf9f1abd6dc2324d35d32681e2a5882368dd69" },
      "w1280-dpr2-s0.8": { v138Size: "80x80", kitSize: "80x80", kitSha256: "462436b7bd1bdceb9d1571c98c82d648147bca77e388bf663647ba97f689599d" },
      "w1280-dpr2-s1": { v138Size: "80x80", kitSize: "80x80", kitSha256: "ae6e191d3d0f7bd0646e619372a8048e9e05a8396fa7640887ad0620c386607c" },
      "w1280-dpr2-s2": { v138Size: "80x80", kitSize: "80x80", kitSha256: "b8407c2f9cdcf862b102b4e37982932bc483f0e09317c131e005faa2da948650" },
      "w1440-dpr1-s0.8": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1440-dpr1-s1": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1440-dpr1-s2": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1440-dpr1.25-s0.8": { v138Size: "50x50", kitSize: "50x50", kitSha256: "698f01eb43410fdc693d88074be9bf5c074e8427945557bf57d221790c14218f" },
      "w1440-dpr1.25-s1": { v138Size: "50x50", kitSize: "50x50", kitSha256: "5ee9f35358e4ad2189a1c1cea4e4666269dcdd76b385b3c40d493bc5a0f4aac1" },
      "w1440-dpr1.25-s2": { v138Size: "50x50", kitSize: "50x50", kitSha256: "a20b1336ce708828b349ab7bdcfdec9ac50834d7e484b67b98ff22e1f263ce07" },
      "w1440-dpr1.5-s0.8": { v138Size: "60x60", kitSize: "60x60", kitSha256: "1d54a06e38fa7089a723fc35f4130f5d6e4976f0b46cedad0fc24f49b6904b0b" },
      "w1440-dpr1.5-s1": { v138Size: "60x60", kitSize: "60x60", kitSha256: "d856f9988f8912fb5f3b1a739d9f7d96a45815d98b4a6813f5d08509f6ba11f4" },
      "w1440-dpr1.5-s2": { v138Size: "60x60", kitSize: "60x60", kitSha256: "2e5944cd0fbfb9c35c68ad59ddcf9f1abd6dc2324d35d32681e2a5882368dd69" },
      "w1440-dpr2-s0.8": { v138Size: "80x80", kitSize: "80x80", kitSha256: "cf0453a7e6cd4a77858a1a3f5c0c2b2a265d7f00272569a14ca584dda9d6151c" },
      "w1440-dpr2-s1": { v138Size: "80x80", kitSize: "80x80", kitSha256: "ae6e191d3d0f7bd0646e619372a8048e9e05a8396fa7640887ad0620c386607c" },
      "w1440-dpr2-s2": { v138Size: "80x80", kitSize: "80x80", kitSha256: "b8407c2f9cdcf862b102b4e37982932bc483f0e09317c131e005faa2da948650" },
      "w412-dpr1-s0.8": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w412-dpr1-s1": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w412-dpr1-s2": { v138Size: "40x40", kitSize: "40x40", kitSha256: "2bc9ada7b1746ea75a50d6f3d6bf98fee84f29571af798270f07bed67fbf77be" },
      "w412-dpr1.25-s0.8": { v138Size: "50x50", kitSize: "50x50", kitSha256: "3d9984cf8ae272c2d6b6ed3c8c51b13b31ca290e9ab5b6f1bd73956657d2fee5" },
      "w412-dpr1.25-s1": { v138Size: "50x50", kitSize: "50x50", kitSha256: "5029df21f6be72c62948d8c85ae10a397bd3d21ee4f417c6671ea864efdfdb4e" },
      "w412-dpr1.25-s2": { v138Size: "50x50", kitSize: "50x50", kitSha256: "d6c8236e90b4b4dd2d560e30a2b663161370232f6cfe05073ff9efc8c05015c4" },
      "w412-dpr1.5-s0.8": { v138Size: "60x60", kitSize: "60x60", kitSha256: "f8540a334a13eab9b955b631edff2e1e4d7a1d01325e897f42bd7462fbf29705" },
      "w412-dpr1.5-s1": { v138Size: "60x60", kitSize: "60x60", kitSha256: "dd85c6b399c0b8d609691b33a42fdcc9f34ec91015451b86ed1b44058c492f3a" },
      "w412-dpr1.5-s2": { v138Size: "60x60", kitSize: "60x60", kitSha256: "79aecb2885085fc623d904f71f677a0184c4e6189ca27180ff04dddec251bdc3" },
      "w412-dpr2-s0.8": { v138Size: "80x80", kitSize: "80x80", kitSha256: "b8407c2f9cdcf862b102b4e37982932bc483f0e09317c131e005faa2da948650" },
      "w412-dpr2-s1": { v138Size: "80x80", kitSize: "80x80", kitSha256: "3e3340484afcb849b3280cb9332548d7342d30715bcf656eeccd9768984b45b5" },
      "w412-dpr2-s2": { v138Size: "80x80", kitSize: "80x80", kitSha256: "c7c969065b4ea71012dc76c9d1c6dcb966d3c9c0ee7323e059798ee2bbb26bbd" },
    } },
    {
      id: "a18-b2-disabled-secondary-hover-pixels",
      // A96: #430's clipping A78 label span moved the kit hash by antialiasing only, with equal label values and
      // rects, at w1024-dpr1.25-s1, w1024-dpr1.25-s2, w1024-dpr1.5-s1, w1280-dpr1.25-s1, w1280-dpr1.25-s2, w1280-dpr1.5-s1, w1440-dpr1.25-s1, w1440-dpr1.5-s1, w412-dpr1.25-s1, w412-dpr1.25-s2, w412-dpr1.5-s1. Those kitSha256 values were re-pinned from hosted runs that repeat byte for byte.
      // When #337 drops this entry, any residue there with equal values and rects joins the A96 entry (A96).
      ruling: B2,
      cause: "Disabled secondary button keeps its rest label colour under hover instead of v1.38's rose hover colour (v138Sha256 backfill tracked in #337).",
      removalTrigger: 337,
      state: "disabled-secondary-hover",
      pixels: {
      "w1024-dpr1-s0.8": { v138Size: "68x32", kitSize: "68x32", kitSha256: "f1de822a59219027d8e37c1b644f333aec7bb07b105d082df284357e0fc48327" },
      "w1024-dpr1-s1": { v138Size: "75x32", kitSize: "75x32", kitSha256: "b38079bd3303cd1494490812eb802b7bfa55f09473a4a29ee94f58d6d9fb7678" },
      "w1024-dpr1-s2": { v138Size: "124x32", kitSize: "124x32", kitSha256: "b0bf344285c924e6a3fae541fb6b0a21d4fa259410ff8f7dcab7a0aab9f4f629" },
      "w1024-dpr1.25-s0.8": { v138Size: "85x40", kitSize: "85x40", kitSha256: "e4cdd8ea544f1c033420518f67ba3519cc5699176eeab8146af7a2b121ebe100" },
      "w1024-dpr1.25-s1": { v138Size: "94x40", kitSize: "94x40", kitSha256: "878548cbfb4d63456a4fa223252ac3362f5a9061508a61c907fb5c2c53d7286b" },
      "w1024-dpr1.25-s2": { v138Size: "155x40", kitSize: "155x40", kitSha256: "ca2e3cda01cb58dc53ffa03e68078b9f3fdd3ddcd6cf782dd63483abc28d7e3c" },
      "w1024-dpr1.5-s0.8": { v138Size: "102x48", kitSize: "102x48", kitSha256: "cc844c8c7e7e1a053120c79369a4aeca9ccbe107c2e9ef49ae61fad006b0fae8" },
      "w1024-dpr1.5-s1": { v138Size: "113x48", kitSize: "113x48", kitSha256: "a09d454b1f4dfdb836cb0c4a7f3f9b9b1a830f4062542f02a9ae71269cc09621" },
      "w1024-dpr1.5-s2": { v138Size: "186x48", kitSize: "186x48", kitSha256: "43915134ba4a3d3b57f24f2a764f5929112342d87c5b2715b8d22b6afbb968d0" },
      "w1024-dpr2-s0.8": { v138Size: "136x64", kitSize: "136x64", kitSha256: "6f53b86db6921bbb25a1d2ec2f6ee5cc4953b385418d3660b737ea466ebfb8fa" },
      "w1024-dpr2-s1": { v138Size: "150x64", kitSize: "150x64", kitSha256: "2041990c63f392ebaebfc3e8f859a4f5da007fe668e7d14b1c2e27678b48c227" },
      "w1024-dpr2-s2": { v138Size: "248x64", kitSize: "248x64", kitSha256: "75f9665fe8f2ff7c36e234a37aa924eaaf62ffbea782d34d8587c9dff6032564" },
      "w1280-dpr1-s0.8": { v138Size: "68x32", kitSize: "68x32", kitSha256: "f1de822a59219027d8e37c1b644f333aec7bb07b105d082df284357e0fc48327" },
      "w1280-dpr1-s1": { v138Size: "75x32", kitSize: "75x32", kitSha256: "b38079bd3303cd1494490812eb802b7bfa55f09473a4a29ee94f58d6d9fb7678" },
      "w1280-dpr1-s2": { v138Size: "124x32", kitSize: "124x32", kitSha256: "b0bf344285c924e6a3fae541fb6b0a21d4fa259410ff8f7dcab7a0aab9f4f629" },
      "w1280-dpr1.25-s0.8": { v138Size: "85x40", kitSize: "85x40", kitSha256: "9f67583738acfe1f0e6860d6e669c5b28e1cd2cea1af700c4e2bd7839964b879" },
      "w1280-dpr1.25-s1": { v138Size: "94x40", kitSize: "94x40", kitSha256: "f13475b975c944bb1768e7a49a96d1fcf7756eb7d8eb3e0488c75c97f0a32465" },
      "w1280-dpr1.25-s2": { v138Size: "155x40", kitSize: "155x40", kitSha256: "685a394244dfc35ee3355d31c5e90f2ae9c30ffd225e58d9f40849ad2fc8fcd5" },
      "w1280-dpr1.5-s0.8": { v138Size: "102x48", kitSize: "102x48", kitSha256: "cc844c8c7e7e1a053120c79369a4aeca9ccbe107c2e9ef49ae61fad006b0fae8" },
      "w1280-dpr1.5-s1": { v138Size: "113x48", kitSize: "113x48", kitSha256: "a09d454b1f4dfdb836cb0c4a7f3f9b9b1a830f4062542f02a9ae71269cc09621" },
      "w1280-dpr1.5-s2": { v138Size: "186x48", kitSize: "186x48", kitSha256: "43915134ba4a3d3b57f24f2a764f5929112342d87c5b2715b8d22b6afbb968d0" },
      "w1280-dpr2-s0.8": { v138Size: "136x64", kitSize: "136x64", kitSha256: "6f53b86db6921bbb25a1d2ec2f6ee5cc4953b385418d3660b737ea466ebfb8fa" },
      "w1280-dpr2-s1": { v138Size: "150x64", kitSize: "150x64", kitSha256: "2041990c63f392ebaebfc3e8f859a4f5da007fe668e7d14b1c2e27678b48c227" },
      "w1280-dpr2-s2": { v138Size: "248x64", kitSize: "248x64", kitSha256: "75f9665fe8f2ff7c36e234a37aa924eaaf62ffbea782d34d8587c9dff6032564" },
      "w1440-dpr1-s0.8": { v138Size: "68x32", kitSize: "68x32", kitSha256: "f1de822a59219027d8e37c1b644f333aec7bb07b105d082df284357e0fc48327" },
      "w1440-dpr1-s1": { v138Size: "75x32", kitSize: "75x32", kitSha256: "b38079bd3303cd1494490812eb802b7bfa55f09473a4a29ee94f58d6d9fb7678" },
      "w1440-dpr1-s2": { v138Size: "124x32", kitSize: "124x32", kitSha256: "b0bf344285c924e6a3fae541fb6b0a21d4fa259410ff8f7dcab7a0aab9f4f629" },
      "w1440-dpr1.25-s0.8": { v138Size: "85x40", kitSize: "85x40", kitSha256: "5920a940b509db4e78679e8353bb4b395e5a6ea6966ab050b1c5be4e2cac8e10" },
      "w1440-dpr1.25-s1": { v138Size: "94x40", kitSize: "94x40", kitSha256: "f13475b975c944bb1768e7a49a96d1fcf7756eb7d8eb3e0488c75c97f0a32465" },
      "w1440-dpr1.25-s2": { v138Size: "155x40", kitSize: "155x40", kitSha256: "a7bd3c2a25f198ad3b656194fe4f6954022d6b6c3d11d53bc86e39b7edb85f58" },
      "w1440-dpr1.5-s0.8": { v138Size: "102x48", kitSize: "102x48", kitSha256: "cc844c8c7e7e1a053120c79369a4aeca9ccbe107c2e9ef49ae61fad006b0fae8" },
      "w1440-dpr1.5-s1": { v138Size: "113x48", kitSize: "113x48", kitSha256: "a09d454b1f4dfdb836cb0c4a7f3f9b9b1a830f4062542f02a9ae71269cc09621" },
      "w1440-dpr1.5-s2": { v138Size: "186x48", kitSize: "186x48", kitSha256: "6ba9b8ad4e791a278fda53a8b7a1107a3bc64e5ca9ef99f7ec3b5580a0d701c3" },
      "w1440-dpr2-s0.8": { v138Size: "136x64", kitSize: "136x64", kitSha256: "6f53b86db6921bbb25a1d2ec2f6ee5cc4953b385418d3660b737ea466ebfb8fa" },
      "w1440-dpr2-s1": { v138Size: "150x64", kitSize: "150x64", kitSha256: "f285ca8a89492e433802ec454f3b2e7155604472a27eee30166ca61bb823f5bc" },
      "w1440-dpr2-s2": { v138Size: "248x64", kitSize: "248x64", kitSha256: "75f9665fe8f2ff7c36e234a37aa924eaaf62ffbea782d34d8587c9dff6032564" },
      "w412-dpr1-s0.8": { v138Size: "68x32", kitSize: "68x32", kitSha256: "f1de822a59219027d8e37c1b644f333aec7bb07b105d082df284357e0fc48327" },
      "w412-dpr1-s1": { v138Size: "75x32", kitSize: "75x32", kitSha256: "b38079bd3303cd1494490812eb802b7bfa55f09473a4a29ee94f58d6d9fb7678" },
      "w412-dpr1-s2": { v138Size: "124x32", kitSize: "124x32", kitSha256: "b0bf344285c924e6a3fae541fb6b0a21d4fa259410ff8f7dcab7a0aab9f4f629" },
      "w412-dpr1.25-s0.8": { v138Size: "85x40", kitSize: "85x40", kitSha256: "1631c24e96c65974e5efa3bfc4fe40d295b7b345b4ef25d262212ccac2efcb1d" },
      "w412-dpr1.25-s1": { v138Size: "94x40", kitSize: "94x40", kitSha256: "c9e3969446448618bdaf26336a8a9c8a8e2645c7554c5de7cdbbf8404bc3a8ca" },
      "w412-dpr1.25-s2": { v138Size: "155x40", kitSize: "155x40", kitSha256: "e9d7d9f07d33818244d8afbbcae024dc488bcb84e0a6d8a935ccd1ed4b2a035b" },
      "w412-dpr1.5-s0.8": { v138Size: "102x48", kitSize: "102x48", kitSha256: "7e3f976b99bee4f27b68c934f313fc577f63f4c1ff81f14dc67c5d68ece8e784" },
      "w412-dpr1.5-s1": { v138Size: "113x48", kitSize: "113x48", kitSha256: "233741d718e23726c3d6434dc36b1152ff50a488ba61d1bfc29f5a2130529f39" },
      "w412-dpr1.5-s2": { v138Size: "186x48", kitSize: "186x48", kitSha256: "1ea37324e9ffd858974ddff487fb315c5dc42962e1e6fe351fee414d019bd18f" },
      "w412-dpr2-s0.8": { v138Size: "136x64", kitSize: "136x64", kitSha256: "6b945a02c1245eaca4fcef1af51f854c38d729f36e0750102ec796ec262c26d7" },
      "w412-dpr2-s1": { v138Size: "150x64", kitSize: "150x64", kitSha256: "fe366f213cdd12441f5bc92130dae3be161c1e5de556e33855dd3800ab94ecea" },
      "w412-dpr2-s2": { v138Size: "248x64", kitSize: "248x64", kitSha256: "2797cc5fa4beb40cbb50ef9f389e2ba043538806ccb3fb46ab7d98ee452f122f" },
    } },
    {
      id: "a18-b2-disabled-danger-hover-pixels",
      // A96: #430's clipping A78 label span moved the kit hash by antialiasing only, with equal label values and
      // rects, at w1024-dpr1.25-s0.8, w1280-dpr1.25-s1, w1440-dpr1.25-s1. Those kitSha256 values were re-pinned from hosted runs that repeat byte for byte.
      // When #337 drops this entry, any residue there with equal values and rects joins the A96 entry (A96).
      ruling: B2,
      cause: "Disabled danger button keeps its rest danger label colour under hover instead of v1.38's rose hover colour (v138Sha256 backfill tracked in #337).",
      removalTrigger: 337,
      state: "disabled-danger-hover",
      pixels: {
      "w1024-dpr1-s0.8": { v138Size: "62x32", kitSize: "62x32", kitSha256: "e64a0615e681cb8925860d76fa78663aee95eb9d1142600a0744c569f61f7dd7" },
      "w1024-dpr1-s1": { v138Size: "68x32", kitSize: "68x32", kitSha256: "5e88f7507b019ccfea2cf18b31b5464fc95743cfe6a6305cd02d3ad7f038f53a" },
      "w1024-dpr1-s2": { v138Size: "110x32", kitSize: "110x32", kitSha256: "b062c73591cbc04fdce0de998fe549311863da23efd167ebcb144660084c0b77" },
      "w1024-dpr1.25-s0.8": { v138Size: "78x40", kitSize: "78x40", kitSha256: "6d282f391ed08dc2fff372d8d14ad175a79c2c461dbcb8cdb13b49b1d912edb3" },
      "w1024-dpr1.25-s1": { v138Size: "85x40", kitSize: "85x40", kitSha256: "a4f4559f2fa742685d547f3a69c514cc3d66d767bb3e145b4345c89afc566e8f" },
      "w1024-dpr1.25-s2": { v138Size: "138x40", kitSize: "138x40", kitSha256: "fd4d674647ba5b81818cd927ed1da2b71fe0a5495aaa9403a47517c125a598df" },
      "w1024-dpr1.5-s0.8": { v138Size: "93x48", kitSize: "93x48", kitSha256: "3fea44876f1ca76b700a1e7b2d315f89c3c535419436748110e292634b2def28" },
      "w1024-dpr1.5-s1": { v138Size: "102x48", kitSize: "102x48", kitSha256: "c2552b1c57088cdc821f0036c22ee54c75ff288a41eafd19b56712f1dac7e5d1" },
      "w1024-dpr1.5-s2": { v138Size: "165x48", kitSize: "165x48", kitSha256: "8c516f1b6a12c89f036e605f2f47cdb322b3202e99fe3d6017b034d271275c8d" },
      "w1024-dpr2-s0.8": { v138Size: "124x64", kitSize: "124x64", kitSha256: "a99379f8cad94b8b9edf4e7300cc306fa2760babf00bd46970e42edde51b3f7b" },
      "w1024-dpr2-s1": { v138Size: "136x64", kitSize: "136x64", kitSha256: "6388daa44564fdf2bf6ed785ac69bb38bf83cd854cc9c135b8b3e49ad53a72eb" },
      "w1024-dpr2-s2": { v138Size: "220x64", kitSize: "220x64", kitSha256: "b5ae98d50e73840d2426ec95028e7d22537a8fd856a1e0f0079ee2de577d3140" },
      "w1280-dpr1-s0.8": { v138Size: "62x32", kitSize: "62x32", kitSha256: "e64a0615e681cb8925860d76fa78663aee95eb9d1142600a0744c569f61f7dd7" },
      "w1280-dpr1-s1": { v138Size: "68x32", kitSize: "68x32", kitSha256: "5e88f7507b019ccfea2cf18b31b5464fc95743cfe6a6305cd02d3ad7f038f53a" },
      "w1280-dpr1-s2": { v138Size: "110x32", kitSize: "110x32", kitSha256: "b062c73591cbc04fdce0de998fe549311863da23efd167ebcb144660084c0b77" },
      "w1280-dpr1.25-s0.8": { v138Size: "78x40", kitSize: "78x40", kitSha256: "80ea27fc1eace32e548b978347090b3a23701ac31ca086753be63be2dacbb345" },
      "w1280-dpr1.25-s1": { v138Size: "85x40", kitSize: "85x40", kitSha256: "5b61c587bd111caa14366300f9b0f578e466153ff863916865cf1db60b7e3258" },
      "w1280-dpr1.25-s2": { v138Size: "138x40", kitSize: "138x40", kitSha256: "c938679be28cba921e584fafb2b1f8245120f26f3e55e2f8ffeac7d319e6165f" },
      "w1280-dpr1.5-s0.8": { v138Size: "93x48", kitSize: "93x48", kitSha256: "ce708678c69cdadf050ba92d91acda461ae5df9f23248c276daed1bf8504425f" },
      "w1280-dpr1.5-s1": { v138Size: "102x48", kitSize: "102x48", kitSha256: "c2552b1c57088cdc821f0036c22ee54c75ff288a41eafd19b56712f1dac7e5d1" },
      "w1280-dpr1.5-s2": { v138Size: "165x48", kitSize: "165x48", kitSha256: "8c516f1b6a12c89f036e605f2f47cdb322b3202e99fe3d6017b034d271275c8d" },
      "w1280-dpr2-s0.8": { v138Size: "124x64", kitSize: "124x64", kitSha256: "a99379f8cad94b8b9edf4e7300cc306fa2760babf00bd46970e42edde51b3f7b" },
      "w1280-dpr2-s1": { v138Size: "136x64", kitSize: "136x64", kitSha256: "6388daa44564fdf2bf6ed785ac69bb38bf83cd854cc9c135b8b3e49ad53a72eb" },
      "w1280-dpr2-s2": { v138Size: "220x64", kitSize: "220x64", kitSha256: "b5ae98d50e73840d2426ec95028e7d22537a8fd856a1e0f0079ee2de577d3140" },
      "w1440-dpr1-s0.8": { v138Size: "62x32", kitSize: "62x32", kitSha256: "e64a0615e681cb8925860d76fa78663aee95eb9d1142600a0744c569f61f7dd7" },
      "w1440-dpr1-s1": { v138Size: "68x32", kitSize: "68x32", kitSha256: "5e88f7507b019ccfea2cf18b31b5464fc95743cfe6a6305cd02d3ad7f038f53a" },
      "w1440-dpr1-s2": { v138Size: "110x32", kitSize: "110x32", kitSha256: "b062c73591cbc04fdce0de998fe549311863da23efd167ebcb144660084c0b77" },
      "w1440-dpr1.25-s0.8": { v138Size: "78x40", kitSize: "78x40", kitSha256: "80ea27fc1eace32e548b978347090b3a23701ac31ca086753be63be2dacbb345" },
      "w1440-dpr1.25-s1": { v138Size: "85x40", kitSize: "85x40", kitSha256: "b83f8a068095bee2914934d94022df31a74efe8dbe81274fef6fc9bf25f4ddc9" },
      "w1440-dpr1.25-s2": { v138Size: "138x40", kitSize: "138x40", kitSha256: "367af47d66700dfc96774634453602ac71266854827ed1aea30fc6082d317a27" },
      "w1440-dpr1.5-s0.8": { v138Size: "93x48", kitSize: "93x48", kitSha256: "3fea44876f1ca76b700a1e7b2d315f89c3c535419436748110e292634b2def28" },
      "w1440-dpr1.5-s1": { v138Size: "102x48", kitSize: "102x48", kitSha256: "c2552b1c57088cdc821f0036c22ee54c75ff288a41eafd19b56712f1dac7e5d1" },
      "w1440-dpr1.5-s2": { v138Size: "165x48", kitSize: "165x48", kitSha256: "8c516f1b6a12c89f036e605f2f47cdb322b3202e99fe3d6017b034d271275c8d" },
      "w1440-dpr2-s0.8": { v138Size: "124x64", kitSize: "124x64", kitSha256: "a99379f8cad94b8b9edf4e7300cc306fa2760babf00bd46970e42edde51b3f7b" },
      "w1440-dpr2-s1": { v138Size: "136x64", kitSize: "136x64", kitSha256: "6388daa44564fdf2bf6ed785ac69bb38bf83cd854cc9c135b8b3e49ad53a72eb" },
      "w1440-dpr2-s2": { v138Size: "220x64", kitSize: "220x64", kitSha256: "b5ae98d50e73840d2426ec95028e7d22537a8fd856a1e0f0079ee2de577d3140" },
      "w412-dpr1-s0.8": { v138Size: "62x32", kitSize: "62x32", kitSha256: "e64a0615e681cb8925860d76fa78663aee95eb9d1142600a0744c569f61f7dd7" },
      "w412-dpr1-s1": { v138Size: "68x32", kitSize: "68x32", kitSha256: "5e88f7507b019ccfea2cf18b31b5464fc95743cfe6a6305cd02d3ad7f038f53a" },
      "w412-dpr1-s2": { v138Size: "110x32", kitSize: "110x32", kitSha256: "b062c73591cbc04fdce0de998fe549311863da23efd167ebcb144660084c0b77" },
      "w412-dpr1.25-s0.8": { v138Size: "78x40", kitSize: "78x40", kitSha256: "d03c8b5f79101f01b388534c88e7b344b78d9d80c3f3f32d6dcf26b20f780e31" },
      "w412-dpr1.25-s1": { v138Size: "85x40", kitSize: "85x40", kitSha256: "df030c9622001bd47b2374a0d641c30c71bece840d7ac5e73ee05ad89b12ee7d" },
      "w412-dpr1.25-s2": { v138Size: "138x40", kitSize: "138x40", kitSha256: "e47e79908aa39d3715994201f955da4f9320d50ac3d899b60ef407f7732662cb" },
      "w412-dpr1.5-s0.8": { v138Size: "93x48", kitSize: "93x48", kitSha256: "287246b31715954a7ebd08b6ec91b1d881a2e4f181c5c1628ff540d4c7fa41a0" },
      "w412-dpr1.5-s1": { v138Size: "102x48", kitSize: "102x48", kitSha256: "6e0af44384644814a08303b0967606471f3111c90ae29fcbfd6d05b58bf14b0d" },
      "w412-dpr1.5-s2": { v138Size: "165x48", kitSize: "165x48", kitSha256: "96c3e2e8a125b74e6fd9f7f6bd8b6750f084f7a4679902a0dd52c8380527345e" },
      "w412-dpr2-s0.8": { v138Size: "124x64", kitSize: "124x64", kitSha256: "9dd5a464b661a46625d0856fe726cdb61618f94e2640c26de360bfb7bca9a3f6" },
      "w412-dpr2-s1": { v138Size: "136x64", kitSize: "136x64", kitSha256: "890e70427b6faa5b60bc35c601801956b6f2b95746925c0c4ead357df14d95e1" },
      "w412-dpr2-s2": { v138Size: "220x64", kitSize: "220x64", kitSha256: "b19eb3799a13c4b778e62a8458a2d168f33bcfa6b524f875b2b8071ef29a933b" },
    } },
    // A96 (Analyst): at fractional DPR the clipping A78 label span (v1.38 clips its .label the same way) rasterises
    // the busy arc differently, with equal label and arc values and rects. Exact pins from hosted runs on b28d3a44
    // that repeat byte for byte (A54.2).
    {
      id: "a96-busy-icon-only-label-clip-pixels",
      ruling: "A96: J3Button's clipping label span rasterises differently from v1.38 at fractional DPR",
      cause: "A96: label clip layer rasterises differently at fractional DPR with equal label values and rects",
      removalTrigger: "permanent",
      state: "busy-icon-only",
      pixels: {
        "w412-dpr1.25-s2": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "04468767b23cd193902a0ac5489df8a6a91920254408ce90dfc478b0de255af7", kitSha256: "103349ff71585417e37110d9425ef3a6d2577cfb983ba9d353dbe11de07c062a", changed: 330, maxChannelDelta: 47 },
      },
    },
    {
      id: "a96-busy-icon-only-focus-label-clip-pixels",
      ruling: "A96: J3Button's clipping label span rasterises differently from v1.38 at fractional DPR",
      cause: "A96: label clip layer rasterises differently at fractional DPR with equal label values and rects",
      removalTrigger: "permanent",
      state: "busy-icon-only-focus",
      pixels: {
        "w412-dpr1.25-s2": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "78c759557a7e816a9aeea2d96a73a8da527c68f3be8f1120e41ca65ec0c61147", kitSha256: "8e389712853b5cf830e8bcd8141d2f3a8fba5e4585de82b9a7f82d308b044b0f", changed: 701, maxChannelDelta: 47 },
      },
    },
    {
      id: "a96-busy-icon-only-hover-label-clip-pixels",
      ruling: "A96: J3Button's clipping label span rasterises differently from v1.38 at fractional DPR",
      cause: "A96: label clip layer rasterises differently at fractional DPR with equal label values and rects",
      removalTrigger: "permanent",
      state: "busy-icon-only-hover",
      pixels: {
        "w412-dpr1.25-s2": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "a35b179aa7a114751ce96f3e41c088ead511b831b94328772aa7e57eafe3f669", kitSha256: "bf8444055c4f2d6b0bf6f8becce37aa7c77374455f2611fc60307f05da9f5b4e", changed: 330, maxChannelDelta: 44 },
      },
    },
    {
      id: "a96-busy-icon-only-pressed-label-clip-pixels",
      ruling: "A96: J3Button's clipping label span rasterises differently from v1.38 at fractional DPR",
      cause: "A96: label clip layer rasterises differently at fractional DPR with equal label values and rects",
      removalTrigger: "permanent",
      state: "busy-icon-only-pressed",
      pixels: {
        "w412-dpr1.25-s2": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "a35b179aa7a114751ce96f3e41c088ead511b831b94328772aa7e57eafe3f669", kitSha256: "bf8444055c4f2d6b0bf6f8becce37aa7c77374455f2611fc60307f05da9f5b4e", changed: 330, maxChannelDelta: 44 },
      },
    },
    {
      id: "a96-busy-tertiary-label-clip-pixels",
      ruling: "A96: J3Button's clipping label span rasterises differently from v1.38 at fractional DPR",
      cause: "A96: label clip layer rasterises differently at fractional DPR with equal label values and rects",
      removalTrigger: "permanent",
      state: "busy-tertiary",
      pixels: {
        "w412-dpr1.25-s2": { v138Size: "208x40", kitSize: "208x40", v138Sha256: "acb58440c708bf1c8f9095955eba8bde211ea62040719a6373bad8dce6188fbd", kitSha256: "91fe25479b41003e4413b441d6d9dd9480521a883bc3aaf4235cfa6a2bab4a06", changed: 88, maxChannelDelta: 42 },
      },
    },
    {
      id: "a96-busy-tertiary-focus-label-clip-pixels",
      ruling: "A96: J3Button's clipping label span rasterises differently from v1.38 at fractional DPR",
      cause: "A96: label clip layer rasterises differently at fractional DPR with equal label values and rects",
      removalTrigger: "permanent",
      state: "busy-tertiary-focus",
      pixels: {
        "w412-dpr1.25-s2": { v138Size: "208x40", kitSize: "208x40", v138Sha256: "c4663545b36ea28d37ac055d8b5471be0c7d54a7b24dfbb9dc71cd06973b8c70", kitSha256: "4b1cb18dcf8355761bb8e34d6d995d0b3d38bab44a11f0287b589eb6b89bfcb5", changed: 1117, maxChannelDelta: 45 },
      },
    },
    {
      id: "a96-busy-tertiary-hover-label-clip-pixels",
      ruling: "A96: J3Button's clipping label span rasterises differently from v1.38 at fractional DPR",
      cause: "A96: label clip layer rasterises differently at fractional DPR with equal label values and rects",
      removalTrigger: "permanent",
      state: "busy-tertiary-hover",
      pixels: {
        "w412-dpr1.25-s2": { v138Size: "208x40", kitSize: "208x40", v138Sha256: "f536602763666a260292673baaec7c8964f214040200005bd8f1e69737751ed5", kitSha256: "9f549276476285c183db4d18c8b1fb713b3283bd1d8fd31a51fe5761c1d0322e", changed: 880, maxChannelDelta: 42 },
      },
    },
    {
      id: "a96-busy-tertiary-pressed-label-clip-pixels",
      ruling: "A96: J3Button's clipping label span rasterises differently from v1.38 at fractional DPR",
      cause: "A96: label clip layer rasterises differently at fractional DPR with equal label values and rects",
      removalTrigger: "permanent",
      state: "busy-tertiary-pressed",
      pixels: {
        "w412-dpr1.25-s2": { v138Size: "208x40", kitSize: "208x40", v138Sha256: "f536602763666a260292673baaec7c8964f214040200005bd8f1e69737751ed5", kitSha256: "9f549276476285c183db4d18c8b1fb713b3283bd1d8fd31a51fe5761c1d0322e", changed: 880, maxChannelDelta: 42 },
      },
    },
  ],
};
