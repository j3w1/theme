// J3BalanceHero against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 39 draws Live · with change & sparkline, Stale, Loading, Empty and Error in the page's States
// card (#states). With P5 (#221) kit.width: "container", the kit holder takes each .state-render cell's measured
// width across viewports and text scales.
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-balance-hero`;
const kit = "#parity-balance-hero";

const H_EYE = "Analyst A23.1, A200: differences in the header, body and title line of the hero, measured part by part";
const H_EYE_CAUSE = "A23.1: v1.38's docs padding adds 8 px under the card title, partly hidden by the 32 px eye button";
const H_HEAD = "Analyst A23.1, A193: differences in the header, body and title line of the hero, measured part by part";
const H_HEAD_CAUSE = "A23.1: v1.38's docs padding adds 8 px under the card title";
const H_HEAD_AMOUNT = "Analyst A23.1, A193, A125, A200: differences in the header, body and title line of the hero, measured part by part";
const H_HEAD_AMOUNT_CAUSE = "A23.1: v1.38's docs padding adds 8 px under the card title; A125/A200: v1.38 splits the integer at 200 % text; the kit keeps it whole and shrinks it to fit";
const H_HEAD_AMOUNT_PILL = "Analyst A23.1, A193, A125, A200: differences in the header, body and title line of the hero, measured part by part";
const H_HEAD_AMOUNT_PILL_CAUSE = "A23.1: v1.38's docs padding adds 8 px under the card title; A125/A200: v1.38 splits the integer at 200 % text; the kit keeps it whole and shrinks it to fit; A200: v1.38's change pill stays 16 px high at 200 % text so its 23 px text sticks out; the kit pill grows with the text";
const H_HEAD_ERROR = "Analyst A23.1, A193, A35: differences in the header, body and title line of the hero, measured part by part";
const H_HEAD_ERROR_CAUSE = "A23.1: v1.38's docs padding adds 8 px under the card title; A35: the error state is stacked and centred, so its text wraps differently";
const H_MIN = "Analyst A23.1, A221: differences in the header, body and title line of the hero, measured part by part";
const H_MIN_CAUSE = "A23.1: v1.38's docs padding adds 8 px under the card title; the header's 28 px minimum height hides 1.28 px of it at text size 0.8";
const H_MIN_ERROR = "Analyst A23.1, A221, A35, A193: differences in the header, body and title line of the hero, measured part by part";
const H_MIN_ERROR_CAUSE = "A23.1: v1.38's docs padding adds 8 px under the card title; the header's 28 px minimum height hides 1.28 px of it at text size 0.8; A35: the error state is stacked and centred, so its text wraps differently";
const TITLE = "Analyst A221(1), A23.1: the header title is a measured part";
const TITLE_CAUSE = "A23.1: v1.38's docs padding adds 8 px under the card title";
const H_EYE_LINE = "Analyst A23.1, A200, A29: differences in the header, body and title line of the hero, measured part by part";
const H_EYE_LINE_CAUSE = "A23.1: v1.38's docs padding adds 8 px under the card title, partly hidden by the 32 px eye button; A29: v1.38 draws the title line 1 CSS px high at DPR 1.25 and 1.5, the kit one device pixel";
const H_HEAD_AMOUNT_LINE = "Analyst A23.1, A193, A125, A200, A29: differences in the header, body and title line of the hero, measured part by part";
const H_HEAD_AMOUNT_LINE_CAUSE = "A23.1: v1.38's docs padding adds 8 px under the card title; A125/A200: v1.38 splits the integer at 200 % text; the kit keeps it whole and shrinks it to fit; A29: v1.38 draws the title line 1 CSS px high at DPR 1.25 and 1.5, the kit one device pixel";
const H_HEAD_AMOUNT_LINE_SCROLL = "Analyst A23.1, A193, A125, A200, A29, A230, A169: differences in the header, body and title line of the hero, measured part by part";
const H_HEAD_AMOUNT_LINE_SCROLL_CAUSE = "A23.1: v1.38's docs padding adds 8 px under the card title; A125/A200: v1.38 splits the integer at 200 % text; the kit keeps it whole and shrinks it to fit; A29: v1.38 draws the title line 1 CSS px high at DPR 1.25 and 1.5, the kit one device pixel; A169: v1.38 docs scrollbar inside the crop margin (A15/A137)";
const H_HEAD_AMOUNT_PILL_LINE = "Analyst A23.1, A193, A125, A200, A29: differences in the header, body and title line of the hero, measured part by part";
const H_HEAD_AMOUNT_PILL_LINE_CAUSE = "A23.1: v1.38's docs padding adds 8 px under the card title; A125/A200: v1.38 splits the integer at 200 % text; the kit keeps it whole and shrinks it to fit; A200: v1.38's change pill stays 16 px high at 200 % text so its 23 px text sticks out; the kit pill grows with the text; A29: v1.38 draws the title line 1 CSS px high at DPR 1.25 and 1.5, the kit one device pixel";
const H_HEAD_ERROR_LINE = "Analyst A23.1, A193, A35, A29: differences in the header, body and title line of the hero, measured part by part";
const H_HEAD_ERROR_LINE_CAUSE = "A23.1: v1.38's docs padding adds 8 px under the card title; A35: the error state is stacked and centred, so its text wraps differently; A29: v1.38 draws the title line 1 CSS px high at DPR 1.25 and 1.5, the kit one device pixel";
const H_HEAD_LINE = "Analyst A23.1, A193, A29: differences in the header, body and title line of the hero, measured part by part";
const H_HEAD_LINE_CAUSE = "A23.1: v1.38's docs padding adds 8 px under the card title; A29: v1.38 draws the title line 1 CSS px high at DPR 1.25 and 1.5, the kit one device pixel";
const H_HEAD_LINE_SCROLL = "Analyst A23.1, A193, A29, A230, A169: differences in the header, body and title line of the hero, measured part by part";
const H_HEAD_LINE_SCROLL_CAUSE = "A23.1: v1.38's docs padding adds 8 px under the card title; A29: v1.38 draws the title line 1 CSS px high at DPR 1.25 and 1.5, the kit one device pixel; A169: v1.38 docs scrollbar inside the crop margin (A15/A137)";
const H_MIN_ERROR_LINE = "Analyst A23.1, A221, A35, A193, A29: differences in the header, body and title line of the hero, measured part by part";
const H_MIN_ERROR_LINE_CAUSE = "A23.1: v1.38's docs padding adds 8 px under the card title; the header's 28 px minimum height hides 1.28 px of it at text size 0.8; A35: the error state is stacked and centred, so its text wraps differently; A29: v1.38 draws the title line 1 CSS px high at DPR 1.25 and 1.5, the kit one device pixel";
const H_MIN_LINE = "Analyst A23.1, A221, A29: differences in the header, body and title line of the hero, measured part by part";
const H_MIN_LINE_CAUSE = "A23.1: v1.38's docs padding adds 8 px under the card title; the header's 28 px minimum height hides 1.28 px of it at text size 0.8; A29: v1.38 draws the title line 1 CSS px high at DPR 1.25 and 1.5, the kit one device pixel";
const H_MIN_LINE_SCROLL = "Analyst A23.1, A221, A29, A230, A169: differences in the header, body and title line of the hero, measured part by part";
const H_MIN_LINE_SCROLL_CAUSE = "A23.1: v1.38's docs padding adds 8 px under the card title; the header's 28 px minimum height hides 1.28 px of it at text size 0.8; A29: v1.38 draws the title line 1 CSS px high at DPR 1.25 and 1.5, the kit one device pixel; A169: v1.38 docs scrollbar inside the crop margin (A15/A137)";
const H_TITLE = "Analyst A23.1, A221: differences in the header, body and title line of the hero, measured part by part";
const H_TITLE_CAUSE = "A23.1: v1.38's docs padding under the card title is hidden by the 32 px eye button, so only the title text sits 4 px lower in the kit";
const H_TITLE_LINE = "Analyst A23.1, A221, A29: differences in the header, body and title line of the hero, measured part by part";
const H_TITLE_LINE_CAUSE = "A23.1: v1.38's docs padding under the card title is hidden by the 32 px eye button, so only the title text sits 4 px lower in the kit; A29: v1.38 draws the title line 1 CSS px high at DPR 1.25 and 1.5, the kit one device pixel";
const H_TITLE_LINE_SCROLL = "Analyst A23.1, A221, A29, A230, A169: differences in the header, body and title line of the hero, measured part by part";
const H_TITLE_LINE_SCROLL_CAUSE = "A23.1: v1.38's docs padding under the card title is hidden by the 32 px eye button, so only the title text sits 4 px lower in the kit; A29: v1.38 draws the title line 1 CSS px high at DPR 1.25 and 1.5, the kit one device pixel; A169: v1.38 docs scrollbar inside the crop margin (A15/A137)";
const H_TITLE_LINE_START = "Analyst A23.1, A221, A29, A230: differences in the header, body and title line of the hero, measured part by part";
const H_TITLE_LINE_START_CAUSE = "A23.1: v1.38's docs padding under the card title is hidden by the 32 px eye button, so only the title text sits 4 px lower in the kit; A29: v1.38 draws the title line 1 CSS px high at DPR 1.25 and 1.5, the kit one device pixel; A230: the kit's scroll box cuts the first pixel column of the approximate amount, until #598 gives that row its start room";

export default {
  id: "j3balancehero",
  route: "/components/j3balancehero/",
  v138: { hash: "j3balancehero" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3BalanceHero",
    props: { id: "parity-balance-hero" },
    width: "container",
  },
  parts: {
    root: ":scope",
    // A221: the header title, whose v1.38 docs padding (A23.1) moves or lengthens the header.
    title: ":scope > header h2",
  },
  states: {
    live: {
      inventory: "Live · with change & sparkline",
      drive: "rest",
      v138: unit(1),
      kit,
      props: {
        label: "Treasury balance",
        amount: 126480.5,
        currency: "USD",
        approxAmount: 916793.9,
        approxCurrency: "CNY",
        change: { pct: 2.4, amount: 2960 },
        sparkline: [118200, 119450, 121300, 126480.5],
        asOf: "14:02",
      },
    },
    stale: {
      inventory: "Stale",
      drive: "rest",
      v138: unit(2),
      kit,
      props: {
        label: "Treasury balance",
        amount: 126480.5,
        currency: "USD",
        asOf: "13:10",
        stale: true,
      },
    },
    loading: {
      inventory: "Loading",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { loading: true },
    },
    empty: {
      inventory: "Empty",
      drive: "rest",
      v138: unit(4),
      kit,
      props: { empty: true },
    },
    error: {
      inventory: "Error",
      drive: "rest",
      v138: unit(5),
      kit,
      props: { error: "Could not refresh balances." },
    },
  },
  allow: [
    { id: "a23-1-root-height-s1p15-eye-live-w1024", ruling: H_EYE, cause: H_EYE_CAUSE, removalTrigger: "permanent", state: "live", width: 1024, scale: 1.15, part: "root", property: "height", v138: 185.59375, kit: 182.6875 },
    { id: "a23-1-root-height-s1p15-eye-live-w1280", ruling: H_EYE, cause: H_EYE_CAUSE, removalTrigger: "permanent", state: "live", width: 1280, scale: 1.15, part: "root", property: "height", v138: 185.59375, kit: 182.6875 },
    { id: "a23-1-root-height-s1p15-eye-live-w1440", ruling: H_EYE, cause: H_EYE_CAUSE, removalTrigger: "permanent", state: "live", width: 1440, scale: 1.15, part: "root", property: "height", v138: 185.59375, kit: 182.6875 },
    { id: "a23-1-root-height-s0p8-head-empty-w412", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 412, touch: false, scale: 0.8, part: "root", property: "height", v138: 184.515625, kit: 176.515625 },
    { id: "a23-1-root-height-s0p8-head-empty-w412-touch", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 412, touch: true, scale: 0.8, part: "root", property: "height", v138: 184.515625, kit: 176.515625 },
    { id: "a23-1-root-height-s0p8-head-live-w412", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "live", width: 412, touch: false, scale: 0.8, part: "root", property: "height", v138: 193.109375, kit: 185.109375 },
    { id: "a23-1-root-height-s0p8-head-live-w412-touch", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "live", width: 412, touch: true, scale: 0.8, part: "root", property: "height", v138: 193.109375, kit: 185.109375 },
    { id: "a23-1-root-height-s0p8-head-loading-w412", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 412, touch: false, scale: 0.8, part: "root", property: "height", v138: 99.71875, kit: 91.71875 },
    { id: "a23-1-root-height-s0p8-head-loading-w412-touch", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 412, touch: true, scale: 0.8, part: "root", property: "height", v138: 99.71875, kit: 91.71875 },
    { id: "a23-1-root-height-s0p8-head-stale-w412", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "stale", width: 412, touch: false, scale: 0.8, part: "root", property: "height", v138: 136.703125, kit: 128.703125 },
    { id: "a23-1-root-height-s0p8-head-stale-w412-touch", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "stale", width: 412, touch: true, scale: 0.8, part: "root", property: "height", v138: 136.703125, kit: 128.703125 },
    { id: "a23-1-root-height-s1-head-empty-w412", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 412, touch: false, scale: 1, part: "root", property: "height", v138: 202.390625, kit: 194.390625 },
    { id: "a23-1-root-height-s1-head-empty-w412-touch", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 412, touch: true, scale: 1, part: "root", property: "height", v138: 202.390625, kit: 194.390625 },
    { id: "a23-1-root-height-s1-head-empty-w1024", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 1024, scale: 1, part: "root", property: "height", v138: 198.390625, kit: 190.390625 },
    { id: "a23-1-root-height-s1-head-empty-w1280", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 1280, scale: 1, part: "root", property: "height", v138: 198.390625, kit: 190.390625 },
    { id: "a23-1-root-height-s1-head-empty-w1440", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 1440, scale: 1, part: "root", property: "height", v138: 198.390625, kit: 190.390625 },
    { id: "a23-1-root-height-s1-head-live-w412", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "live", width: 412, touch: false, scale: 1, part: "root", property: "height", v138: 209.390625, kit: 201.390625 },
    { id: "a23-1-root-height-s1-head-live-w412-touch", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "live", width: 412, touch: true, scale: 1, part: "root", property: "height", v138: 209.390625, kit: 201.390625 },
    { id: "a23-1-root-height-s1-head-loading-w412", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 412, touch: false, scale: 1, part: "root", property: "height", v138: 104.390625, kit: 96.390625 },
    { id: "a23-1-root-height-s1-head-loading-w412-touch", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 412, touch: true, scale: 1, part: "root", property: "height", v138: 104.390625, kit: 96.390625 },
    { id: "a23-1-root-height-s1-head-loading-w1024", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 1024, scale: 1, part: "root", property: "height", v138: 100.390625, kit: 92.390625 },
    { id: "a23-1-root-height-s1-head-loading-w1280", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 1280, scale: 1, part: "root", property: "height", v138: 100.390625, kit: 92.390625 },
    { id: "a23-1-root-height-s1-head-loading-w1440", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 1440, scale: 1, part: "root", property: "height", v138: 100.390625, kit: 92.390625 },
    { id: "a23-1-root-height-s1-head-stale", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "stale", scale: 1, part: "root", property: "height", v138: 149.390625, kit: 141.390625 },
    { id: "a23-1-root-height-s1p15-head-empty-w412", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 412, touch: false, scale: 1.15, part: "root", property: "height", v138: 215.8125, kit: 207.8125 },
    { id: "a23-1-root-height-s1p15-head-empty-w412-touch", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 412, touch: true, scale: 1.15, part: "root", property: "height", v138: 215.8125, kit: 207.8125 },
    { id: "a23-1-root-height-s1p15-head-empty-w1024", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 1024, scale: 1.15, part: "root", property: "height", v138: 211.8125, kit: 203.8125 },
    { id: "a23-1-root-height-s1p15-head-empty-w1280", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 1280, scale: 1.15, part: "root", property: "height", v138: 211.8125, kit: 203.8125 },
    { id: "a23-1-root-height-s1p15-head-empty-w1440", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 1440, scale: 1.15, part: "root", property: "height", v138: 211.8125, kit: 203.8125 },
    { id: "a23-1-root-height-s1p15-head-live-w412", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "live", width: 412, touch: false, scale: 1.15, part: "root", property: "height", v138: 221.59375, kit: 213.59375 },
    { id: "a23-1-root-height-s1p15-head-live-w412-touch", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "live", width: 412, touch: true, scale: 1.15, part: "root", property: "height", v138: 221.59375, kit: 213.59375 },
    { id: "a23-1-root-height-s1p15-head-loading-w412", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 412, touch: false, scale: 1.15, part: "root", property: "height", v138: 107.90625, kit: 99.90625 },
    { id: "a23-1-root-height-s1p15-head-loading-w412-touch", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 412, touch: true, scale: 1.15, part: "root", property: "height", v138: 107.90625, kit: 99.90625 },
    { id: "a23-1-root-height-s1p15-head-loading-w1024", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 1024, scale: 1.15, part: "root", property: "height", v138: 103.90625, kit: 95.90625 },
    { id: "a23-1-root-height-s1p15-head-loading-w1280", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 1280, scale: 1.15, part: "root", property: "height", v138: 103.90625, kit: 95.90625 },
    { id: "a23-1-root-height-s1p15-head-loading-w1440", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 1440, scale: 1.15, part: "root", property: "height", v138: 103.90625, kit: 95.90625 },
    { id: "a23-1-root-height-s1p15-head-stale", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "stale", scale: 1.15, part: "root", property: "height", v138: 158.890625, kit: 150.890625 },
    { id: "a23-1-root-height-s1p3-head-empty-w412", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 412, touch: false, scale: 1.3, part: "root", property: "height", v138: 229.21875, kit: 221.21875 },
    { id: "a23-1-root-height-s1p3-head-empty-w412-touch", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 412, touch: true, scale: 1.3, part: "root", property: "height", v138: 229.21875, kit: 221.21875 },
    { id: "a23-1-root-height-s1p3-head-empty-w1024", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 1024, scale: 1.3, part: "root", property: "height", v138: 225.21875, kit: 217.21875 },
    { id: "a23-1-root-height-s1p3-head-empty-w1280", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 1280, scale: 1.3, part: "root", property: "height", v138: 225.21875, kit: 217.21875 },
    { id: "a23-1-root-height-s1p3-head-empty-w1440", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 1440, scale: 1.3, part: "root", property: "height", v138: 225.21875, kit: 217.21875 },
    { id: "a23-1-root-height-s1p3-head-live", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "live", scale: 1.3, part: "root", property: "height", v138: 233.8125, kit: 225.8125 },
    { id: "a23-1-root-height-s1p3-head-loading-w412", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 412, touch: false, scale: 1.3, part: "root", property: "height", v138: 111.421875, kit: 103.421875 },
    { id: "a23-1-root-height-s1p3-head-loading-w412-touch", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 412, touch: true, scale: 1.3, part: "root", property: "height", v138: 111.421875, kit: 103.421875 },
    { id: "a23-1-root-height-s1p3-head-loading-w1024", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 1024, scale: 1.3, part: "root", property: "height", v138: 107.421875, kit: 99.421875 },
    { id: "a23-1-root-height-s1p3-head-loading-w1280", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 1280, scale: 1.3, part: "root", property: "height", v138: 107.421875, kit: 99.421875 },
    { id: "a23-1-root-height-s1p3-head-loading-w1440", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 1440, scale: 1.3, part: "root", property: "height", v138: 107.421875, kit: 99.421875 },
    { id: "a23-1-root-height-s1p3-head-stale", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "stale", scale: 1.3, part: "root", property: "height", v138: 168.40625, kit: 160.40625 },
    { id: "a23-1-root-height-s2-head-empty-w412", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 412, touch: false, scale: 2, part: "root", property: "height", v138: 291.796875, kit: 283.796875 },
    { id: "a23-1-root-height-s2-head-empty-w412-touch", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 412, touch: true, scale: 2, part: "root", property: "height", v138: 291.796875, kit: 283.796875 },
    { id: "a23-1-root-height-s2-head-empty-w1024", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 1024, scale: 2, part: "root", property: "height", v138: 287.796875, kit: 279.796875 },
    { id: "a23-1-root-height-s2-head-empty-w1280", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 1280, scale: 2, part: "root", property: "height", v138: 287.796875, kit: 279.796875 },
    { id: "a23-1-root-height-s2-head-empty-w1440", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty", width: 1440, scale: 2, part: "root", property: "height", v138: 287.796875, kit: 279.796875 },
    { id: "a23-1-root-height-s2-head-loading-w412", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 412, touch: false, scale: 2, part: "root", property: "height", v138: 127.796875, kit: 119.796875 },
    { id: "a23-1-root-height-s2-head-loading-w412-touch", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 412, touch: true, scale: 2, part: "root", property: "height", v138: 127.796875, kit: 119.796875 },
    { id: "a23-1-root-height-s2-head-loading-w1024", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 1024, scale: 2, part: "root", property: "height", v138: 123.796875, kit: 115.796875 },
    { id: "a23-1-root-height-s2-head-loading-w1280", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 1280, scale: 2, part: "root", property: "height", v138: 123.796875, kit: 115.796875 },
    { id: "a23-1-root-height-s2-head-loading-w1440", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading", width: 1440, scale: 2, part: "root", property: "height", v138: 123.796875, kit: 115.796875 },
    { id: "a23-1-root-height-s2-head-amount-live-w412-touch", ruling: H_HEAD_AMOUNT, cause: H_HEAD_AMOUNT_CAUSE, removalTrigger: "permanent", state: "live", width: 412, touch: true, scale: 2, part: "root", property: "height", v138: 370.796875, kit: 318.59375 },
    { id: "a23-1-root-height-s2-head-amount-stale-w412", ruling: H_HEAD_AMOUNT, cause: H_HEAD_AMOUNT_CAUSE, removalTrigger: "permanent", state: "stale", width: 412, touch: false, scale: 2, part: "root", property: "height", v138: 292.796875, kit: 239.78125 },
    { id: "a23-1-root-height-s2-head-amount-stale-w412-touch", ruling: H_HEAD_AMOUNT, cause: H_HEAD_AMOUNT_CAUSE, removalTrigger: "permanent", state: "stale", width: 412, touch: true, scale: 2, part: "root", property: "height", v138: 292.796875, kit: 240.59375 },
    { id: "a23-1-root-height-s2-head-amount-stale-w1024", ruling: H_HEAD_AMOUNT, cause: H_HEAD_AMOUNT_CAUSE, removalTrigger: "permanent", state: "stale", width: 1024, scale: 2, part: "root", property: "height", v138: 419.59375, kit: 282.125 },
    { id: "a23-1-root-height-s2-head-amount-stale-w1280", ruling: H_HEAD_AMOUNT, cause: H_HEAD_AMOUNT_CAUSE, removalTrigger: "permanent", state: "stale", width: 1280, scale: 2, part: "root", property: "height", v138: 419.59375, kit: 284.15625 },
    { id: "a23-1-root-height-s2-head-amount-stale-w1440", ruling: H_HEAD_AMOUNT, cause: H_HEAD_AMOUNT_CAUSE, removalTrigger: "permanent", state: "stale", width: 1440, scale: 2, part: "root", property: "height", v138: 419.59375, kit: 284.15625 },
    { id: "a23-1-root-height-s2-head-amount-pill-live-w412", ruling: H_HEAD_AMOUNT_PILL, cause: H_HEAD_AMOUNT_PILL_CAUSE, removalTrigger: "permanent", state: "live", width: 412, touch: false, scale: 2, part: "root", property: "height", v138: 396.796875, kit: 350.78125 },
    { id: "a23-1-root-height-s2-head-amount-pill-live-w1024", ruling: H_HEAD_AMOUNT_PILL, cause: H_HEAD_AMOUNT_PILL_CAUSE, removalTrigger: "permanent", state: "live", width: 1024, scale: 2, part: "root", property: "height", v138: 523.59375, kit: 393.125 },
    { id: "a23-1-root-height-s2-head-amount-pill-live-w1280", ruling: H_HEAD_AMOUNT_PILL, cause: H_HEAD_AMOUNT_PILL_CAUSE, removalTrigger: "permanent", state: "live", width: 1280, scale: 2, part: "root", property: "height", v138: 523.59375, kit: 395.15625 },
    { id: "a23-1-root-height-s2-head-amount-pill-live-w1440", ruling: H_HEAD_AMOUNT_PILL, cause: H_HEAD_AMOUNT_PILL_CAUSE, removalTrigger: "permanent", state: "live", width: 1440, scale: 2, part: "root", property: "height", v138: 523.59375, kit: 395.15625 },
    { id: "a23-1-root-height-s0p8-head-error-error-w412", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 412, touch: false, scale: 0.8, part: "root", property: "height", v138: 163.125, kit: 179.125 },
    { id: "a23-1-root-height-s0p8-head-error-error-w412-touch", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 412, touch: true, scale: 0.8, part: "root", property: "height", v138: 163.125, kit: 179.125 },
    { id: "a23-1-root-height-s1-head-error-error-w412", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 412, touch: false, scale: 1, part: "root", property: "height", v138: 175.390625, kit: 191.390625 },
    { id: "a23-1-root-height-s1-head-error-error-w412-touch", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 412, touch: true, scale: 1, part: "root", property: "height", v138: 175.390625, kit: 191.390625 },
    { id: "a23-1-root-height-s1-head-error-error-w1024", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 1024, scale: 1, part: "root", property: "height", v138: 171.390625, kit: 187.390625 },
    { id: "a23-1-root-height-s1-head-error-error-w1280", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 1280, scale: 1, part: "root", property: "height", v138: 171.390625, kit: 187.390625 },
    { id: "a23-1-root-height-s1-head-error-error-w1440", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 1440, scale: 1, part: "root", property: "height", v138: 171.390625, kit: 187.390625 },
    { id: "a23-1-root-height-s1p15-head-error-error-w412", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 412, touch: false, scale: 1.15, part: "root", property: "height", v138: 184.609375, kit: 200.609375 },
    { id: "a23-1-root-height-s1p15-head-error-error-w412-touch", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 412, touch: true, scale: 1.15, part: "root", property: "height", v138: 184.609375, kit: 200.609375 },
    { id: "a23-1-root-height-s1p15-head-error-error-w1024", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 1024, scale: 1.15, part: "root", property: "height", v138: 180.609375, kit: 196.609375 },
    { id: "a23-1-root-height-s1p15-head-error-error-w1280", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 1280, scale: 1.15, part: "root", property: "height", v138: 180.609375, kit: 196.609375 },
    { id: "a23-1-root-height-s1p15-head-error-error-w1440", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 1440, scale: 1.15, part: "root", property: "height", v138: 180.609375, kit: 196.609375 },
    { id: "a23-1-root-height-s1p3-head-error-error-w412", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 412, touch: false, scale: 1.3, part: "root", property: "height", v138: 193.828125, kit: 209.828125 },
    { id: "a23-1-root-height-s1p3-head-error-error-w412-touch", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 412, touch: true, scale: 1.3, part: "root", property: "height", v138: 193.828125, kit: 209.828125 },
    { id: "a23-1-root-height-s1p3-head-error-error-w1024", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 1024, scale: 1.3, part: "root", property: "height", v138: 213.234375, kit: 205.828125 },
    { id: "a23-1-root-height-s1p3-head-error-error-w1280", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 1280, scale: 1.3, part: "root", property: "height", v138: 189.828125, kit: 205.828125 },
    { id: "a23-1-root-height-s1p3-head-error-error-w1440", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 1440, scale: 1.3, part: "root", property: "height", v138: 189.828125, kit: 205.828125 },
    { id: "a23-1-root-height-s2-head-error-error-w412", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 412, touch: false, scale: 2, part: "root", property: "height", v138: 312.796875, kit: 288.796875 },
    { id: "a23-1-root-height-s2-head-error-error-w412-touch", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 412, touch: true, scale: 2, part: "root", property: "height", v138: 312.796875, kit: 288.796875 },
    { id: "a23-1-root-height-s2-head-error-error-w1024", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 1024, scale: 2, part: "root", property: "height", v138: 344.796875, kit: 284.796875 },
    { id: "a23-1-root-height-s2-head-error-error-w1280", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 1280, scale: 2, part: "root", property: "height", v138: 308.796875, kit: 284.796875 },
    { id: "a23-1-root-height-s2-head-error-error-w1440", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 1440, scale: 2, part: "root", property: "height", v138: 308.796875, kit: 284.796875 },
    { id: "a23-1-root-height-s0p8-min-empty-w1024", ruling: H_MIN, cause: H_MIN_CAUSE, removalTrigger: "permanent", state: "empty", width: 1024, scale: 0.8, part: "root", property: "height", v138: 180.515625, kit: 173.796875 },
    { id: "a23-1-root-height-s0p8-min-empty-w1280", ruling: H_MIN, cause: H_MIN_CAUSE, removalTrigger: "permanent", state: "empty", width: 1280, scale: 0.8, part: "root", property: "height", v138: 180.515625, kit: 173.796875 },
    { id: "a23-1-root-height-s0p8-min-empty-w1440", ruling: H_MIN, cause: H_MIN_CAUSE, removalTrigger: "permanent", state: "empty", width: 1440, scale: 0.8, part: "root", property: "height", v138: 180.515625, kit: 173.796875 },
    { id: "a23-1-root-height-s0p8-min-loading-w1024", ruling: H_MIN, cause: H_MIN_CAUSE, removalTrigger: "permanent", state: "loading", width: 1024, scale: 0.8, part: "root", property: "height", v138: 95.71875, kit: 89 },
    { id: "a23-1-root-height-s0p8-min-loading-w1280", ruling: H_MIN, cause: H_MIN_CAUSE, removalTrigger: "permanent", state: "loading", width: 1280, scale: 0.8, part: "root", property: "height", v138: 95.71875, kit: 89 },
    { id: "a23-1-root-height-s0p8-min-loading-w1440", ruling: H_MIN, cause: H_MIN_CAUSE, removalTrigger: "permanent", state: "loading", width: 1440, scale: 0.8, part: "root", property: "height", v138: 95.71875, kit: 89 },
    { id: "a23-1-root-height-s0p8-min-error-error-w1024", ruling: H_MIN_ERROR, cause: H_MIN_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 1024, scale: 0.8, part: "root", property: "height", v138: 159.125, kit: 176.40625 },
    { id: "a23-1-root-height-s0p8-min-error-error-w1280", ruling: H_MIN_ERROR, cause: H_MIN_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 1280, scale: 0.8, part: "root", property: "height", v138: 159.125, kit: 176.40625 },
    { id: "a23-1-root-height-s0p8-min-error-error-w1440", ruling: H_MIN_ERROR, cause: H_MIN_ERROR_CAUSE, removalTrigger: "permanent", state: "error", width: 1440, scale: 0.8, part: "root", property: "height", v138: 159.125, kit: 176.40625 },
    { id: "a23-1-title-height-s0p8", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", scale: 0.8, part: "title", property: "height", v138: 26.71875, kit: 18.71875 },
    { id: "a23-1-title-height-s1", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", scale: 1, part: "title", property: "height", v138: 31.390625, kit: 23.390625 },
    { id: "a23-1-title-height-s1p15", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", scale: 1.15, part: "title", property: "height", v138: 34.90625, kit: 26.90625 },
    { id: "a23-1-title-height-s1p3", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", scale: 1.3, part: "title", property: "height", v138: 38.421875, kit: 30.421875 },
    { id: "a23-1-title-height-s2-empty", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", state: "empty", scale: 2, part: "title", property: "height", v138: 54.796875, kit: 46.796875 },
    { id: "a23-1-title-height-s2-error", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", state: "error", scale: 2, part: "title", property: "height", v138: 54.796875, kit: 46.796875 },
    { id: "a23-1-title-height-s2-live-w412", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", state: "live", width: 412, touch: false, scale: 2, part: "title", property: "height", v138: 54.796875, kit: 46.796875 },
    { id: "a23-1-title-height-s2-live-w412-touch", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", state: "live", width: 412, touch: true, scale: 2, part: "title", property: "height", v138: 54.796875, kit: 46.796875 },
    { id: "a23-1-title-height-s2-live-w1024", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", state: "live", width: 1024, scale: 2, part: "title", property: "height", v138: 101.59375, kit: 93.59375 },
    { id: "a23-1-title-height-s2-live-w1280", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", state: "live", width: 1280, scale: 2, part: "title", property: "height", v138: 101.59375, kit: 93.59375 },
    { id: "a23-1-title-height-s2-live-w1440", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", state: "live", width: 1440, scale: 2, part: "title", property: "height", v138: 101.59375, kit: 93.59375 },
    { id: "a23-1-title-height-s2-loading", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", state: "loading", scale: 2, part: "title", property: "height", v138: 54.796875, kit: 46.796875 },
    { id: "a23-1-title-height-s2-stale-w412", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", state: "stale", width: 412, touch: false, scale: 2, part: "title", property: "height", v138: 54.796875, kit: 46.796875 },
    { id: "a23-1-title-height-s2-stale-w412-touch", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", state: "stale", width: 412, touch: true, scale: 2, part: "title", property: "height", v138: 54.796875, kit: 46.796875 },
    { id: "a23-1-title-height-s2-stale-w1024", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", state: "stale", width: 1024, scale: 2, part: "title", property: "height", v138: 101.59375, kit: 93.59375 },
    { id: "a23-1-title-height-s2-stale-w1280", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", state: "stale", width: 1280, scale: 2, part: "title", property: "height", v138: 101.59375, kit: 93.59375 },
    { id: "a23-1-title-height-s2-stale-w1440", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", state: "stale", width: 1440, scale: 2, part: "title", property: "height", v138: 101.59375, kit: 93.59375 },
    { id: "a23-1-title-padding-bottom-s0p8", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", scale: 0.8, part: "title", property: "padding-bottom", v138: "8px", kit: "0px" },
    { id: "a23-1-title-padding-bottom-s1", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", scale: 1, part: "title", property: "padding-bottom", v138: "8px", kit: "0px" },
    { id: "a23-1-title-padding-bottom-s1p15", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", scale: 1.15, part: "title", property: "padding-bottom", v138: "8px", kit: "0px" },
    { id: "a23-1-title-padding-bottom-s1p3", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", scale: 1.3, part: "title", property: "padding-bottom", v138: "8px", kit: "0px" },
    { id: "a23-1-title-padding-bottom-s2", ruling: TITLE, cause: TITLE_CAUSE, removalTrigger: "permanent", scale: 2, part: "title", property: "padding-bottom", v138: "8px", kit: "0px" },
    {
      id: "a23-1-live-h-eye-pixels", ruling: H_EYE, cause: H_EYE_CAUSE, removalTrigger: "permanent", state: "live",
      pixels: {
        "w1024-dpr1-s1.15": { v138Size: "370x193", kitSize: "370x190", v138Sha256: "58defd43121a3881674b9999929b60eaf7f653aee597394a9dfc2d11af98f27b", kitSha256: "ec87d64748d2e78fcc1f0de93f6ab66a33cea398f7a4c40e7324d6adf21b9c59", changed: 11519 }, // maxChannelDelta: 255
        "w1024-dpr2-s1.15": { v138Size: "740x386", kitSize: "740x380", v138Sha256: "2737283d31d748b357872823171c64d5b100646b9257a2bbd8e616d88cd98a7b", kitSha256: "635ef0536d7e2009e82065588bbd7f9877677b3763f7dc3db28b3cedc77654d4", changed: 39104 }, // maxChannelDelta: 255
        "w1280-dpr1-s1.15": { v138Size: "380x193", kitSize: "380x190", v138Sha256: "c1e25463ee2321739030059f9448cc07c0b1882f8780ba27eb32b51e249373b9", kitSha256: "5583223b3c83685a9b388ca3419c177bdd4cc8037055e2102efafb9ed04a70a9", changed: 11588 }, // maxChannelDelta: 255
        "w1280-dpr2-s1.15": { v138Size: "760x386", kitSize: "760x380", v138Sha256: "c999ba17de9feed6afdf93eae845ae71edbbd2244f92065c59ebfa9015024ac2", kitSha256: "24b737a45f4e21d3963abaa203ab95c3997bfbd177035a80f4afdf5f6fb0defe", changed: 39353 }, // maxChannelDelta: 255
        "w1440-dpr1-s1.15": { v138Size: "380x193", kitSize: "380x190", v138Sha256: "2323d27ac07094aabeaa766f8b82d9ab1aea7e4f0e6f8319353a3f7098b9f1e7", kitSha256: "d6fb2d28e76659ce1c0f84e7a72fd94d73060a197b4e86e188aecc37363db34b", changed: 11588 }, // maxChannelDelta: 255
        "w1440-dpr2-s1.15": { v138Size: "760x386", kitSize: "760x380", v138Sha256: "ff4d8f64b6e8949ed6b3dd48eb77d1e57386f26a0151e98940efcefa0839f541", kitSha256: "218a5b619b628f969780348983ef7d94a01675e452f3ec58bd780ab98ce0596d", changed: 39351 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-live-h-eye-line-pixels", ruling: H_EYE_LINE, cause: H_EYE_LINE_CAUSE, removalTrigger: "permanent", state: "live",
      pixels: {
        "w1024-dpr1.25-s1.15": { v138Size: "463x241", kitSize: "463x238", v138Sha256: "94f815dd553f9f1054bec7ea587848ac4ba1c1cd3e7aef8ba789b05d8630166e", kitSha256: "16ec7851daaef37a0d726d4fad9677bd21da4af76806f20da43d0b8923846dd4", changed: 18687 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s1.15": { v138Size: "555x290", kitSize: "555x285", v138Sha256: "38253cecee9d2233fcc632c1fc5b602adb8fdc066995467747246c663977aad6", kitSha256: "0b0ffffc87689d73ac593940ff1f142cea23543107748a1d899475f7197781c4", changed: 25799 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s1.15": { v138Size: "475x241", kitSize: "475x238", v138Sha256: "a795e0a94d320b3c481b17a7c92de67fe763f33de367bdb137ce0c511b7664e2", kitSha256: "41690eef5fe0f375de3732fc0e820b46302b6fbcddf45dadde974a71cbb2966b", changed: 18818 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s1.15": { v138Size: "570x290", kitSize: "570x285", v138Sha256: "c2068a5c03d3e220bb53f0d729f96280f3fe11333835b18ecac1272ef1c478f2", kitSha256: "1771f7eb9db41b6691f9aa7eee5304e2dd3d3d13c5ef6b906dcb491a1ba3e866", changed: 25994 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s1.15": { v138Size: "475x241", kitSize: "475x238", v138Sha256: "6a0f2c5d7a04689a9b2a6b370797bdcd578f465ccfdfbf41bfd2c259fb99428a", kitSha256: "844ed9713c362f8b5e3531ceb542bb2d5b41d6ff71ed339b3456cf7b01011b5c", changed: 18818 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s1.15": { v138Size: "570x290", kitSize: "570x285", v138Sha256: "a7e706ccf1be233d7d1d45db23e78d3f0e6f7d0cde8def00268eb81df9277dbe", kitSha256: "19df79009223e6d3ea96d1328e58aaa5f0b6a9fcce49fc551178f66ee6fbe7ba", changed: 25994 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-empty-h-head-pixels", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "empty",
      pixels: {
        "w1024-dpr1-s1": { v138Size: "370x206", kitSize: "370x198", v138Sha256: "73491632acce81a733ce3577542e694c2f96dce3fac269d3c090356ea30075e9", kitSha256: "18ecc9c5a29b2df49b194b4520067e2dd2d2f7e1a83dafbe288dacc79cb3323e", changed: 7194 }, // maxChannelDelta: 255
        "w1024-dpr1-s1.15": { v138Size: "370x219", kitSize: "370x211", v138Sha256: "fb75bb65b579b9d9eefaca45fe69f79a8782c2e1d6182dc461ff8a0a54c55f02", kitSha256: "31183f273dd1a1c825f97bf1126464373028323b6ea396885bdd6489c7fdb21e", changed: 7842 }, // maxChannelDelta: 255
        "w1024-dpr1-s1.3": { v138Size: "370x233", kitSize: "370x225", v138Sha256: "78f8eef90bfef926c5df043511bfa2e841388343082854a7be434893b6f8840a", kitSha256: "d6eddb07c7e9e76ea60e26b8b3612ef0ed00f580c9ceaa829dcacf60b31c6289", changed: 8430 }, // maxChannelDelta: 255
        "w1024-dpr1-s2": { v138Size: "370x295", kitSize: "370x287", v138Sha256: "08a1d42ca3ee951a4b99badf1c32288cb916844a0985c7a2bf0be543f2c442f0", kitSha256: "efde2d9e8c0eb0f4f7cd92ba2a4ef1b64752d649473139295aa8f39aec69bbba", changed: 11314 }, // maxChannelDelta: 255
        "w1024-dpr2-s1": { v138Size: "740x412", kitSize: "740x396", v138Sha256: "9cef3dcd2638c9ce657ea7834c90485567a74b8943601f8999ea84cbaedb43f1", kitSha256: "221d8d1f1acc16351dbeb6529655c3d839baf14433878948605ec251179577a1", changed: 25067 }, // maxChannelDelta: 255
        "w1024-dpr2-s1.15": { v138Size: "740x438", kitSize: "740x422", v138Sha256: "8627d495448a60280d39506a468ac44457e825c5093f0c2f7cad771f06c037b2", kitSha256: "b749e43765acc2016735b32c0c6dceed7049c11646248f47dd42df8fef7c8494", changed: 27332 }, // maxChannelDelta: 255
        "w1024-dpr2-s1.3": { v138Size: "740x466", kitSize: "740x450", v138Sha256: "738d5c376119206ecdda838b8511258d77281160f5b9bd46e2946e927c980987", kitSha256: "3ea7da651cee24e96badbc5674bf8c993f21e0d6364ca10ee60ff53aae14aaa3", changed: 29509 }, // maxChannelDelta: 255
        "w1024-dpr2-s2": { v138Size: "740x590", kitSize: "740x574", v138Sha256: "e41888adc4d064f9834924c89b35d74de8fdf14758b958283cdc1ab0bf03089a", kitSha256: "73bd1931625168a5f3d2f35f83b49c10b402f0a698c0ee34ea777591687fcd2f", changed: 40298 }, // maxChannelDelta: 255
        "w1280-dpr1-s1": { v138Size: "380x206", kitSize: "380x198", v138Sha256: "a4c80a921d80b7a72084072593c3cbc801577a8ec2eb937d71c5689f609274e9", kitSha256: "d643da7a327c456ec8006b06d61ea4c91900efc0eeb4905a0cf3b759c3766044", changed: 7304 }, // maxChannelDelta: 255
        "w1280-dpr1-s1.15": { v138Size: "380x219", kitSize: "380x211", v138Sha256: "3a1d49a4014c0218eef7bbff2b9fe8b7a25794abdec3889e71b42e93c53b9c73", kitSha256: "61678ed9cfbabe96a90ec2af92b04022ed47c5bbfe18932bdfcf92c272e345ab", changed: 7952 }, // maxChannelDelta: 255
        "w1280-dpr1-s1.3": { v138Size: "380x233", kitSize: "380x225", v138Sha256: "fd0ef989ef9c057b15176693e9c3f2d0dcc866d97d931e65888f6dc2ed7d0d8e", kitSha256: "d101ea782987244071d5ce2904d604b714e1b3babb9373eed7020e370f3a5a32", changed: 8540 }, // maxChannelDelta: 255
        "w1280-dpr1-s2": { v138Size: "380x295", kitSize: "380x287", v138Sha256: "fd6b5991674524f5302b82fa32d5a0c150ebe39aba23af480dc810334aaab2d9", kitSha256: "3c515096f631187f58de93a05466f22a46ebce96c0e6182c71c689394d923360", changed: 11424 }, // maxChannelDelta: 255
        "w1280-dpr2-s1": { v138Size: "760x412", kitSize: "760x396", v138Sha256: "82601beb42d17ff268110f3134039e84786df815e7dee8c6ffee774c26e65a2f", kitSha256: "6eb38c6ab30457012ea7212451b2d57221875d8b4f59eb7b513146a584550aaa", changed: 25467 }, // maxChannelDelta: 255
        "w1280-dpr2-s1.15": { v138Size: "760x438", kitSize: "760x422", v138Sha256: "7fbd010f5e09f516dd299c3c10c1bfe59adcc71afee2ce6b0db2835fc5819cea", kitSha256: "01ab9ea27b7914b88e3969526056bc60ede7ef424d118a559b462bffcc387ef7", changed: 27732 }, // maxChannelDelta: 255
        "w1280-dpr2-s1.3": { v138Size: "760x466", kitSize: "760x450", v138Sha256: "c73b5ff910305575de120f06413967418820072fd0aaf805566e4c261494ce90", kitSha256: "7766310927eb868d1b817132c1c5025af2bd95857e2584e9c64e83402a7a4ed5", changed: 29909 }, // maxChannelDelta: 255
        "w1280-dpr2-s2": { v138Size: "760x590", kitSize: "760x574", v138Sha256: "34d125d5d3a0b323ca17aa9ca56298634ec810d81166350a7ecf22e6ffde6881", kitSha256: "9533bd82dc7d2f697d034deef3639dd5e94ada4045534de1c5f458aea7307007", changed: 40698 }, // maxChannelDelta: 255
        "w1440-dpr1-s1": { v138Size: "380x206", kitSize: "380x198", v138Sha256: "a4c80a921d80b7a72084072593c3cbc801577a8ec2eb937d71c5689f609274e9", kitSha256: "d643da7a327c456ec8006b06d61ea4c91900efc0eeb4905a0cf3b759c3766044", changed: 7304 }, // maxChannelDelta: 255
        "w1440-dpr1-s1.15": { v138Size: "380x219", kitSize: "380x211", v138Sha256: "3a1d49a4014c0218eef7bbff2b9fe8b7a25794abdec3889e71b42e93c53b9c73", kitSha256: "61678ed9cfbabe96a90ec2af92b04022ed47c5bbfe18932bdfcf92c272e345ab", changed: 7952 }, // maxChannelDelta: 255
        "w1440-dpr1-s1.3": { v138Size: "380x233", kitSize: "380x225", v138Sha256: "fd0ef989ef9c057b15176693e9c3f2d0dcc866d97d931e65888f6dc2ed7d0d8e", kitSha256: "d101ea782987244071d5ce2904d604b714e1b3babb9373eed7020e370f3a5a32", changed: 8540 }, // maxChannelDelta: 255
        "w1440-dpr1-s2": { v138Size: "380x295", kitSize: "380x287", v138Sha256: "fd6b5991674524f5302b82fa32d5a0c150ebe39aba23af480dc810334aaab2d9", kitSha256: "3c515096f631187f58de93a05466f22a46ebce96c0e6182c71c689394d923360", changed: 11424 }, // maxChannelDelta: 255
        "w1440-dpr2-s1": { v138Size: "760x412", kitSize: "760x396", v138Sha256: "82601beb42d17ff268110f3134039e84786df815e7dee8c6ffee774c26e65a2f", kitSha256: "6eb38c6ab30457012ea7212451b2d57221875d8b4f59eb7b513146a584550aaa", changed: 25467 }, // maxChannelDelta: 255
        "w1440-dpr2-s1.15": { v138Size: "760x438", kitSize: "760x422", v138Sha256: "7fbd010f5e09f516dd299c3c10c1bfe59adcc71afee2ce6b0db2835fc5819cea", kitSha256: "01ab9ea27b7914b88e3969526056bc60ede7ef424d118a559b462bffcc387ef7", changed: 27732 }, // maxChannelDelta: 255
        "w1440-dpr2-s1.3": { v138Size: "760x466", kitSize: "760x450", v138Sha256: "c73b5ff910305575de120f06413967418820072fd0aaf805566e4c261494ce90", kitSha256: "7766310927eb868d1b817132c1c5025af2bd95857e2584e9c64e83402a7a4ed5", changed: 29909 }, // maxChannelDelta: 255
        "w1440-dpr2-s2": { v138Size: "760x590", kitSize: "760x574", v138Sha256: "34d125d5d3a0b323ca17aa9ca56298634ec810d81166350a7ecf22e6ffde6881", kitSha256: "9533bd82dc7d2f697d034deef3639dd5e94ada4045534de1c5f458aea7307007", changed: 40698 }, // maxChannelDelta: 255
        "w412-dpr1-s0.8": { v138Size: "392x192", kitSize: "392x184", v138Sha256: "d35c8fb2c3e7c4254333ca1b3594c2902fa7445f9d760449a348635a3fc8fe60", kitSha256: "972c0605de086428777eec748f4bac593589e7bdf93f0367910841ba83bc3a93", changed: 6779 }, // maxChannelDelta: 255
        "w412-dpr1-s1": { v138Size: "392x210", kitSize: "392x202", v138Sha256: "80b519e26513753c16e218af9ff0d79bcdb71fd32d4e96e5f8bfebb013c8ff2e", kitSha256: "f7ce46f627b3289354ca89aa39e6818e1b8f507977e1d918902afd022bf3dc37", changed: 7436 }, // maxChannelDelta: 255
        "w412-dpr1-s1.15": { v138Size: "392x223", kitSize: "392x215", v138Sha256: "43b2a33b7fee827958f1c3daececa6d511133053d6a567db614b099a244a8dd2", kitSha256: "114c05d4675e7f48de46629acc012a3e92996b488c5436fe990845d7f30add8f", changed: 8084 }, // maxChannelDelta: 255
        "w412-dpr1-s1.3": { v138Size: "392x237", kitSize: "392x229", v138Sha256: "8bd3c49c8ea73cfdbec1e5949c4d7484c378f8484ee46812f44a998e92dc8f9f", kitSha256: "59eb4328e73af666fffcb033c22c6a50a75e4b6b070c745efc682bbc44720cf9", changed: 8672 }, // maxChannelDelta: 255
        "w412-dpr1-s2": { v138Size: "392x299", kitSize: "392x291", v138Sha256: "3acc3ffb9b37b1f29087c6f75b246eca68910522f4db251b36ff53a96684e34a", kitSha256: "9b59bad08037d3db346cad1da066d96fcf93c68348312646128bbb271c6d8769", changed: 11556 }, // maxChannelDelta: 255
        "w412-dpr2-s0.8": { v138Size: "784x384", kitSize: "784x368", v138Sha256: "5efa7d69b411814f1cb7cfa3546ea0b4e31442ea346981dad022b6de34dffb4d", kitSha256: "6dd7700646163b9203398d13927525ac15b35ca87ec0b98706840f3110c5deb1", changed: 23551 }, // maxChannelDelta: 255
        "w412-dpr2-s1": { v138Size: "784x420", kitSize: "784x404", v138Sha256: "45d5c8043764f05badbeb473761750dc66953f930b9c7f1da13b4be9c2271d6b", kitSha256: "4566fa765c5aeb2d2d6e3f1f8175f241bafd8509e4f0d82c9a5ddb0523a47ce9", changed: 25947 }, // maxChannelDelta: 255
        "w412-dpr2-s1.15": { v138Size: "784x446", kitSize: "784x430", v138Sha256: "3eeed99e5b6df8b2db7741bf13c44c93e0b382889f61947ed1d03df3846f4be6", kitSha256: "4ae852b72b7f969880ea9d65df138cbd6c10d4915e948d9d09eccdb507b084c6", changed: 28216 }, // maxChannelDelta: 255
        "w412-dpr2-s1.3": { v138Size: "784x474", kitSize: "784x458", v138Sha256: "4aa17519023fbce5d51cb453b64ac6adf7750a35dc176727f6a8d50b6d794203", kitSha256: "cabe6a467fa36b5dbc474840142a1159364719b9ad95745d5e7f03a3575850c6", changed: 30389 }, // maxChannelDelta: 255
        "w412-dpr2-s2": { v138Size: "784x598", kitSize: "784x582", v138Sha256: "994b031a7419c5c706602372ea2e4a4c2d536cbc66d5cf0c03497a00817b3e77", kitSha256: "be8451866864f5ec497bfbc9a28f1c909235b581822ce466d47ccacc0a7c1b26", changed: 41178 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s0.8": { v138Size: "396x192", kitSize: "396x184", v138Sha256: "faa89de7813f8b6e5fb80c27c65a48596e12efa25777f58ba476092ee9f36894", kitSha256: "d9f7f4e76ea93daa831d27c4f7def1f975bd32697b2e1b8851f0af27c66c2d26", changed: 6823 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s1": { v138Size: "396x210", kitSize: "396x202", v138Sha256: "b2a1d9e90b86ad15d1f059e83a69bef66b84337dd3b169515e73e733c0e37f3d", kitSha256: "b6fe0d47f3037506c0bd578ff57933eb1abb0b05ec7efe3b23a1bb577738bc60", changed: 7480 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s1.15": { v138Size: "396x223", kitSize: "396x215", v138Sha256: "0b382bb7059a8217dae5a327bd6a9693624adfe02601dd2914c9cc7b0c225b2b", kitSha256: "0106bc2c4289b6b6e2f83a8b72628ee79394e5c1d5cb5efc6847dabcd9edf74b", changed: 8128 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s1.3": { v138Size: "396x237", kitSize: "396x229", v138Sha256: "73880f93c2a33b83a2214f1c993456a36b012efd9657f00d592a6b483aea265f", kitSha256: "1592eaf68c43c3fbc2c27cfa1c9fbbf307a69523c70c1ed834508d4b9c46ada4", changed: 8716 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s2": { v138Size: "396x299", kitSize: "396x291", v138Sha256: "71c67f534847a3a0d45e3a4121114b2f30868292ad74b5819ccbbcd9c9013043", kitSha256: "894a9f686694a46d4a8dcbfa0294d451a6150995a3efa43d4c7b8653da287d4e", changed: 11600 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s0.8": { v138Size: "792x384", kitSize: "792x368", v138Sha256: "2a0df6e483ae091414c9f9a6954a51d4eef5f159df64a74e78bd3dec5a5f1288", kitSha256: "65da41a482213de9e9a4948feb5347d5c79b3bb5bf946e2ca48e7d5a00bd013d", changed: 23711 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s1": { v138Size: "792x420", kitSize: "792x404", v138Sha256: "c2b3ca4be9c56bc4fe7e7ec6d2724637bf3210ae533422e3f3dc32e9efe31d9f", kitSha256: "4a0f9dfddaa2a1d70a6367a36c083d36a6aca34e6bcea99bb9cf5d3af8216dd6", changed: 26107 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s1.15": { v138Size: "792x446", kitSize: "792x430", v138Sha256: "725fc40b16920e5bc0471f47e71fcb63323b900cbdf1d40f49ecc53703fa1428", kitSha256: "a20edc69afaa8ce616ca87965a4919caaaa7e9c99ef5e836bd4a3be10d62d72f", changed: 28376 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s1.3": { v138Size: "792x474", kitSize: "792x458", v138Sha256: "2df30e2693f8a70037125137d61eb272920c8bb050993d70b7f70651eff20f45", kitSha256: "859918f0b6541d915d56f0bdf9e797c980d03bd910b0dbc8067f4966dc54276c", changed: 30545 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s2": { v138Size: "792x598", kitSize: "792x582", v138Sha256: "f13a5b925f4b29396fb6f44ca1470403ccf1338e27b37560a5d962ee82ebddba", kitSha256: "cce33fdd565754eb0fa739cdf7e8e456c1f3b738c8b43d822f41beda780e0e03", changed: 41338 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-live-h-head-pixels", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "live",
      pixels: {
        "w1024-dpr1-s1.3": { v138Size: "370x241", kitSize: "370x233", v138Sha256: "29d30e09a91cfae4aefad92f3b40776cb534541111533b948c1e8c928748e6f3", kitSha256: "a1901d566e4f99dde39959d177e6c59cf29a08ac5bcba589b57bdbf8573eb91a", changed: 16361 }, // maxChannelDelta: 255
        "w1024-dpr2-s1.3": { v138Size: "740x482", kitSize: "740x466", v138Sha256: "2abff7328e23a083307800dd17b77bfc4274c386388f7cca5171892982748a76", kitSha256: "07a5a4cd30abd53f82f6ea639447e2dd4642db008fdc5f6ab3e6cffb3a8b0085", changed: 59483 }, // maxChannelDelta: 255
        "w1280-dpr1-s1.3": { v138Size: "380x241", kitSize: "380x233", v138Sha256: "845d886a4aa20ee09771cbefb20c6bc22b3cc248aef038aae48b2d8ecfeaebf5", kitSha256: "84f9eed890141ed4113a2bcfc4ad490a3f4dd4587174d12d3ef62f862b39f9c3", changed: 16472 }, // maxChannelDelta: 255
        "w1280-dpr2-s1.3": { v138Size: "760x482", kitSize: "760x466", v138Sha256: "1b622c1642510f1f52b93a000e449c7a3403968d3dcae74533e15698ae47a63e", kitSha256: "f3d6c11d773df3e9407eaa8b4c9b94177aee72c442a801788b12beb5e7b6ca48", changed: 59874 }, // maxChannelDelta: 255
        "w1440-dpr1-s1.3": { v138Size: "380x241", kitSize: "380x233", v138Sha256: "015f613a45bf29be06c40ef0667d002d1034b30183095db5705216d08acf3771", kitSha256: "d334112e9fd903ffbcea77d9c0176bb80b9e7e2ff5c602dfc76123b44d977845", changed: 16472 }, // maxChannelDelta: 255
        "w1440-dpr2-s1.3": { v138Size: "760x482", kitSize: "760x466", v138Sha256: "cf8e0275482a2630d77d497862fe034412f8524810967d3700a0b236bbe63afd", kitSha256: "7e78fc00b2b11292fc2fa89e5322bb594e99975527bc89cba9d16d3bdd3abcc4", changed: 59867 }, // maxChannelDelta: 255
        "w412-dpr1-s0.8": { v138Size: "392x201", kitSize: "392x193", v138Sha256: "abd1d39328bf9e82c16b9cc8cd67b4a4fb8fda7d90401b54aab77c60b0d55921", kitSha256: "83bf1588e9b9bc3c0c78ca47fd5d9edd42c5ca995fec720c6cd0d1c196cce171", changed: 11725 }, // maxChannelDelta: 255
        "w412-dpr1-s1": { v138Size: "392x217", kitSize: "392x209", v138Sha256: "95a3473f0d245967a8e76ce9c128f33ab4b8fe504de0b6680d99d08755f4bd10", kitSha256: "93a183bef280e00282c5a42175bd2e2245116d491c65d0d106f013b88891456a", changed: 13461 }, // maxChannelDelta: 255
        "w412-dpr1-s1.15": { v138Size: "392x229", kitSize: "392x221", v138Sha256: "5c528752e136b773abdc30a6b93893a5c2f36606995fe4641b79de7ff58b0a49", kitSha256: "bc21261a89975bb207d5560e80dfe59c9befb39a547aa9ed99ba3f53468cc10c", changed: 15100 }, // maxChannelDelta: 255
        "w412-dpr1-s1.3": { v138Size: "392x241", kitSize: "392x233", v138Sha256: "618b05eb9052da34bd2e265107771948287f49d24d12307f8c040cd67a738190", kitSha256: "0f92cf083981bba04f48ee0c89b696c2030b1ef365b0afc6a75d20961dd22fa5", changed: 16605 }, // maxChannelDelta: 255
        "w412-dpr2-s0.8": { v138Size: "784x402", kitSize: "784x386", v138Sha256: "02a55d363467b59387f608ff554bc181c66593ddd20be511188a21fe6f5a5e08", kitSha256: "01b0c83ddc84e09ed764aa1b372ffb10105a86c33401627ed115bfcdc0d6af71", changed: 42212 }, // maxChannelDelta: 255
        "w412-dpr2-s1": { v138Size: "784x434", kitSize: "784x418", v138Sha256: "29b7bc9f18957bebed82b991222792962fbc00c0760c13ad001cca92a3c58932", kitSha256: "cf7cc9e43a95a190f08d6f12100dbd998f7a317686d26d60c46ab5aacd34ea8c", changed: 48669 }, // maxChannelDelta: 255
        "w412-dpr2-s1.15": { v138Size: "784x458", kitSize: "784x442", v138Sha256: "0a9f837d6b69bdb4ab6616b34d8d5b34a8743d40e2c01e5699b75daea5ba3be7", kitSha256: "a6f072ed724bd1fa61ac70c6cd46707be311a1ad888ce9a603fa3c836f5d3795", changed: 54024 }, // maxChannelDelta: 255
        "w412-dpr2-s1.3": { v138Size: "784x482", kitSize: "784x466", v138Sha256: "7e9f29fd0d85962a6273d5eafa3fc30bf11cc570f0e350eb36e0c7d3aba22f05", kitSha256: "a69126a3e013da3bd2e985405a1c48c3d3d7a637da8612b6c67f3307a20d86b3", changed: 60378 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s0.8": { v138Size: "396x201", kitSize: "396x193", v138Sha256: "6ebd913709bdacce35ee3bfe6278377eea145ee7ee277b9661ac509369b29f99", kitSha256: "163e834d411b4bc512686c6afbfe2deb556f5f5097fd7daf484af60a5467f7e5", changed: 11772 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s1": { v138Size: "396x217", kitSize: "396x209", v138Sha256: "10d742ddc78b7638d5f5075521f9654e67c0263defb1bb2d46e78398ffb0ecc3", kitSha256: "ed59bee32209b2bbe8ce3fd4246568799ea11788e8c8456230f4d1a361630b1c", changed: 13505 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s1.15": { v138Size: "396x229", kitSize: "396x221", v138Sha256: "0f02c38801e4b5529aaf637529a2cd4d84ba8211e111dbf393a9935338566c55", kitSha256: "01d730ab1fe3f6cc25110ac3107db6f59497e6e8864f204a5350c8bfd24d23e9", changed: 15143 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s1.3": { v138Size: "396x241", kitSize: "396x233", v138Sha256: "82e858537352c93828f7599ebb4f725721e4c3fe67193cd50d80cc3c9df40a47", kitSha256: "930b54e197ed3e7e5db9ecd0eb79dc1a82741a0c55f3fe70d998151b60dd0ccf", changed: 16645 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s0.8": { v138Size: "792x402", kitSize: "792x386", v138Sha256: "5fb6c8202d4b2b5a125d2db6673ff7818d3a2bb6a3e0123ea76cdd7188c9a260", kitSha256: "2e1b1d29e90bd426d2212faa9398b2e3a3dfafe34b69e970a8d5918516ebf947", changed: 42372 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s1": { v138Size: "792x434", kitSize: "792x418", v138Sha256: "14b457c24957fbe3fe5d2236ba75a3a55a723e34f6fe85e467d748c2b9f97ae0", kitSha256: "5ea7dd88db270178d83544f05515c54507169799645ee15f88fd2461db4427b3", changed: 48833 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s1.15": { v138Size: "792x458", kitSize: "792x442", v138Sha256: "422450fc5c213e4e5bc878a4baba982a332d3427b0bef49b762b86f5f67df057", kitSha256: "ed78d547637e7e04f5102f45f1fc9820c4fd01a640bc013c6feb2ed861e930c9", changed: 54184 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s1.3": { v138Size: "792x482", kitSize: "792x466", v138Sha256: "ae4de14a71030512b26b45df7f9fa58211f248eb8f4b891601adc37c6806c4c3", kitSha256: "fdaa84d8dc482acc9d6651ed2153552f6380562fc97736a7af18ce086eb34c3b", changed: 60506 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-loading-h-head-pixels", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "loading",
      pixels: {
        "w1024-dpr1-s1": { v138Size: "370x108", kitSize: "370x100", v138Sha256: "b0351ea235bd9826269e5201a0dfe9d810ff82cc4d78d2c26953531c507bb2ce", kitSha256: "03687ec2b0c32d20b9d403befe1d0fb87edc2f80f36399f8ddfe29cdd00d4399", changed: 13444 }, // maxChannelDelta: 255
        "w1024-dpr1-s1.15": { v138Size: "370x111", kitSize: "370x103", v138Sha256: "0e3f66e028e5b6c29d3cf43e401710d130b04c1c6c9b11e3e4063808f79b11e8", kitSha256: "1d03797f33166e27e163468b09db59c6ce8630d0f36567dcf0a73c36063285b1", changed: 13442 }, // maxChannelDelta: 255
        "w1024-dpr1-s1.3": { v138Size: "370x115", kitSize: "370x107", v138Sha256: "8c655bc72d4b5a6d356597909231332a365cad1a9e64ef6425cc220842c40b6f", kitSha256: "6068e6a3a453ab97478e1682dd8e3c7984c237efb28e69765703a8f44d2b776e", changed: 13444 }, // maxChannelDelta: 255
        "w1024-dpr1-s2": { v138Size: "370x131", kitSize: "370x123", v138Sha256: "9f8e4c49b71c375a84da79f215b1ea78b5e908d67748036eecaccd7a38d41a91", kitSha256: "d6a6ff23f401622ec2d94a55e1c6d8a2a80203c277f5193089f85cd2ac1bfb4d", changed: 13442 }, // maxChannelDelta: 255
        "w1024-dpr2-s1": { v138Size: "740x216", kitSize: "740x200", v138Sha256: "111711f05dd0257b439ebfed9c3d101594b8111c82979679ded1fe808858bdb8", kitSha256: "9356d6d4b0adebdf57b18ff9060d027faa478f0cad256e7a3f052712ef075d0e", changed: 52338 }, // maxChannelDelta: 255
        "w1024-dpr2-s1.15": { v138Size: "740x222", kitSize: "740x206", v138Sha256: "5369097dffc6a50ad3347523959f4b33db65df435bbaee7be00b37ff4547e6ff", kitSha256: "fe866d11b0dbc7533b0766082ab5c0754e5014aac50cddd0cf8a82c14e1d0d2a", changed: 52334 }, // maxChannelDelta: 255
        "w1024-dpr2-s1.3": { v138Size: "740x230", kitSize: "740x214", v138Sha256: "82e8c6844fc25b5911da23bf9024b707fc21e214eb52850391785a86bd851c09", kitSha256: "65d12a685dc4e278a3045c7ece231397ffc14e9f88bb461ab220d24502085dd2", changed: 52342 }, // maxChannelDelta: 255
        "w1024-dpr2-s2": { v138Size: "740x262", kitSize: "740x246", v138Sha256: "ad305f876e8f0b80ad3026bae35ec9a4d9e72906789b56e309f3944b318f9530", kitSha256: "ae5f4d2629cf2629d249cff47561024211b1f232773c3cee8fba90fc8362b141", changed: 52338 }, // maxChannelDelta: 255
        "w1280-dpr1-s1": { v138Size: "380x108", kitSize: "380x100", v138Sha256: "202b69557c2c2b5d7dbbea26f8da7ae1a4a7831f57dc6541500da90062411385", kitSha256: "73235a801f101657a2f616482109afcb63aa0debaf590c7f46ee811e17e0f4b6", changed: 13840 }, // maxChannelDelta: 255
        "w1280-dpr1-s1.15": { v138Size: "380x111", kitSize: "380x103", v138Sha256: "6d1de1f1d1c67e0d08ff294b321b4b4dd8851fc550ece805d01cf06817df4ae3", kitSha256: "88d169b2010edfc1416433b15f416ce55669c7f19362b24537ed9e50d3868a5b", changed: 13838 }, // maxChannelDelta: 255
        "w1280-dpr1-s1.3": { v138Size: "380x115", kitSize: "380x107", v138Sha256: "688e99c7583120f22bdb307a15de140a67f34b9b7c2e49a9acc112e8597c7dcf", kitSha256: "6cf7b1ff70cdc2721b0afe511911883bd9429dfcd693bb3e9856a2bca773d059", changed: 13840 }, // maxChannelDelta: 255
        "w1280-dpr1-s2": { v138Size: "380x131", kitSize: "380x123", v138Sha256: "76cc56e56bbbfce377d86f23fa0b9dea9c2f383b1ad844618310cc7b842204fb", kitSha256: "9abff7cacc951e8e633af2ca28b90a0289602a6792df3b40d47684cd4be591bf", changed: 13838 }, // maxChannelDelta: 255
        "w1280-dpr2-s1": { v138Size: "760x216", kitSize: "760x200", v138Sha256: "2baf0173d8ea66fba0df33a682d2a09a2a73dcc7eeb1e4e2d0573b61fa6cf2f5", kitSha256: "50dc172391b4629f92f1c7791dedd4ee2c907f7f580c03749c8d3a948d00667b", changed: 53882 }, // maxChannelDelta: 255
        "w1280-dpr2-s1.15": { v138Size: "760x222", kitSize: "760x206", v138Sha256: "ba7a71070c2b59824b98c9e2332051c72b30742c90721e5c38d164417ef2c1a5", kitSha256: "1e1322e26d5db01e24a982d06680eea7df38218fedb09ea4a4a658b27dfdcb60", changed: 53878 }, // maxChannelDelta: 255
        "w1280-dpr2-s1.3": { v138Size: "760x230", kitSize: "760x214", v138Sha256: "3c77ce963251e6a7ef0ff2e4ea6e9884d26a2872bfd9b38b3ddc3933bad22585", kitSha256: "ee1ab66f5dc86a05fead2e52afc1056685c152176609557c8f2f4ce5a385656e", changed: 53886 }, // maxChannelDelta: 255
        "w1280-dpr2-s2": { v138Size: "760x262", kitSize: "760x246", v138Sha256: "9e7d8469532e76949867b3da3143c39a92f7615cd74787c46cadc8dbff8dd29e", kitSha256: "06535ddb2246c7c8a8da260e463a884eb213ead9b09cc3e6e85d08aabd84ff07", changed: 53881 }, // maxChannelDelta: 255
        "w1440-dpr1-s1": { v138Size: "380x108", kitSize: "380x100", v138Sha256: "202b69557c2c2b5d7dbbea26f8da7ae1a4a7831f57dc6541500da90062411385", kitSha256: "73235a801f101657a2f616482109afcb63aa0debaf590c7f46ee811e17e0f4b6", changed: 13840 }, // maxChannelDelta: 255
        "w1440-dpr1-s1.15": { v138Size: "380x111", kitSize: "380x103", v138Sha256: "6d1de1f1d1c67e0d08ff294b321b4b4dd8851fc550ece805d01cf06817df4ae3", kitSha256: "88d169b2010edfc1416433b15f416ce55669c7f19362b24537ed9e50d3868a5b", changed: 13838 }, // maxChannelDelta: 255
        "w1440-dpr1-s1.3": { v138Size: "380x115", kitSize: "380x107", v138Sha256: "688e99c7583120f22bdb307a15de140a67f34b9b7c2e49a9acc112e8597c7dcf", kitSha256: "6cf7b1ff70cdc2721b0afe511911883bd9429dfcd693bb3e9856a2bca773d059", changed: 13840 }, // maxChannelDelta: 255
        "w1440-dpr1-s2": { v138Size: "380x131", kitSize: "380x123", v138Sha256: "76cc56e56bbbfce377d86f23fa0b9dea9c2f383b1ad844618310cc7b842204fb", kitSha256: "9abff7cacc951e8e633af2ca28b90a0289602a6792df3b40d47684cd4be591bf", changed: 13838 }, // maxChannelDelta: 255
        "w1440-dpr2-s1": { v138Size: "760x216", kitSize: "760x200", v138Sha256: "4250e9ac73ed3e653d4f1c11f6447d46f89c3cd1678798b26b34d77b38ad8fdf", kitSha256: "7f51afa43c5c1738629e767890f4a3d423081d5f5b5fd5d8ffc0b77014cfc356", changed: 53882 }, // maxChannelDelta: 255
        "w1440-dpr2-s1.15": { v138Size: "760x222", kitSize: "760x206", v138Sha256: "e6de5ea69120e79b01b76ab9cd14ecfca5bac327b3f455546b6ee78a04429bb7", kitSha256: "1c9130e7adc80b66416f025dec1e767431218529ff9514e2c32ccabcff5985c0", changed: 53878 }, // maxChannelDelta: 255
        "w1440-dpr2-s1.3": { v138Size: "760x230", kitSize: "760x214", v138Sha256: "f5b134b5b2117618a8a8eabd04d4b57566af41c2e35e71b3943a69fd55ed05fd", kitSha256: "c6eeb0ee1d13edac31f71bfe80520812daee3efa6a1d85ec6207d610e30cf9eb", changed: 53886 }, // maxChannelDelta: 255
        "w1440-dpr2-s2": { v138Size: "760x262", kitSize: "760x246", v138Sha256: "845d46208945a5604f2c01d0a41461bb14dc05ccc155b719f59977ed1e50e7f1", kitSha256: "18d01d8d32475cf68c3259af566bf76836b95a4c1a30d58fb1d4c1249af49628", changed: 53881 }, // maxChannelDelta: 255
        "w412-dpr1-s0.8": { v138Size: "392x107", kitSize: "392x99", v138Sha256: "a918ef0f74c0355bf381e03eb7bbdcb8c6547950f7c2df412d66ba8ed93bb8ba", kitSha256: "1b87f75f04ee019bd63393d773302e411ccc1206e5e53eba8e5dd0dc6ea928ff", changed: 14302 }, // maxChannelDelta: 255
        "w412-dpr1-s1": { v138Size: "392x112", kitSize: "392x104", v138Sha256: "355574d216280d37d06bf3e41f1cbb461b416657fb1ff8e57da2820cf26e9e9d", kitSha256: "ef77f09d88568b3905e47bb6b207f53cb33575d5f0cacbb68f53a5cff1324573", changed: 14304 }, // maxChannelDelta: 255
        "w412-dpr1-s1.15": { v138Size: "392x115", kitSize: "392x107", v138Sha256: "f97e0c71b1a2bfc7129120bb69062b7481ee579ad1c87aec7dbae4519eccb01f", kitSha256: "7d068877d1b57d60b2b64aefb54c68e5e74ab935dda8670508db58af688217a4", changed: 14302 }, // maxChannelDelta: 255
        "w412-dpr1-s1.3": { v138Size: "392x119", kitSize: "392x111", v138Sha256: "bd6662310eb3cffc742f37fb80ed8fd7b942cde6f4cbaaead7b74cf1b6248db4", kitSha256: "87f71dbf8b28e6f3cebfacc5973d9664f116f1cf77daf9ac2e490d565866d34f", changed: 14304 }, // maxChannelDelta: 255
        "w412-dpr1-s2": { v138Size: "392x135", kitSize: "392x127", v138Sha256: "1b2833cb58cf5b309a97760d3576352bd15413765bbaf0719e1870a58aead6dd", kitSha256: "429ce717099dc4a91ee5ec198be5a18cf10f51fbfa6ab920929089055656b728", changed: 14302 }, // maxChannelDelta: 255
        "w412-dpr2-s0.8": { v138Size: "784x214", kitSize: "784x198", v138Sha256: "115347e5737b88cf67f7ec1855f66bcd896a12b4cd1a4dce5317c629ea43b3c8", kitSha256: "39fe3dc34c4196fdf1233e4e2a6cc63347299530257a87516625c6e654d933c0", changed: 55686 }, // maxChannelDelta: 255
        "w412-dpr2-s1": { v138Size: "784x224", kitSize: "784x208", v138Sha256: "0e3159d078ab967aebff97b11673a6302eb4e4db7b67395e8042a617b8d93863", kitSha256: "8a516226de09c40916f1ba9e121f084f94bc59802479ecd75b0831d7333eaf0f", changed: 55694 }, // maxChannelDelta: 255
        "w412-dpr2-s1.15": { v138Size: "784x230", kitSize: "784x214", v138Sha256: "df266ec78643b85cb162d041ae0eebc9dd75d4d59b6b7296ef98d662c4040752", kitSha256: "b7fbf882d855d7f56fc86b13a11cda81bac4f2df4006157a157045e5eb1f21bc", changed: 55686 }, // maxChannelDelta: 255
        "w412-dpr2-s1.3": { v138Size: "784x238", kitSize: "784x222", v138Sha256: "2281411d9c6fbc1934a48c4b95b9744171090b1bfaa341d5bc1a3b4aab673ce2", kitSha256: "b239ee79db839364fee69fd995ef2231f93485af80bc8de355168923166de49c", changed: 55690 }, // maxChannelDelta: 255
        "w412-dpr2-s2": { v138Size: "784x270", kitSize: "784x254", v138Sha256: "d40c312b16c225ede9adca6a83ac697cac7865ff7e7e23996e79a034eab3d275", kitSha256: "bf9b4d5141018ab99dad14aecc14973b961b5562effd17baded3af197412a958", changed: 55686 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s0.8": { v138Size: "396x107", kitSize: "396x99", v138Sha256: "3fe28b3023a013a128f7396108b0957c53502aee71eac89851ca1850acfc9530", kitSha256: "af47b4626e4b7c1300a7c115938c1458622a3eddcf2690d18c2482c15e42befc", changed: 14452 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s1": { v138Size: "396x112", kitSize: "396x104", v138Sha256: "0ded7b54b7486f4ab2ca706762812c333d2c7999871fddb0a9877946931710e1", kitSha256: "57e5cfcad3c9bf18715c29cf94883ffeb41391b29d6c9d314d574cf4d90adee2", changed: 14454 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s1.15": { v138Size: "396x115", kitSize: "396x107", v138Sha256: "56f845abe7c4cc49fbe0ed7810e96338e1a42fb78620c446bd5aba3f9a073177", kitSha256: "a01c2b74b175e19121deadc8fc1368406da854acb67b211f728efa954c1cd054", changed: 14452 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s1.3": { v138Size: "396x119", kitSize: "396x111", v138Sha256: "dc3b83cf4a1f59915785af2b4c84194999152ccdfb31c16e105e467838ec94bf", kitSha256: "69e4392ad5fd22805eea5ac2e4285e0d36d5aacc8e913d7057095866b06f6828", changed: 14454 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s2": { v138Size: "396x135", kitSize: "396x127", v138Sha256: "b0eed48eb7632f725ac52ee395dab7089a820adc1392e874f13b5bca0095f960", kitSha256: "860f774aa1bcba94d2b7f85cbb7de5da43081280d1fe4495a6211cdefffd14d9", changed: 14452 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s0.8": { v138Size: "792x214", kitSize: "792x198", v138Sha256: "9499fb53b66e0496ea609767c6963de978d91218e252399fc6677509295f0bf1", kitSha256: "f737cda30782ca72399aea9266a5eda86d032c0ea8d83c2ad1b7d604358d4b14", changed: 56270 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s1": { v138Size: "792x224", kitSize: "792x208", v138Sha256: "814a30478f67694017f71ac7814c972f7e3e8653f90e86147f1c2ba4256f5a16", kitSha256: "457be1e680ad16b5807593b7951e51d8cbec88cbd77ab8876e1600ebe6b084ad", changed: 56278 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s1.15": { v138Size: "792x230", kitSize: "792x214", v138Sha256: "8bf3fecf2dd902654fb4755cc2b3b3484d0f101556bd4819b31f958465796533", kitSha256: "e86da63eb803b5468984ed3a8833368ca6cd9902a30198a95d6c38672734006e", changed: 56274 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s1.3": { v138Size: "792x238", kitSize: "792x222", v138Sha256: "f64a9c82273fea4505ddf27bb1d1fe91ef237ba226ff0b4544689129c0eb2562", kitSha256: "193c5044c855f924bb352d71569298d93413f64592383770776f57c20866825d", changed: 56274 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s2": { v138Size: "792x270", kitSize: "792x254", v138Sha256: "0ff912ddb3fafe0c416f4a65c0391747b9354e34ffab5bffad8b687acb0914e3", kitSha256: "ed059fda80ec25a5c6e420cec96653453b1538d00f1ba5b72bd46082b52e5522", changed: 56273 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-stale-h-head-pixels", ruling: H_HEAD, cause: H_HEAD_CAUSE, removalTrigger: "permanent", state: "stale",
      pixels: {
        "w1024-dpr1-s1": { v138Size: "370x157", kitSize: "370x149", v138Sha256: "457a97e6228225419602c9ebc14a72544aa54288f19faa0ac9eecfd3d900f875", kitSha256: "dfd8d8e2b4ea1315aa5f552446e2726f87a6972841789f8ba27b01d2dc2adc74", changed: 8414 }, // maxChannelDelta: 255
        "w1024-dpr1-s1.15": { v138Size: "370x166", kitSize: "370x158", v138Sha256: "503d3adb6c0fe1f367336e4e2d5213f65885b0f8405bf600d56cdbe002b65cf2", kitSha256: "8c7eb0626b77b15348a180be731ef64eb5dbae084d4a03044e981ce935e1e582", changed: 9564 }, // maxChannelDelta: 255
        "w1024-dpr1-s1.3": { v138Size: "370x176", kitSize: "370x168", v138Sha256: "35bf2a24fd756ef3896dc70f9bd50d1e217d07966f8816e6cc5e53c1727072c9", kitSha256: "dacbd3861c613d128eeb6d73801a330a7a4296a8467ba83d863557da01969ec3", changed: 10571 }, // maxChannelDelta: 255
        "w1024-dpr2-s1": { v138Size: "740x314", kitSize: "740x298", v138Sha256: "b155646d5e6da7e9f49bab073b4d121f50cc66de39c989604167711290ea0714", kitSha256: "8c6aa31151fad4e480063cb942e851ca4fb6566af181d79367d8ce5417ad02e8", changed: 29764 }, // maxChannelDelta: 255
        "w1024-dpr2-s1.15": { v138Size: "740x332", kitSize: "740x316", v138Sha256: "688232fc1ac7cb1c7ed6dea68c12a1f4e78def4d8b06e5e7bb2df461b79d78ba", kitSha256: "505d9373066e89474c8db87e0c164cb23d77647c309282e67afba2607f3b05a9", changed: 33331 }, // maxChannelDelta: 255
        "w1024-dpr2-s1.3": { v138Size: "740x352", kitSize: "740x336", v138Sha256: "593c6de3121a3e84f834b5531cc515a586beec19a4a3f0631ffbf037f3364123", kitSha256: "f833a210e96db3ebf3fc17b7f77644af09ed15e3c5c965a9353b04662c3e4b89", changed: 37550 }, // maxChannelDelta: 255
        "w1280-dpr1-s1": { v138Size: "380x157", kitSize: "380x149", v138Sha256: "ed5d2222eaac069d2d30c4443368f7b90d26f8ee3e66f0b850ed7d73eebb55af", kitSha256: "50fb8980ccc2623940b6057502803caa4b57eac818ca4dce5448338639121c0b", changed: 8531 }, // maxChannelDelta: 255
        "w1280-dpr1-s1.15": { v138Size: "380x166", kitSize: "380x158", v138Sha256: "ee13cf39a4b9f9ce08941ddab506a07dd64a999c2d6a657669c132d5c972671a", kitSha256: "706cbcc9de4acbd7c794d59fc52faccc90ca3877c1a1da6316d8b8e97143d013", changed: 9681 }, // maxChannelDelta: 255
        "w1280-dpr1-s1.3": { v138Size: "380x176", kitSize: "380x168", v138Sha256: "6e494408420907942793c3b6dacc985df2d21434c2e30bd8907ae5881a9638d2", kitSha256: "7ca80b9a3b83a04255fca9ebf5ad883efb46c328cf8f567d38ec2dd20aaaf1e4", changed: 10688 }, // maxChannelDelta: 255
        "w1280-dpr2-s1": { v138Size: "760x314", kitSize: "760x298", v138Sha256: "05dceaeea90a03e13c858624b201bf89467fa65d75513dc600dcea3425fdca54", kitSha256: "511430781e3ea10ac054a9e1311e588c683656beec4e2c8f2a2f7d1959087676", changed: 30164 }, // maxChannelDelta: 255
        "w1280-dpr2-s1.15": { v138Size: "760x332", kitSize: "760x316", v138Sha256: "27719714e001480e4463cbbbdfd2b15a275a8daf49c818cff6b6f2132d3a3c0a", kitSha256: "b21ab293f60432c8f0c578d91783b4336b492a07b6fc8b747cff04f55e570e1e", changed: 33731 }, // maxChannelDelta: 255
        "w1280-dpr2-s1.3": { v138Size: "760x352", kitSize: "760x336", v138Sha256: "cdd0c233be9c94f7974c76f35fd3e0527d1ef863db7be5c97d220651826f9aaa", kitSha256: "15589a90e674c05574db74ca04108fc83f8014b00509fe3ee2c8806eef61d3aa", changed: 37950 }, // maxChannelDelta: 255
        "w1440-dpr1-s1": { v138Size: "380x157", kitSize: "380x149", v138Sha256: "7f0f68d39196244029f9bdec22132a2bb65810b49236c70cd217f7cbd7f9c72a", kitSha256: "ea2a8510da1f4e1d8868eae2559d530b7d12e8d66b3a23f8d1ec45ef51d1ca2b", changed: 8524 }, // maxChannelDelta: 255
        "w1440-dpr1-s1.15": { v138Size: "380x166", kitSize: "380x158", v138Sha256: "b768eba3cc7457cad86f0ee373c3a80d6e766daea87bb084c4f1701d8553d163", kitSha256: "677ce8d19e42619049b6bfa094f8c574bdf3c9f3cd848b77885f17ce199bee83", changed: 9674 }, // maxChannelDelta: 255
        "w1440-dpr1-s1.3": { v138Size: "380x176", kitSize: "380x168", v138Sha256: "2883380f077ef85ebf7df19d4ac59de7a06c0e7808a43f9754ef7e52af312b24", kitSha256: "1f7e1be145a2899c8d066246a9276904e78adc0cc26411f52f43416b3e14e276", changed: 10681 }, // maxChannelDelta: 255
        "w1440-dpr2-s1": { v138Size: "760x314", kitSize: "760x298", v138Sha256: "05dceaeea90a03e13c858624b201bf89467fa65d75513dc600dcea3425fdca54", kitSha256: "511430781e3ea10ac054a9e1311e588c683656beec4e2c8f2a2f7d1959087676", changed: 30164 }, // maxChannelDelta: 255
        "w1440-dpr2-s1.15": { v138Size: "760x332", kitSize: "760x316", v138Sha256: "27719714e001480e4463cbbbdfd2b15a275a8daf49c818cff6b6f2132d3a3c0a", kitSha256: "b21ab293f60432c8f0c578d91783b4336b492a07b6fc8b747cff04f55e570e1e", changed: 33731 }, // maxChannelDelta: 255
        "w1440-dpr2-s1.3": { v138Size: "760x352", kitSize: "760x336", v138Sha256: "cdd0c233be9c94f7974c76f35fd3e0527d1ef863db7be5c97d220651826f9aaa", kitSha256: "15589a90e674c05574db74ca04108fc83f8014b00509fe3ee2c8806eef61d3aa", changed: 37950 }, // maxChannelDelta: 255
        "w412-dpr1-s0.8": { v138Size: "392x144", kitSize: "392x136", v138Sha256: "df28fad08d9fc3b183777407cb52f0e960cb9f9fbc55f78db10fcb16073ddd47", kitSha256: "5f1c465727c0db319eb831d4c94429b1bbd3b0eba77a9566504ace36d21e219d", changed: 7519 }, // maxChannelDelta: 255
        "w412-dpr1-s1": { v138Size: "392x157", kitSize: "392x149", v138Sha256: "1f1995e9090f144bce8b38cd6930d74e701e0b989b2ecd4e4f2148efd2ae8699", kitSha256: "d2d4616bc7afb6f165d8cbbc8b83b817124db07e549af04ccf2b247b755372b7", changed: 8656 }, // maxChannelDelta: 255
        "w412-dpr1-s1.15": { v138Size: "392x166", kitSize: "392x158", v138Sha256: "879bdb9d48138423d81c4e5f652c279cace69ad4067743d862174ffbc087b9af", kitSha256: "865a948801219520b506fe4bf75aa6b891c77d851b5a5ba27f03763b552fab49", changed: 9810 }, // maxChannelDelta: 255
        "w412-dpr1-s1.3": { v138Size: "392x176", kitSize: "392x168", v138Sha256: "4b23b21d6575a7eaba3bef510d50f6afb05e635fc7ddcd6827b3ed4a2f7fe725", kitSha256: "a4f1cb4af239665c59e5480eb1078517e1de1a302b8b6b457852717a0aa6ad9a", changed: 10815 }, // maxChannelDelta: 255
        "w412-dpr2-s0.8": { v138Size: "784x288", kitSize: "784x272", v138Sha256: "887660d8cf4fbb5864474231930893b345e1f75787cbe54fa4aa51c1cefbf114", kitSha256: "f6bb0278ed5a9bc4ebeccd7a1c1ba7931dedcebcd94eecf2d551bc53d30bff9c", changed: 26550 }, // maxChannelDelta: 255
        "w412-dpr2-s1": { v138Size: "784x314", kitSize: "784x298", v138Sha256: "05055269324edf3b1c4da46ecc97312e313d013834a19e37776abc655a0955c2", kitSha256: "4af46743f5781af5115490234551edb564926205f66a71a8d5dfae9cb409d19b", changed: 30646 }, // maxChannelDelta: 255
        "w412-dpr2-s1.15": { v138Size: "784x332", kitSize: "784x316", v138Sha256: "6b7733dd56b3473e9bee4fd45079fd90d45c20f7aba1dae42d77555ec437e39a", kitSha256: "759c21812e34b5d018a6b2829f87acd21941f5eb277adaa677500807b69dd23d", changed: 34207 }, // maxChannelDelta: 255
        "w412-dpr2-s1.3": { v138Size: "784x352", kitSize: "784x336", v138Sha256: "fd17e1ec9a3834268a780bb56bef9aa7006404b46aa270a47c00ada63a1a9f2d", kitSha256: "28dc624fcb1661934feac60037291355c0df7d92de9dcf6fdbf4ccf02c0b8e04", changed: 38433 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s0.8": { v138Size: "396x144", kitSize: "396x136", v138Sha256: "366951abfcf080c02623ed48ed988044864930036e938c1eef249b72efa168c7", kitSha256: "2b33238b68db42c5b1983fba0ed78811d6b8f4dcb90eb308269f603ffb720649", changed: 7563 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s1": { v138Size: "396x157", kitSize: "396x149", v138Sha256: "aceca4e94b5b8a085cd46cd2b548c8b96dd5645705c1d33834869f7034ab0236", kitSha256: "f5662cb9809adfbf52a963b221d31490272cd1531675ffeef34e8b9444885ee3", changed: 8700 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s1.15": { v138Size: "396x166", kitSize: "396x158", v138Sha256: "b896aaaccf9e401de3dca3426416cccf7a27fa16f2e5d3d79409eba2179974af", kitSha256: "68e1177f950bf3afadd5c5b0547dcf7b2d13d11e73be05f52a4013f9a7bfb3aa", changed: 9854 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s1.3": { v138Size: "396x176", kitSize: "396x168", v138Sha256: "079ed48784d0766815557ee0e79ef8b2a8b38b98c5c5f4f0d6bbcf9e25cabaa0", kitSha256: "82d85aeb7911610295847528c5d7e15441b2d3f3155b4f6a5c8317f61f8559f9", changed: 10859 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s0.8": { v138Size: "792x288", kitSize: "792x272", v138Sha256: "e585f1b4d12d275e4e6b0a3fc66369c40d1f9432499400ce84a0a891403d18f5", kitSha256: "dc312e99f16b9451c417db6305f27e5c7da70d6ab9e486ba903409a2cb4eb050", changed: 26710 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s1": { v138Size: "792x314", kitSize: "792x298", v138Sha256: "b508a85b3ad902c134a1fda8f5b5c0393d885f9bc64fc13f56020f6d12c0d32a", kitSha256: "696eb598facf9d75e05c3e109200c2afdfd9d9706562d07c52afc461fb285859", changed: 30806 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s1.15": { v138Size: "792x332", kitSize: "792x316", v138Sha256: "719a23a47d54bb533a9935f504c2bb5b44adc78e49648cc1ae7c4d0b7fe20a4a", kitSha256: "1be600e6049a7c65240e262448988fd283af65a471fc680bc708bfbd2c8343c7", changed: 34367 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s1.3": { v138Size: "792x352", kitSize: "792x336", v138Sha256: "4f95c5184dfb72914b9bd0269362b085f8b154d39ccebed5ae5fdb118fe21c2d", kitSha256: "8250c925c80df6c2f807714a3e663dd6b63568e319c93c44220cd25d16a871f0", changed: 38593 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-live-h-head-amount-pixels", ruling: H_HEAD_AMOUNT, cause: H_HEAD_AMOUNT_CAUSE, removalTrigger: "permanent", state: "live",
      pixels: {
        "w412-touch-dpr1-s2": { v138Size: "396x378", kitSize: "396x326", v138Sha256: "4a6c65ba4d4f348fa1419f219f2bb4c13dabad36804e67326fb101953d9ec154", kitSha256: "8e56973b3d726a0cabf5a6e21bc4ce5715d1bd6d780b6ff5c095f1f070b1e6a3", changed: 49085 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s2": { v138Size: "792x756", kitSize: "792x652", v138Sha256: "9a71e2bbbe13341e9e6f96c8183be301a1a2bc3b63c35eb50b0bbd6019fdfa2b", kitSha256: "fcee5530a339d7a742802e84b05409d42250f9feeec9b07b02390f1a07bad8ae", changed: 189360 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-stale-h-head-amount-pixels", ruling: H_HEAD_AMOUNT, cause: H_HEAD_AMOUNT_CAUSE, removalTrigger: "permanent", state: "stale",
      pixels: {
        "w1024-dpr1-s2": { v138Size: "370x427", kitSize: "370x290", v138Sha256: "a5e1b9acc9d61707dc560636b3e58a6fdf1efd35f1b076186a199e0242f6131e", kitSha256: "62253c29b395236c68415b327f0479c58f7e70e8638bf531f76e30850a7c5425", changed: 64445 }, // maxChannelDelta: 255
        "w1024-dpr2-s2": { v138Size: "740x854", kitSize: "740x580", v138Sha256: "6364ecf999f0012ab7d3942eefbc33dcd772f66bd57eee35aca3f3d941f6865e", kitSha256: "c63a927887992794a3a03f3a7416c067932fa02b34abc8cc393a624ee07155af", changed: 251489 }, // maxChannelDelta: 255
        "w1280-dpr1-s2": { v138Size: "380x427", kitSize: "380x292", v138Sha256: "599f3fc2347a69a17a2c34d53569ce32b2b42d76b519cf48ce25d39eba804b4b", kitSha256: "4d03a07653c93cddacd59aa16bcffdcdb334bddba76f957286b5d582dd5dd749", changed: 65448 }, // maxChannelDelta: 255
        "w1280-dpr2-s2": { v138Size: "760x854", kitSize: "760x584", v138Sha256: "b5d01914268bfe5063efc79dc3f0bef982b017aafd0e074c5f279e10c21d6739", kitSha256: "63168748b7e3747e1ef14545f3537c79077f85442bbe3f7d460631094b5b393d", changed: 255897 }, // maxChannelDelta: 255
        "w1440-dpr1-s2": { v138Size: "380x427", kitSize: "380x292", v138Sha256: "1b72069694ef5b19cd82fa620e853c42b2c5ab2d751249edf89d3c43fd90a4b1", kitSha256: "269e9e758bfc9b09ffec91052bc134033becca0c29ad1dbbba827af0664cbbcb", changed: 65441 }, // maxChannelDelta: 255
        "w1440-dpr2-s2": { v138Size: "760x854", kitSize: "760x584", v138Sha256: "b5d01914268bfe5063efc79dc3f0bef982b017aafd0e074c5f279e10c21d6739", kitSha256: "63168748b7e3747e1ef14545f3537c79077f85442bbe3f7d460631094b5b393d", changed: 255897 }, // maxChannelDelta: 255
        "w412-dpr1-s2": { v138Size: "392x300", kitSize: "392x247", v138Sha256: "edef94c51afdae11b998511e7c0a6d1484bcba7a34d2bd20301867a556e9884d", kitSha256: "567fdc5cd0cdff202f24c909fbdd110171972326a93729e3f49ed42309bc1560", changed: 36699 }, // maxChannelDelta: 255
        "w412-dpr2-s2": { v138Size: "784x600", kitSize: "784x494", v138Sha256: "a872197c657223d1e013f2d8b16e53fd11fd889ef8e328f12a6c1949540008e4", kitSha256: "df1fd7ec386517d9a6241e530a9720e3732a609a55559670411f15a5338a61ae", changed: 140019 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s2": { v138Size: "396x300", kitSize: "396x248", v138Sha256: "cdd339c74d7c2d39aeec37fa6559674778ac16c74cd7d3c608b04e2041ed743a", kitSha256: "38d615ac97288320ccb8c852e61962ad21853d9f61aaf23ced740917c30ef443", changed: 36687 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s2": { v138Size: "792x600", kitSize: "792x496", v138Sha256: "a9b4d8a7b2c3067ef86679bf6b0c4e35d01c13eb294623bd904a08332e537a57", kitSha256: "a991cf8171766911e325ebe95013677b9b4b12f69fc8817d0d0a4633f98ea502", changed: 140064 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-live-h-head-amount-line-pixels", ruling: H_HEAD_AMOUNT_LINE, cause: H_HEAD_AMOUNT_LINE_CAUSE, removalTrigger: "permanent", state: "live",
      pixels: {
        "w412-touch-dpr1.25-s2": { v138Size: "495x473", kitSize: "495x408", v138Sha256: "0e89398ac02647aae372b8789988a45137269a7c2884f8c1e857b7188ea55aef", kitSha256: "6d16ca98f5b586526be870b278dd39babbd6d1b3b50d404b7c6aad0ca00e0986", changed: 77305 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s2": { v138Size: "594x567", kitSize: "594x489", v138Sha256: "50398962183b390b343d65de50ac9737a978f1a758bd5b00a3b9eeac7ee05f2e", kitSha256: "7bc755473064d03ad7589206ad5aa59c018d736dc79b20071b25cdd0f2a1a9e6", changed: 109242 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-stale-h-head-amount-line-pixels", ruling: H_HEAD_AMOUNT_LINE, cause: H_HEAD_AMOUNT_LINE_CAUSE, removalTrigger: "permanent", state: "stale",
      pixels: {
        "w1024-dpr1.5-s2": { v138Size: "555x641", kitSize: "555x435", v138Sha256: "0a2cbfb789641639ea5b154366982c27a05b1853ab102f78d88893c7deff77c3", kitSha256: "67e57423b678a93dbcf159cca63bf86d085fd6364e6cb7321d0cfec3df55bc41", changed: 143897 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s2": { v138Size: "475x534", kitSize: "475x365", v138Sha256: "935f081ad8747bfbcd64eea4bde026c77a54bdcd22252c56adfb002903ab1646", kitSha256: "db057997aaaa1bd22f7066a582f31399316d6207a29fd7ce9113a319beb78c8b", changed: 103117 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s2": { v138Size: "570x641", kitSize: "570x438", v138Sha256: "a18abdbda0218a19db02b553798c3627d02b57f284138961347e606e6c17e773", kitSha256: "ffd413e6c504e3a74b143e7c3080f55307ebf49fd096474954e03c68e2c57712", changed: 146307 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s2": { v138Size: "475x534", kitSize: "475x365", v138Sha256: "2f79e4a2f6b4cd8adddcb048f46602203b2569934eca51e47fa159d366886e8e", kitSha256: "59e295a33fd2bc1553ba9a01e2571a7d152fe45b72635d9956bb6d455cde21f5", changed: 103117 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s2": { v138Size: "570x641", kitSize: "570x438", v138Sha256: "a18abdbda0218a19db02b553798c3627d02b57f284138961347e606e6c17e773", kitSha256: "ffd413e6c504e3a74b143e7c3080f55307ebf49fd096474954e03c68e2c57712", changed: 146307 }, // maxChannelDelta: 255
        "w412-dpr1.25-s2": { v138Size: "490x375", kitSize: "490x309", v138Sha256: "d1e6383fea5cf35d6777e406b58eba9cca5179047a6507c1b65bbc40f4042df3", kitSha256: "10119b2f1a3a53c79b75b800ac3f3feaeb2d4743f26987dae751f61926448be7", changed: 57305 }, // maxChannelDelta: 255
        "w412-dpr1.5-s2": { v138Size: "588x450", kitSize: "588x371", v138Sha256: "3f391c5907b43669af3d5040cd42ac689df9487058d8fc8311f5e748cc226452", kitSha256: "2813db1d34f3e7589dca3c965f9e95c4e3e35fe2b11af57dc28ebbff0d9a7b9a", changed: 80896 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s2": { v138Size: "495x375", kitSize: "495x310", v138Sha256: "24090b45da583aaba06f2b80ea332aa87dc5e1c9a9db1196f03246fc488b5d52", kitSha256: "40e35482c0c7cd1ce32ce2b33168674a7f51c4d465d228d2196add999539d08b", changed: 57459 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s2": { v138Size: "594x450", kitSize: "594x372", v138Sha256: "231d719ec690095bbfee86dd6047c28056c534447f4ce2d7d57d3297c8205068", kitSha256: "b41977ed5b0bb5c931168c04bce551f7ba352bbddd9eafd5917bfc89a7badae8", changed: 81032 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-stale-h-head-amount-line-scroll-pixels", ruling: H_HEAD_AMOUNT_LINE_SCROLL, cause: H_HEAD_AMOUNT_LINE_SCROLL_CAUSE, removalTrigger: "permanent", state: "stale",
      pixels: {
        "w1024-dpr1.25-s2": { v138Size: "463x534", kitSize: "463x363", v138Sha256: "eea492c0fa005149e7bddc74a92dfc5364b5cb80b679b4fb78e0875d8535f82d", kitSha256: "dc5ddda4f9790499605a297425ea4b97b765e08d1d3623645572009e5729d7df", changed: 101577 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-live-h-head-amount-pill-pixels", ruling: H_HEAD_AMOUNT_PILL, cause: H_HEAD_AMOUNT_PILL_CAUSE, removalTrigger: "permanent", state: "live",
      pixels: {
        "w1024-dpr1-s2": { v138Size: "370x531", kitSize: "370x401", v138Sha256: "268c9a06f9c571ed1f1738eba249937fb19bc336a1ba4c59264e4f91e9851c74", kitSha256: "e00e406a3603f09823b75637e4fb45d9c347d15a6e0a66f1241e10844a76d295", changed: 70980 }, // maxChannelDelta: 255
        "w1024-dpr2-s2": { v138Size: "740x1062", kitSize: "740x802", v138Sha256: "5fd9c24777c6ed643bbc839f3cd9d92eba3e103701040b0153386757fdf2cfb7", kitSha256: "d34abd003053eefaf2c55d9ee1fa0473def38d4dc284f4194868b93054986447", changed: 276866 }, // maxChannelDelta: 255
        "w1280-dpr1-s2": { v138Size: "380x531", kitSize: "380x403", v138Sha256: "9496798eb305b1d0d762a8a78990f173cc77dce3aeeb4de99e7a310e8a0e4f5b", kitSha256: "7109e7a93bbaff4b0470588e204e16291adeedac8f0adf17e44d3611720d4d49", changed: 71769 }, // maxChannelDelta: 255
        "w1280-dpr2-s2": { v138Size: "760x1062", kitSize: "760x806", v138Sha256: "63448b5d84199fec47ae653f1896b7d490bc64ac8ce86ea10f29fbba3fbc752c", kitSha256: "0bf0b644f48c41535d9600a3cc648f07af4d89989f343303fb3554c33780885e", changed: 280453 }, // maxChannelDelta: 255
        "w1440-dpr1-s2": { v138Size: "380x531", kitSize: "380x403", v138Sha256: "9496798eb305b1d0d762a8a78990f173cc77dce3aeeb4de99e7a310e8a0e4f5b", kitSha256: "7109e7a93bbaff4b0470588e204e16291adeedac8f0adf17e44d3611720d4d49", changed: 71769 }, // maxChannelDelta: 255
        "w1440-dpr2-s2": { v138Size: "760x1062", kitSize: "760x806", v138Sha256: "ee5678892e78f221a1028f95b4ceccbca5823105ddd245afa27ffb98f271a525", kitSha256: "1065e328bb1b649ac9b43273580cdf69b0a175cd6d748b5dd1f0e955759dfc06", changed: 280452 }, // maxChannelDelta: 255
        "w412-dpr1-s2": { v138Size: "392x404", kitSize: "392x358", v138Sha256: "c7de7bd3e10cff2c5006a2509393693a206e2929111bb6aea2a8ac4c9edce595", kitSha256: "99f8b04e5d448602cbb1fa15a378f175fa665ab462fc169d197129126720ff64", changed: 46338 }, // maxChannelDelta: 255
        "w412-dpr2-s2": { v138Size: "784x808", kitSize: "784x716", v138Sha256: "a93191f875999403a1bb50cd1cbba38e5c766dcf8e8be0e8f3449cb1129a7028", kitSha256: "88923296ed4f189793dc3411a7fcea2088577d85418be7dcc17b082cd8d47fbd", changed: 178155 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-live-h-head-amount-pill-line-pixels", ruling: H_HEAD_AMOUNT_PILL_LINE, cause: H_HEAD_AMOUNT_PILL_LINE_CAUSE, removalTrigger: "permanent", state: "live",
      pixels: {
        "w1024-dpr1.25-s2": { v138Size: "463x664", kitSize: "463x501", v138Sha256: "00d0522abfd605bf2071ce2676c286ac98063676d1d00b90427b5c78aa9a358a", kitSha256: "6190e5b2b274af78ce5b393a13cf9ab9c3dfe63b678ef9125575c8964a66914b", changed: 111906 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s2": { v138Size: "555x797", kitSize: "555x602", v138Sha256: "639e96d57344721064880e83cf08b8ad8476eaff38d8aa756ca84bf1e4b8eb8a", kitSha256: "858b3edb1e97c9214a2da07b9ddf282a69679a686c638544cdb7ca655d3bd28c", changed: 158416 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s2": { v138Size: "475x664", kitSize: "475x504", v138Sha256: "f1bc07eb7137389348d760ce37322131ae194db00c100ff442f16fa868e462d8", kitSha256: "5bdc35873d3503911f4f4d7a21a04433fa43efbaf663e9a05e5c48f2ff582dce", changed: 113443 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s2": { v138Size: "570x797", kitSize: "570x605", v138Sha256: "5b7ca8938cafaa68b83c17fe24d5b110e8376ae4d11a0d20a2fc9e58abbf1c45", kitSha256: "212030304c8d343605845d748ccb93bb3edad9c2aef20cc1e64569d8e33f327c", changed: 160355 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s2": { v138Size: "475x664", kitSize: "475x504", v138Sha256: "c181aadd62eb5629456af9515a3675d86504bb1e19477509f678b4851f07590e", kitSha256: "3a7924923b2d177bf1fdb133c75c2ccf2ba1a04f91ff4156b42d72a1b268c39c", changed: 113441 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s2": { v138Size: "570x797", kitSize: "570x605", v138Sha256: "88701124f6b908160317fd5f05c40bdaf222959439f80ead66eff478712e8bda", kitSha256: "4effc44a2e42a58c719f4468102d6c87a95ace0cfe9a117cdbced01c64c700e2", changed: 160360 }, // maxChannelDelta: 255
        "w412-dpr1.25-s2": { v138Size: "490x505", kitSize: "490x448", v138Sha256: "4367b76577a4a9d8411e2839b7e0113f888191699bfd8cc7222bb559486479f9", kitSha256: "f558c107dc4304361bc3c3e58841adce6ad5e5b1cc7d8ad3c18426c0fc2ad09d", changed: 72668 }, // maxChannelDelta: 255
        "w412-dpr1.5-s2": { v138Size: "588x606", kitSize: "588x537", v138Sha256: "539cdcbe108fb2c2645021abdcb1700b467a7a463e75ae061d9e2ae0f4b90ab9", kitSha256: "b6c6f7d7b8933c72838809b1b6142be35c1360b82fd56e313ea446ee481bb839", changed: 102952 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-error-h-head-error-pixels", ruling: H_HEAD_ERROR, cause: H_HEAD_ERROR_CAUSE, removalTrigger: "permanent", state: "error",
      pixels: {
        "w1024-dpr1-s1": { v138Size: "370x179", kitSize: "370x195", v138Sha256: "c8352776a0650bb83028e1f4f1db27d62aa0feebb5c2a417af655763f447094e", kitSha256: "e18c4e8f5a605b7657c4f7f7ed713af2c76052ab6ae9c2c5b12baf148cff9012", changed: 14885 }, // maxChannelDelta: 255
        "w1024-dpr1-s1.15": { v138Size: "370x188", kitSize: "370x204", v138Sha256: "66829de2b3b7357acf51b672a3f3763f7d74732099e2d986843c5835cac3a036", kitSha256: "05bea8aab6f74938e18c50baacd08bfdcfcb22b2b66a6c5576c0ae64d07ff474", changed: 15898 }, // maxChannelDelta: 255
        "w1024-dpr1-s1.3": { v138Size: "370x221", kitSize: "370x213", v138Sha256: "2da36a57dde5bd96016c54cfe65b3a55a74f10ded9b2a81b38037c5ee4aafb9d", kitSha256: "2d5971f8c8f3a05e7ced35bdfc377213c67cf46b21ea0808a6005c240b1a6513", changed: 14650 }, // maxChannelDelta: 255
        "w1024-dpr1-s2": { v138Size: "370x352", kitSize: "370x292", v138Sha256: "902a1c4e20b1763b3c49bb49567ec2bf2ed8585c85994cc4b8f396ef5009a9c0", kitSha256: "ecb4210db4c3023b1b308294596d1171ed0d8d98d095b089c8723b72ae105aa3", changed: 37952 }, // maxChannelDelta: 255
        "w1024-dpr2-s1": { v138Size: "740x358", kitSize: "740x390", v138Sha256: "3d6dd67371306da1be925a30294efc8bcd5f1d58c9caa4575e7d6b37ac2cd5fa", kitSha256: "c3245f8fd6941eb746cf45fc80f47072503bc790c32bdd42f5542bc339f594fd", changed: 55849 }, // maxChannelDelta: 255
        "w1024-dpr2-s1.15": { v138Size: "740x376", kitSize: "740x408", v138Sha256: "364ccf1b9ad2151d5f72a025a35f5260b53dbf767e28aefbbfb22f93f3b0dc7f", kitSha256: "3d74a2e64e86d5c12912b2e4696a71f792dc8ee7545271d109797add2970c7e6", changed: 60066 }, // maxChannelDelta: 255
        "w1024-dpr2-s1.3": { v138Size: "740x442", kitSize: "740x426", v138Sha256: "16c0cfc426aa6a2c89144e9d58c3ac306b28d2b5dee86e796f64a2581ac32498", kitSha256: "09ec12aa5f8182416ab36b16f08bb308391f575a6feb4cdc384d9eb5854db6cf", changed: 52806 }, // maxChannelDelta: 255
        "w1024-dpr2-s2": { v138Size: "740x704", kitSize: "740x584", v138Sha256: "8a0b1f3eea1414c4067db919b43b3d6b92b121364f0c4e9abf3f84d13edd9d62", kitSha256: "bf9aa3760a1558f7ae7dbc0d0485d13dc0720e51459a7672ad33d5a2ab6f147f", changed: 143867 }, // maxChannelDelta: 255
        "w1280-dpr1-s1": { v138Size: "380x179", kitSize: "380x195", v138Sha256: "dfb8e1f6200e555c4ac1a9b380cc41a432d30deba423dea1d9c9df597eb826b4", kitSha256: "caac9eb357d8434b9c5a0a8fe4a84c6e071a95fae0fb8a019acf0543ef73a64d", changed: 15131 }, // maxChannelDelta: 255
        "w1280-dpr1-s1.15": { v138Size: "380x188", kitSize: "380x204", v138Sha256: "9f0fcdc68de45a0e957198ab163358e9ab422bfdccd9ffadcbd066b011aa0d97", kitSha256: "063bcda2b062ee77cd80f04f43b72b53278a556764fb38ea1bd29e2dd4b68e27", changed: 16136 }, // maxChannelDelta: 255
        "w1280-dpr1-s1.3": { v138Size: "380x197", kitSize: "380x213", v138Sha256: "33ca1c4e81f9758289dba0fdc4181676d51b517cda6b2ec073e4cad5deece3d4", kitSha256: "ba243ed0cea454a00b5e569acb73b75213194b1e5a723b9597a6f9b85e8e998d", changed: 17781 }, // maxChannelDelta: 255
        "w1280-dpr1-s2": { v138Size: "380x316", kitSize: "380x292", v138Sha256: "9f9a8f3533a4356dac670251a0462337caeb7db11e45e924492fe6879eb480ff", kitSha256: "817f97620fb8ddf5caf11897c24ac1e1cdcd572502023d45807072e5df4a970c", changed: 27002 }, // maxChannelDelta: 255
        "w1280-dpr2-s1": { v138Size: "760x358", kitSize: "760x390", v138Sha256: "524942fd00b66ce5ddbb4fca51fe46a23768254a545e4d511a2835a49fab8844", kitSha256: "a8ba4dfe9928f135041aecc7e2b649448b76dcfd7cb0fec4622e9c2af99235d7", changed: 56838 }, // maxChannelDelta: 255
        "w1280-dpr2-s1.15": { v138Size: "760x376", kitSize: "760x408", v138Sha256: "3d831669fdeaa7d41e8954be4fe1a413073a79f853e904b514bdca3e5444e889", kitSha256: "d16d88095bc10b17f21d6274ce9a0f56e45214ceb46ddf666b51fe8a2d057a76", changed: 61001 }, // maxChannelDelta: 255
        "w1280-dpr2-s1.3": { v138Size: "760x394", kitSize: "760x426", v138Sha256: "5f9162014392672304f167c8be22e2dd4477fad80f2f30f0fdb12ee579cede74", kitSha256: "8ed18ee8d2cc27968fa85f635055ce768a24e89c2bf78f29af290b48c0af05f2", changed: 65239 }, // maxChannelDelta: 255
        "w1280-dpr2-s2": { v138Size: "760x632", kitSize: "760x584", v138Sha256: "2b8869f50fb943ae5c7da084b7d4642a93168fc943cf79c6f6b0b6f60d7ed02d", kitSha256: "997981e076235573d5c08f0d0a29a3f74f8ee2520532e3eb2d21f2b098c7a5d9", changed: 100135 }, // maxChannelDelta: 255
        "w1440-dpr1-s1": { v138Size: "380x179", kitSize: "380x195", v138Sha256: "dfb8e1f6200e555c4ac1a9b380cc41a432d30deba423dea1d9c9df597eb826b4", kitSha256: "caac9eb357d8434b9c5a0a8fe4a84c6e071a95fae0fb8a019acf0543ef73a64d", changed: 15131 }, // maxChannelDelta: 255
        "w1440-dpr1-s1.15": { v138Size: "380x188", kitSize: "380x204", v138Sha256: "9f0fcdc68de45a0e957198ab163358e9ab422bfdccd9ffadcbd066b011aa0d97", kitSha256: "063bcda2b062ee77cd80f04f43b72b53278a556764fb38ea1bd29e2dd4b68e27", changed: 16136 }, // maxChannelDelta: 255
        "w1440-dpr1-s1.3": { v138Size: "380x197", kitSize: "380x213", v138Sha256: "33ca1c4e81f9758289dba0fdc4181676d51b517cda6b2ec073e4cad5deece3d4", kitSha256: "ba243ed0cea454a00b5e569acb73b75213194b1e5a723b9597a6f9b85e8e998d", changed: 17781 }, // maxChannelDelta: 255
        "w1440-dpr1-s2": { v138Size: "380x316", kitSize: "380x292", v138Sha256: "9f9a8f3533a4356dac670251a0462337caeb7db11e45e924492fe6879eb480ff", kitSha256: "817f97620fb8ddf5caf11897c24ac1e1cdcd572502023d45807072e5df4a970c", changed: 27002 }, // maxChannelDelta: 255
        "w1440-dpr2-s1": { v138Size: "760x358", kitSize: "760x390", v138Sha256: "524942fd00b66ce5ddbb4fca51fe46a23768254a545e4d511a2835a49fab8844", kitSha256: "a8ba4dfe9928f135041aecc7e2b649448b76dcfd7cb0fec4622e9c2af99235d7", changed: 56838 }, // maxChannelDelta: 255
        "w1440-dpr2-s1.15": { v138Size: "760x376", kitSize: "760x408", v138Sha256: "3d831669fdeaa7d41e8954be4fe1a413073a79f853e904b514bdca3e5444e889", kitSha256: "d16d88095bc10b17f21d6274ce9a0f56e45214ceb46ddf666b51fe8a2d057a76", changed: 61001 }, // maxChannelDelta: 255
        "w1440-dpr2-s1.3": { v138Size: "760x394", kitSize: "760x426", v138Sha256: "5f9162014392672304f167c8be22e2dd4477fad80f2f30f0fdb12ee579cede74", kitSha256: "8ed18ee8d2cc27968fa85f635055ce768a24e89c2bf78f29af290b48c0af05f2", changed: 65239 }, // maxChannelDelta: 255
        "w1440-dpr2-s2": { v138Size: "760x632", kitSize: "760x584", v138Sha256: "2b8869f50fb943ae5c7da084b7d4642a93168fc943cf79c6f6b0b6f60d7ed02d", kitSha256: "997981e076235573d5c08f0d0a29a3f74f8ee2520532e3eb2d21f2b098c7a5d9", changed: 100135 }, // maxChannelDelta: 255
        "w412-dpr1-s0.8": { v138Size: "392x171", kitSize: "392x187", v138Sha256: "17d9dcc3ac32dc79b2712aa5479e033c862b978bd6abe570358b49af10767b30", kitSha256: "9b5d1f6bd3968c6620fa78bb3ec4a310888b0b156552d0f109d7824729d6ab9b", changed: 14432 }, // maxChannelDelta: 255
        "w412-dpr1-s1": { v138Size: "392x183", kitSize: "392x199", v138Sha256: "697b3b4c6336933ee28e05f979b6ceea008dc2bd32be6cbe61440d0aeecc7b16", kitSha256: "cc4e8e119da2c09ac91620825f46e954c0bce250cabec52d7d16028a6a1ebfaa", changed: 15437 }, // maxChannelDelta: 255
        "w412-dpr1-s1.15": { v138Size: "392x192", kitSize: "392x208", v138Sha256: "f9bc1aef7923cb1e3f4ac96d152fad63deb75fe57fca266d7a0309b19f5038e1", kitSha256: "ff166d780651b616d268529b21eb2bfe78ad201af18d2a8947ac2ca4474d3c53", changed: 16399 }, // maxChannelDelta: 255
        "w412-dpr1-s1.3": { v138Size: "392x201", kitSize: "392x217", v138Sha256: "18d5fa86bce01903dd4415655be94403f223290533db0d4032ff73a1a0f30902", kitSha256: "45d8c541a22bfba5cc96e3e6979a8acceffd1a347aeba75aa42a47f565f0c265", changed: 18042 }, // maxChannelDelta: 255
        "w412-dpr1-s2": { v138Size: "392x320", kitSize: "392x296", v138Sha256: "3a50763edca90a906aead8418342f7b5df7d2d90fd6df02c26cdd44963051f03", kitSha256: "133ae35b6156508141227040166f901031903c83fe708f052decde91eb220031", changed: 27308 }, // maxChannelDelta: 255
        "w412-dpr2-s0.8": { v138Size: "784x342", kitSize: "784x374", v138Sha256: "0a45bd91075c20ed27afe99d000ec6601c041761326ec330f46ba67f23440511", kitSha256: "2945b3690e0f6a34d08729b8fe781202293a238e88d54e244c53c413fcb74a13", changed: 53901 }, // maxChannelDelta: 255
        "w412-dpr2-s1": { v138Size: "784x366", kitSize: "784x398", v138Sha256: "cafe1de611d38c55a5ffd2a11c02fb9fddf794b6ac5671705766f68a131e52a9", kitSha256: "e7a4debd3c405e5f0701e79c527bfa03bdaeac4dd0ca4d50efdf6fba504c4199", changed: 57966 }, // maxChannelDelta: 255
        "w412-dpr2-s1.15": { v138Size: "784x384", kitSize: "784x416", v138Sha256: "9dd2bab977f7c77a50ca0600f1236733c764e24b84e74cb31660a91a28ffbbd1", kitSha256: "bb6ffe5c6cb26e385b9479a3e4d9aa3a21448fa4e355bf4333da9625443da14a", changed: 62029 }, // maxChannelDelta: 255
        "w412-dpr2-s1.3": { v138Size: "784x402", kitSize: "784x434", v138Sha256: "5df8d23fdcce168959b5ca6530f31ebf0ed8a9afff3a7bb5a3d79377fae54730", kitSha256: "c992c53e10cd179be7a91f0a6be263d5b2e1a5c06e994e142e6dfec58e1a6ed8", changed: 66236 }, // maxChannelDelta: 255
        "w412-dpr2-s2": { v138Size: "784x640", kitSize: "784x592", v138Sha256: "768e6476a8af045fcee8f6aae852cb7d2923ed4198e973314a4bfa945489d64a", kitSha256: "7352b1649450f941600a83126d4fc7d791e91cc720971011cfcff67f15be34ca", changed: 101295 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s0.8": { v138Size: "396x171", kitSize: "396x187", v138Sha256: "b243aa90fc3c67537ee088fa5155fb07a51a8f4fe4f832115db40c91cba53f41", kitSha256: "f38655ce1e26614138964233c5288250273c66c986c852a7f9394bcd115521fc", changed: 14526 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s1": { v138Size: "396x183", kitSize: "396x199", v138Sha256: "c2dd740df52df0168f8c7f8349a18722d3f270bb5f3d110d1974fb352baa3ea6", kitSha256: "10c6d004688b88b26c946d803a6487837bae811362b212bf2649b5a5db5b54d8", changed: 15521 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s1.15": { v138Size: "396x192", kitSize: "396x208", v138Sha256: "57d691b5a541b1d90d2a31b0c71e60e022222000c8644f4039679f5e0d120b13", kitSha256: "5d5d0acf5f243eeeda117a804b2d5bc00009c188812e75313642896acbafc076", changed: 16492 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s1.3": { v138Size: "396x201", kitSize: "396x217", v138Sha256: "b7c1d6462f176d624223d6226d2873a7d0df424d5ec1db782d7fae2bfb254dbb", kitSha256: "70bc8f37b1bccdf8421ab6e1e5b1640725152c1095223281bbbeef3095238557", changed: 18150 }, // maxChannelDelta: 255
        "w412-touch-dpr1-s2": { v138Size: "396x320", kitSize: "396x296", v138Sha256: "2364335ed2868f4ad5bd1e7c12b9c8d3e768e6e372a3219afb32aea3adb28797", kitSha256: "74772c049b336a76186631c2bc9b3becab9b2bcf159f2b3b643e6ab9833a7cf7", changed: 27391 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s0.8": { v138Size: "792x342", kitSize: "792x374", v138Sha256: "e465d833f3d77f89b1bfb6f67cc88df00abf22d8f26bafb684e8b9c4e25fd422", kitSha256: "869ddf625f0b71861e0024d763b0f84ea87f2960abfbbbec01c6225bad547274", changed: 54277 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s1": { v138Size: "792x366", kitSize: "792x398", v138Sha256: "79b2cd054184f45916a707fe561ff065695cb9445e862f154da34023b3c479e4", kitSha256: "91fb1d00ed16f6f730273821a4e8626c0add518446fbdccee5fa4a825f51494f", changed: 58302 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s1.15": { v138Size: "792x384", kitSize: "792x416", v138Sha256: "eaee559fb8ce9e69a1f574552abbfc1bf548ecc77edc5ec02d8aaa6daa6398d4", kitSha256: "896d216e508b99cd092e4092ea5b365686c2e88e7fc80124ef60cc2ff932cf11", changed: 62350 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s1.3": { v138Size: "792x402", kitSize: "792x434", v138Sha256: "7c0bc24209be698f9d83b00cff0c5a76048ffb6cbd7361167f1f4e36c0cd5b3a", kitSha256: "3fd93e8486e75f9efb885f833f1febbaa6c8270df65419585825bb2afd835679", changed: 66551 }, // maxChannelDelta: 255
        "w412-touch-dpr2-s2": { v138Size: "792x640", kitSize: "792x592", v138Sha256: "d2836fcef2396e88ec78f089e983fb5ca008fd5b69ea652a08024dbce497846d", kitSha256: "417e81efa67f97f6aa430c2f7c8f1b4b15ac4e6e61c8f25f8884089a484478bd", changed: 101645 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-error-h-head-error-line-pixels", ruling: H_HEAD_ERROR_LINE, cause: H_HEAD_ERROR_LINE_CAUSE, removalTrigger: "permanent", state: "error",
      pixels: {
        "w1024-dpr1.25-s1": { v138Size: "463x224", kitSize: "463x244", v138Sha256: "e74482a52421b8c9b49962e084639245742ac5c27989a190189a8121c4826486", kitSha256: "c8132596b29bdf6cd82b4afafe09456f740f1b35333137e66383b3652be93d6e", changed: 24815 }, // maxChannelDelta: 255
        "w1024-dpr1.25-s1.15": { v138Size: "463x235", kitSize: "463x255", v138Sha256: "6c00dfa4126ea8cbf9baf8930d109bb23f72dedcde6b39bfaa1a77a2e289df3a", kitSha256: "7c8eb5eaf97eeb7a34774d3a7ee95ebeaba22f3b1cdfb0651778be7625436782", changed: 26916 }, // maxChannelDelta: 255
        "w1024-dpr1.25-s1.3": { v138Size: "463x276", kitSize: "463x266", v138Sha256: "02ad26f59e13c0793a5294f1b5ba157b2759c0758876f0f1e98854d7412b88be", kitSha256: "a9e98fab733399c856257899b0fdeb8a7c12b8ff64511e81a7b3521d910c94ae", changed: 23828 }, // maxChannelDelta: 255
        "w1024-dpr1.25-s2": { v138Size: "463x440", kitSize: "463x365", v138Sha256: "940a7628292fd90076fb1b40f9e8389b8932a5c8135fb605c9da812891b7dca0", kitSha256: "5ae6319fbace35eb0933195ab2f07ead57d317e0e1ce3732372ec7d30a5be7a1", changed: 59455 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s1": { v138Size: "555x269", kitSize: "555x293", v138Sha256: "7813938f948a365261e00a0c199e84409e56b1945021603b30bd4f6cb7ab3a50", kitSha256: "460b7482aa7bd717f108872da610a9050df4ff8721f8411485d5092900477362", changed: 34106 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s1.15": { v138Size: "555x282", kitSize: "555x306", v138Sha256: "0252c415df169a67792e49b2fb59f02a5e1f0ab93eebb940f90486e14f2ba45f", kitSha256: "1f269fe035d8b04ac680e0b4798fdb4f5a7e422eb0b49088eb4fd18c5fa6c4ee", changed: 36540 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s1.3": { v138Size: "555x332", kitSize: "555x320", v138Sha256: "cc14a6e8d4cc9d115e16880f19c274d46fb79dcfcca71d3b2dc2e3fe555c7ff7", kitSha256: "becc374982a844bdb412753436556b03cf442f73b46b50328df029df661c116e", changed: 32431 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s2": { v138Size: "555x528", kitSize: "555x438", v138Sha256: "4c252139a2ad01d69827bd376271941d632fa0445edae28ac3cc24f29a30847c", kitSha256: "cc00dab3c6708cff718b8161681e1ab8e6cab1b38afbfdfe22a48f1fd1773ac9", changed: 84257 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s1": { v138Size: "475x224", kitSize: "475x244", v138Sha256: "12f86384530f03dd6628fec8e4688edf090619c9565f3c6cf43d10cdab9a871d", kitSha256: "60d013fe10408b25b6b2f097e08042eefe12e7c82fdfcff0a2b68402d9320bfc", changed: 25244 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s1.15": { v138Size: "475x235", kitSize: "475x255", v138Sha256: "6870c7ee3230b018414e325f9b6e9a8e0ee541cbb1644ee8810b6f74875aa113", kitSha256: "d45d8bb6b7c312ea2abc0790ec546e8e7797d3553f7772c67a67b6206307a789", changed: 27348 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s1.3": { v138Size: "475x246", kitSize: "475x266", v138Sha256: "61cae3bf452e10c023b8cd01b00e8185f139646809da70e601970f41aac25284", kitSha256: "54abc7d406cca063e37580fa4e491c2f65b4f935fe3c1a4a6e0e85e720a8c53c", changed: 28167 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s2": { v138Size: "475x395", kitSize: "475x365", v138Sha256: "5b297b4ac0f0747a4543bc778b090f46e067b8c41541069aa8e52eb632c5b185", kitSha256: "097d24bd811c83a9c67543548445f5014cfcaa10a5f3a2fc6bbe1c9f6d6c435e", changed: 42463 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s1": { v138Size: "570x269", kitSize: "570x293", v138Sha256: "9d1b21cc2fe59c39bcc8335f47df9915abbf35124db7ad4f64ebb724eb7a557a", kitSha256: "d3178a68cbdc8f7a29d51449ec8f36afe2e0d01fa8435e3695b4d753e8ee1552", changed: 34745 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s1.15": { v138Size: "570x282", kitSize: "570x306", v138Sha256: "64e9c99496f02f785cc772372e01f5ad247835c61f28ac991ce5ed5ab868fe26", kitSha256: "4ec41c6900886ba07986e6ee83262d9f3217052163d3c3186c848fd4ab10f24f", changed: 37170 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s1.3": { v138Size: "570x296", kitSize: "570x320", v138Sha256: "760f19c046f4e3cdf02e5eeab80953383b4a83ab603bc2636653d0155985bd20", kitSha256: "1d771c7e7245cf988b3b0af10cf92572489a7e04a215b754043243bba53f54e3", changed: 39318 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s2": { v138Size: "570x474", kitSize: "570x438", v138Sha256: "9d5c3ef2a5500d3d6ebb6aff3c5c7c9d9a74964ca7d8c20ea89c5a8e403c7f50", kitSha256: "889b2dc36571e645cab723dfcef1e82c3dbb3bf42ec79aa57b7ead2d14891180", changed: 59626 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s1": { v138Size: "475x224", kitSize: "475x244", v138Sha256: "12f86384530f03dd6628fec8e4688edf090619c9565f3c6cf43d10cdab9a871d", kitSha256: "60d013fe10408b25b6b2f097e08042eefe12e7c82fdfcff0a2b68402d9320bfc", changed: 25244 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s1.15": { v138Size: "475x235", kitSize: "475x255", v138Sha256: "6870c7ee3230b018414e325f9b6e9a8e0ee541cbb1644ee8810b6f74875aa113", kitSha256: "d45d8bb6b7c312ea2abc0790ec546e8e7797d3553f7772c67a67b6206307a789", changed: 27348 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s1.3": { v138Size: "475x246", kitSize: "475x266", v138Sha256: "61cae3bf452e10c023b8cd01b00e8185f139646809da70e601970f41aac25284", kitSha256: "54abc7d406cca063e37580fa4e491c2f65b4f935fe3c1a4a6e0e85e720a8c53c", changed: 28167 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s2": { v138Size: "475x395", kitSize: "475x365", v138Sha256: "5b297b4ac0f0747a4543bc778b090f46e067b8c41541069aa8e52eb632c5b185", kitSha256: "097d24bd811c83a9c67543548445f5014cfcaa10a5f3a2fc6bbe1c9f6d6c435e", changed: 42463 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s1": { v138Size: "570x269", kitSize: "570x293", v138Sha256: "749c1a2cfd428ee1d5d241c53e889ed1447aee17b6356e527111c5262c97e31c", kitSha256: "d3178a68cbdc8f7a29d51449ec8f36afe2e0d01fa8435e3695b4d753e8ee1552", changed: 34745 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s1.15": { v138Size: "570x282", kitSize: "570x306", v138Sha256: "4c3bdf3958ee7b0ac3045cab6e24fa0858071763674a4ef9523c6e4aa6a65523", kitSha256: "4ec41c6900886ba07986e6ee83262d9f3217052163d3c3186c848fd4ab10f24f", changed: 37170 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s1.3": { v138Size: "570x296", kitSize: "570x320", v138Sha256: "60baa6101f02ea4c4b2410dfe25aa778316d6a7c6f6de34e58705235ab841426", kitSha256: "1d771c7e7245cf988b3b0af10cf92572489a7e04a215b754043243bba53f54e3", changed: 39318 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s2": { v138Size: "570x474", kitSize: "570x438", v138Sha256: "72bddf82881d26284271eecdd97017eab5aa52116b3254324a0b76903d273ed0", kitSha256: "889b2dc36571e645cab723dfcef1e82c3dbb3bf42ec79aa57b7ead2d14891180", changed: 59626 }, // maxChannelDelta: 255
        "w412-dpr1.25-s0.8": { v138Size: "490x214", kitSize: "490x234", v138Sha256: "205ac8e8c4ebedcbf06cf1dbcfd31db9c314b4ecc768a89ded3a88b44724be8f", kitSha256: "32614b124b5916fe19de041f0b49dbcadfada902a5ca2462b52bb76321a32ccd", changed: 24042 }, // maxChannelDelta: 255
        "w412-dpr1.25-s1": { v138Size: "490x229", kitSize: "490x249", v138Sha256: "09e5b011f6530e76b2745b6b7a6bf700a8211908cfb05588e9d8d5debd8ed800", kitSha256: "c1c20d863238c78f61d7519ea95e0937af2b084457b25c6fea2617f70236d5ac", changed: 25775 }, // maxChannelDelta: 255
        "w412-dpr1.25-s1.15": { v138Size: "490x240", kitSize: "490x260", v138Sha256: "9cfd4896d7d5be10241e4057ed9b7e1d1dbf3fd0e044639c7aa3758f0da0745f", kitSha256: "fca47eb9f7612d3ae55284bc2272d5fc2725d3230556756705c472b65b8f72a7", changed: 27864 }, // maxChannelDelta: 255
        "w412-dpr1.25-s1.3": { v138Size: "490x251", kitSize: "490x271", v138Sha256: "3e84a748544c09456e456a3683f2870899607604c70b4b501539993ebafcc7a7", kitSha256: "169704ed23578a245927f1271f7517ee97dc7e7890b7295a9f5e05bd4a16121a", changed: 28596 }, // maxChannelDelta: 255
        "w412-dpr1.25-s2": { v138Size: "490x400", kitSize: "490x370", v138Sha256: "d6b04022327f74187c7b6988bd28dc86748cfcdf7551a6ba43430e4888d64e8e", kitSha256: "0bfbc689ea52bba4e05ab712e5ef41d61ec314a5b90ca04ee6448cf103fe39dd", changed: 42992 }, // maxChannelDelta: 255
        "w412-dpr1.5-s0.8": { v138Size: "588x257", kitSize: "588x281", v138Sha256: "9a45ee0a1e1656bdfa7b38156f4ea8617d3bbb94aad4f165078ec378cf8338b7", kitSha256: "142eafd948bdbfa1bd73ea6c0025e0d8b5e31a814bf24471ec01b5bc9983eec2", changed: 32998 }, // maxChannelDelta: 255
        "w412-dpr1.5-s1": { v138Size: "588x275", kitSize: "588x299", v138Sha256: "7ab7928e3192d02170220161cbe68c894e610786f867342cd6cba734787aa9f1", kitSha256: "482c34f3760ed4dec533156b1d840e96ffefaec42593a9182cb68862e3e6f6fb", changed: 35450 }, // maxChannelDelta: 255
        "w412-dpr1.5-s1.15": { v138Size: "588x288", kitSize: "588x312", v138Sha256: "4cbb827f453ce95ca706addcef36f754f1c3b3a125bed395804edb503cca1816", kitSha256: "6c6dcf63eabed07b5c2de5fe52b2281fbdde19a92cbcad5b7c2be2b8bfd43921", changed: 37806 }, // maxChannelDelta: 255
        "w412-dpr1.5-s1.3": { v138Size: "588x302", kitSize: "588x326", v138Sha256: "c5de4c727a9fc5931da4da3ebfa688ad496c5c35c2b220159ddf4548e3f4d964", kitSha256: "b6a755861141a243ce8d1033e0bb3fb77e9c101b1694eb0db01317b23e72fcbf", changed: 39954 }, // maxChannelDelta: 255
        "w412-dpr1.5-s2": { v138Size: "588x480", kitSize: "588x444", v138Sha256: "25a098fae27ed41840935d9ac3bab0de12d7ece8bdcd796b86f38ceff647207d", kitSha256: "9c8e0666195a2fc20e27630743514278494917fce1062854a320c647ad0f45d8", changed: 60579 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s0.8": { v138Size: "495x214", kitSize: "495x234", v138Sha256: "dc1f3029e83a5910f0bffd538ee6bf6a44fc59c1e6daac27bc61aaabddef0d5b", kitSha256: "12500672b7ff8dbcd0f4f701088d2287e36ca1c97bba9f04ea276b9f73ddecc9", changed: 24242 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s1": { v138Size: "495x229", kitSize: "495x249", v138Sha256: "8430e732751ebd99e80f4cf6592287b968db88640f627c56315fc9e77f58ef1d", kitSha256: "89b9f859d7fa1bff81bc6a8e4ca6313257c28d8fb5b859f871e95ec4b11ef939", changed: 25938 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s1.15": { v138Size: "495x240", kitSize: "495x260", v138Sha256: "f15946bf477a2e7edb01160745502b3cd127e1151472856326795772bf3e2896", kitSha256: "80b95644f2089cc798310fbf3c57ad2352754dfc76ce1f32bbd57818f9ceb607", changed: 27999 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s1.3": { v138Size: "495x251", kitSize: "495x271", v138Sha256: "a097e123894da6401276fa2d7ac6afaa1cdbdc450b0f8a1681a25c5c240fe0b7", kitSha256: "5af2d32aab95350d86c6609dff18b82b1a523fe871e525dcbc30926eb16ff3dc", changed: 28789 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s2": { v138Size: "495x400", kitSize: "495x370", v138Sha256: "c0f4775c4ceac7b95d7850850f641267aea450b1ed2d5b1707dc86bcc81ba87e", kitSha256: "53814d3cd495823ebf980105632c5dfb042d37e5968387aa88367af4a8f6f98f", changed: 43188 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s0.8": { v138Size: "594x257", kitSize: "594x281", v138Sha256: "1a8beb63130a66297a45c87db6a62cdb4fd6c98527ed560d186d2c40763f1baf", kitSha256: "76805a35354e3deb2e5a54457074b33927e709d1fd721ee9042bd8de3a0160f3", changed: 33246 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s1": { v138Size: "594x275", kitSize: "594x299", v138Sha256: "06d2d3262c9c91d6edc791afe7697e88995a82d50dfd879440a0cc7f3497949b", kitSha256: "eb0d9de609084b4e0022f4b0bf0c900701923556d71ab3d374ce1a809b4841ec", changed: 35669 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s1.15": { v138Size: "594x288", kitSize: "594x312", v138Sha256: "d2e6988c5ea57df74c88fe0a34eebdaff73fe445b1c5dd9d611fc120f2f4ed80", kitSha256: "aaece7f20b1f33b9359abb2aa8673bb6f4df3a189ce18f591a45370890f36e60", changed: 38017 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s1.3": { v138Size: "594x302", kitSize: "594x326", v138Sha256: "7dd74829f74971459738739ec8b8f759d50792397c876c069b84dbbd30a60894", kitSha256: "efd707834798c3ea1cd181d5a0c5b07eb3fe908a9c4cb6c160a0e3c191938b1d", changed: 40189 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s2": { v138Size: "594x480", kitSize: "594x444", v138Sha256: "15ca8343c9446aace16f676c93291750edf15e8eb47592c4e611c28a9ad98082", kitSha256: "57d6a9cd9bdbbf949472b93ff6a4f60cb617cfbc03a1b5e8ed2774ec197614da", changed: 60811 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-empty-h-head-line-pixels", ruling: H_HEAD_LINE, cause: H_HEAD_LINE_CAUSE, removalTrigger: "permanent", state: "empty",
      pixels: {
        "w1024-dpr1.5-s1": { v138Size: "555x309", kitSize: "555x297", v138Sha256: "e1de3b657b8e1384598c66486e5ec51934432ff703afab27ac0d3eb3bab381dc", kitSha256: "12cbb827623fa4678bfdfb3f6382ca51955ab69b14085c21557abcfa5ef29d93", changed: 16138 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s1.15": { v138Size: "555x329", kitSize: "555x317", v138Sha256: "1d5237a01dbda7b279a22ea3a1064725cec5e9c5b57df53743c43ed0e0f55582", kitSha256: "90755292951439162ffb59465321bfdd7d435ad20fcc4e22a710ca521acecdf6", changed: 17515 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s1.3": { v138Size: "555x350", kitSize: "555x338", v138Sha256: "a576d4567753385b40a250f1ae46e9ebd079ba9c0f8c00647dce692210e19773", kitSha256: "40bc97f54eaf82d671723a6cfe099d0645974f31b7eb2580f17528e6237347db", changed: 18802 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s2": { v138Size: "555x443", kitSize: "555x431", v138Sha256: "8d2ae89ab5131afc388328334e3a188528bfbf44f8de6ef2ca13929085598746", kitSha256: "8ac0bc19e1dea3545e8e862bdbfb9aaa85de077f16087d8c826edb4abd7429e5", changed: 25234 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s1": { v138Size: "475x258", kitSize: "475x248", v138Sha256: "a234b3be5f1f32c21f1ccb37f10f1ab552e08379d30580f86bbd0e28741d8054", kitSha256: "1a06647934fb6f5df2a2cdf6e9b28e1a24c77af4e1707a0395470e9c2b5d9573", changed: 12311 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s1.15": { v138Size: "475x274", kitSize: "475x264", v138Sha256: "6a710c2679e72c4f13a6c765d821f281f5e0033bbc3a447ab2d58045e0369311", kitSha256: "d31425d983422e0c5d188e206e2e3a32c3e89c7b15abe701726027679c08bdb0", changed: 13214 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s1.3": { v138Size: "475x291", kitSize: "475x281", v138Sha256: "71237e9c927f5176ec105954806bcc9bbed13bd024a70eb4e0a0a75fd0a87727", kitSha256: "f89f177021d2c458ab3467f9f1f8b91ffb0cbc766ecec5b4ef4aa50987f030d8", changed: 14580 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s2": { v138Size: "475x369", kitSize: "475x359", v138Sha256: "3cb9e3be8e28f7d8d1632765a840d9a6ab274a1dee84b53c5c6ff2120b0a01d8", kitSha256: "aa372883c8a0af92761930fc8a58251c5a01d7d1f3bf2979271e1b75bcd1f1e4", changed: 18714 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s1": { v138Size: "570x309", kitSize: "570x297", v138Sha256: "b45617e58eb8c9b9a4217f614824f71846fa8c108bbb3c80d50b2a90909e0991", kitSha256: "b9e3f144ff2fa224fa1401de181ae9c783c415f6840499e17d1a354982ea938b", changed: 16389 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s1.15": { v138Size: "570x329", kitSize: "570x317", v138Sha256: "4c0897ff7a14ea0c25d71ab7863e19ef2947a3e25986ad62666ef6bcb2e137b1", kitSha256: "38554c042e6912a4316a3ecda22879decf038a82ceb142ef63d0c6434b59cbd3", changed: 17766 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s1.3": { v138Size: "570x350", kitSize: "570x338", v138Sha256: "8534b558af43171b98452064651a0bcac9bd1079d2d8dde14934c0a93c684bf4", kitSha256: "9b6b6715217b53e32f01f706b8b2c36236b58d1f88a2fcfba57d2d320cceb1a2", changed: 19068 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s2": { v138Size: "570x443", kitSize: "570x431", v138Sha256: "42c157a0fd79f7925dd844388964fe5f2d1277f81dbabe07366097534db2572e", kitSha256: "6fb8629948d03b7c79e57754a08a63156fd5f65186d7f0285e0d4ece67cf85bc", changed: 25500 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s1": { v138Size: "475x258", kitSize: "475x248", v138Sha256: "a234b3be5f1f32c21f1ccb37f10f1ab552e08379d30580f86bbd0e28741d8054", kitSha256: "1a06647934fb6f5df2a2cdf6e9b28e1a24c77af4e1707a0395470e9c2b5d9573", changed: 12311 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s1.15": { v138Size: "475x274", kitSize: "475x264", v138Sha256: "6a710c2679e72c4f13a6c765d821f281f5e0033bbc3a447ab2d58045e0369311", kitSha256: "d31425d983422e0c5d188e206e2e3a32c3e89c7b15abe701726027679c08bdb0", changed: 13214 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s1.3": { v138Size: "475x291", kitSize: "475x281", v138Sha256: "71237e9c927f5176ec105954806bcc9bbed13bd024a70eb4e0a0a75fd0a87727", kitSha256: "f89f177021d2c458ab3467f9f1f8b91ffb0cbc766ecec5b4ef4aa50987f030d8", changed: 14580 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s2": { v138Size: "475x369", kitSize: "475x359", v138Sha256: "3cb9e3be8e28f7d8d1632765a840d9a6ab274a1dee84b53c5c6ff2120b0a01d8", kitSha256: "aa372883c8a0af92761930fc8a58251c5a01d7d1f3bf2979271e1b75bcd1f1e4", changed: 18714 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s1": { v138Size: "570x309", kitSize: "570x297", v138Sha256: "b45617e58eb8c9b9a4217f614824f71846fa8c108bbb3c80d50b2a90909e0991", kitSha256: "b9e3f144ff2fa224fa1401de181ae9c783c415f6840499e17d1a354982ea938b", changed: 16389 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s1.15": { v138Size: "570x329", kitSize: "570x317", v138Sha256: "4c0897ff7a14ea0c25d71ab7863e19ef2947a3e25986ad62666ef6bcb2e137b1", kitSha256: "38554c042e6912a4316a3ecda22879decf038a82ceb142ef63d0c6434b59cbd3", changed: 17766 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s1.3": { v138Size: "570x350", kitSize: "570x338", v138Sha256: "8534b558af43171b98452064651a0bcac9bd1079d2d8dde14934c0a93c684bf4", kitSha256: "9b6b6715217b53e32f01f706b8b2c36236b58d1f88a2fcfba57d2d320cceb1a2", changed: 19068 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s2": { v138Size: "570x443", kitSize: "570x431", v138Sha256: "42c157a0fd79f7925dd844388964fe5f2d1277f81dbabe07366097534db2572e", kitSha256: "6fb8629948d03b7c79e57754a08a63156fd5f65186d7f0285e0d4ece67cf85bc", changed: 25500 }, // maxChannelDelta: 255
        "w412-dpr1.25-s0.8": { v138Size: "490x240", kitSize: "490x230", v138Sha256: "c1998a7a9c3cf0dfe68c0a38563ffb5a3dd90bd410faa77f51b45820c8b06ebb", kitSha256: "e9a4c8bc4d2cdd7805a55ae95e0c73279eebb8b69936d7d8583b1357e5aa9181", changed: 11197 }, // maxChannelDelta: 255
        "w412-dpr1.25-s1": { v138Size: "490x263", kitSize: "490x253", v138Sha256: "71194ff09b514780daa4fc5763adb22efcbd644fd8cefd26e7edadb0ae328348", kitSha256: "d8fddd6e1134832114edd8dc355886b64ecbcbad205b5947766f00a9217e6bda", changed: 12541 }, // maxChannelDelta: 255
        "w412-dpr1.25-s1.15": { v138Size: "490x279", kitSize: "490x269", v138Sha256: "1de09e7cf810529f5e7b707398d1bf2d5f5969ca28259b493452cbe75bceed4f", kitSha256: "3d0d2b9a1ad68544fd122331cb9c47659c9abde030a5befa49ad5206c0368fa0", changed: 13443 }, // maxChannelDelta: 255
        "w412-dpr1.25-s1.3": { v138Size: "490x296", kitSize: "490x286", v138Sha256: "17e50f505ff9084f983231e85010470004ed86eccbc07ba07cb42e0274bc35ea", kitSha256: "2763cb325586ba82bfdfaaef23c949cba0da4d5ee1c4f1854857b3ce52ff8bb8", changed: 14825 }, // maxChannelDelta: 255
        "w412-dpr1.25-s2": { v138Size: "490x374", kitSize: "490x364", v138Sha256: "e4c5c1a2ec4a87c8d9d45965816f3beb2c376d5d31aad175a9577cf6f4e496fb", kitSha256: "ac4f6544692e85618845ff3f8fcef3008058f8d04b71cc1619df6e74a96b2ed1", changed: 18943 }, // maxChannelDelta: 255
        "w412-dpr1.5-s0.8": { v138Size: "588x288", kitSize: "588x276", v138Sha256: "f02b304e85754aa6d5b3f8cfc28f9776e6bf0bc46420af246fdb2f35615f20ba", kitSha256: "7624eca98f21d80af4bee0e662d9384f7f7768a29adf91d6183d8e3787a51f60", changed: 15123 }, // maxChannelDelta: 255
        "w412-dpr1.5-s1": { v138Size: "588x315", kitSize: "588x303", v138Sha256: "a20d376edd8fee4da9947aab55a2641d59c2df127939b0754b38fe9899ecfe89", kitSha256: "ec485da4ad787b42570b662343a753d74a773e277be612293ac3888156a1521a", changed: 16695 }, // maxChannelDelta: 255
        "w412-dpr1.5-s1.15": { v138Size: "588x335", kitSize: "588x323", v138Sha256: "3207e85c29a0a08978bb91e95370558db727c161a867862cbae8bd87cc45fecb", kitSha256: "1b102cca1029ff02c6de11570d769e23ef4a506edc0fba8f0fa57cbe26411c07", changed: 18072 }, // maxChannelDelta: 255
        "w412-dpr1.5-s1.3": { v138Size: "588x356", kitSize: "588x344", v138Sha256: "f4fcf9591e2c54762f914a84e6ba2d775a2ff23f61a48c63798aa4f50985dde8", kitSha256: "251f8f7afb047e79c009eeaa6da1e60f46337ee23a5f938f2009e959c8106db0", changed: 19392 }, // maxChannelDelta: 255
        "w412-dpr1.5-s2": { v138Size: "588x449", kitSize: "588x437", v138Sha256: "7ed158a7f7e92b2d3bf324ccca39d74ac127f0e104bd8a6677a9fa029e8dae78", kitSha256: "e6a4556d48737279bfb4648d7ecf7f3508c382f39eb9f000d299552e1520c895", changed: 25286 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s0.8": { v138Size: "495x240", kitSize: "495x230", v138Sha256: "1fc3ab86d448bfffa961c7b91c17a2059c294f07c3c4d9e0a3fb789e5b433dc0", kitSha256: "de6bcd6f78f1787dfdddb66559397b86adc87801e6e00fef916f2e645bca2837", changed: 11272 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s1": { v138Size: "495x263", kitSize: "495x253", v138Sha256: "c37a52490f83d3eb5bb00d2eeebc4aac7a9cd876551e3106eb38dc609abd223c", kitSha256: "43a860c927248da3269370f64b02445802ccddd36aa8a11f3a3fd90b0c2851c1", changed: 12611 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s1.15": { v138Size: "495x279", kitSize: "495x269", v138Sha256: "e38690da8c5cec23b965939886d1fc6d8b20004f55974d3ca34d37e7fa75ce9a", kitSha256: "fdbbaa5aabee6ff0a2958bc96c38a88ccd9487c5c84f2d53b2645f2fa232d89e", changed: 13514 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s1.3": { v138Size: "495x296", kitSize: "495x286", v138Sha256: "cf2c1ea31818fc36362057df98d6cc13447a358172b5d04e28407cd9525b9222", kitSha256: "dc49a8b0470822e9e819ce18d1b2147797fec8ead659b55e7961dce4951c19a9", changed: 14900 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s2": { v138Size: "495x374", kitSize: "495x364", v138Sha256: "3a9b18b1a1958b3a09a9e6bc7373bddd80f4e89b5cff6d5c0a9e535266c90ad1", kitSha256: "dea2d00ac357f84b7359a2f4a1ae7db3fc2aa90948cb50889053eb08ba6ecef4", changed: 19014 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s0.8": { v138Size: "594x288", kitSize: "594x276", v138Sha256: "90e595a8fd71da780a1bb12a22b3b52669b5791be7ead183f899e4d4f6c735d4", kitSha256: "8d4961a2bae08624180f2975de085b94bc758a336abfa8c83bba9e3d7f6d540d", changed: 15225 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s1": { v138Size: "594x315", kitSize: "594x303", v138Sha256: "cc7bc7c36cf6139a0564f1e0d7d2285ab9cac5339570c35a97a52e7e46d18ff4", kitSha256: "3ce7f9948defbb29c831f1c57ba4062f1378d99da11a12ed6c89e4f116e1e9c9", changed: 16797 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s1.15": { v138Size: "594x335", kitSize: "594x323", v138Sha256: "f6cafeda7a1a5d795d89c527075982367495a8163206f7b6fcf685275a1df8e6", kitSha256: "ab937cac59ee8fa838bec1be1fa817c45979ed5abda3bbfb423177c600a04ee0", changed: 18174 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s1.3": { v138Size: "594x356", kitSize: "594x344", v138Sha256: "fedbc808476cb447ac2aee38ed216229e71c8099a61a4d8e6b46e928013345f3", kitSha256: "39716d57f2c021ed090227c14fd951c7a773b661a787c4941de3f33e715dac55", changed: 19500 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s2": { v138Size: "594x449", kitSize: "594x437", v138Sha256: "229350b867d7527b291c0ce4c6838e1c263a8cc2ff3da0577ee5f38abc67f556", kitSha256: "b58cd213803ceaf7e7ab1fccae8cd0690326ed94d7cb97a63d7340633c029b7d", changed: 25388 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-live-h-head-line-pixels", ruling: H_HEAD_LINE, cause: H_HEAD_LINE_CAUSE, removalTrigger: "permanent", state: "live",
      pixels: {
        "w1024-dpr1.25-s1.3": { v138Size: "463x301", kitSize: "463x291", v138Sha256: "e0d92c98091f15a214fa2a9df30afbddfd89034feca9eff1bcb5668a3623a2a3", kitSha256: "b2c73ffd927f1c5c57e6414d91428ec9cc42bd4ef1b821c6be34f5d2b4b268ab", changed: 26308 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s1.3": { v138Size: "555x362", kitSize: "555x350", v138Sha256: "3431556f4391a5c9c933179e0aa2da0dff7de526ef59b10a2b8e029e27847817", kitSha256: "1414f903038aa205f3c2d191de4363edbed6b9cbe18d305db9e9ff11e8e6a298", changed: 36399 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s1.3": { v138Size: "475x301", kitSize: "475x291", v138Sha256: "7220ac39bd8e4074c68f1855d8642f86bd0e1a73053d8d37b01cdac4c1bd908b", kitSha256: "2aa093f6b37a84a29e4790d868e820e9815295ea302346fc741a72c608455468", changed: 26502 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s1.3": { v138Size: "570x362", kitSize: "570x350", v138Sha256: "ea307f2716f59c55325d0e090dc361a6ca6ae40683826566cda089441088c926", kitSha256: "e86d55a6fa81401f5e7d7847928505105666f8ad0d7cb519c2f9a714e5542e7f", changed: 36669 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s1.3": { v138Size: "475x301", kitSize: "475x291", v138Sha256: "a7cb0abd819af0a761fe98a670ba0f640e482abff23ea08328abaf8ef0683850", kitSha256: "06df31884afebc299d291b6c60f9e6348a3933e7f5719a76f393d12aa4b4200f", changed: 26498 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s1.3": { v138Size: "570x362", kitSize: "570x350", v138Sha256: "16f63980cae5841fa925164394133ad8bb6b150e3b71139b732c6bff8412ac43", kitSha256: "093e6041ee4d4cf3bb8e7ceacc56d3b77e345462972405e781611fadc1787aa2", changed: 36671 }, // maxChannelDelta: 255
        "w412-dpr1.25-s0.8": { v138Size: "490x251", kitSize: "490x241", v138Sha256: "edf6a8387912932c8ec6c90f33f9496f911b624c4281cd86dc87fb81c6f58252", kitSha256: "5046b1ab041d46a9bc4cee0bf79726720c5d28211f73ce8fa6b2b1029b246083", changed: 18936 }, // maxChannelDelta: 255
        "w412-dpr1.25-s1": { v138Size: "490x271", kitSize: "490x261", v138Sha256: "9699e87f260ff5378b8db61e8825f0e28a15ae861597c250d7959d43e4dab896", kitSha256: "b542fd3f50ce624e69dc47be0f964120698d530214bc194de27e33eeec0fa5b3", changed: 21900 }, // maxChannelDelta: 255
        "w412-dpr1.25-s1.15": { v138Size: "490x286", kitSize: "490x276", v138Sha256: "bbb49d43a61df697ec291e0bab60e793c490bd621a3cc867c24f4bc5400b70d9", kitSha256: "a1c72ab495fff5ede4ad13700c67aa94439625f65d00d693616ddb3e954c3547", changed: 24126 }, // maxChannelDelta: 255
        "w412-dpr1.25-s1.3": { v138Size: "490x301", kitSize: "490x291", v138Sha256: "33b48bf4db3605408f278d715a6538f431600a76f78eed6627ce4e59d33853ac", kitSha256: "52e13b5eb0070e26b60546644cc3914e6d6435c0ef202df2232a5fc1df420b98", changed: 26742 }, // maxChannelDelta: 255
        "w412-dpr1.5-s0.8": { v138Size: "588x302", kitSize: "588x290", v138Sha256: "6b73cede1fcaf0b310edd99e729faa0584a7bf8674820a6f6fdd25c653ba3455", kitSha256: "a275bae03478c321721486238ecfda7c31817ede345d2667380db0a72cf87f06", changed: 26110 }, // maxChannelDelta: 255
        "w412-dpr1.5-s1": { v138Size: "588x326", kitSize: "588x314", v138Sha256: "a95b190505760cfd1b4015acdbe30c9d29d51ada2f35dad2308d8c2aeb3551ed", kitSha256: "f85a28c2ef203c2c4191ea0a1459a03afc0ccea6503cf01bab1e2a2593de2931", changed: 29753 }, // maxChannelDelta: 255
        "w412-dpr1.5-s1.15": { v138Size: "588x344", kitSize: "588x332", v138Sha256: "0f8911204bb5f23ea976f15bbc87b32778160115527190e06766fcbb6b860f84", kitSha256: "2365cd5145bdd8329b41bcc9230885c16ca2b1c46d4b9988d54b44ce957ff985", changed: 33047 }, // maxChannelDelta: 255
        "w412-dpr1.5-s1.3": { v138Size: "588x362", kitSize: "588x350", v138Sha256: "bb910bd4ed9aa09fc0da88d0e2ffc4809666186702589d047d10d3704e423737", kitSha256: "d7daf013e872914bfd9ed755dd1d023540f6d0725f5be9215177e182e7364b19", changed: 36993 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s0.8": { v138Size: "495x251", kitSize: "495x241", v138Sha256: "485f39d2f62f859d07008b51338ec3075d4414777ce5b41a0cb119a94d917c68", kitSha256: "aa045791b97f8f2eaf33df7c35bdaf61e129d0a1f402186e90f94e8a6a5cbb82", changed: 19014 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s1": { v138Size: "495x271", kitSize: "495x261", v138Sha256: "6781dfeabc259e481dc3071390e4d7b49893d0a66fd329dc9980c3131b513cfe", kitSha256: "a706d278f643c01653bde73b757e08e1e64ab71ecbdefbdaee377ad978870c63", changed: 21972 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s1.15": { v138Size: "495x286", kitSize: "495x276", v138Sha256: "12133bf334df0c5ef5e6f645cfc2925286b1d6e60c80132f2b61292c78e58701", kitSha256: "bb8f85d0c1bc384bc7fd73412764a110e6f1e40ba3faa0cadc775de1c4541da0", changed: 24199 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s1.3": { v138Size: "495x301", kitSize: "495x291", v138Sha256: "1560bec3898ba03e59948d00ed248db6638466d7c8281e2db3ae11f50fbc94b6", kitSha256: "78a6d5ec852e590d6bdb3e7851b8ab0ea7d87c6bfb03e584252223747f13065d", changed: 26824 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s0.8": { v138Size: "594x302", kitSize: "594x290", v138Sha256: "d80fa85ed0b7ad433681ad2fee2af3b06371562414f7c6ad84237daf0d18c202", kitSha256: "968a0c747d6293ca3e2807621e6948964089b09561fac57c8c1831b474468dff", changed: 26216 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s1": { v138Size: "594x326", kitSize: "594x314", v138Sha256: "50adde0ae1c8cdc5e6f65a94900d3a3bf2a4578cf7166e13b2d8e682f9a0d9e7", kitSha256: "18f20185335297e947256297404867cf713b461b6ede4a5a06580fb544bf6d62", changed: 29854 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s1.15": { v138Size: "594x344", kitSize: "594x332", v138Sha256: "e630422e640c9a310a0b699e1ddbafadebedac3b5a5e7e7f71d06b60f129c3a2", kitSha256: "772add94d3e439a1370cb0131757491a2f06a9b00a1e676552043cb04a222845", changed: 33149 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s1.3": { v138Size: "594x362", kitSize: "594x350", v138Sha256: "293653517a054b5928a345423fc8f7fc296bbb113bc6d95c75d786457a09b57b", kitSha256: "6e1ac7871950eac12d876cd82581ceacb11a990d312ab541a1d3962d2ab9851c", changed: 37101 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-loading-h-head-line-pixels", ruling: H_HEAD_LINE, cause: H_HEAD_LINE_CAUSE, removalTrigger: "permanent", state: "loading",
      pixels: {
        "w1024-dpr1.25-s1": { v138Size: "463x135", kitSize: "463x125", v138Sha256: "e4b87a38c0ae3a23c9a43ba488aa95b2e61c006fe214831a0bbd2a8d7a75ca48", kitSha256: "091cf5fad2883c0ed7d662e0ec35a0ea972eccc444655d8d0805ffad742d7269", changed: 22903 }, // maxChannelDelta: 255
        "w1024-dpr1.25-s1.15": { v138Size: "463x139", kitSize: "463x129", v138Sha256: "ccc46a29ee31e849268f2f733691d77b1e918036270c99d37a3610cad0d07f03", kitSha256: "88f724bd7155d5911eaf99f43d91324a3d788d20d5fb3590488c43c6a18be1cf", changed: 22899 }, // maxChannelDelta: 255
        "w1024-dpr1.25-s1.3": { v138Size: "463x144", kitSize: "463x134", v138Sha256: "e44b5c398640709f534c5568137f7d94cab984a353e10e32329a423d9656b89b", kitSha256: "6233c1e51fb5f1eccb5a2822b7bacf4e02df78da94dcc70b7db4f087acea0f93", changed: 22568 }, // maxChannelDelta: 255
        "w1024-dpr1.25-s2": { v138Size: "463x164", kitSize: "463x154", v138Sha256: "67feae092cbb5deb60fa64056ddc6585a9429e5cbb3a6c782f054570405c8f48", kitSha256: "9afeaaff00a778d13a0df23a46bb523b308cd8dac30646a7d6e381e23f13ba34", changed: 22899 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s1": { v138Size: "555x162", kitSize: "555x150", v138Sha256: "60b872735719101915ea573d428041a5bc67428beebdcf6a9563cc0bbd506d52", kitSha256: "699f8c4df86ed83f3581b504604eeda30a8f09ad3a2ff0ffad94dd5c6c8d14b6", changed: 31477 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s1.15": { v138Size: "555x167", kitSize: "555x155", v138Sha256: "bfd3b9cecb98fb554a19605de727fc3783df6503d6d419c48c88cb1f6bc9d75a", kitSha256: "9193bc96b9dafb05886ec0789a0e96021ded86433d493e74a278f80d252161a4", changed: 31474 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s1.3": { v138Size: "555x173", kitSize: "555x161", v138Sha256: "ddc2362a85632edf282c4b2cac42cffc528dc9e9003e6bbfecbaa9657ff29556", kitSha256: "b4be3f59ae5455702513df09b19047ea2010e0789702bea4b457e39cebd92db2", changed: 31421 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s2": { v138Size: "555x197", kitSize: "555x185", v138Sha256: "4483b31107c2758fed427590a879fa2c5b9483c9071dd95004d058c8668fd1a4", kitSha256: "9dba13ced4f84aa58155cb86579917c20807b0dae804c5f4a974427a997438a4", changed: 31417 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s1": { v138Size: "475x135", kitSize: "475x125", v138Sha256: "f8f737805e0e836cbdb3e8367594986804bc41ed2c68a2bf6ef35fa5724649a0", kitSha256: "d199625e17b902956b2623be3df6d3a519421e6e754b71899be0f8f0837a188c", changed: 23573 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s1.15": { v138Size: "475x139", kitSize: "475x129", v138Sha256: "67bd55ef872beff61aaeb52b2abc3a00f553bdd5e43a36fc13376bc9c60ceeff", kitSha256: "9cd1d6b297fd08355ddab959bcec679ce9bc798c047c69eb182ac378e86012f1", changed: 23569 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s1.3": { v138Size: "475x144", kitSize: "475x134", v138Sha256: "d9298a3eb10b04493608a2359339d46098d32cad6ca2afef5a3e22426d9ba9bd", kitSha256: "93b8f1d92dddd8e3b595a61599ba8afc9555e65294cc17929f67cc01a74ccbde", changed: 23225 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s2": { v138Size: "475x164", kitSize: "475x154", v138Sha256: "abf859e344fd19c7ff89a6ea78f88337dfecd8f7055c37b6c5814ed64c04e1c0", kitSha256: "387d88f71fcb8b5640f8103b96a72c5812d4af646f83f7c3f1f91c952ea09188", changed: 23569 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s1": { v138Size: "570x162", kitSize: "570x150", v138Sha256: "57011207449437c9bd63267139fa99eaed16f594e64351ce7ae72cb4056cb847", kitSha256: "e27756ef70b72c3dc0f2f85595bff3b4ccbe451c7bfc7a81d9970c512be32c95", changed: 32411 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s1.15": { v138Size: "570x167", kitSize: "570x155", v138Sha256: "03d68925f7e9b0858a78ce774f50075559174b3e55cfe2fd287c3fe4da69232f", kitSha256: "9041a9a68868fedd4fdd74a6cbfa51c4214b870ddbc0b848b010ac73e117d4b4", changed: 32407 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s1.3": { v138Size: "570x173", kitSize: "570x161", v138Sha256: "307d2735f287c5661d69957b968e91c29b38284b7df4b9f99ea7b202681c9a8f", kitSha256: "f1579fef540838afae9f07d342b8567fb86f9c94549e0a569676d4b1d6bbac19", changed: 32349 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s2": { v138Size: "570x197", kitSize: "570x185", v138Sha256: "0ca3af81f389c78c87fab227e8a4352d7ccc46bd766968416cf16f71495dc15f", kitSha256: "9e4dd3e73de6554f5242f54d42bd368caef40c945b34d55526d08c8531064375", changed: 32345 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s1": { v138Size: "475x135", kitSize: "475x125", v138Sha256: "f8f737805e0e836cbdb3e8367594986804bc41ed2c68a2bf6ef35fa5724649a0", kitSha256: "d199625e17b902956b2623be3df6d3a519421e6e754b71899be0f8f0837a188c", changed: 23573 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s1.15": { v138Size: "475x139", kitSize: "475x129", v138Sha256: "67bd55ef872beff61aaeb52b2abc3a00f553bdd5e43a36fc13376bc9c60ceeff", kitSha256: "9cd1d6b297fd08355ddab959bcec679ce9bc798c047c69eb182ac378e86012f1", changed: 23569 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s1.3": { v138Size: "475x144", kitSize: "475x134", v138Sha256: "d9298a3eb10b04493608a2359339d46098d32cad6ca2afef5a3e22426d9ba9bd", kitSha256: "93b8f1d92dddd8e3b595a61599ba8afc9555e65294cc17929f67cc01a74ccbde", changed: 23225 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s2": { v138Size: "475x164", kitSize: "475x154", v138Sha256: "abf859e344fd19c7ff89a6ea78f88337dfecd8f7055c37b6c5814ed64c04e1c0", kitSha256: "387d88f71fcb8b5640f8103b96a72c5812d4af646f83f7c3f1f91c952ea09188", changed: 23569 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s1": { v138Size: "570x162", kitSize: "570x150", v138Sha256: "57011207449437c9bd63267139fa99eaed16f594e64351ce7ae72cb4056cb847", kitSha256: "e27756ef70b72c3dc0f2f85595bff3b4ccbe451c7bfc7a81d9970c512be32c95", changed: 32411 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s1.15": { v138Size: "570x167", kitSize: "570x155", v138Sha256: "03d68925f7e9b0858a78ce774f50075559174b3e55cfe2fd287c3fe4da69232f", kitSha256: "9041a9a68868fedd4fdd74a6cbfa51c4214b870ddbc0b848b010ac73e117d4b4", changed: 32407 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s1.3": { v138Size: "570x173", kitSize: "570x161", v138Sha256: "307d2735f287c5661d69957b968e91c29b38284b7df4b9f99ea7b202681c9a8f", kitSha256: "f1579fef540838afae9f07d342b8567fb86f9c94549e0a569676d4b1d6bbac19", changed: 32349 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s2": { v138Size: "570x197", kitSize: "570x185", v138Sha256: "0ca3af81f389c78c87fab227e8a4352d7ccc46bd766968416cf16f71495dc15f", kitSha256: "9e4dd3e73de6554f5242f54d42bd368caef40c945b34d55526d08c8531064375", changed: 32345 }, // maxChannelDelta: 255
        "w412-dpr1.25-s0.8": { v138Size: "490x134", kitSize: "490x124", v138Sha256: "01c81af1c7d7b1e2a208da3a0fa30dfbcf2a8e6ebe1333292e38bd43f5c2ae17", kitSha256: "64e1623bb5810b8f6dcdca00b4a931fd83a171d5603ac9ecde0b15ed7cee6c8c", changed: 24361 }, // maxChannelDelta: 255
        "w412-dpr1.25-s1": { v138Size: "490x140", kitSize: "490x130", v138Sha256: "ddd24f9cff2c8525a1e5bc8a8524760a3a6cb11cf5bb5577a04afc30a9656679", kitSha256: "14b11c6ce64e567ad577ccfd1fc28a20e409cd6ebd431d2e55b1918ca18da758", changed: 24365 }, // maxChannelDelta: 255
        "w412-dpr1.25-s1.15": { v138Size: "490x144", kitSize: "490x134", v138Sha256: "3e47b41db2d11615174e9d51e541b552a109d48af1c86c44ccbda099d163d8c9", kitSha256: "8d6c27426dd954959372efd5394dc820f9b44755715a7a73c80828c33bb4d600", changed: 24362 }, // maxChannelDelta: 255
        "w412-dpr1.25-s1.3": { v138Size: "490x149", kitSize: "490x139", v138Sha256: "74e1fc16939c70c9ab4568179e7a007cb6fd9b2ebdfb83f2df26a77a19fb64f7", kitSha256: "953d11db4be84e90c33646733f74c4dac110afd91c0b953e374cb00b9c4d97e7", changed: 24010 }, // maxChannelDelta: 255
        "w412-dpr1.25-s2": { v138Size: "490x169", kitSize: "490x159", v138Sha256: "60090e8913345e5cb28e388b0a5e1ad0a9a374c82e5d4567122c80644af02cad", kitSha256: "31089e484e3a120fa93a56bdc984a40bddaf449076b9cb13fa1765dbf8c0cccd", changed: 24361 }, // maxChannelDelta: 255
        "w412-dpr1.5-s0.8": { v138Size: "588x161", kitSize: "588x149", v138Sha256: "6b47ed0391ab6bcc2df1f7ab4f27e16bdce3e65eb695423c6b5666f0bc74d976", kitSha256: "e68b837074c7bb330a746f6e028852361141172e5c30f83b8c8792427b891e10", changed: 33496 }, // maxChannelDelta: 255
        "w412-dpr1.5-s1": { v138Size: "588x168", kitSize: "588x156", v138Sha256: "c0e757d20b7e13254e3e9adf818f89d519cabc9a723de9e5d73e49ddd04132ec", kitSha256: "90a9b9edd29fa314ad1cdff5b14c78cf5a781c0577269c643dd23f61c1f9df92", changed: 33500 }, // maxChannelDelta: 255
        "w412-dpr1.5-s1.15": { v138Size: "588x173", kitSize: "588x161", v138Sha256: "0910d96da79e110d2511ecb4c64b9ab514df2e652eace1e04b4e379b4dc7bd69", kitSha256: "cafa21eb68b8f33c9d6d4b649c0cfe0674affa0063a929c9249b682fa5cec9ca", changed: 33496 }, // maxChannelDelta: 255
        "w412-dpr1.5-s1.3": { v138Size: "588x179", kitSize: "588x167", v138Sha256: "5ff66719a6940ac9c18e6028ee319595c805b8ca6b4a03181025df0337e8187b", kitSha256: "9dbe7b0467711a6919bbc10947f306fdd718f3d210762f12bd570592379a0c58", changed: 33435 }, // maxChannelDelta: 255
        "w412-dpr1.5-s2": { v138Size: "588x203", kitSize: "588x191", v138Sha256: "4325ccf8764629a1bc97c9b242594825555e4c71f45ad1f6de0cdba6422b5033", kitSha256: "55c114e49660b2a4d3dc5bb1f234cc3e1df593fb46d660596d5a1eecf0ef5923", changed: 33496 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s0.8": { v138Size: "495x134", kitSize: "495x124", v138Sha256: "8989b54d5da4761e6d08be89f9ef8bc53eb8f3469754febfafe91995b37c9ba7", kitSha256: "072e272157a5d8a8e0360e1da945387e4efe19cc3219ba33ba141b3ce54491f3", changed: 24616 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s1": { v138Size: "495x140", kitSize: "495x130", v138Sha256: "901db148c8fcbcb871ccb6f18a62ba5f265271e3cf3ff6d69afbc1e54fc3405a", kitSha256: "42f3891346cf4771932b0a1445850b7b9993b57f5714f6472bd574996caea97f", changed: 24620 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s1.15": { v138Size: "495x144", kitSize: "495x134", v138Sha256: "d1d9dbc4320e4bf0904902467002eb71c2e27dd2c2d6c47b263e838a3ab7da96", kitSha256: "b65c811015d3132c28fc49eb69cb3bde61b83944859437395a84a7cc8c0024b1", changed: 24616 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s1.3": { v138Size: "495x149", kitSize: "495x139", v138Sha256: "4939f307bebfa72ceecc0d1130d87b40acb062ba9deceaa080ab50ab4ffe6ca2", kitSha256: "ff3267158f7e1b7a7f4224b63ac9a501abc0e9501e153f328d8f36a939a11917", changed: 24255 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s2": { v138Size: "495x169", kitSize: "495x159", v138Sha256: "150ceaf4d8c58c240a5babd65eb89466cdbe8b3c9f88c2f1a2b36fea2cafe2af", kitSha256: "b58f0006f2648de8c6c19bdb7cabf7f726bda0eb9c02c8b1e796b15d47277ee6", changed: 24616 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s0.8": { v138Size: "594x161", kitSize: "594x149", v138Sha256: "93b90ff9ccf8a22a11bb731b06b718bddceeffe94bd296a32990bf68a410363e", kitSha256: "69d9b21b9db62b897640968f8a91f7c37d63af3ebfe0ac901b8519634b3eebba", changed: 33844 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s1": { v138Size: "594x168", kitSize: "594x156", v138Sha256: "4ed1500fdd3a9687aab8bf064490ca4f091f31e38d1a43f4d2fc360742397074", kitSha256: "e27179d22c7f117eb34e5402568a447bc50476f2f326e2a5e707311e61311ae5", changed: 33848 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s1.15": { v138Size: "594x173", kitSize: "594x161", v138Sha256: "ae5ffadcac66e87ce663b3e5e991974b6d4a83f6baa5e0c2d3169f03eb652252", kitSha256: "e4d1817dfa36dae6bd57bbc6e97419475becc46c1306d6d95938d64e0e980b1c", changed: 33844 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s1.3": { v138Size: "594x179", kitSize: "594x167", v138Sha256: "863f88ecbe185ce277642acb9ee20f6199cba7fb90524f7004b875f80926ea66", kitSha256: "1f0186f0e6949767f3bb5b2899fd7048fb4ff7ab2bdf781a342cd4fdabff7569", changed: 33785 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s2": { v138Size: "594x203", kitSize: "594x191", v138Sha256: "c918e8e4ec1835810afae522927ad5a9895cb36c0968000952767b2855a0e979", kitSha256: "ac09529e59ea7ec4d6d9bcbcf98a483be17032a506fdc0392a0dc24b54413ffd", changed: 33844 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-stale-h-head-line-pixels", ruling: H_HEAD_LINE, cause: H_HEAD_LINE_CAUSE, removalTrigger: "permanent", state: "stale",
      pixels: {
        "w1024-dpr1.5-s1": { v138Size: "555x236", kitSize: "555x224", v138Sha256: "07103ee921e0be4bd00f295b85d4f58bea36682f1501c152af00f583f3b1397f", kitSha256: "08dac75ec9bcb5d4c066b5ddb7cdfcedff08ea2dd480418af1d408ae838a24d6", changed: 18512 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s1.15": { v138Size: "555x249", kitSize: "555x237", v138Sha256: "0ce61bb5cfcdc10d35acebec46345b9b3206d61505cbfb40af25712fe60923e8", kitSha256: "edb8125a0f0dcab6b03cae62957a697a5dff9a6bbd4270f35548c49cc850d489", changed: 20685 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s1.3": { v138Size: "555x264", kitSize: "555x252", v138Sha256: "e56b9f93e2a7d91648b6dd10bcaa066b572f685944c3d6a7a3ad7cf63305e206", kitSha256: "e5f5b480beef10f814ba1e5ec87ac291954323e3830bd4ed45527cfde48a0e44", changed: 23600 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s1": { v138Size: "475x196", kitSize: "475x186", v138Sha256: "5cb6d71f7549b76a8c61ef2bc92e59a9d499c4cda421cdc3b6b5facf71638d41", kitSha256: "58f462bc25512365e8beec98621e43f14b144f6d9fb0cd96ff30131a65da9ca1", changed: 13913 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s1.15": { v138Size: "475x208", kitSize: "475x198", v138Sha256: "5c2643a0e0007ad477676019225a7bd6cedc39245325004be34d2c3738f34e8c", kitSha256: "9fec8376615e13c3e139bc4ffbfdb72ec2f275096facf626614f37d29d700fbe", changed: 15425 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s1.3": { v138Size: "475x220", kitSize: "475x210", v138Sha256: "a6211575466eba1d352c889604d7938fb4c372a99d93c636056d1bb350e069ab", kitSha256: "7faa92c2c4e1ff2fbf99631cf4d6f61ba1e35867e343047b69a608bc644e3cf0", changed: 17287 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s1": { v138Size: "570x236", kitSize: "570x224", v138Sha256: "25c20358ae99e4c82a7092811630c34bc2503d052398a245ec9bf11e444ba195", kitSha256: "542695193d32a43ca0d4879f5a8d2999f6bf700cb1cd0307dc8791eb901a8ec1", changed: 18767 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s1.15": { v138Size: "570x249", kitSize: "570x237", v138Sha256: "da07f4a72e7ec8e90448a6dc06a5a845c9d7f884735e6092b3f28d80f82d580c", kitSha256: "3d8e7721ee14472e309bf1a23398978c52d3f4d742c0490de0c809f7385ccc25", changed: 20940 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s1.3": { v138Size: "570x264", kitSize: "570x252", v138Sha256: "9fb0666adcebe933df3d50a284a90d1c4ef1c9b7a36a2916fb70c0da52efb9aa", kitSha256: "dab157cd7fad7c4b3ac537bcddac984fb01e2ca7d8dd8c7ad5af31e74c69d8e6", changed: 23870 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s1": { v138Size: "475x196", kitSize: "475x186", v138Sha256: "d5955b820b4d106e5db16a911322386b2759ed5f21e56c3e13eeeb8c521007ee", kitSha256: "efc8eb6e394a57092681257f995752caeeb3e1b27e7bc658e05a82e9768023ab", changed: 13913 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s1.15": { v138Size: "475x208", kitSize: "475x198", v138Sha256: "65813a66906f5a055748f58072496a6dbdb331d5687b03bc49e70e050ed886ec", kitSha256: "e71649bd107487d12a38f1adf878e5eb98afa2ab20d78fcd0deed81c012695a4", changed: 15425 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s1.3": { v138Size: "475x220", kitSize: "475x210", v138Sha256: "18fc2083ab6b7fd58561b8874aba74941d15f34e5a6211a2d6ee78f53deaecff", kitSha256: "ad59ce9376c2f8c766ce4db95d331caac8a496021c82b8ec8b52ed21bfe46cb8", changed: 17287 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s1": { v138Size: "570x236", kitSize: "570x224", v138Sha256: "25c20358ae99e4c82a7092811630c34bc2503d052398a245ec9bf11e444ba195", kitSha256: "542695193d32a43ca0d4879f5a8d2999f6bf700cb1cd0307dc8791eb901a8ec1", changed: 18767 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s1.15": { v138Size: "570x249", kitSize: "570x237", v138Sha256: "da07f4a72e7ec8e90448a6dc06a5a845c9d7f884735e6092b3f28d80f82d580c", kitSha256: "3d8e7721ee14472e309bf1a23398978c52d3f4d742c0490de0c809f7385ccc25", changed: 20940 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s1.3": { v138Size: "570x264", kitSize: "570x252", v138Sha256: "9fb0666adcebe933df3d50a284a90d1c4ef1c9b7a36a2916fb70c0da52efb9aa", kitSha256: "dab157cd7fad7c4b3ac537bcddac984fb01e2ca7d8dd8c7ad5af31e74c69d8e6", changed: 23870 }, // maxChannelDelta: 255
        "w412-dpr1.25-s0.8": { v138Size: "490x180", kitSize: "490x170", v138Sha256: "4a6fc8a9c95128443118e7a21f60ece012e53642ff7c6858d210c05506216ffb", kitSha256: "6b071913fc7433b357dfdf22577a953e027eee40feefaf4b628cfd7a75631ded", changed: 12110 }, // maxChannelDelta: 255
        "w412-dpr1.25-s1": { v138Size: "490x196", kitSize: "490x186", v138Sha256: "0444797c806188aa097ad1e4120de74be24cce2874597508d01eb584abbe383c", kitSha256: "dc4fe7b9c4f55901b22ecc288dd47bd6f9e63ad958956431771d2337e1394daf", changed: 14140 }, // maxChannelDelta: 255
        "w412-dpr1.25-s1.15": { v138Size: "490x208", kitSize: "490x198", v138Sha256: "77fd693ac1ee030483d117f162f207bebba6d152943f5064c0d9a19286896bed", kitSha256: "5c3ba60e9731235968b5a4aaa4dea3da0bc75441cf0a24681492622c8ffbebf5", changed: 15654 }, // maxChannelDelta: 255
        "w412-dpr1.25-s1.3": { v138Size: "490x220", kitSize: "490x210", v138Sha256: "7f1999d1dd04962d906285390db9499b22aecadce61006e55588596e9fa06203", kitSha256: "c7d671ffe09e33e2e6c49ffa7cd2ebb633d8ed7192009063505220f20763050f", changed: 17531 }, // maxChannelDelta: 255
        "w412-dpr1.5-s0.8": { v138Size: "588x216", kitSize: "588x204", v138Sha256: "699120cdb541a0b3787c2c73227c6d9936a02750f2e493ee5702b81f4f615647", kitSha256: "1167a8376d2318cc9a70d67af3e96eb0905d8c6a14a1b8a70e4d7b60274dafcc", changed: 16811 }, // maxChannelDelta: 255
        "w412-dpr1.5-s1": { v138Size: "588x236", kitSize: "588x224", v138Sha256: "86a672e0c1c9e673d0b73e24cbd4620015ecf222e09119bb0f6bf7fd93927f18", kitSha256: "732532c45e5d20f4da7a0d95dfaecd6a43616788457fb5c81381e76404463c7a", changed: 19075 }, // maxChannelDelta: 255
        "w412-dpr1.5-s1.15": { v138Size: "588x249", kitSize: "588x237", v138Sha256: "7dda40cfd0c51b8f2127c7ae89c00842290a4da586d0c1aeee7a430d6fd00116", kitSha256: "a5612aa6276134ebff97c8985370619788b905e9e99dc8e432fd9969756b1038", changed: 21246 }, // maxChannelDelta: 255
        "w412-dpr1.5-s1.3": { v138Size: "588x264", kitSize: "588x252", v138Sha256: "fc631fe236ab2a846dc6c1a25fcc393ef40dd190bb05ed21296368a05f7280d6", kitSha256: "d9cb7c757189bca6ce8212d77df1427efe277fe5ac54c653c67eb0ad7278516e", changed: 24194 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s0.8": { v138Size: "495x180", kitSize: "495x170", v138Sha256: "01a5c8e2d4e1f2ebc196d747861ec76eda48510ee63f9a891ad19c760846f92f", kitSha256: "8015879423f1d8452cd28b2aa3c3d358bfb24c73c2d0b9018d4272f650a647ac", changed: 12185 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s1": { v138Size: "495x196", kitSize: "495x186", v138Sha256: "096a8b342def5bbeec849c0b1e691e857bc2b5d4674098bab12736f64d7d6cac", kitSha256: "b8a1c7124000cbec758f3f595f90f3563d2dafaf97a5424a0ca8c685d8fe8056", changed: 14215 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s1.15": { v138Size: "495x208", kitSize: "495x198", v138Sha256: "b64dca7cae9646da63e2a792e49a0e0a13f7af55b03e5b3cd05ae23710b0a3a3", kitSha256: "37e3b614515273eedac95f038c9b6b40132d021bfd90915777ec846421c44a1c", changed: 15728 }, // maxChannelDelta: 255
        "w412-touch-dpr1.25-s1.3": { v138Size: "495x220", kitSize: "495x210", v138Sha256: "5afe9c69c64ab4114eccf000264ffd3e3a1ffe220acdb819bb504c645764a505", kitSha256: "6f50c02e4d18c1ffae041cdead07db56a5e9d06b2da6cc89d23d57af69e081c1", changed: 17611 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s0.8": { v138Size: "594x216", kitSize: "594x204", v138Sha256: "27633acaf0715a5834ce82a9b65d4d2d25c287b1e3a5b35128a7a89faeb7fb68", kitSha256: "73133672b46e4cf3cfb541f65b1d236c71348a3cd151be6e1dabfb95150a4642", changed: 16913 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s1": { v138Size: "594x236", kitSize: "594x224", v138Sha256: "e49f2dae8a5703ce09fac3407bbaf9a14ce189279ede4f1ca7bdae515f35be78", kitSha256: "6babcfbd7abaef4838fa0e61aab205b9dbd2122aa75f6a2fc93b0f5a0749bba6", changed: 19177 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s1.15": { v138Size: "594x249", kitSize: "594x237", v138Sha256: "59c3d1ee29b0eb8521e6b69145960caf2950704a78dd0382d6f6aecf24f9272f", kitSha256: "7d4759fc3ab3486b7ceb07c341d8a8c9183dc6548667cfc89a2d4d6629164de0", changed: 21348 }, // maxChannelDelta: 255
        "w412-touch-dpr1.5-s1.3": { v138Size: "594x264", kitSize: "594x252", v138Sha256: "70b185390eb0528a517aaf81100736f5218f9be2a9dc3c26283d1b896a6c71a7", kitSha256: "7b215d7bda8bc5a6f2f31a5f57350b271fd38d15671d5ac98da8b5a8973c5453", changed: 24302 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-empty-h-head-line-scroll-pixels", ruling: H_HEAD_LINE_SCROLL, cause: H_HEAD_LINE_SCROLL_CAUSE, removalTrigger: "permanent", state: "empty",
      pixels: {
        "w1024-dpr1.25-s1": { v138Size: "463x258", kitSize: "463x248", v138Sha256: "29cc3ef0c2444b56bddabbb5860d0a7b7d456775f01cb165bea1ea620e418cab", kitSha256: "571accc79025df6608d70e9edd9bb6cef8b7de1ef16ff73f0a886691d507c567", changed: 12775 }, // maxChannelDelta: 255
        "w1024-dpr1.25-s1.15": { v138Size: "463x274", kitSize: "463x264", v138Sha256: "dd08b40b83f8ef4ebb0ffe290d8f23fdbf274ab24f2ba2a516a4fc9182f8772e", kitSha256: "3620a8435c3d8643d8782bf694cf3659441e5f59aac663fe42e7f9ca29c84219", changed: 13651 }, // maxChannelDelta: 255
        "w1024-dpr1.25-s1.3": { v138Size: "463x291", kitSize: "463x281", v138Sha256: "04c31f6bb627c2b7bb47c20451e30dd7f0434a444954e9f6c4dc237c10a295c6", kitSha256: "3263927828a8c29bf46ef201cf1f9a4d42065c1c78e63dd8cbb686a1a9e79aa9", changed: 14994 }, // maxChannelDelta: 255
        "w1024-dpr1.25-s2": { v138Size: "463x369", kitSize: "463x359", v138Sha256: "20483e68171d67fc933b317c359a6f46ba426f2f4deb126342ce4106b565e098", kitSha256: "a3ac8c54a0de8d34d3c32a3ac284ea3faa795ae165d7529f0ab7bd52c0e51ed0", changed: 18931 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-stale-h-head-line-scroll-pixels", ruling: H_HEAD_LINE_SCROLL, cause: H_HEAD_LINE_SCROLL_CAUSE, removalTrigger: "permanent", state: "stale",
      pixels: {
        "w1024-dpr1.25-s1": { v138Size: "463x196", kitSize: "463x186", v138Sha256: "ff924aedcc397bfdce73542c01114e2bb71429c4de279caedd3540abde61421c", kitSha256: "eb9f761bf9a77769bafeac84a0408781aeaa316e8904e9de394cfe3ddfd40dae", changed: 14288 }, // maxChannelDelta: 255
        "w1024-dpr1.25-s1.15": { v138Size: "463x208", kitSize: "463x198", v138Sha256: "84c880d3a1a336bc66efab7252e2611a8272366fc26f208ce52b1f092115e929", kitSha256: "52903f51b49c7e8e71268135a00ce4b365ad8adf0c30869083cbcfbf9f91c9bd", changed: 15824 }, // maxChannelDelta: 255
        "w1024-dpr1.25-s1.3": { v138Size: "463x220", kitSize: "463x210", v138Sha256: "9f5659a2cb45c4832a143f9a485a102dc1c1a260a5ba80c5ad9db6e01e01d6c1", kitSha256: "ef65e69dcfe6d80eb18ec6ecac5479e1b9d965b804e1ac295669ac3130046af5", changed: 17550 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-empty-h-min-pixels", ruling: H_MIN, cause: H_MIN_CAUSE, removalTrigger: "permanent", state: "empty",
      pixels: {
        "w1024-dpr1-s0.8": { v138Size: "370x188", kitSize: "370x181", v138Sha256: "8a697377a61e3cecbfc21597d20f2d51bdd2c7589a0311a25220530a446a1ef0", kitSha256: "8b3807ee42b4e8c932377d8f3aba08b9a660753f27c5f2c4b4926d9a7502f1c6", changed: 6719 }, // maxChannelDelta: 255
        "w1024-dpr2-s0.8": { v138Size: "740x376", kitSize: "740x362", v138Sha256: "9aef8d6f4b54475665919bd30ac213b1b40d45aba2477edd2bf3ceb2e807e0fd", kitSha256: "493d8d479271ea7d353048fe572d4b481d9141b9c8c619ad67fd169ce0bc8937", changed: 22934 }, // maxChannelDelta: 255
        "w1280-dpr1-s0.8": { v138Size: "380x188", kitSize: "380x181", v138Sha256: "b421f1945f89e2afc2002e07ef380637f2cd0b788be16b04b9ea9898c1580059", kitSha256: "c8989cee3f3e06fb71bddaa7f83f0f34c19ea23fecb9dc7cb0f49eb0771e5167", changed: 6819 }, // maxChannelDelta: 255
        "w1280-dpr2-s0.8": { v138Size: "760x376", kitSize: "760x362", v138Sha256: "ff01c9b2012fead626f57236ba5434e760456bb4c772744a8499ca88bf595a2b", kitSha256: "adad63f702e66512c9f089d0e1255bb50a41b34538551d9c9551fbe6b883ee42", changed: 23294 }, // maxChannelDelta: 255
        "w1440-dpr1-s0.8": { v138Size: "380x188", kitSize: "380x181", v138Sha256: "b421f1945f89e2afc2002e07ef380637f2cd0b788be16b04b9ea9898c1580059", kitSha256: "c8989cee3f3e06fb71bddaa7f83f0f34c19ea23fecb9dc7cb0f49eb0771e5167", changed: 6819 }, // maxChannelDelta: 255
        "w1440-dpr2-s0.8": { v138Size: "760x376", kitSize: "760x362", v138Sha256: "ff01c9b2012fead626f57236ba5434e760456bb4c772744a8499ca88bf595a2b", kitSha256: "adad63f702e66512c9f089d0e1255bb50a41b34538551d9c9551fbe6b883ee42", changed: 23294 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-loading-h-min-pixels", ruling: H_MIN, cause: H_MIN_CAUSE, removalTrigger: "permanent", state: "loading",
      pixels: {
        "w1024-dpr1-s0.8": { v138Size: "370x103", kitSize: "370x97", v138Sha256: "847869645df43e1b1ba502f4727e82fd56699d809d518ca59d4bc5a0b02d33f2", kitSha256: "1c8e767bab5b3b6cf2069543375305c028c0d611ff332d6627c6366fd3c4dd3b", changed: 12580 }, // maxChannelDelta: 255
        "w1024-dpr2-s0.8": { v138Size: "740x206", kitSize: "740x194", v138Sha256: "b45cef3836123425b248dea462dc2f07df0d795390720a34ef91aba7209a6588", kitSha256: "e25feb1143fd0c8c210552e49e6a4d0bc1080ccdfff82bf2bdebe64c8579482d", changed: 48429 }, // maxChannelDelta: 255
        "w1280-dpr1-s0.8": { v138Size: "380x103", kitSize: "380x97", v138Sha256: "d838e3db839c1ecc82e4d3a6e04cc773b42ed6c39286782d7631fcb2092f7a9f", kitSha256: "2faab29a923e7f203eb1a59b3cad2702741705c213d9f40a61dd95bcef8add45", changed: 12936 }, // maxChannelDelta: 255
        "w1280-dpr2-s0.8": { v138Size: "760x206", kitSize: "760x194", v138Sha256: "5ae2364a598f40cc8352e617a10f8b2bc17c8547e6d37fa2306af900d4e02cc0", kitSha256: "bbec8d2cc017eee5ca3bebec194b396d1fa81e1985ddc76b5bbb9fde61f26c62", changed: 49813 }, // maxChannelDelta: 255
        "w1440-dpr1-s0.8": { v138Size: "380x103", kitSize: "380x97", v138Sha256: "d838e3db839c1ecc82e4d3a6e04cc773b42ed6c39286782d7631fcb2092f7a9f", kitSha256: "2faab29a923e7f203eb1a59b3cad2702741705c213d9f40a61dd95bcef8add45", changed: 12936 }, // maxChannelDelta: 255
        "w1440-dpr2-s0.8": { v138Size: "760x206", kitSize: "760x194", v138Sha256: "85b874609794618b7ea4fccd48e9e6bf8675d63bce762cc52ab17601ae25def0", kitSha256: "bbec8d2cc017eee5ca3bebec194b396d1fa81e1985ddc76b5bbb9fde61f26c62", changed: 49813 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-error-h-min-error-pixels", ruling: H_MIN_ERROR, cause: H_MIN_ERROR_CAUSE, removalTrigger: "permanent", state: "error",
      pixels: {
        "w1024-dpr1-s0.8": { v138Size: "370x167", kitSize: "370x184", v138Sha256: "3259be23843705a487e517c17f0811af6153ce58bdffef0348e7df9479f83916", kitSha256: "033dd6d822186268eb2574ebbeb91036645f6604a6f74f918467fac3268c3bfa", changed: 14751 }, // maxChannelDelta: 255
        "w1024-dpr2-s0.8": { v138Size: "740x334", kitSize: "740x368", v138Sha256: "b66d641af0d286cdbab200d2f479ef728f55e50ff708a8e727061ec70ae68363", kitSha256: "6d01f0396ec79d859be218185a90b1594a44f3959ae3720f582d166f1da3b902", changed: 54838 }, // maxChannelDelta: 255
        "w1280-dpr1-s0.8": { v138Size: "380x167", kitSize: "380x184", v138Sha256: "f3986a6116389644a1889fcf792f2e6bf026a28e7511c89da3ca5018a62d55fc", kitSha256: "2a1d8a41eb68d75701214296955501a5cf0a538bb8da421dcf65bf9f86b5cdcc", changed: 15034 }, // maxChannelDelta: 255
        "w1280-dpr2-s0.8": { v138Size: "760x334", kitSize: "760x368", v138Sha256: "99057391da5b56b0ccb87239e5274693eabfdd4f548d0ce493bf1ab762a4be78", kitSha256: "51f85cece91d8e550fc228b23a3a855b2e5692a9933cbd6a1ccd664e8b407acd", changed: 55939 }, // maxChannelDelta: 255
        "w1440-dpr1-s0.8": { v138Size: "380x167", kitSize: "380x184", v138Sha256: "f3986a6116389644a1889fcf792f2e6bf026a28e7511c89da3ca5018a62d55fc", kitSha256: "2a1d8a41eb68d75701214296955501a5cf0a538bb8da421dcf65bf9f86b5cdcc", changed: 15034 }, // maxChannelDelta: 255
        "w1440-dpr2-s0.8": { v138Size: "760x334", kitSize: "760x368", v138Sha256: "99057391da5b56b0ccb87239e5274693eabfdd4f548d0ce493bf1ab762a4be78", kitSha256: "51f85cece91d8e550fc228b23a3a855b2e5692a9933cbd6a1ccd664e8b407acd", changed: 55939 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-error-h-min-error-line-pixels", ruling: H_MIN_ERROR_LINE, cause: H_MIN_ERROR_LINE_CAUSE, removalTrigger: "permanent", state: "error",
      pixels: {
        "w1024-dpr1.25-s0.8": { v138Size: "463x209", kitSize: "463x230", v138Sha256: "94c5c2dfe1a78d825b50bdacf633834c3276614ebc4ba4f93fa187ef35d57165", kitSha256: "775a2ee3c47b537963fa0b2e4c8ea5caa9a4e88a3bd30385e6518c967eaf8278", changed: 24619 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s0.8": { v138Size: "555x251", kitSize: "555x276", v138Sha256: "9f2c647cd8471b8f24bb9dd2d3e394898ce6f0e91accbd196a8a632f8d587d46", kitSha256: "cfed35902179b8e7f4d7c980308f629455735aa7bdfbbfd3d4dfb1e0c6247581", changed: 33506 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s0.8": { v138Size: "475x209", kitSize: "475x230", v138Sha256: "55f5f49a07f9df32cb7a8dfc30118ac67c0b3cfd5994a93a3c33d424b81b6239", kitSha256: "1d2cf75a07015748bbec0bd586ac2533fa1d89e12c0ef8ab4436e3eab364fe57", changed: 25120 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s0.8": { v138Size: "570x251", kitSize: "570x276", v138Sha256: "3d30ee87ba781f3a6879d11933413da73867a61083a617d41afd2839ae17434e", kitSha256: "3d2740b15bdec0745cc87104b21bd345bf3f8a9d253fa6cf244fc2f4912f5312", changed: 34156 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s0.8": { v138Size: "475x209", kitSize: "475x230", v138Sha256: "55f5f49a07f9df32cb7a8dfc30118ac67c0b3cfd5994a93a3c33d424b81b6239", kitSha256: "1d2cf75a07015748bbec0bd586ac2533fa1d89e12c0ef8ab4436e3eab364fe57", changed: 25120 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s0.8": { v138Size: "570x251", kitSize: "570x276", v138Sha256: "75cfc264f61f0c7b4f24394a7027ae8a875b0fa10af81002c63722108385c4ef", kitSha256: "3d2740b15bdec0745cc87104b21bd345bf3f8a9d253fa6cf244fc2f4912f5312", changed: 34156 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-empty-h-min-line-pixels", ruling: H_MIN_LINE, cause: H_MIN_LINE_CAUSE, removalTrigger: "permanent", state: "empty",
      pixels: {
        "w1024-dpr1.5-s0.8": { v138Size: "555x282", kitSize: "555x272", v138Sha256: "c79011bc8b92bf09555290675e19207e70c9089589e542cb9553511302eae4af", kitSha256: "9e7c5196dc4a3b9c11f3ea96e029a1099ad9c55da4a62f1b4e92ed9cef18cf1f", changed: 14852 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s0.8": { v138Size: "475x235", kitSize: "475x226", v138Sha256: "3db106af6e584cd33e19881b3aca8c65aee502aa1a297637a04594c56b5600ba", kitSha256: "fca9e1b8ef6cc99a97de1ca0baae76ae03cdc7f648418f8d0307a23079a21df5", changed: 11668 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s0.8": { v138Size: "570x282", kitSize: "570x272", v138Sha256: "8f4f38698acc551552e7923e9e0a04cd5403cbb8e555c543746409d59c56f0c2", kitSha256: "adcba6cd1762a77014d7f5f05504a7d53165591f4dd0e29bdb37018aa21c1425", changed: 15083 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s0.8": { v138Size: "475x235", kitSize: "475x226", v138Sha256: "3db106af6e584cd33e19881b3aca8c65aee502aa1a297637a04594c56b5600ba", kitSha256: "fca9e1b8ef6cc99a97de1ca0baae76ae03cdc7f648418f8d0307a23079a21df5", changed: 11668 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s0.8": { v138Size: "570x282", kitSize: "570x272", v138Sha256: "8f4f38698acc551552e7923e9e0a04cd5403cbb8e555c543746409d59c56f0c2", kitSha256: "adcba6cd1762a77014d7f5f05504a7d53165591f4dd0e29bdb37018aa21c1425", changed: 15083 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-loading-h-min-line-pixels", ruling: H_MIN_LINE, cause: H_MIN_LINE_CAUSE, removalTrigger: "permanent", state: "loading",
      pixels: {
        "w1024-dpr1.25-s0.8": { v138Size: "463x129", kitSize: "463x121", v138Sha256: "5f2e7667b1f57dca64ef269006ac8b951bccfe8f2a95908d9aa3771a3e800dfb", kitSha256: "4e7d84aeede1ae56d53e62a871b2c8fc90b3d4cf29ce28238652cc911626a22d", changed: 21179 }, // maxChannelDelta: 255
        "w1024-dpr1.5-s0.8": { v138Size: "555x155", kitSize: "555x146", v138Sha256: "b4b10fd371cbb25df7882938c337414772ed1b68489ff54ed5b1241ed2e44bef", kitSha256: "a34b0d503e5eb7a2a4e56dbc08221d034837e93de0b0bf700aa45cb810b36e60", changed: 29628 }, // maxChannelDelta: 255
        "w1280-dpr1.25-s0.8": { v138Size: "475x129", kitSize: "475x121", v138Sha256: "d423532d640e79fc45107c18c4110b9e2c80e70a4d538d6a3f1ec9d4bfe82bc1", kitSha256: "cead51c6686a1f07d5292391900dc2ee16817410b511fb82a4ce21044a548e1e", changed: 21777 }, // maxChannelDelta: 255
        "w1280-dpr1.5-s0.8": { v138Size: "570x155", kitSize: "570x146", v138Sha256: "2c8ce33ecaecf55c133499807dd718e25595cf97b33b51d0878fe6e128a8103a", kitSha256: "d855ea81e11ed01c033703c7c455fe92e78bf1786b830bb86f6acf03e5367aeb", changed: 30483 }, // maxChannelDelta: 255
        "w1440-dpr1.25-s0.8": { v138Size: "475x129", kitSize: "475x121", v138Sha256: "d423532d640e79fc45107c18c4110b9e2c80e70a4d538d6a3f1ec9d4bfe82bc1", kitSha256: "cead51c6686a1f07d5292391900dc2ee16817410b511fb82a4ce21044a548e1e", changed: 21777 }, // maxChannelDelta: 255
        "w1440-dpr1.5-s0.8": { v138Size: "570x155", kitSize: "570x146", v138Sha256: "2c8ce33ecaecf55c133499807dd718e25595cf97b33b51d0878fe6e128a8103a", kitSha256: "d855ea81e11ed01c033703c7c455fe92e78bf1786b830bb86f6acf03e5367aeb", changed: 30483 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-empty-h-min-line-scroll-pixels", ruling: H_MIN_LINE_SCROLL, cause: H_MIN_LINE_SCROLL_CAUSE, removalTrigger: "permanent", state: "empty",
      pixels: {
        "w1024-dpr1.25-s0.8": { v138Size: "463x235", kitSize: "463x226", v138Sha256: "e088eb7c0c065d0c7c8eccf32630156dfcd51e85642374fee7b3d22e3bff6e46", kitSha256: "6ea3fb492d56a514f8217ada89a1b3198437240a2303d47774750aedfd6dacb5", changed: 12125 }, // maxChannelDelta: 255
      },
    },
    {
      id: "a23-1-live-h-title-pixels", ruling: H_TITLE, cause: H_TITLE_CAUSE, removalTrigger: "permanent", state: "live",
      pixels: {
        "w1024-dpr1-s0.8": { v138Size: "370x170", kitSize: "370x170", v138Sha256: "841a796211ccb08eab0a94e5cfd27e57f227f58f59ecc89a72595a4ac4a1c246", kitSha256: "1e72c953dfbb3cbb936728909300f06820ec81f21a022bea41f746105ef98450", changed: 1075 }, // maxChannelDelta: 244
        "w1024-dpr1-s1": { v138Size: "370x182", kitSize: "370x182", v138Sha256: "6edb19665e4abff42410dc5db5489f4e56124fd275b79e414799d1567916dcd5", kitSha256: "8106a75bbcce86f15b4087ecbeb6322a440ddf4fc6ece95399a61780cc0f0ff5", changed: 1440 }, // maxChannelDelta: 244
        "w1024-dpr2-s0.8": { v138Size: "740x340", kitSize: "740x340", v138Sha256: "a50150f57489cbc717346a3158b5f0b9161fadfd74b967255ebe27b8b846ea7e", kitSha256: "a0b46cccff3ad8bd8743673e899a5636f8b1ec1c0fc1f3b5698d661a0910688a", changed: 3643 }, // maxChannelDelta: 244
        "w1024-dpr2-s1": { v138Size: "740x364", kitSize: "740x364", v138Sha256: "c3d7a53472ae8c2969e87f090dc9e6d521566872eca91ff78f20661f1d104496", kitSha256: "43bd87c9882b9c86e983c58ce2109e1c99f069d557188ed92d275bfa5d63f4da", changed: 4817 }, // maxChannelDelta: 244
        "w1280-dpr1-s0.8": { v138Size: "380x170", kitSize: "380x170", v138Sha256: "e532812dacc41c4ba437e076d6e2d764210ac7ede985d0dc76dee19dc4db543e", kitSha256: "cbb5320f7123aa19757e5fb3a3e93e07d98edcae4640bb446ecb16d9e7912aed", changed: 1075 }, // maxChannelDelta: 244
        "w1280-dpr1-s1": { v138Size: "380x182", kitSize: "380x182", v138Sha256: "e4aafece4f74f52fc5896c40fc39978e18d9baceba49da295686b721dc2a7e87", kitSha256: "b8ec5f2d540355a7e00f158a42e95cf1788bb72a28abf34636bd653776b361ae", changed: 1440 }, // maxChannelDelta: 244
        "w1280-dpr2-s0.8": { v138Size: "760x340", kitSize: "760x340", v138Sha256: "78d4214ca8b0688efcc8c611a83ef647649203da5a8e301cd67207895becb579", kitSha256: "cc98bea973b95913fe804dd7b9f408b7a920d4f0759ed18d0dd4876f87f55e0f", changed: 3643 }, // maxChannelDelta: 244
        "w1280-dpr2-s1": { v138Size: "760x364", kitSize: "760x364", v138Sha256: "ed2a67f1efa494083519d6fd4322e6ac4a84346b279b135abb9f4e59d6ce62e7", kitSha256: "b14e090043dcb2aedf072c6cbb8cfc5dd2c77282f2e83c274974ba7e0a16b4b8", changed: 4817 }, // maxChannelDelta: 244
        "w1440-dpr1-s0.8": { v138Size: "380x170", kitSize: "380x170", v138Sha256: "03d1e7e2d118d40ed3df019e2181c0aa96105f185fd8bbbda73eaa2c680bd884", kitSha256: "5b971d847fc6adafb2879b19c079f534dc9c627735f5b67a52ae57f9c92553f8", changed: 1075 }, // maxChannelDelta: 244
        "w1440-dpr1-s1": { v138Size: "380x182", kitSize: "380x182", v138Sha256: "46ac1dd872d53aea3b783ac1ebfdb8fbc74b53d10d4a81ebcb2489741cda04b3", kitSha256: "9c3e9a932f41d25f5ffb7b124e72708f994518b8a3ba78dd79a74cd7ddb90c63", changed: 1440 }, // maxChannelDelta: 244
        "w1440-dpr2-s0.8": { v138Size: "760x340", kitSize: "760x340", v138Sha256: "6be9315bf1276b72e6f0e1450c5f3d43b1d3883bc4329d4316abbf0216a65509", kitSha256: "0bb35b32765393a9059dbd1204696ab0a0933c2584429eb5be3c87446b42dfbb", changed: 3643 }, // maxChannelDelta: 244
        "w1440-dpr2-s1": { v138Size: "760x364", kitSize: "760x364", v138Sha256: "5aeaf632d7c4bc3aad9ab5a92daab5917e4975b4d38dab32ef4b5a17360abe3b", kitSha256: "88a4527b3669b87a48ab9617db310f6fdda18cf3650e860e433209ac2241e67f", changed: 4817 }, // maxChannelDelta: 244
      },
    },
    {
      id: "a23-1-stale-h-title-pixels", ruling: H_TITLE, cause: H_TITLE_CAUSE, removalTrigger: "permanent", state: "stale",
      pixels: {
        "w1024-dpr1-s0.8": { v138Size: "370x113", kitSize: "370x113", v138Sha256: "bc2e8d181d17aec2a1918153c1ef2cd21311507c11f404065001f841263d8cd7", kitSha256: "0e565e1bed46f9dab05f0e3bfc080c8ec1cf17a1c8ac4f49b7d244502fca0c81", changed: 1075 }, // maxChannelDelta: 244
        "w1024-dpr2-s0.8": { v138Size: "740x226", kitSize: "740x226", v138Sha256: "0431002be7363ed7abd8a7f044fd616491fa6e9becd0d0ccb34ab96b736270ae", kitSha256: "0a923ff92c4d588e956151f609488d6d8b7e932f70fa6389554dc49c8e738f64", changed: 3643 }, // maxChannelDelta: 244
        "w1280-dpr1-s0.8": { v138Size: "380x113", kitSize: "380x113", v138Sha256: "edc228ef10f3d59cd7af353442ca22a408429a9abd9d23af907dc11e0f34afa6", kitSha256: "f6b4c8321bdedd001d0cef86c393872a0a70d97387a6606f953cecc26998eb5f", changed: 1075 }, // maxChannelDelta: 244
        "w1280-dpr2-s0.8": { v138Size: "760x226", kitSize: "760x226", v138Sha256: "0c1c544df19265d07be961aa2f4a5e2db3e6972b872b8a19b58972bcc83d7f5b", kitSha256: "67066e0dbc4b509544df0202ddde4284f42337c31071f0f38818eea4e8985845", changed: 3643 }, // maxChannelDelta: 244
        "w1440-dpr1-s0.8": { v138Size: "380x113", kitSize: "380x113", v138Sha256: "9bb5f67446ddb2036ac1479b530764f34273dcc4d23738c39d4218621dbddf46", kitSha256: "28da806485ab7f1ef1a8e2c9fe0ddfcc60cdd494811b92898f3bd010dd344a87", changed: 1075 }, // maxChannelDelta: 244
        "w1440-dpr2-s0.8": { v138Size: "760x226", kitSize: "760x226", v138Sha256: "0c1c544df19265d07be961aa2f4a5e2db3e6972b872b8a19b58972bcc83d7f5b", kitSha256: "67066e0dbc4b509544df0202ddde4284f42337c31071f0f38818eea4e8985845", changed: 3643 }, // maxChannelDelta: 244
      },
    },
    {
      id: "a23-1-live-h-title-line-pixels", ruling: H_TITLE_LINE, cause: H_TITLE_LINE_CAUSE, removalTrigger: "permanent", state: "live",
      pixels: {
        "w1024-dpr1.25-s0.8": { v138Size: "463x213", kitSize: "463x213", v138Sha256: "e2dbf3c3002c0389d7bc72c6b4107bcc8c5f5fd4a245eeb96524a1a09f66ff29", kitSha256: "1c9f00a49e5868dca8e07210354dc868a2b3b0a5cc8c6fa120064487643a0aa2", changed: 2010 }, // maxChannelDelta: 244
        "w1024-dpr1.5-s0.8": { v138Size: "555x255", kitSize: "555x255", v138Sha256: "d48c54e3983f4afad0807e0ad568111441b15e421ef71a3f40acca1f39cc6c59", kitSha256: "10134e8e92ca3ff20786f92c245ca946f7fbdae5cb7ed09d932143eeb207049b", changed: 2686 }, // maxChannelDelta: 244
        "w1024-dpr1.5-s1": { v138Size: "555x273", kitSize: "555x273", v138Sha256: "bd92428084dd6f98c972e0945b2b2538a1bb5976e7fd4f0f06648e4352f6ff87", kitSha256: "a2235021dd83f2313ac87b1b2db2db13a7823d5ae9390acd3a38809fd03d5df2", changed: 3339 }, // maxChannelDelta: 244
        "w1280-dpr1.25-s0.8": { v138Size: "475x213", kitSize: "475x213", v138Sha256: "995698a6caad333e412d222221ed472bebaab7636b061833d0b5a0e052d95a89", kitSha256: "eea918bf870178843d6a3204ec9780a043c6fe120c99d862586978b434f3771e", changed: 2022 }, // maxChannelDelta: 244
        "w1280-dpr1.5-s0.8": { v138Size: "570x255", kitSize: "570x255", v138Sha256: "a9e897ff7d8939b1eef62f100490e56ea9776545a1b9ecdedba3e2026f818794", kitSha256: "a85b77712c22580c9dfb3cd5b8647d6537da2914cf1808c368cc05134b053083", changed: 2701 }, // maxChannelDelta: 244
        "w1280-dpr1.5-s1": { v138Size: "570x273", kitSize: "570x273", v138Sha256: "586cf5f40603b1df7b10079e5a5cae5271398a41efbe94957a866aab76a5acef", kitSha256: "7140293f29435ae52bad129e233b1346507c380249fd52132dd4afdc6d7c31c3", changed: 3354 }, // maxChannelDelta: 244
        "w1440-dpr1.25-s0.8": { v138Size: "475x213", kitSize: "475x213", v138Sha256: "995698a6caad333e412d222221ed472bebaab7636b061833d0b5a0e052d95a89", kitSha256: "eea918bf870178843d6a3204ec9780a043c6fe120c99d862586978b434f3771e", changed: 2022 }, // maxChannelDelta: 244
        "w1440-dpr1.5-s0.8": { v138Size: "570x255", kitSize: "570x255", v138Sha256: "32c8535e458efac0c801ee1d59a08f04359816b2fc2bfd7323848c09afe31b1b", kitSha256: "8f5c8bad7fdb51574653c36352af13c48de1277d79b4d04579ec49a2d95445b4", changed: 2701 }, // maxChannelDelta: 244
        "w1440-dpr1.5-s1": { v138Size: "570x273", kitSize: "570x273", v138Sha256: "696c706630bc31179537fa98fa38c96fe92e387eabef253092f2d6947ebc4db3", kitSha256: "73b3530061451dc54da93ef78bbfb7be3ec1441097acca1488788a900448f8b7", changed: 3354 }, // maxChannelDelta: 244
      },
    },
    {
      id: "a23-1-stale-h-title-line-pixels", ruling: H_TITLE_LINE, cause: H_TITLE_LINE_CAUSE, removalTrigger: "permanent", state: "stale",
      pixels: {
        "w1024-dpr1.5-s0.8": { v138Size: "555x170", kitSize: "555x170", v138Sha256: "e6231b7216d7f0c102e49b8490b8b05dfccf4cfb2dfdcd9a376ee8c97f19ff81", kitSha256: "7a9d2738ef9901b2bf5ca6f03c71152b522854156e7cff459e51f86629b439da", changed: 2686 }, // maxChannelDelta: 244
        "w1280-dpr1.25-s0.8": { v138Size: "475x141", kitSize: "475x141", v138Sha256: "831a46fde960b69cdaa8898a71d275fb96a346a267239b7f2a3802eb35c8e02c", kitSha256: "b4d4a459a5e939314624e6552335af451a30dd4496d00962be6ccc529571551b", changed: 2022 }, // maxChannelDelta: 244
        "w1280-dpr1.5-s0.8": { v138Size: "570x170", kitSize: "570x170", v138Sha256: "724fc1a778524aa9f34ea245a518cbf7c7af4bd639895a05de5a5e753c3a075f", kitSha256: "8b9b7c9cd0d0789393bcd181134e82cfad2eda7e5a5c52ce0b0f276405d61766", changed: 2701 }, // maxChannelDelta: 244
        "w1440-dpr1.25-s0.8": { v138Size: "475x141", kitSize: "475x141", v138Sha256: "b1e2591e3454676b8274b592b1bcac3db2a96a848a8fb597237c71b05ae199ca", kitSha256: "040b3cc464b0f18475db4c16e3b79f816f12af74305cab9203301d59c312243e", changed: 2022 }, // maxChannelDelta: 244
        "w1440-dpr1.5-s0.8": { v138Size: "570x170", kitSize: "570x170", v138Sha256: "724fc1a778524aa9f34ea245a518cbf7c7af4bd639895a05de5a5e753c3a075f", kitSha256: "8b9b7c9cd0d0789393bcd181134e82cfad2eda7e5a5c52ce0b0f276405d61766", changed: 2701 }, // maxChannelDelta: 244
      },
    },
    {
      id: "a23-1-stale-h-title-line-scroll-pixels", ruling: H_TITLE_LINE_SCROLL, cause: H_TITLE_LINE_SCROLL_CAUSE, removalTrigger: "permanent", state: "stale",
      pixels: {
        "w1024-dpr1.25-s0.8": { v138Size: "463x141", kitSize: "463x141", v138Sha256: "a3b70eab36235cc08542072c8f4b151e1c37ffa93a1f2488f30cc58a116d511f", kitSha256: "6290e099ddd00d8695582a6c36c6f18f0f80b2652aa759f1b14c4661e9c0670a", changed: 2433 }, // maxChannelDelta: 244
      },
    },
    {
      id: "a23-1-live-h-title-line-start-pixels", ruling: H_TITLE_LINE_START, cause: H_TITLE_LINE_START_CAUSE, removalTrigger: 598, state: "live",
      pixels: {
        "w1024-dpr1.25-s1": { v138Size: "463x228", kitSize: "463x228", v138Sha256: "ab406223362a150b104120ea8a22d434e3db64749145c975f017694c373e0880", kitSha256: "ae438f48b95a339d75585f8f3149b1754041dc8a3b0215bceb1528ce4a1e46fe", changed: 2564 }, // maxChannelDelta: 244
        "w1280-dpr1.25-s1": { v138Size: "475x228", kitSize: "475x228", v138Sha256: "7028cb5b39f5ca937a9049245eabde7fbcf5cdabe57b9a83f29a86ba63627dbf", kitSha256: "3a73e3fe046ec958eec80d0fabfb3b4e33757542f0742fa768ad9625892cd152", changed: 2576 }, // maxChannelDelta: 244
        "w1440-dpr1.25-s1": { v138Size: "475x228", kitSize: "475x228", v138Sha256: "a6c6aa447064c8cb490340ac656387f3a55f473f84fdb8015d62449f6018e39c", kitSha256: "cae0489fcdf7ee1a937c552b21a55f56d335574fbfa4480faee56e62eefc52f8", changed: 2576 }, // maxChannelDelta: 244
      },
    },
  ],
};
