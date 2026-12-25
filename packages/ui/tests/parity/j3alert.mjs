// J3Alert against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 27 draws Info, Success, Warning and Danger in the page's States card (#states).
// Info, Warning and Danger match v1.38 at 0 px (300/300). Success follows Analyst A108 + clarification (msg_af70c4b7e228):
// docs-site-v1.38.html lines 804-808 snapshot block omitted .j3-notice.alert.ok while general rules html:3645-3652 differ by ink only,
// so J3Alert keeps consistent D-061 12/18 px typography across all tones (covering root and title font-size/line-height/height;
// 100 pinned captures, changed 173-7267 px, per-capture maxChannelDelta recorded inline because parity-lib's JSON maxChannelDelta key is B6 equal-values only).
const A108_TEXT = "Analyst A108 + clarification msg_af70c4b7e228 (SPEC-5.0-ADDENDA.md A108, A86(1) class): J3Alert keeps consistent D-061 12/18 px typography across all tones including title.height; v1.38 snapshot block html:804-808 omitted .j3-notice.alert.ok (changed 173-7267 px, per-capture maxChannelDelta inline)";
const A108_TEXT_CAUSE = "A108: v1.38 snapshot block html:804–808 omits alert.ok and toast.danger; tones differ by ink only (html:3645–3652)";
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-notice.alert`;
const kit = "#parity-alert";

export default {
  id: "j3alert",
  route: "/components/j3alert/",
  v138: { hash: "j3alert" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Alert",
    props: { id: "parity-alert" },
    width: "container",
  },
  parts: {
    root: ":scope",
    title: "strong",
  },
  states: {
    info: {
      inventory: "Info",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { state: "info", title: "Info notice" },
    },
    success: {
      inventory: "Success",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { state: "ok", title: "Saved" },
    },
    warning: {
      inventory: "Warning",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { state: "warning", title: "Check budget" },
    },
    danger: {
      inventory: "Danger (warning triangle)",
      drive: "rest",
      v138: unit(4),
      kit,
      props: { state: "error", title: "Build failed" },
    },
  },
  allow: [
    { id: "a108-alert-success-root-font-size-s0p8", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 0.8, part: "root", property: "font-size", v138: "9.2px", kit: "9.6px" },
    { id: "a108-alert-success-root-height-s0p8", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 0.8, part: "root", property: "height", v138: 28.484375, kit: 28.40625 },
    { id: "a108-alert-success-root-line-height-s0p8", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 0.8, part: "root", property: "line-height", v138: "13.8px", kit: "14.4px" },
    { id: "a108-alert-success-title-font-size-s0p8", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 0.8, part: "title", property: "font-size", v138: "9.2px", kit: "9.6px" },
    { id: "a108-alert-success-title-height-s0p8", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 0.8, part: "title", property: "height", v138: 14.484375, kit: 14.40625 },
    { id: "a108-alert-success-title-line-height-s0p8", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 0.8, part: "title", property: "line-height", v138: "13.8px", kit: "14.4px" },
    { id: "a108-alert-success-root-font-size-s1", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 1, part: "root", property: "font-size", v138: "11.5px", kit: "12px" },
    { id: "a108-alert-success-root-height-s1", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 1, part: "root", property: "height", v138: 31.25, kit: 32 },
    { id: "a108-alert-success-root-line-height-s1", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 1, part: "root", property: "line-height", v138: "17.25px", kit: "18px" },
    { id: "a108-alert-success-title-font-size-s1", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 1, part: "title", property: "font-size", v138: "11.5px", kit: "12px" },
    { id: "a108-alert-success-title-height-s1", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 1, part: "title", property: "height", v138: 17.25, kit: 18 },
    { id: "a108-alert-success-title-line-height-s1", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 1, part: "title", property: "line-height", v138: "17.25px", kit: "18px" },
    { id: "a108-alert-success-root-font-size-s1p15", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 1.15, part: "root", property: "font-size", v138: "13.225px", kit: "13.8px" },
    { id: "a108-alert-success-root-height-s1p15", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 1.15, part: "root", property: "height", v138: 33.828125, kit: 34.703125 },
    { id: "a108-alert-success-root-line-height-s1p15", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 1.15, part: "root", property: "line-height", v138: "19.8375px", kit: "20.7px" },
    { id: "a108-alert-success-title-font-size-s1p15", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 1.15, part: "title", property: "font-size", v138: "13.225px", kit: "13.8px" },
    { id: "a108-alert-success-title-height-s1p15", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 1.15, part: "title", property: "height", v138: 19.828125, kit: 20.703125 },
    { id: "a108-alert-success-title-line-height-s1p15", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 1.15, part: "title", property: "line-height", v138: "19.8375px", kit: "20.7px" },
    { id: "a108-alert-success-root-font-size-s1p3", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 1.3, part: "root", property: "font-size", v138: "14.95px", kit: "15.6px" },
    { id: "a108-alert-success-root-height-s1p3", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 1.3, part: "root", property: "height", v138: 36.421875, kit: 37.40625 },
    { id: "a108-alert-success-root-line-height-s1p3", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 1.3, part: "root", property: "line-height", v138: "22.425px", kit: "23.4px" },
    { id: "a108-alert-success-title-font-size-s1p3", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 1.3, part: "title", property: "font-size", v138: "14.95px", kit: "15.6px" },
    { id: "a108-alert-success-title-height-s1p3", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 1.3, part: "title", property: "height", v138: 22.421875, kit: 23.40625 },
    { id: "a108-alert-success-title-line-height-s1p3", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 1.3, part: "title", property: "line-height", v138: "22.425px", kit: "23.4px" },
    { id: "a108-alert-success-root-font-size-s2", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 2, part: "root", property: "font-size", v138: "23px", kit: "24px" },
    { id: "a108-alert-success-root-height-s2", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 2, part: "root", property: "height", v138: 48.5, kit: 50 },
    { id: "a108-alert-success-root-line-height-s2", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 2, part: "root", property: "line-height", v138: "34.5px", kit: "36px" },
    { id: "a108-alert-success-title-font-size-s2", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 2, part: "title", property: "font-size", v138: "23px", kit: "24px" },
    { id: "a108-alert-success-title-height-s2", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 2, part: "title", property: "height", v138: 34.5, kit: 36 },
    { id: "a108-alert-success-title-line-height-s2", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "success", scale: 2, part: "title", property: "line-height", v138: "34.5px", kit: "36px" },
    {
      id: "a108-alert-success-pixels",
      ruling: A108_TEXT,
      cause: A108_TEXT_CAUSE,
      removalTrigger: "permanent",
      state: "success",
      pixels: {
        "w1440-dpr1-s0.8": { v138Size: "242x36", kitSize: "242x36", v138Sha256: "9b445a11899a2b33887da9df64cd62102d8fbfc521aeaaf1ca9bd5be920a7be3", kitSha256: "c700970791aa82c06ab13e1a65efd105442eeaebdf4fa2ba9c400b11b2f0ddb0", changed: 173 }, // maxChannelDelta: 200
        "w1440-dpr1-s1": { v138Size: "242x39", kitSize: "242x40", v138Sha256: "0468e0637ac7579141a2acdb082b8fcd235f0b6e60f0a0df7a377533e51799d7", kitSha256: "a1816db9e8ca3ec3294b0495e11e1ff61fd7bb135268f89d0412d0f5ebaf2fee", changed: 996 }, // maxChannelDelta: 255
        "w1440-dpr1-s1.15": { v138Size: "242x41", kitSize: "242x42", v138Sha256: "d57f6481659ef67006291f4cadc0b5c494c121a93bd51e3749609ec74a98fb36", kitSha256: "511cfd33c3b26ac644e887ba979ce2c3846724b5920adef1171356a11daeb8ad", changed: 1062 }, // maxChannelDelta: 255
        "w1440-dpr1-s1.3": { v138Size: "242x44", kitSize: "242x45", v138Sha256: "4fb6aabf47a562b9e3d2a615a79b39a55822a1e19b5f5bf445429ae6f90dbafb", kitSha256: "16d108bb59b9eca6b05c1fd6f68001de54b622f0078d658df196f54cf2cc8792", changed: 1032 }, // maxChannelDelta: 255
        "w1440-dpr1-s2": { v138Size: "242x56", kitSize: "242x58", v138Sha256: "173c71d15a191e14d7a1fb91cf8b3feaea3bda18f30ff9710f72a2c949fed0c2", kitSha256: "fad58c98a571a87de6a372e82f4e3b5734e8efdb0c9559732bd618a95fe0267f", changed: 1412 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s0.8": { v138Size: "303x45", kitSize: "303x45", v138Sha256: "13ece4a2b8991a2eab1a5a956a86376251a8db30659f82ca152588ac3614d0c3", kitSha256: "d0b03eb5e18be666928f022f3fcdd01604ce7f23afabb508dc83a9930a1dccf4", changed: 181 }, // maxChannelDelta: 59
        "w1440-dpr1.25-s1": { v138Size: "303x49", kitSize: "303x50", v138Sha256: "32e56134125d39d4815414a747e50a1c12612133b728ddc4de408ac9988a16ab", kitSha256: "d2a357579a36307dfb741ba0eb08dafc3ce76ce8408a58a2c3c6f4e7b15104fd", changed: 1534 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s1.15": { v138Size: "303x51", kitSize: "303x53", v138Sha256: "b57f9252e1c85ec268faf938f17a87fbf9bd14d43a2bcf548d551c270c5d5bf0", kitSha256: "34aae6350647e59d64b6c71bb9c2c6301a80c3148c8ff173196e22a5bd8cf120", changed: 1970 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s1.3": { v138Size: "303x55", kitSize: "303x56", v138Sha256: "839fe87e634d09a79a2e9e4873c117c223f764be1360ed9a2d2c4f81f6ac5535", kitSha256: "702cf7255a0606db66ab69820c9e8add077dbb663100e265f3bc3289ef9c45b7", changed: 1796 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s2": { v138Size: "303x70", kitSize: "303x73", v138Sha256: "a27346a33db4c22e41dabccc662bd7ff960fef36154a4351a7f389afbb37cf2d", kitSha256: "a6bec14e7708211e0133e365006eac96ffc2fcff69c63773b14cca5657a88d8c", changed: 2416 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s0.8": { v138Size: "363x54", kitSize: "363x54", v138Sha256: "40f03bbcb04722d6b4c3230f42c9746c912e26704f878f8e425a4cc2e4d4a6f3", kitSha256: "63a67ff19f39a5f23ccfd897813fc9e33ff5c3abc57d1e37442d1ed287e149db", changed: 220 }, // maxChannelDelta: 65
        "w1440-dpr1.5-s1": { v138Size: "363x59", kitSize: "363x60", v138Sha256: "ef277ab0b2afa1e1785632ee67d026e611fb7ac7de6f31b7c366eb29d78ed454", kitSha256: "729e9c2f1714bb5d8d97349677e1931a90f6a0f98418f58152891091d838fc3f", changed: 1894 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s1.15": { v138Size: "363x62", kitSize: "363x63", v138Sha256: "24030b3b64a3e4971ab503aa6bc6c3ec3489d7de9b7db969b3195369ae7ad3a9", kitSha256: "6f1a9fdb2fef9b1a62a80eab49fcff73dcd8b7cb77c949fe14ca21dabcb56c75", changed: 2273 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s1.3": { v138Size: "363x66", kitSize: "363x68", v138Sha256: "89a3ae63ae4e7c006c2cccead81fa280883e23e3adc2e3a37dec12ae24c02e6c", kitSha256: "e8eaba0c770114a97d7ec2eb7b847abd78e9a7fcf3b4c4b7a82d6b149cdb2b1f", changed: 2538 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s2": { v138Size: "363x84", kitSize: "363x87", v138Sha256: "b845f77ba1fd5a25ad0e202a02c43642b9d0b3ff116d24347fd5a8d93b734e6d", kitSha256: "600c59db57cd1eec5df121ac5731dd40b4995e8a3bf54897d0dea9c7846a6d90", changed: 3335 }, // maxChannelDelta: 255
        "w1440-dpr2-s0.8": { v138Size: "484x72", kitSize: "484x72", v138Sha256: "3ae58fc4cc9637891355a7bc17dd6d1ecc05c032882bca08f92894bb46aea688", kitSha256: "fccd1f5bb8a8efa99e05564be29aefc5f006fb605b6fdc86614ee6e581841b07", changed: 393 }, // maxChannelDelta: 200
        "w1440-dpr2-s1": { v138Size: "484x78", kitSize: "484x80", v138Sha256: "69b59c70cbb051d29678ab05828ea65e9f6d795dd57391be8278ea8aee4bccfb", kitSha256: "22fef85b5e2402ec3955648c33c34c1333bf267b746847ad60c1f61747bc95ba", changed: 3612 }, // maxChannelDelta: 255
        "w1440-dpr2-s1.15": { v138Size: "484x82", kitSize: "484x84", v138Sha256: "c6b3dcb37671b4c641f58899924a98852b44fa6de6d5fc77442ac7d28be057a3", kitSha256: "8c2592e15b7c441e8004e0a16a24ff9c6dd77d9300f8ce8053157f536258154e", changed: 3736 }, // maxChannelDelta: 255
        "w1440-dpr2-s1.3": { v138Size: "484x88", kitSize: "484x90", v138Sha256: "29dceb277a273ea28c5e303e958d8ea833cfcaad7089fe7358f79c343e615040", kitSha256: "b01f2ebb8d1c47beab51f1c89eeb98affee1ae24761008903510b3393e82a15e", changed: 3510 }, // maxChannelDelta: 255
        "w1440-dpr2-s2": { v138Size: "484x112", kitSize: "484x116", v138Sha256: "d9437910e2397ec577eaa00dd64acf1b4a876df4ffa5b9f500f7ccf1f5fb69c4", kitSha256: "d0f1ddc7830157407668a53743cf390ef5bb7f9977e6db8d8b95b68be81f5a6d", changed: 5219 }, // maxChannelDelta: 255
        "w1280-dpr1-s0.8": { v138Size: "242x36", kitSize: "242x36", v138Sha256: "9b445a11899a2b33887da9df64cd62102d8fbfc521aeaaf1ca9bd5be920a7be3", kitSha256: "c700970791aa82c06ab13e1a65efd105442eeaebdf4fa2ba9c400b11b2f0ddb0", changed: 173 }, // maxChannelDelta: 200
        "w1280-dpr1-s1": { v138Size: "242x39", kitSize: "242x40", v138Sha256: "0468e0637ac7579141a2acdb082b8fcd235f0b6e60f0a0df7a377533e51799d7", kitSha256: "a1816db9e8ca3ec3294b0495e11e1ff61fd7bb135268f89d0412d0f5ebaf2fee", changed: 996 }, // maxChannelDelta: 255
        "w1280-dpr1-s1.15": { v138Size: "242x41", kitSize: "242x42", v138Sha256: "d57f6481659ef67006291f4cadc0b5c494c121a93bd51e3749609ec74a98fb36", kitSha256: "511cfd33c3b26ac644e887ba979ce2c3846724b5920adef1171356a11daeb8ad", changed: 1062 }, // maxChannelDelta: 255
        "w1280-dpr1-s1.3": { v138Size: "242x44", kitSize: "242x45", v138Sha256: "4fb6aabf47a562b9e3d2a615a79b39a55822a1e19b5f5bf445429ae6f90dbafb", kitSha256: "16d108bb59b9eca6b05c1fd6f68001de54b622f0078d658df196f54cf2cc8792", changed: 1032 }, // maxChannelDelta: 255
        "w1280-dpr1-s2": { v138Size: "242x56", kitSize: "242x58", v138Sha256: "173c71d15a191e14d7a1fb91cf8b3feaea3bda18f30ff9710f72a2c949fed0c2", kitSha256: "fad58c98a571a87de6a372e82f4e3b5734e8efdb0c9559732bd618a95fe0267f", changed: 1412 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s0.8": { v138Size: "303x45", kitSize: "303x45", v138Sha256: "13ece4a2b8991a2eab1a5a956a86376251a8db30659f82ca152588ac3614d0c3", kitSha256: "d0b03eb5e18be666928f022f3fcdd01604ce7f23afabb508dc83a9930a1dccf4", changed: 181 }, // maxChannelDelta: 59
        "w1280-dpr1.25-s1": { v138Size: "303x49", kitSize: "303x50", v138Sha256: "32e56134125d39d4815414a747e50a1c12612133b728ddc4de408ac9988a16ab", kitSha256: "d2a357579a36307dfb741ba0eb08dafc3ce76ce8408a58a2c3c6f4e7b15104fd", changed: 1534 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s1.15": { v138Size: "303x51", kitSize: "303x53", v138Sha256: "b57f9252e1c85ec268faf938f17a87fbf9bd14d43a2bcf548d551c270c5d5bf0", kitSha256: "34aae6350647e59d64b6c71bb9c2c6301a80c3148c8ff173196e22a5bd8cf120", changed: 1970 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s1.3": { v138Size: "303x55", kitSize: "303x56", v138Sha256: "839fe87e634d09a79a2e9e4873c117c223f764be1360ed9a2d2c4f81f6ac5535", kitSha256: "702cf7255a0606db66ab69820c9e8add077dbb663100e265f3bc3289ef9c45b7", changed: 1796 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s2": { v138Size: "303x70", kitSize: "303x73", v138Sha256: "a27346a33db4c22e41dabccc662bd7ff960fef36154a4351a7f389afbb37cf2d", kitSha256: "a6bec14e7708211e0133e365006eac96ffc2fcff69c63773b14cca5657a88d8c", changed: 2416 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s0.8": { v138Size: "363x54", kitSize: "363x54", v138Sha256: "40f03bbcb04722d6b4c3230f42c9746c912e26704f878f8e425a4cc2e4d4a6f3", kitSha256: "63a67ff19f39a5f23ccfd897813fc9e33ff5c3abc57d1e37442d1ed287e149db", changed: 220 }, // maxChannelDelta: 65
        "w1280-dpr1.5-s1": { v138Size: "363x59", kitSize: "363x60", v138Sha256: "ef277ab0b2afa1e1785632ee67d026e611fb7ac7de6f31b7c366eb29d78ed454", kitSha256: "729e9c2f1714bb5d8d97349677e1931a90f6a0f98418f58152891091d838fc3f", changed: 1894 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s1.15": { v138Size: "363x62", kitSize: "363x63", v138Sha256: "24030b3b64a3e4971ab503aa6bc6c3ec3489d7de9b7db969b3195369ae7ad3a9", kitSha256: "6f1a9fdb2fef9b1a62a80eab49fcff73dcd8b7cb77c949fe14ca21dabcb56c75", changed: 2273 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s1.3": { v138Size: "363x66", kitSize: "363x68", v138Sha256: "89a3ae63ae4e7c006c2cccead81fa280883e23e3adc2e3a37dec12ae24c02e6c", kitSha256: "e8eaba0c770114a97d7ec2eb7b847abd78e9a7fcf3b4c4b7a82d6b149cdb2b1f", changed: 2538 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s2": { v138Size: "363x84", kitSize: "363x87", v138Sha256: "b845f77ba1fd5a25ad0e202a02c43642b9d0b3ff116d24347fd5a8d93b734e6d", kitSha256: "600c59db57cd1eec5df121ac5731dd40b4995e8a3bf54897d0dea9c7846a6d90", changed: 3335 }, // maxChannelDelta: 255
        "w1280-dpr2-s0.8": { v138Size: "484x72", kitSize: "484x72", v138Sha256: "3ae58fc4cc9637891355a7bc17dd6d1ecc05c032882bca08f92894bb46aea688", kitSha256: "fccd1f5bb8a8efa99e05564be29aefc5f006fb605b6fdc86614ee6e581841b07", changed: 393 }, // maxChannelDelta: 200
        "w1280-dpr2-s1": { v138Size: "484x78", kitSize: "484x80", v138Sha256: "69b59c70cbb051d29678ab05828ea65e9f6d795dd57391be8278ea8aee4bccfb", kitSha256: "22fef85b5e2402ec3955648c33c34c1333bf267b746847ad60c1f61747bc95ba", changed: 3612 }, // maxChannelDelta: 255
        "w1280-dpr2-s1.15": { v138Size: "484x82", kitSize: "484x84", v138Sha256: "c6b3dcb37671b4c641f58899924a98852b44fa6de6d5fc77442ac7d28be057a3", kitSha256: "8c2592e15b7c441e8004e0a16a24ff9c6dd77d9300f8ce8053157f536258154e", changed: 3736 }, // maxChannelDelta: 255
        "w1280-dpr2-s1.3": { v138Size: "484x88", kitSize: "484x90", v138Sha256: "29dceb277a273ea28c5e303e958d8ea833cfcaad7089fe7358f79c343e615040", kitSha256: "b01f2ebb8d1c47beab51f1c89eeb98affee1ae24761008903510b3393e82a15e", changed: 3510 }, // maxChannelDelta: 255
        "w1280-dpr2-s2": { v138Size: "484x112", kitSize: "484x116", v138Sha256: "d9437910e2397ec577eaa00dd64acf1b4a876df4ffa5b9f500f7ccf1f5fb69c4", kitSha256: "d0f1ddc7830157407668a53743cf390ef5bb7f9977e6db8d8b95b68be81f5a6d", changed: 5219 }, // maxChannelDelta: 255
        "w1024-dpr1-s0.8": { v138Size: "235x36", kitSize: "235x36", v138Sha256: "da5d27df61351aba266fbbcd049e46f094f189f46111c9cf923263251e5d03b7", kitSha256: "e09fef04e6a45ea4c298b023d4a25a19abc353023a36d044befae8344e5c416e", changed: 173 }, // maxChannelDelta: 200
        "w1024-dpr1-s1": { v138Size: "235x39", kitSize: "235x40", v138Sha256: "b43f7d0e0b237a3321393409a448997ac902c54f16c3bfe602f2b17b1195ef8e", kitSha256: "cef809005fbf16c1dd78740b57f255d95306dd0917a0e2e0860eda77dc976522", changed: 975 }, // maxChannelDelta: 255
        "w1024-dpr1-s1.15": { v138Size: "235x41", kitSize: "235x42", v138Sha256: "1b1b9291e5573efe835cf78e578f0e7cd3c4122e54f53e79e33cb0e17d776a9f", kitSha256: "15236cdf0e16308442aa72cfbaaecf78a72301bc00b58fc7654eea45fda8377d", changed: 1041 }, // maxChannelDelta: 255
        "w1024-dpr1-s1.3": { v138Size: "235x44", kitSize: "235x45", v138Sha256: "9ad136322ec841d794602e89a9bd9717ddcdc35a54fcef5a28bdd9b49255e656", kitSha256: "cc0cc2b0c686defd58becbeafd1baab2c347a62e45361101d4415c69fe35aceb", changed: 1011 }, // maxChannelDelta: 255
        "w1024-dpr1-s2": { v138Size: "235x56", kitSize: "235x58", v138Sha256: "5fec5bb5d17827afee26d359990c4846f2fd5bc89de8d48daaf8725d461c6cd7", kitSha256: "5629c3e9fe05413ec79ba5f2d908e0e12ce8c6a0c4bf264aaff9633a1b8509f9", changed: 1384 }, // maxChannelDelta: 255
        "w1024-dpr1.25-s0.8": { v138Size: "294x45", kitSize: "294x45", v138Sha256: "57f2a3e9746f6cf405759ff9e14e08ba62f52e8cef01177c222562eba7b8ecd8", kitSha256: "1bab3995f7866b25b38dbbdf7194309bbf350f7c0a28703cb5397709d9dcf9dc", changed: 181 }, // maxChannelDelta: 59
        "w1024-dpr1.25-s1": { v138Size: "294x49", kitSize: "294x50", v138Sha256: "48b1f0cd1505bd8e393778ea8b665cefaf29674e7a1003748beaa162b7016bb3", kitSha256: "ee3282e681bdd0303d9abb7db922e80bfe2299a1aab935a3014bb8771fb4d83f", changed: 1498 }, // maxChannelDelta: 255
        "w1024-dpr1.25-s1.15": { v138Size: "294x51", kitSize: "294x53", v138Sha256: "3d561448733e17a7aefbf811a9972e9a50820a2fcfa82a6753a0318cbbccaf21", kitSha256: "fb0fe9e216dc7157aa5c8935f86c698a51b7ca1a2e538ece61ac627448c729ec", changed: 1925 }, // maxChannelDelta: 255
        "w1024-dpr1.25-s1.3": { v138Size: "294x55", kitSize: "294x56", v138Sha256: "2e29ed39b4144ed1c4ba1b47381c3861d4f8c4c531f100077d9857c4ffcd4f7e", kitSha256: "19414bfcb96c524048a43e2ba8bfdcb271637f8cf4e65aebf55b14823d138a01", changed: 1751 }, // maxChannelDelta: 255
        "w1024-dpr1.25-s2": { v138Size: "294x70", kitSize: "294x73", v138Sha256: "c69c3d594f9d7f11b6aa5e3ed37312f0dec35bbbcc4875c7be89769886813a8f", kitSha256: "bbda4b036da1dce97a5c226b367e3cb6298430d260e86dd46fd865f66f66bcdb", changed: 2362 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s0.8": { v138Size: "353x54", kitSize: "353x54", v138Sha256: "9f14a304ad5ee8d8eeff46eeb1b86cbe8979e0753b93751d3286f962b0fd3919", kitSha256: "989664f7e321130eb285a8550a25de1e8418453ae519c4ba17329d0a25556a41", changed: 220 }, // maxChannelDelta: 65
        "w1024-dpr1.5-s1": { v138Size: "353x59", kitSize: "353x60", v138Sha256: "020d7837ca7adcae29a3f2b5c14aaeb0889b1266d67898dc665dce3816e697f1", kitSha256: "380feb6073568c634ea98902da7b9b943bea526caec905fded7fcc381e0374c8", changed: 1853 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s1.15": { v138Size: "353x62", kitSize: "353x63", v138Sha256: "ed89f2ffd1b822de771f12046231f846c644dc253b0397c4a3ad5821d542936e", kitSha256: "5c50db4bb918f0e27fb58bd80bb5dd7f5abcaf8278fb36ee040b1fcfe03a3236", changed: 2221 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s1.3": { v138Size: "353x66", kitSize: "353x68", v138Sha256: "c2eab2f27a5ddbf5f04821918f9b8f3095a06c39b16c250e226a0767b9c84e6b", kitSha256: "d2e9a0c5aed13ec5df65d05c2465855fbcf2ba73bd507b434d035aca5038a433", changed: 2476 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s2": { v138Size: "353x84", kitSize: "353x87", v138Sha256: "00cd96acf82dab802750a5908e66ae4f3d063becbbc0c6d3faac329999c9b8b1", kitSha256: "5feb5f6b8c2d0a24c10c3d39f3bab8f344a7dc5eabb3c7eb40371d16e921b3a8", changed: 3263 }, // maxChannelDelta: 255
        "w1024-dpr2-s0.8": { v138Size: "470x72", kitSize: "470x72", v138Sha256: "a7e6d1bd5955cd8bc10dbced648bca6ad402e4501d2970fe6d127aaa0f4e60cf", kitSha256: "a59d0c51d22ce2b7015317223c8da668de07f44478d30e0d9f34bc67d45bde58", changed: 393 }, // maxChannelDelta: 200
        "w1024-dpr2-s1": { v138Size: "470x78", kitSize: "470x80", v138Sha256: "5f937cebc91425a68a6c7fbf76ce6a0c1b342fc430b108cb270c6c24af11f928", kitSha256: "4fd57a2e3802961b4f0067c568ae55696b6c227f8d7e2c201b113752250a0df4", changed: 3528 }, // maxChannelDelta: 255
        "w1024-dpr2-s1.15": { v138Size: "470x82", kitSize: "470x84", v138Sha256: "e9a6e61ad4e17537044a2b0d2242f93b1abdfa8da2a4f26ff77a1fbd0c37c294", kitSha256: "4ecf9e21df5ac38ec2fbc9531a7bed5b07b48b2c6463e43810cd2d077217a481", changed: 3652 }, // maxChannelDelta: 255
        "w1024-dpr2-s1.3": { v138Size: "470x88", kitSize: "470x90", v138Sha256: "859cff17e611edb163e1c0618aeebeb23d7d7ca416b55d284131dacef2a3cfc6", kitSha256: "a57c45aa18f9eb8702694c27e2495fd9ac521d0b0e7c3d0efa1108bd7960edc7", changed: 3426 }, // maxChannelDelta: 255
        "w1024-dpr2-s2": { v138Size: "470x112", kitSize: "470x116", v138Sha256: "dad4bf0111d89d00de6fc9923ee1038c28c3fe9d47955dc3a9bb99b0e6cfd787", kitSha256: "8952bfd56188abef5535292e5f92566f759ea8d54675a877475a00535aa0cf0e", changed: 6156 }, // maxChannelDelta: 255
        "w412-dpr1-s0.8": { v138Size: "366x36", kitSize: "366x36", v138Sha256: "2e992bf45b255e51655f7bc04bb160bd6691d81d60c7d626836c0eddce0b1410", kitSha256: "26503bc30cfd54ff79e6421bbbe46c6c5aef5386435a0f95f32b7e5477d1db51", changed: 173 }, // maxChannelDelta: 200
        "w412-dpr1-s1": { v138Size: "366x39", kitSize: "366x40", v138Sha256: "4763f0190e76d061af4bd043cb8efcd1411a689dfc27d105c445d1c95c44f1f6", kitSha256: "aa6887c0cddd8311be9777ae6f27738ed45bed3351e0f8656e55f38915e18645", changed: 1368 }, // maxChannelDelta: 255
        "w412-dpr1-s1.15": { v138Size: "366x41", kitSize: "366x42", v138Sha256: "467b83e446c438aac00ab890154d976508bb60843ad8e03efabc7667cd0b7009", kitSha256: "af1ada433e88cf25f9102c697318a330b64bf382ec59c4bb63a26b5dfbd3fc36", changed: 1434 }, // maxChannelDelta: 255
        "w412-dpr1-s1.3": { v138Size: "366x44", kitSize: "366x45", v138Sha256: "b8498570c2387b589977c1f7ef5674873ca7ed12d45c777f160bb7a0d14ee686", kitSha256: "ae674697f45ed377596c07f6a92e0ef367715523eefca7af451636f2c06352e4", changed: 1404 }, // maxChannelDelta: 255
        "w412-dpr1-s2": { v138Size: "366x56", kitSize: "366x58", v138Sha256: "4bd76a0ede3d52fcdbd3a4d60e0c852cef6c5424c14748669bf0dc5fb66c8df3", kitSha256: "e655aa92fc332d236b1f6f47b8b49d16e24f672e3872b4e7656937fdcee5c761", changed: 1908 }, // maxChannelDelta: 255
        "w412-dpr1.25-s0.8": { v138Size: "458x45", kitSize: "458x45", v138Sha256: "2174b4e8e726628df690f184296f12c572a6d4b323d5b0dd7a6b91db33e6caba", kitSha256: "12548b667f9cc2582b8ce72b67936d5bdf6d15b87000355b091fc76a86537c94", changed: 181 }, // maxChannelDelta: 59
        "w412-dpr1.25-s1": { v138Size: "458x49", kitSize: "458x50", v138Sha256: "63763255b574d8984f1c92c9236ed9bcdef59925b285e621331d51fd223d4c40", kitSha256: "c48c1d98548f71220c3327d8d7e45daeff0e8ce0189bcb20fc2c151a0dc8d0e6", changed: 2154 }, // maxChannelDelta: 255
        "w412-dpr1.25-s1.15": { v138Size: "458x51", kitSize: "458x53", v138Sha256: "0de232d1d484ef5bb3804934f084e2cb889528558046f605b289618412e4c1cc", kitSha256: "e9f9c1f5f990634dbe70b186ae0ca98a531d142c4d4583245b71616b54c5024e", changed: 2745 }, // maxChannelDelta: 255
        "w412-dpr1.25-s1.3": { v138Size: "458x55", kitSize: "458x56", v138Sha256: "213b525789626180152b06b861243e3666ca44fd5e59c98253c384f82b4f4b98", kitSha256: "89ef2d8c846235ce4a61664918c9b6ca7dea549b956affaa00d5532e0eac0a67", changed: 2571 }, // maxChannelDelta: 255
        "w412-dpr1.25-s2": { v138Size: "458x70", kitSize: "458x73", v138Sha256: "3fd03abae665e19d46eb1ec04bf162f6616f0126006261792946335bf8a238c5", kitSha256: "5025a107554fd019e5bd74d18801db9ae0454da9c405e3b59a459044f2dc9e03", changed: 3346 }, // maxChannelDelta: 255
        "w412-dpr1.5-s0.8": { v138Size: "549x54", kitSize: "549x54", v138Sha256: "8c8704f5b4a914b87bdad803d25d6fcbc77dfaa60d218e31735ffde72d7389c2", kitSha256: "07904885ea7ec700ff8bc2c8f60cdaf01a5b073dd737cb8ef39921742c9fcb45", changed: 220 }, // maxChannelDelta: 65
        "w412-dpr1.5-s1": { v138Size: "549x59", kitSize: "549x60", v138Sha256: "b7d45eb3d90044da2281b318274a629c5c26d02dd6ce29bf4e5421de4766e729", kitSha256: "c572ddc4b3d84f22387b1ea356530d1daa11e236eccae2009a6d9188f6931fc5", changed: 2638 }, // maxChannelDelta: 255
        "w412-dpr1.5-s1.15": { v138Size: "549x62", kitSize: "549x63", v138Sha256: "23ddc139946a60e323cb2d3569b9bba7c5a895512d39486205d8ff21934fefd6", kitSha256: "d5460c29fa60d0e6812eda8724a0113c38e63d5bcf462beed4e01cbb2e19069e", changed: 3204 }, // maxChannelDelta: 255
        "w412-dpr1.5-s1.3": { v138Size: "549x66", kitSize: "549x68", v138Sha256: "e73b7537d0db0294fbad95d2ffd19bdc44799f3213353803d4d043ff13dbc2eb", kitSha256: "173beca55c4de22a74bf54277e57ed0c3d49cc257ec09fb3ee9a230b72d2b7ec", changed: 3654 }, // maxChannelDelta: 255
        "w412-dpr1.5-s2": { v138Size: "549x84", kitSize: "549x87", v138Sha256: "54afc5552118723da63aad043cafcc1550445da1b65ad56aa25d35e7f747d9c5", kitSha256: "cce7beb4df201a5855f1ce4626797ce5129a8cbd63ecd7dc2da034e648f6c724", changed: 4368 }, // maxChannelDelta: 255
        "w412-dpr2-s0.8": { v138Size: "732x72", kitSize: "732x72", v138Sha256: "3df9700719a96f9c4baa9f3d1e745194162e34a5a70dfd13b531f2e591a20016", kitSha256: "f65bea657dd2bd555b9bbb73cf61a5a72eb8a610bc99fac9558ac24a259fffdb", changed: 393 }, // maxChannelDelta: 200
        "w412-dpr2-s1": { v138Size: "732x78", kitSize: "732x80", v138Sha256: "f7b3d347659bae3fd2e9ad81327e02715f1226004f1489c9350858f595f1f2a9", kitSha256: "f5cef0220e141f0398d0d8fb63677297f4582146d93f7236c34d31f2b1b86eb3", changed: 5100 }, // maxChannelDelta: 255
        "w412-dpr2-s1.15": { v138Size: "732x82", kitSize: "732x84", v138Sha256: "8a15ea3c46f6ff499d231ed0f12d26742815ca5d1a47d7005e5d25ffcc75c415", kitSha256: "8d504e6a36e8ef69900c1a6975ac72ef28dbc207c3e628027c4a0ebb0b6ebc00", changed: 5224 }, // maxChannelDelta: 255
        "w412-dpr2-s1.3": { v138Size: "732x88", kitSize: "732x90", v138Sha256: "79a109549803b01c3faa6d9a8b136413905d6f668b6f45d340563a8619080e0a", kitSha256: "f0162060225b57fee3b0a2198b9669e334246f1446c2bd795efea40fbb209019", changed: 4998 }, // maxChannelDelta: 255
        "w412-dpr2-s2": { v138Size: "732x112", kitSize: "732x116", v138Sha256: "eaf5af73df158f2b22377a22618fcb46b67266eb4a73aa6a2ef41c552fe82602", kitSha256: "1db5d879aaa556f363956ded4467173d58051d443f668cee2b5a23dd16a25993", changed: 7203 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s0.8": { v138Size: "370x36", kitSize: "370x36", v138Sha256: "fa2e8b0f95599d514de01b523854b044f6f3ae44d2c16f37de4a19f2a2a928f1", kitSha256: "f684ef8ce6377cae04256256f91614fea8502b526cf2954c0c46e353a2899a41", changed: 173 }, // maxChannelDelta: 200
        "w412-touch-dpr1-s1": { v138Size: "370x39", kitSize: "370x40", v138Sha256: "cdb49172585f3a2b6b424135ded38d97a6dc582bf5ed038573d4919108c60bc9", kitSha256: "232a314e5216e17d7f8354fd03c16e56d82b6bcdc8fcbe6f6308757b8d50f2de", changed: 1380 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s1.15": { v138Size: "370x41", kitSize: "370x42", v138Sha256: "c7719a129d6b3e17c0f67404e794a9a51c85fd2360231ca53232a1cffb47d762", kitSha256: "26a56cd01b2584b6c2e113f48893486a4d47a26856f42f2fcccf1b52bd880c2e", changed: 1446 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s1.3": { v138Size: "370x44", kitSize: "370x45", v138Sha256: "0b3d78fa944954844511db0b296818619ddd86db287500ddfa9414ca2933f516", kitSha256: "897ea27962ccb5e867604de61b5e2c02d286679a0b4dd350adee15224a24cfd6", changed: 1416 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s2": { v138Size: "370x56", kitSize: "370x58", v138Sha256: "c1ded3d538e6263399facd1fdaa77a10fc381a34826d697d84dee166c58deffb", kitSha256: "dc11f8c34b0d75f65edfbb6b212fc0b6fe0c5418f6a648a474488fd3aece93d8", changed: 1924 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s0.8": { v138Size: "463x45", kitSize: "463x45", v138Sha256: "1ffd81ed9de32a8723a421cf63ad80f5130dbdb368593dcf29eb56c931bdf710", kitSha256: "45a07a4005e282dc4830d4f200e9cf97604938c3e2bf0ccc78df896cac7f2bd3", changed: 181 }, // maxChannelDelta: 59
        "w412-touch-dpr1.25-s1": { v138Size: "463x49", kitSize: "463x50", v138Sha256: "389d497a185a2a46884cde5eaf40a42f3cdee892eb12d62d4472ca9f1942041e", kitSha256: "dd06fddedfd9f946a2d912bd8c916182dfeb87cd9108d01b691ca413236f6a65", changed: 2174 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s1.15": { v138Size: "463x51", kitSize: "463x53", v138Sha256: "65e244328d080d80efbf102de0352f9d05339685325cc561a536b75245c889b9", kitSha256: "392543eaa65de08b7c80a8e4dc2ee37d36f0b33800feab0ae74d9b8412982a7a", changed: 2770 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s1.3": { v138Size: "463x55", kitSize: "463x56", v138Sha256: "5e7d3aaf05a0c5222ced0202346bdedcf3bf3aa443af1f5d38bce3de5586a018", kitSha256: "2ed711d9896d7cbccd2378021847b0bd0655a292df0b1c3b9f51f9d0761c9b6e", changed: 2596 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s2": { v138Size: "463x70", kitSize: "463x73", v138Sha256: "7fd23fc03bdc4eaf2ba651c056f76986ed45a405393ed0259f64ee873c22aac7", kitSha256: "2febc1129e152faec61f6b021cd2570f721c92bcc487967d22ad21f3a76627e4", changed: 3376 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s0.8": { v138Size: "555x54", kitSize: "555x54", v138Sha256: "f763ae7a932a379e65968749f928e538ea11614bad7aae788a4db094056edc6b", kitSha256: "73973136c2fb679a6d85124afa800611cffeae5424c389cb8351eaca1a89b971", changed: 220 }, // maxChannelDelta: 65
        "w412-touch-dpr1.5-s1": { v138Size: "555x59", kitSize: "555x60", v138Sha256: "1d5cdde163a8af28464dfbb02a8d880e2eb073418bb10716a4ef5b22db6c4310", kitSha256: "87e55aa4085ff62b5af4a874fc46ec8cde62d5e7384e66b426691684b08c577a", changed: 2662 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s1.15": { v138Size: "555x62", kitSize: "555x63", v138Sha256: "9d016a3780a2e4d5b4353795786b1e6f8dc71dd8191014fc1fe8ed88f1ca47a3", kitSha256: "c65eb4418a886fa8bb643c9aeeeda38f463d23f12d9eb3cb9d8302f8faae7f1d", changed: 3233 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s1.3": { v138Size: "555x66", kitSize: "555x68", v138Sha256: "834858c6a87e843560824ff2a60fd4f4a55a746a5d48fd7b21dc96f8a4cf3a79", kitSha256: "cdced9c1ccd3840e1f7149e3a50de96d1076a5106bd6326db2c7415ddc666b01", changed: 3690 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s2": { v138Size: "555x84", kitSize: "555x87", v138Sha256: "73ba6023d74f07450950b7232426086b4f5856d41627b27a04f4f3af51c3c31f", kitSha256: "11ed06bd6449c398d677707eeaf959f4f3662c32a2d254b0bb45181cae5b1b58", changed: 4404 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s0.8": { v138Size: "740x72", kitSize: "740x72", v138Sha256: "bb49e64b2e9609358ea2724a55f68d44b493735b45ce4249f2869dbddd017d98", kitSha256: "453d722701376d4d34e4bfb61a60c87987bf0587e74eb4266fdc0e1a46ba03fc", changed: 393 }, // maxChannelDelta: 200
        "w412-touch-dpr2-s1": { v138Size: "740x78", kitSize: "740x80", v138Sha256: "b8f7491ab671c364f5661aaa91bd35315b1dfba60beaae9bd57396ee4f6e16b1", kitSha256: "22fe7b14011eb7a3d55b878f4d2ff2ce3bb8ed63e317a39612892041400f0d46", changed: 5148 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s1.15": { v138Size: "740x82", kitSize: "740x84", v138Sha256: "f62914bf0219729b0384819bb7008f5b074ae8cc4619d29ae644581f67a0b689", kitSha256: "a731f67226433cbb7939134acf49c86c194652af7502b65069689c1395f7c059", changed: 5272 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s1.3": { v138Size: "740x88", kitSize: "740x90", v138Sha256: "009d58d7f91403fe4ca4f550cae38a65d1ceaacc5b1d35e7fb689533a16a73be", kitSha256: "d1e9f59294572570df1c6c1c8e08dcbbeee479f80ffbbae6c9faad5beec0ae72", changed: 5046 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s2": { v138Size: "740x112", kitSize: "740x116", v138Sha256: "24c25f7e57f7fd998457235e2527273d042880112654526f04e653d19cb92853", kitSha256: "4cd6628639652f430e6d48a08d803378418fb0918f5a3eb08078bff349c5d8dd", changed: 7267 }, // maxChannelDelta: 255
      },
    },
  ],
};
