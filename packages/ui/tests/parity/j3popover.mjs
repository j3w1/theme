// J3Popover against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md; Analyst A421).
// Menu, Select, Multiselect and the two pickers draw their panel through J3Popover. The open state uses the live "Filter
// options" of the main example, with its two unticked checkboxes. The still panel under it is not used: v1.38's own
// closing rule hides it (A420), and its trigger stands so close that the closed state uses the States card's "Filter".
const live = "#example .usage-spec[data-example=J3Popover] > .j3-pop";
const trigger = `${live} > .j3-anchor > button`;

// Cut from hosted parity 51600236845.
const A426 = {
  ruling: "Analyst A426 (overlay.look): popovers are at most 320 px wide; text size 2 only",
  cause: "A426 (overlay.look): popovers are at most 320 px wide; v1.38's script allows 360",
  removalTrigger: "permanent",
};

export default {
  id: "j3popover",
  route: "/components/j3popover/",
  v138: { hash: "j3popover" },
  kit: {
    fixture: "/tests/browser/parity-popover.ts",
    component: "J3Popover",
    props: { label: "Filter options" },
  },
  parts: {
    root: ":scope",
    // Every part exists once in both states: the two checkboxes of the open panel, or the closed trigger's text and arrow.
    first: ":scope :is(.j3-check, .j3-checkbox):first-child > button, :scope > :is(.label, .j3-button-label)",
    last: ":scope :is(.j3-check, .j3-checkbox):last-child > button, :scope :is(.j3-chevron, .j3-popover-chevron)",
  },
  states: {
    closed: {
      inventory: "Closed trigger", drive: "rest",
      v138: "#states .state-unit:nth-child(1) > .state-render .j3-pop > .j3-anchor > button",
      kit: ".j3-popover-trigger button",
      props: { label: "Filter" },
    },
    open: {
      inventory: "Open trigger (live Example, A421)", drive: "rest", scrollLayer: true,
      v138: `${live} > .j3-fly`,
      v138Open: { trigger, selector: `${live} > .j3-fly:popover-open`, whenHidden: true },
      kit: ".j3-popover-panel",
      props: { openPanel: true },
    },
  },
  allow: [
    {
      id: "a12-touch-sheet-scrim",
      ruling: "Analyst A12 (accepted D-055): phone sheets dim the page at 65 % like every dialog and drawer; compared by value under A168 (A421)",
      cause: "v1.38's popover sheet alone carried a local #0009 (60 %) backdrop; D-055 gives every scrim the one v5 backdrop role, rgb(0 0 0 / 65%).",
      removalTrigger: "permanent",
      state: "open",
      touch: true,
      part: "::backdrop",
      property: "background-color",
      v138: "rgba(0, 0, 0, 0.6)",
      kit: "rgba(0, 0, 0, 0.65)",
    },
    // Text size 2: v1.38's script lets the panel grow to 360 px, so its two rows stay on one line each.
    { ...A426, id: "a426-open-root-width-s2", state: "open", touch: false, scale: 2, part: "root", property: "width", v138: 360, kit: 320 },
    { ...A426, id: "a426-open-root-height-s2", state: "open", touch: false, scale: 2, part: "root", property: "height", v138: 74, kit: 138 },
    { ...A426, id: "a426-open-first-width-s2", state: "open", touch: false, scale: 2, part: "first", property: "width", v138: 330, kit: 290 },
    { ...A426, id: "a426-open-first-height-s2", state: "open", touch: false, scale: 2, part: "first", property: "height", v138: 24, kit: 56 },
    { ...A426, id: "a426-open-last-width-s2", state: "open", touch: false, scale: 2, part: "last", property: "width", v138: 292, kit: 290 },
    { ...A426, id: "a426-open-last-height-s2", state: "open", touch: false, scale: 2, part: "last", property: "height", v138: 24, kit: 56 },
    {
      ...A426, id: "a426-open-pixels-s2", state: "open",
      pixels: {
        "w1440-dpr1-s2": { v138Size: "368x82", kitSize: "328x146", v138Sha256: "a08af6f919b78f251d5f2035f390c52b25850a73a10dc0c4860f12e52c744083", kitSha256: "6388997cf5c2ece2505a0b9fbbd939be2c072835cf952fb09d9df9ad2ca78c7e", changed: 31978 },
        "w1440-dpr1.25-s2": { v138Size: "460x103", kitSize: "410x183", v138Sha256: "cfd25f2dcf7ccae41dd27d4111011a56435571978225d67ac9bd841cd9d96c24", kitSha256: "b745c05f062ea3a37535729dc37703d0fbcd9b964bba5275d8b47bdd94262f32", changed: 50721 },
        "w1440-dpr1.5-s2": { v138Size: "552x123", kitSize: "492x219", v138Sha256: "624647a524a4b7b9aa5faa697550256004108f3fd5995cc5e738e9c84a791fbe", kitSha256: "33744ef02827eaad2421efba8cc33350c4dd26121ffe72182b38d79070314831", changed: 71529 },
        "w1440-dpr2-s2": { v138Size: "736x164", kitSize: "656x292", v138Sha256: "46acabde9f280b1897094e74dce2eb6ee15b6bbee56d4ed02917f6bca01322c4", kitSha256: "951ad8a4e3b3c974b73a33e90074993ec235623f0f867d9a0f250eafdf9d7408", changed: 124843 },
        "w1280-dpr1-s2": { v138Size: "368x82", kitSize: "328x146", v138Sha256: "a08af6f919b78f251d5f2035f390c52b25850a73a10dc0c4860f12e52c744083", kitSha256: "6388997cf5c2ece2505a0b9fbbd939be2c072835cf952fb09d9df9ad2ca78c7e", changed: 31978 },
        "w1280-dpr1.25-s2": { v138Size: "460x103", kitSize: "410x183", v138Sha256: "cfd25f2dcf7ccae41dd27d4111011a56435571978225d67ac9bd841cd9d96c24", kitSha256: "9dbb2bd0098bcf7e5ee8cff2149e94d6a568f32f424ec23f109cab0f69076387", changed: 50721 },
        "w1280-dpr1.5-s2": { v138Size: "552x123", kitSize: "492x219", v138Sha256: "624647a524a4b7b9aa5faa697550256004108f3fd5995cc5e738e9c84a791fbe", kitSha256: "33744ef02827eaad2421efba8cc33350c4dd26121ffe72182b38d79070314831", changed: 71529 },
        "w1280-dpr2-s2": { v138Size: "736x164", kitSize: "656x292", v138Sha256: "46acabde9f280b1897094e74dce2eb6ee15b6bbee56d4ed02917f6bca01322c4", kitSha256: "951ad8a4e3b3c974b73a33e90074993ec235623f0f867d9a0f250eafdf9d7408", changed: 124843 },
        "w1024-dpr1-s2": { v138Size: "368x82", kitSize: "328x146", v138Sha256: "a08af6f919b78f251d5f2035f390c52b25850a73a10dc0c4860f12e52c744083", kitSha256: "6388997cf5c2ece2505a0b9fbbd939be2c072835cf952fb09d9df9ad2ca78c7e", changed: 31978 },
        "w1024-dpr1.25-s2": { v138Size: "460x103", kitSize: "410x183", v138Sha256: "15af13f91820bd950171054bfa86d28d9996546085ea55c1e2a426cf8158cfb9", kitSha256: "b745c05f062ea3a37535729dc37703d0fbcd9b964bba5275d8b47bdd94262f32", changed: 50375 },
        "w1024-dpr1.5-s2": { v138Size: "552x123", kitSize: "492x219", v138Sha256: "624647a524a4b7b9aa5faa697550256004108f3fd5995cc5e738e9c84a791fbe", kitSha256: "33744ef02827eaad2421efba8cc33350c4dd26121ffe72182b38d79070314831", changed: 71529 },
        "w1024-dpr2-s2": { v138Size: "736x164", kitSize: "656x292", v138Sha256: "46acabde9f280b1897094e74dce2eb6ee15b6bbee56d4ed02917f6bca01322c4", kitSha256: "951ad8a4e3b3c974b73a33e90074993ec235623f0f867d9a0f250eafdf9d7408", changed: 124843 },
        "w412-dpr1-s2": { v138Size: "368x82", kitSize: "328x146", v138Sha256: "a08af6f919b78f251d5f2035f390c52b25850a73a10dc0c4860f12e52c744083", kitSha256: "6388997cf5c2ece2505a0b9fbbd939be2c072835cf952fb09d9df9ad2ca78c7e", changed: 31978 },
        "w412-dpr1.25-s2": { v138Size: "460x103", kitSize: "410x183", v138Sha256: "0f6d098e2aa20559a1ab30da7e9807ba763058638d64033e42985aa7d0352aee", kitSha256: "b745c05f062ea3a37535729dc37703d0fbcd9b964bba5275d8b47bdd94262f32", changed: 50598 },
        "w412-dpr1.5-s2": { v138Size: "552x123", kitSize: "492x219", v138Sha256: "774cb341137b8e3b0b8ff6f2191664fb26715e6d9a3be065945bead5df293676", kitSha256: "33744ef02827eaad2421efba8cc33350c4dd26121ffe72182b38d79070314831", changed: 71689 },
        "w412-dpr2-s2": { v138Size: "736x164", kitSize: "656x292", v138Sha256: "46acabde9f280b1897094e74dce2eb6ee15b6bbee56d4ed02917f6bca01322c4", kitSha256: "951ad8a4e3b3c974b73a33e90074993ec235623f0f867d9a0f250eafdf9d7408", changed: 124843 },
      },
    },
  ],
};
