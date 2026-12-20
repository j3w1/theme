// J3RouteProgress against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 31: on #j3routeprogress, the live J3RouteProgress specimen sits inside #example .route-bar-host
// (idle at rest, inline, 2 px tall, opacity 0); #states renders J3Progress .held-route placeholders instead of
// J3RouteProgress itself. With P5 (#221) kit.width: "container", parity-progress.ts sizes the relative host to the
// v1.38 host's measured width across viewports. Because the v1.38 #example specimen is idle at rest and parity.mjs has
// no click-drive for its external trigger button, active and trickle lack paired v1.38 visual captures here (their
// active, trickle, finishing, error and reduced-motion phases are verified behaviourally in progress.spec.mjs).
const host = "#example .usage-spec[data-example=J3RouteProgress] .route-bar-host > .j3-route-progress";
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
    active: { inventory: "Active (explicit progress)", drive: "rest", v138: host, kit, props: { progress: 54 } },
    trickle: { inventory: "Trickle (loading)", drive: "rest", v138: host, kit, props: { loading: true } },
  },
  allow: [],
};
