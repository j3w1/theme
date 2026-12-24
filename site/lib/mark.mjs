/* The j3w1 mark as pixels (rule icon.j3w1, #721). The kit's traced SVG is the one source: every icon file and the
   mark in the social images are drawn from it when the site is built, so no image of it is kept in the repository.
   The SVG holds straight edges only (M, H, V, L and Z), which is all this reads. */
import fs from "node:fs/promises";
import path from "node:path";
import { PNG } from "pngjs";
import { repoRoot } from "../../scripts/lib/fs.mjs";

const MARK_FILE = path.join(repoRoot, "packages/ui/src/icons/j3w1-mark.svg");
const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];
const PNG_SIZES = [32, 192, 512];
const APPLE_SIZE = 180;
const ROWS = 16; // sampled rows in a pixel; the coverage along a row is exact

/**
 * The icon files and how a page links them.
 * @type {ReadonlyArray<Record<string, string>>}
 */
export const ICON_LINKS = Object.freeze([
  { rel: "icon", href: "favicon.ico", sizes: ICO_SIZES.map((size) => `${size}x${size}`).join(" ") },
  { rel: "icon", type: "image/svg+xml", sizes: "any", href: "favicon.svg" },
  ...PNG_SIZES.map((size) => ({ rel: "icon", type: "image/png", sizes: `${size}x${size}`, href: `icon-${size}.png` })),
  { rel: "apple-touch-icon", sizes: `${APPLE_SIZE}x${APPLE_SIZE}`, href: "apple-touch-icon.png" },
]);

const channels = (hex) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));

function outline(d) {
  const rings = [];
  let [x, y] = [0, 0];
  for (const [, command, args] of d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
    const n = (args.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (command === "Z") continue;
    if (command === "H" && n.length === 1) [x] = n;
    else if (command === "V" && n.length === 1) [y] = n;
    else if ("ML".includes(command) && n.length === 2) [x, y] = n;
    else throw new Error(`j3w1-mark.svg: unsupported path command ${command}${args}`);
    if (command === "M") rings.push([]);
    rings.at(-1).push([x, y]);
  }
  return rings;
}

/** Read the mark: its box and its shapes, each a colour and its rings of points in box units. */
export async function loadMark() {
  const svg = await fs.readFile(MARK_FILE, "utf8");
  const [, width, height, fill] = /viewBox="0 0 (\d+) (\d+)" fill="(#[0-9a-f]{6})" fill-rule="evenodd"/.exec(svg) ?? [];
  const [, sx, sy, dx, dy] = /<g transform="scale\(([\d.]+) ([\d.]+)\) translate\((-?[\d.]+) (-?[\d.]+)\)">/.exec(svg)?.map(Number) ?? [];
  // Anything the reader below would skip stops the build, instead of an icon that lacks it.
  const unread = svg.replace(/<svg [^>]*>|<\/svg>|<title>[^<]*<\/title>|<\/g>|<path id="[\w-]+"(?: fill="#[0-9a-f]{6}")? d="[^"]+"\/>/g, "")
    .replace(/<g transform="[^"]*">/, "").trim();
  if (unread) throw new Error(`j3w1-mark.svg: cannot draw ${unread.slice(0, 80)}`);
  const shapes = [...svg.matchAll(/<path ([^>]*)\/>/g)].map(([, attributes]) => ({
    color: channels(/fill="([^"]+)"/.exec(attributes)?.[1] ?? fill),
    rings: outline(/\bd="([^"]+)"/.exec(attributes)[1]).map((ring) => ring.map(([x, y]) => [(x + dx) * sx, (y + dy) * sy])),
  }));
  if (!width || !sx || !shapes.length) throw new Error("j3w1-mark.svg: the mark's box, transform or shapes are not readable");
  return { svg, width: Number(width), height: Number(height), shapes };
}

/** Draw the mark `size` pixels high into `png`, its box starting at x, y. */
export function drawMark(png, mark, x, y, size) {
  const scale = size / mark.height;
  for (const { color, rings } of mark.shapes) {
    const edges = rings.flatMap((ring) => ring.map((from, i) => [from, ring[(i + 1) % ring.length]]))
      .map((edge) => edge.map(([px, py]) => [x + px * scale, y + py * scale]));
    for (let row = Math.max(0, Math.floor(y)); row < Math.min(png.height, Math.ceil(y + size)); row += 1) {
      const cover = new Float64Array(png.width);
      for (let sample = 0; sample < ROWS; sample += 1) {
        const at = row + (sample + 0.5) / ROWS;
        const crossings = edges.filter(([a, b]) => (a[1] <= at) !== (b[1] <= at))
          .map(([a, b]) => a[0] + ((at - a[1]) * (b[0] - a[0])) / (b[1] - a[1])).sort((a, b) => a - b);
        for (let i = 0; i < crossings.length; i += 2) {
          const [left, right] = [Math.max(0, crossings[i]), Math.min(png.width, crossings[i + 1])];
          for (let column = Math.floor(left); column < right; column += 1) {
            cover[column] += (Math.min(right, column + 1) - Math.max(left, column)) / ROWS;
          }
        }
      }
      cover.forEach((alpha, column) => {
        if (alpha <= 0) return;
        const i = (row * png.width + column) * 4;
        const under = (png.data[i + 3] / 255) * (1 - alpha);
        const total = alpha + under;
        color.forEach((value, c) => { png.data[i + c] = Math.round((value * alpha + png.data[i + c] * under) / total); });
        png.data[i + 3] = Math.round(total * 255);
      });
    }
  }
}

// The mark fills the height and stands in the middle of the square.
function icon(mark, size, background) {
  const png = new PNG({ width: size, height: size });
  if (background) for (let i = 0; i < png.data.length; i += 4) png.data.set(background, i);
  drawMark(png, mark, (size - (size * mark.width) / mark.height) / 2, 0, size);
  return PNG.sync.write(png, { colorType: background ? 2 : 6, deflateLevel: 9 });
}

function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, bytes }, i) => {
    const at = 6 + 16 * i;
    head[at] = head[at + 1] = size % 256; // 0 stands for 256
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(bytes.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += bytes.length;
  });
  return Buffer.concat([head, ...images.map(({ bytes }) => bytes)]);
}

/** Write every icon file into `outDir`. `background` is the canvas colour of the opaque Apple icon. */
export async function emitIcons(outDir, mark, background) {
  const files = {
    "favicon.svg": mark.svg,
    "favicon.ico": ico(ICO_SIZES.map((size) => ({ size, bytes: icon(mark, size) }))),
    "apple-touch-icon.png": icon(mark, APPLE_SIZE, background),
    ...Object.fromEntries(PNG_SIZES.map((size) => [`icon-${size}.png`, icon(mark, size)])),
  };
  await Promise.all(Object.entries(files).map(([name, bytes]) => fs.writeFile(path.join(outDir, name), bytes)));
}
