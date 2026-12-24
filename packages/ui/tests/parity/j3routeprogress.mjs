// J3RouteProgress against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 31: the live J3RouteProgress specimen sits inside #example .route-bar-host (inline, 2 px tall);
// #states renders J3Progress .held-route placeholders instead of J3RouteProgress itself. With P5 (#221) kit.width:
// "container", parity-progress.ts sizes the relative host to the v1.38 host's measured width across viewports.
// A514: v1.38's "Start route" button starts the bar for trickle; with reduced motion both sides stand still at 48 %.
// v1.38's page has no J3RouteProgress with a fixed progress, so that isn't compared; progress.spec.mjs covers its
// behaviour. The error colour isn't compared either: with reduced motion v1.38 hides it again at once.
const host = "#example .usage-spec[data-example=J3RouteProgress] .route-bar-host > .j3-route-progress";
const start = "#example .usage-spec[data-example=J3RouteProgress] .j3-cluster > .btn:nth-child(1)";
const kit = "#parity-route-progress";

export default {
  id: "j3routeprogress",
  route: "/components/j3routeprogress/",
  v138: { hash: "j3routeprogress" },
  kit: {
    fixture: "/tests/browser/parity-progress.ts",
    component: "J3RouteProgress",
    props: { id: "parity-route-progress", inline: true, label: "Opening route" },
    width: "container",
  },
  parts: {
    root: ":scope",
    fill: ":scope span:first-child",
  },
  states: {
    idle: { inventory: "Idle (hidden)", drive: "rest", v138: host, kit, props: { state: "idle" } },
    trickle: {
      inventory: "Trickle (loading)", drive: "rest", v138: host, kit, props: { loading: true },
      v138Open: { trigger: start, whenHidden: true },
    },
  },
  allow: [],
};
