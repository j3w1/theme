// J3BarcodeLabel: carton label layout drawing, CODE128 auto encoder, pHYs PNG dpi writer,
// SVG recorder, and local-only logo crop & validation. Ported faithfully from v1.38 barcode.js.
// The CODE128 auto-mode encoder follows JsBarcode 3.12.3 (MIT) with zero runtime dependencies.
// The label is a white printed artefact (D-064 color.v5.print-surface) drawn at print resolution
// with Arial / Microsoft YaHei (the approved carton-label font exception in type.families).

export type J3BarcodeLabelKind = "barcode" | "mark";
export type J3BarcodeLanguage = "zh" | "es" | "en";
export type J3BarcodeSymbology = "CODE128";
export type J3BarcodeLogoSource = string | Blob | ImageBitmap;
export type J3BarcodeErrorCode = "invalid-dpi";

export type Box4 = readonly [number, number, number, number];

export interface J3BarcodeNormalizeInput {
  kind?: string;
  code?: string;
  pattern?: string | RegExp;
  name?: string;
  category?: string;
}

export interface J3NormalizedLabel {
  kind: J3BarcodeLabelKind;
  code: string;
  spanishName: string;
  category: string;
}

export interface J3BarcodeGeometry {
  bits: string;
  moduleWidth: number;
  quietZone: number;
  x: number;
}

export interface J3BarcodeDrawProps {
  kind?: J3BarcodeLabelKind;
  code?: string;
  pattern?: string | RegExp;
  name?: string;
  category?: string;
  website?: string;
  destination?: string;
  symbology?: J3BarcodeSymbology;
  widthMm?: number;
  heightMm?: number;
  textScale?: number;
  language?: J3BarcodeLanguage;
  dpi?: number;
}

export interface J3BarcodeRenderResult {
  width: number;
  height: number;
  geometry: J3BarcodeGeometry | null;
  model: J3NormalizedLabel;
}

export interface J3BarcodeLoadedLogo {
  image: HTMLImageElement;
  href: string;
  crop: [number, number, number, number];
}

export type J3BarcodeLogoInput =
  | J3BarcodeLoadedLogo
  | { image: HTMLImageElement; href: string; crop?: [number, number, number, number] }
  | HTMLImageElement
  | null
  | undefined;

export const CODE_DESIGN = /*#__PURE__*/ Object.freeze({
  fontFamily: 'Arial, "Microsoft YaHei", sans-serif',
  fontWeight: 700,
  background: "#000",
  foreground: "#fff",
  referenceFontSize: 20,
  paddingInline: 7,
  paddingBlock: 6,
  radius: 4,
});

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10] as const;

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** Error thrown by J3BarcodeLabel drawing/export helpers when dpi is outside 1–1,200. */
export class J3BarcodeError extends Error {
  readonly code: J3BarcodeErrorCode;

  constructor(code: J3BarcodeErrorCode, message: string) {
    super(message);
    this.name = "J3BarcodeError";
    this.code = code;
  }
}

export const DPI_MAX = 1200;

/** Validates print dpi (finite number in [1, 1200]), throwing J3BarcodeError('invalid-dpi') otherwise. */
export function checkDpi(dpi: unknown): number {
  if (typeof dpi !== "number" || !Number.isFinite(dpi) || dpi < 1 || dpi > DPI_MAX) {
    throw new J3BarcodeError(
      "invalid-dpi",
      `PNG resolution must be between 1 and 1200 dpi (dpi is ${
        typeof dpi === "number" ? String(dpi) : `${typeof dpi} ${JSON.stringify(dpi)}`
      })`,
    );
  }
  return dpi;
}

/**
 * Rewrites a PNG Blob so its pHYs chunk records the given print dpi (unit metre; 300 dpi = 11,811 px/m)
 * immediately after IHDR, replacing any existing pHYs chunk. Returns null when blob is nullish.
 */
export async function pngWithDpi(blob: Blob | null | undefined, dpi: number): Promise<Blob | null> {
  checkDpi(dpi);
  if (blob == null) return null;
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (!PNG_SIGNATURE.every((b, i) => bytes[i] === b)) {
    throw new Error("The label renderer did not produce a PNG");
  }
  const physical = new Uint8Array(21);
  const view = new DataView(physical.buffer);
  view.setUint32(0, 9);
  physical.set([112, 72, 89, 115], 4);
  const ppm = Math.round(dpi / 0.0254);
  view.setUint32(8, ppm);
  view.setUint32(12, ppm);
  physical[16] = 1;
  view.setUint32(17, crc32(physical.subarray(4, 17)));

  const parts: BlobPart[] = [bytes.subarray(0, 8)];
  const source = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let position = 8;
  let header = false;
  let end = false;
  while (position + 12 <= bytes.length) {
    const length = source.getUint32(position);
    const next = position + length + 12;
    if (next > bytes.length) throw new Error("The label PNG is incomplete");
    const type = String.fromCharCode(...bytes.subarray(position + 4, position + 8));
    if (type !== "pHYs") parts.push(bytes.subarray(position, next));
    if (type === "IHDR") {
      if (header || length !== 13) throw new Error("The label PNG header is invalid");
      header = true;
      parts.push(physical);
    }
    position = next;
    if (type === "IEND") {
      end = true;
      break;
    }
  }
  if (!header || !end || position !== bytes.length) throw new Error("The label PNG is incomplete");
  return new Blob(parts, { type: "image/png" });
}

export const DEFAULT_LABEL_SETTINGS = /*#__PURE__*/ Object.freeze({
  dpi: 300,
  website: "northpier.example",
  destination: "LIM, PE",
  barcode: /*#__PURE__*/ Object.freeze({ widthMm: 40, heightMm: 20, textScale: 1 }),
  mark: /*#__PURE__*/ Object.freeze({ widthMm: 148.5, heightMm: 105, textScale: 1 }),
});

export const LABEL_FIELDS = /*#__PURE__*/ Object.freeze({
  barcode: /*#__PURE__*/ Object.freeze({
    code: /*#__PURE__*/ Object.freeze([0.4, 0.5, 0.565, 0.17] as const),
    spanishName: /*#__PURE__*/ Object.freeze([0.39, 0.715, 0.575, 0.23] as const),
  }),
  mark: /*#__PURE__*/ Object.freeze({
    code: /*#__PURE__*/ Object.freeze([0.035, 0.53, 0.93, 0.26] as const),
    category: /*#__PURE__*/ Object.freeze([0.525, 0.8, 0.44, 0.19] as const),
  }),
});

const CAPTIONS: Record<"quantity" | "weight" | "volume", Record<J3BarcodeLanguage, string>> = {
  quantity: { en: "Quantity:", es: "Cantidad:", zh: "数量：" },
  weight: { en: "Weight:", es: "Peso:", zh: "重量：" },
  volume: { en: "Volume:", es: "Volumen:", zh: "体积：" },
};

function designMetrics(size: number) {
  const s = size / CODE_DESIGN.referenceFontSize;
  return {
    paddingInline: CODE_DESIGN.paddingInline * s,
    paddingBlock: CODE_DESIGN.paddingBlock * s,
    radius: CODE_DESIGN.radius * s,
  };
}

/*
 * CODE128 auto-mode encoder adapted from JsBarcode 3.12.3 (MIT):
 * Copyright (c) 2016 Johan Lindell (johan@lindell.me)
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
const BARS = [
  11011001100, 11001101100, 11001100110, 10010011000, 10010001100, 10001001100, 10011001000, 10011000100,
  10001100100, 11001001000, 11001000100, 11000100100, 10110011100, 10011011100, 10011001110, 10111001100,
  10011101100, 10011100110, 11001110010, 11001011100, 11001001110, 11011100100, 11001110100, 11101101110,
  11101001100, 11100101100, 11100100110, 11101100100, 11100110100, 11100110010, 11011011000, 11011000110,
  11000110110, 10100011000, 10001011000, 10001000110, 10110001000, 10001101000, 10001100010, 11010001000,
  11000101000, 11000100010, 10110111000, 10110001110, 10001101110, 10111011000, 10111000110, 10001110110,
  11101110110, 11010001110, 11000101110, 11011101000, 11011100010, 11011101110, 11101011000, 11101000110,
  11100010110, 11101101000, 11101100010, 11100011010, 11101111010, 11001000010, 11110001010, 10100110000,
  10100001100, 10010110000, 10010000110, 10000101100, 10000100110, 10110010000, 10110000100, 10011010000,
  10011000010, 10000110100, 10000110010, 11000010010, 11001010000, 11110111010, 11000010100, 10001111010,
  10100111100, 10010111100, 10010011110, 10111100100, 10011110100, 10011110010, 11110100100, 11110010100,
  11110010010, 11011011110, 11011110110, 11110110110, 10101111000, 10100011110, 10001011110, 10111101000,
  10111100010, 11110101000, 11110100010, 10111011110, 10111101110, 11101011110, 11110101110, 11010000100,
  11010010000, 11010011100, 1100011101011,
] as const;

const RE_A_STAR = /^[\x00-\x5F\xC8-\xCF]*/;
const RE_B_STAR = /^[\x20-\x7F\xC8-\xCF]*/;
const RE_C_STAR = /^(\xCF*[0-9]{2}\xCF*)*/;
const RE_A_UNTIL = /^([\x00-\x5F\xC8-\xCF]+?)(([0-9]{2}){2,})([^0-9]|$)/;
const RE_B_UNTIL = /^([\x20-\x7F\xC8-\xCF]+?)(([0-9]{2}){2,})([^0-9]|$)/;
const RE_A_PLUS = /^[\x00-\x5F\xC8-\xCF]+/;
const RE_B_PLUS = /^[\x20-\x7F\xC8-\xCF]+/;

const lenA = (s: string) => s.match(RE_A_STAR)![0].length;
const lenB = (s: string) => s.match(RE_B_STAR)![0].length;
const matchC = (s: string) => s.match(RE_C_STAR)![0];

function fromAB(s: string, isA: boolean): string {
  const until = s.match(isA ? RE_A_UNTIL : RE_B_UNTIL);
  if (until) return until[1] + String.fromCharCode(204) + fromC(s.substring(until[1].length));
  const chars = s.match(isA ? RE_A_PLUS : RE_B_PLUS)![0];
  if (chars.length === s.length) return s;
  return chars + String.fromCharCode(isA ? 205 : 206) + fromAB(s.substring(chars.length), !isA);
}

function fromC(s: string): string {
  const m = matchC(s);
  if (m.length === s.length) return s;
  const rest = s.substring(m.length);
  const isA = lenA(rest) >= lenB(rest);
  return m + String.fromCharCode(isA ? 206 : 205) + fromAB(rest, isA);
}

const SWAP: Record<number, number> = { 101: 0, 100: 1, 99: 2 };
const START_SET: Record<number, number> = { 103: 0, 104: 1, 105: 2 };

function optimizeShifts(raw: string): string {
  if (!raw.length) return raw;
  let set = START_SET[raw.charCodeAt(0) - 105];
  let out = raw[0];
  let i = 1;
  while (i < raw.length) {
    const code = raw.charCodeAt(i);
    if (set === 0 && code === 205 && i + 2 < raw.length && raw.charCodeAt(i + 2) === 206) {
      const ch = raw.charCodeAt(i + 1);
      if (ch >= 0x20 && ch <= 0x7f) {
        out += String.fromCharCode(203) + raw[i + 1];
        i += 3;
        continue;
      }
    }
    if (set === 1 && code === 206 && i + 2 < raw.length && raw.charCodeAt(i + 2) === 205) {
      const ch = raw.charCodeAt(i + 1);
      if (ch >= 0x00 && ch <= 0x5f) {
        out += String.fromCharCode(203) + raw[i + 1];
        i += 3;
        continue;
      }
    }
    if (code >= 200) {
      const nextSet = SWAP[code - 105];
      if (nextSet !== undefined) set = nextSet;
      out += raw[i];
      i += 1;
    } else if (set === 2) {
      out += raw.slice(i, i + 2);
      i += 2;
    } else {
      out += raw[i];
      i += 1;
    }
  }
  return out;
}

function auto(s: string): string {
  const out = matchC(s).length >= 2
    ? String.fromCharCode(210) + fromC(s)
    : (lenA(s) > lenB(s)
      ? String.fromCharCode(208) + fromAB(s, true)
      : String.fromCharCode(209) + fromAB(s, false));
  return optimizeShifts(out);
}

function next(bytes: number[], pos: number, set: number): { result: string; checksum: number } {
  if (!bytes.length) return { result: "", checksum: 0 };
  let index: number;
  let rest: { result: string; checksum: number };
  if (bytes[0] >= 200) {
    index = bytes.shift()! - 105;
    const ns = SWAP[index];
    if (ns !== undefined) {
      rest = next(bytes, pos + 1, ns);
    } else {
      if ((set === 0 || set === 1) && index === 98) {
        bytes[0] = set === 0
          ? (bytes[0] > 95 ? bytes[0] - 96 : bytes[0])
          : (bytes[0] < 32 ? bytes[0] + 96 : bytes[0]);
      }
      rest = next(bytes, pos + 1, set);
    }
  } else {
    if (set === 0) {
      const c = bytes.shift()!;
      index = c < 32 ? c + 64 : c - 32;
    } else if (set === 1) {
      index = bytes.shift()! - 32;
    } else {
      index = (bytes.shift()! - 48) * 10 + bytes.shift()! - 48;
    }
    rest = next(bytes, pos + 1, set);
  }
  return { result: String(BARS[index] ?? "") + rest.result, checksum: index * pos + rest.checksum };
}

/** Encodes ASCII text into a CODE128 bitstring ("0" / "1") using JsBarcode 3.12.3 auto mode. */
export function code128(text: string): string {
  const bytes = auto(text).split("").map((c) => c.charCodeAt(0));
  const start = bytes.shift()! - 105;
  const r = next(bytes, 1, START_SET[start]);
  return String(BARS[start]) + r.result + String(BARS[(r.checksum + start) % 103]) + String(BARS[106]);
}

// ── Validation (the exporter's messages) ──
export function normalizeLabel({ kind, code, name, category, pattern }: J3BarcodeNormalizeInput): J3NormalizedLabel {
  if (kind !== "barcode" && kind !== "mark") throw new Error("Choose a barcode or shipping mark");
  const c = String(code ?? "");
  if (!c || /[^\x00-\x7f]/.test(c)) throw new Error("Enter nonempty CODE128 text using ASCII characters.");
  if (pattern != null && pattern !== "") {
    let validator: RegExp;
    try {
      validator = pattern instanceof RegExp ? new RegExp(pattern) : new RegExp(`^(?:${pattern})$`);
    } catch {
      throw new Error("Check the label pattern.");
    }
    if (!validator.test(c)) throw new Error("The code does not match the required pattern.");
  }
  const spanishName = String(name ?? "").trim().replace(/\s+/g, " ").toUpperCase();
  const cat = String(category ?? "").trim().replace(/\s+/g, " ");
  if (kind === "barcode" && (!spanishName || spanishName.length > 80)) {
    throw new Error("Enter a short Spanish product name, up to 80 characters");
  }
  if (kind === "mark" && (!cat || cat.length > 30)) {
    throw new Error("Enter a short Chinese category, up to 30 characters");
  }
  return { kind, code: c, spanishName, category: cat };
}

// ── Drawing (port of v1.38 barcode.js) ──
const MAX_CANVAS_PX = 16384;

interface TextBoxOptions {
  size: number;
  minSize?: number;
  color?: string;
  align?: CanvasTextAlign;
  wrap?: boolean;
  fitInk?: boolean;
}

function textBox(
  ctx: CanvasRenderingContext2D,
  value: string,
  box: readonly [number, number, number, number],
  { size, minSize = size * 0.55, color = "#000", align = "center", wrap = false, fitInk = false }: TextBoxOptions,
): void {
  const [x, y, width, height] = box;
  if (!Number.isFinite(size) || !Number.isFinite(minSize) || size <= 0 || minSize <= 0 || !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error("Label dimensions and text scale must be positive finite numbers.");
  }
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  let lines = [value];
  const minPx = Math.ceil(minSize);
  const maxFitPx = Math.min(Math.ceil(Math.max(width, height) * 4), MAX_CANVAS_PX * 4);
  if (!Number.isSafeInteger(minPx) || minPx > maxFitPx) {
    throw new Error("Text does not fit this label. Shorten it or increase the label size.");
  }
  let fontSize = Math.min(Math.floor(size), maxFitPx);
  let ink: { top: number; bottom: number } | undefined;
  for (; fontSize >= minPx; fontSize--) {
    ctx.font = `${CODE_DESIGN.fontWeight} ${fontSize}px ${CODE_DESIGN.fontFamily}`;
    lines = [value];
    if (wrap && ctx.measureText(value).width > width) {
      const words = value.includes(" ") ? value.split(" ") : [...value];
      const sep = value.includes(" ") ? " " : "";
      lines = [""];
      for (const w of words) {
        const last = lines[lines.length - 1];
        const cand = last ? last + sep + w : w;
        if (ctx.measureText(cand).width > width && last) lines.push(w);
        else lines[lines.length - 1] = cand;
      }
    }
    if (fitInk) {
      const bounds = lines.map((l, i) => {
        const m = ctx.measureText(l);
        const o = (i - (lines.length - 1) / 2) * fontSize * 1.1;
        return { top: o - m.actualBoundingBoxAscent, bottom: o + m.actualBoundingBoxDescent };
      });
      ink = { top: Math.min(...bounds.map((l) => l.top)), bottom: Math.max(...bounds.map((l) => l.bottom)) };
    }
    const fitted = fitInk && ink ? ink.bottom - ink.top : lines.length * fontSize * 1.1;
    if (lines.length <= 2 && fitted <= height && lines.every((l) => ctx.measureText(l).width <= width)) break;
  }
  if (fontSize < minPx) {
    throw new Error("Text does not fit this label. Shorten it or increase the label size.");
  }
  const left = align === "left" ? x : align === "right" ? x + width : x + width / 2;
  ctx.fillStyle = color;
  lines.forEach((l, i) => {
    const off = fitInk && ink ? -(ink.top + ink.bottom) / 2 : 0;
    ctx.fillText(l, left, y + height / 2 + off + (i - (lines.length - 1) / 2) * fontSize * 1.1);
  });
}

export function barcodeGeometry(code: string, width: number, dpi: number): J3BarcodeGeometry {
  const bits = code128(code);
  const moduleWidth = Math.floor((width * 0.94) / (bits.length + 20));
  if (moduleWidth < Math.ceil((dpi * 0.15) / 25.4)) {
    throw new Error("This barcode is too long for the label width. Shorten the code or increase the width.");
  }
  return {
    bits,
    moduleWidth,
    quietZone: 10 * moduleWidth,
    x: Math.floor((width - bits.length * moduleWidth) / 2),
  };
}

function scaleBox(box: Box4, w: number, h: number): [number, number, number, number] {
  return [box[0] * w, box[1] * h, box[2] * w, box[3] * h];
}

interface LabelSettings {
  dpi: number;
  website: string;
  destination: string;
  barcode: { widthMm: number; heightMm: number; textScale: number };
  mark: { widthMm: number; heightMm: number; textScale: number };
}

function codeLayout(
  ctx: CanvasRenderingContext2D,
  model: J3NormalizedLabel,
  settings: LabelSettings,
  width: number,
  height: number,
) {
  const { kind, code } = model;
  const box = scaleBox(LABEL_FIELDS[kind].code, width, height);
  const minimum = Math.ceil(height * (kind === "mark" ? 0.11 : 0.065));
  const maxFitPx = Math.min(Math.ceil(Math.max(box[2], box[3]) * 4), MAX_CANVAS_PX * 4);
  if (!Number.isSafeInteger(minimum) || minimum > maxFitPx) {
    throw new Error("Text does not fit this label. Shorten it or increase the label size.");
  }
  let fontSize = Math.min(Math.floor(height * (kind === "mark" ? 0.182 : 0.12) * settings[kind].textScale), maxFitPx);
  let metrics!: TextMetrics;
  let design!: ReturnType<typeof designMetrics>;
  ctx.save();
  try {
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fontKerning = "none";
    for (; fontSize >= minimum; fontSize--) {
      ctx.font = `${CODE_DESIGN.fontWeight} ${fontSize}px ${CODE_DESIGN.fontFamily}`;
      metrics = ctx.measureText(code);
      design = designMetrics(fontSize);
      if (
        Math.max(metrics.width, metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight)
          <= box[2] - design.paddingInline * 2
        && metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent + design.paddingBlock * 2 <= box[3]
      ) {
        break;
      }
    }
    if (fontSize < minimum) {
      throw new Error("Text does not fit this label. Shorten it or increase the label size.");
    }
    const inkW = metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight;
    const inkH = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
    const pad = design.paddingInline;
    const bw = inkW + pad * 2;
    const bh = inkH + design.paddingBlock * 2;
    const band: [number, number, number, number] = [box[0] + (box[2] - bw) / 2, box[1] + (box[3] - bh) / 2, bw, bh];
    return {
      band,
      radius: design.radius,
      font: ctx.font,
      textX: band[0] + pad + metrics.actualBoundingBoxLeft,
      textY: band[1] + band[3] / 2 + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2,
    };
  } finally {
    ctx.restore();
  }
}

function codeBand(
  ctx: CanvasRenderingContext2D,
  model: J3NormalizedLabel,
  settings: LabelSettings,
  width: number,
  height: number,
): void {
  const c = codeLayout(ctx, model, settings, width, height);
  ctx.save();
  ctx.fillStyle = CODE_DESIGN.background;
  ctx.beginPath();
  ctx.roundRect(c.band[0], c.band[1], c.band[2], c.band[3], c.radius);
  ctx.fill();
  ctx.font = c.font;
  ctx.fontKerning = "none";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = CODE_DESIGN.foreground;
  ctx.fillText(model.code, c.textX, c.textY);
  ctx.restore();
}

function drawBarcode(
  ctx: CanvasRenderingContext2D,
  model: J3NormalizedLabel,
  settings: LabelSettings,
  width: number,
  height: number,
  logo: J3BarcodeLoadedLogo | null,
): J3BarcodeGeometry {
  const f = settings.barcode.textScale;
  textBox(ctx, settings.website, [width * 0.035, height * 0.03, width * 0.58, height * 0.115], {
    size: height * 0.083 * f,
    align: "left",
  });
  textBox(ctx, settings.destination, [width * 0.66, height * 0.03, width * 0.305, height * 0.115], {
    size: height * 0.083 * f,
    align: "right",
  });
  const g = barcodeGeometry(model.code, width, settings.dpi);
  const top = Math.round(height * 0.175);
  const barH = Math.round(height * 0.29);
  ctx.fillStyle = "#000";
  for (let i = 0; i < g.bits.length; i++) {
    if (g.bits[i] === "1") ctx.fillRect(g.x + i * g.moduleWidth, top, g.moduleWidth, barH);
  }
  codeBand(ctx, model, settings, width, height);
  textBox(ctx, model.spanishName, scaleBox(LABEL_FIELDS.barcode.spanishName, width, height), {
    size: height * 0.135 * f,
    minSize: height * 0.07,
    wrap: true,
  });
  if (logo) {
    const crop = logo.crop;
    const box: [number, number, number, number] = [width * 0.03, height * 0.65, width * 0.335, height * 0.31];
    const ratio = Math.min(box[2] / crop[2], box[3] / crop[3]);
    const imageWidth = crop[2] * ratio;
    const imageHeight = crop[3] * ratio;
    ctx.drawImage(
      logo.image,
      crop[0],
      crop[1],
      crop[2],
      crop[3],
      box[0] + (box[2] - imageWidth) / 2,
      box[1] + (box[3] - imageHeight) / 2,
      imageWidth,
      imageHeight,
    );
  }
  return g;
}

function drawMark(
  ctx: CanvasRenderingContext2D,
  model: J3NormalizedLabel,
  settings: LabelSettings,
  width: number,
  height: number,
  language: J3BarcodeLanguage,
): void {
  const f = settings.mark.textScale;
  textBox(ctx, model.code.slice(0, 2), [width * 0.035, height * 0.01, width * 0.93, height * 0.512], {
    size: height * 0.72 * f,
    fitInk: true,
  });
  codeBand(ctx, model, settings, width, height);
  const rows: ReadonlyArray<readonly ["quantity" | "weight" | "volume", string, number]> = [
    ["quantity", "", 0.805],
    ["weight", "KG", 0.865],
    ["volume", "CBM", 0.925],
  ];
  for (const [key, unit, top] of rows) {
    const caption = CAPTIONS[key][language];
    const zh = language === "zh";
    textBox(ctx, caption, [width * 0.045, height * top, width * (zh ? 0.1 : 0.16), height * 0.05], {
      size: height * (zh ? 0.04 : 0.035) * f,
      align: "left",
    });
    const start = zh ? width * 0.135 : Math.max(width * 0.135, width * 0.057 + ctx.measureText(caption).width);
    ctx.strokeStyle = "#000";
    ctx.lineWidth = Math.max(1, Math.round(width / 1500));
    ctx.beginPath();
    ctx.moveTo(start, height * (top + 0.044));
    ctx.lineTo(width * (unit ? 0.38 : 0.475), height * (top + 0.044));
    ctx.stroke();
    if (unit) {
      textBox(ctx, unit, [width * 0.395, height * top, width * 0.08, height * 0.05], {
        size: height * 0.037 * f,
        align: "left",
      });
    }
  }
  textBox(ctx, model.category, scaleBox(LABEL_FIELDS.mark.category, width, height), {
    size: height * 0.2 * f,
    minSize: height * 0.066,
    wrap: true,
    fitInk: true,
  });
}

// ── SVG output: records the exact canvas drawing calls so SVG matches the screen artwork ──
const ESC_MAP: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
// Strip all XML 1.0-invalid characters (illegal C0 controls, U+FFFE/U+FFFF, lone surrogates)
// while preserving valid astral pairs and barcode bar encoding.
function esc(t: unknown): string {
  const s = String(t);
  let out = "";
  for (let i = 0; i < s.length; i += 1) {
    const code = s.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = i + 1 < s.length ? s.charCodeAt(i + 1) : 0;
      if (next >= 0xdc00 && next <= 0xdfff) {
        out += s[i] + s[i + 1];
        i += 1;
      }
      continue;
    }
    if (
      (code >= 0xdc00 && code <= 0xdfff)
      || code === 0xfffe
      || code === 0xffff
      || (code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d)
    ) {
      continue;
    }
    out += ESC_MAP[s[i]] ?? s[i];
  }
  return out;
}

function recorder(ctx: CanvasRenderingContext2D, images: Map<CanvasImageSource, string>) {
  const out: string[] = [];
  const path: string[] = [];
  const font = () => {
    const t = ctx.font.split(/\s+/);
    const i = t.findIndex((x) => /^[\d.]+px$/.test(x));
    const pre = t.slice(0, Math.max(i, 0));
    const w = pre.find((x) => /^(bold|bolder|lighter|normal|\d{3})$/.test(x)) || "normal";
    return {
      weight: w === "normal" ? "400" : w === "bold" ? "700" : w,
      size: i < 0 ? "10" : t[i].slice(0, -2),
      family: i < 0 ? "sans-serif" : t.slice(i + 1).join(" "),
      style: pre.includes("italic") ? "italic" : "",
    };
  };
  const handlers: Record<string, (...args: never[]) => unknown> = {
    fillRect(x: number, y: number, w: number, h: number) {
      ctx.fillRect(x, y, w, h);
      out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${esc(ctx.fillStyle)}"/>`);
    },
    beginPath() {
      ctx.beginPath();
      path.length = 0;
    },
    moveTo(x: number, y: number) {
      ctx.moveTo(x, y);
      path.push(`M${x} ${y}`);
    },
    lineTo(x: number, y: number) {
      ctx.lineTo(x, y);
      path.push(`L${x} ${y}`);
    },
    roundRect(x: number, y: number, w: number, h: number, r: number) {
      ctx.roundRect(x, y, w, h, r);
      path.push(
        `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}`
        + `V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}`
        + `H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}`
        + `V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`,
      );
    },
    fill() {
      ctx.fill();
      out.push(`<path d="${path.join("")}" fill="${esc(ctx.fillStyle)}"/>`);
    },
    stroke() {
      ctx.stroke();
      out.push(`<path d="${path.join("")}" fill="none" stroke="${esc(ctx.strokeStyle)}" stroke-width="${ctx.lineWidth}"/>`);
    },
    fillText(text: string, x: number, y: number) {
      ctx.fillText(text, x, y);
      const m = ctx.measureText(text);
      const base = y - m.alphabeticBaseline;
      const f = font();
      const shiftMap: Partial<Record<CanvasTextAlign, number>> = {
        center: m.width / 2,
        right: m.width,
        end: m.width,
      };
      const shift = shiftMap[ctx.textAlign] || 0;
      out.push(
        `<text x="${x - shift}" y="${base}" textLength="${m.width}" lengthAdjust="spacing"`
        + ` font-family="${esc(f.family)}" font-weight="${f.weight}" font-size="${f.size}"`
        + `${f.style ? ' font-style="italic"' : ""} fill="${esc(ctx.fillStyle)}" text-anchor="start"`
        + `${ctx.fontKerning === "none" ? ' style="font-kerning:none"' : ""}>${esc(text)}</text>`,
      );
    },
    drawImage(
      img: HTMLImageElement,
      sx: number,
      sy: number,
      sw: number,
      sh: number,
      dx: number,
      dy: number,
      dw: number,
      dh: number,
    ) {
      ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
      const W = img.naturalWidth || img.width;
      const H = img.naturalHeight || img.height;
      out.push(
        `<svg x="${dx}" y="${dy}" width="${dw}" height="${dh}" viewBox="${sx} ${sy} ${sw} ${sh}"`
        + ` preserveAspectRatio="none" overflow="hidden">`
        + `<image href="${esc(images.get(img) || "")}" width="${W}" height="${H}" preserveAspectRatio="none"/></svg>`,
      );
    },
  };
  const proxy = new Proxy(ctx, {
    get(target, key) {
      if (typeof key === "string" && key in handlers) return handlers[key];
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
    set(target, key, value) {
      return Reflect.set(target, key, value, target);
    },
  });
  return { proxy, out };
}

/** Draws one label onto canvas at print resolution; returns its pixel size and bar geometry. */
export function drawLabel(
  canvas: HTMLCanvasElement,
  props: J3BarcodeDrawProps,
  logo?: J3BarcodeLogoInput,
  wrap?: (ctx: CanvasRenderingContext2D) => CanvasRenderingContext2D,
): J3BarcodeRenderResult {
  const loadedLogo = artwork(logo);
  if (props.symbology !== undefined && props.symbology !== "CODE128") {
    throw new Error("Only CODE128 symbology is supported.");
  }
  const kind = (props.kind || "barcode") as J3BarcodeLabelKind;
  const model = normalizeLabel({
    kind,
    code: props.code,
    pattern: props.pattern,
    name: props.name,
    category: props.category,
  });
  const d = DEFAULT_LABEL_SETTINGS[model.kind];
  const dpi = checkDpi(props.dpi ?? 300);
  const settings: LabelSettings = {
    dpi,
    website: String(props.website ?? DEFAULT_LABEL_SETTINGS.website).trim(),
    destination: String(props.destination ?? DEFAULT_LABEL_SETTINGS.destination).trim(),
    barcode: { ...DEFAULT_LABEL_SETTINGS.barcode },
    mark: { ...DEFAULT_LABEL_SETTINGS.mark },
  };
  const resolvePositiveFinite = (value: unknown, fallback: number, name: string): number => {
    if (value === undefined) return fallback;
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
      throw new Error(`Label ${name} must be a positive finite number.`);
    }
    return value;
  };
  settings[model.kind] = {
    widthMm: resolvePositiveFinite(props.widthMm, d.widthMm, "width"),
    heightMm: resolvePositiveFinite(props.heightMm, d.heightMm, "height"),
    textScale: resolvePositiveFinite(props.textScale, 1, "textScale"),
  };
  if (!settings.website || settings.website.length > 35 || !settings.destination || settings.destination.length > 25) {
    throw new Error("Enter a short website and destination");
  }
  const width = Math.round((settings[model.kind].widthMm * dpi) / 25.4);
  const height = Math.round((settings[model.kind].heightMm * dpi) / 25.4);
  if (
    !Number.isSafeInteger(width) || !Number.isSafeInteger(height)
    || width < 1 || height < 1
    || width > MAX_CANVAS_PX || height > MAX_CANVAS_PX
  ) {
    throw new Error(`Label pixel dimensions must be between 1 and ${MAX_CANVAS_PX} px.`);
  }
  canvas.width = width;
  canvas.height = height;
  const raw = canvas.getContext("2d");
  if (!raw) throw new Error("Canvas 2D context is unavailable");
  raw.fillStyle = "#fff";
  raw.fillRect(0, 0, width, height);
  const ctx = wrap ? wrap(raw) : raw;
  const lang: J3BarcodeLanguage = props.language === "en" || props.language === "es" || props.language === "zh"
    ? props.language
    : "zh";
  const geometry = model.kind === "barcode"
    ? drawBarcode(ctx, model, settings, width, height, loadedLogo)
    : (drawMark(ctx, model, settings, width, height, lang), null);
  return { width, height, geometry, model };
}

/** Returns one self-contained SVG string per label matching the canvas drawing calls. */
export function labelSVG(props: J3BarcodeDrawProps, logo?: J3BarcodeLogoInput): string {
  const canvas = document.createElement("canvas");
  const images = new Map<CanvasImageSource, string>();
  const loadedLogo = artwork(logo);
  if (loadedLogo) images.set(loadedLogo.image, loadedLogo.href);
  let rec!: ReturnType<typeof recorder>;
  try {
    const size = drawLabel(canvas, props, loadedLogo, (ctx) => (rec = recorder(ctx, images)).proxy);
    const kind = size.model.kind;
    const d = DEFAULT_LABEL_SETTINGS[kind];
    const w = props.widthMm || d.widthMm;
    const hh = props.heightMm || d.heightMm;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${hh}mm" viewBox="0 0 ${size.width} ${size.height}"`
      + ` data-code="${esc(size.model.code)}" data-dpi="${props.dpi || 300}">`
      + `<rect width="${size.width}" height="${size.height}" fill="#fff"/>${rec.out.join("")}</svg>`;
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

// ── Logo (local data only; never fetches a URL) ──
export const LOGO_SOURCES = "a data: URL (data:image/…), a Blob or File of an image type, or an ImageBitmap";
const hasBitmap = () => typeof ImageBitmap !== "undefined";

/** Loads a local logo from a data:image/... URL, an image Blob/File, or an ImageBitmap. Never fetches URLs. */
export async function loadLogo(value: unknown): Promise<J3BarcodeLoadedLogo | null> {
  if (value == null || value === "") return null;
  const decode = async (href: string): Promise<HTMLImageElement> => {
    const image = new Image();
    image.src = href;
    await image.decode();
    return image;
  };
  if (typeof value === "string") {
    const href = value.trim();
    if (!/^data:image\/[\w.+-]+[;,]/i.test(href)) {
      throw new Error(`The logo must be ${LOGO_SOURCES}; the label never loads a URL`);
    }
    return artwork({ image: await decode(href), href });
  }
  if (typeof Blob !== "undefined" && value instanceof Blob) {
    if (!/^image\//i.test(value.type)) throw new Error("The logo Blob must be an image");
    const href = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error ?? new Error("Failed to read logo Blob"));
      reader.readAsDataURL(value);
    });
    return artwork({ image: await decode(href), href });
  }
  if (hasBitmap() && value instanceof ImageBitmap) {
    const c = document.createElement("canvas");
    c.width = value.width;
    c.height = value.height;
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context is unavailable");
    ctx.drawImage(value, 0, 0);
    const href = c.toDataURL("image/png");
    c.width = 0;
    c.height = 0;
    return artwork({ image: await decode(href), href });
  }
  throw new Error(`The logo must be ${LOGO_SOURCES}; the label never loads a URL`);
}

/** Trims white/transparent margins in 512 px tiles and keeps a 2 px source margin for antialiased edges. */
export function logoArtworkBounds(image: HTMLImageElement): [number, number, number, number] {
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  const canvas = document.createElement("canvas");
  canvas.width = Math.min(width, 512);
  canvas.height = Math.min(height, 512);
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  try {
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return [0, 0, width, height];
    for (let y = 0; y < height; y += canvas.height) {
      for (let x = 0; x < width; x += canvas.width) {
        const tileWidth = Math.min(canvas.width, width - x);
        const tileHeight = Math.min(canvas.height, height - y);
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, x, y, tileWidth, tileHeight, 0, 0, tileWidth, tileHeight);
        const { data } = context.getImageData(0, 0, tileWidth, tileHeight);
        for (let index = 0; index < data.length; index += 4) {
          const darkness = 255 - Math.min(data[index], data[index + 1], data[index + 2]);
          if (darkness * data[index + 3] <= 255) continue;
          const pixel = index / 4;
          const pixelX = x + (pixel % tileWidth);
          const pixelY = y + Math.floor(pixel / tileWidth);
          left = Math.min(left, pixelX);
          right = Math.max(right, pixelX);
          top = Math.min(top, pixelY);
          bottom = Math.max(bottom, pixelY);
        }
      }
    }
    if (right < left) return [0, 0, width, height];
    left = Math.max(0, left - 2);
    top = Math.max(0, top - 2);
    right = Math.min(width - 1, right + 2);
    bottom = Math.min(height - 1, bottom + 2);
    return [left, top, right - left + 1, bottom - top + 1];
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

function artwork(logo: J3BarcodeLogoInput): J3BarcodeLoadedLogo | null {
  if (!logo) return null;
  if ("image" in logo) {
    const crop = logo.crop ?? logoArtworkBounds(logo.image);
    return { image: logo.image, href: logo.href, crop };
  }
  return {
    image: logo,
    href: logo.src && /^data:/i.test(logo.src) ? logo.src : "",
    crop: logoArtworkBounds(logo),
  };
}

/** Neutral placeholder logo (no brand artwork): a square with two bars. */
export const placeholderLogo = "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22120%22%20height%3D%2260%22%20viewBox%3D%220%200%20120%2060%22%3E%3Crect%20x%3D%222%22%20y%3D%222%22%20width%3D%2256%22%20height%3D%2256%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%224%22%2F%3E%3Crect%20x%3D%2216%22%20y%3D%2216%22%20width%3D%2228%22%20height%3D%2228%22%20fill%3D%22%23000%22%2F%3E%3Crect%20x%3D%2266%22%20y%3D%2214%22%20width%3D%2250%22%20height%3D%228%22%20fill%3D%22%23000%22%2F%3E%3Crect%20x%3D%2266%22%20y%3D%2230%22%20width%3D%2236%22%20height%3D%228%22%20fill%3D%22%23000%22%2F%3E%3C%2Fsvg%3E";
