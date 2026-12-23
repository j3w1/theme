// A53 applies to the inherited line box only. Keep pixel and geometry checks independent.
export const operationsLoading = [
  [0.8, "16.64px", "14.4px"],
  [1, "20.8px", "18px"],
  [1.15, "23.92px", "20.7px"],
  [1.3, "27.04px", "23.4px"],
  [2, "41.6px", "36px"],
].map(([scale, v138, kit]) => ({
  id: `a53-loading-line-height-s${String(scale).replace(".", "-")}`,
  ruling: "Analyst A53 / A50.1, A25 and D-061",
  cause: "The loading skeleton inherits the docs article line height in v1.38 and the provider body line height in the kit.",
  removalTrigger: "permanent",
  state: "loading",
  part: "root",
  property: "line-height",
  scale,
  v138,
  kit,
}));
