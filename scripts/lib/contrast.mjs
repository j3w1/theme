/* WCAG 2.x contrast on resolved sRGB token values.

   Luminance is computed from the float components, never re-derived from the
   hex string; a translucent foreground or background is composited over the
   surface first; the pass decision uses the unrounded ratio while the
   displayed ratio is rounded to two decimals (so 4.4996 reads 4.50 and still
   fails). */

import { colorValue, componentsToHex as toHex } from "./color.mjs";

export const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

export const luminance = ({ components: [r, g, b] }) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

export const luminanceRgb = channels => luminance({ components: channels.map(c => c / 255) });
export const luminanceHex = hex => luminance(colorValue(hex));
export const contrastHex = (a, b) => ratio(colorValue(a), colorValue(b));

// CIE76 colour distance of two opaque sRGB colours, through XYZ (D65) to Lab.
function toLab(components) {
  const [r, g, b] = components.map(linear);
  const xyz = [
    (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047,
    0.2126 * r + 0.7152 * g + 0.0722 * b,
    (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883,
  ];
  const [x, y, z] = xyz.map((value) =>
    value > 216 / 24389 ? Math.cbrt(value) : (24389 / 27 * value + 16) / 116);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

export function deltaE76(a, b) {
  const [l1, a1, b1] = toLab(a);
  const [l2, a2, b2] = toLab(b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

/* Composites `top` (with alpha) over `under` (assumed opaque). */
export const composite = (top, under) => {
  const a = top.alpha ?? 1;
  if (a >= 1) return top;
  const components = top.components.map((c, i) => c * a + under.components[i] * (1 - a));
  return { colorSpace: "srgb", components, alpha: 1, hex: toHex(components) };
};

export const ratio = (fg, bg) => {
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};

export const round2 = (n) => Math.round(n * 100) / 100;

/* Evaluates one declared pair of resolved colour values. `surface` is the
   opaque colour behind a translucent background, when known. */
export const evaluatePair = ({ fg, bg, min = 4.5, kind = "text", surface = null, label = null, state = null, waiver = null }) => {
  const bgOpaque = (bg.alpha ?? 1) < 1 && surface ? composite(bg, surface) : bg;
  const fgOpaque = (fg.alpha ?? 1) < 1 ? composite(fg, bgOpaque) : fg;
  const value = ratio(fgOpaque, bgOpaque);
  return {
    label,
    state,
    kind,
    min,
    fg: fgOpaque.hex,
    bg: bgOpaque.hex,
    ratio: value,
    display: round2(value).toFixed(2),
    pass: value >= min,
    waiver,
  };
};
