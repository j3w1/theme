// J3Toast against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 29 draws Success, Busy (3 px solid red) and Danger in the page's States card (#states).
// Under Analyst A108 + clarification (msg_af70c4b7e228):
// - Success and Busy keep uniform color: var(--color-v5-rose) on .j3-toast from html:3649 (0 px diff; children set their own colours).
// - Danger keeps consistent D-061 12/18 px typography across all tones; html:804-808 omitted .j3-notice.toast.danger (100 pinned captures, changed 277-9608 px, per-capture maxChannelDelta recorded inline because parity-lib's JSON maxChannelDelta key is B6 equal-values only).
const A108_ROOT_COLOR = "Analyst A108 (SPEC-5.0-ADDENDA.md A108): .j3-toast keeps uniform color: var(--color-v5-rose) from html:3649 rather than copying html:807-808 snapshot-only --heading on ok/info (0 px diff)";
const A108_ROOT_COLOR_CAUSE = "A108: snapshot-only root colour; children set their own colours";
const A108_TEXT = "Analyst A108 + clarification msg_af70c4b7e228 (SPEC-5.0-ADDENDA.md A108, A86(1) class): J3Toast keeps consistent D-061 12/18 px typography across all tones; v1.38 snapshot block html:804-808 omitted .j3-notice.toast.danger (changed 277-9608 px, per-capture maxChannelDelta inline)";
const A108_TEXT_CAUSE = "A108: v1.38 snapshot block html:804–808 omits alert.ok and toast.danger; tones differ by ink only (html:3645–3652)";
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-notice.toast`;
const kit = "#parity-toast";

export default {
  id: "j3toast",
  route: "/components/j3toast/",
  v138: { hash: "j3toast" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Toast",
    props: { id: "parity-toast" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    success: {
      inventory: "Success",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { state: "ok", title: "Saved" },
    },
    busy: {
      inventory: "Busy (3 px solid red)",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { state: "busy", title: "Checking", progress: 68 },
    },
    danger: {
      inventory: "Danger",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { state: "error", title: "Save failed" },
    },
  },
  allow: [
    { id: "a108-toast-success-root-color", ruling: A108_ROOT_COLOR, cause: A108_ROOT_COLOR_CAUSE, removalTrigger: "permanent", state: "success", part: "root", property: "color", v138: "rgb(244, 238, 238)", kit: "rgb(233, 148, 153)" },
    { id: "a108-toast-busy-root-color", ruling: A108_ROOT_COLOR, cause: A108_ROOT_COLOR_CAUSE, removalTrigger: "permanent", state: "busy", part: "root", property: "color", v138: "rgb(244, 238, 238)", kit: "rgb(233, 148, 153)" },
    { id: "a108-toast-danger-root-font-size-s0p8", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "danger", scale: 0.8, part: "root", property: "font-size", v138: "9.2px", kit: "9.6px" },
    { id: "a108-toast-danger-root-height-s0p8", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "danger", scale: 0.8, part: "root", property: "height", v138: 28.484375, kit: 28.40625 },
    { id: "a108-toast-danger-root-line-height-s0p8", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "danger", scale: 0.8, part: "root", property: "line-height", v138: "13.8px", kit: "14.4px" },
    { id: "a108-toast-danger-root-font-size-s1", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "danger", scale: 1, part: "root", property: "font-size", v138: "11.5px", kit: "12px" },
    { id: "a108-toast-danger-root-height-s1", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "danger", scale: 1, part: "root", property: "height", v138: 31.25, kit: 32 },
    { id: "a108-toast-danger-root-line-height-s1", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "danger", scale: 1, part: "root", property: "line-height", v138: "17.25px", kit: "18px" },
    { id: "a108-toast-danger-root-font-size-s1p15", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "danger", scale: 1.15, part: "root", property: "font-size", v138: "13.225px", kit: "13.8px" },
    { id: "a108-toast-danger-root-height-s1p15", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "danger", scale: 1.15, part: "root", property: "height", v138: 33.828125, kit: 34.703125 },
    { id: "a108-toast-danger-root-line-height-s1p15", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "danger", scale: 1.15, part: "root", property: "line-height", v138: "19.8375px", kit: "20.7px" },
    { id: "a108-toast-danger-root-font-size-s1p3", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "danger", scale: 1.3, part: "root", property: "font-size", v138: "14.95px", kit: "15.6px" },
    { id: "a108-toast-danger-root-height-s1p3", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "danger", scale: 1.3, part: "root", property: "height", v138: 36.421875, kit: 37.40625 },
    { id: "a108-toast-danger-root-line-height-s1p3", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "danger", scale: 1.3, part: "root", property: "line-height", v138: "22.425px", kit: "23.4px" },
    { id: "a108-toast-danger-root-font-size-s2", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "danger", scale: 2, part: "root", property: "font-size", v138: "23px", kit: "24px" },
    { id: "a108-toast-danger-root-height-s2", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "danger", scale: 2, part: "root", property: "height", v138: 48.5, kit: 50 },
    { id: "a108-toast-danger-root-line-height-s2", ruling: A108_TEXT, cause: A108_TEXT_CAUSE, removalTrigger: "permanent", state: "danger", scale: 2, part: "root", property: "line-height", v138: "34.5px", kit: "36px" },
    {
      id: "a108-toast-danger-pixels",
      ruling: A108_TEXT,
      cause: A108_TEXT_CAUSE,
      removalTrigger: "permanent",
      state: "danger",
      pixels: {
        "w1440-dpr1-s0.8": { v138Size: "242x36", kitSize: "242x36", v138Sha256: "e4282ddbb8be20b34ee048460a99194c625eab6e78c9ce9e72b51936b96364f8", kitSha256: "7b888ba2c77c7694747032fdf2fdea32f44ca91ba01471890b94325bbc0e7e46", changed: 277 }, // maxChannelDelta: 221
        "w1440-dpr1-s1": { v138Size: "242x39", kitSize: "242x40", v138Sha256: "c8181e3ff4fa0df2a695cfca51a0a2fce6a8ed7150cc0909ab0e588d7ffec85f", kitSha256: "11cedfb4d5f6d72f9862318da00ae89df6de778663c51eb9c4e8406541d56a0d", changed: 1217 }, // maxChannelDelta: 255
        "w1440-dpr1-s1.15": { v138Size: "242x41", kitSize: "242x42", v138Sha256: "264296f85bcf51ff09a121af669ba749faad0f2089e0d09bf99a8170c6dbca08", kitSha256: "38ddbf59633648195bf7502883b197507337d989ff168ff99ba79a96d19cf1ca", changed: 1303 }, // maxChannelDelta: 255
        "w1440-dpr1-s1.3": { v138Size: "242x44", kitSize: "242x45", v138Sha256: "3faf7c90cac6bf1f7648b8983613d800442dc4554dcbc1b0d6f70826951885c0", kitSha256: "16a3fe28fe345e6356d928d04ea12ea81ab262b1f4dcfb483feeb14f4755901e", changed: 1237 }, // maxChannelDelta: 255
        "w1440-dpr1-s2": { v138Size: "242x56", kitSize: "242x58", v138Sha256: "d4f3d715ad965d3ad3e70dfc5dcf2b52d88ec36ad4619179fa4a51695c53ce8b", kitSha256: "4c17a7e002e7a4adcbecdc4821aec7aeeed3db6967d7836304f93eec4a8a7346", changed: 1877 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s0.8": { v138Size: "303x45", kitSize: "303x45", v138Sha256: "f4d3ef6c70a89e1893375bda6d86588a325569d8e5089a2ac9c6e451d19ba1f7", kitSha256: "67bfe06366b3cf1debea033e6ec317de7ef502f64d57ea405d36730dc37cb146", changed: 328 }, // maxChannelDelta: 65
        "w1440-dpr1.25-s1": { v138Size: "303x49", kitSize: "303x50", v138Sha256: "d9d4bef5d312f2a0689ce6a7880f1b6471458f31ec3489cfd5a56bce1f5642a8", kitSha256: "257cca0d7de6e3e4f2ad048ed6d8519ada337a7768d603ada26b3e643cf69913", changed: 1769 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s1.15": { v138Size: "303x51", kitSize: "303x53", v138Sha256: "a4fdd299723d5876c04ec57437213ccafdbec1fdca2fda3014453a7c75331156", kitSha256: "d11d38de38c1a5c30f132537856558e55ae103b74896b1de704d9fbf952cf8e3", changed: 2318 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s1.3": { v138Size: "303x55", kitSize: "303x56", v138Sha256: "71b2077137a63f3fc23f910b958643968dcf5991533b0cfea85a56ce24d987c7", kitSha256: "49afa0d03608a357bb8826b267d1a089cbf804e878e4c45ffa26f94937665fc0", changed: 2084 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s2": { v138Size: "303x70", kitSize: "303x73", v138Sha256: "b80ba38af8c0921580936b1f40800d110e46e77e59b3f4d055412f674396adc5", kitSha256: "b78bcf31ba47b9e7ef0d5a678359653a30f6bd2c6a4ba20de006145ede9325e0", changed: 2945 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s0.8": { v138Size: "363x54", kitSize: "363x54", v138Sha256: "2196acf6b6c9a337534dfc88c533e133d93dc7b94bb8574752521fe5d4f372c6", kitSha256: "8ae71781f60a172695bac0592ca07dbee0877a9194a93922f34d0ddc701fe228", changed: 382 }, // maxChannelDelta: 75
        "w1440-dpr1.5-s1": { v138Size: "363x59", kitSize: "363x60", v138Sha256: "3769b36bd53b9da0d5469b0d8f3270265c2ac15a047371c4b3e494ce7d59160d", kitSha256: "14affd2fc41669f21b8c41600e625d7c4c1f1f342ed9c72f74c0025cfd0b67fe", changed: 2318 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s1.15": { v138Size: "363x62", kitSize: "363x63", v138Sha256: "3d16cab5b2e26acbb63f551a809200bca72f1aaf5297b4b2e077a7a5ad767530", kitSha256: "1b16d4f95ad0490492db02ee8dfefccbfdbdcad1b6c16ad1fe54bb82802e42c2", changed: 2663 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s1.3": { v138Size: "363x66", kitSize: "363x68", v138Sha256: "e1e0a2914d1949aabd7435e676e787ef40d794c6e99dbb7cc5c91ab3d7060927", kitSha256: "1a61bbd140f21fdcd244f27a92f0f48b7f575d56948468d39230ece73746dfd5", changed: 2869 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s2": { v138Size: "363x84", kitSize: "363x87", v138Sha256: "d857836e80f546d7fdd6fa250333f6aab765c05e8eae73223a847b678020e7bc", kitSha256: "a8f8db5f9823b4b32a3184dedb2eb929c05411a70d24650bdb4541e5d2765861", changed: 4083 }, // maxChannelDelta: 255
        "w1440-dpr2-s0.8": { v138Size: "484x72", kitSize: "484x72", v138Sha256: "7bb8671501a08370be12602ecf1b3029487ca22e72143f0ce90f9d60dad83ebc", kitSha256: "36869193312abb441de2aa717a87df318020729132ea39963a05975ffff1c476", changed: 721 }, // maxChannelDelta: 221
        "w1440-dpr2-s1": { v138Size: "484x78", kitSize: "484x80", v138Sha256: "fb2396c01f5e9794382d66b1fe4ce16319448162f168647af16a4a2d9b8a908a", kitSha256: "98c82600909de6276e9d7b4f36758a96d2d612d65b5fad44dd4c8ab575757d75", changed: 4265 }, // maxChannelDelta: 255
        "w1440-dpr2-s1.15": { v138Size: "484x82", kitSize: "484x84", v138Sha256: "e3a999ad5f6369f0f08b8e9f39996c543d5fc975def73a0c7c0de78fbcab95a8", kitSha256: "3a00f69a7d247f842c185fe1c8616f74f2aa5281ee7a7c08dc7ec1ad762281f3", changed: 4454 }, // maxChannelDelta: 255
        "w1440-dpr2-s1.3": { v138Size: "484x88", kitSize: "484x90", v138Sha256: "1529025ac6228f0a3095b7104cdb1b5be2ccd274d3477c3f3211d86b35f2b68f", kitSha256: "dcf1fcd51248778c391e21c9ddd92f63a877f3e160e0f860d58ce325942614fd", changed: 4144 }, // maxChannelDelta: 255
        "w1440-dpr2-s2": { v138Size: "484x112", kitSize: "484x116", v138Sha256: "5e5edf1bef3fcb0782323d021ea31ead40384020948ac446a4cf316ca220fb49", kitSha256: "c429f3dae8c5ba0a32546396d1c528f21823400037252de15d4f313d9b9fdbe9", changed: 7688 }, // maxChannelDelta: 255
        "w1280-dpr1-s0.8": { v138Size: "242x36", kitSize: "242x36", v138Sha256: "e4282ddbb8be20b34ee048460a99194c625eab6e78c9ce9e72b51936b96364f8", kitSha256: "7b888ba2c77c7694747032fdf2fdea32f44ca91ba01471890b94325bbc0e7e46", changed: 277 }, // maxChannelDelta: 221
        "w1280-dpr1-s1": { v138Size: "242x39", kitSize: "242x40", v138Sha256: "c8181e3ff4fa0df2a695cfca51a0a2fce6a8ed7150cc0909ab0e588d7ffec85f", kitSha256: "11cedfb4d5f6d72f9862318da00ae89df6de778663c51eb9c4e8406541d56a0d", changed: 1217 }, // maxChannelDelta: 255
        "w1280-dpr1-s1.15": { v138Size: "242x41", kitSize: "242x42", v138Sha256: "264296f85bcf51ff09a121af669ba749faad0f2089e0d09bf99a8170c6dbca08", kitSha256: "38ddbf59633648195bf7502883b197507337d989ff168ff99ba79a96d19cf1ca", changed: 1303 }, // maxChannelDelta: 255
        "w1280-dpr1-s1.3": { v138Size: "242x44", kitSize: "242x45", v138Sha256: "3faf7c90cac6bf1f7648b8983613d800442dc4554dcbc1b0d6f70826951885c0", kitSha256: "16a3fe28fe345e6356d928d04ea12ea81ab262b1f4dcfb483feeb14f4755901e", changed: 1237 }, // maxChannelDelta: 255
        "w1280-dpr1-s2": { v138Size: "242x56", kitSize: "242x58", v138Sha256: "d4f3d715ad965d3ad3e70dfc5dcf2b52d88ec36ad4619179fa4a51695c53ce8b", kitSha256: "4c17a7e002e7a4adcbecdc4821aec7aeeed3db6967d7836304f93eec4a8a7346", changed: 1877 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s0.8": { v138Size: "303x45", kitSize: "303x45", v138Sha256: "f4d3ef6c70a89e1893375bda6d86588a325569d8e5089a2ac9c6e451d19ba1f7", kitSha256: "67bfe06366b3cf1debea033e6ec317de7ef502f64d57ea405d36730dc37cb146", changed: 328 }, // maxChannelDelta: 65
        "w1280-dpr1.25-s1": { v138Size: "303x49", kitSize: "303x50", v138Sha256: "d9d4bef5d312f2a0689ce6a7880f1b6471458f31ec3489cfd5a56bce1f5642a8", kitSha256: "257cca0d7de6e3e4f2ad048ed6d8519ada337a7768d603ada26b3e643cf69913", changed: 1769 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s1.15": { v138Size: "303x51", kitSize: "303x53", v138Sha256: "a4fdd299723d5876c04ec57437213ccafdbec1fdca2fda3014453a7c75331156", kitSha256: "d11d38de38c1a5c30f132537856558e55ae103b74896b1de704d9fbf952cf8e3", changed: 2318 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s1.3": { v138Size: "303x55", kitSize: "303x56", v138Sha256: "71b2077137a63f3fc23f910b958643968dcf5991533b0cfea85a56ce24d987c7", kitSha256: "49afa0d03608a357bb8826b267d1a089cbf804e878e4c45ffa26f94937665fc0", changed: 2084 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s2": { v138Size: "303x70", kitSize: "303x73", v138Sha256: "b80ba38af8c0921580936b1f40800d110e46e77e59b3f4d055412f674396adc5", kitSha256: "b78bcf31ba47b9e7ef0d5a678359653a30f6bd2c6a4ba20de006145ede9325e0", changed: 2945 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s0.8": { v138Size: "363x54", kitSize: "363x54", v138Sha256: "2196acf6b6c9a337534dfc88c533e133d93dc7b94bb8574752521fe5d4f372c6", kitSha256: "8ae71781f60a172695bac0592ca07dbee0877a9194a93922f34d0ddc701fe228", changed: 382 }, // maxChannelDelta: 75
        "w1280-dpr1.5-s1": { v138Size: "363x59", kitSize: "363x60", v138Sha256: "3769b36bd53b9da0d5469b0d8f3270265c2ac15a047371c4b3e494ce7d59160d", kitSha256: "14affd2fc41669f21b8c41600e625d7c4c1f1f342ed9c72f74c0025cfd0b67fe", changed: 2318 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s1.15": { v138Size: "363x62", kitSize: "363x63", v138Sha256: "3d16cab5b2e26acbb63f551a809200bca72f1aaf5297b4b2e077a7a5ad767530", kitSha256: "1b16d4f95ad0490492db02ee8dfefccbfdbdcad1b6c16ad1fe54bb82802e42c2", changed: 2663 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s1.3": { v138Size: "363x66", kitSize: "363x68", v138Sha256: "e1e0a2914d1949aabd7435e676e787ef40d794c6e99dbb7cc5c91ab3d7060927", kitSha256: "1a61bbd140f21fdcd244f27a92f0f48b7f575d56948468d39230ece73746dfd5", changed: 2869 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s2": { v138Size: "363x84", kitSize: "363x87", v138Sha256: "d857836e80f546d7fdd6fa250333f6aab765c05e8eae73223a847b678020e7bc", kitSha256: "a8f8db5f9823b4b32a3184dedb2eb929c05411a70d24650bdb4541e5d2765861", changed: 4083 }, // maxChannelDelta: 255
        "w1280-dpr2-s0.8": { v138Size: "484x72", kitSize: "484x72", v138Sha256: "7bb8671501a08370be12602ecf1b3029487ca22e72143f0ce90f9d60dad83ebc", kitSha256: "36869193312abb441de2aa717a87df318020729132ea39963a05975ffff1c476", changed: 721 }, // maxChannelDelta: 221
        "w1280-dpr2-s1": { v138Size: "484x78", kitSize: "484x80", v138Sha256: "fb2396c01f5e9794382d66b1fe4ce16319448162f168647af16a4a2d9b8a908a", kitSha256: "98c82600909de6276e9d7b4f36758a96d2d612d65b5fad44dd4c8ab575757d75", changed: 4265 }, // maxChannelDelta: 255
        "w1280-dpr2-s1.15": { v138Size: "484x82", kitSize: "484x84", v138Sha256: "e3a999ad5f6369f0f08b8e9f39996c543d5fc975def73a0c7c0de78fbcab95a8", kitSha256: "3a00f69a7d247f842c185fe1c8616f74f2aa5281ee7a7c08dc7ec1ad762281f3", changed: 4454 }, // maxChannelDelta: 255
        "w1280-dpr2-s1.3": { v138Size: "484x88", kitSize: "484x90", v138Sha256: "1529025ac6228f0a3095b7104cdb1b5be2ccd274d3477c3f3211d86b35f2b68f", kitSha256: "dcf1fcd51248778c391e21c9ddd92f63a877f3e160e0f860d58ce325942614fd", changed: 4144 }, // maxChannelDelta: 255
        "w1280-dpr2-s2": { v138Size: "484x112", kitSize: "484x116", v138Sha256: "5e5edf1bef3fcb0782323d021ea31ead40384020948ac446a4cf316ca220fb49", kitSha256: "c429f3dae8c5ba0a32546396d1c528f21823400037252de15d4f313d9b9fdbe9", changed: 7688 }, // maxChannelDelta: 255
        "w1024-dpr1-s0.8": { v138Size: "235x36", kitSize: "235x36", v138Sha256: "1741cd3aa0872bf1e5b57ccd0aa2ac7e9bddc680960795dc778f0009db50db70", kitSha256: "6d51af2373dbfed867019a1bb41a12694ab78570d26250ddf6b145a965d4dee8", changed: 277 }, // maxChannelDelta: 221
        "w1024-dpr1-s1": { v138Size: "235x39", kitSize: "235x40", v138Sha256: "43dc5dcfed6154bce8b23dc487c722fdff927f68033585f3389f56645a0f39c1", kitSha256: "59373264da8e1e4168fffba77036ecd66c4253e62cee7e430a22bf4aa8255295", changed: 1196 }, // maxChannelDelta: 255
        "w1024-dpr1-s1.15": { v138Size: "235x41", kitSize: "235x42", v138Sha256: "1eb12e536d144bf5cbfc51fcc56a408982b34b768b46e069bf0d51be5141c008", kitSha256: "5756b0bff5fac3a7a50a1be9c89a38463b87261db4d8f229de587ec45c431d10", changed: 1282 }, // maxChannelDelta: 255
        "w1024-dpr1-s1.3": { v138Size: "235x44", kitSize: "235x45", v138Sha256: "cf5e088eb58710e448db6f5641e7a67854222d438a19a7a3c537dd4f82c2487a", kitSha256: "b9de0b2ba6887e139a3b41c83759d54a086a4798252e8181dd3f84d076584eca", changed: 1216 }, // maxChannelDelta: 255
        "w1024-dpr1-s2": { v138Size: "235x56", kitSize: "235x58", v138Sha256: "c0bb40fe0fd88d7aac4f3bb8c398379f14612c309da7819d1bc7fd346749b263", kitSha256: "c68d760a3423252b1dd8595f5d5a7095623ec645c9ec7ecd8a294b5743a48dd1", changed: 1849 }, // maxChannelDelta: 255
        "w1024-dpr1.25-s0.8": { v138Size: "294x45", kitSize: "294x45", v138Sha256: "84895d56938f04628dbb50c5c99963b0e95b909829b06abdcab06ddb3ec8c43a", kitSha256: "092ff1d7f5ed7023f67b1ebcb49179ff9fa83ba4dc30554392cc8b2506b7c705", changed: 328 }, // maxChannelDelta: 65
        "w1024-dpr1.25-s1": { v138Size: "294x49", kitSize: "294x50", v138Sha256: "0f5a5a89b541a4024480c0ed7ffadd2879e95d0e409472e78ff53e5fbd944432", kitSha256: "ba50aef8ad162251ca90a77357688a7b1d0e492c9c7842662cd38c7b4dac0e7b", changed: 1733 }, // maxChannelDelta: 255
        "w1024-dpr1.25-s1.15": { v138Size: "294x51", kitSize: "294x53", v138Sha256: "126eec168e942698b130d8bf56a724449f94093c4d4f5abbf38a4194500cfe3f", kitSha256: "4782c13149bc7bc5f60279ca12ad533bedcf393b9040714c916c0c2575c470d0", changed: 2273 }, // maxChannelDelta: 255
        "w1024-dpr1.25-s1.3": { v138Size: "294x55", kitSize: "294x56", v138Sha256: "3165580fbb3beabb373bdb984e116df7a0ac8d2e2745e0ab3a08139cd4f5855d", kitSha256: "95848b4b942e7de5be6d1bc0a6359f21f54a98379816941de45f1777fde76540", changed: 2039 }, // maxChannelDelta: 255
        "w1024-dpr1.25-s2": { v138Size: "294x70", kitSize: "294x73", v138Sha256: "23c4f4a8b81512b44a1afeca3d993ae1fe0ab653b6167e0a3fd86345b8614dcd", kitSha256: "8d129b73eeeb63f1266ef1aa0d2ec3025cb1dfdb52bae81f2a59bd3ea2eb38f2", changed: 2891 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s0.8": { v138Size: "353x54", kitSize: "353x54", v138Sha256: "43c5fab8b3352662ce5ca2d053d80be036f28ef3624161b9daed6364a245eb96", kitSha256: "35befb6e25cb16beab494980740dc368853370fed4f94fe77fa4cb64dcfb72d9", changed: 382 }, // maxChannelDelta: 75
        "w1024-dpr1.5-s1": { v138Size: "353x59", kitSize: "353x60", v138Sha256: "5cac12c4928c2cba265f8219cb204ff5ddd947e573e1ce19c6592906e81fa4f9", kitSha256: "916648d1d5079829e1985efc399b056ae11817ff40b00da4c8fec76f2810a219", changed: 2277 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s1.15": { v138Size: "353x62", kitSize: "353x63", v138Sha256: "207fd84cea2430e300aaf1f68262fec8d5d2172b64c0fb7700e77cf7a1aa4cf1", kitSha256: "8e86c6ada278aab783f0538b3fe8aeb5ee221de373723bb6753991bfbf2b9af7", changed: 2610 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s1.3": { v138Size: "353x66", kitSize: "353x68", v138Sha256: "cf16eb668c3c6be8fe45b5e0f1d1d1a49106d9d00a4d4fd30acfefc0fbba7280", kitSha256: "e9ec0bc0fea9e012ee63767187ae559a2c357c44d8230ecb1db4ad630602faf6", changed: 2807 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s2": { v138Size: "353x84", kitSize: "353x87", v138Sha256: "eeeeb7b75cc53c5b69f7c6467a6c00ccf07756f70b7cca9e4cbcb45a5c72d778", kitSha256: "73c276d0bf3ac186475d90ecae0e60b824b92e97dc24d965d7fb160fd8cc8366", changed: 4011 }, // maxChannelDelta: 255
        "w1024-dpr2-s0.8": { v138Size: "470x72", kitSize: "470x72", v138Sha256: "f38f65eb8bbfc90bd84c6cfb11a07b533e7efecabe2811ac770942e5bd459c32", kitSha256: "fc9adeacbf2254a53f437738a55d79885e089b15bfea70b7218465c72af82079", changed: 721 }, // maxChannelDelta: 221
        "w1024-dpr2-s1": { v138Size: "470x78", kitSize: "470x80", v138Sha256: "e2af26a6366650380eef3024bfba8f0d428df902b8500b51eec18b5fd2423d4a", kitSha256: "2e9036551358173b75f1547c040305f1ba5adde6788418c11a35db29e9fce6a6", changed: 4181 }, // maxChannelDelta: 255
        "w1024-dpr2-s1.15": { v138Size: "470x82", kitSize: "470x84", v138Sha256: "19213d90377a71c70e40d59ffc80841656c588f5c22807646c8e3635395d6605", kitSha256: "21d905a901d5689a1e1173f9c0aa1248da41b7cb500f337f1f4ef770a2ccce36", changed: 4369 }, // maxChannelDelta: 255
        "w1024-dpr2-s1.3": { v138Size: "470x88", kitSize: "470x90", v138Sha256: "429cad3a6c21e152c65bf27023f003b5a66656b172e879c72961e45d20bbf72a", kitSha256: "3220ee80dbe8f04e7d0f3a89d061d325659fb689517700746349ab9ff069b134", changed: 4060 }, // maxChannelDelta: 255
        "w1024-dpr2-s2": { v138Size: "470x112", kitSize: "470x116", v138Sha256: "d50a2c2e9ff13396343f96ce88cd1324b328e0f723c1ee379f2c6ae44dacbda7", kitSha256: "09cca6f5d6eeb17f2e5cfaea213f1ae1bfb1e5d55afa661812c34f1f509808de", changed: 7548 }, // maxChannelDelta: 255
        "w412-dpr1-s0.8": { v138Size: "338x36", kitSize: "338x36", v138Sha256: "ae2c68bd07ab94e129e00f920b58b27c4444d397d21bf24dde0dc0b2b7d078af", kitSha256: "f305e0d9a56c14bf1df42b1e56e874a85290e9274a9fda21dfa979eb9f7f01cd", changed: 277 }, // maxChannelDelta: 221
        "w412-dpr1-s1": { v138Size: "338x39", kitSize: "338x40", v138Sha256: "1173d57ff66a6798c7ab579879b432d8383404fcc1513ebbf754ea0d2c1c0171", kitSha256: "e95f6f31780f2734aaf05df316c1ba851392c6a1f538e044e1b4a855c38d9a74", changed: 1505 }, // maxChannelDelta: 255
        "w412-dpr1-s1.15": { v138Size: "338x41", kitSize: "338x42", v138Sha256: "3707cef8029c525fe3b9df19c8874b110c20636e5193e629912225fed622413e", kitSha256: "f8c0f6fb88d9b83434c15f6c74767fa86158b90d4dfdbf124924a40b8501e0f6", changed: 1591 }, // maxChannelDelta: 255
        "w412-dpr1-s1.3": { v138Size: "338x44", kitSize: "338x45", v138Sha256: "92ea5bb1453605762e19211d6b02f3a4d27044cf0b496375dbd2b229ba967e64", kitSha256: "55a5b345789de71eab68bcbbe62055f1ef1795550c3008038e8486f59165c190", changed: 1525 }, // maxChannelDelta: 255
        "w412-dpr1-s2": { v138Size: "338x56", kitSize: "338x58", v138Sha256: "5337dfd716277c295e4429efc1bc3ad086ad730e6394d9ce945f3f37b23e1cb5", kitSha256: "2450c62b6b4eb28c8f826f17fa6f279b1ffac932af72329b7acc7413252cd65e", changed: 2261 }, // maxChannelDelta: 255
        "w412-dpr1.25-s0.8": { v138Size: "423x45", kitSize: "423x45", v138Sha256: "b05e77fc3c80afa6281d997090aefb31ca3a879a57af2c3cfbbc60df56293381", kitSha256: "bc1e2fa77bf17c0910008431b06ad25a3e0627cc19eb7a130e8059b08ec945f1", changed: 328 }, // maxChannelDelta: 65
        "w412-dpr1.25-s1": { v138Size: "423x49", kitSize: "423x50", v138Sha256: "7cd22f54f15e9fa8939c07a3bb492ab108c13e2379b39097483ffae7ad7f0928", kitSha256: "decc621b6df6870aa2ff44b7c1bf4f3fa8f129a807fc3f02644b25bd398a5039", changed: 2249 }, // maxChannelDelta: 255
        "w412-dpr1.25-s1.15": { v138Size: "423x51", kitSize: "423x53", v138Sha256: "8ebf999ceaef8696c7847f00215290a6ffd4f97a6d61786db2f9614f4265fdfc", kitSha256: "45f6175d45cb732e5dd1a428c07dadd3d311cef8068f7b9a3a6e611121e950e5", changed: 2918 }, // maxChannelDelta: 255
        "w412-dpr1.25-s1.3": { v138Size: "423x55", kitSize: "423x56", v138Sha256: "cbf97691757de39b2138e86cb0cf3c7bdcdbe9ed128a676a28e1e045368d4778", kitSha256: "c320718760f6f9fc224b9121e2c49e7883b4bb18654f844356ca5c6298854437", changed: 2684 }, // maxChannelDelta: 255
        "w412-dpr1.25-s2": { v138Size: "423x70", kitSize: "423x73", v138Sha256: "26be735b691417880b0164c6de34c6e7474196b9271f4f918aa9eb2569b3b2d0", kitSha256: "0e4249fbce2c4ad5ebb874630e85027a28480cda4298c89c41ed7e4e42a917bc", changed: 3665 }, // maxChannelDelta: 255
        "w412-dpr1.5-s0.8": { v138Size: "507x54", kitSize: "507x54", v138Sha256: "4ef17279b75a6a916443ec7980c93b49dd9c93a8ad6be78a4b079c20ae48b922", kitSha256: "450cbc6a88684ad76dd31329ca0ae760834f8517e37343f5af07a928b832d455", changed: 382 }, // maxChannelDelta: 75
        "w412-dpr1.5-s1": { v138Size: "507x59", kitSize: "507x60", v138Sha256: "ecc73d8cff5590bf50da1f7e1641d715c3f729aa774cf9be0d49e72e71ba55a5", kitSha256: "c5ee945c9e9b115dda081154f4c76720df852622a4543cb89cbe16429b90ebd2", changed: 2894 }, // maxChannelDelta: 255
        "w412-dpr1.5-s1.15": { v138Size: "507x62", kitSize: "507x63", v138Sha256: "af8a83a2e817b1cc3b66bd05309cc4c5b450025f1c76d3ecc499741820744ed9", kitSha256: "c59d7fe45a3cb7db832e61a70e5a1d4ae2dd816197b870f6c2e2a46002e49494", changed: 3383 }, // maxChannelDelta: 255
        "w412-dpr1.5-s1.3": { v138Size: "507x66", kitSize: "507x68", v138Sha256: "db2712110cfe2b9596403d73686028e280bbc98ffedf3ca8dc579d13d2bf3151", kitSha256: "3fd1f0357878885c9aca09e990f6f2deeb5b9d61245cb4927e0fc6b97c3a0989", changed: 3733 }, // maxChannelDelta: 255
        "w412-dpr1.5-s2": { v138Size: "507x84", kitSize: "507x87", v138Sha256: "d01362616a60bf2e44f7cf3bfec5d8ef8bf1accfc97aefa4108a75c185fa79fc", kitSha256: "ea74bf1a8312addc8ea5609673cb40e506793e06da39e4f547764fb12e263d65", changed: 5061 }, // maxChannelDelta: 255
        "w412-dpr2-s0.8": { v138Size: "676x72", kitSize: "676x72", v138Sha256: "f86dc5e4d8416c2e0cfaf55bdade3bd0d0935f3f8edbed51e1987510ce902d70", kitSha256: "3d3be61bcdb4a59fbfd41707c497eeab4c570f2b7b29139d397b52001027d70b", changed: 721 }, // maxChannelDelta: 221
        "w412-dpr2-s1": { v138Size: "676x78", kitSize: "676x80", v138Sha256: "5c6155e7cca02549057683968e3b4db1c211fe53abbb8eb8c956564b4e8652e9", kitSha256: "55639ed98bc19987af8a3e24a2c9035a9483e00ae201b3849a340dc51fa949c3", changed: 5417 }, // maxChannelDelta: 255
        "w412-dpr2-s1.15": { v138Size: "676x82", kitSize: "676x84", v138Sha256: "df2ccb07f93d3ceb40d45a807dfd63db64d78c009f5b8d169115afd810e9252c", kitSha256: "951a0762cd285e76d866abe560dab8be10cae87e537b3c6520d3265766c58711", changed: 5606 }, // maxChannelDelta: 255
        "w412-dpr2-s1.3": { v138Size: "676x88", kitSize: "676x90", v138Sha256: "4705306b704bf69229d4d90fb600f8077b4d62daa76273f92901f4d18dd1a342", kitSha256: "fc4b4442f82d874a9b9953bb316efc579dc755917064dbb60db892a1f3f54471", changed: 5296 }, // maxChannelDelta: 255
        "w412-dpr2-s2": { v138Size: "676x112", kitSize: "676x116", v138Sha256: "9a59f0b1df55804555278f2fcba44a35c87c5c76c7254df31363f25315e9a0ec", kitSha256: "36d967ba11c49c9743c619a66bc16bb71083bdb1a3755adba6750e1806fbaa0e", changed: 9608 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s0.8": { v138Size: "338x36", kitSize: "338x36", v138Sha256: "ae2c68bd07ab94e129e00f920b58b27c4444d397d21bf24dde0dc0b2b7d078af", kitSha256: "f305e0d9a56c14bf1df42b1e56e874a85290e9274a9fda21dfa979eb9f7f01cd", changed: 277 }, // maxChannelDelta: 221
        "w412-touch-dpr1-s1": { v138Size: "338x39", kitSize: "338x40", v138Sha256: "1173d57ff66a6798c7ab579879b432d8383404fcc1513ebbf754ea0d2c1c0171", kitSha256: "e95f6f31780f2734aaf05df316c1ba851392c6a1f538e044e1b4a855c38d9a74", changed: 1505 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s1.15": { v138Size: "338x41", kitSize: "338x42", v138Sha256: "3707cef8029c525fe3b9df19c8874b110c20636e5193e629912225fed622413e", kitSha256: "f8c0f6fb88d9b83434c15f6c74767fa86158b90d4dfdbf124924a40b8501e0f6", changed: 1591 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s1.3": { v138Size: "338x44", kitSize: "338x45", v138Sha256: "92ea5bb1453605762e19211d6b02f3a4d27044cf0b496375dbd2b229ba967e64", kitSha256: "55a5b345789de71eab68bcbbe62055f1ef1795550c3008038e8486f59165c190", changed: 1525 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s2": { v138Size: "338x56", kitSize: "338x58", v138Sha256: "5337dfd716277c295e4429efc1bc3ad086ad730e6394d9ce945f3f37b23e1cb5", kitSha256: "2450c62b6b4eb28c8f826f17fa6f279b1ffac932af72329b7acc7413252cd65e", changed: 2261 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s0.8": { v138Size: "423x45", kitSize: "423x45", v138Sha256: "b05e77fc3c80afa6281d997090aefb31ca3a879a57af2c3cfbbc60df56293381", kitSha256: "bc1e2fa77bf17c0910008431b06ad25a3e0627cc19eb7a130e8059b08ec945f1", changed: 328 }, // maxChannelDelta: 65
        "w412-touch-dpr1.25-s1": { v138Size: "423x49", kitSize: "423x50", v138Sha256: "7cd22f54f15e9fa8939c07a3bb492ab108c13e2379b39097483ffae7ad7f0928", kitSha256: "decc621b6df6870aa2ff44b7c1bf4f3fa8f129a807fc3f02644b25bd398a5039", changed: 2249 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s1.15": { v138Size: "423x51", kitSize: "423x53", v138Sha256: "8ebf999ceaef8696c7847f00215290a6ffd4f97a6d61786db2f9614f4265fdfc", kitSha256: "45f6175d45cb732e5dd1a428c07dadd3d311cef8068f7b9a3a6e611121e950e5", changed: 2918 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s1.3": { v138Size: "423x55", kitSize: "423x56", v138Sha256: "cbf97691757de39b2138e86cb0cf3c7bdcdbe9ed128a676a28e1e045368d4778", kitSha256: "c320718760f6f9fc224b9121e2c49e7883b4bb18654f844356ca5c6298854437", changed: 2684 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s2": { v138Size: "423x70", kitSize: "423x73", v138Sha256: "4acc0d8f20e21453887f870d1a668c74e595fc24e391d8bad972746a3578c4d6", kitSha256: "4e7db428f93f01d0c92729a3e1a086bf8c16268119d337cb445a1d1c8203c74d", changed: 3665 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s0.8": { v138Size: "507x54", kitSize: "507x54", v138Sha256: "4ef17279b75a6a916443ec7980c93b49dd9c93a8ad6be78a4b079c20ae48b922", kitSha256: "450cbc6a88684ad76dd31329ca0ae760834f8517e37343f5af07a928b832d455", changed: 382 }, // maxChannelDelta: 75
        "w412-touch-dpr1.5-s1": { v138Size: "507x59", kitSize: "507x60", v138Sha256: "ecc73d8cff5590bf50da1f7e1641d715c3f729aa774cf9be0d49e72e71ba55a5", kitSha256: "c5ee945c9e9b115dda081154f4c76720df852622a4543cb89cbe16429b90ebd2", changed: 2894 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s1.15": { v138Size: "507x62", kitSize: "507x63", v138Sha256: "af8a83a2e817b1cc3b66bd05309cc4c5b450025f1c76d3ecc499741820744ed9", kitSha256: "c59d7fe45a3cb7db832e61a70e5a1d4ae2dd816197b870f6c2e2a46002e49494", changed: 3383 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s1.3": { v138Size: "507x66", kitSize: "507x68", v138Sha256: "db2712110cfe2b9596403d73686028e280bbc98ffedf3ca8dc579d13d2bf3151", kitSha256: "3fd1f0357878885c9aca09e990f6f2deeb5b9d61245cb4927e0fc6b97c3a0989", changed: 3733 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s2": { v138Size: "507x84", kitSize: "507x87", v138Sha256: "d01362616a60bf2e44f7cf3bfec5d8ef8bf1accfc97aefa4108a75c185fa79fc", kitSha256: "ea74bf1a8312addc8ea5609673cb40e506793e06da39e4f547764fb12e263d65", changed: 5061 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s0.8": { v138Size: "676x72", kitSize: "676x72", v138Sha256: "f86dc5e4d8416c2e0cfaf55bdade3bd0d0935f3f8edbed51e1987510ce902d70", kitSha256: "3d3be61bcdb4a59fbfd41707c497eeab4c570f2b7b29139d397b52001027d70b", changed: 721 }, // maxChannelDelta: 221
        "w412-touch-dpr2-s1": { v138Size: "676x78", kitSize: "676x80", v138Sha256: "5c6155e7cca02549057683968e3b4db1c211fe53abbb8eb8c956564b4e8652e9", kitSha256: "55639ed98bc19987af8a3e24a2c9035a9483e00ae201b3849a340dc51fa949c3", changed: 5417 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s1.15": { v138Size: "676x82", kitSize: "676x84", v138Sha256: "df2ccb07f93d3ceb40d45a807dfd63db64d78c009f5b8d169115afd810e9252c", kitSha256: "951a0762cd285e76d866abe560dab8be10cae87e537b3c6520d3265766c58711", changed: 5606 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s1.3": { v138Size: "676x88", kitSize: "676x90", v138Sha256: "728cf8cafce7adca903dfb0f3d6569a55b3234dc4d87d29635a9cf9dd010d601", kitSha256: "7a297d3861d980e9658ac681b92a6f632c0265e34b65a40c1964e4ec1c1b7939", changed: 5296 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s2": { v138Size: "676x112", kitSize: "676x116", v138Sha256: "3298ad13ff46059937012ac55c232cb35ddb8c9cf74e0f62a3c865918cff2a8c", kitSha256: "a317da5624c67cd7c42e1d59da9c686c93df0676c338f0b21afffc989415af41", changed: 8048 }, // maxChannelDelta: 255
      },
    },
  ],
};
