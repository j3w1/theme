// A170: the shared error card differs in height only. Each chart adds its own exact pixel pins; none are shared.
export const OPERATIONS_ERROR_RULING = "Analyst A170 / A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error";
export const OPERATIONS_ERROR_CAUSE = "The error state is J3ErrorState, centred with a 32 ch measure per decision 287: +24 px height against v1.38's horizontal .j3-notice.error. The card is the whole captured root.";

const WIDE = [1440, 1280, 1024];
export const operationsErrorHeights = [
  { scale: 0.8, v138: 90.40625, kit: 114.40625 },
  { scale: 1, v138: 98, kit: 122 },
  { scale: 1.15, v138: 103.703125, kit: 127.703125 },
  { scale: 1.3, v138: 109.40625, kit: 133.40625 },
  ...WIDE.map(width => ({ scale: 2, width, v138: 136, kit: 160 })),
  { scale: 2, width: 412, v138: 172, kit: 196 },
].map(({ scale, width, v138, kit }) => ({
  id: `a35-error-root-height-s${String(scale).replace(".", "-")}${width ? `-w${width}` : ""}`,
  ruling: OPERATIONS_ERROR_RULING,
  cause: OPERATIONS_ERROR_CAUSE,
  removalTrigger: "permanent",
  state: "error",
  part: "root",
  property: "height",
  scale,
  ...(width ? { width } : {}),
  v138,
  kit,
}));
