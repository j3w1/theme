// Half-open device-pixel bounds. Scan v3's flat interiors for the first and last
// non-background pixel of each label or icon, then include a clear margin for AA.
// For example the two crosses occupy 153..162 and 296..306 at y=97..106.
// The checks stay inside their frames. Unlike v1 the crop needs no translation.
const runs = [
  ["Topics", 43, 54, 108, 75], ["Releases", 61, 92, 142, 110], ["remove 1", 151, 95, 165, 109],
  ["Components", 184, 92, 286, 113], ["remove 2", 294, 95, 309, 109], ["chevron", 336, 96, 351, 108],
  ["lens", 68, 136, 93, 161], ["placeholder", 103, 139, 240, 160], ["Clear", 360, 139, 414, 157],
  ["check 1", 63, 182, 83, 198], ["check 2", 63, 218, 83, 234],
  ["row Releases", 90, 181, 175, 199], ["row Components", 90, 217, 196, 238],
  ["row Guides", 89, 253, 154, 271], ["row App themes", 89, 289, 196, 310],
];

function measure(image, left, top, right, bottom) {
  const { data, width } = image;
  const base = data[(top * width + left) * 4];
  const active = new Set();
  let mass = 0;
  let foreground = 0;
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const p = y * width + x;
      const ink = Math.max(0, data[p * 4] - base);
      mass += ink;
      if (ink >= 32) active.add(p);
      // Python's max on RGB tuples is lexicographic.
      foreground = Math.max(foreground, data.readUIntBE(p * 4, 3));
    }
  }
  return { active, mass, rgb: [foreground >> 16, (foreground >> 8) & 255, foreground & 255] };
}

export function compare(reference, actual) {
  const { width, height } = reference;
  if (actual.width !== width || actual.height !== height) throw new Error(`Unexpected crop ${actual.width} × ${actual.height}`);
  const glyph = new Uint8Array(width * height);
  const faults = [];
  const neighbors = [-width - 1, -width, -width + 1, -1, 0, 1, width - 1, width, width + 1];
  const missing = (a, b) => [...a].filter(p => !neighbors.some(offset => b.has(p + offset))).length;
  const ink = runs.map(([name, l, t, r, d]) => {
    for (let y = t; y < d; y++) glyph.fill(1, y * width + l, y * width + r);
    const a = measure(reference, l, t, r, d);
    const b = measure(actual, l, t, r, d);
    const missed = missing(a.active, b.active) + missing(b.active, a.active);
    const delta = Math.max(...a.rgb.map((value, i) => Math.abs(value - b.rgb[i])));
    if (missed || !a.mass || Math.abs(b.mass - a.mass) > 0.2 * a.mass || delta > 4) faults.push(name);
    return { name, delta, missed, mass: [a.mass, b.mass] };
  });
  let solid = 0;
  let solidMismatch = 0;
  const examples = [];
  for (let p = 0; p < glyph.length; p++) {
    if (glyph[p]) continue;
    solid++;
    if (reference.data.readUInt32BE(p * 4) !== actual.data.readUInt32BE(p * 4)) {
      solidMismatch++;
      if (examples.length < 5) examples.push([p % width, Math.floor(p / width)]);
    }
  }
  return { faults, ink, solid, solidMismatch, examples };
}
