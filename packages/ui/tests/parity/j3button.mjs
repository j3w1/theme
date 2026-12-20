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
    ...["disabled-secondary-hover", "disabled-icon-only-hover"].map(state => (
      { ruling: B2, state, part: "root", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(255, 162, 167)" })),
    { ruling: B2, state: "disabled-danger-hover", part: "root", property: "color", v138: "rgb(233, 148, 153)", kit: "rgb(240, 113, 120)" },
    // The same rose label in the crop. The icon-only crop holds no text, so it is pinned at every profile where it
    // differs (no touch profile: v1.38's rule needs a hovering pointer). A labelled crop also shows the text-size gap
    // that awaits a ruling (11.499995 px in v1.38, 11.5 px in the kit), so it is pinned only where that gap draws
    // nothing: DPR 1 at text scale 0.8.
    { ruling: B2, state: "disabled-icon-only-hover", pixels: {
      "w1024-dpr1-s0.8": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1024-dpr1-s1": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1024-dpr1-s2": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1024-dpr1.25-s0.8": { v138Size: "50x50", kitSize: "50x50", kitSha256: "cdc3402b2c1116bb958601debcdea78ddaab0432b2a1c801322f71e0f4648d3f" },
      "w1024-dpr1.25-s1": { v138Size: "50x50", kitSize: "50x50", kitSha256: "c1cb99f9a359241bb38eb5253f727e80c42dc2f9cb5640972804e905b1f0e229" },
      "w1024-dpr1.25-s2": { v138Size: "50x50", kitSize: "50x50", kitSha256: "1d3620c0cdefda2d64082e82992bb45ea2835bc5c8e7c003083aaf531966852f" },
      "w1024-dpr1.5-s0.8": { v138Size: "60x60", kitSize: "60x60", kitSha256: "fa5738fa00e861274d34481538e01e1ea8494e6246f59e6c7b765f463cc12c3d" },
      "w1024-dpr1.5-s1": { v138Size: "60x60", kitSize: "60x60", kitSha256: "d0a380fcb04b7847be77079a5637622c11c89cbdf7c64524eac4b4925c594298" },
      "w1024-dpr1.5-s2": { v138Size: "60x60", kitSize: "60x60", kitSha256: "2e5944cd0fbfb9c35c68ad59ddcf9f1abd6dc2324d35d32681e2a5882368dd69" },
      "w1024-dpr2-s0.8": { v138Size: "80x80", kitSize: "80x80", kitSha256: "f4b0e3603ef83c1db09edaaef6e241ace096e83528e4a6be0792842ed527aa75" },
      "w1024-dpr2-s1": { v138Size: "80x80", kitSize: "80x80", kitSha256: "68df17a0773859c491e53eb0f8472e6c7149feb6747af7e94fd2dfdca12fd57b" },
      "w1024-dpr2-s2": { v138Size: "80x80", kitSize: "80x80", kitSha256: "b8407c2f9cdcf862b102b4e37982932bc483f0e09317c131e005faa2da948650" },
      "w1280-dpr1-s0.8": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1280-dpr1-s1": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1280-dpr1-s2": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1280-dpr1.25-s0.8": { v138Size: "50x50", kitSize: "50x50", kitSha256: "1c0fcaca4aba36e39a04b9d74d8b24ac289b8c9d4ccb0dd2c1b0ba4b36493040" },
      "w1280-dpr1.25-s1": { v138Size: "50x50", kitSize: "50x50", kitSha256: "9471df3341fd22351b82b49449d31bbb660d0b1bf66b238070bab900db0566df" },
      "w1280-dpr1.25-s2": { v138Size: "50x50", kitSize: "50x50", kitSha256: "a20b1336ce708828b349ab7bdcfdec9ac50834d7e484b67b98ff22e1f263ce07" },
      "w1280-dpr1.5-s0.8": { v138Size: "60x60", kitSize: "60x60", kitSha256: "75089f33db67e6f27054bdec60e32191cff069968c21c80a8d594834b02b3d05" },
      "w1280-dpr1.5-s1": { v138Size: "60x60", kitSize: "60x60", kitSha256: "d856f9988f8912fb5f3b1a739d9f7d96a45815d98b4a6813f5d08509f6ba11f4" },
      "w1280-dpr1.5-s2": { v138Size: "60x60", kitSize: "60x60", kitSha256: "2e5944cd0fbfb9c35c68ad59ddcf9f1abd6dc2324d35d32681e2a5882368dd69" },
      "w1280-dpr2-s0.8": { v138Size: "80x80", kitSize: "80x80", kitSha256: "462436b7bd1bdceb9d1571c98c82d648147bca77e388bf663647ba97f689599d" },
      "w1280-dpr2-s1": { v138Size: "80x80", kitSize: "80x80", kitSha256: "ae6e191d3d0f7bd0646e619372a8048e9e05a8396fa7640887ad0620c386607c" },
      "w1280-dpr2-s2": { v138Size: "80x80", kitSize: "80x80", kitSha256: "b8407c2f9cdcf862b102b4e37982932bc483f0e09317c131e005faa2da948650" },
      "w1440-dpr1-s0.8": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1440-dpr1-s1": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1440-dpr1-s2": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w1440-dpr1.25-s0.8": { v138Size: "50x50", kitSize: "50x50", kitSha256: "f5c22a554f0683b27afa1fef50f9ea584c44e8cbab52fee86c564b7e5d2e5f6b" },
      "w1440-dpr1.25-s1": { v138Size: "50x50", kitSize: "50x50", kitSha256: "9471df3341fd22351b82b49449d31bbb660d0b1bf66b238070bab900db0566df" },
      "w1440-dpr1.25-s2": { v138Size: "50x50", kitSize: "50x50", kitSha256: "a20b1336ce708828b349ab7bdcfdec9ac50834d7e484b67b98ff22e1f263ce07" },
      "w1440-dpr1.5-s0.8": { v138Size: "60x60", kitSize: "60x60", kitSha256: "75089f33db67e6f27054bdec60e32191cff069968c21c80a8d594834b02b3d05" },
      "w1440-dpr1.5-s1": { v138Size: "60x60", kitSize: "60x60", kitSha256: "d856f9988f8912fb5f3b1a739d9f7d96a45815d98b4a6813f5d08509f6ba11f4" },
      "w1440-dpr1.5-s2": { v138Size: "60x60", kitSize: "60x60", kitSha256: "2e5944cd0fbfb9c35c68ad59ddcf9f1abd6dc2324d35d32681e2a5882368dd69" },
      "w1440-dpr2-s0.8": { v138Size: "80x80", kitSize: "80x80", kitSha256: "cf0453a7e6cd4a77858a1a3f5c0c2b2a265d7f00272569a14ca584dda9d6151c" },
      "w1440-dpr2-s1": { v138Size: "80x80", kitSize: "80x80", kitSha256: "ae6e191d3d0f7bd0646e619372a8048e9e05a8396fa7640887ad0620c386607c" },
      "w1440-dpr2-s2": { v138Size: "80x80", kitSize: "80x80", kitSha256: "b8407c2f9cdcf862b102b4e37982932bc483f0e09317c131e005faa2da948650" },
      "w412-dpr1-s0.8": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w412-dpr1-s1": { v138Size: "40x40", kitSize: "40x40", kitSha256: "f7d5d81276e89d4afd7ee0389112aa05a80eb2a8e8556cbfd45c5e2f34807a1e" },
      "w412-dpr1-s2": { v138Size: "40x40", kitSize: "40x40", kitSha256: "2bc9ada7b1746ea75a50d6f3d6bf98fee84f29571af798270f07bed67fbf77be" },
      "w412-dpr1.25-s0.8": { v138Size: "50x50", kitSize: "50x50", kitSha256: "872efc319a1c6ba16e5134f8c7127a8adace8b4e798d47fe4f70b1cae1afbbde" },
      "w412-dpr1.25-s1": { v138Size: "50x50", kitSize: "50x50", kitSha256: "5029df21f6be72c62948d8c85ae10a397bd3d21ee4f417c6671ea864efdfdb4e" },
      "w412-dpr1.25-s2": { v138Size: "50x50", kitSize: "50x50", kitSha256: "fe0dedfc033545728b65eabaac082abde1dc0c0aac7af10c4b7a4e99c9056c77" },
      "w412-dpr1.5-s0.8": { v138Size: "60x60", kitSize: "60x60", kitSha256: "f8540a334a13eab9b955b631edff2e1e4d7a1d01325e897f42bd7462fbf29705" },
      "w412-dpr1.5-s1": { v138Size: "60x60", kitSize: "60x60", kitSha256: "605acdc28328cd9e4fa229de06da0456f916cd7b88e5c868a769844adff4eac7" },
      "w412-dpr1.5-s2": { v138Size: "60x60", kitSize: "60x60", kitSha256: "a4d31ce4808e1e6b27f26e2402a934c7c29c2d53b73b899644eea18af778269f" },
      "w412-dpr2-s0.8": { v138Size: "80x80", kitSize: "80x80", kitSha256: "b8407c2f9cdcf862b102b4e37982932bc483f0e09317c131e005faa2da948650" },
      "w412-dpr2-s1": { v138Size: "80x80", kitSize: "80x80", kitSha256: "3e3340484afcb849b3280cb9332548d7342d30715bcf656eeccd9768984b45b5" },
      "w412-dpr2-s2": { v138Size: "80x80", kitSize: "80x80", kitSha256: "c7c969065b4ea71012dc76c9d1c6dcb966d3c9c0ee7323e059798ee2bbb26bbd" },
    } },
    { ruling: B2, state: "disabled-secondary-hover", pixels: {
      "w1024-dpr1-s0.8": { v138Size: "68x32", kitSize: "68x32", kitSha256: "f1de822a59219027d8e37c1b644f333aec7bb07b105d082df284357e0fc48327" },
      "w1280-dpr1-s0.8": { v138Size: "68x32", kitSize: "68x32", kitSha256: "f1de822a59219027d8e37c1b644f333aec7bb07b105d082df284357e0fc48327" },
      "w1440-dpr1-s0.8": { v138Size: "68x32", kitSize: "68x32", kitSha256: "f1de822a59219027d8e37c1b644f333aec7bb07b105d082df284357e0fc48327" },
      "w412-dpr1-s0.8": { v138Size: "68x32", kitSize: "68x32", kitSha256: "f1de822a59219027d8e37c1b644f333aec7bb07b105d082df284357e0fc48327" },
    } },
    { ruling: B2, state: "disabled-danger-hover", pixels: {
      "w1024-dpr1-s0.8": { v138Size: "62x32", kitSize: "62x32", kitSha256: "e64a0615e681cb8925860d76fa78663aee95eb9d1142600a0744c569f61f7dd7" },
      "w1280-dpr1-s0.8": { v138Size: "62x32", kitSize: "62x32", kitSha256: "e64a0615e681cb8925860d76fa78663aee95eb9d1142600a0744c569f61f7dd7" },
      "w1440-dpr1-s0.8": { v138Size: "62x32", kitSize: "62x32", kitSha256: "e64a0615e681cb8925860d76fa78663aee95eb9d1142600a0744c569f61f7dd7" },
      "w412-dpr1-s0.8": { v138Size: "62x32", kitSize: "62x32", kitSha256: "e64a0615e681cb8925860d76fa78663aee95eb9d1142600a0744c569f61f7dd7" },
    } },
  ],
};
