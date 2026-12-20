// J3RouteProgress against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 31: on #j3routeprogress, the live J3RouteProgress specimen sits inside #example .route-bar-host
// (idle at rest, inline, 2 px tall, opacity 0); #states renders J3Progress .held-route placeholders instead of
// J3RouteProgress itself. Active, finishing, error and reduced-motion states are verified in progress.spec.mjs.
export default {
  id: "j3routeprogress",
  route: "/components/j3routeprogress/",
  v138: { hash: "j3routeprogress" },
  kit: {
    fixture: "/tests/browser/parity-progress.ts",
    component: "J3RouteProgress",
    props: {},
  },
  parts: {
    root: ":scope",
    fill: ":scope > span:first-child",
  },
  states: {
    idle: {
      inventory: "Idle (hidden)",
      drive: "rest",
      v138: "#example .usage-spec[data-example=J3RouteProgress] .route-bar-host > .j3-route-progress",
      kit: "#pp-route-idle",
    },
  },
  allow: [],
};
