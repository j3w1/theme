// J3ConfirmDialog against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 22 (Overlays > Dialogs): Standard confirm, Danger filled confirm and Async busy confirm in #states.
// Listed here are only the value differences that existing rulings already give J3Dialog's shared parts. The danger
// button has v1.38's exact colours through the D-083 roles. Pixel pins: hosted runs 51464049912 and 51464055613 (A262),
// state busy and text sizes 1.15 and 1.3: 51522566024 and 51529697026 (A339, A347).

const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .open-sample > section.inline-dialog`;
const kit = "#parity-confirm-dialog";
const PROSE_LINE_HEIGHT = {
  ruling: "Analyst A15 + A25 + A50.1 + A53 + A73(1) + D-061: v1.38's inline dialog root and content inherit line-height 1.6 from the docs article, the kit's inherit J3Provider's body line-height; neither holds direct text",
  cause: "The inline dialog root and content wrapper inherit J3Provider's body line-height instead of the v1.38 docs article's 1.6; neither holds direct text.",
  removalTrigger: "permanent",
};
const A29_TITLE = "A29: at 1.25 and 1.5 dppx v1.38 draws the title line 1 CSS px thick, the kit 1 device pixel.";
const A87_2_RULING = "A262; A87.2, as j3dialog.mjs: v1.38 defect, dialog content overflows its frame at high text scale (WCAG 1.4.4); the kit keeps it inside the frame, wraps title and message and stacks the footer buttons with 8 px around them";
const A87_2_CAUSE = "At text scale 2 v1.38's one-line title widens header, body and footer past the frame; the kit wraps the title and the message inside it and stacks the two footer buttons.";

const A339_RULING = "Analyst A339 (button.states): state busy, Cancel only";
const A339_CAUSE = "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active";

const danger = { title: "Delete draft?", message: "Removes the draft permanently.", confirm: "Delete", danger: true };

export default {
  id: "j3confirmdialog",
  route: "/components/j3confirmdialog/",
  v138: { hash: "j3confirmdialog" },
  kit: {
    fixture: "/tests/browser/parity-dialog-drawer.ts",
    component: "J3ConfirmDialog",
    width: "container",
    props: { id: "parity-confirm-dialog", open: true, stage: "dialog-state" },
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
      inventory: "Standard confirm",
      drive: "rest",
      v138: stateUnit(1),
      kit,
      props: { title: "Publish v5.0.0?", message: "Creates an immutable release tarball.", confirm: "Publish" },
    },
    danger: { inventory: "Danger filled confirm", drive: "rest", v138: stateUnit(2), kit, props: danger },
    busy: { inventory: "Async busy confirm", drive: "rest", v138: stateUnit(3), kit, props: { ...danger, loading: true } },
  },
  allow: [
    ...["root", "content"].flatMap((part) =>
      [[0.8, "16.64px", "14.4px"], [1, "20.8px", "18px"], [1.15, "23.92px", "20.7px"], [1.3, "27.04px", "23.4px"], [2, "41.6px", "36px"]]
        .map(([scale, v138, kitValue]) => ({
          id: `a50-confirm-${part}-line-height-s${String(scale).replace(".", "-")}`,
          ...PROSE_LINE_HEIGHT, state: "*", scale, part, property: "line-height", v138, kit: kitValue,
        }))),
    // States, part, property, width (undefined: every mouse width, as in j3dialog.mjs; the values occur on desktop), v1.38 px, kit px.
    ...[
      [["standard"], "root", "height", undefined, 186, 322],
      [["standard"], "root", "height", 412, 178, 246],
      [["standard"], "content", "height", undefined, 184, 320],
      [["standard"], "content", "height", 412, 176, 244],
      [["standard"], "header", "width", undefined, 312, 232],
      [["standard"], "header", "width", 1024, 312, 225.328125],
      [["standard"], "header", "width", 412, 304, 298],
      [["standard", "danger", "busy"], "header", "height", undefined, 40, 72],
      [["standard"], "title", "width", undefined, 240, 160],
      [["standard"], "title", "width", 1024, 240, 153.328125],
      [["standard"], "title", "width", 412, 240, 234],
      [["standard", "danger", "busy"], "title", "height", undefined, 36, 72],
      [["standard"], "body", "width", undefined, 312, 232],
      [["standard"], "body", "width", 1024, 312, 225.328125],
      [["standard"], "body", "width", 412, 304, 298],
      [["standard"], "body", "height", undefined, 104, 176],
      [["standard"], "body", "height", 412, 96, 132],
      [["standard"], "footer", "width", undefined, 312, 232],
      [["standard"], "footer", "width", 1024, 312, 225.328125],
      [["standard"], "footer", "width", 412, 304, 298],
      [["standard", "danger", "busy"], "footer", "height", undefined, 40, 72],
      [["danger", "busy"], "root", "height", undefined, 186, 286],
      [["danger", "busy"], "content", "height", undefined, 184, 284],
      [["danger", "busy"], "header", "width", undefined, 280, 232],
      [["danger", "busy"], "header", "width", 1024, 280, 225.328125],
      [["danger", "busy"], "title", "width", undefined, 208, 160],
      [["danger", "busy"], "title", "width", 1024, 208, 153.328125],
      [["danger", "busy"], "body", "width", undefined, 280, 232],
      [["danger", "busy"], "body", "width", 1024, 280, 225.328125],
      [["danger", "busy"], "body", "height", undefined, 104, 140],
      [["danger", "busy"], "footer", "width", undefined, 280, 232],
      [["danger", "busy"], "footer", "width", 1024, 280, 225.328125],
    ].flatMap(([states, part, property, width, v138, kitValue]) => states.map((state) => ({
      id: `a87-2-confirm-${state}-${part}-${property}-${width ? `w${width}` : "desktop"}-s2`, ruling: A87_2_RULING, cause: A87_2_CAUSE, removalTrigger: "permanent",
      state, ...(width ? { width } : {}), scale: 2, touch: false, part, property, v138, kit: kitValue,
    }))),
    {
      id: "a87-2-confirm-standard-overflow-integer-dpr-pixels", ruling: A87_2_RULING, cause: A87_2_CAUSE,
      removalTrigger: "permanent", state: "standard",
      pixels: {
        "w1440-dpr1-s2": { v138Size: "242x194", kitSize: "242x330", changed: 42964, v138Sha256: "cf19a962fbcdd2b03527c62a71acf45be867ad2973ef8b609978f9878979d0fb", kitSha256: "29bcb9e10e2a94c955de869ca395df1296a393a2a0f2d8e1bbe120a924c6b65f" },
        "w1440-dpr2-s2": { v138Size: "484x388", kitSize: "484x660", changed: 165910, v138Sha256: "efbe40a04bcdf85b6406d791c8e1f3860011afc037c41a1693b844ebba5062b4", kitSha256: "4147f5c3593c4fad57ce80bf3be29687a1cee75dc17bb07595efc19280104d0b" },
        "w1280-dpr1-s2": { v138Size: "242x194", kitSize: "242x330", changed: 42964, v138Sha256: "cf19a962fbcdd2b03527c62a71acf45be867ad2973ef8b609978f9878979d0fb", kitSha256: "e31759a22e43f2a27f1affe631af4688725038ad300eb458bbe94071563070f0" },
        "w1280-dpr2-s2": { v138Size: "484x388", kitSize: "484x660", changed: 165910, v138Sha256: "efbe40a04bcdf85b6406d791c8e1f3860011afc037c41a1693b844ebba5062b4", kitSha256: "4147f5c3593c4fad57ce80bf3be29687a1cee75dc17bb07595efc19280104d0b" },
        "w1024-dpr1-s2": { v138Size: "235x194", kitSize: "235x330", changed: 41636, v138Sha256: "30590fecf7b434d589aa996f589df7655fcfd3850776c8c3a4f9ec15da1717c5", kitSha256: "e363d71121ce8364d16fbb2e893a85ae3caf03016111093a464d98188076fdf4" },
        "w1024-dpr2-s2": { v138Size: "470x388", kitSize: "470x660", changed: 160726, v138Sha256: "3130ba0312bdcc78f8229df0555c48598b0fb26d4f5dcb1aef3e90b7313657fe", kitSha256: "6d760d0c950d1f4ce13e2309f55b6ed3badf6758c0330edebca78f1225819d74" },
        "w412-dpr1-s2": { v138Size: "308x186", kitSize: "308x254", changed: 33729, v138Sha256: "10f2f7bd8401fb9c8eff7e5cc0c36b54b87f7b619bb3ffa1bc959842396bfcde", kitSha256: "6bca39de2882b4a47b12f631c9d4cf1758688916f8e975ae1a5386a7b9272908" },
        "w412-dpr2-s2": { v138Size: "616x372", kitSize: "616x508", changed: 127784, v138Sha256: "7ce99fd52d054b295088a813fe6a2f16a70194d56c6bb4b0997a958c6281f813", kitSha256: "41e2ba1f6cc9781368c6410bca3828b0459cd3f3bca0965244bbb600abfe95be" },
      },
    },
    {
      id: "a87-2-confirm-standard-overflow-fractional-dpr-pixels", ruling: `${A87_2_RULING}; ${A29_TITLE}`, cause: `${A87_2_CAUSE} ${A29_TITLE}`,
      removalTrigger: "permanent", state: "standard",
      pixels: {
        "w1440-dpr1.25-s2": { v138Size: "303x243", kitSize: "303x413", changed: 67458, v138Sha256: "bdcd897af8183b0cc4043a85c6efd06e7bc0b357b79bdf536c6ac1fb2e01b2e3", kitSha256: "8f27a5677b6e9cce97c93dcadf30d0b2a41388d31af9c25382e2e4a01986d08b" },
        "w1440-dpr1.5-s2": { v138Size: "363x291", kitSize: "363x495", changed: 95227, v138Sha256: "d83827502901d19639715aa56923b9afc1af99583db0160b0f3a6686484a0015", kitSha256: "8c11f7b4d62eb78801bd4896a5bc13172a0293e7cb3cb87ab8e01d01f80e3ba0" },
        "w1280-dpr1.25-s2": { v138Size: "303x243", kitSize: "303x413", changed: 67458, v138Sha256: "bdcd897af8183b0cc4043a85c6efd06e7bc0b357b79bdf536c6ac1fb2e01b2e3", kitSha256: "8f27a5677b6e9cce97c93dcadf30d0b2a41388d31af9c25382e2e4a01986d08b" },
        "w1280-dpr1.5-s2": { v138Size: "363x291", kitSize: "363x495", changed: 95227, v138Sha256: "d83827502901d19639715aa56923b9afc1af99583db0160b0f3a6686484a0015", kitSha256: "22128d7b3ae64146ddcd0b93d97b7f05a815582553cd9bfef02285c5f9e7e7a9" },
        "w1024-dpr1.25-s2": { v138Size: "294x243", kitSize: "294x413", changed: 65347, v138Sha256: "16f6ec987b714d984601eeef0582e41e1ccf2a257cdcdbd6bef328d3df0f43d4", kitSha256: "0969ce2f7fafc38e628aba9894bc341cb1c46a75f5ed004c6c94099aeb2ddae0" },
        "w1024-dpr1.5-s2": { v138Size: "353x291", kitSize: "353x495", changed: 92395, v138Sha256: "031758d601c217892720e026203076fa1cd1d38af8569572cefe3b860d103ea0", kitSha256: "24540ddc3038664b750110bad3269e7327c2ff5ae9534bf0b50e707ef0bb799c" },
        "w412-dpr1.25-s2": { v138Size: "385x233", kitSize: "385x318", changed: 53112, v138Sha256: "af756774e6f043dd429747cb099bf72edfa470a1b4d21d6a76a92ace79d6b9de", kitSha256: "c404ebfa7663a84cdce57954dc5b3b07a76de48f9726e27e3ae7a6dff6bc1229" },
        "w412-dpr1.5-s2": { v138Size: "462x279", kitSize: "462x381", changed: 74630, v138Sha256: "50dfea19eb851e995f7c7c705374509f3ac395e0333e7f50d8bc1da2ea1ec142", kitSha256: "7f9b6c83094125bd10ae7a8de1d3949fd473f865cbfd3688f076f87688bca1a1" },
      },
    },
    {
      id: "a87-2-confirm-danger-overflow-integer-dpr-pixels", ruling: A87_2_RULING, cause: A87_2_CAUSE,
      removalTrigger: "permanent", state: "danger",
      pixels: {
        "w1440-dpr1-s2": { v138Size: "242x194", kitSize: "242x294", changed: 35757, v138Sha256: "616b53dcd9cad85b956a7c0d3e02bf0bf4e625a3422565d41b64bc320ed874fb", kitSha256: "4312b33dcc027f80b1660f4278921c1f180cd59430380e6f312969dac194347c" },
        "w1440-dpr2-s2": { v138Size: "484x388", kitSize: "484x588", changed: 137486, v138Sha256: "efdb1ae18f0c4f363a2fca768684ddeb4daace2bc78bfa051c23423bdc38a95e", kitSha256: "e1ccbda5fe85f5dc6ef9ce6865968b92bcdf3ae9df7235b27733668e0c2d0f8e" },
        "w1280-dpr1-s2": { v138Size: "242x194", kitSize: "242x294", changed: 35757, v138Sha256: "616b53dcd9cad85b956a7c0d3e02bf0bf4e625a3422565d41b64bc320ed874fb", kitSha256: "4312b33dcc027f80b1660f4278921c1f180cd59430380e6f312969dac194347c" },
        "w1280-dpr2-s2": { v138Size: "484x388", kitSize: "484x588", changed: 137486, v138Sha256: "efdb1ae18f0c4f363a2fca768684ddeb4daace2bc78bfa051c23423bdc38a95e", kitSha256: "c9d991de36d9041af1e01300f4f0b8a7321ec427a484821b5bc297ec00814e1c" },
        "w1024-dpr1-s2": { v138Size: "235x194", kitSize: "235x294", changed: 34899, v138Sha256: "8e0c82172d43b6c9d7b65942cac0852834e2eca5104cb986ebb84c8c93aad4dc", kitSha256: "65d1f57ac6b403a87913e8068b3e2f0fcdba1b030dc1a024fa56edfe9e61f21e" },
        "w1024-dpr2-s2": { v138Size: "470x388", kitSize: "470x588", changed: 134084, v138Sha256: "c396b9785ca9d5f03265d53978cee5506fc76f2b528d6bf720f065544528087a", kitSha256: "f2739baf89b0240dd7bc718d9c19f2b01b0549915216e9961a4e4e27396489cc" },
      },
    },
    {
      id: "a87-2-confirm-danger-overflow-fractional-dpr-pixels", ruling: `${A87_2_RULING}; ${A29_TITLE}`, cause: `${A87_2_CAUSE} ${A29_TITLE}`,
      removalTrigger: "permanent", state: "danger",
      pixels: {
        "w1440-dpr1.25-s2": { v138Size: "303x243", kitSize: "303x368", changed: 56515, v138Sha256: "e24c13682bcb381b64805cc2cca5634233a9da19a4922c1849d8fe0ebe5ef7e3", kitSha256: "d9997897a08feab65b32f4b8e3437e83709226737c97693ba3fbab543a34e0d7" },
        "w1440-dpr1.5-s2": { v138Size: "363x291", kitSize: "363x441", changed: 79609, v138Sha256: "77962d5b51f4850a0d0847205a9d4bbc72c83576c0e7470ef8d640d64c4eb931", kitSha256: "69f2a17ce1a733fb8564c98442c698d6638bf7caa761bf0019db1279390bba95" },
        "w1280-dpr1.25-s2": { v138Size: "303x243", kitSize: "303x368", changed: 56515, v138Sha256: "e24c13682bcb381b64805cc2cca5634233a9da19a4922c1849d8fe0ebe5ef7e3", kitSha256: "d9997897a08feab65b32f4b8e3437e83709226737c97693ba3fbab543a34e0d7" },
        "w1280-dpr1.5-s2": { v138Size: "363x291", kitSize: "363x441", changed: 79609, v138Sha256: "77962d5b51f4850a0d0847205a9d4bbc72c83576c0e7470ef8d640d64c4eb931", kitSha256: "69f2a17ce1a733fb8564c98442c698d6638bf7caa761bf0019db1279390bba95" },
        "w1024-dpr1.25-s2": { v138Size: "294x243", kitSize: "294x368", changed: 55144, v138Sha256: "26460646d5339da2a63eca98fbd14aebe3fbcc6d1ffdef29ea72700ae9ed85aa", kitSha256: "6d4385dd89423a3d392869fe80ae6bd138e1f315a298a48b38418311f1c35f93" },
        "w1024-dpr1.5-s2": { v138Size: "353x291", kitSize: "353x441", changed: 77844, v138Sha256: "8cc9db7f47b2bdd389e5b74cec38c66a9c9642dcf891573e057061bd02c10315", kitSha256: "022415aded18d01734a18dd9465cc6a9a4992f3e25ac6eb6e8035412ae663064" },
      },
    },
    {
      id: "a87-2-confirm-busy-overflow-integer-dpr-pixels", ruling: `${A87_2_RULING}; ${A339_RULING}; changed counts as before`, cause: `${A87_2_CAUSE} ${A339_CAUSE}`,
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr1-s2": { v138Size: "242x194", kitSize: "242x294", changed: 34830, v138Sha256: "0d2dd8b9df911e02a2c6bb9174699ea1fa16e71fce2e97828818f55cb23f1281", kitSha256: "cbe6a14feff8f366427adabb175027e068aac48b6b10d1124c560e57d99549e0" },
        "w1440-dpr2-s2": { v138Size: "484x388", kitSize: "484x588", changed: 133559, v138Sha256: "5a39a9bb82e56b784e7699edf3d0ef5d07c78e521a00032a10d212bcffc60441", kitSha256: "fc33dd67d06475cab26fb6654c164cd3c7563270802a772492ebdb488279361a" },
        "w1280-dpr1-s2": { v138Size: "242x194", kitSize: "242x294", changed: 34830, v138Sha256: "ecb1b9dd04d8137e05271944263bf66d06c0ef0d9aeca3504f70c9bd66da11c2", kitSha256: "c17547ca9d792e8f881434cfbb255c6ce5936e334764a1c2b8fea7f469a400b1" },
        "w1280-dpr2-s2": { v138Size: "484x388", kitSize: "484x588", changed: 133559, v138Sha256: "5a39a9bb82e56b784e7699edf3d0ef5d07c78e521a00032a10d212bcffc60441", kitSha256: "10198a93d900ddd112d19934f6ff046c9f55a13df50a8c0940f74af0dc87afdc" },
        "w1024-dpr1-s2": { v138Size: "235x194", kitSize: "235x294", changed: 33880, v138Sha256: "21c9c2299ab8fea394245296029d7027050e7e514a0c64d1c3075f9372ba2197", kitSha256: "536dee64f5e909a2d7d05828b0f9efa2c1fff6a092266fe192f805dbab074be2" },
        "w1024-dpr2-s2": { v138Size: "470x388", kitSize: "470x588", changed: 129864, v138Sha256: "27d28715c9042e9838df6038ecfd099d4b4ec47fae50b67c12044e8ddcc68bcd", kitSha256: "af592c9b650c416150a24c10829f87e8785760962b1ab5badf6069e9c5060028" },
      },
    },
    {
      id: "a87-2-confirm-busy-overflow-fractional-dpr-pixels", ruling: `${A87_2_RULING}; ${A29_TITLE}; ${A339_RULING}; changed counts as before`, cause: `${A87_2_CAUSE} ${A29_TITLE} ${A339_CAUSE}`,
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr1.25-s2": { v138Size: "303x243", kitSize: "303x368", changed: 54865, v138Sha256: "4494a4b4f690d4a864e27d6891610c4ab30975f4550ca304dd4203dd6fee15aa", kitSha256: "1d9daba9da3e4d5ffca821f59160b87a9eac87db6a61c24fe61f00d4756f9c77" },
        "w1440-dpr1.5-s2": { v138Size: "363x291", kitSize: "363x441", changed: 77549, v138Sha256: "c921abf2dcd0c3e84f05ed1d005cc1be65304a2eed0857e9d07c5b08d470ed9e", kitSha256: "797c1d0371c1648a50f4dd12bb5ebb86135dcf012d2e8f959bcd4f9b7bc177b2" },
        "w1280-dpr1.25-s2": { v138Size: "303x243", kitSize: "303x368", changed: 54865, v138Sha256: "f90d9781a5c99e1cbf699b4e762e568fb951dc2f1c687f82f8477e4c56ee86c5", kitSha256: "5fb773c2004f597a3d91fd515ed3f20d11864088659daeb27a69fe9740638ca6" },
        "w1280-dpr1.5-s2": { v138Size: "363x291", kitSize: "363x441", changed: 77549, v138Sha256: "c921abf2dcd0c3e84f05ed1d005cc1be65304a2eed0857e9d07c5b08d470ed9e", kitSha256: "1b8d1bd7fb9e776c9567acf6a5a38a16038fcb843fd0dc9af718ee0057d9f6b1" },
        "w1024-dpr1.25-s2": { v138Size: "294x243", kitSize: "294x368", changed: 53471, v138Sha256: "cd3d675ee03cf05acb502ca9b0d542c8042c9807968504d05e4115c40078720a", kitSha256: "8abf2099b102017db4f77d4a190103926678cba8652c753718f29cfc08790287" },
        "w1024-dpr1.5-s2": { v138Size: "353x291", kitSize: "353x441", changed: 75606, v138Sha256: "2741d41b40ff29358dbbe36a61f60816767a6680ed9c7844174b521099250b6f", kitSha256: "272a3f776e56bf3d5f7107d9ee5ce7054369dc6b5e79cb68ba9f5c10e93dc472" },
      },
    },
    { id: "a339-busy-cancel-opacity", ruling: A339_RULING, cause: A339_CAUSE, removalTrigger: "permanent", state: "busy", part: "cancel", property: "opacity", v138: "1", kit: "0.38" },
    { id: "a339-busy-cancel-background-color", ruling: A339_RULING, cause: A339_CAUSE, removalTrigger: "permanent", state: "busy", part: "cancel", property: "background-color", v138: "rgb(0, 0, 0)", kit: "rgba(0, 0, 0, 0)" },
    { id: "a339-busy-cancel-border-top-color", ruling: A339_RULING, cause: A339_CAUSE, removalTrigger: "permanent", state: "busy", part: "cancel", property: "border-top-color", v138: "rgb(72, 43, 43)", kit: "rgb(42, 26, 26)" },
    { id: "a339-busy-cancel-border-right-color", ruling: A339_RULING, cause: A339_CAUSE, removalTrigger: "permanent", state: "busy", part: "cancel", property: "border-right-color", v138: "rgb(72, 43, 43)", kit: "rgb(42, 26, 26)" },
    { id: "a339-busy-cancel-border-bottom-color", ruling: A339_RULING, cause: A339_CAUSE, removalTrigger: "permanent", state: "busy", part: "cancel", property: "border-bottom-color", v138: "rgb(72, 43, 43)", kit: "rgb(42, 26, 26)" },
    { id: "a339-busy-cancel-border-left-color", ruling: A339_RULING, cause: A339_CAUSE, removalTrigger: "permanent", state: "busy", part: "cancel", property: "border-left-color", v138: "rgb(72, 43, 43)", kit: "rgb(42, 26, 26)" },
    {
      id: "a339-busy-w1440-dpr1-s0-8",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: A339 Cancel: 271 px (largest step 150); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr1-s0.8": { v138Size: "242x136", kitSize: "242x136", changed: 271, v138Sha256: "93b300b88c625af518f0cf7bf2dc25c45e87d8b0a38eace4ed47f64025d71b8e", kitSha256: "719a26c7283070a72a81e0aa398ff10db0b63a5e1feef22618584dfb797956fe" },
        "w1280-dpr1-s0.8": { v138Size: "242x136", kitSize: "242x136", changed: 271, v138Sha256: "93b300b88c625af518f0cf7bf2dc25c45e87d8b0a38eace4ed47f64025d71b8e", kitSha256: "719a26c7283070a72a81e0aa398ff10db0b63a5e1feef22618584dfb797956fe" },
        "w1024-dpr1-s0.8": { v138Size: "235x136", kitSize: "235x136", changed: 271, v138Sha256: "764150151681950c042cb019c8a073f18c30d3c927f886546f1835fdfb9c3a64", kitSha256: "92305262929e9d28d7271498ad2504b8c4798302083fbd359b35efcebfb82d56" },
        "w412-dpr1-s0.8": { v138Size: "308x128", kitSize: "308x128", changed: 271, v138Sha256: "d7daca260c866addc48f185866835dc9e229611fbd2a65429177093af817bebe", kitSha256: "c359d09762850d47ae39b9519ee8665d1738f3c9899e796b198ee27dca18a1a8" },
      },
    },
    {
      id: "a339-busy-w1440-dpr1-s1",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: A339 Cancel: 353 px (largest step 158); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr1-s1": { v138Size: "242x158", kitSize: "242x158", changed: 353, v138Sha256: "d1e199daa44015a261b4a06efdb1c50f0bdd3e22f077f03847259ab78447e0db", kitSha256: "9316f9ec931f3f54868eb081c5a2b9f56b196f324245d0d951bc479c49e60965" },
        "w1280-dpr1-s1": { v138Size: "242x158", kitSize: "242x158", changed: 353, v138Sha256: "d1e199daa44015a261b4a06efdb1c50f0bdd3e22f077f03847259ab78447e0db", kitSha256: "9316f9ec931f3f54868eb081c5a2b9f56b196f324245d0d951bc479c49e60965" },
        "w1024-dpr1-s1": { v138Size: "235x158", kitSize: "235x158", changed: 353, v138Sha256: "2e588354678de6b9e274b281a976762dedc9f6eaf50e16a6bf66ffe6c0aa70c9", kitSha256: "25be110ebe8bbbc40231648734dcc0bb5a600c3504f581f30db48cc1f91c76d3" },
        "w412-dpr1-s1": { v138Size: "308x132", kitSize: "308x132", changed: 353, v138Sha256: "da46d8ec693217949582929f87fb1d81bec194963e0e2f511e6ce2532f312133", kitSha256: "317cf503e44189f4cbf44442802908e62b72bd1d82a0ae821617ca2dd9776d00" },
      },
    },
    {
      id: "a339-busy-w1440-dpr1-s1-15",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: A339 Cancel: 401 px (largest step 158); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr1-s1.15": { v138Size: "242x163", kitSize: "242x163", changed: 401, v138Sha256: "86a73c20e2ae312b920515bad88923a8a8d57f05e7991dd20e23d2ddd9c2d25e", kitSha256: "7b27499f50acb6b7767445a6df396567deeee37611cc680ce7f382084acf34d4" },
        "w1280-dpr1-s1.15": { v138Size: "242x163", kitSize: "242x163", changed: 401, v138Sha256: "86a73c20e2ae312b920515bad88923a8a8d57f05e7991dd20e23d2ddd9c2d25e", kitSha256: "7b27499f50acb6b7767445a6df396567deeee37611cc680ce7f382084acf34d4" },
        "w1024-dpr1-s1.15": { v138Size: "235x163", kitSize: "235x163", changed: 401, v138Sha256: "d6a5f9573d27928313cae2959f04abf6dd0d7bd6e35b66ac1228f8c05a890f44", kitSha256: "550a4bf905cb1e8911890b44ab27d54ea46448ed7754f058786d1c1870cea06a" },
        "w412-dpr1-s1.15": { v138Size: "308x134", kitSize: "308x134", changed: 401, v138Sha256: "f763a883f69f6df72d1b39e4babd334d4001d38a06ccd563176a2bbf2f30f922", kitSha256: "ec6c2e9108bc4cea59cea21783c86821d327aefc90b1ab01d72876412ae6bb8a" },
      },
    },
    {
      id: "a339-busy-w1440-dpr1-s1-3",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: A339 Cancel: 429 px (largest step 158); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr1-s1.3": { v138Size: "242x168", kitSize: "242x168", changed: 429, v138Sha256: "f92f9fa3d6ba2e034ab5e5b63a29e689e46aecce0d16e406b1ec8549b770ecd4", kitSha256: "9a7b878e39758eda7239d991926fdb3a7f18ec53242e33761a1c20f4394eddb1" },
        "w1280-dpr1-s1.3": { v138Size: "242x168", kitSize: "242x168", changed: 429, v138Sha256: "f92f9fa3d6ba2e034ab5e5b63a29e689e46aecce0d16e406b1ec8549b770ecd4", kitSha256: "02ff25870470e800a9f07ddeb181505befdabddffc033c3d13878ce03f844194" },
        "w1024-dpr1-s1.3": { v138Size: "235x168", kitSize: "235x168", changed: 429, v138Sha256: "037ecca04c155f14afdefd581a5c926460c6ddaf0753139ec5893bdd559e4373", kitSha256: "528967c39023288d909b3e9e010d7e90d4782a0fd292f8efd48aa92f5af4c180" },
        "w412-dpr1-s1.3": { v138Size: "308x137", kitSize: "308x137", changed: 429, v138Sha256: "bddcbe011e1937c3b314780bbda0d381567abf3c6ac6389ef1838525d69d8f80", kitSha256: "6af3b429a0a0a70a0f217eb6caa7e6ebf2a5750c81c9da833b68310d0105176a" },
      },
    },
    {
      id: "a339-busy-w1440-dpr1-25-s0-8",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 569 + 251 + 9 = 829 px, 0 unassigned; A339 Cancel: 569 px (largest step 158); A29 title line: 251 px (largest step 31); A87.2 title overhang: 9 px (largest step 10); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line, A87.2 title overhang",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr1.25-s0.8": { v138Size: "303x170", kitSize: "303x170", changed: 829, v138Sha256: "4d72ac71d5bbd183402bb73ecc9c1fdbad48a557c525e123cb7f13c82d516393", kitSha256: "da926c7aa11c6a8822699e227cd99faa6e03abaed1b3e9fad9b0233245212858" },
        "w1280-dpr1.25-s0.8": { v138Size: "303x170", kitSize: "303x170", changed: 829, v138Sha256: "4d72ac71d5bbd183402bb73ecc9c1fdbad48a557c525e123cb7f13c82d516393", kitSha256: "da926c7aa11c6a8822699e227cd99faa6e03abaed1b3e9fad9b0233245212858" },
      },
    },
    {
      id: "a339-busy-w1440-dpr1-25-s1",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 652 + 251 = 903 px, 0 unassigned; A339 Cancel: 652 px (largest step 158); A29 title line: 251 px (largest step 31); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr1.25-s1": { v138Size: "303x198", kitSize: "303x198", changed: 903, v138Sha256: "224a73cb83dbb75148acd709a8e5423980de3734ffb84d2d70c94f2182fac583", kitSha256: "f40a5130760e098c38749c5beec56b3fc9ee4d646edde06d7f0f43f6293c5e8e" },
        "w1280-dpr1.25-s1": { v138Size: "303x198", kitSize: "303x198", changed: 903, v138Sha256: "224a73cb83dbb75148acd709a8e5423980de3734ffb84d2d70c94f2182fac583", kitSha256: "f40a5130760e098c38749c5beec56b3fc9ee4d646edde06d7f0f43f6293c5e8e" },
      },
    },
    {
      id: "a339-busy-w1440-dpr1-25-s1-15",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 753 + 251 = 1004 px, 0 unassigned; A339 Cancel: 753 px (largest step 158); A29 title line: 251 px (largest step 31); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr1.25-s1.15": { v138Size: "303x204", kitSize: "303x204", changed: 1004, v138Sha256: "e8665965ae4eeeec5f3b93569cdf7ca71ccbbdb0439661f5386c4c9ff9403348", kitSha256: "d9988d94958832bbf4c44a969852d12ce14073db978391b9790d93a8ab74d07e" },
        "w1280-dpr1.25-s1.15": { v138Size: "303x204", kitSize: "303x204", changed: 1004, v138Sha256: "e8665965ae4eeeec5f3b93569cdf7ca71ccbbdb0439661f5386c4c9ff9403348", kitSha256: "d9988d94958832bbf4c44a969852d12ce14073db978391b9790d93a8ab74d07e" },
      },
    },
    {
      id: "a339-busy-w1440-dpr1-25-s1-3",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 875 + 251 = 1126 px, 0 unassigned; A339 Cancel: 875 px (largest step 158); A29 title line: 251 px (largest step 31); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr1.25-s1.3": { v138Size: "303x210", kitSize: "303x210", changed: 1126, v138Sha256: "b62bea083c4005981042d55a52505f57f8999c70fb04c2ad1cc9edd9daf05259", kitSha256: "1b7440036e8b8658fef8325d3abc959423f717b41814a0ffe4e811087edfb371" },
        "w1280-dpr1.25-s1.3": { v138Size: "303x210", kitSize: "303x210", changed: 1126, v138Sha256: "b62bea083c4005981042d55a52505f57f8999c70fb04c2ad1cc9edd9daf05259", kitSha256: "f4f688f0a9bacf2f5c28442f8dfb8bbc73ec06043c5123e3aa6edaa7f289f4d7" },
      },
    },
    {
      id: "a339-busy-w1440-dpr1-5-s0-8",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 699 + 301 + 2 = 1002 px, 0 unassigned; A339 Cancel: 699 px (largest step 158); A29 title line: 301 px (largest step 63); A48 raster, outside Cancel's box: 2 px (largest step 4); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line, A48 raster, outside Cancel's box",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr1.5-s0.8": { v138Size: "363x204", kitSize: "363x204", changed: 1002, v138Sha256: "a6bf0bccb972e327ffb8fe39619a9c31101a28497def23c390d85ad5df9795bb", kitSha256: "d200de8de7e865e5617d8809173fcdbafbbaea6c660f097363a42b78eb44c185" },
        "w1280-dpr1.5-s0.8": { v138Size: "363x204", kitSize: "363x204", changed: 1002, v138Sha256: "a375cc3e91cca527ce337e9651d48e695d6726bd0ca9700af359cbfc53ddcc05", kitSha256: "e9d34330a31862f0a7fe03f99821a56ba87ae36f111086f5cef588e3bf3c3640" },
      },
    },
    {
      id: "a339-busy-w1440-dpr1-5-s1",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 829 + 301 + 463 = 1593 px, 0 unassigned; A339 Cancel: 829 px (largest step 158); A29 title line: 301 px (largest step 63); A48 raster, outside Cancel's box: 463 px (largest step 23); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line, A48 raster, outside Cancel's box",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr1.5-s1": { v138Size: "363x237", kitSize: "363x237", changed: 1593, v138Sha256: "0ea565822379d1d082eecc44e50369c2473924ab8c6ab450b52b05f659a416ac", kitSha256: "18660e3b1bf2b2ccb07ecfa6f2b383bb562b30fd90cd82f760cc7ee50f88e5fc" },
      },
    },
    {
      id: "a339-busy-w1440-dpr1-5-s1-15",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 943 + 301 + 114 = 1358 px, 0 unassigned; A339 Cancel: 943 px (largest step 158); A29 title line: 301 px (largest step 63); A48 raster, outside Cancel's box: 114 px (largest step 23); those A48 pixels are the close cross, the same pixels as at text size 1 in the A262 runs; byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line, A48 raster, outside Cancel's box",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr1.5-s1.15": { v138Size: "363x245", kitSize: "363x245", changed: 1358, v138Sha256: "defa0c58765eefa2e1ff703da27650883dedef93fb211ae9bcc6433d83af70b1", kitSha256: "bb667fda8f8736e06d81a8f2c7fb69970e8e0230d1d4bcacfb44aa64f6f57d8b" },
      },
    },
    {
      id: "a339-busy-w1440-dpr1-5-s1-3",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 1082 + 301 + 17 = 1400 px, 0 unassigned; A339 Cancel: 1082 px (largest step 158); A29 title line: 301 px (largest step 63); A32.5 spinner arc: 17 px (largest step 23); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line, A32.5 spinner arc",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr1.5-s1.3": { v138Size: "363x252", kitSize: "363x252", changed: 1400, v138Sha256: "f33401142bc039092338c7b985e124619e8703c9d05a322604349c22bd5ebdb2", kitSha256: "765ffe07507a7bad0ccc84523cb6199b8056d89564b1ae0429de5e3068ce6a94" },
        "w1280-dpr1.5-s1.3": { v138Size: "363x252", kitSize: "363x252", changed: 1400, v138Sha256: "1603889a6e7546443ecd322f4eaafb675324d0bc34fa0048327c5b12f081b829", kitSha256: "6dafc8426826ad4efb0a51178cf10ee96bd22beb9f6dc033ca4424647fae1b79" },
      },
    },
    {
      id: "a339-busy-w1440-dpr2-s0-8",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: A339 Cancel: 966 px (largest step 158); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr2-s0.8": { v138Size: "484x272", kitSize: "484x272", changed: 966, v138Sha256: "673863f05dcd4527cd650efc0b95df06b6906d8da4bb86a878c542477be4c9d9", kitSha256: "2b2f02223b5ab72ea42e3208850655d3bd997c4168b1f7fce4c58bd8c7197609" },
        "w1280-dpr2-s0.8": { v138Size: "484x272", kitSize: "484x272", changed: 966, v138Sha256: "673863f05dcd4527cd650efc0b95df06b6906d8da4bb86a878c542477be4c9d9", kitSha256: "2b2f02223b5ab72ea42e3208850655d3bd997c4168b1f7fce4c58bd8c7197609" },
        "w1024-dpr2-s0.8": { v138Size: "470x272", kitSize: "470x272", changed: 966, v138Sha256: "f3e97a4816fc719617669055527d35a5f2831d480a92fc2b83dea0a033f0ca6f", kitSha256: "e896742a9780486cb1db0b1ba9b0ac9b607cb4c2ad73d6651b8953b5aa2612ca" },
      },
    },
    {
      id: "a339-busy-w1440-dpr2-s1",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 1191 + 10 = 1201 px, 0 unassigned; A339 Cancel: 1191 px (largest step 158); A32.5 spinner arc: 10 px (largest step 16); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A32.5 spinner arc",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr2-s1": { v138Size: "484x316", kitSize: "484x316", changed: 1201, v138Sha256: "c89b622eeed63ab06e77c3ae5bcb709c965b24256a306535ca1481a948907d8d", kitSha256: "87e1c23fb239bf5cd167feee5f391765e0c431177e376df34e924d5404e7d320" },
        "w1280-dpr2-s1": { v138Size: "484x316", kitSize: "484x316", changed: 1201, v138Sha256: "c89b622eeed63ab06e77c3ae5bcb709c965b24256a306535ca1481a948907d8d", kitSha256: "87e1c23fb239bf5cd167feee5f391765e0c431177e376df34e924d5404e7d320" },
        "w1024-dpr2-s1": { v138Size: "470x316", kitSize: "470x316", changed: 1201, v138Sha256: "363a7adefbd149dc89d7d6ce336e1070df0f33ecbe10c82700dbdae27d19141d", kitSha256: "bea00b775c03367bf795c8d27aa8556839c00a05e471c17ba65d5e9a8acf9b42" },
      },
    },
    {
      id: "a339-busy-w1440-dpr2-s1-15",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: A339 Cancel: 1376 px (largest step 158); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr2-s1.15": { v138Size: "484x326", kitSize: "484x326", changed: 1376, v138Sha256: "7412d54f49ce5ad8a49cd7d67d68105e612ac0e01dff43d9dede598bd1cbed28", kitSha256: "7e51568871a14ad78e06434e6e0a441801379f4574b73482c5e1d79746e92349" },
        "w1024-dpr2-s1.15": { v138Size: "470x326", kitSize: "470x326", changed: 1376, v138Sha256: "18c357a141cd32bd0067b289967f48054ef2b3616f9bebf2824db8c6975fadc4", kitSha256: "7b99cfa03ea9e00462c3edf0b2e797d69f83728c860a79fa68448a29c7d80a13" },
      },
    },
    {
      id: "a339-busy-w1440-dpr2-s1-3",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: A339 Cancel: 1607 px (largest step 158); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr2-s1.3": { v138Size: "484x336", kitSize: "484x336", changed: 1607, v138Sha256: "c1b3db7af33cd8923e195a967deff47978d6f79c31b6c4a0a7e46eab34f9db3b", kitSha256: "3ee40ac5c06ad0be6bf12ae8c99742f2ce3bfe343b4321d5b30569998a67d343" },
        "w1024-dpr2-s1.3": { v138Size: "470x336", kitSize: "470x336", changed: 1607, v138Sha256: "23a184f0aae1f0c791851f8ff42ec1be957aa15b1a4c6bca9e7031bf169e7ab8", kitSha256: "21aa3ddc350df863d951a16261287d74d8a07f058a09b62267c889aff44a844f" },
      },
    },
    {
      id: "a339-busy-w1280-dpr1-5-s1",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 829 + 301 + 349 = 1479 px, 0 unassigned; A339 Cancel: 829 px (largest step 158); A29 title line: 301 px (largest step 63); A48 raster, outside Cancel's box: 349 px (largest step 10); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line, A48 raster, outside Cancel's box",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1280-dpr1.5-s1": { v138Size: "363x237", kitSize: "363x237", changed: 1479, v138Sha256: "0ea565822379d1d082eecc44e50369c2473924ab8c6ab450b52b05f659a416ac", kitSha256: "cba60f1bac50cb13288f773d25e3d5c8a42b1d84d78f452183ffbc4042b484ee" },
      },
    },
    {
      id: "a339-busy-w1280-dpr1-5-s1-15",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 943 + 301 = 1244 px, 0 unassigned; A339 Cancel: 943 px (largest step 158); A29 title line: 301 px (largest step 63); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1280-dpr1.5-s1.15": { v138Size: "363x245", kitSize: "363x245", changed: 1244, v138Sha256: "defa0c58765eefa2e1ff703da27650883dedef93fb211ae9bcc6433d83af70b1", kitSha256: "a2889b478b1f2466e7f5b6293945afac83599610199884594970915a50c9863a" },
      },
    },
    {
      id: "a339-busy-w1280-dpr2-s1-15",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 1376 + 71 = 1447 px, 0 unassigned; A339 Cancel: 1376 px (largest step 158); A67/A77 close cross: 71 px (largest step 14); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A67/A77 close cross",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1280-dpr2-s1.15": { v138Size: "484x326", kitSize: "484x326", changed: 1447, v138Sha256: "7412d54f49ce5ad8a49cd7d67d68105e612ac0e01dff43d9dede598bd1cbed28", kitSha256: "773bce52eae41b9275d9ca64b01ae78bc91146db01358ffbe8c76604a2676f89" },
      },
    },
    {
      id: "a339-busy-w1280-dpr2-s1-3",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 1607 + 71 = 1678 px, 0 unassigned; A339 Cancel: 1607 px (largest step 158); A67/A77 close cross: 71 px (largest step 14); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A67/A77 close cross",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1280-dpr2-s1.3": { v138Size: "484x336", kitSize: "484x336", changed: 1678, v138Sha256: "c1b3db7af33cd8923e195a967deff47978d6f79c31b6c4a0a7e46eab34f9db3b", kitSha256: "a6b72546d2d9fbb8a3260510bfd121ab9b9b87c9ab88cacfd758aa72f6c1cbb9" },
      },
    },
    {
      id: "a339-busy-w1024-dpr1-25-s0-8",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 569 + 242 + 9 = 820 px, 0 unassigned; A339 Cancel: 569 px (largest step 158); A29 title line: 242 px (largest step 31); A87.2 title overhang: 9 px (largest step 10); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line, A87.2 title overhang",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1024-dpr1.25-s0.8": { v138Size: "294x170", kitSize: "294x170", changed: 820, v138Sha256: "6e04a9ee899622c0e5689e9cda0fc592475b245c6783d4814f8a9d814d17ce22", kitSha256: "590e3c53c35d448e68d61f6fe657c03b4de5f76bc5349ee5fe977b60d0dd2cb9" },
      },
    },
    {
      id: "a339-busy-w1024-dpr1-25-s1",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 652 + 242 = 894 px, 0 unassigned; A339 Cancel: 652 px (largest step 158); A29 title line: 242 px (largest step 31); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1024-dpr1.25-s1": { v138Size: "294x198", kitSize: "294x198", changed: 894, v138Sha256: "ec9d4b3f42505bd4a577690e498cf3243da277405cfd446793640f63d9d20dad", kitSha256: "a2157cc70c65eb0734573e6f183b526be6fee31c55d256bf797e43ea152458d2" },
      },
    },
    {
      id: "a339-busy-w1024-dpr1-25-s1-15",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 753 + 242 = 995 px, 0 unassigned; A339 Cancel: 753 px (largest step 158); A29 title line: 242 px (largest step 31); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1024-dpr1.25-s1.15": { v138Size: "294x204", kitSize: "294x204", changed: 995, v138Sha256: "d5bf1137bdd93c75cae1cc1efdbdb3b1f5fcf6348018a83a60ed7a876ab99bed", kitSha256: "6980100d58650ddbffd5d5bc4e52c4a223e35754b7407fb585212b35e013f4e1" },
      },
    },
    {
      id: "a339-busy-w1024-dpr1-25-s1-3",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 875 + 242 = 1117 px, 0 unassigned; A339 Cancel: 875 px (largest step 158); A29 title line: 242 px (largest step 31); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1024-dpr1.25-s1.3": { v138Size: "294x210", kitSize: "294x210", changed: 1117, v138Sha256: "33570f921ff3a1fb29894e9bf8a4186cc5d1ad669064a38b63db4286abe742e9", kitSha256: "f381c4b972a26cce622c074faca5afdb3b286bf43aac756d70e0884355eb8725" },
      },
    },
    {
      id: "a339-busy-w1024-dpr1-5-s0-8",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 695 + 290 + 62 = 1047 px, 0 unassigned; A339 Cancel: 695 px (largest step 158); A29 title line: 290 px (largest step 63); A48 raster, outside Cancel's box: 62 px (largest step 36); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line, A48 raster, outside Cancel's box",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1024-dpr1.5-s0.8": { v138Size: "353x204", kitSize: "353x204", changed: 1047, v138Sha256: "f8847e013b2cd167d148dc42f09c01f9d86767e68fce6abe60e940a544c7b4c1", kitSha256: "c1b75f203ffa25094332a6399af7129140bf64b7b143e62dc7a59f6453f63023" },
      },
    },
    {
      id: "a339-busy-w1024-dpr1-5-s1",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 825 + 290 = 1115 px, 0 unassigned; A339 Cancel: 825 px (largest step 158); A29 title line: 290 px (largest step 63); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1024-dpr1.5-s1": { v138Size: "353x237", kitSize: "353x237", changed: 1115, v138Sha256: "3a88ca5e1b2f482655db2aff5412a475a1bb3780c6d007e3b32e3bb24c745a01", kitSha256: "14e638d50902a75768f3e6adcc7fcd8bc511a57fbeb029d90c30b2472e491751" },
      },
    },
    {
      id: "a339-busy-w1024-dpr1-5-s1-15",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 939 + 290 + 60 = 1289 px, 0 unassigned; A339 Cancel: 939 px (largest step 158); A29 title line: 290 px (largest step 63); A48 raster, outside Cancel's box: 60 px (largest step 36); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line, A48 raster, outside Cancel's box",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1024-dpr1.5-s1.15": { v138Size: "353x245", kitSize: "353x245", changed: 1289, v138Sha256: "f9e92f802833d6252d4a1ff0a6df4b68185318431bc8928cae7282d1199403c9", kitSha256: "58a992844e1c4ce28545e62c928d9109da77c83cb955fb7c8dbcc184ab10679a" },
      },
    },
    {
      id: "a339-busy-w1024-dpr1-5-s1-3",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 1078 + 290 = 1368 px, 0 unassigned; A339 Cancel: 1078 px (largest step 158); A29 title line: 290 px (largest step 63); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1024-dpr1.5-s1.3": { v138Size: "353x252", kitSize: "353x252", changed: 1368, v138Sha256: "576b5c3d0c2bac18d8b31f9fa983f1bfad4abd3bb243d58308e4a1b108724550", kitSha256: "eefb6fb52bbaeb011734cbab917ed06495505ceeb9ee8a2c6a633b3964d3bd2d" },
      },
    },
    {
      id: "a339-busy-w412-dpr1-s2",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: A339 Cancel: 785 px (largest step 158); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-dpr1-s2": { v138Size: "308x186", kitSize: "308x186", changed: 785, v138Sha256: "0eb078cebad738e6efd0fe21aa5213b478879a3fa1b8484741488965649a1416", kitSha256: "990ca87b64a899de722a8aacfa3a50f4664bbf7e665de4cf4f0e1136bca1c36c" },
      },
    },
    {
      id: "a339-busy-w412-dpr1-25-s0-8",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 573 + 343 + 9 = 925 px, 0 unassigned; A339 Cancel: 573 px (largest step 158); A29 title line: 343 px (largest step 31); A87.2 title overhang: 9 px (largest step 10); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line, A87.2 title overhang",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-dpr1.25-s0.8": { v138Size: "385x160", kitSize: "385x160", changed: 925, v138Sha256: "cd3977a7168e5ed2ac7dfcd355c83eddb6dd5d40f8a21d36fcf6dc5d333ee106", kitSha256: "599c3fe2621bb3e5385cb3736ce2d7bc51b0461409928b1be7c1575815372242" },
      },
    },
    {
      id: "a339-busy-w412-dpr1-25-s1",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 652 + 343 = 995 px, 0 unassigned; A339 Cancel: 652 px (largest step 158); A29 title line: 343 px (largest step 31); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-dpr1.25-s1": { v138Size: "385x165", kitSize: "385x165", changed: 995, v138Sha256: "b543d3123072ceaff269cc0fad427a7e5b2855e55a902017ae48298dfd992993", kitSha256: "92af4b803df6421a213eddac27fa5132818537e9c2ea74279cdb531534ddaf1a" },
      },
    },
    {
      id: "a339-busy-w412-dpr1-25-s1-15",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 757 + 343 = 1100 px, 0 unassigned; A339 Cancel: 757 px (largest step 158); A29 title line: 343 px (largest step 31); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-dpr1.25-s1.15": { v138Size: "385x168", kitSize: "385x168", changed: 1100, v138Sha256: "d0d795d4389c5d454330c6c80057bddf06aee512b550d11b3a838c79f6a7665a", kitSha256: "2ab1822f86bf4f417284f781776ded31722b181113f34a246b028d70d270d542" },
      },
    },
    {
      id: "a339-busy-w412-dpr1-25-s1-3",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 875 + 343 = 1218 px, 0 unassigned; A339 Cancel: 875 px (largest step 158); A29 title line: 343 px (largest step 31); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-dpr1.25-s1.3": { v138Size: "385x171", kitSize: "385x171", changed: 1218, v138Sha256: "2803a48a649e166f6b71dfa140c8f5f768d239d7b478afe19a3cd0052bf631c0", kitSha256: "2ba09d0cf692b79a686c05e9858e2eeb6229977ae7de314c601deddbbcdb8a77" },
      },
    },
    {
      id: "a339-busy-w412-dpr1-25-s2",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 1419 + 343 = 1762 px, 0 unassigned; A339 Cancel: 1419 px (largest step 158); A29 title line: 343 px (largest step 31); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-dpr1.25-s2": { v138Size: "385x233", kitSize: "385x233", changed: 1762, v138Sha256: "0c8a4de920c10975e59885da64ace5fcc52b80384fc95c8747051b740bac6424", kitSha256: "b3c41450133a09a06ff7140dbe2fb3f18ef6eb2fbff40c09ba93fcf02d245526" },
      },
    },
    {
      id: "a339-busy-w412-dpr1-5-s0-8",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 699 + 412 + 2 = 1113 px, 0 unassigned; A339 Cancel: 699 px (largest step 158); A29 title line: 412 px (largest step 63); A48 raster, outside Cancel's box: 2 px (largest step 1); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line, A48 raster, outside Cancel's box",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-dpr1.5-s0.8": { v138Size: "462x192", kitSize: "462x192", changed: 1113, v138Sha256: "ac5fcd3578543e66b9fdef85e31add971b4a8abaad5af79415e4ea255a81a20a", kitSha256: "028b69f16cb5cc6e54533e4c7746b0c01174c7ef1343aa39205fb2e46bdf7cf0" },
      },
    },
    {
      id: "a339-busy-w412-dpr1-5-s1",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 829 + 412 + 7 = 1248 px, 0 unassigned; A339 Cancel: 829 px (largest step 158); A29 title line: 412 px (largest step 63); A32.5 spinner arc: 7 px (largest step 19); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line, A32.5 spinner arc",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-dpr1.5-s1": { v138Size: "462x198", kitSize: "462x198", changed: 1248, v138Sha256: "24b72d5fa58df6d004e60890ef16abbda0bf99c3eaf2ac783ac2b20a02969bd1", kitSha256: "2aa27acc18935eff701323df7315544b0b22de04c16f986f1e5283ce813a71c9" },
      },
    },
    {
      id: "a339-busy-w412-dpr1-5-s1-15",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 943 + 412 = 1355 px, 0 unassigned; A339 Cancel: 943 px (largest step 158); A29 title line: 412 px (largest step 63); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-dpr1.5-s1.15": { v138Size: "462x201", kitSize: "462x201", changed: 1355, v138Sha256: "71fd90a9078c059bde06d1872676d178495d85af2260c6771fb88422e28a4026", kitSha256: "6192069e2ec05c63a02ae20e01ba3ab165d4773978f37465057f60cfdf8b97cc" },
      },
    },
    {
      id: "a339-busy-w412-dpr1-5-s1-3",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 1082 + 412 = 1494 px, 0 unassigned; A339 Cancel: 1082 px (largest step 158); A29 title line: 412 px (largest step 63); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-dpr1.5-s1.3": { v138Size: "462x206", kitSize: "462x206", changed: 1494, v138Sha256: "6abe328f9ab87e9cd2efe4b110766bffe488ef349759a8f07faffe43f41c700a", kitSha256: "4306365941dfd4a7c7a1d0237ef4f28e2be0c689e4172031e6c2eae5267c88e7" },
      },
    },
    {
      id: "a339-busy-w412-dpr1-5-s2",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 1797 + 412 = 2209 px, 0 unassigned; A339 Cancel: 1797 px (largest step 158); A29 title line: 412 px (largest step 63); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-dpr1.5-s2": { v138Size: "462x279", kitSize: "462x279", changed: 2209, v138Sha256: "5aa9f29538ea085018751933d5c4b99f1d491551a8e87cd58715b59acb925186", kitSha256: "fa7823ac94c4b2785a6ec55206436043eee2282a61131dd3dfb61015574f6f2b" },
      },
    },
    {
      id: "a339-busy-w412-dpr2-s0-8",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 966 + 27 = 993 px, 0 unassigned; A339 Cancel: 966 px (largest step 158); A32.5 spinner arc: 27 px (largest step 17); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A32.5 spinner arc",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-dpr2-s0.8": { v138Size: "616x256", kitSize: "616x256", changed: 993, v138Sha256: "df75ecd7e3e06ca312a00a55112304fea375bbc335b9985c23c0d9cb9745feb9", kitSha256: "4174b451232738d1a433227c5203afdbbe28bd29020f8ea5583f92784c0995af" },
      },
    },
    {
      id: "a339-busy-w412-dpr2-s1",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 1191 + 25 = 1216 px, 0 unassigned; A339 Cancel: 1191 px (largest step 158); A32.5 spinner arc: 25 px (largest step 28); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A32.5 spinner arc",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-dpr2-s1": { v138Size: "616x264", kitSize: "616x264", changed: 1216, v138Sha256: "d49c3e16c59aa7ddc63d26b257545937868bf80c832e0ec9db7b552b9faa4244", kitSha256: "0a2bb5c54a08152744a30eb8f1e3fd97459a1cbc171d38d76b9984cec09ddc97" },
      },
    },
    {
      id: "a339-busy-w412-dpr2-s1-15",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 1376 + 44 = 1420 px, 0 unassigned; A339 Cancel: 1376 px (largest step 158); A32.5 spinner arc: 44 px (largest step 30); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A32.5 spinner arc",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-dpr2-s1.15": { v138Size: "616x268", kitSize: "616x268", changed: 1420, v138Sha256: "b2978f89d32164b239d2468ca3facd00444d0441a754c7eeee8d7331eab0e357", kitSha256: "7cc1c3132a9f6262a97c914e787d3ebb264e69d16c4de6ec897db89d93d575b9" },
      },
    },
    {
      id: "a339-busy-w412-dpr2-s1-3",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 1607 + 26 = 1633 px, 0 unassigned; A339 Cancel: 1607 px (largest step 158); A32.5 spinner arc: 26 px (largest step 29); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A32.5 spinner arc",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-dpr2-s1.3": { v138Size: "616x274", kitSize: "616x274", changed: 1633, v138Sha256: "26d1e5a7344857e602b620dde0d89758ed160a75a8e2238e7ffe7359a78c3b7f", kitSha256: "797c3bc015aca7c0b8cd9b6ffce581019b69363a01dc8f238a6464e0eff2f9ec" },
      },
    },
    {
      id: "a339-busy-w412-dpr2-s2",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: A339 Cancel: 2825 px (largest step 158); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-dpr2-s2": { v138Size: "616x372", kitSize: "616x372", changed: 2825, v138Sha256: "c7a1bdf8b4a93fc8aabb3d4328c83b33240217bbb67eee3b1e9edf7331608dfa", kitSha256: "52f53bccf9602db30390345a998b170479b4b8262145e13504c4782c322b4112" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr1-s0-8",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: A339 Cancel: 271 px (largest step 150); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-touch-dpr1-s0.8": { v138Size: "308x128", kitSize: "308x128", changed: 271, v138Sha256: "54fcd5200ab63d52e59e03b863ad9ac2ce66ef75f32e36ad5d4a42f1e768f3a9", kitSha256: "f131d13d37e086f6ed1b21ebbc3d2174c917e91f384a419e159224b70bb2d10c" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr1-s1",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: A339 Cancel: 353 px (largest step 158); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-touch-dpr1-s1": { v138Size: "308x132", kitSize: "308x132", changed: 353, v138Sha256: "71c06aa5d70adb4ecc3abf3a1f1bb8bfc99cd1d2fb8c1e98ba996edc3ed71082", kitSha256: "59b64ea8b7b2e7bd251a42746d43bf685cea1d9f6a88dfd106ef7c6fd15ed580" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr1-s1-15",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: A339 Cancel: 401 px (largest step 158); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-touch-dpr1-s1.15": { v138Size: "308x134", kitSize: "308x134", changed: 401, v138Sha256: "51004ae7580654dc2524e11cdc355ff51b74905b4157afaabfee9ffbbe529e37", kitSha256: "a44c575ddb80bbb57b2e6bfb781b68a725928bc337296499d50902ef1da74270" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr1-s1-3",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: A339 Cancel: 429 px (largest step 158); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-touch-dpr1-s1.3": { v138Size: "308x137", kitSize: "308x137", changed: 429, v138Sha256: "ecedc31cff0775aa7bf92d27b3b20c2e45007899e9871d018bef8d911f853d98", kitSha256: "061eaffcc1f0430d96b8a8dc132cba77637290c265f7dec7907e1224254378bd" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr1-s2",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: A339 Cancel: 785 px (largest step 158); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-touch-dpr1-s2": { v138Size: "308x190", kitSize: "308x190", changed: 785, v138Sha256: "8e10f8c9e0594a7f654aca0f1b434b98060c2ae958cef9e39dc6797c4975fc53", kitSha256: "476e442ec14e0d1e5ac95215533000a8a3c356189f4f53d636af70c47c55bbd2" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr1-25-s0-8",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 573 + 343 + 9 + 524 + 9 = 1458 px, 0 unassigned; A339 Cancel: 573 px (largest step 158); A29 title line: 343 px (largest step 31); A87.2 title overhang: 9 px (largest step 10); A89 frame edge: 524 px (largest step 18); A32.5 spinner arc: 9 px (largest step 24); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line, A87.2 title overhang, A89 frame edge, A32.5 spinner arc",
      removalTrigger: 451, state: "busy",
      pixels: {
        "w412-touch-dpr1.25-s0.8": { v138Size: "385x160", kitSize: "385x160", changed: 1458, v138Sha256: "a9075666a623c91cdd1ad74d1ada4004bbd0d16a7011f69a4b69fc2874f63d2a", kitSha256: "4e6ab9016338a933d988b62bd57a646dd583258338557fd035fd79a034869d2e" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr1-25-s1",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 652 + 343 = 995 px, 0 unassigned; A339 Cancel: 652 px (largest step 158); A29 title line: 343 px (largest step 31); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-touch-dpr1.25-s1": { v138Size: "385x165", kitSize: "385x165", changed: 995, v138Sha256: "f876aa2a99147b3cbe77a53f0961e78197f3ca2bb33a41f5e88e4a729e0540dc", kitSha256: "4f4adf45b27c33767136f4f87bbfbf98d135aeecbc0a897d62e062b568421a16" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr1-25-s1-15",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 757 + 343 = 1100 px, 0 unassigned; A339 Cancel: 757 px (largest step 158); A29 title line: 343 px (largest step 31); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-touch-dpr1.25-s1.15": { v138Size: "385x168", kitSize: "385x168", changed: 1100, v138Sha256: "abafc5af67d80e9bed18378d472690c30a1ce66fd48bf9948a5692ab06f2a777", kitSha256: "5fd68452db6fd2283b5e5d65f93df7bf65018c0c01e3198ff1e78b29b84325d8" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr1-25-s1-3",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 875 + 343 + 150 = 1368 px, 0 unassigned; A339 Cancel: 875 px (largest step 158); A29 title line: 343 px (largest step 31); A48 raster, outside Cancel's box: 150 px (largest step 18); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line, A48 raster, outside Cancel's box",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-touch-dpr1.25-s1.3": { v138Size: "385x171", kitSize: "385x171", changed: 1368, v138Sha256: "4ebbd73a8dd042c6645f3da11d5058aadbb3e77a58e4f3cdd5136d9552b5deb0", kitSha256: "0d2aa7693bbdef309bc724b1f0fa9cbe04c9ff83859bfae618f0c2ae0c853a75" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr1-25-s2",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 1419 + 343 + 31 = 1793 px, 0 unassigned; A339 Cancel: 1419 px (largest step 158); A29 title line: 343 px (largest step 31); A48 raster, outside Cancel's box: 31 px (largest step 55); 31 px of an older A48 column inside Cancel's box now belong to A339; byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line, A48 raster, outside Cancel's box",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-touch-dpr1.25-s2": { v138Size: "385x238", kitSize: "385x238", changed: 1793, v138Sha256: "11658e638eaa36a81f65a3bb80b4fe0830be3c3a485cbf0f1b0d42f83c8527c2", kitSha256: "c55396ee42e0701b9d43bd72ee1f9e11ca9303737a56ceda46bec5726df6e292" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr1-5-s0-8",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 699 + 412 + 2 = 1113 px, 0 unassigned; A339 Cancel: 699 px (largest step 158); A29 title line: 412 px (largest step 63); A48 raster, outside Cancel's box: 2 px (largest step 1); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line, A48 raster, outside Cancel's box",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-touch-dpr1.5-s0.8": { v138Size: "462x192", kitSize: "462x192", changed: 1113, v138Sha256: "b675058bd470f454f262fc8cd7210f10e52679e95f57608820631121771286c6", kitSha256: "fdedea5ed07ab73bf174bbbf98c7c007decbd6ea5446d6dcde7e25ee634ba1bb" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr1-5-s1",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 829 + 412 + 7 = 1248 px, 0 unassigned; A339 Cancel: 829 px (largest step 158); A29 title line: 412 px (largest step 63); A32.5 spinner arc: 7 px (largest step 19); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line, A32.5 spinner arc",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-touch-dpr1.5-s1": { v138Size: "462x198", kitSize: "462x198", changed: 1248, v138Sha256: "a605453c93286147b1016436f1002c94f2a94883924890f7d41cd7a588a6692e", kitSha256: "8c8a4e1bfaf505f1094adc75bb255b19d47ba7a51b368f87074ce717f1cd516a" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr1-5-s1-15",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 943 + 412 + 2 = 1357 px, 0 unassigned; A339 Cancel: 943 px (largest step 158); A29 title line: 412 px (largest step 63); A32.5 spinner arc: 2 px (largest step 14); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line, A32.5 spinner arc",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-touch-dpr1.5-s1.15": { v138Size: "462x201", kitSize: "462x201", changed: 1357, v138Sha256: "500fa45aca7d375e311900e7d6815854ef0a534da3d6be0878151fc424a20777", kitSha256: "5d6d7b6d1eb99f6154e3868eedc5f02240182a4aad3b84e82eeb1a1175d519ce" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr1-5-s1-3",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 1082 + 412 = 1494 px, 0 unassigned; A339 Cancel: 1082 px (largest step 158); A29 title line: 412 px (largest step 63); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-touch-dpr1.5-s1.3": { v138Size: "462x206", kitSize: "462x206", changed: 1494, v138Sha256: "05e103ad43d4b4049f2ae0262cc64098def2e2165643f58c1c144ebc4574e270", kitSha256: "96b667536df797a90b3ca216c31b682aad5c2a3f1d4c787c521225c6e2effc11" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr1-5-s2",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 1797 + 412 + 37 = 2246 px, 0 unassigned; A339 Cancel: 1797 px (largest step 158); A29 title line: 412 px (largest step 63); A48 raster, outside Cancel's box: 37 px (largest step 83); 37 px of an older A48 column inside Cancel's box now belong to A339; byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A29 title line, A48 raster, outside Cancel's box",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-touch-dpr1.5-s2": { v138Size: "462x285", kitSize: "462x285", changed: 2246, v138Sha256: "180ef7671b5b6960c4d66334636aa8846d027cf5a2ac0a7171219e6971bd0b0a", kitSha256: "7662e5b9fbc4b7f92c1e6285d516a55ac07e1bb65c100639643ab57ff80e954c" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr2-s0-8",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: A339 Cancel: 966 px (largest step 158); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-touch-dpr2-s0.8": { v138Size: "616x256", kitSize: "616x256", changed: 966, v138Sha256: "0b1c4d44d63b195f147be6d5aacd62b4e466c60a41ae3117f38b12de409ceb2e", kitSha256: "ddd585a8771fa5f9563b10a9dcaac5f91eb0cd41596ef126ae8a623187eb9256" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr2-s1",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 1191 + 15 = 1206 px, 0 unassigned; A339 Cancel: 1191 px (largest step 158); A32.5 spinner arc: 15 px (largest step 17); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A32.5 spinner arc",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-touch-dpr2-s1": { v138Size: "616x264", kitSize: "616x264", changed: 1206, v138Sha256: "df829e321bf4f814363527e29d419814f902323012f7d6ee437af5214ca64cc8", kitSha256: "93b8fda8c328e5537de4015a07923a4004a2750a926c5076d252e39cde518ea2" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr2-s1-15",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 1376 + 17 + 79 = 1472 px, 0 unassigned; A339 Cancel: 1376 px (largest step 158); A32.5 spinner arc: 17 px (largest step 30); A67/A77 close cross: 79 px (largest step 13); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A32.5 spinner arc, A67/A77 close cross",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-touch-dpr2-s1.15": { v138Size: "616x268", kitSize: "616x268", changed: 1472, v138Sha256: "b7faef91b64de093a763298b4358d89c9b2a1f446b915f7ca656f4c03760fc71", kitSha256: "40e7af31fb4d49f042930c11f2422dd86b7b50f8deadba34d6ab29f3308da616" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr2-s1-3",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: 1607 + 45 = 1652 px, 0 unassigned; A339 Cancel: 1607 px (largest step 158); A32.5 spinner arc: 45 px (largest step 30); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active. The other parts keep their causes: A32.5 spinner arc",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-touch-dpr2-s1.3": { v138Size: "616x274", kitSize: "616x274", changed: 1652, v138Sha256: "2824b37257e6d1416b8d16a3aca372bf8ad15ad53551950389ffc0a10bb2f731", kitSha256: "113a609fec333065c428751f45b1e03069f83395e65825a5ab8c90007eb5938b" },
      },
    },
    {
      id: "a339-busy-w412-touch-dpr2-s2",
      ruling: "Analyst A339 (button.states): state busy, Cancel only; A347: A339 Cancel: 2825 px (largest step 158); byte-identical in two hosted runs",
      cause: "A339 (button.states): the kit blocks Cancel while busy, so it looks disabled; v1.38's Cancel stays active",
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w412-touch-dpr2-s2": { v138Size: "616x380", kitSize: "616x380", changed: 2825, v138Sha256: "36f66af3a20b7e3a957479fb2cbcaa230e76259ec9f49f2b7c658ed685f364e3", kitSha256: "ec7d3f7e544275319614b7f090bd904132d3f1fa2f6970f689e50da746c8ff6b" },
      },
    },
    {
      id: "a67-a77-danger-close-glyph-w1280-dpr2-s1-15",
      ruling: "A347; A67; A77; A87.3 (permanent): w1280-dpr2-s1.15 Skia glyph-edge antialiasing on the header close X glyph tips (y=38..61, x=398..421; 14 px, measured maxChannelDelta 13, closeGlyph rects equal)",
      cause: "Skia antialiasing of identical close-icon SVG glyph tips at DPR 2 (y=38..61, x=398..421; closeGlyph rects equal) (w1280-dpr2-s1.15: measured maxChannelDelta 13).",
      removalTrigger: "permanent", state: "danger",
      pixels: {
        "w1280-dpr2-s1.15": { v138Size: "484x326", kitSize: "484x326", changed: 14, v138Sha256: "4c0c50f78aeaf87186b711904f89aa2780d35a197578f854bfe179293cd170ac", kitSha256: "7cd0965e9a8f199d0f0cd2ec38c612113de0fa9ae6a5e2b7e71434155b359915" },
      },
    },
    {
      id: "a67-a77-danger-close-glyph-w1280-dpr2-s1-3",
      ruling: "A347; A67; A77; A87.3 (permanent): w1280-dpr2-s1.3 Skia glyph-edge antialiasing on the header close X glyph tips (y=38..61, x=398..421; 14 px, measured maxChannelDelta 13, closeGlyph rects equal)",
      cause: "Skia antialiasing of identical close-icon SVG glyph tips at DPR 2 (y=38..61, x=398..421; closeGlyph rects equal) (w1280-dpr2-s1.3: measured maxChannelDelta 13).",
      removalTrigger: "permanent", state: "danger",
      pixels: {
        "w1280-dpr2-s1.3": { v138Size: "484x336", kitSize: "484x336", changed: 14, v138Sha256: "c8419aca742dea940970c0279cfd13e9403c4bd10d52c27da5c4fb8bfecd0dfe", kitSha256: "109c4ee140b2446940993c1428b875dd5af92de098266cf6b29f582671026f23" },
      },
    },
    {
      id: "a112-confirm-standard-w412-touch-dpr1-25-s0-8",
      ruling: "A262; A112; A29; A89: standard w412-touch-dpr1.25-s0.8 composite (343 + 523 = 866 px, 0 unassigned; A29 title line: 343 px (x=21..363, y=55..55); A89 frame edge: 523 px (x=6..379, y=103..153); max channel delta 31; byte-identical in two hosted runs)",
      cause: "standard w412-touch-dpr1.25-s0.8 composite (343 + 523 = 866 px, 0 unassigned; A29 title line: 343 px (x=21..363, y=55..55); A89 frame edge: 523 px (x=6..379, y=103..153)).",
      removalTrigger: 451, state: "standard",
      pixels: { "w412-touch-dpr1.25-s0.8": { v138Size: "385x160", kitSize: "385x160", changed: 866, v138Sha256: "73596e724eaf328442ad249a936feacff5f98c14c085369be6be7072670f4e50", kitSha256: "cb9fbaa50d68d9ac60dc87009b2a9fca502675fc056abafc1180f275c5cc5499" } },
    },
    {
      id: "a112-confirm-danger-w412-touch-dpr1-25-s0-8",
      ruling: "A262; A112; A29; A89; A87.2: danger w412-touch-dpr1.25-s0.8 composite (343 + 524 + 9 = 876 px, 0 unassigned; A29 title line: 343 px (x=21..363, y=55..55); A89 frame edge: 524 px (x=6..379, y=103..153); A87.2 title overhang: 9 px (x=16..16, y=27..35); max channel delta 31; byte-identical in two hosted runs)",
      cause: "danger w412-touch-dpr1.25-s0.8 composite (343 + 524 + 9 = 876 px, 0 unassigned; A29 title line: 343 px (x=21..363, y=55..55); A89 frame edge: 524 px (x=6..379, y=103..153); A87.2 title overhang: 9 px (x=16..16, y=27..35)).",
      removalTrigger: 451, state: "danger",
      pixels: { "w412-touch-dpr1.25-s0.8": { v138Size: "385x160", kitSize: "385x160", changed: 876, v138Sha256: "454fe1890eafff166f599123b08b5f8343d1c31ef32921e14c0e24894b9fdafc", kitSha256: "04032fc3b56e54d6d605ee207ea1a78d7434ab971c97e79a4b8319d962578aba" } },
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
