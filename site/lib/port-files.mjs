/* The File cell of the Editor exports page. No imports: the browser bundle uses it too. */

const MOST = 5;
const SHOWN = 4;

/** Split a cell of `file` marks. A port with more than five files shows its first four; `folder` holds them all. */
export function splitPortFiles(cell) {
  const files = cell.replaceAll("`", "").split(", ");
  const folder = files[0].split("/").slice(0, 3).join("/");
  const shown = files.length > MOST ? files.slice(0, SHOWN) : files;
  return { shown, rest: files.length - shown.length, total: files.length, folder };
}
