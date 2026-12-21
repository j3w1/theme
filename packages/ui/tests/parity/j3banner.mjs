// J3Banner against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 28 draws the four tone banners in #states via Usage (info, warning, error/danger, ok).
// The dismissed state has no v1.38 reference specimen and is verified by unit and Chromium browser specs.
const item = (n) => `#states .usage-spec[data-example=J3Banner] > .j3-stack > .j3-notice.banner:nth-child(${n})`;
const kit = "#parity-banner";

export default {
  id: "j3banner",
  route: "/components/j3banner/",
  v138: { hash: "j3banner" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Banner",
    props: { id: "parity-banner" },
    width: "container",
  },
  parts: {
    root: ":scope",
    title: "strong",
  },
  states: {
    info: {
      inventory: "info",
      drive: "rest",
      v138: item(1),
      kit,
      props: { state: "info", title: "Read only" },
    },
    warning: {
      inventory: "warning",
      drive: "rest",
      v138: item(2),
      kit,
      props: { state: "warning", title: "Check the address" },
    },
    danger: {
      inventory: "danger",
      drive: "rest",
      v138: item(3),
      kit,
      props: { state: "error", title: "Save failed" },
    },
    ok: {
      inventory: "ok",
      drive: "rest",
      v138: item(4),
      kit,
      props: { state: "ok", title: "Draft saved" },
    },
  },
  allow: [],
};
