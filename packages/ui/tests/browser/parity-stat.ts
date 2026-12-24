// Kit side of the J3Stat v1.38 parity description (tests/parity/j3stat.mjs): parity.ts, plus one input.
// grid: v1.38 draws the sample in a grid of equal columns, so the measured container is the whole row. It names the
// smallest column, the gap and the number of tiles; the width given to the component is that of one column, in the browser's 1/64 px
// steps: the last column takes the remainder.
export const parityInputs = ["grid"];

type Grid = { min: number; gap: number; tiles: number };
type Input = { inputs?: { grid?: Grid }; width?: number | null };
const page = window as unknown as { parityInput?: Input };
const grid = page.parityInput?.inputs?.grid;

if (page.parityInput && grid) {
  const row = page.parityInput.width;
  if (typeof row !== "number") throw new Error("parity-stat.ts: the grid input needs the measured container width");
  const columns = Math.max(1, Math.min(grid.tiles, Math.floor((row + grid.gap) / (grid.min + grid.gap))));
  page.parityInput = { ...page.parityInput, width: Math.ceil(((row - grid.gap * (columns - 1)) / columns) * 64) / 64 };
}
if (page.parityInput) await import("./parity");
