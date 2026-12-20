// J3RelativeTime against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 8 draws Relative (recent) and Tooltip (short local time) in the page's States card; both cards hold
// a live v1.38 time ("1 min ago"), not a held copy. Relative (recent) is compared at rest and Tooltip under a real
// Tab, which shows the short local time on both sides. The Example's other two times add the hour and older wording
// ("4 hr ago", "Nov 10") at rest. The part compared is the <time> label itself, the one tab stop; the tooltip opens
// in the top layer above it, outside the crop. Both sides run on the visual.mjs clock, and the kit's time prop is
// the v1.38 time's own datetime, so both show the same elapsed time. Ruling A15: .state-render (.j3-time-ago
// width: fit-content) and .usage-spec are page layout; the tool places the kit time at the v1.38 time's own point.
// Ruling A22 dates the tooltip from six days (Nov 10, 04:45 where v1.38 shows Tue 04:45); only the days state's
// tooltip changes, and the tool compares neither tooltip text nor the top layer outside the crop, so the change shows
// no difference here and needs no allow entry (an entry that matches nothing fails the run). Both sides read in the
// visual settings' zone, Asia/Shanghai, so the reader's-zone rule of A22 gives v1.38's labels too.
const states = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-tip-wrap > time.j3-time-ago`;
const example = n => `#example .usage-spec[data-example=J3RelativeTime] > .j3-cluster > .j3-tip-wrap:nth-child(${n}) > time.j3-time-ago`;
const kit = "#parity-time > time";

export default {
  id: "j3relativetime",
  route: "/components/j3relativetime/",
  v138: { hash: "j3relativetime" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3RelativeTime",
    props: { id: "parity-time" },
    // The same instant as the v1.38 specimen.
    copy: { time: { part: "root", attribute: "datetime" } },
  },
  parts: { root: ":scope" },
  states: {
    recent: { inventory: "Relative (recent)", drive: "rest", v138: states(1), kit },
    tooltip: { inventory: "Tooltip (short local time)", drive: "focus", v138: states(2), kit },
    hours: { inventory: "Relative (recent): the Example's 4 hr ago", drive: "rest", v138: example(2), kit },
    days: { inventory: "Relative (recent): the Example's month and day", drive: "rest", v138: example(3), kit },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  allow: [],
};
