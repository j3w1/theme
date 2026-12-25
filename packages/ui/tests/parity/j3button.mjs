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
    // The whole button is one device pixel higher in v1.38: its values and rects are equal, only the scrolled layer
    // lands a row off (A175 step 3). Each passes only with 0 changed pixels after the shift.
    ...["row-primary", "row-secondary", "row-tertiary", "row-danger", "alone-secondary"].flatMap(specimen =>
      ["rest", "hover", "focus", "pressed"].map(how => ({
        id: `a54-${specimen}-${how}-w1024-dpr1-5-s2-shift`,
        ruling: "Analyst A54 + A175: 1-device-pixel vertical compositor shift at DPR 1.5 scale 2",
        cause: "At w1024 DPR 1.5 scale 2 v1.38's scrolled layer rasterises the whole button 1 device pixel higher than the kit, with equal values and rects.",
        removalTrigger: "permanent",
        state: `${specimen}-${how}`,
        width: 1024,
        dpr: 1.5,
        scale: 2,
        touch: false,
        shift: { dx: 0, dy: 1 },
      }))),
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
      cause: "Disabled icon-only secondary button keeps its rest label colour under hover instead of v1.38's rose hover colour.",
      removalTrigger: "permanent",
      state: "disabled-icon-only-hover",
      pixels: {
      "w1024-dpr1-s0.8": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "5e40cad093426d569472114be6736fcc57de068ff0a7737d9256fa614cace4c1", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1024-dpr1-s1": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "5e40cad093426d569472114be6736fcc57de068ff0a7737d9256fa614cace4c1", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1024-dpr1-s1.15": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "5e40cad093426d569472114be6736fcc57de068ff0a7737d9256fa614cace4c1", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1024-dpr1-s1.3": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "5e40cad093426d569472114be6736fcc57de068ff0a7737d9256fa614cace4c1", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1024-dpr1-s2": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "5e40cad093426d569472114be6736fcc57de068ff0a7737d9256fa614cace4c1", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1024-dpr1.25-s0.8": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "8a7b8c7f70e3e32f9dcf1a0404a49bc2641c443401d83f4a66a43732c918fa46", kitSha256: "7b3747d07904fdbabb9a1c97533aeb0f1fc5a18dae33096cd80413c8a4ba4169" },
      "w1024-dpr1.25-s1": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "fec3eb6855a1bedfa4507a10a126ca7f0df21917f18c593d88839542056a7380", kitSha256: "932cfa911aabd7e4d1163a719b07696036fba1f4ae2c6e6171eb10d0a7878005" },
      "w1024-dpr1.25-s1.15": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "b8178855ec013b9e40be7d15d62e859709090bb08317bda8d2d1aed0a4b653c7", kitSha256: "6f99720eb90695bd038e42921b30e8a2f7bef67d60d56299961b886e95930e75" },
      "w1024-dpr1.25-s1.3": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "fe589fbedba2e75223efc8c1474b67b835e58ce2f47f7b0a096228b45823535c", kitSha256: "7c871774101ac2ab489ac1555307079ccac5f756b4f1ac680aba0741687e6430" },
      "w1024-dpr1.25-s2": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "6798eca7f84edc0f1989ca64f55c522a8fbadc11d82fec6fd91936cbc93cff58", kitSha256: "1d3620c0cdefda2d64082e82992bb45ea2835bc5c8e7c003083aaf531966852f" },
      "w1024-dpr1.5-s0.8": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "dc6a5eddf08ac3c13e92db777774c0526c7e8e31245f5fe9f358b691cca53d6c", kitSha256: "4895b386f9de3b4d8ebab54a43e52d231dd873e7c315a4dee0b600451f3b90a4" },
      "w1024-dpr1.5-s1": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "eb70ff037d021fe9063b225348be9381d94cde0c9aed4da178894a110f6814ce", kitSha256: "d0a380fcb04b7847be77079a5637622c11c89cbdf7c64524eac4b4925c594298" },
      "w1024-dpr1.5-s1.15": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "858efa49e8229e49a97c4b3748d63419de0a1cde65ea7b6db6c168f49d5d4c3e", kitSha256: "2e5944cd0fbfb9c35c68ad59ddcf9f1abd6dc2324d35d32681e2a5882368dd69" },
      "w1024-dpr1.5-s1.3": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "6ce0899729085ff19de0e21a04dba01fb9544f52928bae39840e9eff1b4ca22c", kitSha256: "dd85c6b399c0b8d609691b33a42fdcc9f34ec91015451b86ed1b44058c492f3a" },
      "w1024-dpr1.5-s2": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "858efa49e8229e49a97c4b3748d63419de0a1cde65ea7b6db6c168f49d5d4c3e", kitSha256: "2e5944cd0fbfb9c35c68ad59ddcf9f1abd6dc2324d35d32681e2a5882368dd69" },
      "w1024-dpr2-s0.8": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "9074a1ba3c263d2488256c10d21d86a283f0ffeb8bd55ddcad85a7b7773cd06f", kitSha256: "f4b0e3603ef83c1db09edaaef6e241ace096e83528e4a6be0792842ed527aa75" },
      "w1024-dpr2-s1": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "185a17f6d345470bb6737658371fde852bc495288317ff2b0ff1ca0a5fabb8c2", kitSha256: "68df17a0773859c491e53eb0f8472e6c7149feb6747af7e94fd2dfdca12fd57b" },
      "w1024-dpr2-s1.15": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "9074a1ba3c263d2488256c10d21d86a283f0ffeb8bd55ddcad85a7b7773cd06f", kitSha256: "f4b0e3603ef83c1db09edaaef6e241ace096e83528e4a6be0792842ed527aa75" },
      "w1024-dpr2-s1.3": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "4559da05b783f3097e1cf495076a6694fd17faff784505df6c356e2f7b26770b", kitSha256: "b8407c2f9cdcf862b102b4e37982932bc483f0e09317c131e005faa2da948650" },
      "w1024-dpr2-s2": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "4559da05b783f3097e1cf495076a6694fd17faff784505df6c356e2f7b26770b", kitSha256: "b8407c2f9cdcf862b102b4e37982932bc483f0e09317c131e005faa2da948650" },
      "w1280-dpr1-s0.8": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "5e40cad093426d569472114be6736fcc57de068ff0a7737d9256fa614cace4c1", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1280-dpr1-s1": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "5e40cad093426d569472114be6736fcc57de068ff0a7737d9256fa614cace4c1", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1280-dpr1-s1.15": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "5e40cad093426d569472114be6736fcc57de068ff0a7737d9256fa614cace4c1", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1280-dpr1-s1.3": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "5e40cad093426d569472114be6736fcc57de068ff0a7737d9256fa614cace4c1", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1280-dpr1-s2": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "5e40cad093426d569472114be6736fcc57de068ff0a7737d9256fa614cace4c1", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1280-dpr1.25-s0.8": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "849edc1b6f8f37f7314491f947be561fe726b8c4afbaf9663596256ed87659fb", kitSha256: "6782bb37834b53ed7f1438aa55f6dad7f6f3429ca75f4ebb1296f330fc1df401" },
      "w1280-dpr1.25-s1": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "8a797a6c029349461e55fb5f85d84302406c7b4504dda41abe419659f7716738", kitSha256: "5ee9f35358e4ad2189a1c1cea4e4666269dcdd76b385b3c40d493bc5a0f4aac1" },
      "w1280-dpr1.25-s1.15": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "6798eca7f84edc0f1989ca64f55c522a8fbadc11d82fec6fd91936cbc93cff58", kitSha256: "1d3620c0cdefda2d64082e82992bb45ea2835bc5c8e7c003083aaf531966852f" },
      "w1280-dpr1.25-s1.3": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "0d076b459b089d5cb4d9dbcd447da856c4e2eac79ffa8d093a62b55dcb8f4b0d", kitSha256: "569a4e3f7531402f8093c3174650eba42c87079e63bb2bc07c1793b65e1d22d1" },
      "w1280-dpr1.25-s2": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "bd7ccd01ddd8a788a3071caabfb0f2103a1f21982f5344d964c287e4e96e5471", kitSha256: "a20b1336ce708828b349ab7bdcfdec9ac50834d7e484b67b98ff22e1f263ce07" },
      "w1280-dpr1.5-s0.8": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "27ffa3ec327dde721aba979b95b327c3e0d7c841c6a02941e44764003b1d1c8f", kitSha256: "1d54a06e38fa7089a723fc35f4130f5d6e4976f0b46cedad0fc24f49b6904b0b" },
      "w1280-dpr1.5-s1": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "03f54eab52f206398327e2cd6a03e34456d4ce67644878f7ff9c965a6e9c87ec", kitSha256: "d856f9988f8912fb5f3b1a739d9f7d96a45815d98b4a6813f5d08509f6ba11f4" },
      "w1280-dpr1.5-s1.15": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "858efa49e8229e49a97c4b3748d63419de0a1cde65ea7b6db6c168f49d5d4c3e", kitSha256: "2e5944cd0fbfb9c35c68ad59ddcf9f1abd6dc2324d35d32681e2a5882368dd69" },
      "w1280-dpr1.5-s1.3": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "6ce0899729085ff19de0e21a04dba01fb9544f52928bae39840e9eff1b4ca22c", kitSha256: "dd85c6b399c0b8d609691b33a42fdcc9f34ec91015451b86ed1b44058c492f3a" },
      "w1280-dpr1.5-s2": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "858efa49e8229e49a97c4b3748d63419de0a1cde65ea7b6db6c168f49d5d4c3e", kitSha256: "2e5944cd0fbfb9c35c68ad59ddcf9f1abd6dc2324d35d32681e2a5882368dd69" },
      "w1280-dpr2-s0.8": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "631e1af2f02046846f07827f2fbaa3954c772b64b98a7c9d6b12619b2baba91d", kitSha256: "462436b7bd1bdceb9d1571c98c82d648147bca77e388bf663647ba97f689599d" },
      "w1280-dpr2-s1": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "41f4934f8609ceb6fe60cda3be1aa4e9cedb7450185f25c68b6e7e300a360d16", kitSha256: "ae6e191d3d0f7bd0646e619372a8048e9e05a8396fa7640887ad0620c386607c" },
      "w1280-dpr2-s1.15": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "9074a1ba3c263d2488256c10d21d86a283f0ffeb8bd55ddcad85a7b7773cd06f", kitSha256: "f4b0e3603ef83c1db09edaaef6e241ace096e83528e4a6be0792842ed527aa75" },
      "w1280-dpr2-s1.3": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "4559da05b783f3097e1cf495076a6694fd17faff784505df6c356e2f7b26770b", kitSha256: "b8407c2f9cdcf862b102b4e37982932bc483f0e09317c131e005faa2da948650" },
      "w1280-dpr2-s2": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "4559da05b783f3097e1cf495076a6694fd17faff784505df6c356e2f7b26770b", kitSha256: "b8407c2f9cdcf862b102b4e37982932bc483f0e09317c131e005faa2da948650" },
      "w1440-dpr1-s0.8": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "5e40cad093426d569472114be6736fcc57de068ff0a7737d9256fa614cace4c1", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1440-dpr1-s1": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "5e40cad093426d569472114be6736fcc57de068ff0a7737d9256fa614cace4c1", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1440-dpr1-s1.15": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "5afa335524710267537d9cbd009f15f4b36727d5cbd4e38bf9f3242983c979b0", kitSha256: "c07e51e3a3deb65cf2c92dc6608dd9ad0dce9ddd44135ce515ec6c61525a59b3" },
      "w1440-dpr1-s1.3": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "5e40cad093426d569472114be6736fcc57de068ff0a7737d9256fa614cace4c1", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1440-dpr1-s2": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "5e40cad093426d569472114be6736fcc57de068ff0a7737d9256fa614cace4c1", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1440-dpr1.25-s0.8": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "3203766e23127e2076a2b421e316e9c4cd199f03f397975e77202ee063e2b935", kitSha256: "698f01eb43410fdc693d88074be9bf5c074e8427945557bf57d221790c14218f" },
      "w1440-dpr1.25-s1": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "8a797a6c029349461e55fb5f85d84302406c7b4504dda41abe419659f7716738", kitSha256: "5ee9f35358e4ad2189a1c1cea4e4666269dcdd76b385b3c40d493bc5a0f4aac1" },
      "w1440-dpr1.25-s1.15": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "6798eca7f84edc0f1989ca64f55c522a8fbadc11d82fec6fd91936cbc93cff58", kitSha256: "1d3620c0cdefda2d64082e82992bb45ea2835bc5c8e7c003083aaf531966852f" },
      "w1440-dpr1.25-s1.3": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "980d549c6f510a9188431adc1dd388ed5af711842209fc8e0420598d71df83ee", kitSha256: "79f1baa1c1f2dfcfff1cdcc0f85995063898a9612cbf5d626cd8906bb804cd00" },
      "w1440-dpr1.25-s2": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "bd7ccd01ddd8a788a3071caabfb0f2103a1f21982f5344d964c287e4e96e5471", kitSha256: "a20b1336ce708828b349ab7bdcfdec9ac50834d7e484b67b98ff22e1f263ce07" },
      "w1440-dpr1.5-s0.8": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "27ffa3ec327dde721aba979b95b327c3e0d7c841c6a02941e44764003b1d1c8f", kitSha256: "1d54a06e38fa7089a723fc35f4130f5d6e4976f0b46cedad0fc24f49b6904b0b" },
      "w1440-dpr1.5-s1": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "03f54eab52f206398327e2cd6a03e34456d4ce67644878f7ff9c965a6e9c87ec", kitSha256: "d856f9988f8912fb5f3b1a739d9f7d96a45815d98b4a6813f5d08509f6ba11f4" },
      "w1440-dpr1.5-s1.15": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "f7a936ce8a8e93f8fb0c1253875c5eb8e69162ccb01d31e6a9cf05dc51da7b39", kitSha256: "970ed18c0c2b079d1e19df83d7aeba186a16cb17c05662eb03d0e1f4834a2c51" },
      "w1440-dpr1.5-s1.3": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "6ce0899729085ff19de0e21a04dba01fb9544f52928bae39840e9eff1b4ca22c", kitSha256: "dd85c6b399c0b8d609691b33a42fdcc9f34ec91015451b86ed1b44058c492f3a" },
      "w1440-dpr1.5-s2": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "858efa49e8229e49a97c4b3748d63419de0a1cde65ea7b6db6c168f49d5d4c3e", kitSha256: "2e5944cd0fbfb9c35c68ad59ddcf9f1abd6dc2324d35d32681e2a5882368dd69" },
      "w1440-dpr2-s0.8": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "ce7bb843448fce9f1cafd9ff5d1f913921900c8d082084093a1fef525701573d", kitSha256: "cf0453a7e6cd4a77858a1a3f5c0c2b2a265d7f00272569a14ca584dda9d6151c" },
      "w1440-dpr2-s1": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "41f4934f8609ceb6fe60cda3be1aa4e9cedb7450185f25c68b6e7e300a360d16", kitSha256: "ae6e191d3d0f7bd0646e619372a8048e9e05a8396fa7640887ad0620c386607c" },
      "w1440-dpr2-s1.15": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "c954f4c6916adedffb1dcf38e9ffc782a2750b7bf19fe4746fe31d42d71bc9c8", kitSha256: "24ecda229e58536c401646f065c8fbe31794c2b2a75df218615d1fa3bcd47130" },
      "w1440-dpr2-s1.3": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "4559da05b783f3097e1cf495076a6694fd17faff784505df6c356e2f7b26770b", kitSha256: "b8407c2f9cdcf862b102b4e37982932bc483f0e09317c131e005faa2da948650" },
      "w1440-dpr2-s2": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "4559da05b783f3097e1cf495076a6694fd17faff784505df6c356e2f7b26770b", kitSha256: "b8407c2f9cdcf862b102b4e37982932bc483f0e09317c131e005faa2da948650" },
      "w412-dpr1-s0.8": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "5e40cad093426d569472114be6736fcc57de068ff0a7737d9256fa614cace4c1", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w412-dpr1-s1": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "5e40cad093426d569472114be6736fcc57de068ff0a7737d9256fa614cace4c1", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w412-dpr1-s1.15": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "5e40cad093426d569472114be6736fcc57de068ff0a7737d9256fa614cace4c1", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w412-dpr1-s1.3": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "5e40cad093426d569472114be6736fcc57de068ff0a7737d9256fa614cace4c1", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w412-dpr1-s2": { v138Size: "40x40", kitSize: "40x40", v138Sha256: "2b99a9773628a3e8d428fda8b31c666d0e0a19afe78e5d1e9d8eebc706d994bc", kitSha256: "2bc9ada7b1746ea75a50d6f3d6bf98fee84f29571af798270f07bed67fbf77be" },
      "w412-dpr1.25-s0.8": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "1749561130c6d530b95f529afe66ea153f9714c3704af13078d947817b256e83", kitSha256: "3d9984cf8ae272c2d6b6ed3c8c51b13b31ca290e9ab5b6f1bd73956657d2fee5" },
      "w412-dpr1.25-s1": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "e5d6f0955ccca90576f05983c0705958989fb55e9c8af79cdaa70491179166a2", kitSha256: "5029df21f6be72c62948d8c85ae10a397bd3d21ee4f417c6671ea864efdfdb4e" },
      "w412-dpr1.25-s1.15": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "8610cb3f450ac06d7ad9d9855c4980ba5e808fee1c1d305024867881fc7810d5", kitSha256: "a20b1336ce708828b349ab7bdcfdec9ac50834d7e484b67b98ff22e1f263ce07" },
      "w412-dpr1.25-s1.3": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "bd7ccd01ddd8a788a3071caabfb0f2103a1f21982f5344d964c287e4e96e5471", kitSha256: "a20b1336ce708828b349ab7bdcfdec9ac50834d7e484b67b98ff22e1f263ce07" },
      "w412-dpr1.25-s2": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "dbc07c76351c75a9195d4b2824615756750a26066760c0d9311b69ec384b63fe", kitSha256: "d6c8236e90b4b4dd2d560e30a2b663161370232f6cfe05073ff9efc8c05015c4" },
      "w412-dpr1.5-s0.8": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "6daa3114d83f94a4321ea6a94f9acfe0315655201194b2dbac122b87350bcdbb", kitSha256: "f8540a334a13eab9b955b631edff2e1e4d7a1d01325e897f42bd7462fbf29705" },
      "w412-dpr1.5-s1": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "6ce0899729085ff19de0e21a04dba01fb9544f52928bae39840e9eff1b4ca22c", kitSha256: "dd85c6b399c0b8d609691b33a42fdcc9f34ec91015451b86ed1b44058c492f3a" },
      "w412-dpr1.5-s1.15": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "858efa49e8229e49a97c4b3748d63419de0a1cde65ea7b6db6c168f49d5d4c3e", kitSha256: "2e5944cd0fbfb9c35c68ad59ddcf9f1abd6dc2324d35d32681e2a5882368dd69" },
      "w412-dpr1.5-s1.3": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "858efa49e8229e49a97c4b3748d63419de0a1cde65ea7b6db6c168f49d5d4c3e", kitSha256: "2e5944cd0fbfb9c35c68ad59ddcf9f1abd6dc2324d35d32681e2a5882368dd69" },
      "w412-dpr1.5-s2": { v138Size: "60x60", kitSize: "60x60", v138Sha256: "28d1b2ff987aafd9b91f9607f80a959f7e35620ed2ba555b7e43e76fadca9785", kitSha256: "79aecb2885085fc623d904f71f677a0184c4e6189ca27180ff04dddec251bdc3" },
      "w412-dpr2-s0.8": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "4559da05b783f3097e1cf495076a6694fd17faff784505df6c356e2f7b26770b", kitSha256: "b8407c2f9cdcf862b102b4e37982932bc483f0e09317c131e005faa2da948650" },
      "w412-dpr2-s1": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "7046e0f7815256883782fb1b2a230f5ffba8bf9c00b59e8e102d9e6cebc18ed7", kitSha256: "3e3340484afcb849b3280cb9332548d7342d30715bcf656eeccd9768984b45b5" },
      "w412-dpr2-s1.15": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "9074a1ba3c263d2488256c10d21d86a283f0ffeb8bd55ddcad85a7b7773cd06f", kitSha256: "f4b0e3603ef83c1db09edaaef6e241ace096e83528e4a6be0792842ed527aa75" },
      "w412-dpr2-s1.3": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "c2404ca68765d2654ebb066a1cf0f7f7ca00516d79ee0214e4e7b53e9f86dc1e", kitSha256: "f94529edffdeda2f88559da43765163997e32c7ef51ea483d9ff723900517fa0" },
      "w412-dpr2-s2": { v138Size: "80x80", kitSize: "80x80", v138Sha256: "e83845c9e01139c005e735f59445ccf06b40cfa9308e0ae6c73f4e55b22c8818", kitSha256: "c7c969065b4ea71012dc76c9d1c6dcb966d3c9c0ee7323e059798ee2bbb26bbd" },
    } },
    {
      id: "a18-b2-disabled-secondary-hover-pixels",
      // A96: #430's clipping A78 label span moved the kit hash by antialiasing only, with equal label values and
      // rects, at w1024-dpr1.25-s1, w1024-dpr1.25-s2, w1024-dpr1.5-s1, w1280-dpr1.25-s1, w1280-dpr1.25-s2, w1280-dpr1.5-s1, w1440-dpr1.25-s1, w1440-dpr1.5-s1, w412-dpr1.25-s1, w412-dpr1.25-s2, w412-dpr1.5-s1. Those kitSha256 values were re-pinned from hosted runs that repeat byte for byte.
      ruling: B2,
      cause: "Disabled secondary button keeps its rest label colour under hover instead of v1.38's rose hover colour.",
      removalTrigger: "permanent",
      state: "disabled-secondary-hover",
      pixels: {
      "w1024-dpr1-s0.8": { v138Size: "68x32", kitSize: "68x32", v138Sha256: "6e34f6a72277c8273a1e5572988dc96226d3a5dc79a192b89ef02a3aa2be74af", kitSha256: "f1de822a59219027d8e37c1b644f333aec7bb07b105d082df284357e0fc48327" },
      "w1024-dpr1-s1": { v138Size: "75x32", kitSize: "75x32", v138Sha256: "2aeba73f68382acd7aff4678ebe372d90d73f2fc1eb5fdcb9c6b4fac03bdc7e6", kitSha256: "b38079bd3303cd1494490812eb802b7bfa55f09473a4a29ee94f58d6d9fb7678" },
      "w1024-dpr1-s1.15": { v138Size: "82x32", kitSize: "82x32", v138Sha256: "ac2715904139150fe44faf9367c981e21a40335abf9781f611d30b0dc5ed0c83", kitSha256: "8f4095dc6df2644d90d3804aa18e462727fcac018196604eadfd0a8393838500" },
      "w1024-dpr1-s1.3": { v138Size: "89x32", kitSize: "89x32", v138Sha256: "de4300f1979500b632f0558c71633324cdb953563c6c32009893d1549d83d3ba", kitSha256: "628dcf44b9bf10919080be89669b1ed10d956107953e582faff4bdfae6068adb" },
      "w1024-dpr1-s2": { v138Size: "124x32", kitSize: "124x32", v138Sha256: "b5cd03e9eb9655e827d96809aa99c48575cc440e29d11f3d401a6a3db4f51e08", kitSha256: "b0bf344285c924e6a3fae541fb6b0a21d4fa259410ff8f7dcab7a0aab9f4f629" },
      "w1024-dpr1.25-s0.8": { v138Size: "85x40", kitSize: "85x40", v138Sha256: "f831452e8746c50b057bb7d029d28ca26b4e83d4c8d054336ae201b9e6e694ea", kitSha256: "e4cdd8ea544f1c033420518f67ba3519cc5699176eeab8146af7a2b121ebe100" },
      "w1024-dpr1.25-s1": { v138Size: "94x40", kitSize: "94x40", v138Sha256: "ddcb7bb00e4398c5fe7454875357c9422969d9ffa74e03e639ae7bbe3edc94ea", kitSha256: "878548cbfb4d63456a4fa223252ac3362f5a9061508a61c907fb5c2c53d7286b" },
      "w1024-dpr1.25-s1.15": { v138Size: "103x40", kitSize: "103x40", v138Sha256: "24f20c202bff65a3149e76219ba3d7048ef19ba6895875e3f67d2c478791cbb9", kitSha256: "30f335068c17475fe123ed9d084806b946725865d6349b4b651666ccc482588b" },
      "w1024-dpr1.25-s1.3": { v138Size: "111x40", kitSize: "111x40", v138Sha256: "74dea3e9c886c3d7533f0d4cf344706da9b400fb72eb28156a30da14a99452cb", kitSha256: "cac563f4bbdca02430b575c8ee10a97b293c885912dc4b5d987e773d11a566ab" },
      "w1024-dpr1.25-s2": { v138Size: "155x40", kitSize: "155x40", v138Sha256: "16d091d774a133ef78c34c6bc30b6b1fe94c29b78add69269999a928a01f9550", kitSha256: "ca2e3cda01cb58dc53ffa03e68078b9f3fdd3ddcd6cf782dd63483abc28d7e3c" },
      "w1024-dpr1.5-s0.8": { v138Size: "102x48", kitSize: "102x48", v138Sha256: "63bdf072b72ee4c2cc5f69c5d98d0122b69f16f0c58734bf658a370e829a85bf", kitSha256: "cc844c8c7e7e1a053120c79369a4aeca9ccbe107c2e9ef49ae61fad006b0fae8" },
      "w1024-dpr1.5-s1": { v138Size: "113x48", kitSize: "113x48", v138Sha256: "da2a4a42f39263fe1569d1732f61edd09e6c9fcb258782b9a3194929dca06df6", kitSha256: "a09d454b1f4dfdb836cb0c4a7f3f9b9b1a830f4062542f02a9ae71269cc09621" },
      "w1024-dpr1.5-s1.15": { v138Size: "123x48", kitSize: "123x48", v138Sha256: "19b049d192a53e6c118d3300fd9b61fc725784596a04e2b43f4819fb6d87fc44", kitSha256: "28353f5d09eef99d76ac7dfd4d4ebd7757ae3e0f7d018c0fb43a738a3f7b974f" },
      "w1024-dpr1.5-s1.3": { v138Size: "134x48", kitSize: "134x48", v138Sha256: "740a022ede2c7527835aeb8e6627a84e56fa6c31fc15fd54100065974ac304f1", kitSha256: "3f0f997beeb6e0ad15ee0711286b15b783362561eb4603184f047fbb1c70e824" },
      "w1024-dpr1.5-s2": { v138Size: "186x48", kitSize: "186x48", v138Sha256: "e2b3bd2ea3c1a00e68a6b067e416176126879efd3d55d5308babe74cb5215d40", kitSha256: "43915134ba4a3d3b57f24f2a764f5929112342d87c5b2715b8d22b6afbb968d0" },
      "w1024-dpr2-s0.8": { v138Size: "136x64", kitSize: "136x64", v138Sha256: "4787a3ea83e800e931c570dbfa8122864a0e568ac277606fc7e45e53df17729f", kitSha256: "6f53b86db6921bbb25a1d2ec2f6ee5cc4953b385418d3660b737ea466ebfb8fa" },
      "w1024-dpr2-s1": { v138Size: "150x64", kitSize: "150x64", v138Sha256: "872ce9d9787cc6c804cecc0f582c2579eb1d500a700cad82a542bf36ced7498b", kitSha256: "2041990c63f392ebaebfc3e8f859a4f5da007fe668e7d14b1c2e27678b48c227" },
      "w1024-dpr2-s1.15": { v138Size: "164x64", kitSize: "164x64", v138Sha256: "5755c9a7c32eb4bedc821c1dfc2f79552dcda482b40e5076329bbb5bc6dc10da", kitSha256: "67f2cf758e6da99c83c1bd8de26a4f2b9885cf4b912e41324b145f71fb2e8fbe" },
      "w1024-dpr2-s1.3": { v138Size: "178x64", kitSize: "178x64", v138Sha256: "f7a5612c9e1e1d178930715d0f85ecb57f0188abeefd4c62e13243f3ab8d93c6", kitSha256: "b0d8e1b9648cca5a7dea44191205fbba2c5ac1eea9a8c9aba3a9ad00053dff1b" },
      "w1024-dpr2-s2": { v138Size: "248x64", kitSize: "248x64", v138Sha256: "196249a79b78736037e10276746b19d2a2a6556f60273ad05319bc0437adea88", kitSha256: "75f9665fe8f2ff7c36e234a37aa924eaaf62ffbea782d34d8587c9dff6032564" },
      "w1280-dpr1-s0.8": { v138Size: "68x32", kitSize: "68x32", v138Sha256: "6e34f6a72277c8273a1e5572988dc96226d3a5dc79a192b89ef02a3aa2be74af", kitSha256: "f1de822a59219027d8e37c1b644f333aec7bb07b105d082df284357e0fc48327" },
      "w1280-dpr1-s1": { v138Size: "75x32", kitSize: "75x32", v138Sha256: "2aeba73f68382acd7aff4678ebe372d90d73f2fc1eb5fdcb9c6b4fac03bdc7e6", kitSha256: "b38079bd3303cd1494490812eb802b7bfa55f09473a4a29ee94f58d6d9fb7678" },
      "w1280-dpr1-s1.15": { v138Size: "82x32", kitSize: "82x32", v138Sha256: "ac2715904139150fe44faf9367c981e21a40335abf9781f611d30b0dc5ed0c83", kitSha256: "8f4095dc6df2644d90d3804aa18e462727fcac018196604eadfd0a8393838500" },
      "w1280-dpr1-s1.3": { v138Size: "89x32", kitSize: "89x32", v138Sha256: "de4300f1979500b632f0558c71633324cdb953563c6c32009893d1549d83d3ba", kitSha256: "628dcf44b9bf10919080be89669b1ed10d956107953e582faff4bdfae6068adb" },
      "w1280-dpr1-s2": { v138Size: "124x32", kitSize: "124x32", v138Sha256: "b5cd03e9eb9655e827d96809aa99c48575cc440e29d11f3d401a6a3db4f51e08", kitSha256: "b0bf344285c924e6a3fae541fb6b0a21d4fa259410ff8f7dcab7a0aab9f4f629" },
      "w1280-dpr1.25-s0.8": { v138Size: "85x40", kitSize: "85x40", v138Sha256: "a59034dcc979a0a704b6a930c965278973d05402ec7efc6e6a47273d63fdf624", kitSha256: "9f67583738acfe1f0e6860d6e669c5b28e1cd2cea1af700c4e2bd7839964b879" },
      "w1280-dpr1.25-s1": { v138Size: "94x40", kitSize: "94x40", v138Sha256: "e0b5a442724c2844327ee54b53571ad30857e3327f65c25843ef642248c0e615", kitSha256: "f13475b975c944bb1768e7a49a96d1fcf7756eb7d8eb3e0488c75c97f0a32465" },
      "w1280-dpr1.25-s1.15": { v138Size: "103x40", kitSize: "103x40", v138Sha256: "80463061d1c0d633f1741194dc463ae2b6e43480254c7574c7460df215459ebc", kitSha256: "90b0c4ce03521626807dcb639a4568744b10c216122080a7dc612589b8a9def3" },
      "w1280-dpr1.25-s1.3": { v138Size: "111x40", kitSize: "111x40", v138Sha256: "416fa721d0054d3a93bd1e229d68d53a109eb1ac467ddf1978707420dafd9137", kitSha256: "0b60539ef18c2e65fbc597a278195953a190e98707a5fed1df146fa117de3bd1" },
      "w1280-dpr1.25-s2": { v138Size: "155x40", kitSize: "155x40", v138Sha256: "523409504b204f3404488cd217f2c2a0defa895280527d1c958cb67334429ea5", kitSha256: "685a394244dfc35ee3355d31c5e90f2ae9c30ffd225e58d9f40849ad2fc8fcd5" },
      "w1280-dpr1.5-s0.8": { v138Size: "102x48", kitSize: "102x48", v138Sha256: "63bdf072b72ee4c2cc5f69c5d98d0122b69f16f0c58734bf658a370e829a85bf", kitSha256: "cc844c8c7e7e1a053120c79369a4aeca9ccbe107c2e9ef49ae61fad006b0fae8" },
      "w1280-dpr1.5-s1": { v138Size: "113x48", kitSize: "113x48", v138Sha256: "da2a4a42f39263fe1569d1732f61edd09e6c9fcb258782b9a3194929dca06df6", kitSha256: "a09d454b1f4dfdb836cb0c4a7f3f9b9b1a830f4062542f02a9ae71269cc09621" },
      "w1280-dpr1.5-s1.15": { v138Size: "123x48", kitSize: "123x48", v138Sha256: "a891d824da3530138da3bd9a0e3d874000cfea89d937c3b67f138318c7cd0df9", kitSha256: "994468d04438d02f5239374ffc326398120ccc3b7dcdf1d16ab8e38e9ffbec1a" },
      "w1280-dpr1.5-s1.3": { v138Size: "134x48", kitSize: "134x48", v138Sha256: "740a022ede2c7527835aeb8e6627a84e56fa6c31fc15fd54100065974ac304f1", kitSha256: "3f0f997beeb6e0ad15ee0711286b15b783362561eb4603184f047fbb1c70e824" },
      "w1280-dpr1.5-s2": { v138Size: "186x48", kitSize: "186x48", v138Sha256: "e2b3bd2ea3c1a00e68a6b067e416176126879efd3d55d5308babe74cb5215d40", kitSha256: "43915134ba4a3d3b57f24f2a764f5929112342d87c5b2715b8d22b6afbb968d0" },
      "w1280-dpr2-s0.8": { v138Size: "136x64", kitSize: "136x64", v138Sha256: "4787a3ea83e800e931c570dbfa8122864a0e568ac277606fc7e45e53df17729f", kitSha256: "6f53b86db6921bbb25a1d2ec2f6ee5cc4953b385418d3660b737ea466ebfb8fa" },
      "w1280-dpr2-s1": { v138Size: "150x64", kitSize: "150x64", v138Sha256: "872ce9d9787cc6c804cecc0f582c2579eb1d500a700cad82a542bf36ced7498b", kitSha256: "2041990c63f392ebaebfc3e8f859a4f5da007fe668e7d14b1c2e27678b48c227" },
      "w1280-dpr2-s1.15": { v138Size: "164x64", kitSize: "164x64", v138Sha256: "e52a8f6d56fc92cf992c472832a92d07be746518366e274bde194bbdffc35d38", kitSha256: "3a5034231d7d2d37474ed11b5a7b88b2b2a4b020e4722c7f1a2df1d0e32fceb4" },
      "w1280-dpr2-s1.3": { v138Size: "178x64", kitSize: "178x64", v138Sha256: "23a38ea6b85956e21a40069356c268dc571d331aeaf8725a001aee3b618837b0", kitSha256: "22df054c09f75303ebf01781ee2aa9663a93a2ac79ca6be5fc0a1d95e1850ae2" },
      "w1280-dpr2-s2": { v138Size: "248x64", kitSize: "248x64", v138Sha256: "196249a79b78736037e10276746b19d2a2a6556f60273ad05319bc0437adea88", kitSha256: "75f9665fe8f2ff7c36e234a37aa924eaaf62ffbea782d34d8587c9dff6032564" },
      "w1440-dpr1-s0.8": { v138Size: "68x32", kitSize: "68x32", v138Sha256: "6e34f6a72277c8273a1e5572988dc96226d3a5dc79a192b89ef02a3aa2be74af", kitSha256: "f1de822a59219027d8e37c1b644f333aec7bb07b105d082df284357e0fc48327" },
      "w1440-dpr1-s1": { v138Size: "75x32", kitSize: "75x32", v138Sha256: "2aeba73f68382acd7aff4678ebe372d90d73f2fc1eb5fdcb9c6b4fac03bdc7e6", kitSha256: "b38079bd3303cd1494490812eb802b7bfa55f09473a4a29ee94f58d6d9fb7678" },
      "w1440-dpr1-s1.15": { v138Size: "82x32", kitSize: "82x32", v138Sha256: "87a368a3853d06eae101ad3c7dd81d6443ad1ae609f4744b1ba1e84c9ecf9c43", kitSha256: "06d07f3e7d97276650621074f68f8916c829219b661e7556aa8dc23e532f337f" },
      "w1440-dpr1-s1.3": { v138Size: "89x32", kitSize: "89x32", v138Sha256: "de4300f1979500b632f0558c71633324cdb953563c6c32009893d1549d83d3ba", kitSha256: "628dcf44b9bf10919080be89669b1ed10d956107953e582faff4bdfae6068adb" },
      "w1440-dpr1-s2": { v138Size: "124x32", kitSize: "124x32", v138Sha256: "b5cd03e9eb9655e827d96809aa99c48575cc440e29d11f3d401a6a3db4f51e08", kitSha256: "b0bf344285c924e6a3fae541fb6b0a21d4fa259410ff8f7dcab7a0aab9f4f629" },
      "w1440-dpr1.25-s0.8": { v138Size: "85x40", kitSize: "85x40", v138Sha256: "5f9d609c79d3044646af6533754aae8ae98abe020aa8945124ad2e9190575900", kitSha256: "5920a940b509db4e78679e8353bb4b395e5a6ea6966ab050b1c5be4e2cac8e10" },
      "w1440-dpr1.25-s1": { v138Size: "94x40", kitSize: "94x40", v138Sha256: "e0b5a442724c2844327ee54b53571ad30857e3327f65c25843ef642248c0e615", kitSha256: "f13475b975c944bb1768e7a49a96d1fcf7756eb7d8eb3e0488c75c97f0a32465" },
      "w1440-dpr1.25-s1.15": { v138Size: "103x40", kitSize: "103x40", v138Sha256: "f594e40d0b5bb6dd859a39dad491fd7a1c49e1b0eba37a73e8ee6439cb9ae8c7", kitSha256: "8ff698a6bfbf938470bfea623fd63ac1f3b235c794c54f7eb782e6a1d3b937e5" },
      "w1440-dpr1.25-s1.3": { v138Size: "111x40", kitSize: "111x40", v138Sha256: "af5c248fb27564f5bb73ad53955b0f1a9203ab358dbf845faab5eef1fb359834", kitSha256: "9d0617b2fdf4bb23934040588233436775140644782c5cbb07ad9db506b283c4" },
      "w1440-dpr1.25-s2": { v138Size: "155x40", kitSize: "155x40", v138Sha256: "490fe3e940222febecef7732ce4da91e6d3745886531893c4aaff209626f0f90", kitSha256: "a7bd3c2a25f198ad3b656194fe4f6954022d6b6c3d11d53bc86e39b7edb85f58" },
      "w1440-dpr1.5-s0.8": { v138Size: "102x48", kitSize: "102x48", v138Sha256: "63bdf072b72ee4c2cc5f69c5d98d0122b69f16f0c58734bf658a370e829a85bf", kitSha256: "cc844c8c7e7e1a053120c79369a4aeca9ccbe107c2e9ef49ae61fad006b0fae8" },
      "w1440-dpr1.5-s1": { v138Size: "113x48", kitSize: "113x48", v138Sha256: "da2a4a42f39263fe1569d1732f61edd09e6c9fcb258782b9a3194929dca06df6", kitSha256: "a09d454b1f4dfdb836cb0c4a7f3f9b9b1a830f4062542f02a9ae71269cc09621" },
      "w1440-dpr1.5-s1.15": { v138Size: "123x48", kitSize: "123x48", v138Sha256: "a891d824da3530138da3bd9a0e3d874000cfea89d937c3b67f138318c7cd0df9", kitSha256: "994468d04438d02f5239374ffc326398120ccc3b7dcdf1d16ab8e38e9ffbec1a" },
      "w1440-dpr1.5-s1.3": { v138Size: "134x48", kitSize: "134x48", v138Sha256: "740a022ede2c7527835aeb8e6627a84e56fa6c31fc15fd54100065974ac304f1", kitSha256: "3f0f997beeb6e0ad15ee0711286b15b783362561eb4603184f047fbb1c70e824" },
      "w1440-dpr1.5-s2": { v138Size: "186x48", kitSize: "186x48", v138Sha256: "da1b8d70781f7fc79c92dbf665a14b29b87ea587b0a4570f2fbd56efd38e2e51", kitSha256: "6ba9b8ad4e791a278fda53a8b7a1107a3bc64e5ca9ef99f7ec3b5580a0d701c3" },
      "w1440-dpr2-s0.8": { v138Size: "136x64", kitSize: "136x64", v138Sha256: "4787a3ea83e800e931c570dbfa8122864a0e568ac277606fc7e45e53df17729f", kitSha256: "6f53b86db6921bbb25a1d2ec2f6ee5cc4953b385418d3660b737ea466ebfb8fa" },
      "w1440-dpr2-s1": { v138Size: "150x64", kitSize: "150x64", v138Sha256: "937c5411f15137f58b97cddc288b9bfe2bd48420b7af6c237a803be89a5098e5", kitSha256: "f285ca8a89492e433802ec454f3b2e7155604472a27eee30166ca61bb823f5bc" },
      "w1440-dpr2-s1.15": { v138Size: "164x64", kitSize: "164x64", v138Sha256: "5755c9a7c32eb4bedc821c1dfc2f79552dcda482b40e5076329bbb5bc6dc10da", kitSha256: "67f2cf758e6da99c83c1bd8de26a4f2b9885cf4b912e41324b145f71fb2e8fbe" },
      "w1440-dpr2-s1.3": { v138Size: "178x64", kitSize: "178x64", v138Sha256: "23a38ea6b85956e21a40069356c268dc571d331aeaf8725a001aee3b618837b0", kitSha256: "22df054c09f75303ebf01781ee2aa9663a93a2ac79ca6be5fc0a1d95e1850ae2" },
      "w1440-dpr2-s2": { v138Size: "248x64", kitSize: "248x64", v138Sha256: "196249a79b78736037e10276746b19d2a2a6556f60273ad05319bc0437adea88", kitSha256: "75f9665fe8f2ff7c36e234a37aa924eaaf62ffbea782d34d8587c9dff6032564" },
      "w412-dpr1-s0.8": { v138Size: "68x32", kitSize: "68x32", v138Sha256: "6e34f6a72277c8273a1e5572988dc96226d3a5dc79a192b89ef02a3aa2be74af", kitSha256: "f1de822a59219027d8e37c1b644f333aec7bb07b105d082df284357e0fc48327" },
      "w412-dpr1-s1": { v138Size: "75x32", kitSize: "75x32", v138Sha256: "2aeba73f68382acd7aff4678ebe372d90d73f2fc1eb5fdcb9c6b4fac03bdc7e6", kitSha256: "b38079bd3303cd1494490812eb802b7bfa55f09473a4a29ee94f58d6d9fb7678" },
      "w412-dpr1-s1.15": { v138Size: "82x32", kitSize: "82x32", v138Sha256: "ac2715904139150fe44faf9367c981e21a40335abf9781f611d30b0dc5ed0c83", kitSha256: "8f4095dc6df2644d90d3804aa18e462727fcac018196604eadfd0a8393838500" },
      "w412-dpr1-s1.3": { v138Size: "89x32", kitSize: "89x32", v138Sha256: "de4300f1979500b632f0558c71633324cdb953563c6c32009893d1549d83d3ba", kitSha256: "628dcf44b9bf10919080be89669b1ed10d956107953e582faff4bdfae6068adb" },
      "w412-dpr1-s2": { v138Size: "124x32", kitSize: "124x32", v138Sha256: "b5cd03e9eb9655e827d96809aa99c48575cc440e29d11f3d401a6a3db4f51e08", kitSha256: "b0bf344285c924e6a3fae541fb6b0a21d4fa259410ff8f7dcab7a0aab9f4f629" },
      "w412-dpr1.25-s0.8": { v138Size: "85x40", kitSize: "85x40", v138Sha256: "294c723b882e8626f889c8ff1def52ccbb3a392f41bc1dc0b4cfeaae02fe1b3c", kitSha256: "1631c24e96c65974e5efa3bfc4fe40d295b7b345b4ef25d262212ccac2efcb1d" },
      "w412-dpr1.25-s1": { v138Size: "94x40", kitSize: "94x40", v138Sha256: "ef772cbebac2f23ba14f93327becd6a09d04fb5d062a2b307a3bdebc101434d4", kitSha256: "c9e3969446448618bdaf26336a8a9c8a8e2645c7554c5de7cdbbf8404bc3a8ca" },
      "w412-dpr1.25-s1.15": { v138Size: "103x40", kitSize: "103x40", v138Sha256: "24f20c202bff65a3149e76219ba3d7048ef19ba6895875e3f67d2c478791cbb9", kitSha256: "30f335068c17475fe123ed9d084806b946725865d6349b4b651666ccc482588b" },
      "w412-dpr1.25-s1.3": { v138Size: "111x40", kitSize: "111x40", v138Sha256: "b5f9c6c68acf04ab02c7d2115cb730f7a18d9eb111697052f94b1bef424fb208", kitSha256: "1c70484c0790b31381ba0c7cf0f11b168a39cee2da352f873386ba4ab3f72c34" },
      "w412-dpr1.25-s2": { v138Size: "155x40", kitSize: "155x40", v138Sha256: "edad33de04195649cee77090f5dd6e6be7f70d09698c9998825f1517eb26150b", kitSha256: "e9d7d9f07d33818244d8afbbcae024dc488bcb84e0a6d8a935ccd1ed4b2a035b" },
      "w412-dpr1.5-s0.8": { v138Size: "102x48", kitSize: "102x48", v138Sha256: "572cc65d38a5e3cbfb04c545e207fbfaae3fad598833b646ad5fe234ffc6de5d", kitSha256: "7e3f976b99bee4f27b68c934f313fc577f63f4c1ff81f14dc67c5d68ece8e784" },
      "w412-dpr1.5-s1": { v138Size: "113x48", kitSize: "113x48", v138Sha256: "829e28c2314a5a479ecc77be78f3da13f7bc4c30549a386df951d3c9de51ce4f", kitSha256: "233741d718e23726c3d6434dc36b1152ff50a488ba61d1bfc29f5a2130529f39" },
      "w412-dpr1.5-s1.15": { v138Size: "123x48", kitSize: "123x48", v138Sha256: "a891d824da3530138da3bd9a0e3d874000cfea89d937c3b67f138318c7cd0df9", kitSha256: "994468d04438d02f5239374ffc326398120ccc3b7dcdf1d16ab8e38e9ffbec1a" },
      "w412-dpr1.5-s1.3": { v138Size: "134x48", kitSize: "134x48", v138Sha256: "f0f761c1c0f8b599b8364de08f672cc4d887111b8f8719e3d1d2be8e2c1ded24", kitSha256: "3a9ccf56c7265f43f00b465a6fbcb5fd57b69149b22341b7f0268f81afce970a" },
      "w412-dpr1.5-s2": { v138Size: "186x48", kitSize: "186x48", v138Sha256: "1fc1daf1530f8221f0c95dc92a3b17b67fd8404cf51b5cdc4a785cab7c366d2d", kitSha256: "1ea37324e9ffd858974ddff487fb315c5dc42962e1e6fe351fee414d019bd18f" },
      "w412-dpr2-s0.8": { v138Size: "136x64", kitSize: "136x64", v138Sha256: "d5403ebec78fefac23a653dd2612ba83a94325941f4dbd5f9c6aed66fc2f9580", kitSha256: "6b945a02c1245eaca4fcef1af51f854c38d729f36e0750102ec796ec262c26d7" },
      "w412-dpr2-s1": { v138Size: "150x64", kitSize: "150x64", v138Sha256: "0c40efbba26d492eea0557ecfc8c468e6c1a0a51473298d41a878c7ac9726e7a", kitSha256: "fe366f213cdd12441f5bc92130dae3be161c1e5de556e33855dd3800ab94ecea" },
      "w412-dpr2-s1.15": { v138Size: "164x64", kitSize: "164x64", v138Sha256: "5755c9a7c32eb4bedc821c1dfc2f79552dcda482b40e5076329bbb5bc6dc10da", kitSha256: "67f2cf758e6da99c83c1bd8de26a4f2b9885cf4b912e41324b145f71fb2e8fbe" },
      "w412-dpr2-s1.3": { v138Size: "178x64", kitSize: "178x64", v138Sha256: "d56f4cb46981e3a01d05dd587779070f154c65b01cb16427191a6b86f06805ac", kitSha256: "45010d0dfafe6a466f46236cabc1ea1ea0d6a4698efce0a55d4075ee2091d8a1" },
      "w412-dpr2-s2": { v138Size: "248x64", kitSize: "248x64", v138Sha256: "168e14f4ebcebdfe956b1d29c1618d2ce796984ae5f7cade959e26f515c3fbec", kitSha256: "2797cc5fa4beb40cbb50ef9f389e2ba043538806ccb3fb46ab7d98ee452f122f" },
    } },
    {
      id: "a18-b2-disabled-danger-hover-pixels",
      // A96: #430's clipping A78 label span moved the kit hash by antialiasing only, with equal label values and
      // rects, at w1024-dpr1.25-s0.8, w1280-dpr1.25-s1, w1440-dpr1.25-s1. Those kitSha256 values were re-pinned from hosted runs that repeat byte for byte.
      ruling: B2,
      cause: "Disabled danger button keeps its rest danger label colour under hover instead of v1.38's rose hover colour.",
      removalTrigger: "permanent",
      state: "disabled-danger-hover",
      pixels: {
      "w1024-dpr1-s0.8": { v138Size: "62x32", kitSize: "62x32", v138Sha256: "ad669e737a89de5f5c48ca9a4a616ad1197e5c3b1d1c6efd656b076f720f4f1b", kitSha256: "e64a0615e681cb8925860d76fa78663aee95eb9d1142600a0744c569f61f7dd7" },
      "w1024-dpr1-s1": { v138Size: "68x32", kitSize: "68x32", v138Sha256: "52310c2ef2274c072fa8d35109fe898ddbaac2e9b99dbb90f4b1e69f65eae572", kitSha256: "5e88f7507b019ccfea2cf18b31b5464fc95743cfe6a6305cd02d3ad7f038f53a" },
      "w1024-dpr1-s1.15": { v138Size: "74x32", kitSize: "74x32", v138Sha256: "9661eb19ab74c5cb4d70db787decb9b8baa36a7c08f20db9846194590ecead49", kitSha256: "c901170c46217f97b20c2429ffe9f66b7da85c507366868a098312168c83cc4c" },
      "w1024-dpr1-s1.3": { v138Size: "80x32", kitSize: "80x32", v138Sha256: "455cb697373dd4fda6e76efafbb2a25f28108f714977968e8166a86e15c70575", kitSha256: "c52b2872959fed64b9e174c63e438bafa12a08bbb4c1275267aa95e1e804a8ab" },
      "w1024-dpr1-s2": { v138Size: "110x32", kitSize: "110x32", v138Sha256: "8897331559aba781b2cf92fe97e493f53c992147ac08167a190a88c73f1cc71d", kitSha256: "b062c73591cbc04fdce0de998fe549311863da23efd167ebcb144660084c0b77" },
      "w1024-dpr1.25-s0.8": { v138Size: "78x40", kitSize: "78x40", v138Sha256: "880fb3adf79e753e4f77f7d111d3dddc723843ed6edca660ba0d8053ca12c8c3", kitSha256: "6d282f391ed08dc2fff372d8d14ad175a79c2c461dbcb8cdb13b49b1d912edb3" },
      "w1024-dpr1.25-s1": { v138Size: "85x40", kitSize: "85x40", v138Sha256: "1684b7c7372a41d4756439ce99de671eebd9402087f68e1c546549e2b018b683", kitSha256: "a4f4559f2fa742685d547f3a69c514cc3d66d767bb3e145b4345c89afc566e8f" },
      "w1024-dpr1.25-s1.15": { v138Size: "93x40", kitSize: "93x40", v138Sha256: "586f2a2dd602065dc945823da287fc5f7fe703b86f2a152cd59e58533642fbca", kitSha256: "ef58021c2d9036a35056affe2171bd76736e0dbfc932d17bb227e5f991b66a0f" },
      "w1024-dpr1.25-s1.3": { v138Size: "100x40", kitSize: "100x40", v138Sha256: "7f57e9f677fabee4a92a31511757cf3cc28313172dba79ec2e1d3369af747719", kitSha256: "a2a8ef119e3cfff9e4fb44cf7905bc72a686790259c405fb6f8c49623f043d14" },
      "w1024-dpr1.25-s2": { v138Size: "138x40", kitSize: "138x40", v138Sha256: "7b8096175da33954557b55f212537129bc6aa0bf50c67aee8a13019272b67fdc", kitSha256: "fd4d674647ba5b81818cd927ed1da2b71fe0a5495aaa9403a47517c125a598df" },
      "w1024-dpr1.5-s0.8": { v138Size: "93x48", kitSize: "93x48", v138Sha256: "cb839dd373ec97309423f4f1366c08f8961ca4c934b3d877c7a115bfc354900b", kitSha256: "3fea44876f1ca76b700a1e7b2d315f89c3c535419436748110e292634b2def28" },
      "w1024-dpr1.5-s1": { v138Size: "102x48", kitSize: "102x48", v138Sha256: "edd5443a866b368b06330c52e21177e4a01cb60524baeed2e44c2d54bfb2d890", kitSha256: "c2552b1c57088cdc821f0036c22ee54c75ff288a41eafd19b56712f1dac7e5d1" },
      "w1024-dpr1.5-s1.15": { v138Size: "111x48", kitSize: "111x48", v138Sha256: "aa3bce4e318193abdccd20d4454a9eff8c4c3de6b63bba232dee4075ddfe678e", kitSha256: "3050b139dd0719eb4cc72a4e1332d51cf0ba109efbcd17251302a37e18ab0c4d" },
      "w1024-dpr1.5-s1.3": { v138Size: "120x48", kitSize: "120x48", v138Sha256: "02e3a9ad03e6573965ab2f20e3e0f7e7411080dd9208313fa1c639bb901cbb88", kitSha256: "5c3f9bba4844989f6e3a0e85bc6e10cfed721f45e69b43d4c79c1c4dd91b7954" },
      "w1024-dpr1.5-s2": { v138Size: "165x48", kitSize: "165x48", v138Sha256: "9005cbadc9a4844ea4aded919b7d5cdf2a0984ffd13ece8b1bd64ff92f25ebeb", kitSha256: "8c516f1b6a12c89f036e605f2f47cdb322b3202e99fe3d6017b034d271275c8d" },
      "w1024-dpr2-s0.8": { v138Size: "124x64", kitSize: "124x64", v138Sha256: "6d86121e6f78ab305ef55d1440dcf149a71e162a959c0d904a07cb96647bd785", kitSha256: "a99379f8cad94b8b9edf4e7300cc306fa2760babf00bd46970e42edde51b3f7b" },
      "w1024-dpr2-s1": { v138Size: "136x64", kitSize: "136x64", v138Sha256: "1d14a1d621d7cb3ecd6a604076f3bba91def6f9538ef1038b28f8c55c829592f", kitSha256: "6388daa44564fdf2bf6ed785ac69bb38bf83cd854cc9c135b8b3e49ad53a72eb" },
      "w1024-dpr2-s1.15": { v138Size: "148x64", kitSize: "148x64", v138Sha256: "d1e53576c433ff2b6df51cb7a9ba2e79c150be8d8217161e565d3a53a10a4eb5", kitSha256: "dd07ffdada6d08484ef2a03c19c2c2be52246bf7c423db8681141b6b6f0aceae" },
      "w1024-dpr2-s1.3": { v138Size: "160x64", kitSize: "160x64", v138Sha256: "c4284c55587c3a9ef6099d9589672da100fd0884b12d6190f072b6d6a699fa1c", kitSha256: "a741f232f56deb7e59f2627eb0511bbb810a0f1d8611017f1744aa901ff7fde2" },
      "w1024-dpr2-s2": { v138Size: "220x64", kitSize: "220x64", v138Sha256: "5ac4c28c09aab1e00e164efc830cb0c62b27b4b36725ecc191b0e00024892384", kitSha256: "b5ae98d50e73840d2426ec95028e7d22537a8fd856a1e0f0079ee2de577d3140" },
      "w1280-dpr1-s0.8": { v138Size: "62x32", kitSize: "62x32", v138Sha256: "ad669e737a89de5f5c48ca9a4a616ad1197e5c3b1d1c6efd656b076f720f4f1b", kitSha256: "e64a0615e681cb8925860d76fa78663aee95eb9d1142600a0744c569f61f7dd7" },
      "w1280-dpr1-s1": { v138Size: "68x32", kitSize: "68x32", v138Sha256: "52310c2ef2274c072fa8d35109fe898ddbaac2e9b99dbb90f4b1e69f65eae572", kitSha256: "5e88f7507b019ccfea2cf18b31b5464fc95743cfe6a6305cd02d3ad7f038f53a" },
      "w1280-dpr1-s1.15": { v138Size: "74x32", kitSize: "74x32", v138Sha256: "9661eb19ab74c5cb4d70db787decb9b8baa36a7c08f20db9846194590ecead49", kitSha256: "c901170c46217f97b20c2429ffe9f66b7da85c507366868a098312168c83cc4c" },
      "w1280-dpr1-s1.3": { v138Size: "80x32", kitSize: "80x32", v138Sha256: "455cb697373dd4fda6e76efafbb2a25f28108f714977968e8166a86e15c70575", kitSha256: "c52b2872959fed64b9e174c63e438bafa12a08bbb4c1275267aa95e1e804a8ab" },
      "w1280-dpr1-s2": { v138Size: "110x32", kitSize: "110x32", v138Sha256: "8897331559aba781b2cf92fe97e493f53c992147ac08167a190a88c73f1cc71d", kitSha256: "b062c73591cbc04fdce0de998fe549311863da23efd167ebcb144660084c0b77" },
      "w1280-dpr1.25-s0.8": { v138Size: "78x40", kitSize: "78x40", v138Sha256: "61ea615e33e389f230f31da2f43ef57650e718be43ca3a375123488c2599a158", kitSha256: "80ea27fc1eace32e548b978347090b3a23701ac31ca086753be63be2dacbb345" },
      "w1280-dpr1.25-s1": { v138Size: "85x40", kitSize: "85x40", v138Sha256: "2b654dc9147d1b8be04715cd58f2b1a90a3584675744e46b6b1530cc4f08ca02", kitSha256: "5b61c587bd111caa14366300f9b0f578e466153ff863916865cf1db60b7e3258" },
      "w1280-dpr1.25-s1.15": { v138Size: "93x40", kitSize: "93x40", v138Sha256: "74f5cfae6771746c90166df075a416d6a583d1e6e114f94115ace52f1c6f5c69", kitSha256: "df76a256cd7f636a7d8c506004024ec12526128c487e1230fe46b8656616ba56" },
      "w1280-dpr1.25-s1.3": { v138Size: "100x40", kitSize: "100x40", v138Sha256: "1f18c6dee94dae66b55e076d1a877e87e49daf8f8b929dab6cceae950b2303dc", kitSha256: "8b1fc1b9dab4cd4dce4301dd1a630ca78fe90c153c6a7144f6427f3d86db6667" },
      "w1280-dpr1.25-s2": { v138Size: "138x40", kitSize: "138x40", v138Sha256: "58e456bf5a12f9b74aa95c3baa98bc147c2a45c18dedc4e46ec2b0ef1eb446b2", kitSha256: "c938679be28cba921e584fafb2b1f8245120f26f3e55e2f8ffeac7d319e6165f" },
      "w1280-dpr1.5-s0.8": { v138Size: "93x48", kitSize: "93x48", v138Sha256: "90080402b28059c8e9895a98219dc1b2f099d0833554130ee39a129d632dd050", kitSha256: "ce708678c69cdadf050ba92d91acda461ae5df9f23248c276daed1bf8504425f" },
      "w1280-dpr1.5-s1": { v138Size: "102x48", kitSize: "102x48", v138Sha256: "edd5443a866b368b06330c52e21177e4a01cb60524baeed2e44c2d54bfb2d890", kitSha256: "c2552b1c57088cdc821f0036c22ee54c75ff288a41eafd19b56712f1dac7e5d1" },
      "w1280-dpr1.5-s1.15": { v138Size: "111x48", kitSize: "111x48", v138Sha256: "aa3bce4e318193abdccd20d4454a9eff8c4c3de6b63bba232dee4075ddfe678e", kitSha256: "3050b139dd0719eb4cc72a4e1332d51cf0ba109efbcd17251302a37e18ab0c4d" },
      "w1280-dpr1.5-s1.3": { v138Size: "120x48", kitSize: "120x48", v138Sha256: "02e3a9ad03e6573965ab2f20e3e0f7e7411080dd9208313fa1c639bb901cbb88", kitSha256: "5c3f9bba4844989f6e3a0e85bc6e10cfed721f45e69b43d4c79c1c4dd91b7954" },
      "w1280-dpr1.5-s2": { v138Size: "165x48", kitSize: "165x48", v138Sha256: "9005cbadc9a4844ea4aded919b7d5cdf2a0984ffd13ece8b1bd64ff92f25ebeb", kitSha256: "8c516f1b6a12c89f036e605f2f47cdb322b3202e99fe3d6017b034d271275c8d" },
      "w1280-dpr2-s0.8": { v138Size: "124x64", kitSize: "124x64", v138Sha256: "6d86121e6f78ab305ef55d1440dcf149a71e162a959c0d904a07cb96647bd785", kitSha256: "a99379f8cad94b8b9edf4e7300cc306fa2760babf00bd46970e42edde51b3f7b" },
      "w1280-dpr2-s1": { v138Size: "136x64", kitSize: "136x64", v138Sha256: "1d14a1d621d7cb3ecd6a604076f3bba91def6f9538ef1038b28f8c55c829592f", kitSha256: "6388daa44564fdf2bf6ed785ac69bb38bf83cd854cc9c135b8b3e49ad53a72eb" },
      "w1280-dpr2-s1.15": { v138Size: "148x64", kitSize: "148x64", v138Sha256: "32e9251cfd98cf09e9cbc667dd4b9f080a26af7ac4acfe536a847f82808a2fa0", kitSha256: "e719ee4100f097f42d8d9dd68ae878b7004fd6dbe81491925ac82ccb319160d3" },
      "w1280-dpr2-s1.3": { v138Size: "160x64", kitSize: "160x64", v138Sha256: "c4284c55587c3a9ef6099d9589672da100fd0884b12d6190f072b6d6a699fa1c", kitSha256: "a741f232f56deb7e59f2627eb0511bbb810a0f1d8611017f1744aa901ff7fde2" },
      "w1280-dpr2-s2": { v138Size: "220x64", kitSize: "220x64", v138Sha256: "5ac4c28c09aab1e00e164efc830cb0c62b27b4b36725ecc191b0e00024892384", kitSha256: "b5ae98d50e73840d2426ec95028e7d22537a8fd856a1e0f0079ee2de577d3140" },
      "w1440-dpr1-s0.8": { v138Size: "62x32", kitSize: "62x32", v138Sha256: "ad669e737a89de5f5c48ca9a4a616ad1197e5c3b1d1c6efd656b076f720f4f1b", kitSha256: "e64a0615e681cb8925860d76fa78663aee95eb9d1142600a0744c569f61f7dd7" },
      "w1440-dpr1-s1": { v138Size: "68x32", kitSize: "68x32", v138Sha256: "52310c2ef2274c072fa8d35109fe898ddbaac2e9b99dbb90f4b1e69f65eae572", kitSha256: "5e88f7507b019ccfea2cf18b31b5464fc95743cfe6a6305cd02d3ad7f038f53a" },
      "w1440-dpr1-s1.15": { v138Size: "74x32", kitSize: "74x32", v138Sha256: "9661eb19ab74c5cb4d70db787decb9b8baa36a7c08f20db9846194590ecead49", kitSha256: "c901170c46217f97b20c2429ffe9f66b7da85c507366868a098312168c83cc4c" },
      "w1440-dpr1-s1.3": { v138Size: "80x32", kitSize: "80x32", v138Sha256: "455cb697373dd4fda6e76efafbb2a25f28108f714977968e8166a86e15c70575", kitSha256: "c52b2872959fed64b9e174c63e438bafa12a08bbb4c1275267aa95e1e804a8ab" },
      "w1440-dpr1-s2": { v138Size: "110x32", kitSize: "110x32", v138Sha256: "8897331559aba781b2cf92fe97e493f53c992147ac08167a190a88c73f1cc71d", kitSha256: "b062c73591cbc04fdce0de998fe549311863da23efd167ebcb144660084c0b77" },
      "w1440-dpr1.25-s0.8": { v138Size: "78x40", kitSize: "78x40", v138Sha256: "61ea615e33e389f230f31da2f43ef57650e718be43ca3a375123488c2599a158", kitSha256: "80ea27fc1eace32e548b978347090b3a23701ac31ca086753be63be2dacbb345" },
      "w1440-dpr1.25-s1": { v138Size: "85x40", kitSize: "85x40", v138Sha256: "957f61adb67b0804377556c89f4e7937bcc253c3ea84cb6e105f1f8eee959c0f", kitSha256: "b83f8a068095bee2914934d94022df31a74efe8dbe81274fef6fc9bf25f4ddc9" },
      "w1440-dpr1.25-s1.15": { v138Size: "93x40", kitSize: "93x40", v138Sha256: "7097868e00f8631516d793778d81af381182b6f78ec4ab1fdf0e09e1aa50c31e", kitSha256: "6578615f555a9b807f4c9280bb5c111a6b16f5745b5e08423bff7dacdb3d7142" },
      "w1440-dpr1.25-s1.3": { v138Size: "100x40", kitSize: "100x40", v138Sha256: "1420d9b7754e4de114bfe0db19f38bbc45197da344933aab496ae2b05fa439fe", kitSha256: "415c56d13f55576e18324260d8620c91ac6d43d62ba40fad2fc55370aabae6a9" },
      "w1440-dpr1.25-s2": { v138Size: "138x40", kitSize: "138x40", v138Sha256: "0d3693187be4207b42a0b0962cfb0a638f95c8947530caa1287dc3c67c795015", kitSha256: "367af47d66700dfc96774634453602ac71266854827ed1aea30fc6082d317a27" },
      "w1440-dpr1.5-s0.8": { v138Size: "93x48", kitSize: "93x48", v138Sha256: "cb839dd373ec97309423f4f1366c08f8961ca4c934b3d877c7a115bfc354900b", kitSha256: "3fea44876f1ca76b700a1e7b2d315f89c3c535419436748110e292634b2def28" },
      "w1440-dpr1.5-s1": { v138Size: "102x48", kitSize: "102x48", v138Sha256: "edd5443a866b368b06330c52e21177e4a01cb60524baeed2e44c2d54bfb2d890", kitSha256: "c2552b1c57088cdc821f0036c22ee54c75ff288a41eafd19b56712f1dac7e5d1" },
      "w1440-dpr1.5-s1.15": { v138Size: "111x48", kitSize: "111x48", v138Sha256: "aa3bce4e318193abdccd20d4454a9eff8c4c3de6b63bba232dee4075ddfe678e", kitSha256: "3050b139dd0719eb4cc72a4e1332d51cf0ba109efbcd17251302a37e18ab0c4d" },
      "w1440-dpr1.5-s1.3": { v138Size: "120x48", kitSize: "120x48", v138Sha256: "02e3a9ad03e6573965ab2f20e3e0f7e7411080dd9208313fa1c639bb901cbb88", kitSha256: "5c3f9bba4844989f6e3a0e85bc6e10cfed721f45e69b43d4c79c1c4dd91b7954" },
      "w1440-dpr1.5-s2": { v138Size: "165x48", kitSize: "165x48", v138Sha256: "9005cbadc9a4844ea4aded919b7d5cdf2a0984ffd13ece8b1bd64ff92f25ebeb", kitSha256: "8c516f1b6a12c89f036e605f2f47cdb322b3202e99fe3d6017b034d271275c8d" },
      "w1440-dpr2-s0.8": { v138Size: "124x64", kitSize: "124x64", v138Sha256: "6d86121e6f78ab305ef55d1440dcf149a71e162a959c0d904a07cb96647bd785", kitSha256: "a99379f8cad94b8b9edf4e7300cc306fa2760babf00bd46970e42edde51b3f7b" },
      "w1440-dpr2-s1": { v138Size: "136x64", kitSize: "136x64", v138Sha256: "1d14a1d621d7cb3ecd6a604076f3bba91def6f9538ef1038b28f8c55c829592f", kitSha256: "6388daa44564fdf2bf6ed785ac69bb38bf83cd854cc9c135b8b3e49ad53a72eb" },
      "w1440-dpr2-s1.15": { v138Size: "148x64", kitSize: "148x64", v138Sha256: "32e9251cfd98cf09e9cbc667dd4b9f080a26af7ac4acfe536a847f82808a2fa0", kitSha256: "e719ee4100f097f42d8d9dd68ae878b7004fd6dbe81491925ac82ccb319160d3" },
      "w1440-dpr2-s1.3": { v138Size: "160x64", kitSize: "160x64", v138Sha256: "c4284c55587c3a9ef6099d9589672da100fd0884b12d6190f072b6d6a699fa1c", kitSha256: "a741f232f56deb7e59f2627eb0511bbb810a0f1d8611017f1744aa901ff7fde2" },
      "w1440-dpr2-s2": { v138Size: "220x64", kitSize: "220x64", v138Sha256: "5ac4c28c09aab1e00e164efc830cb0c62b27b4b36725ecc191b0e00024892384", kitSha256: "b5ae98d50e73840d2426ec95028e7d22537a8fd856a1e0f0079ee2de577d3140" },
      "w412-dpr1-s0.8": { v138Size: "62x32", kitSize: "62x32", v138Sha256: "ad669e737a89de5f5c48ca9a4a616ad1197e5c3b1d1c6efd656b076f720f4f1b", kitSha256: "e64a0615e681cb8925860d76fa78663aee95eb9d1142600a0744c569f61f7dd7" },
      "w412-dpr1-s1": { v138Size: "68x32", kitSize: "68x32", v138Sha256: "52310c2ef2274c072fa8d35109fe898ddbaac2e9b99dbb90f4b1e69f65eae572", kitSha256: "5e88f7507b019ccfea2cf18b31b5464fc95743cfe6a6305cd02d3ad7f038f53a" },
      "w412-dpr1-s1.15": { v138Size: "74x32", kitSize: "74x32", v138Sha256: "9661eb19ab74c5cb4d70db787decb9b8baa36a7c08f20db9846194590ecead49", kitSha256: "c901170c46217f97b20c2429ffe9f66b7da85c507366868a098312168c83cc4c" },
      "w412-dpr1-s1.3": { v138Size: "80x32", kitSize: "80x32", v138Sha256: "455cb697373dd4fda6e76efafbb2a25f28108f714977968e8166a86e15c70575", kitSha256: "c52b2872959fed64b9e174c63e438bafa12a08bbb4c1275267aa95e1e804a8ab" },
      "w412-dpr1-s2": { v138Size: "110x32", kitSize: "110x32", v138Sha256: "8897331559aba781b2cf92fe97e493f53c992147ac08167a190a88c73f1cc71d", kitSha256: "b062c73591cbc04fdce0de998fe549311863da23efd167ebcb144660084c0b77" },
      "w412-dpr1.25-s0.8": { v138Size: "78x40", kitSize: "78x40", v138Sha256: "921304d9098200ee9e1a80bc4add137b6e50c88acbd5cd52aafa100737395a53", kitSha256: "d03c8b5f79101f01b388534c88e7b344b78d9d80c3f3f32d6dcf26b20f780e31" },
      "w412-dpr1.25-s1": { v138Size: "85x40", kitSize: "85x40", v138Sha256: "3835a85684905c1f468ec997ec1c00c0426592daa93c94c8bad0a5c4248921ae", kitSha256: "df030c9622001bd47b2374a0d641c30c71bece840d7ac5e73ee05ad89b12ee7d" },
      "w412-dpr1.25-s1.15": { v138Size: "93x40", kitSize: "93x40", v138Sha256: "586f2a2dd602065dc945823da287fc5f7fe703b86f2a152cd59e58533642fbca", kitSha256: "ef58021c2d9036a35056affe2171bd76736e0dbfc932d17bb227e5f991b66a0f" },
      "w412-dpr1.25-s1.3": { v138Size: "100x40", kitSize: "100x40", v138Sha256: "bdaa98a3b50d4b8220da7dc30be1da020f4e6cfcf6012235687bd7b5f1a25adc", kitSha256: "1f7c233650f9bc3aab2aaed2b868a7c26da3f21e19415e01c1bce6b67c02fb78" },
      "w412-dpr1.25-s2": { v138Size: "138x40", kitSize: "138x40", v138Sha256: "6418abda9a2fdc8aff9415dd9f31b3db44656ced8bdc9fd724672fd4bdd86ed3", kitSha256: "e47e79908aa39d3715994201f955da4f9320d50ac3d899b60ef407f7732662cb" },
      "w412-dpr1.5-s0.8": { v138Size: "93x48", kitSize: "93x48", v138Sha256: "68647cee79ebc23933475ddd7b793f254ec541c19e46042b3936a5630962b2b9", kitSha256: "287246b31715954a7ebd08b6ec91b1d881a2e4f181c5c1628ff540d4c7fa41a0" },
      "w412-dpr1.5-s1": { v138Size: "102x48", kitSize: "102x48", v138Sha256: "71eda022119bcca63bbb1503baa204d87742c83630f681dd62ef90033e478af6", kitSha256: "6e0af44384644814a08303b0967606471f3111c90ae29fcbfd6d05b58bf14b0d" },
      "w412-dpr1.5-s1.15": { v138Size: "111x48", kitSize: "111x48", v138Sha256: "aa3bce4e318193abdccd20d4454a9eff8c4c3de6b63bba232dee4075ddfe678e", kitSha256: "3050b139dd0719eb4cc72a4e1332d51cf0ba109efbcd17251302a37e18ab0c4d" },
      "w412-dpr1.5-s1.3": { v138Size: "120x48", kitSize: "120x48", v138Sha256: "af1b5042e1601b7f0d5fb34241fb232c1b49eb73be6f0faaaab70190193043fa", kitSha256: "d2a578f8b4111cb565a865a614f02ed1acda4c1217f7cc1102033ca9154d3139" },
      "w412-dpr1.5-s2": { v138Size: "165x48", kitSize: "165x48", v138Sha256: "3b95f39e2ebd1f1bf89553eae5ef45eeb272ff7b30138c734f41c6d569587032", kitSha256: "96c3e2e8a125b74e6fd9f7f6bd8b6750f084f7a4679902a0dd52c8380527345e" },
      "w412-dpr2-s0.8": { v138Size: "124x64", kitSize: "124x64", v138Sha256: "a41b4fa478f70267b5e21c8dd41c5c2156598a668769c79d00afe5e0c35dd743", kitSha256: "9dd5a464b661a46625d0856fe726cdb61618f94e2640c26de360bfb7bca9a3f6" },
      "w412-dpr2-s1": { v138Size: "136x64", kitSize: "136x64", v138Sha256: "af2343f6a2e90d2708d1fcb82b27c138fa1077346215b09ece18aab5eed4b84d", kitSha256: "890e70427b6faa5b60bc35c601801956b6f2b95746925c0c4ead357df14d95e1" },
      "w412-dpr2-s1.15": { v138Size: "148x64", kitSize: "148x64", v138Sha256: "32e9251cfd98cf09e9cbc667dd4b9f080a26af7ac4acfe536a847f82808a2fa0", kitSha256: "e719ee4100f097f42d8d9dd68ae878b7004fd6dbe81491925ac82ccb319160d3" },
      "w412-dpr2-s1.3": { v138Size: "160x64", kitSize: "160x64", v138Sha256: "2302648330ff3e56598c6f37f4981802a7b318e36a79d4281b0c6b10d7bf1a9e", kitSha256: "461365f944029da45724784679c311f0875a17a95fbfd2f24eac5deef516ae95" },
      "w412-dpr2-s2": { v138Size: "220x64", kitSize: "220x64", v138Sha256: "15e9b3e72b6b7389cf9ee1583c462ee1fabfd1336631890f89dc8dbe70058af7", kitSha256: "b19eb3799a13c4b778e62a8458a2d168f33bcfa6b524f875b2b8071ef29a933b" },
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
    // Raster only at a fractional DPR, byte-identical in three hosted runs on two runner classes (A175 step 4, A67(b)).
    {
      id: "a175-busy-icon-only-fractional-raster-s1-15",
      ruling: "Analyst A175 / A67(b)",
      cause: "A175: raster only at fractional DPR; cause not established",
      removalTrigger: "permanent",
      state: "busy-icon-only",
      pixels: {
        "w412-dpr1.25-s1.15": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "a004fce8303a199a7e62bdaf29d3d567cd545dba77f27b503fadcb9d589c29ab", kitSha256: "0694cf2661250b76c609f746ffa5a0fc08d7ecc2f54f7b24bc969b0e1f4ef54b", changed: 44, maxChannelDelta: 30 },
      },
    },
    {
      id: "a175-busy-icon-only-hover-fractional-raster-s1-15",
      ruling: "Analyst A175 / A67(b)",
      cause: "A175: raster only at fractional DPR; cause not established",
      removalTrigger: "permanent",
      state: "busy-icon-only-hover",
      pixels: {
        "w412-dpr1.25-s1.15": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "dad4c7c56d4710fd5849cc30fb7e6e2254b3c29326073a1fd2938186bbaf9720", kitSha256: "1cff56ff5242ac859aafb3f3e5db6b767dbe0e204b55e9b0a9851e4cbf30edd2", changed: 44, maxChannelDelta: 28 },
      },
    },
    {
      id: "a175-busy-icon-only-focus-fractional-raster-s1-15",
      ruling: "Analyst A175 / A67(b)",
      cause: "A175: raster only at fractional DPR; cause not established",
      removalTrigger: "permanent",
      state: "busy-icon-only-focus",
      pixels: {
        "w412-dpr1.25-s1.15": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "91b85bfeaa633bdaffef18665a66c558dda5bc2a39ecdcb434428e898411e692", kitSha256: "a1a0927556af1c3acd0954b3d44e2ca5d526e5b368e33ea243eae358a626db46", changed: 226, maxChannelDelta: 30 },
      },
    },
    {
      id: "a175-busy-icon-only-pressed-fractional-raster-s1-15",
      ruling: "Analyst A175 / A67(b)",
      cause: "A175: raster only at fractional DPR; cause not established",
      removalTrigger: "permanent",
      state: "busy-icon-only-pressed",
      pixels: {
        "w412-dpr1.25-s1.15": { v138Size: "50x50", kitSize: "50x50", v138Sha256: "dad4c7c56d4710fd5849cc30fb7e6e2254b3c29326073a1fd2938186bbaf9720", kitSha256: "1cff56ff5242ac859aafb3f3e5db6b767dbe0e204b55e9b0a9851e4cbf30edd2", changed: 44, maxChannelDelta: 28 },
      },
    },
  ],
};
