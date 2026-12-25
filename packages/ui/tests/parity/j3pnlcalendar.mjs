// J3PnLCalendar against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3-18 draws Monthly heat map, Loading, and Empty in the page's States card (#states).
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-pnl-cal`;
const kit = "#parity-pnl-calendar";

const PNL_DAYS = [
  { day: 1, amount: 1420 },
  { day: 2, amount: -380 },
  { day: 3, amount: 920 },
  { day: 4, amount: 2150 },
  { day: 5, amount: 0 },
  { day: 6, amount: 0 },
  { day: 7, amount: 640 },
  { day: 8, amount: -1120 },
  { day: 9, amount: 1890 },
  { day: 10, amount: 740 },
  { day: 11, amount: 1310 },
  { day: 12, amount: -260 },
  { day: 13, amount: 0 },
  { day: 14, amount: 2480 },
  { day: 15, amount: 510 },
  { day: 16, amount: -690 },
  { day: 17, amount: 1190 },
  { day: 18, amount: 830 },
  { day: 19, amount: 0 },
  { day: 20, amount: 0 },
  { day: 21, amount: 1640 },
  { day: 22, amount: -410 },
  { day: 23, amount: 980 },
  { day: 24, amount: 1520 },
  { day: 25, amount: 0 },
  { day: 26, amount: 420 },
  { day: 27, amount: -890 },
  { day: 28, amount: 2110 },
];

export default {
  id: "j3pnlcalendar",
  route: "/components/j3pnlcalendar/",
  v138: { hash: "j3pnlcalendar" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3PnLCalendar",
    props: { id: "parity-pnl-calendar" },
    width: "container",
  },
  parts: {
    root: ":scope",
    head: ":scope :is(.pnl-head, .j3-pnl-cal-head, .j3-empty-hairline, .j3-skeleton > div > span:first-child)",
    grid: ":scope :is(.heat-calendar, .j3-heat-calendar, .j3-fin-empty-zero, .j3-skeleton > div > span:last-child)",
    firstCell: ":scope :is(:nth-child(1 of .heat-cell, .j3-heat-cell), .j3-fin-empty-title, .j3-skeleton)",
    netDecimal: ":scope :is(.pnl-net .money-dec, .j3-pnl-cal-net .j3-money-dec, .j3-fin-empty-zero, .j3-skeleton > div > span:last-child)",
  },
  states: {
    monthly: {
      inventory: "Monthly heat map",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { month: "Dec 2026", currency: "USD", days: PNL_DAYS, startOffset: 2 },
    },
    loading: {
      inventory: "Loading",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { loading: true },
    },
    empty: {
      inventory: "Empty",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { month: "Dec 2026", days: [] },
    },
  },
  allow: [],
};
