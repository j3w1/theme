// J3ConfirmDialog against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 22 (Overlays > Dialogs): Standard confirm, Danger filled confirm and Async busy confirm in #states.
// Listed here are only the value differences that existing rulings already give J3Dialog's shared parts. The danger
// button has v1.38's exact colours through the D-083 roles. Pixel pins: hosted runs 51464049912 and 51464055613 (A262).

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
      id: "a87-2-confirm-busy-overflow-integer-dpr-pixels", ruling: A87_2_RULING, cause: A87_2_CAUSE,
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr1-s2": { v138Size: "242x194", kitSize: "242x294", changed: 34830, v138Sha256: "0d2dd8b9df911e02a2c6bb9174699ea1fa16e71fce2e97828818f55cb23f1281", kitSha256: "d84b5797a5b3f56626e32250f36961cac1358a8b2ee084fa7c92b4079669f745" },
        "w1440-dpr2-s2": { v138Size: "484x388", kitSize: "484x588", changed: 133559, v138Sha256: "5a39a9bb82e56b784e7699edf3d0ef5d07c78e521a00032a10d212bcffc60441", kitSha256: "b79a1f717d59f39de04dde3522402e7a75c307609d0eac33bc18e9b02aead811" },
        "w1280-dpr1-s2": { v138Size: "242x194", kitSize: "242x294", changed: 34830, v138Sha256: "ecb1b9dd04d8137e05271944263bf66d06c0ef0d9aeca3504f70c9bd66da11c2", kitSha256: "d84b5797a5b3f56626e32250f36961cac1358a8b2ee084fa7c92b4079669f745" },
        "w1280-dpr2-s2": { v138Size: "484x388", kitSize: "484x588", changed: 133559, v138Sha256: "5a39a9bb82e56b784e7699edf3d0ef5d07c78e521a00032a10d212bcffc60441", kitSha256: "1287b05ce76adecc492fd87b6065cdd971b73e23a02a082bdd6400f01a75651f" },
        "w1024-dpr1-s2": { v138Size: "235x194", kitSize: "235x294", changed: 33880, v138Sha256: "21c9c2299ab8fea394245296029d7027050e7e514a0c64d1c3075f9372ba2197", kitSha256: "765700322421953467ea3b5949e263d1bbbede2f14d7bd517455707280b7ed25" },
        "w1024-dpr2-s2": { v138Size: "470x388", kitSize: "470x588", changed: 129864, v138Sha256: "27d28715c9042e9838df6038ecfd099d4b4ec47fae50b67c12044e8ddcc68bcd", kitSha256: "6e32b00ef9f2d776f2a200a300aaa328f42176b21c9aa6a54a3804596cc8b926" },
      },
    },
    {
      id: "a87-2-confirm-busy-overflow-fractional-dpr-pixels", ruling: `${A87_2_RULING}; ${A29_TITLE}`, cause: `${A87_2_CAUSE} ${A29_TITLE}`,
      removalTrigger: "permanent", state: "busy",
      pixels: {
        "w1440-dpr1.25-s2": { v138Size: "303x243", kitSize: "303x368", changed: 54865, v138Sha256: "4494a4b4f690d4a864e27d6891610c4ab30975f4550ca304dd4203dd6fee15aa", kitSha256: "c0a5d337e09696c13a35449d3997df6da3aa6ec02d55b8f774e92e05bca5481b" },
        "w1440-dpr1.5-s2": { v138Size: "363x291", kitSize: "363x441", changed: 77549, v138Sha256: "c921abf2dcd0c3e84f05ed1d005cc1be65304a2eed0857e9d07c5b08d470ed9e", kitSha256: "27cc801d49fee1dd177afd630c7eec37251891c1931b5d7025f3cc7c635ba442" },
        "w1280-dpr1.25-s2": { v138Size: "303x243", kitSize: "303x368", changed: 54865, v138Sha256: "f90d9781a5c99e1cbf699b4e762e568fb951dc2f1c687f82f8477e4c56ee86c5", kitSha256: "c0a5d337e09696c13a35449d3997df6da3aa6ec02d55b8f774e92e05bca5481b" },
        "w1280-dpr1.5-s2": { v138Size: "363x291", kitSize: "363x441", changed: 77549, v138Sha256: "c921abf2dcd0c3e84f05ed1d005cc1be65304a2eed0857e9d07c5b08d470ed9e", kitSha256: "25f118c3d4f1e8244a318a5f8c1b761e37248187e482be035cbf9cdd10d06b8a" },
        "w1024-dpr1.25-s2": { v138Size: "294x243", kitSize: "294x368", changed: 53471, v138Sha256: "cd3d675ee03cf05acb502ca9b0d542c8042c9807968504d05e4115c40078720a", kitSha256: "df8fce785b179be2dc14ba405ef155155485799b63a8f625f632f914e086c493" },
        "w1024-dpr1.5-s2": { v138Size: "353x291", kitSize: "353x441", changed: 75606, v138Sha256: "2741d41b40ff29358dbbe36a61f60816767a6680ed9c7844174b521099250b6f", kitSha256: "35723481f494eae50ae43966e3508e765b2b8aaf9333eb503d527f688ffa368b" },
      },
    },
    {
      id: "a32-5-confirm-busy-spinner-arc-w1440-dpr2-s1",
      ruling: "A262; A32.5: w1440-dpr2-s1 round-mark antialiasing on the busy spinner arc (10 px, all inside the busyArc box; measured maxChannelDelta 16; rects equal; byte-identical in two hosted runs)",
      cause: "Skia round-mark antialiasing of the identical 12 px busy spinner arc at DPR 2; busyArc rects equal.",
      removalTrigger: "permanent", state: "busy",
      pixels: { "w1440-dpr2-s1": { v138Size: "484x316", kitSize: "484x316", changed: 10, v138Sha256: "c89b622eeed63ab06e77c3ae5bcb709c965b24256a306535ca1481a948907d8d", kitSha256: "08e67ee1835e895d4edeb9c336e14ef4f847ace90db7efca3aa611b2d5a30045" } },
    },
    {
      id: "a32-5-confirm-busy-spinner-arc-w1280-dpr2-s1",
      ruling: "A262; A32.5: w1280-dpr2-s1 round-mark antialiasing on the busy spinner arc (10 px, all inside the busyArc box; measured maxChannelDelta 16; rects equal; byte-identical in two hosted runs)",
      cause: "Skia round-mark antialiasing of the identical 12 px busy spinner arc at DPR 2; busyArc rects equal.",
      removalTrigger: "permanent", state: "busy",
      pixels: { "w1280-dpr2-s1": { v138Size: "484x316", kitSize: "484x316", changed: 10, v138Sha256: "c89b622eeed63ab06e77c3ae5bcb709c965b24256a306535ca1481a948907d8d", kitSha256: "08e67ee1835e895d4edeb9c336e14ef4f847ace90db7efca3aa611b2d5a30045" } },
    },
    {
      id: "a32-5-confirm-busy-spinner-arc-w1024-dpr2-s1",
      ruling: "A262; A32.5: w1024-dpr2-s1 round-mark antialiasing on the busy spinner arc (10 px, all inside the busyArc box; measured maxChannelDelta 16; rects equal; byte-identical in two hosted runs)",
      cause: "Skia round-mark antialiasing of the identical 12 px busy spinner arc at DPR 2; busyArc rects equal.",
      removalTrigger: "permanent", state: "busy",
      pixels: { "w1024-dpr2-s1": { v138Size: "470x316", kitSize: "470x316", changed: 10, v138Sha256: "363a7adefbd149dc89d7d6ce336e1070df0f33ecbe10c82700dbdae27d19141d", kitSha256: "1c3e93a4347c90e23e54a1c5ec7a7718c00b18f73d478759bdc6c81783a32393" } },
    },
    {
      id: "a32-5-confirm-busy-spinner-arc-w412-dpr2-s0-8",
      ruling: "A262; A32.5: w412-dpr2-s0.8 round-mark antialiasing on the busy spinner arc (27 px, all inside the busyArc box; measured maxChannelDelta 17; rects equal; byte-identical in two hosted runs)",
      cause: "Skia round-mark antialiasing of the identical 12 px busy spinner arc at DPR 2; busyArc rects equal.",
      removalTrigger: "permanent", state: "busy",
      pixels: { "w412-dpr2-s0.8": { v138Size: "616x256", kitSize: "616x256", changed: 27, v138Sha256: "df75ecd7e3e06ca312a00a55112304fea375bbc335b9985c23c0d9cb9745feb9", kitSha256: "4a390a1d834e33d65c410436efa4299015506208626e9ab3951f3b387b1e6e26" } },
    },
    {
      id: "a32-5-confirm-busy-spinner-arc-w412-dpr2-s1",
      ruling: "A262; A32.5: w412-dpr2-s1 round-mark antialiasing on the busy spinner arc (25 px, all inside the busyArc box; measured maxChannelDelta 28; rects equal; byte-identical in two hosted runs)",
      cause: "Skia round-mark antialiasing of the identical 12 px busy spinner arc at DPR 2; busyArc rects equal.",
      removalTrigger: "permanent", state: "busy",
      pixels: { "w412-dpr2-s1": { v138Size: "616x264", kitSize: "616x264", changed: 25, v138Sha256: "d49c3e16c59aa7ddc63d26b257545937868bf80c832e0ec9db7b552b9faa4244", kitSha256: "1af4597b5004896460f125d7c030ca3f6b315738c828d9d728d1d71d3cb70392" } },
    },
    {
      id: "a32-5-confirm-busy-spinner-arc-w412-touch-dpr2-s1",
      ruling: "A262; A32.5: w412-touch-dpr2-s1 round-mark antialiasing on the busy spinner arc (15 px, all inside the busyArc box; measured maxChannelDelta 17; rects equal; byte-identical in two hosted runs)",
      cause: "Skia round-mark antialiasing of the identical 12 px busy spinner arc at DPR 2; busyArc rects equal.",
      removalTrigger: "permanent", state: "busy",
      pixels: { "w412-touch-dpr2-s1": { v138Size: "616x264", kitSize: "616x264", changed: 15, v138Sha256: "df829e321bf4f814363527e29d419814f902323012f7d6ee437af5214ca64cc8", kitSha256: "b81edd9fe81bdd6f5ee64deb48b91e134e2fad4c13b5fbd1b31ffd8e3698169f" } },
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
    {
      id: "a112-confirm-busy-w412-touch-dpr1-25-s0-8",
      ruling: "A262; A112; A29; A89; A87.2; A32.5: busy w412-touch-dpr1.25-s0.8 composite (343 + 524 + 9 + 9 = 885 px, 0 unassigned; A29 title line: 343 px (x=21..363, y=55..55); A89 frame edge: 524 px (x=6..379, y=103..153); A87.2 title overhang: 9 px (x=16..16, y=27..35); A32.5 spinner arc: 9 px (x=338..341, y=124..128); max channel delta 31; byte-identical in two hosted runs)",
      cause: "busy w412-touch-dpr1.25-s0.8 composite (343 + 524 + 9 + 9 = 885 px, 0 unassigned; A29 title line: 343 px (x=21..363, y=55..55); A89 frame edge: 524 px (x=6..379, y=103..153); A87.2 title overhang: 9 px (x=16..16, y=27..35); A32.5 spinner arc: 9 px (x=338..341, y=124..128)).",
      removalTrigger: 451, state: "busy",
      pixels: { "w412-touch-dpr1.25-s0.8": { v138Size: "385x160", kitSize: "385x160", changed: 885, v138Sha256: "a9075666a623c91cdd1ad74d1ada4004bbd0d16a7011f69a4b69fc2874f63d2a", kitSha256: "1a6c8a2d57eeff2ecd3f9df05bb5719984e25e3af4ea475c26cff4163c657ecd" } },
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
