// J3PlatformMark against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C5 row 1: the v1.38 #j3platformmark page draws the three registered marks (north, east, studio)
// inside J3Chip items in #states .usage-spec[data-example=J3PlatformMark] > .j3-cluster.
// Brand colour off, black-and-white marks (tiktok, apple, x, github, ios, apple-pay), built-in brand artwork,
// and unknown grid fallback are verified in packages/ui/tests/marks.test.ts and marks.spec.mjs.
const chipMark = (n) =>
  `#states .usage-spec[data-example=J3PlatformMark] > .j3-cluster > .j3-chip:nth-child(${n}) > .j3-platform`;

export default {
  id: "j3platformmark",
  route: "/components/j3platformmark/",
  v138: { hash: "j3platformmark" },
  kit: {
    fixture: "/tests/browser/parity-marks.ts",
    component: "J3PlatformMark",
    props: {},
  },
  parts: { root: ":scope" },
  states: {
    north: { inventory: "registered mark: north", drive: "rest", v138: chipMark(1), kit: "#pm-north" },
    east: { inventory: "registered mark: east", drive: "rest", v138: chipMark(2), kit: "#pm-east" },
    studio: { inventory: "registered mark: studio", drive: "rest", v138: chipMark(3), kit: "#pm-studio" },
  },
  allow: [],
};
