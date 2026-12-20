// J3AppBar against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 9 draws two states in #states: Idle (no route bar) and Route navigating (2 px top progress),
// each with brand "app" and inline J3Tabs ("Work", "Logs"). Focus on the version stamp is driven by real keyboard
// input on the Idle specimen.
// Known unruled differences are left out of allow[] so hosted parity measures and reports them cleanly.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render .appbar-usage > .j3-app-bar`;
const kit = "#parity-app-bar";

export default {
  id: "j3appbar",
  route: "/components/j3appbar/",
  v138: { hash: "j3appbar" },
  kit: {
    fixture: "/tests/browser/parity-appbar.ts",
    component: "J3AppBar",
    width: "container",
    props: {
      id: "parity-app-bar",
      brand: "app",
      tabsLabel: "Sections",
      tabs: ["Work", "Logs"],
      activeTab: "Work",
      routeProgress: null,
    },
  },
  parts: {
    root: ":scope",
    bar: ":scope > div:first-child",
    brand: ":scope > div:first-child > strong",
    tablist: '[role="tablist"]',
    end: ":scope > div:first-child > div:last-child",
    version: ":scope > div:first-child > div:last-child small[tabindex]",
  },
  states: {
    idle: {
      inventory: "Idle (no route bar)",
      drive: "rest",
      v138: unit(1),
      kit,
    },
    "route-navigating": {
      inventory: "Route navigating (2 px top progress)",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { activeTab: "Logs", routeProgress: 58 },
    },
    focus: {
      inventory: "Keyboard focus on version stamp (Idle specimen)",
      drive: "focus",
      target: "version",
      v138: unit(1),
      kit,
    },
  },
  allow: [],
};
