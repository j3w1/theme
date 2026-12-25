// J3ApiTable against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 8: One event in #states.
export default {
  id: "j3apitable",
  route: "/components/j3apitable/",
  v138: { hash: "j3apitable" },
  kit: {
    fixture: "/tests/browser/parity-docs-kit.ts",
    component: "J3ApiTable",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    table: ':scope [role="table"]',
    code: ':scope [role="row"] > code',
  },
  states: {
    "one-event": {
      inventory: "One event",
      drive: "rest",
      v138: "#states .state-render > .grid-rail",
      kit: "#pk-api-table",
      props: {
        name: "Export",
        rows: [["@refresh", "event", "Request the latest estimate."]],
      },
    },
  },
  // Hosted 50854117195 and 50860169941. Only the sticky chip's bottom edge
  // and its rounded corners differ. Recheck when #451 passes placement through.
  allow: [
    {
      id: "a166-api-chip-bottom-edge",
      state: "one-event",
      ruling: "Analyst A166 (A115 class). At 1024 px and 200% text the v1.38 state-render offset is -0.171875 CSS px. Both chip rects end at y 503.46875.",
      cause: "A166: v1.38 docs placement dy moves the chip's inset-shadow bottom edge across a device row (A115 class)",
      removalTrigger: 451,
      pixels: {
        "w1024-dpr1-s2": {
          changed: 274,
          maxChannelDelta: 61,
          v138Size: "722x167",
          kitSize: "722x167",
          v138Sha256: "f378c0a4d07d404f9692c3a9b3cab70d7ae93c6bbe515041cce747a821cf1c76",
          kitSha256: "52c7c39415461fb7ac921a5efb5a877285d70bebb74e133d7627a42a41b6ff94",
        },
        "w1024-dpr2-s2": {
          changed: 1086,
          maxChannelDelta: 61,
          v138Size: "1444x334",
          kitSize: "1444x334",
          v138Sha256: "2db06b7f96ee49f2ef5a3a401e2fe6e19770748b32567190fac0f96980984a2f",
          kitSha256: "d70452dde2942396e0820dfd0733d85859dc4e818fcb8901d3cc245448df6d96",
        },
      },
    },
  ],
};
