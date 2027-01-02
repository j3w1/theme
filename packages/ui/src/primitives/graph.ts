import { onBeforeUnmount } from "vue";
import {
  GRAPH_COLOR_ROLES,
  type J3GraphColorRole,
  type J3GraphGroup,
  type J3GraphLayoutPlacement,
  type J3GraphLink,
  type J3GraphNode,
  type J3GraphNodeId,
  type J3GraphPulseKind,
} from "../metadata/graph";

// Pure graph geometry, rectilinear routing, strict colour validation, and comet sampling (v1.38 graph.js + routing.js).
// Zero module-scope Map/Set/WeakMap/ref allocations (all mutable state is per-call or per-component).

export type RgbTriple = readonly [number, number, number];
export type GraphPoint = [number, number];

export interface GraphRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PositionedGraphNode extends GraphRect {
  node: J3GraphNode;
  id: J3GraphNodeId;
  index: number;
}

export interface PositionedGraphRegion extends GraphRect {
  group: J3GraphGroup;
  id: J3GraphNodeId;
}

export interface RoutedGraphEdge {
  link: J3GraphLink;
  id: string | number;
  x: number;
  y: number;
  lw: number;
  lh: number;
  pts: GraphPoint[];
  path: string;
  trunk?: boolean;
}

export interface GraphCometSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  w: number;
  o: number;
}

export interface GraphCometFrame {
  hx: number;
  hy: number;
  r: number;
  hr: number;
  o: number;
  segs: GraphCometSegment[];
  color: string;
}

export interface ResolvedNodeColor {
  css: string;
  weak: boolean;
  dotCss: string | undefined;
}

export interface ResolvedRegionColor {
  source: string;
  frame: string;
  ink: string;
  lightened: boolean;
  resolvedOnHost: boolean;
}

export const COMET_SPEED_PX_PER_SEC = 110;
export const COMET_PAUSE_MS = 850;
export const MAX_COORD = 100_000;
export const MIN_NODE_WIDTH = 44;
export const MAX_NODE_WIDTH = 4_000;
export const MIN_VIEWPORT_HEIGHT = 80;
export const MAX_VIEWPORT_HEIGHT = 4_000;

/** Precomputed exact sRGB triples matching tokens/ for approved v5 roles (no DOM probing). */
const ROLE_RGB: Readonly<Record<J3GraphColorRole, RgbTriple>> = {
  accent: [247, 63, 53],
  active: [229, 57, 53],
  bright: [255, 162, 167],
  heading: [244, 238, 238],
  text: [233, 148, 153],
  rose: [233, 148, 153],
  muted: [189, 120, 125],
  subtle: [166, 106, 110],
  edge: [152, 111, 114],
  line: [72, 43, 43],
  primary: [125, 19, 16],
  control: [200, 26, 26],
  danger: [240, 113, 120],
  gold: [242, 198, 114],
  warn: [229, 192, 123],
  green: [130, 217, 160],
  ok: [111, 214, 152],
  string: [126, 227, 168],
  violet: [217, 166, 255],
  ember: [255, 94, 115],
  sky: [130, 180, 255],
  info: [138, 196, 255],
  working: [138, 196, 255],
};

/** Pulse kind to approved v5 role CSS variable (v1.38 graph.js:228). */
const PULSE_KIND_COLORS: Readonly<Record<J3GraphPulseKind, string>> = {
  fail: "var(--color-v5-danger)",
  failed: "var(--color-v5-danger)",
  error: "var(--color-v5-danger)",
  question: "var(--color-v5-gold)",
};

const VAR_TOKEN_RE = /^var\(\s*(--[a-z0-9-]+)\s*\)$/;
const HEX3_RE = /^#([0-9a-f]{3})$/i;
const HEX4_RE = /^#([0-9a-f]{4})$/i;
const HEX6_RE = /^#([0-9a-f]{6})$/i;
const HEX8_RE = /^#([0-9a-f]{8})$/i;
const RGB_COMMA_RE = /^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*(\d*\.?\d+%?))?\s*\)$/i;
const RGB_SPACE_RE = /^rgba?\(\s*(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)(?:\s*\/\s*(\d*\.?\d+%?))?\s*\)$/i;
const HSL_COMMA_RE = /^hsla?\(\s*(-?\d+(?:\.\d+)?)\s*(?:deg)?\s*,\s*(\d+(?:\.\d+)?)%\s*,\s*(\d+(?:\.\d+)?)%(?:\s*,\s*(\d*\.?\d+%?))?\s*\)$/i;
const HSL_SPACE_RE = /^hsla?\(\s*(-?\d+(?:\.\d+)?)\s*(?:deg)?\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%(?:\s*\/\s*(\d*\.?\d+%?))?\s*\)$/i;

export function typedIdKey(id: string | number): string {
  return typeof id === "number" ? `n:${id}` : `s:${id}`;
}

export function compactArray<T>(arr: readonly T[] | undefined): T[] {
  if (!Array.isArray(arr)) return [];
  const out: T[] = [];
  for (let i = 0; i < arr.length; i += 1) {
    if (i in arr && arr[i] != null) out.push(arr[i]);
  }
  return out;
}

export function graphLabel(item: { label?: string; title?: string; name?: string } | string | number | null | undefined): string {
  if (item == null) return "";
  if (typeof item === "string" || typeof item === "number") return String(item);
  return item.label ?? item.title ?? item.name ?? "";
}

export function graphKey(
  item: { id?: J3GraphNodeId; key?: J3GraphNodeId; value?: J3GraphNodeId; label?: string; title?: string; name?: string } | J3GraphNodeId,
): J3GraphNodeId {
  if (typeof item === "number" || typeof item === "string") return item;
  return item.value ?? item.id ?? item.key ?? graphLabel(item);
}

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function safeCoord(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  return Math.min(MAX_COORD, Math.max(-MAX_COORD, value));
}

export function safeDimension(value: unknown, min: number, max: number): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return undefined;
  return Math.min(max, Math.max(min, value));
}

function hslToRgb(hDeg: number, sPct: number, lPct: number): RgbTriple {
  const h = ((hDeg % 360) + 360) % 360;
  const s = sPct / 100;
  const l = lPct / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) {
    r = c; g = x;
  } else if (h < 120) {
    r = x; g = c;
  } else if (h < 180) {
    g = c; b = x;
  } else if (h < 240) {
    g = x; b = c;
  } else if (h < 300) {
    r = x; b = c;
  } else {
    r = c; b = x;
  }
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

function parseAlphaValue(raw: string | undefined): number | null {
  if (raw === undefined) return 1;
  if (raw.endsWith("%")) {
    const pct = Number(raw.slice(0, -1));
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) return null;
    return pct / 100;
  }
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0 || num > 1) return null;
  return num;
}

function compositeOnBlack(rgb: RgbTriple, alpha: number): RgbTriple | null {
  if (!Number.isFinite(alpha) || alpha < 0.01 || alpha > 1) return null;
  if (alpha >= 0.999) return [Math.round(rgb[0]), Math.round(rgb[1]), Math.round(rgb[2])];
  return [Math.round(rgb[0] * alpha), Math.round(rgb[1] * alpha), Math.round(rgb[2] * alpha)];
}

/** Pure JS parser for validated #rgb/#rgba/#rrggbb/#rrggbbaa, rgb/rgba(...), hsl/hsla(...) identity colour literals. Rejects any CSS injection. */
export function parseSafeColorLiteral(raw: string): RgbTriple | null {
  if (/[\r\n]/.test(raw)) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 64) return null;
  if (/[;{}'"\\<>()\n\r\t]/.test(trimmed.replace(/^(?:rgba?|hsla?)\(/i, "").replace(/\)$/, ""))) return null;
  const m3 = trimmed.match(HEX3_RE);
  if (m3) {
    const [a, b, c] = m3[1];
    return [parseInt(a + a, 16), parseInt(b + b, 16), parseInt(c + c, 16)];
  }
  const m4 = trimmed.match(HEX4_RE);
  if (m4) {
    const [a, b, c, d] = m4[1];
    const alpha = parseInt(d + d, 16) / 255;
    return compositeOnBlack([parseInt(a + a, 16), parseInt(b + b, 16), parseInt(c + c, 16)], alpha);
  }
  const m6 = trimmed.match(HEX6_RE);
  if (m6) {
    const h = m6[1];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  const m8 = trimmed.match(HEX8_RE);
  if (m8) {
    const h = m8[1];
    const alpha = parseInt(h.slice(6, 8), 16) / 255;
    return compositeOnBlack(
      [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)],
      alpha,
    );
  }
  const mRgb = trimmed.match(RGB_COMMA_RE) ?? trimmed.match(RGB_SPACE_RE);
  if (mRgb) {
    const r = Number(mRgb[1]);
    const g = Number(mRgb[2]);
    const b = Number(mRgb[3]);
    const alpha = parseAlphaValue(mRgb[4]);
    if (alpha !== null && r <= 255 && g <= 255 && b <= 255) {
      return compositeOnBlack([r, g, b], alpha);
    }
    return null;
  }
  const mHsl = trimmed.match(HSL_COMMA_RE) ?? trimmed.match(HSL_SPACE_RE);
  if (mHsl) {
    const h = Number(mHsl[1]);
    const s = Number(mHsl[2]);
    const l = Number(mHsl[3]);
    const alpha = parseAlphaValue(mHsl[4]);
    if (alpha !== null && Number.isFinite(h) && s >= 0 && s <= 100 && l >= 0 && l <= 100) {
      return compositeOnBlack(hslToRgb(h, s, l), alpha);
    }
    return null;
  }
  return null;
}

export function rgbCss(rgb: RgbTriple): string {
  return `rgb(${rgb[0]} ${rgb[1]} ${rgb[2]})`;
}

function relativeLuminance(rgb: RgbTriple): number {
  let total = 0;
  const weights = [0.2126, 0.7152, 0.0722];
  for (let i = 0; i < 3; i += 1) {
    const v = rgb[i] / 255;
    const lin = v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    total += lin * weights[i];
  }
  return total;
}

/** WCAG contrast ratio against true black (#000000). */
export function contrastOnBlack(rgb: RgbTriple): number {
  return (relativeLuminance(rgb) + 0.05) / 0.05;
}

/** Lighten an RGB triple toward white in 2 % steps until the target WCAG ratio on black is met (v1.38 graph.js:31). */
export function lightenRgbTo(rgb: RgbTriple, ratio: number): RgbTriple {
  let current: RgbTriple = rgb;
  for (let t = 0; contrastOnBlack(current) < ratio && t < 1;) {
    t = Math.min(1, t + 0.02);
    current = [
      Math.round(rgb[0] + (255 - rgb[0]) * t),
      Math.round(rgb[1] + (255 - rgb[1]) * t),
      Math.round(rgb[2] + (255 - rgb[2]) * t),
    ];
  }
  return current;
}

function rgbHueSaturation(rgb: RgbTriple): { h: number; s: number } {
  const r = rgb[0] / 255;
  const g = rgb[1] / 255;
  const b = rgb[2] / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return { h: 0, s: 0 };
  const l = (max + min) / 2;
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return { h, s };
}

/** Rejects orange/peach/salmon (5°–50°) and blue (190°–250°) on graph identity paint (chart.graph, colour.identity-exceptions). */
export function isBannedIdentityHue(rgb: RgbTriple): boolean {
  const { h, s } = rgbHueSaturation(rgb);
  if (s < 0.05) return false;
  return (h >= 5 && h <= 50) || (h >= 190 && h <= 250);
}

function redirectBannedIdentity(css: string, rgb: RgbTriple | null): { css: string; rgb: RgbTriple | null } {
  if (rgb && isBannedIdentityHue(rgb)) {
    return { css: "var(--color-v5-rose)", rgb: ROLE_RGB.rose };
  }
  return { css, rgb };
}

/**
 * Strictly validate and resolve a graph/node colour input without DOM probing or CSS injection.
 * Accepts:
 * 1) Approved v5 role key (e.g. "accent", "green", "violet", "line");
 * 2) Strict single custom property var(--color-v5-...), var(--j3-...), or known v5 alias var(--accent);
 * 3) Strictly validated app identity colour literal (#rgb, #rrggbb, rgb(...), hsl(...)) reconstructed as canonical rgb(...).
 * Redirects banned identity hues (5°–50° orange/peach/salmon and 190°–250° blue) to var(--color-v5-rose).
 * Returns null for anything unsafe or malformed.
 */
export function resolveGraphColor(
  input: unknown,
  host?: Element | null,
): { css: string; rgb: RgbTriple | null } | null {
  if (typeof input !== "string" || /[\r\n]/.test(input)) return null;
  const raw = input.trim();
  if (!raw || raw.length > 64) return null;

  // 1. Approved v5 role key
  if (Object.hasOwn(GRAPH_COLOR_ROLES, raw)) {
    const role = raw as J3GraphColorRole;
    return redirectBannedIdentity(GRAPH_COLOR_ROLES[role], ROLE_RGB[role]);
  }

  // 2. Strictly validated single CSS custom property var(--...) with no fallback or injection
  const varMatch = raw.match(VAR_TOKEN_RE);
  if (varMatch) {
    const prop = varMatch[1];
    // Canonical --color-v5-<role>
    if (prop.startsWith("--color-v5-")) {
      const shortName = prop.slice("--color-v5-".length);
      if (Object.hasOwn(ROLE_RGB, shortName)) {
        return redirectBannedIdentity(`var(${prop})`, ROLE_RGB[shortName as J3GraphColorRole]);
      }
      // Allow any strictly formatted --color-v5-* token; enforce hue/contrast after mount (fail closed if unresolved)
      const probed = readHostCustomPropertyRgb(prop, host);
      if (!probed.checked) return { css: `var(${prop})`, rgb: null };
      if (!probed.rgb) return { css: "var(--color-v5-rose)", rgb: ROLE_RGB.rose };
      return redirectBannedIdentity(`var(${prop})`, probed.rgb);
    }
    // Short approved v5 alias var(--accent) -> canonical var(--color-v5-accent)
    const bareName = prop.slice(2);
    if (Object.hasOwn(GRAPH_COLOR_ROLES, bareName)) {
      const role = bareName as J3GraphColorRole;
      return redirectBannedIdentity(GRAPH_COLOR_ROLES[role], ROLE_RGB[role]);
    }
    // Consumer-scoped --j3-* custom property: deterministic pre-mount, strictly checked post-mount (fail closed)
    if (prop.startsWith("--j3-")) {
      const probed = readHostCustomPropertyRgb(prop, host);
      if (!probed.checked) return { css: `var(${prop})`, rgb: null };
      if (!probed.rgb) return { css: "var(--color-v5-rose)", rgb: ROLE_RGB.rose };
      return redirectBannedIdentity(`var(${prop})`, probed.rgb);
    }
    return null;
  }

  // 3. Strictly validated app identity colour literal (colour.identity-exceptions)
  const literalRgb = parseSafeColorLiteral(raw);
  if (literalRgb) {
    return redirectBannedIdentity(rgbCss(literalRgb), literalRgb);
  }

  return null;
}

function readHostCustomPropertyRgb(prop: string, host?: Element | null): { checked: boolean; rgb: RgbTriple | null } {
  if (!host || typeof window === "undefined" || typeof getComputedStyle !== "function") {
    return { checked: false, rgb: null };
  }
  const style = getComputedStyle(host);
  const visited = new Set<string>();
  let currentProp = prop;
  for (let depth = 0; depth < 4; depth += 1) {
    if (visited.has(currentProp)) return { checked: true, rgb: null };
    visited.add(currentProp);
    const value = style.getPropertyValue(currentProp).trim();
    if (!value) return { checked: true, rgb: null };
    const literal = parseSafeColorLiteral(value);
    if (literal) return { checked: true, rgb: literal };
    const nextVar = value.match(VAR_TOKEN_RE);
    if (!nextVar) return { checked: true, rgb: null };
    const nextProp = nextVar[1];
    if (nextProp.startsWith("--color-v5-")) {
      const shortName = nextProp.slice("--color-v5-".length);
      if (Object.hasOwn(ROLE_RGB, shortName)) {
        return { checked: true, rgb: ROLE_RGB[shortName as J3GraphColorRole] };
      }
    }
    const bareName = nextProp.slice(2);
    if (Object.hasOwn(ROLE_RGB, bareName)) {
      return { checked: true, rgb: ROLE_RGB[bareName as J3GraphColorRole] };
    }
    currentProp = nextProp;
  }
  return { checked: true, rgb: null };
}

export function resolvePulseKindColor(kind: unknown): string | null {
  if (typeof kind !== "string" || !Object.hasOwn(PULSE_KIND_COLORS, kind)) return null;
  return PULSE_KIND_COLORS[kind as J3GraphPulseKind];
}

/** Resolve node identity colour with WCAG 3:1 frame threshold, dot lightening, and 5°–50° / 190°–250° hue exclusions. */
export function resolveNodeColor(input: unknown, host?: Element | null): ResolvedNodeColor | null {
  const resolved = resolveGraphColor(input, host);
  if (!resolved) return null;
  if (!resolved.rgb) return { css: resolved.css, weak: false, dotCss: undefined };
  const weak = contrastOnBlack(resolved.rgb) < 3;
  const dotRgb = weak ? lightenRgbTo(resolved.rgb, 3) : null;
  const dotCss = dotRgb ? (isBannedIdentityHue(dotRgb) ? "var(--color-v5-rose)" : rgbCss(dotRgb)) : undefined;
  return { css: resolved.css, weak, dotCss };
}

/** Resolve region identity colour: frame >= 3:1, label >= 4.5:1 on black, and 5°–50° / 190°–250° hue exclusions -> rose. */
export function resolveRegionColor(input: unknown, host?: Element | null): ResolvedRegionColor | null {
  if (typeof input !== "string") return null;
  const resolved = resolveGraphColor(input, host);
  if (!resolved) return null;
  const resolvedOnHost = Boolean(host);
  if (!resolved.rgb) {
    return { source: input, frame: resolved.css, ink: resolved.css, lightened: false, resolvedOnHost };
  }
  const rgb = resolved.rgb;
  const frameRgb = contrastOnBlack(rgb) >= 3 ? rgb : lightenRgbTo(rgb, 3);
  const inkRgb = contrastOnBlack(rgb) >= 4.5 ? rgb : lightenRgbTo(rgb, 4.5);
  const lightened = frameRgb !== rgb || inkRgb !== rgb;
  const ink = isBannedIdentityHue(inkRgb)
    ? "var(--color-v5-rose)"
    : inkRgb === rgb
      ? resolved.css
      : rgbCss(inkRgb);
  const frame = isBannedIdentityHue(frameRgb)
    ? "var(--color-v5-rose)"
    : frameRgb === rgb
      ? resolved.css
      : rgbCss(frameRgb);
  return { source: input, frame, ink, lightened, resolvedOnHost };
}

// ── Rectilinear visibility-grid router (v1.38 routing.js) ─────────────────────

const rectCenter = (r: GraphRect): GraphPoint => [r.x + r.w / 2, r.y + r.h / 2];

function crosses(a: GraphPoint, b: GraphPoint, r: GraphRect, pad = 0): boolean {
  let lo = 0;
  let hi = 1;
  const axes: readonly [0 | 1, number, number][] = [
    [0, r.x - pad, r.x + r.w + pad],
    [1, r.y - pad, r.y + r.h + pad],
  ];
  for (const [i, start, end] of axes) {
    const delta = b[i] - a[i];
    if (!delta) {
      if (a[i] <= start || a[i] >= end) return false;
      continue;
    }
    const t1 = (start - a[i]) / delta;
    const t2 = (end - a[i]) / delta;
    lo = Math.max(lo, Math.min(t1, t2));
    hi = Math.min(hi, Math.max(t1, t2));
    if (lo >= hi) return false;
  }
  return true;
}

const manhattan = (a: GraphPoint, b: GraphPoint): number => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
const sortUniqueExact = (xs: number[]): number[] => [...new Set(xs.filter(Number.isFinite))].sort((a, b) => a - b);

function rectPorts(r: GraphRect): [GraphPoint, GraphPoint, GraphPoint, GraphPoint] {
  const [x, y] = rectCenter(r);
  return [
    [x, r.y],
    [r.x + r.w, y],
    [x, r.y + r.h],
    [r.x, y],
  ];
}

/** True when p-q stays more than `reach` px outside the rect, so no check of that reach can hit it. */
function beyond(p: GraphPoint, q: GraphPoint, r: GraphRect, reach: number): boolean {
  return (
    (p[0] < r.x - reach && q[0] < r.x - reach) ||
    (p[0] > r.x + r.w + reach && q[0] > r.x + r.w + reach) ||
    (p[1] < r.y - reach && q[1] < r.y - reach) ||
    (p[1] > r.y + r.h + reach && q[1] > r.y + r.h + reach)
  );
}

/** A port can meet its own card perpendicularly. Running lengthwise within `pad` px of any frame border is forbidden. */
export function nearFrame(p: GraphPoint, q: GraphPoint, c: GraphRect, pad = 12, own = false): boolean {
  const [x, y] = p;
  const [u, v] = q;
  const ext = own ? 0 : pad;
  const overlap = (a: number, b: number, start: number, end: number): boolean =>
    Math.min(Math.max(a, b), end) - Math.max(Math.min(a, b), start) > 0.5;
  const close = (a: number, start: number, end: number): boolean =>
    Math.min(Math.abs(a - start), Math.abs(a - end)) < pad;
  return (
    (Math.abs(x - u) < 0.5 && overlap(y, v, c.y - ext, c.y + c.h + ext) && close(x, c.x, c.x + c.w)) ||
    (Math.abs(y - v) < 0.5 && overlap(x, u, c.x - ext, c.x + c.w + ext) && close(y, c.y, c.y + c.h))
  );
}

/** True iff every segment in the simplified polyline is strictly horizontal or strictly vertical with positive length. */
export function isStrictlyOrthogonal(pts: readonly GraphPoint[]): boolean {
  if (pts.length < 2) return false;
  for (let i = 1; i < pts.length; i += 1) {
    const a = pts[i - 1];
    const b = pts[i];
    if (!Number.isFinite(a[0]) || !Number.isFinite(a[1]) || !Number.isFinite(b[0]) || !Number.isFinite(b[1])) {
      return false;
    }
    const dx = Math.abs(b[0] - a[0]);
    const dy = Math.abs(b[1] - a[1]);
    if (dx > 1e-6 && dy > 1e-6) return false;
    if (dx <= 1e-6 && dy <= 1e-6) return false;
  }
  return true;
}

/** Straight run remaining on the final segment after the last rounded bend (radius = 8 px). */
export function finalStraightRun(pts: readonly GraphPoint[], radius = 8): number {
  const p = simplify(pts);
  if (p.length < 2) return 0;
  const last = p[p.length - 1];
  const prev = p[p.length - 2];
  const lastLen = manhattan(prev, last);
  if (p.length === 2) return lastLen;
  const before = p[p.length - 3];
  const prevLen = manhattan(before, prev);
  const r = Math.min(radius, prevLen / 2, lastLen / 2);
  return r < 0.5 ? lastLen : lastLen - r;
}

export function simplify(pts: readonly GraphPoint[]): GraphPoint[] {
  const out: GraphPoint[] = [];
  for (const pt of pts) {
    if (!Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) continue;
    const last = out.at(-1);
    if (!last || Math.hypot(pt[0] - last[0], pt[1] - last[1]) > 0.5) out.push([pt[0], pt[1]]);
  }
  const clean: GraphPoint[] = [];
  for (const pt of out) {
    while (clean.length >= 2) {
      const a = clean[clean.length - 2];
      const b = clean[clean.length - 1];
      const colH = Math.abs(a[1] - b[1]) < 0.5 && Math.abs(b[1] - pt[1]) < 0.5;
      const colV = Math.abs(a[0] - b[0]) < 0.5 && Math.abs(b[0] - pt[0]) < 0.5;
      if (colH || colV) clean.pop();
      else break;
    }
    clean.push(pt);
  }
  return clean;
}

const cleanCoord = (n: number): number => {
  const rounded = Math.round(n * 1e6) / 1e6;
  return Object.is(rounded, -0) ? 0 : rounded;
};

/** Convert orthogonal polyline into an SVG path with 8 px quadratic rounded bends while preserving exact shared axes. */
export function roundedPath(pts: readonly GraphPoint[], radius = 8): string {
  const p = simplify(pts).map(([x, y]): GraphPoint => [cleanCoord(x), cleanCoord(y)]);
  if (p.length < 2) return "";
  if (p.length === 2) return `M${p[0][0]} ${p[0][1]} L${p[1][0]} ${p[1][1]}`;
  let out = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 1; i < p.length - 1; i += 1) {
    const prev = p[i - 1];
    const cur = p[i];
    const next = p[i + 1];
    const dx1 = cur[0] - prev[0];
    const dy1 = cur[1] - prev[1];
    const len1 = Math.hypot(dx1, dy1);
    const dx2 = next[0] - cur[0];
    const dy2 = next[1] - cur[1];
    const len2 = Math.hypot(dx2, dy2);
    const r = Math.min(radius, len1 / 2, len2 / 2);
    if (r < 0.5 || !len1 || !len2) {
      out += ` L${cur[0]} ${cur[1]}`;
      continue;
    }
    const bx = dx1 === 0 ? cur[0] : cleanCoord(cur[0] - (dx1 / len1) * r);
    const by = dy1 === 0 ? cur[1] : cleanCoord(cur[1] - (dy1 / len1) * r);
    const ax = dx2 === 0 ? cur[0] : cleanCoord(cur[0] + (dx2 / len2) * r);
    const ay = dy2 === 0 ? cur[1] : cleanCoord(cur[1] + (dy2 / len2) * r);
    out += ` L${bx} ${by} Q${cur[0]} ${cur[1]} ${ax} ${ay}`;
  }
  const last = p[p.length - 1];
  out += ` L${last[0]} ${last[1]}`;
  return out;
}

export const TRUNK_CURVE_RADIUS = 20;

/**
 * Convert a shared-trunk orthogonal polyline into a smooth curved SVG path:
 * generous quadratic turns (up to `radius` px, default 20 px) on trunk splits
 * and branch drops, leaving a short straight run at the start port and child
 * entry so arrowheads stay perpendicular and sibling branches peel off smoothly.
 */
export function curvedTrunkPath(pts: readonly GraphPoint[], radius = TRUNK_CURVE_RADIUS): string {
  const p = simplify(pts).map(([x, y]): GraphPoint => [cleanCoord(x), cleanCoord(y)]);
  if (p.length < 2) return "";
  if (p.length === 2) return `M${p[0][0]} ${p[0][1]} L${p[1][0]} ${p[1][1]}`;
  const endPad = 2;
  let out = `M${p[0][0]} ${p[0][1]}`;
  let curX = p[0][0];
  let curY = p[0][1];
  for (let i = 1; i < p.length - 1; i += 1) {
    const prev = p[i - 1];
    const cur = p[i];
    const next = p[i + 1];
    const dx1 = cur[0] - prev[0];
    const dy1 = cur[1] - prev[1];
    const len1 = Math.hypot(dx1, dy1);
    const dx2 = next[0] - cur[0];
    const dy2 = next[1] - cur[1];
    const len2 = Math.hypot(dx2, dy2);
    const avail1 = i === 1 ? Math.max(0, len1 - endPad) : len1 / 2;
    const avail2 = i === p.length - 2 ? Math.max(0, len2 - endPad) : len2 / 2;
    const r = Math.min(radius, avail1, avail2);
    if (r < 0.5 || !len1 || !len2) {
      out += ` L${cur[0]} ${cur[1]}`;
      curX = cur[0];
      curY = cur[1];
      continue;
    }
    const bx = dx1 === 0 ? cur[0] : cleanCoord(cur[0] - (dx1 / len1) * r);
    const by = dy1 === 0 ? cur[1] : cleanCoord(cur[1] - (dy1 / len1) * r);
    const ax = dx2 === 0 ? cur[0] : cleanCoord(cur[0] + (dx2 / len2) * r);
    const ay = dy2 === 0 ? cur[1] : cleanCoord(cur[1] + (dy2 / len2) * r);
    if (bx !== curX || by !== curY) {
      out += ` L${bx} ${by}`;
    }
    out += ` Q${cur[0]} ${cur[1]} ${ax} ${ay}`;
    curX = ax;
    curY = ay;
  }
  const last = p[p.length - 1];
  if (last[0] !== curX || last[1] !== curY) {
    out += ` L${last[0]} ${last[1]}`;
  }
  return out;
}

const SVG_CMD_RE = /([MLQ])([^MLQ]*)/g;

/** Validate the exact serialized SVG path string: strict axis-aligned L segments, orthogonal Q tangents, and final run >= minFinalRun. */
export function validateSerializedOrthogonalPath(d: string, minFinalRun = 16): boolean {
  if (!d) return false;
  const tokens = [...d.matchAll(SVG_CMD_RE)];
  if (tokens.length < 2 || tokens[0][1] !== "M") return false;
  let cx = Number.NaN;
  let cy = Number.NaN;
  let lastCmd = "";
  let lastRun = 0;

  for (let i = 0; i < tokens.length; i += 1) {
    const cmd = tokens[i][1];
    const nums = tokens[i][2].trim().split(/\s+/).map(Number);
    if (nums.some((n) => !Number.isFinite(n))) return false;
    if (cmd === "M") {
      if (i !== 0 || nums.length !== 2) return false;
      [cx, cy] = nums;
    } else if (cmd === "L") {
      if (nums.length !== 2) return false;
      const [x, y] = nums;
      const dx = Math.abs(x - cx);
      const dy = Math.abs(y - cy);
      if (dx !== 0 && dy !== 0) return false;
      lastRun = dx + dy;
      cx = x;
      cy = y;
    } else if (cmd === "Q") {
      if (nums.length !== 4) return false;
      const [qx, qy, ax, ay] = nums;
      if (qx !== cx && qy !== cy) return false;
      if (ax !== qx && ay !== qy) return false;
      cx = ax;
      cy = ay;
    } else {
      return false;
    }
    lastCmd = cmd;
  }

  return lastCmd === "L" && cleanCoord(lastRun) >= minFinalRun;
}

/** True when p-q runs along one of the segments for more than 2 px, closer than 8 px beside it. */
function sharesLine(p: GraphPoint, q: GraphPoint, segs: readonly [GraphPoint, GraphPoint][]): boolean {
  return segs.some(([u, v]) => {
    const h1 = Math.abs(p[1] - q[1]) < 0.5;
    const h2 = Math.abs(u[1] - v[1]) < 0.5;
    const v1 = Math.abs(p[0] - q[0]) < 0.5;
    const v2 = Math.abs(u[0] - v[0]) < 0.5;
    if (h1 && h2 && Math.abs(p[1] - u[1]) < 8) {
      const lo = Math.max(Math.min(p[0], q[0]), Math.min(u[0], v[0]));
      const hi = Math.min(Math.max(p[0], q[0]), Math.max(u[0], v[0]));
      return hi - lo > 2;
    }
    if (v1 && v2 && Math.abs(p[0] - u[0]) < 8) {
      const lo = Math.max(Math.min(p[1], q[1]), Math.min(u[1], v[1]));
      const hi = Math.min(Math.max(p[1], q[1]), Math.max(u[1], v[1]));
      return hi - lo > 2;
    }
    return false;
  });
}

/** Offsets from the middle outwards, one step at a time, that stay within `reach` px. */
function outwards(reach: number, step: number): number[] {
  if (reach < 0) return [];
  const out = [0];
  for (let d = step; d <= reach; d += step) out.push(-d, d);
  return out;
}

/** Every place a line may meet a card: 24 px apart from each side's middle, at least 12 px from the corners. */
function sidePlaces(r: GraphRect): GraphPoint[] {
  const across = outwards(r.w / 2 - 12, 24).map((d) => cleanCoord(r.x + r.w / 2 + d));
  const down = outwards(r.h / 2 - 12, 24).map((d) => cleanCoord(r.y + r.h / 2 + d));
  return [
    ...across.flatMap((x): GraphPoint[] => [[x, r.y], [x, r.y + r.h]]),
    ...down.flatMap((y): GraphPoint[] => [[r.x, y], [r.x + r.w, y]]),
  ];
}

/** Straight lines between two cards that face each other: inside their shared stretch, from its middle outwards. */
function facingLines(a: GraphRect, b: GraphRect): GraphPoint[][] {
  const lines = (axis: 0 | 1): GraphPoint[][] => {
    const [pos, size, side, depth] = axis === 0 ? (["x", "w", "y", "h"] as const) : (["y", "h", "x", "w"] as const);
    const lo = Math.max(a[pos], b[pos]);
    const hi = Math.min(a[pos] + a[size], b[pos] + b[size]);
    const forward = a[side] + a[depth] <= b[side];
    const from = forward ? a[side] + a[depth] : a[side];
    const to = forward ? b[side] : b[side] + b[depth];
    if (hi - lo < 24 || (forward ? to - from : from - to) < 16) return [];
    return outwards((hi - lo) / 2 - 12, 4).map((d): GraphPoint[] => {
      const at = cleanCoord((lo + hi) / 2 + d);
      return axis === 0 ? [[at, from], [at, to]] : [[from, at], [to, at]];
    });
  };
  return [...lines(0), ...lines(1)];
}

/** Orthogonal visibility-grid router with strict 12 px frame clearance, 8 px bends, distinct ports, and >= 16 px post-rounding final run. */
export function route(
  a: GraphRect,
  b: GraphRect,
  boxes: readonly GraphRect[],
  orthogonal = true,
  frames: readonly GraphRect[] = [],
  usedSegs: readonly [GraphPoint, GraphPoint][] = [],
  labelBoxes: readonly GraphRect[] = [],
  customPorts?: { start?: GraphPoint[]; end?: GraphPoint[]; unshared?: boolean },
): GraphPoint[] {
  const containsBox = (f: GraphRect, r: GraphRect): boolean =>
    r.x >= f.x && r.y >= f.y && r.x + r.w <= f.x + f.w && r.y + r.h <= f.y + f.h;
  const outerFrames = frames.filter((f) => !containsBox(f, a) && !containsBox(f, b));
  // Only the search for links without a route (A392): not through a frame of other cards, and 6 px beside an end's own frame.
  const ownFrames = customPorts?.unshared ? frames.filter((f) => !outerFrames.includes(f)) : [];
  const blocked = (p: GraphPoint, q: GraphPoint, pad = 12): boolean => {
    if (
      boxes.some(
        (r) =>
          !beyond(p, q, r, pad + 1) &&
          (r === a || r === b
            ? crosses(p, q, r) || nearFrame(p, q, r, pad, true)
            : crosses(p, q, r, pad) || nearFrame(p, q, r, pad, false)),
      )
    ) {
      return true;
    }
    if (outerFrames.some((f) => nearFrame(p, q, f, pad, false))) return true;
    if (customPorts?.unshared && outerFrames.some((f) => crosses(p, q, f))) return true;
    if (ownFrames.some((f) => nearFrame(p, q, f, 6, true))) return true;
    if (labelBoxes.some((lb) => crosses(p, q, lb, 4))) return true;
    return false;
  };
  const overlapsUsed = (p: GraphPoint, q: GraphPoint): boolean => sharesLine(p, q, usedSegs);
  const isValidRoute = (pts: readonly GraphPoint[]): GraphPoint[] | null => {
    const clean = simplify(pts);
    if (!isStrictlyOrthogonal(clean) || finalStraightRun(clean, 8) < 16) return null;
    if (!validateSerializedOrthogonalPath(roundedPath(clean, 8), 16)) return null;
    for (let i = 1; i < clean.length; i += 1) {
      if (blocked(clean[i - 1], clean[i], 12)) return null;
    }
    return clean;
  };

  // Self-loop guard: try corner loops AND same-side (right/left/top/bottom) loops with strict 12 px clearance & >= 16 px post-rounding final run.
  const isSelfLoop =
    a === b ||
    (Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5 && Math.abs(a.w - b.w) < 0.5 && Math.abs(a.h - b.h) < 0.5);
  if (isSelfLoop) {
    const midX = cleanCoord(a.x + a.w * 0.5);
    const midY = cleanCoord(a.y + a.h * 0.5);
    const rightX = Math.min(a.x + a.w - 12, Math.max(a.x + 12, Math.round(a.x + a.w * 0.65)));
    const leftX = Math.min(a.x + a.w - 12, Math.max(a.x + 12, Math.round(a.x + a.w * 0.35)));
    const sideY1 = cleanCoord(midY - 12);
    const sideY2 = cleanCoord(midY + 12);
    const sideX1 = cleanCoord(midX - 12);
    const sideX2 = cleanCoord(midX + 12);
    const canSideVertical = a.h >= 28;
    const canSideHorizontal = a.w >= 28;
    let fallbackValid: GraphPoint[] | null = null;
    for (const out of [24, 36, 48]) {
      const candidates: GraphPoint[][] = [
        [
          [rightX, a.y],
          [rightX, a.y - out],
          [a.x + a.w + out, a.y - out],
          [a.x + a.w + out, midY],
          [a.x + a.w, midY],
        ],
        [
          [rightX, a.y + a.h],
          [rightX, a.y + a.h + out],
          [a.x + a.w + out, a.y + a.h + out],
          [a.x + a.w + out, midY],
          [a.x + a.w, midY],
        ],
        [
          [leftX, a.y + a.h],
          [leftX, a.y + a.h + out],
          [a.x - out, a.y + a.h + out],
          [a.x - out, midY],
          [a.x, midY],
        ],
        [
          [leftX, a.y],
          [leftX, a.y - out],
          [a.x - out, a.y - out],
          [a.x - out, midY],
          [a.x, midY],
        ],
      ];
      if (canSideVertical) {
        candidates.push(
          [
            [a.x + a.w, sideY1],
            [a.x + a.w + out, sideY1],
            [a.x + a.w + out, sideY2],
            [a.x + a.w, sideY2],
          ],
          [
            [a.x, sideY1],
            [a.x - out, sideY1],
            [a.x - out, sideY2],
            [a.x, sideY2],
          ],
        );
      }
      if (canSideHorizontal) {
        candidates.push(
          [
            [sideX1, a.y],
            [sideX1, a.y - out],
            [sideX2, a.y - out],
            [sideX2, a.y],
          ],
          [
            [sideX1, a.y + a.h],
            [sideX1, a.y + a.h + out],
            [sideX2, a.y + a.h + out],
            [sideX2, a.y + a.h],
          ],
        );
      }
      for (const cand of candidates) {
        const valid = isValidRoute(cand);
        if (!valid) continue;
        const hitsUsed = valid.slice(1).some((pt, idx) => overlapsUsed(valid[idx], pt));
        if (!hitsUsed) return valid;
        if (!fallbackValid) fallbackValid = valid;
      }
    }
    return fallbackValid ?? [];
  }

  const start: GraphPoint[] = customPorts?.start?.length ? customPorts.start : rectPorts(a);
  const end: GraphPoint[] = customPorts?.end?.length ? customPorts.end : rectPorts(b);
  const dx = b.x + b.w / 2 - (a.x + a.w / 2);
  const dy = b.y + b.h / 2 - (a.y + a.h / 2);
  const horizAligned = Math.abs(a.y - b.y) < Math.min(a.h, b.h) * 0.55 && Math.abs(dx) >= Math.min(a.w, b.w) * 0.6;
  const vertAligned = Math.abs(a.x - b.x) < Math.min(a.w, b.w) * 0.55 && Math.abs(dy) >= Math.min(a.h, b.h) * 0.6;

  // Direct straight line when aligned cleanly horizontally or vertically (enforcing 12 px clearance & >= 16 px final run)
  if (!customPorts && horizAligned) {
    const s = dx > 0 ? 1 : 3;
    const from = start[s];
    const to = end[(s + 2) % 4];
    if (Math.abs(from[1] - to[1]) < 2) {
      const y = Math.round((from[1] + to[1]) / 2);
      const p0: GraphPoint = [from[0], y];
      const p1: GraphPoint = [to[0], y];
      if (!overlapsUsed(p0, p1)) {
        const valid = isValidRoute([p0, p1]);
        if (valid) return valid;
      }
    }
  }
  if (!customPorts && vertAligned) {
    const s = dy > 0 ? 2 : 0;
    const from = start[s];
    const to = end[(s + 2) % 4];
    if (Math.abs(from[0] - to[0]) < 2) {
      const x = Math.round((from[0] + to[0]) / 2);
      const p0: GraphPoint = [x, from[1]];
      const p1: GraphPoint = [x, to[1]];
      if (!overlapsUsed(p0, p1)) {
        const valid = isValidRoute([p0, p1]);
        if (valid) return valid;
      }
    }
  }

  // Clean 1-bend L-route: leave bottom/top of source, arrive cleanly at left/right of target
  if (!customPorts && !horizAligned && !vertAligned) {
    const fromBottom = start[2];
    const toSide = dx > 0 ? end[3] : end[1];
    const corner: GraphPoint = [fromBottom[0], toSide[1]];
    if (
      Math.abs(toSide[0] - corner[0]) >= 24 &&
      Math.abs(corner[1] - fromBottom[1]) >= 24 &&
      !overlapsUsed(fromBottom, corner) &&
      !overlapsUsed(corner, toSide)
    ) {
      const valid = isValidRoute([fromBottom, corner, toSide]);
      if (valid) return valid;
    }
    const fromTop = start[0];
    const cornerTop: GraphPoint = [fromTop[0], toSide[1]];
    if (
      Math.abs(toSide[0] - cornerTop[0]) >= 24 &&
      Math.abs(cornerTop[1] - fromTop[1]) >= 24 &&
      !overlapsUsed(fromTop, cornerTop) &&
      !overlapsUsed(cornerTop, toSide)
    ) {
      const valid = isValidRoute([fromTop, cornerTop, toSide]);
      if (valid) return valid;
    }
  }

  // Open corridor Z-route between rows
  if (!customPorts && orthogonal && !horizAligned) {
    const s = dy > 0 ? 2 : 0;
    const from = start[s];
    const to = end[(s + 2) % 4];
    if (Math.abs(from[1] - to[1]) >= 48) {
      const mid = (from[1] + to[1]) / 2;
      const z: GraphPoint[] = [from, [from[0], mid], [to[0], mid], to];
      if (z.slice(1).every((pt, i) => !overlapsUsed(z[i], pt))) {
        const valid = isValidRoute(z);
        if (valid) return valid;
      }
    }
  }

  // Binary-heap visibility grid A*: try v1.38 +-14 corridors first (including label boxes), then expand with +-24 corridors if needed (always strict pad=12 & >= 16 px final run).
  const allRects = [...boxes, ...outerFrames, ...labelBoxes];
  const isEndPoint = (pt: GraphPoint): boolean =>
    end.some((q) => Math.abs(pt[0] - q[0]) < 1e-6 && Math.abs(pt[1] - q[1]) < 1e-6);

  interface HeapItem {
    point: GraphPoint;
    path: GraphPoint[];
    cost: number;
    dir: "" | "h" | "v";
    score: number;
  }

  const pad = 12;
  const searchGrid = (offsets: readonly number[]): GraphPoint[] => {
    const xs = sortUniqueExact([
      ...allRects.flatMap((r) => offsets.flatMap((o) => [r.x - o, r.x + r.w + o])),
      ...ownFrames.flatMap((f) => [f.x - 6, f.x + f.w + 6]),
      ...start.map((pt) => pt[0]),
      ...end.map((pt) => pt[0]),
    ]);
    const ys = sortUniqueExact([
      ...allRects.flatMap((r) => offsets.flatMap((o) => [r.y - o, r.y + r.h + o])),
      ...ownFrames.flatMap((f) => [f.y - 6, f.y + f.h + 6]),
      ...start.map((pt) => pt[1]),
      ...end.map((pt) => pt[1]),
    ]);
    const xMap = new Map<number, number>(xs.map((v, i) => [v, i]));
    const yMap = new Map<number, number>(ys.map((v, i) => [v, i]));
    const heap: HeapItem[] = [];
    const best = new Map<string, number>();
    // The search meets the same step from many paths; its cards, frames and drawn lines are checked once.
    const checked = new Map<number, 0 | 1 | 2>();
    const checkStep = (key: number, p: GraphPoint, q: GraphPoint): 0 | 1 | 2 => {
      let known = checked.get(key);
      if (known === undefined) {
        known = blocked(p, q, pad) ? 2 : overlapsUsed(p, q) ? 1 : 0;
        checked.set(key, known);
      }
      return known;
    };
    const hPush = (item: HeapItem): void => {
      heap.push(item);
      let i = heap.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[p].score <= heap[i].score) break;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        i = p;
      }
    };
    const hPop = (): HeapItem => {
      const top = heap[0];
      const last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        const n = heap.length;
        while (true) {
          const l = 2 * i + 1;
          const r = l + 1;
          let m = i;
          if (l < n && heap[l].score < heap[m].score) m = l;
          if (r < n && heap[r].score < heap[m].score) m = r;
          if (m === i) break;
          [heap[i], heap[m]] = [heap[m], heap[i]];
          i = m;
        }
      }
      return top;
    };
    const push = (point: GraphPoint, path: GraphPoint[], cost: number, dir: "" | "h" | "v"): void => {
      if (isEndPoint(point)) {
        const clean = simplify(path);
        if (!isStrictlyOrthogonal(clean) || finalStraightRun(clean, 8) < 16) return;
        if (!validateSerializedOrthogonalPath(roundedPath(clean, 8), 16)) return;
      }
      const prevCorner = path.length >= 2 ? path[path.length - 2] : point;
      const runLen = manhattan(prevCorner, point);
      const runKey = runLen >= 24 ? 24 : Math.floor(runLen);
      const id = `${point[0]},${point[1]}${dir}:${runKey}`;
      const existing = best.get(id);
      if (existing !== undefined && existing <= cost) return;
      best.set(id, cost);
      let h = Infinity;
      for (const q of end) {
        const dd = manhattan(point, q);
        if (dd < h) h = dd;
      }
      hPush({ point, path, cost, dir, score: cost + h });
    };

    for (const pt of start) push(pt, [pt], 0, "");
    let steps = 0;
    while (heap.length && steps++ < 4000) {
      const { point, path, cost, dir } = hPop();
      if (isEndPoint(point)) {
        const valid = isValidRoute(path);
        if (valid) return valid;
        continue;
      }
      const [x, y] = point;
      const xi = xMap.get(x);
      const yi = yMap.get(y);
      if (xi === undefined || yi === undefined) continue;
      const neighbors: [number | undefined, number | undefined][] = [
        [xs[xi - 1], y],
        [xs[xi + 1], y],
        [x, ys[yi - 1]],
        [x, ys[yi + 1]],
      ];
      for (const [side, [nx, ny]] of neighbors.entries()) {
        if (nx === undefined || ny === undefined) continue;
        const q: GraphPoint = [nx, ny];
        const step = checkStep((xi * ys.length + yi) * 4 + side, point, q);
        if (step === 2) continue;
        const turn: "h" | "v" = nx === x ? "v" : "h";
        const overlapPen = step ? 240 : 0;
        if (overlapPen && customPorts?.unshared) continue;
        push(
          q,
          [...path.slice(0, turn === dir ? -1 : path.length), q],
          cost + manhattan(point, q) + (dir && turn !== dir ? 24 : 0) + overlapPen,
          turn,
        );
      }
    }
    return [];
  };

  if (customPorts?.unshared) return searchGrid([14]);
  const v138Path = searchGrid([14]);
  if (v138Path.length) return v138Path;
  return searchGrid([14, 24]);
}

/** Place edge label strictly on the longest straight segment, on a black pill, clear of frames. */
export function labelPoint(
  path: readonly GraphPoint[],
  text: string,
  boxes: readonly GraphRect[],
  measured?: readonly [width: number, height: number],
): [number, number, number, number] {
  const pts = simplify(path);
  const segments = pts
    .slice(1)
    .map((b, i) => ({ a: pts[i], b, len: manhattan(pts[i], b) }))
    .sort((u, v) => v.len - u.len);
  const w = Math.max(24, Math.round(text.length * 7.2 + 14), measured?.[0] ?? 0);
  const h = Math.max(20, measured?.[1] ?? 0);
  for (const { a, b } of segments) {
    const x = (a[0] + b[0]) / 2;
    const y = (a[1] + b[1]) / 2;
    const rect: GraphRect = { x: x - w / 2, y: y - h / 2, w, h };
    if (!boxes.some((r) => rect.x + rect.w > r.x && rect.x < r.x + r.w && rect.y + rect.h > r.y && rect.y < r.y + r.h)) {
      return [Math.round(x), Math.round(y), w, h];
    }
  }
  const best = segments[0] ?? { a: pts[0] ?? [0, 0], b: pts[1] ?? pts[0] ?? [0, 0] };
  return [Math.round((best.a[0] + best.b[0]) / 2), Math.round((best.a[1] + best.b[1]) / 2), w, h];
}

export function computeGraphCoords(options: {
  nodes: readonly J3GraphNode[];
  groups: readonly J3GraphGroup[];
  nodePlacements: ReadonlyMap<J3GraphNodeId, J3GraphLayoutPlacement>;
  groupPlacements: ReadonlyMap<J3GraphNodeId, J3GraphLayoutPlacement>;
  dimensions: readonly number[];
  compact: boolean;
  fixed: boolean;
  custom: boolean;
  narrow: boolean;
  coarse: boolean;
}): PositionedGraphNode[] {
  const { nodes, groups, nodePlacements, groupPlacements, dimensions, compact, fixed, custom, narrow, coarse } = options;
  const safeNodes = compactArray(nodes);
  const safeGroups = compactArray(groups);
  const previous = new Map<J3GraphGroup | undefined, number>();
  const placedGroup = (g: J3GraphGroup): J3GraphGroup & J3GraphLayoutPlacement => ({
    ...g,
    ...(groupPlacements.get(graphKey(g)) ?? {}),
  });

  const rendered: PositionedGraphNode[] = safeNodes.map((node, i) => {
    const nid = graphKey(node);
    const group = safeGroups.find((g) => graphKey(g) === node.group || g.nodes?.includes(nid));
    const linked = Boolean(group && fixed);
    const pos = nodePlacements.get(nid);
    const box = group ? placedGroup(group) : undefined;

    const explicitWidth = safeDimension(pos?.width, MIN_NODE_WIDTH, MAX_NODE_WIDTH) ?? safeDimension(node.width, MIN_NODE_WIDTH, MAX_NODE_WIDTH);
    const boxWidth = linked && box ? safeDimension(box.width, MIN_NODE_WIDTH, MAX_NODE_WIDTH) : undefined;
    const w = explicitWidth ?? (boxWidth ? Math.max(MIN_NODE_WIDTH, boxWidth - (compact ? 16 : 24)) : 224);
    const height = safeDimension(dimensions[i], 24, MAX_NODE_WIDTH) ?? 60;
    const stack = narrow && !fixed && safeNodes.length <= 4;

    const posX = safeCoord(pos?.x);
    const nodeX = safeCoord(node.x);
    const boxX = safeCoord(box?.x) ?? 0;
    const x = stack ? 0 : (posX ?? nodeX ?? (linked ? boxX + (compact ? 8 : 12) : (i % 3) * (compact ? 238 : 278)));

    const posY = safeCoord(pos?.y);
    const nodeY = safeCoord(node.y);
    const boxY = safeCoord(box?.y) ?? 0;
    const y = stack
      ? i * 184
      : (posY ?? nodeY ?? (linked ? (previous.get(group) ?? boxY + (compact ? 24 : 34)) : Math.floor(i / 3) * (compact ? 68 : 120)));

    previous.set(group, y + height + (compact && !coarse ? 6 : 12));
    return { node, id: nid, index: i, x, y, w, h: height };
  });

  if (coarse && !custom) {
    const placed: PositionedGraphNode[] = [];
    for (const n of [...rendered].sort((a, b) => a.y - b.y)) {
      for (const above of placed) {
        if (above.x < n.x + n.w + 10 && n.x < above.x + above.w + 10) {
          n.y = Math.max(n.y, above.y + above.h + 22);
        }
      }
      placed.push(n);
    }
  }
  return rendered;
}

export function computeGraphRegions(options: {
  groups: readonly J3GraphGroup[];
  coords: readonly PositionedGraphNode[];
  groupPlacements: ReadonlyMap<J3GraphNodeId, J3GraphLayoutPlacement>;
  compact: boolean;
  fixed: boolean;
  custom: boolean;
}): PositionedGraphRegion[] {
  const { groups, coords, groupPlacements, compact, fixed, custom } = options;
  const safeGroups = compactArray(groups);
  const placedGroup = (g: J3GraphGroup): J3GraphGroup & J3GraphLayoutPlacement => ({
    ...g,
    ...(groupPlacements.get(graphKey(g)) ?? {}),
  });

  const frame = (group: J3GraphGroup, children: readonly PositionedGraphRegion[] = []): PositionedGraphRegion | null => {
    const gid = graphKey(group);
    const members: GraphRect[] = [
      ...coords.filter((c) => c.node.group === gid || group.nodes?.includes(c.id)),
      ...children,
    ];
    const box = placedGroup(group);
    const boxX = safeCoord(box.x);
    const boxY = safeCoord(box.y);
    const boxW = safeDimension(box.width, 1, MAX_COORD);
    const boxH = safeDimension(box.height, 1, MAX_COORD);
    if (!members.length && !(custom && boxX !== undefined && boxY !== undefined && boxW !== undefined && boxH !== undefined)) {
      return null;
    }
    const pad = compact ? 8 : 12;
    const head = compact ? 24 : 34;
    const x = (fixed ? boxX : undefined) ?? Math.min(...members.map((c) => c.x)) - pad;
    const y = (fixed ? boxY : undefined) ?? Math.min(...members.map((c) => c.y)) - head;
    const w = (fixed ? boxW : undefined) ?? Math.max(...members.map((c) => c.x + c.w)) - x + pad;
    const h = (fixed ? boxH : undefined) ?? Math.max(...members.map((c) => c.y + c.h)) - y + pad;
    if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return null;
    return { group, id: gid, x, y, w, h };
  };

  return safeGroups
    .filter((g) => g.parent == null)
    .flatMap((g) => {
      const gid = graphKey(g);
      const inner = safeGroups
        .filter((x) => x.parent === gid)
        .map((x) => frame(x))
        .filter((r): r is PositionedGraphRegion => r !== null);
      const outer = frame(g, inner);
      return outer ? [outer, ...inner] : inner;
    });
}

/** Count orthogonal bends in a polyline. */
export function countBends(pts: readonly GraphPoint[]): number {
  const clean = simplify(pts);
  return Math.max(0, clean.length - 2);
}

/** True iff two axis-aligned segments properly cross each other (interior T/X crossing, not shared endpoints or collinear overlap). */
export function orthogonalSegmentsCross(p1: GraphPoint, q1: GraphPoint, p2: GraphPoint, q2: GraphPoint): boolean {
  const h1 = Math.abs(p1[1] - q1[1]) < 0.5;
  const v1 = Math.abs(p1[0] - q1[0]) < 0.5;
  const h2 = Math.abs(p2[1] - q2[1]) < 0.5;
  const v2 = Math.abs(p2[0] - q2[0]) < 0.5;
  if (h1 && v2) {
    const minX = Math.min(p1[0], q1[0]);
    const maxX = Math.max(p1[0], q1[0]);
    const minY = Math.min(p2[1], q2[1]);
    const maxY = Math.max(p2[1], q2[1]);
    return p2[0] > minX + 0.5 && p2[0] < maxX - 0.5 && p1[1] > minY + 0.5 && p1[1] < maxY - 0.5;
  }
  if (v1 && h2) {
    const minX = Math.min(p2[0], q2[0]);
    const maxX = Math.max(p2[0], q2[0]);
    const minY = Math.min(p1[1], q1[1]);
    const maxY = Math.max(p1[1], q1[1]);
    return p1[0] > minX + 0.5 && p1[0] < maxX - 0.5 && p2[1] > minY + 0.5 && p2[1] < maxY - 0.5;
  }
  return false;
}

export function computeGraphEdges(
  links: readonly J3GraphLink[],
  coords: readonly PositionedGraphNode[],
  regions: readonly PositionedGraphRegion[],
  labelSizes?: ReadonlyMap<string, readonly [width: number, height: number]>,
): RoutedGraphEdge[] {
  const regionTitleBoxes: GraphRect[] = regions.map((r) => ({
    x: r.x + 6,
    y: r.y + 4,
    w: Math.min(r.w - 12, graphLabel(r.group).length * 8 + 8),
    h: 18,
  }));
  const allBoxes: GraphRect[] = [...coords];
  const regionFrames: GraphRect[] = regions.map((r) => ({ x: r.x, y: r.y, w: r.w, h: r.h }));
  const usedSegs: [GraphPoint, GraphPoint][] = [];
  const byId = new Map<J3GraphNodeId, PositionedGraphNode>(coords.map((c) => [c.id, c]));

  const containsBox = (f: GraphRect, r: GraphRect): boolean =>
    r.x >= f.x && r.y >= f.y && r.x + r.w <= f.x + f.w && r.y + r.h <= f.y + f.h;

  const isEdgePathValid = (pts: readonly GraphPoint[], a: GraphRect, b: GraphRect): boolean => {
    const clean = simplify(pts);
    if (!isStrictlyOrthogonal(clean) || finalStraightRun(clean, 8) < 16) return false;
    if (!validateSerializedOrthogonalPath(roundedPath(clean, 8), 16)) return false;
    const outerFrames = regionFrames.filter((f) => !containsBox(f, a) && !containsBox(f, b));
    for (let i = 1; i < clean.length; i += 1) {
      const p = clean[i - 1];
      const q = clean[i];
      if (
        allBoxes.some((r) =>
          r === a || r === b
            ? crosses(p, q, r) || nearFrame(p, q, r, 12, true)
            : crosses(p, q, r, 12) || nearFrame(p, q, r, 12, false),
        )
      ) {
        return false;
      }
      if (outerFrames.some((f) => nearFrame(p, q, f, 12, false))) return false;
      if (regionTitleBoxes.some((lb) => crosses(p, q, lb, 4))) return false;
    }
    return true;
  };

  interface RawEdge {
    link: J3GraphLink;
    i: number;
    a: PositionedGraphNode;
    b: PositionedGraphNode;
    path: GraphPoint[];
    plain: GraphPoint[];
    shiftedFrom: GraphPoint | null;
    shiftedTo: GraphPoint | null;
    needsReroute: boolean;
    trunk?: boolean;
  }

  // ── Shared trunk routing for parents with >= 2 children (#1163) ───────────
  const trunkRoutedIndices = new Set<number>();
  const trunkRaw: RawEdge[] = [];
  const trunkSegs: [GraphPoint, GraphPoint][] = [];

  interface TrunkCandidate {
    link: J3GraphLink;
    i: number;
    a: PositionedGraphNode;
    b: PositionedGraphNode;
  }

  const byParent = new Map<J3GraphNodeId, TrunkCandidate[]>();
  const seenParentChild = new Set<string>();
  for (let i = 0; i < links.length; i += 1) {
    if (!(i in links)) continue;
    const link = links[i];
    if (!link) continue;
    const a = byId.get(link.from);
    const b = byId.get(link.to);
    if (!a || !b || a === b) continue;
    const pairKey = `${typedIdKey(a.id)}->${typedIdKey(b.id)}`;
    if (seenParentChild.has(pairKey)) continue;
    seenParentChild.add(pairKey);
    const list = byParent.get(a.id);
    const entry: TrunkCandidate = { link, i, a, b };
    if (list) list.push(entry);
    else byParent.set(a.id, [entry]);
  }

  const trunkSegmentClear = (
    p: GraphPoint,
    q: GraphPoint,
    a: GraphRect,
    b: GraphRect,
    outerFrames: readonly GraphRect[],
  ): boolean => {
    for (const r of allBoxes) {
      if (beyond(p, q, r, 4)) continue;
      if (r === a || r === b) {
        if (crosses(p, q, r) || nearFrame(p, q, r, 2, true)) return false;
      } else if (crosses(p, q, r, 2) || nearFrame(p, q, r, 2, false)) {
        return false;
      }
    }
    if (outerFrames.some((f) => crosses(p, q, f))) return false;
    if (trunkSegs.some(([u, v]) => orthogonalSegmentsCross(p, q, u, v))) return false;
    return true;
  };

  const validateTrunkPath = (
    pts: readonly GraphPoint[],
    a: GraphRect,
    b: GraphRect,
    trunkSiblings?: readonly PositionedGraphNode[],
  ): GraphPoint[] | null => {
    const clean = simplify(pts);
    if (clean.length < 2 || clean.length > 4) return null;
    if (!isStrictlyOrthogonal(clean) || finalStraightRun(clean, 8) < 8) return null;
    if (!validateSerializedOrthogonalPath(roundedPath(clean, 8), 8)) return null;
    const outerFrames = regionFrames.filter(
      (f) => !containsBox(f, a) && !containsBox(f, b) && !trunkSiblings?.some((s) => containsBox(f, s)),
    );
    for (let i = 1; i < clean.length; i += 1) {
      if (!trunkSegmentClear(clean[i - 1], clean[i], a, b, outerFrames)) return null;
    }
    return clean;
  };

  const busCoords = (parentEdge: number, childEdge: number, forward: boolean): number[] => {
    const gap = forward ? childEdge - parentEdge : parentEdge - childEdge;
    if (gap < 12) return [];
    const mid = cleanCoord((parentEdge + childEdge) / 2);
    if (gap >= 48) return [mid];
    if (gap >= 32) {
      const pref = cleanCoord(forward ? childEdge - 24 : childEdge + 24);
      return pref === mid ? [mid] : [pref, mid];
    }
    const stem = Math.max(4, Math.floor(gap / 3));
    const pref = cleanCoord(forward ? parentEdge + stem : parentEdge - stem);
    return pref === mid ? [mid] : [pref, mid];
  };

  const commitTrunk = (items: readonly { cand: TrunkCandidate; pts: GraphPoint[] }[]): void => {
    for (const { cand, pts } of items) {
      trunkRoutedIndices.add(cand.i);
      for (let j = 1; j < pts.length; j += 1) {
        const seg: [GraphPoint, GraphPoint] = [pts[j - 1], pts[j]];
        trunkSegs.push(seg);
        usedSegs.push(seg);
      }
      trunkRaw.push({
        link: cand.link,
        i: cand.i,
        a: cand.a,
        b: cand.b,
        path: pts.map((pt) => [pt[0], pt[1]]),
        plain: pts.map((pt) => [pt[0], pt[1]]),
        shiftedFrom: null,
        shiftedTo: null,
        needsReroute: false,
        trunk: true,
      });
    }
  };

  for (const candidates of byParent.values()) {
    if (candidates.length < 2) continue;
    const parent = candidates[0].a;
    const px = cleanCoord(parent.x + parent.w / 2);
    const py = cleanCoord(parent.y + parent.h / 2);
    let remaining = [...candidates];

    const tryBus = (
      subset: readonly TrunkCandidate[],
      buses: readonly number[],
      buildPath: (bus: number, c: PositionedGraphNode) => GraphPoint[],
    ): boolean => {
      if (subset.length < 2) return false;
      for (const bus of buses) {
        const valid: { cand: TrunkCandidate; pts: GraphPoint[] }[] = [];
        for (const cand of subset) {
          const pts = validateTrunkPath(buildPath(bus, cand.b), parent, cand.b);
          if (pts) valid.push({ cand, pts });
        }
        if (valid.length >= 2) {
          commitTrunk(valid);
          const done = new Set(valid.map((v) => v.cand.i));
          remaining = remaining.filter((c) => !done.has(c.i));
          return true;
        }
      }
      return false;
    };

    const groupByRows = (items: readonly TrunkCandidate[]): TrunkCandidate[][] => {
      const sorted = [...items].sort((u, v) => u.b.y - v.b.y);
      const rows: TrunkCandidate[][] = [];
      for (const item of sorted) {
        const last = rows[rows.length - 1];
        if (last && last.some((m) => item.b.y < m.b.y + m.b.h && item.b.y + item.b.h > m.b.y)) {
          last.push(item);
        } else {
          rows.push([item]);
        }
      }
      return rows;
    };

    // 1. Top-down horizontal bus(es) on one shared vertical trunk (supports single and multi-row children)
    const below = remaining.filter((c) => c.b.y >= parent.y + parent.h + 12);
    if (below.length >= 2) {
      const belowNodes = below.map((c) => c.b);
      const rows = groupByRows(below);
      const collected: { cand: TrunkCandidate; pts: GraphPoint[] }[] = [];
      let prevEdge = parent.y + parent.h;
      for (const row of rows) {
        const rowTop = Math.min(...row.map((c) => c.b.y));
        const frameTop = Math.min(
          rowTop,
          ...row.flatMap((c) =>
            regionFrames.filter((f) => containsBox(f, c.b) && !containsBox(f, parent)).map((f) => f.y),
          ),
        );
        const buses = sortUniqueExact([
          ...(frameTop > prevEdge + 12 ? busCoords(prevEdge, frameTop, true) : []),
          ...busCoords(prevEdge, rowTop, true),
        ]);
        let bestRow: { cand: TrunkCandidate; pts: GraphPoint[] }[] = [];
        for (const busY of buses) {
          const valid: { cand: TrunkCandidate; pts: GraphPoint[] }[] = [];
          for (const cand of row) {
            const rawCx = cleanCoord(cand.b.x + cand.b.w / 2);
            const cx = Math.abs(rawCx - px) < 2 && px >= cand.b.x + 4 && px <= cand.b.x + cand.b.w - 4 ? px : rawCx;
            const pts = validateTrunkPath(
              [[px, parent.y + parent.h], [px, busY], [cx, busY], [cx, cand.b.y]],
              parent,
              cand.b,
              belowNodes,
            );
            if (pts) valid.push({ cand, pts });
          }
          if (valid.length > bestRow.length) bestRow = valid;
          if (bestRow.length === row.length) break;
        }
        if (bestRow.length) collected.push(...bestRow);
        prevEdge = Math.max(...row.map((c) => c.b.y + c.b.h));
      }
      if (collected.length >= 2) {
        commitTrunk(collected);
        const done = new Set(collected.map((v) => v.cand.i));
        remaining = remaining.filter((c) => !done.has(c.i));
      }
    }

    // 2. Bottom-up horizontal bus(es) on one shared vertical trunk (supports single and multi-row children)
    const above = remaining.filter((c) => c.b.y + c.b.h <= parent.y - 12);
    if (above.length >= 2) {
      const aboveNodes = above.map((c) => c.b);
      const rows = groupByRows(above).reverse();
      const collected: { cand: TrunkCandidate; pts: GraphPoint[] }[] = [];
      let prevEdge = parent.y;
      for (const row of rows) {
        const rowBottom = Math.max(...row.map((c) => c.b.y + c.b.h));
        const frameBottom = Math.max(
          rowBottom,
          ...row.flatMap((c) =>
            regionFrames.filter((f) => containsBox(f, c.b) && !containsBox(f, parent)).map((f) => f.y + f.h),
          ),
        );
        const buses = sortUniqueExact([
          ...(frameBottom < prevEdge - 12 ? busCoords(prevEdge, frameBottom, false) : []),
          ...busCoords(prevEdge, rowBottom, false),
        ]).reverse();
        let bestRow: { cand: TrunkCandidate; pts: GraphPoint[] }[] = [];
        for (const busY of buses) {
          const valid: { cand: TrunkCandidate; pts: GraphPoint[] }[] = [];
          for (const cand of row) {
            const rawCx = cleanCoord(cand.b.x + cand.b.w / 2);
            const cx = Math.abs(rawCx - px) < 2 && px >= cand.b.x + 4 && px <= cand.b.x + cand.b.w - 4 ? px : rawCx;
            const pts = validateTrunkPath(
              [[px, parent.y], [px, busY], [cx, busY], [cx, cand.b.y + cand.b.h]],
              parent,
              cand.b,
              aboveNodes,
            );
            if (pts) valid.push({ cand, pts });
          }
          if (valid.length > bestRow.length) bestRow = valid;
          if (bestRow.length === row.length) break;
        }
        if (bestRow.length) collected.push(...bestRow);
        prevEdge = Math.min(...row.map((c) => c.b.y));
      }
      if (collected.length >= 2) {
        commitTrunk(collected);
        const done = new Set(collected.map((v) => v.cand.i));
        remaining = remaining.filter((c) => !done.has(c.i));
      }
    }

    // 3. Left-to-right vertical bus (children to the right of parent)
    const right = remaining.filter((c) => c.b.x >= parent.x + parent.w + 12);
    if (right.length >= 2) {
      const minChildX = Math.min(...right.map((c) => c.b.x));
      tryBus(right, busCoords(parent.x + parent.w, minChildX, true), (busX, c) => {
        const rawCy = cleanCoord(c.y + c.h / 2);
        const cy = Math.abs(rawCy - py) < 2 && py >= c.y + 4 && py <= c.y + c.h - 4 ? py : rawCy;
        return [[parent.x + parent.w, py], [busX, py], [busX, cy], [c.x, cy]];
      });
    }

    // 4. Right-to-left vertical bus (children to the left of parent)
    const left = remaining.filter((c) => c.b.x + c.b.w <= parent.x - 12);
    if (left.length >= 2) {
      const maxChildRight = Math.max(...left.map((c) => c.b.x + c.b.w));
      tryBus(left, busCoords(parent.x, maxChildRight, false), (busX, c) => {
        const rawCy = cleanCoord(c.y + c.h / 2);
        const cy = Math.abs(rawCy - py) < 2 && py >= c.y + 4 && py <= c.y + c.h - 4 ? py : rawCy;
        return [[parent.x, py], [busX, py], [busX, cy], [c.x + c.w, cy]];
      });
    }

    // 5. Stacked-below vertical spine (indented list or narrow single-column stack)
    const stacked = remaining.filter((c) => c.b.y >= parent.y + parent.h + 4);
    if (stacked.length >= 2) {
      const minChildX = Math.min(...stacked.map((c) => c.b.x));
      const minAllX = Math.min(parent.x, minChildX);
      let committed = false;

      // 5a. 1-bend bottom-drop spine when children are indented right of parent
      if (minChildX - parent.x >= 28) {
        const dropX = cleanCoord(minChildX - 18);
        if (dropX >= parent.x + 8 && dropX <= parent.x + parent.w - 8) {
          committed = tryBus(stacked, [dropX], (busX, c) => {
            const cy = cleanCoord(c.y + c.h / 2);
            return [[busX, parent.y + parent.h], [busX, cy], [c.x, cy]];
          });
        }
      }

      // 5b. 2-bend left-gutter spine (stays inside shared region frame when present)
      if (!committed) {
        const sharedFrames = regionFrames.filter((f) => containsBox(f, parent) && stacked.every((c) => containsBox(f, c.b)));
        const leftCandidates: number[] = [];
        if (sharedFrames.length) {
          const innerLeft = Math.max(...sharedFrames.map((f) => f.x));
          if (minAllX - innerLeft >= 12) {
            leftCandidates.push(cleanCoord((innerLeft + minAllX) / 2));
          }
        }
        leftCandidates.push(cleanCoord(minAllX - 24), cleanCoord(minAllX - 16), cleanCoord(minAllX - 12));
        committed = tryBus(stacked, sortUniqueExact(leftCandidates).reverse(), (busX, c) => {
          const cy = cleanCoord(c.y + c.h / 2);
          return [[parent.x, py], [busX, py], [busX, cy], [c.x, cy]];
        });
      }

      // 5c. 2-bend right-gutter spine if left gutter is blocked
      if (!committed) {
        const maxAllRight = Math.max(parent.x + parent.w, ...stacked.map((c) => c.b.x + c.b.w));
        const rightCandidates = [cleanCoord(maxAllRight + 24), cleanCoord(maxAllRight + 16), cleanCoord(maxAllRight + 12)];
        tryBus(stacked, rightCandidates, (busX, c) => {
          const cy = cleanCoord(c.y + c.h / 2);
          return [[parent.x + parent.w, py], [busX, py], [busX, cy], [c.x + c.w, cy]];
        });
      }
    }
  }

  const raw: RawEdge[] = [];
  for (let i = 0; i < links.length; i += 1) {
    if (!(i in links) || trunkRoutedIndices.has(i)) continue;
    const link = links[i];
    if (!link) continue;
    const a = byId.get(link.from);
    const b = byId.get(link.to);
    if (!a || !b) continue;
    const path = route(a, b, allBoxes, true, regionFrames, usedSegs, regionTitleBoxes);
    if (path.length > 1 && path.some(([x, y]) => x !== path[0][0] || y !== path[0][1])) {
      const pts = simplify(path);
      if (pts.length < 2 || !isEdgePathValid(pts, a, b)) continue;
      for (let j = 1; j < pts.length; j += 1) usedSegs.push([pts[j - 1], pts[j]]);
      raw.push({
        link,
        i,
        a,
        b,
        path: pts.map((pt) => [pt[0], pt[1]]),
        plain: pts.map((pt) => [pt[0], pt[1]]),
        shiftedFrom: null,
        shiftedTo: null,
        needsReroute: false,
      });
    }
  }

  const sideOf = (pt: GraphPoint, c: GraphRect): number =>
    Math.abs(pt[1] - c.y) < 0.5
      ? 0
      : Math.abs(pt[0] - c.x - c.w) < 0.5
        ? 1
        : Math.abs(pt[1] - c.y - c.h) < 0.5
          ? 2
          : Math.abs(pt[0] - c.x) < 0.5
            ? 3
            : -1;

  interface PortEntry {
    e: RawEdge;
    end: "from" | "to";
    node: PositionedGraphNode;
    other: PositionedGraphNode;
    s: number;
  }

  const ends = new Map<string, PortEntry[]>();
  for (const e of raw) {
    for (const [end, node, other] of [
      ["to", e.b, e.a] as const,
      ["from", e.a, e.b] as const,
    ]) {
      const pt = end === "to" ? e.path[e.path.length - 1] : e.path[0];
      const s = sideOf(pt, node);
      if (s < 0) continue;
      const k = `${typedIdKey(node.id)}|${s}`;
      const list = ends.get(k);
      const entry: PortEntry = { e, end, node, other, s };
      if (list) list.push(entry);
      else ends.set(k, [entry]);
    }
  }

  const shift = (o: PortEntry, off: number): void => {
    if (Math.abs(off) < 0.5) return;
    const { s } = o;
    const axis: 0 | 1 = s === 0 || s === 2 ? 0 : 1;
    const path = o.e.path;
    const [own, next] = o.end === "to" ? [path.length - 1, path.length - 2] : [0, 1];
    const targetPt: GraphPoint = [path[own][0], path[own][1]];
    targetPt[axis] += off;
    if (o.end === "from") o.e.shiftedFrom = targetPt;
    else o.e.shiftedTo = targetPt;

    if (path.length === 2) {
      // Straight 2-point edge: insert orthogonal midpoint dogleg so shifting never creates a diagonal segment.
      path[own][axis] += off;
      const p0 = path[0];
      const p1 = path[1];
      const stillStraight = Math.abs(p0[0] - p1[0]) < 1e-6 || Math.abs(p0[1] - p1[1]) < 1e-6;
      if (!stillStraight) {
        if (axis === 1) {
          const midX = (p0[0] + p1[0]) / 2;
          o.e.path = [p0, [midX, p0[1]], [midX, p1[1]], p1];
        } else {
          const midY = (p0[1] + p1[1]) / 2;
          o.e.path = [p0, [p0[0], midY], [p1[0], midY], p1];
        }
      }
      return;
    }

    const perpendicular = Math.abs(path[own][axis] - path[next][axis]) < 0.5;
    path[own][axis] += off;
    if (perpendicular) {
      path[next][axis] += off;
    } else {
      o.e.needsReroute = true;
    }
  };

  for (const group of ends.values()) {
    if (group.length < 2) continue;
    const { s, node } = group[0];
    const horiz = s === 0 || s === 2;
    const axis: 0 | 1 = horiz ? 0 : 1;
    const currentPos = (o: PortEntry): number =>
      o.end === "to" ? o.e.path[o.e.path.length - 1][axis] : o.e.path[0][axis];
    const along = (o: PortEntry): number => (horiz ? o.other.x + o.other.w / 2 : o.other.y + o.other.h / 2);
    const ordered = group.slice().sort((u, v) => along(u) - along(v) || currentPos(u) - currentPos(v));
    const span = horiz ? node.w : node.h;
    const center = horiz ? node.x + node.w / 2 : node.y + node.h / 2;
    const n = ordered.length;
    const gap = Math.max(24, Math.min(48, (span - 16) / n));
    const fit = (n - 1) * gap > span - 12 ? (span - 12) / (n - 1) : gap;
    ordered.forEach((o, j) => {
      const desired = center + (j - (n - 1) / 2) * fit;
      shift(o, desired - currentPos(o));
    });
  }

  const validRaw: RawEdge[] = [];
  for (const e of raw) {
    if (!e.needsReroute && isEdgePathValid(e.path, e.a, e.b)) {
      validRaw.push(e);
      continue;
    }
    if (e.shiftedFrom || e.shiftedTo) {
      const rerouted = route(e.a, e.b, allBoxes, true, regionFrames, [], regionTitleBoxes, {
        start: [e.shiftedFrom ?? e.plain[0]],
        end: [e.shiftedTo ?? e.plain[e.plain.length - 1]],
      });
      if (rerouted.length >= 2 && isEdgePathValid(rerouted, e.a, e.b)) {
        e.path = rerouted;
        validRaw.push(e);
        continue;
      }
    }
    if (isEdgePathValid(e.plain, e.a, e.b)) {
      e.path = e.plain.map((pt) => [pt[0], pt[1]]);
      validRaw.push(e);
    }
  }

  // A link still without a route (A344): a straight line where the cards face each other, else any free place on their
  // sides. It runs last and keeps off every drawn line, so no other route or label moves.
  const allDrawn = [...trunkRaw, ...validRaw];
  const drawn = new Set(allDrawn.map((e) => e.i));
  const drawnSegs = allDrawn.flatMap((e) => {
    const pts = simplify(e.path);
    return pts.slice(1).map((pt, j): [GraphPoint, GraphPoint] => [pts[j], pt]);
  });
  const late: Pick<RawEdge, "link" | "i" | "path" | "trunk">[] = [];
  const undrawn: Pick<RawEdge, "link" | "i" | "a" | "b">[] = [];
  const add = (link: J3GraphLink, index: number, path: GraphPoint[]): void => {
    for (let j = 1; j < path.length; j += 1) drawnSegs.push([path[j - 1], path[j]]);
    late.push({ link, i: index, path });
  };
  for (let i = 0; i < links.length; i += 1) {
    const link = links[i];
    if (!link || drawn.has(i)) continue;
    const a = byId.get(link.from);
    const b = byId.get(link.to);
    if (!a || !b || a === b) continue;
    const straight = facingLines(a, b).find(([p, q]) => isEdgePathValid([p, q], a, b) && !sharesLine(p, q, drawnSegs));
    if (straight) add(link, i, straight);
    else undrawn.push({ link, i, a, b });
  }
  // The searches follow all straight lines, so a detour never takes the only place of one.
  for (const { link, i, a, b } of undrawn) {
    const found = route(a, b, allBoxes, true, regionFrames, drawnSegs, regionTitleBoxes, {
      start: sidePlaces(a),
      end: sidePlaces(b),
      unshared: true,
    });
    if (found.length >= 2 && isEdgePathValid(found, a, b)) add(link, i, found);
  }

  const placed: GraphRect[] = [];
  const finished = [...allDrawn, ...late].map((e) => {
    const pts = simplify(e.path);
    const label = e.link.label ?? "";
    const [x, y, lw, lh] = labelPoint(pts, label, [...allBoxes, ...regionTitleBoxes, ...placed], labelSizes?.get(label));
    if (e.link.label) placed.push({ x: x - lw / 2, y: y - lh / 2, w: lw, h: lh });
    const edge: RoutedGraphEdge = {
      link: e.link,
      id: e.link.id ?? e.i,
      x,
      y,
      lw,
      lh,
      pts,
      path: e.trunk ? curvedTrunkPath(pts) : roundedPath(pts, 8),
      ...(e.trunk ? { trunk: true } : {}),
    };
    return { i: e.i, edge };
  });
  return finished.sort((u, v) => u.i - v.i).map(({ edge }) => edge);
}

/** Sample a small, slower comet along an SVG path element (v1.38 graph.js:230-246). */
export function sampleComet(
  pathEl: Pick<SVGGeometryElement, "getPointAtLength"> | null | undefined,
  dist: number,
  totalLen: number,
  color: string,
): GraphCometFrame | null {
  if (!pathEl || totalLen <= 4 || dist < 0 || dist > totalLen + 24) return null;
  const tailLen = 24;
  const steps = 8;
  const headDist = Math.min(totalLen, dist);
  const fadeOut = dist > totalLen ? Math.max(0, 1 - (dist - totalLen) / 18) : 1;
  if (fadeOut <= 0.02) return null;
  const hPt = pathEl.getPointAtLength(headDist);
  const segs: GraphCometSegment[] = [];
  for (let i = 0; i < steps; i += 1) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    const d0 = Math.max(0, dist - tailLen * (1 - t0));
    const d1 = Math.max(0, Math.min(totalLen, dist - tailLen * (1 - t1)));
    if (d1 <= d0 + 0.2) continue;
    const p0 = pathEl.getPointAtLength(d0);
    const p1 = pathEl.getPointAtLength(d1);
    segs.push({
      x1: +p0.x.toFixed(1),
      y1: +p0.y.toFixed(1),
      x2: +p1.x.toFixed(1),
      y2: +p1.y.toFixed(1),
      w: +(0.6 + t1 * 2.4).toFixed(2),
      o: +(t1 * 0.78 * fadeOut).toFixed(2),
    });
  }
  return {
    hx: +hPt.x.toFixed(1),
    hy: +hPt.y.toFixed(1),
    r: +(2 * fadeOut).toFixed(2),
    hr: +(3.4 * fadeOut).toFixed(2),
    o: +fadeOut.toFixed(2),
    segs,
    color,
  };
}

export interface DragHandlers {
  move?: (event: PointerEvent) => void;
  commit?: (event: PointerEvent) => void;
  restore?: () => void;
  finish?: (reason: "commit" | "cancel" | "lost") => void;
}

/** Component-scoped pointer capture drag transaction with Escape cancel & unmount cleanup (zero module state). */
export function useGraphDrag(): (event: PointerEvent, handlers: DragHandlers) => boolean {
  const active = new Map<number, (event: PointerEvent | null, reason?: "commit" | "cancel" | "lost") => void>();

  function cancel(): void {
    for (const end of [...active.values()]) end(null, "cancel");
  }

  function onEscape(e: KeyboardEvent): void {
    if (e.key !== "Escape" || !active.size) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    cancel();
  }

  onBeforeUnmount(() => {
    for (const end of [...active.values()]) end(null, "lost");
    if (typeof window !== "undefined") window.removeEventListener("keydown", onEscape, true);
  });

  return (e: PointerEvent, { move, commit, restore, finish }: DragHandlers): boolean => {
    if (e.button !== 0 || active.has(e.pointerId)) return false;
    const node = e.currentTarget as HTMLElement | null;
    if (!node) return false;
    const id = e.pointerId;
    try {
      node.setPointerCapture?.(id);
    } catch {
      // Synthetic pointer events in tests may not support setPointerCapture.
    }
    const track = (ev: PointerEvent): void => {
      if (ev.pointerId === id) move?.(ev);
    };
    const end = (ev: PointerEvent | null, reason?: "commit" | "cancel" | "lost"): void => {
      if (!active.has(id) || (ev && ev.pointerId !== id)) return;
      active.delete(id);
      node.removeEventListener("pointermove", track);
      for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
        node.removeEventListener(type, end as EventListener);
      }
      if (!active.size && typeof window !== "undefined") window.removeEventListener("keydown", onEscape, true);
      try {
        if (node.hasPointerCapture?.(id)) node.releasePointerCapture?.(id);
      } catch {
        // Ignore if capture was already released.
      }
      const result = reason ?? (ev?.type === "pointerup" ? "commit" : ev?.type === "pointercancel" ? "cancel" : "lost");
      if (result === "commit" && ev) commit?.(ev);
      if (result === "cancel") restore?.();
      finish?.(result);
    };
    active.set(id, end);
    node.addEventListener("pointermove", track);
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
      node.addEventListener(type, end as EventListener);
    }
    if (typeof window !== "undefined") window.addEventListener("keydown", onEscape, true);
    return true;
  };
}
