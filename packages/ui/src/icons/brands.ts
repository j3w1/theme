import {
  getCurrentInstance,
  h,
  hasInjectionContext,
  inject,
  shallowReactive,
  warn,
  type App,
  type InjectionKey,
  type VNode,
} from "vue";
import rawBrandPaths from "./brand-paths.json";
import { registerAppBrandRenderer } from "./brand-registry";

// Shared synchronous brand-artwork module for J3PlatformMark (C5-01, Analyst A38) and future J3Icon integration.
// Pure/lazy initialization keeps non-mark component single-import bundles completely free of brand artwork.

export type BrandLayerTuple = readonly [d: string, ink?: string | readonly [string, string], transform?: string | null];

export interface BrandPathSpec {
  readonly box: string;
  readonly layers: readonly BrandLayerTuple[];
  readonly mono?: string | readonly BrandLayerTuple[];
  readonly monoBox?: string;
  readonly white?: boolean;
  readonly plate?: boolean;
  readonly fixedLayers?: readonly number[];
}

export interface ReferenceOutlineSpec {
  readonly box: string;
  readonly path: string;
  readonly stroke?: number;
  readonly tile?: string;
  readonly white?: string;
  readonly sub?: string;
}

export interface J3MarkInput {
  /** Complete SVG markup beginning with <svg and ending with </svg>. */
  svg: string;
  /** Optional brand colour (CSS colour or custom property); defaults to currentColor. */
  color?: string;
}

export interface RegisteredMarkEntry {
  readonly url: string;
  readonly color: string;
}

export interface BrandSvgGradient {
  readonly id: string;
  readonly x1: string | number;
  readonly y1: string | number;
  readonly x2: string | number;
  readonly y2: string | number;
  readonly stops: readonly (readonly [offset: number, color: string])[];
}

export interface BrandSvgPath {
  readonly d: string;
  readonly transform?: string;
  readonly fill?: string;
  readonly fillRule?: "evenodd";
}

export interface BrandSvgPlateRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly rx: number;
  readonly fill: string;
}

export interface BrandSvgModel {
  readonly viewBox: string;
  readonly width: number;
  readonly height: number;
  readonly overflow?: "visible";
  readonly isBrandClass: boolean;
  readonly styleColor?: string;
  readonly fill?: string;
  readonly fillRule?: "evenodd";
  readonly stroke: string;
  readonly strokeWidth?: number;
  readonly strokeLinecap?: "round";
  readonly strokeLinejoin?: "round";
  readonly plateRect?: BrandSvgPlateRect;
  readonly gradients: readonly BrandSvgGradient[];
  readonly cutMaskId?: string;
  readonly cutMaskPaths: readonly BrandSvgPath[];
  readonly paths: readonly BrandSvgPath[];
}

export const brandPaths = rawBrandPaths as unknown as Readonly<Record<string, BrandPathSpec>>;

export const WHITE_ONLY_MARKS: ReadonlySet<string> = /*#__PURE__*/ new Set([
  "tiktok",
  "apple",
  "x",
  "github",
  "ios",
  "apple-pay",
]);

function buildWordPath(scale = 1, dx = 0, dy = 0): string {
  const eight = (x: number) =>
    `M${x} 0C${x + 30} 0 ${x + 39} 30 ${x + 19} 45C${x + 46} 63 ${x + 34} 97 ${x} 97C${x - 35} 97 ${x - 45} 62 ${x - 19} 45C${x - 39} 30 ${x - 30} 0 ${x} 0Z`
    + `M${x} 16C${x + 15} 16 ${x + 16} 32 ${x} 36.5C${x - 16} 32 ${x - 15} 16 ${x} 16Z`
    + `M${x} 54C${x + 23} 61 ${x + 17} 81 ${x} 81C${x - 17} 81 ${x - 23} 61 ${x} 54Z`;
  const path = "M0 11L36 0L36 96L16 96L16 22L6 25Z"
    + "M104 0L100 17Q78 17 67 38C88 28 111 39 111.5 65C112 84 97 97 78 97C55 97 45 83 45 59C45 24 65 0 99 0Z"
    + `M79 51C59 51 59 81 79 81C99 81 99 51 79 51Z${eight(152.5)}${eight(226)}`;
  return path.replace(/([\d.]+) ([\d.]+)/g, (_, x, y) => `${(+x * scale + dx).toFixed(2)} ${(+y * scale + dy).toFixed(2)}`);
}

function buildReferenceOutlines(): Readonly<Record<string, ReferenceOutlineSpec>> {
  const eye = (x: number, y: number) => `M${x - 9} ${y}a9 9 0 1 0 18 0a9 9 0 1 0-18 0Z`;
  const wechat = `M145 74C139 46 109 25 74 25C34 25 2 52 2 85Q2 114 30 132L20 151L46 140Q54 143 64 144C55 104 94 68 145 74Z${eye(50, 61)}${eye(98, 61)}`
    + `M134 85C101 85 74 106 74 133C74 160 101 181 134 181Q142 181 150 179L182 193L171 171C185 162 194 149 194 133C194 106 167 85 134 85Z${eye(116, 121)}${eye(152, 121)}`;
  const taobaoTile = "M56 0H226A56 56 0 0 1 282 56V226A56 56 0 0 1 226 282H56A56 56 0 0 1 0 226V56A56 56 0 0 1 56 0Z";
  const taobaoInk = "M59.5 91a16.5 14.8 0 1 0 33 0a16.5 14.8 0 1 0-33 0Z"
    + "M63 112Q81 125 90 135C102 148 87 177 70.5 211L45.5 195Q62 180 76 162Q87 147 70 138L53 128Z"
    + "M109.5 72.5L132 79.5L126 91C177 76 219 79 224 110Q227 145 224 181C221 214 198 219 160 212L163.5 198.5C184 204 198 202 199.5 182V117C200 86 177 91 135 103L145 106Q142 112 137 118.5H192.5V129.5H161V142H192.5V153.5H161V177Q169 174 174 170L171 160L185.5 155.5L198 186L180 194L176.5 182Q155 198 120 197C101 196 97 184 99.7 160.5H122.5C121 174 119 181 135.5 181V154H103.5V142.5H135.5V128.5H128L114 143L104 134Q115 121 122.5 107.5L111 112L100 126L84 117.5Q101 101 109.5 72.5Z";
  const sweep = "C74 22 34 54 31 86C26 132 106 113 134 96C102 105 54 110 55 93Q55 84 79 71V56Q112 65 137 47L138 53L142 52Q141 41 130 39L135 44Q113 58 86 53L99 40L96 32Q118 21 159 12";
  const foot = "V132Q177 171 138 171H51Q12 171 12 132V46Q12 7 51 7Z";
  const digits = buildWordPath(0.27, 58.5, 129.5);
  const app = `M51 7H106${sweep}Q177 21 177 47V65Q134 111 177 112${foot}${digits}`;
  const appTile = `M51 7H138Q177 7 177 47${foot}`;
  const appInk = `M106 7${sweep}Q151 7 138 7ZM177 65Q134 111 177 112Z${digits}`;
  const tmall = "M22 25.5H68V31.5H48V43.5H70V49.5H49Q53 63 70.5 73L67.5 78Q52 69 45 56Q39 69 22 78L19 73Q37 63 41 49.5H19.5V43.5H41.5V31.5H22Z"
    + "M76 25.5Q91 25.5 91 37V65Q91 74 79 78L76 73Q85 69 85 64V57L78 61L76 56L85 50V43L78 47L76 42L85 36Q84 31 76 31Z"
    + "M94 29.5H99V25.5H105V29.5H117V25.5H123V29.5H128.5V35H123V40H117V35H105V40H99V35H94Z"
    + "M93.5 43.5H128.5V70Q128.5 78 120.5 78H101.5Q93.5 78 93.5 70Z"
    + "M99.5 49H108V58H99.5ZM114 49H122.5V58H114ZM99.5 63H108V72H102Q99.5 72 99.5 69ZM114 63H122.5V69Q122.5 72 120 72H114Z";
  const sub = "M19.5 85.3H31.4V87.5H26.6V99H24.3V87.5H19.5ZM33 99V85L40 88L47 85V99H44.6V88.4L40 90.5L35.4 88.4V99ZM48.5 99L54 85.5H56.5L62 99H59.5L55.25 88.5L51 99ZM63.5 85.3H66V96.8H73V99H63.5ZM74.5 85.3H77V96.8H84V99H74.5ZM85 96.7H87.4V99H85Z"
    + "M99.7 87L98 88.7C90 83 89 101 98 95.5L99.7 97.3C86 107 85 77 99.7 87ZM107 85C115 85 115 99.5 107 99.5C98.5 99.5 98.5 85 107 85ZM107 87.3C102 87.3 102 97.2 107 97.2C112 97.2 112 87.3 107 87.3ZM114.5 99V85L121.4 88L128.2 85V99H125.9V88.4L121.4 90.5L116.8 88.4V99Z";
  const barcode = "M11.5 18H75V29H23V64H11.5ZM117 18H180.5V64H169V29H117ZM11.5 100H23V135H75V146H11.5ZM117 135H169V100H180.5V146H117Z"
    + "M36.5 47H48V117H36.5ZM58 47H69.5V92H58ZM79.5 47H91V117H79.5ZM101 47H112.5V117H101ZM122.5 47H134V92H122.5ZM144 47H155.5V92H144ZM58 104H69.5V117H58ZM122.5 104H134V117H122.5ZM144 104H155.5V117H144Z";
  const container = "M19 116.5L185 18L265 67V165.5L105 264L19 215ZM19 116.5L105 165.5L265 67M105 165.5V264M59 139V237M31 137.5L46 146M71 160L93 172.5M131 150V248M156 134V232M181 119V217M205 104V202M228 90V188M253 75V173";
  const aliwangwang = "M59 84Q96 84 124 96.5A94.5 94.5 0 1 1 77 134Z M153.5 151.5V167M201.5 151.5V167";
  return {
    aliwangwang: { box: "48 74 216 216", path: aliwangwang, stroke: 20 },
    wechat: { box: "1 13 194 194", path: wechat },
    taobao: { box: "0 0 282 282", path: taobaoTile + taobaoInk, tile: taobaoTile, white: taobaoInk },
    "1688": { box: "0 0 260 97", path: buildWordPath() },
    "1688-app": { box: "12 7 165 165", path: app, tile: appTile, white: appInk },
    tmall: { box: "19 25 110 75", path: tmall, sub },
    barcode: { box: "11 18 170 128", path: barcode },
    container: { box: "15 14 254 254", path: container, stroke: 6.2 },
  };
}

let cachedReferenceOutlines: Readonly<Record<string, ReferenceOutlineSpec>> | null = null;

export function getReferenceOutlines(): Readonly<Record<string, ReferenceOutlineSpec>> {
  if (!cachedReferenceOutlines) cachedReferenceOutlines = buildReferenceOutlines();
  return cachedReferenceOutlines;
}

/** v1.38 icons-i6.js platform stroke paths (24x24 viewBox) plus Peruvian Sol currency mark. */
export const platformPaths: Readonly<Record<string, string>> = {
  whatsapp: "M3.5 20.5l1.3-4A8.5 8.5 0 1 1 8 19.6z M9 8.2c.2-.6.6-.7 1-.7l.8 1.9-.7.9c.6 1.3 1.7 2.4 3 3l.9-.7 1.9.8c0 .4-.1.8-.7 1-2.8.9-7.1-3.4-6.2-6.2z",
  facebook: "M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M15.5 7.5H14a2 2 0 0 0-2 2V21 M9.5 12.5h6",
  instagram: "M7.5 3h9A4.5 4.5 0 0 1 21 7.5v9a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 16.5v-9A4.5 4.5 0 0 1 7.5 3z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0z M17.3 6.7h.01",
  xiaohongshu: "M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M7 9.5h3 M7 12.5h3 M8.5 8v8 M13 9v6.5 M13 9h4v6.5h-4 M15 9v6.5",
  pinduoduo: "M12 20.5s-8-4.6-8-10.2A4.3 4.3 0 0 1 12 8a4.3 4.3 0 0 1 8 2.3c0 5.6-8 10.2-8 10.2z M12 11v5 M9.5 13.5h5",
  jd: "M8 5.5v9a3 3 0 0 1-3 3H4 M12.5 5.5h2.5a6 6 0 0 1 0 12h-2.5z",
  telegram: "M21.5 4 2.5 11.3l5.6 2.1 2.2 6.6 3.2-3.9 4.6 3.4zM8.1 13.4l9.4-6.1-7.2 7.3",
  sol: "M13 7C12 5 10 4 8 4C5 4 3 5.5 3 8C3 10.5 5 11.25 8 12C11 12.75 13 13.5 13 16C13 18.5 11 20 8 20C5.5 20 3.5 19 2.5 17 M21.5 4L15.5 20",
};

/** Exact v1.38 brand colours from icons-i6.js (44 platform marks). */
export const brandColours: Readonly<Record<string, string>> = {
  github: "#ffffff",
  yape: "#b329af",
  plin: "#11dbbd",
  tiktok: "#ffffff",
  apple: "#ffffff",
  ios: "#ffffff",
  x: "#ffffff",
  visa: "#1a1f71",
  "visa-electron": "#1a1f71",
  paypal: "#27346a",
  "google-play": "#ea4335",
  "google-pay": "#4285f4",
  "apple-pay": "#fff",
  stripe: "#635bff",
  "app-store": "#16c9fa",
  bitcoin: "#ffb335",
  discover: "#ffab42",
  "american-express": "#006fcf",
  alipay: "#1677ff",
  mastercard: "#eb001b",
  maestro: "#eb001b",
  cirrus: "#0059a5",
  cb: "#003271",
  xoom: "#159cce",
  skrill: "#862165",
  "amazon-pay": "#ff9900",
  payoneer: "#ff5525",
  windows: "#29abe2",
  "microsoft-store": "#f25022",
  android: "#a4c639",
  j3w1: "#98040e",
  "1688": "#ff4000",
  "1688-app": "#ff4b00",
  aliwangwang: "#1675cb",
  wechat: "#07c160",
  whatsapp: "#25d366",
  taobao: "#fc6420",
  tmall: "#e63221",
  facebook: "#0866ff",
  instagram: "#e4405f",
  xiaohongshu: "#ff2442",
  pinduoduo: "#e02e24",
  jd: "#e1251b",
  telegram: "#26a5e4",
};

/** CSS token resolution for single-colour platform marks (v1.38 ui.js:95 + D-051 + D-065). */
const TOKEN_BRAND_COLOURS: Readonly<Record<string, string>> = {
  "1688": "var(--color-v5-1688-brand)",
  "1688-app": "#ff4b00",
  aliwangwang: "var(--color-v5-aliwangwang)",
  wechat: "var(--color-v5-wechat)",
  whatsapp: "var(--color-v5-whatsapp)",
  taobao: "var(--color-v5-taobao)",
  // Tmall's source swatch falls inside the excluded text band; v1.38 ui.js:94 uses the theme active red.
  tmall: "var(--color-v5-active)",
  facebook: "var(--color-v5-facebook)",
  instagram: "var(--color-v5-instagram)",
  xiaohongshu: "var(--color-v5-xiaohongshu)",
  pinduoduo: "var(--color-v5-pinduoduo)",
  jd: "var(--color-v5-jd)",
  telegram: "var(--color-v5-telegram)",
};

export function maskSvg(key: string): string {
  const outlines = getReferenceOutlines();
  const outline = Object.hasOwn(outlines, key) ? outlines[key] : undefined;
  if (!outline) throw new RangeError(`Unknown reference outline: ${key}`);
  const paint = outline.stroke
    ? `fill="none" stroke="black" stroke-width="${outline.stroke}" stroke-linejoin="round" stroke-linecap="round"`
    : 'fill-rule="evenodd"';
  return `<svg viewBox="${outline.box}"><path ${paint} d="${outline.path}"/></svg>`;
}

interface ParsedSvg {
  readonly trimmed: string;
  readonly rootHasXmlns: boolean;
}

const SVG_NS = "http://www.w3.org/2000/svg";
const XML_NS = "http://www.w3.org/XML/1998/namespace";
const XMLNS_NS = "http://www.w3.org/2000/xmlns/";
const XML_ILLEGAL_CHAR_RE = /[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const XML_WS_CHAR_RE = /^[ \t\r\n]$/;
// Exact XML 1.0 (5th Ed.) NCName and XML Namespaces 1.0 QName (Unicode-aware).
const XML_NCNAME_RE =
  /^[A-Za-z_\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\u{10000}-\u{EFFFF}][A-Za-z0-9_.\-\u00B7\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0300-\u036F\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u203F-\u2040\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\u{10000}-\u{EFFFF}]*$/u;
const XML_OPEN_TAG_RE = /^([^ \t\r\n/]+)(?:([ \t\r\n][\s\S]*))?$/;
const XML_CLOSE_TAG_RE = /^\/([^ \t\r\n]+)[ \t\r\n]*$/;
const XML_PI_RE = /^([^ \t\r\n]+)(?:[ \t\r\n]([\s\S]*))?$/;
const XML_TRIM_RE = /^[ \t\r\n]+|[ \t\r\n]+$/g;
const XML_SVG_START_RE = /^<svg(?=[ \t\r\n/>])/;

function isXmlQName(name: string): boolean {
  const colon = name.indexOf(":");
  if (colon < 0) return XML_NCNAME_RE.test(name);
  if (name.indexOf(":", colon + 1) >= 0) return false;
  return XML_NCNAME_RE.test(name.slice(0, colon)) && XML_NCNAME_RE.test(name.slice(colon + 1));
}

function isLegalXmlChar(codePoint: number): boolean {
  return (
    codePoint === 0x9 ||
    codePoint === 0xa ||
    codePoint === 0xd ||
    (codePoint >= 0x20 && codePoint <= 0xd7ff) ||
    (codePoint >= 0xe000 && codePoint <= 0xfffd) ||
    (codePoint >= 0x10000 && codePoint <= 0x10ffff)
  );
}

function validateAndDecodeXmlText(text: string, isAttr = false): string {
  if (XML_ILLEGAL_CHAR_RE.test(text)) {
    throw new TypeError("Illegal XML character in SVG");
  }
  const normalizeLiteral = (segment: string) => (isAttr ? segment.replace(/\r\n|\r|\n|\t/g, " ") : segment);
  let out = "";
  let pos = 0;
  let idx = text.indexOf("&");
  while (idx >= 0) {
    out += normalizeLiteral(text.slice(pos, idx));
    const semi = text.indexOf(";", idx + 1);
    if (semi < 0) throw new TypeError("Unescaped '&' in SVG");
    const ref = text.slice(idx + 1, semi);
    if (ref === "amp") out += "&";
    else if (ref === "lt") out += "<";
    else if (ref === "gt") out += ">";
    else if (ref === "quot") out += '"';
    else if (ref === "apos") out += "'";
    else if (/^#[0-9]+$/.test(ref)) {
      const cp = Number.parseInt(ref.slice(1), 10);
      if (!isLegalXmlChar(cp)) throw new TypeError(`Illegal XML character reference &${ref};`);
      out += String.fromCodePoint(cp);
    } else if (/^#x[0-9A-Fa-f]+$/.test(ref)) {
      const cp = Number.parseInt(ref.slice(2), 16);
      if (!isLegalXmlChar(cp)) throw new TypeError(`Illegal XML character reference &${ref};`);
      out += String.fromCodePoint(cp);
    } else {
      throw new TypeError(`Invalid XML entity reference &${ref};`);
    }
    pos = semi + 1;
    idx = text.indexOf("&", pos);
  }
  return out + normalizeLiteral(text.slice(pos));
}

const INVALID_NS_URI_RE = /[\x00-\x20\x7F-\x9F<>"{}|\\^`]/;

function parseTagAttributes(attrSource: string): Array<{ name: string; value: string }> {
  let i = 0;
  const attrs: Array<{ name: string; value: string }> = [];
  const seen = new Set<string>();
  const len = attrSource.length;
  while (i < len) {
    while (i < len && XML_WS_CHAR_RE.test(attrSource[i])) i += 1;
    if (i >= len) break;
    const nameStart = i;
    while (i < len && !XML_WS_CHAR_RE.test(attrSource[i]) && attrSource[i] !== "=") i += 1;
    const attrName = attrSource.slice(nameStart, i);
    if (!isXmlQName(attrName)) {
      throw new TypeError("Invalid SVG attribute name");
    }
    if (seen.has(attrName)) throw new TypeError(`Duplicate SVG attribute ${attrName}`);
    seen.add(attrName);
    while (i < len && XML_WS_CHAR_RE.test(attrSource[i])) i += 1;
    if (i >= len || attrSource[i] !== "=") throw new TypeError(`Expected '=' after SVG attribute ${attrName}`);
    i += 1;
    while (i < len && XML_WS_CHAR_RE.test(attrSource[i])) i += 1;
    if (i >= len || (attrSource[i] !== '"' && attrSource[i] !== "'")) {
      throw new TypeError(`SVG attribute ${attrName} must be quoted`);
    }
    const quote = attrSource[i];
    i += 1;
    const valStart = i;
    while (i < len && attrSource[i] !== quote) {
      if (attrSource[i] === "<") throw new TypeError(`Invalid '<' inside SVG attribute ${attrName}`);
      i += 1;
    }
    if (i >= len) throw new TypeError(`Unclosed quote in SVG attribute ${attrName}`);
    const decodedValue = validateAndDecodeXmlText(attrSource.slice(valStart, i), true);
    i += 1;
    if (i < len && !XML_WS_CHAR_RE.test(attrSource[i])) {
      throw new TypeError(`Missing whitespace after SVG attribute ${attrName}`);
    }
    attrs.push({ name: attrName, value: decodedValue });
  }
  return attrs;
}

interface NamespaceScope {
  def: string;
  prefixes: Map<string, string>;
}

function validateSvgMarkup(svg: string): ParsedSvg {
  const trimmed = svg.replace(XML_TRIM_RE, "");
  if (!XML_SVG_START_RE.test(trimmed) || !/<\/svg>$/.test(trimmed)) {
    throw new TypeError("Expected a complete SVG document");
  }
  const stack: Array<{ tagName: string; scope: NamespaceScope }> = [];
  const rootParentScope: NamespaceScope = { def: "", prefixes: new Map([["xml", XML_NS]]) };
  let i = 0;
  let rootClosed = false;
  let rootHasXmlns = false;
  let sawRoot = false;
  while (i < trimmed.length) {
    const lt = trimmed.indexOf("<", i);
    if (lt < 0) {
      const tail = trimmed.slice(i);
      if (rootClosed && tail.replace(XML_TRIM_RE, "")) throw new TypeError("Unexpected trailing content after </svg>");
      validateAndDecodeXmlText(tail);
      break;
    }
    const textBetween = trimmed.slice(i, lt);
    if (rootClosed && textBetween.replace(XML_TRIM_RE, "")) {
      throw new TypeError("Unexpected trailing content after </svg>");
    }
    if (textBetween.includes("]]>")) throw new TypeError("Unexpected ']]>' in SVG text");
    validateAndDecodeXmlText(textBetween);
    if (trimmed.startsWith("<!--", lt)) {
      const end = trimmed.indexOf("-->", lt + 4);
      if (end < 0) throw new TypeError("Unclosed SVG comment");
      const commentBody = trimmed.slice(lt + 4, end);
      if (commentBody.includes("--") || commentBody.endsWith("-") || XML_ILLEGAL_CHAR_RE.test(commentBody)) {
        throw new TypeError("Invalid SVG comment");
      }
      i = end + 3;
      continue;
    }
    if (trimmed.startsWith("<![CDATA[", lt)) {
      if (stack.length === 0) throw new TypeError("CDATA section outside root SVG element");
      const end = trimmed.indexOf("]]>", lt + 9);
      if (end < 0) throw new TypeError("Unclosed SVG CDATA section");
      if (XML_ILLEGAL_CHAR_RE.test(trimmed.slice(lt + 9, end))) {
        throw new TypeError("Illegal XML character in CDATA");
      }
      i = end + 3;
      continue;
    }
    if (trimmed.startsWith("<?", lt)) {
      const end = trimmed.indexOf("?>", lt + 2);
      if (end < 0) throw new TypeError("Unclosed SVG processing instruction");
      const piBody = trimmed.slice(lt + 2, end);
      if (XML_ILLEGAL_CHAR_RE.test(piBody)) {
        throw new TypeError("Illegal XML character in processing instruction");
      }
      const piMatch = XML_PI_RE.exec(piBody);
      if (!piMatch || !XML_NCNAME_RE.test(piMatch[1]) || /^xml$/i.test(piMatch[1])) {
        throw new TypeError("Invalid SVG processing instruction target");
      }
      i = end + 2;
      continue;
    }
    if (trimmed.startsWith("<!", lt)) {
      throw new TypeError("Unsupported XML declaration in SVG");
    }
    let quote: string | null = null;
    let gt = -1;
    for (let j = lt + 1; j < trimmed.length; j += 1) {
      const ch = trimmed[j];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === ">") {
        gt = j;
        break;
      }
    }
    if (gt < 0 || quote) throw new TypeError("Malformed SVG tag");
    const raw = trimmed.slice(lt + 1, gt);
    if (!raw || XML_WS_CHAR_RE.test(raw[0])) throw new TypeError("Invalid whitespace at start of SVG tag");
    if (raw.startsWith("/")) {
      // XML 1.0 ETag: '</' QName S? '>' — strict XML whitespace only, none between '/' and Name.
      const closeMatch = XML_CLOSE_TAG_RE.exec(raw);
      if (!closeMatch || !isXmlQName(closeMatch[1])) throw new TypeError("Invalid SVG closing tag");
      const closeName = closeMatch[1];
      const open = stack.pop();
      if (!open || open.tagName !== closeName) {
        throw new TypeError(`Mismatched SVG closing tag </${closeName}>`);
      }
      if (stack.length === 0) rootClosed = true;
    } else {
      if (rootClosed) throw new TypeError("Multiple root elements in SVG");
      // XML 1.0 EmptyElemTag ends strictly with '/>' (no whitespace between '/' and '>').
      const selfClosing = raw.endsWith("/");
      const body = selfClosing ? raw.slice(0, -1) : raw;
      const nameMatch = XML_OPEN_TAG_RE.exec(body);
      if (!nameMatch || !isXmlQName(nameMatch[1])) throw new TypeError("Invalid SVG opening tag");
      const tagName = nameMatch[1];
      const attrs = parseTagAttributes(nameMatch[2] ?? "");
      const parentScope = stack.length > 0 ? stack[stack.length - 1].scope : rootParentScope;
      const scope: NamespaceScope = { def: parentScope.def, prefixes: new Map(parentScope.prefixes) };
      let hasDefaultXmlns = false;
      for (const { name, value } of attrs) {
        if (name === "xmlns") {
          if (value && INVALID_NS_URI_RE.test(value)) {
            throw new TypeError("Invalid SVG namespace URI reference");
          }
          if (value === XML_NS || value === XMLNS_NS) {
            throw new TypeError("Reserved XML namespace URI in xmlns");
          }
          scope.def = value;
          hasDefaultXmlns = true;
        } else if (name.startsWith("xmlns:")) {
          const prefix = name.slice(6);
          if (prefix === "xmlns") throw new TypeError("Cannot bind reserved prefix xmlns");
          if (!value) throw new TypeError(`Empty namespace URI for prefix ${prefix}`);
          if (INVALID_NS_URI_RE.test(value)) {
            throw new TypeError(`Invalid SVG namespace URI reference for prefix ${prefix}`);
          }
          if (prefix === "xml" && value !== XML_NS) {
            throw new TypeError("Prefix xml must bind to the XML namespace");
          }
          if (prefix !== "xml" && (value === XML_NS || value === XMLNS_NS)) {
            throw new TypeError(`Cannot bind prefix ${prefix} to a reserved XML namespace`);
          }
          scope.prefixes.set(prefix, value);
        }
      }
      const seenExpanded = new Set<string>();
      for (const { name } of attrs) {
        if (name === "xmlns" || name.startsWith("xmlns:")) continue;
        const colon = name.indexOf(":");
        if (colon >= 0) {
          const prefix = name.slice(0, colon);
          const local = name.slice(colon + 1);
          const uri = scope.prefixes.get(prefix);
          if (!uri) throw new TypeError(`Undeclared SVG namespace prefix ${prefix}`);
          const expanded = `${uri}\0${local}`;
          if (seenExpanded.has(expanded)) throw new TypeError(`Duplicate expanded SVG attribute ${name}`);
          seenExpanded.add(expanded);
        }
      }
      const tagColon = tagName.indexOf(":");
      if (tagColon >= 0) {
        const prefix = tagName.slice(0, tagColon);
        if (prefix === "xmlns" || !scope.prefixes.has(prefix)) {
          throw new TypeError(`Undeclared SVG namespace prefix ${prefix}`);
        }
      }
      if (!sawRoot) {
        if (tagName !== "svg") throw new TypeError("SVG root element must be <svg>");
        if (hasDefaultXmlns && scope.def !== SVG_NS) {
          throw new TypeError("SVG root element must use the http://www.w3.org/2000/svg namespace");
        }
        if (!hasDefaultXmlns) scope.def = SVG_NS;
        sawRoot = true;
        rootHasXmlns = hasDefaultXmlns;
      }
      if (!selfClosing) stack.push({ tagName, scope });
      else if (stack.length === 0) rootClosed = true;
    }
    i = gt + 1;
  }
  if (!sawRoot || stack.length !== 0 || !rootClosed) {
    throw new TypeError("Unclosed SVG element");
  }
  return { trimmed, rootHasXmlns };
}

function normalizeSvgMarkup(svg: string): string {
  const { trimmed, rootHasXmlns } = validateSvgMarkup(svg);
  if (rootHasXmlns) return trimmed;
  return trimmed.replace(XML_SVG_START_RE, '<svg xmlns="http://www.w3.org/2000/svg"');
}

function toSvgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(normalizeSvgMarkup(svg))}`;
}

export const J3_MARKS_KEY: InjectionKey<Map<string, RegisteredMarkEntry>> = /*#__PURE__*/ Symbol("j3-platform-marks");

let builtInAliwangwang: RegisteredMarkEntry | null = null;
let defaultRegisteredMarks: Map<string, RegisteredMarkEntry> | null = null;
const appContextMarks = /*#__PURE__*/ new WeakMap<object, Map<string, RegisteredMarkEntry>>();

function getBuiltInAliwangwang(): RegisteredMarkEntry {
  if (!builtInAliwangwang) {
    builtInAliwangwang = {
      url: toSvgDataUrl(maskSvg("aliwangwang")),
      color: TOKEN_BRAND_COLOURS.aliwangwang,
    };
  }
  return builtInAliwangwang;
}

function createMarksStore(): Map<string, RegisteredMarkEntry> {
  return shallowReactive(new Map<string, RegisteredMarkEntry>());
}

function getDefaultRegisteredMarks(): Map<string, RegisteredMarkEntry> {
  if (!defaultRegisteredMarks) {
    defaultRegisteredMarks = createMarksStore();
  }
  return defaultRegisteredMarks;
}

function getAppContextStore(appContext: object, create: boolean): Map<string, RegisteredMarkEntry> | null {
  let store = appContextMarks.get(appContext);
  if (!store && create) {
    store = createMarksStore();
    appContextMarks.set(appContext, store);
  }
  return store ?? null;
}

/** Provides an isolated per-app custom-mark store during UI.install(app) so SSR apps never share registrations. */
export function installAppMarksStore(app: App): void {
  const ctx = (app as App & { _context?: object })._context;
  if (!ctx && typeof app.provide !== "function") return;
  const store = ctx ? getAppContextStore(ctx, true)! : createMarksStore();
  if (typeof app.provide === "function") {
    app.provide(J3_MARKS_KEY, store);
  }
}

function isSameInjectionApp(appContext: object): boolean {
  const provides = (appContext as { provides?: Record<PropertyKey, unknown> }).provides;
  if (!provides) return false;
  const probe = Symbol("j3-marks-probe");
  provides[probe] = probe;
  try {
    return inject(probe as InjectionKey<symbol>, null) === probe;
  } finally {
    delete provides[probe];
  }
}

function resolveWriteStore(app?: App): Map<string, RegisteredMarkEntry> {
  if (app) {
    const ctx = (app as App & { _context?: object })._context;
    if (ctx) return getAppContextStore(ctx, true)!;
  }
  if (hasInjectionContext()) {
    const injected = inject(J3_MARKS_KEY, null);
    if (injected) return injected;
    const ctx = getCurrentInstance()?.appContext;
    if (ctx && isSameInjectionApp(ctx)) return getAppContextStore(ctx, true)!;
    // Inside app.runWithContext without UI.install (including when nested inside another app's setup):
    // never leak into the outer component's app or the shared default store.
    warn("registerMarks: call app.use(UI) before app.runWithContext or pass the app as registerMarks(entries, app).");
    return createMarksStore();
  }
  return getDefaultRegisteredMarks();
}

/**
 * Registers app-supplied platform marks rendered as CSS masks inside J3PlatformMark.
 * Each SVG must be a complete, well-formed `<svg>...</svg>` document; `xmlns` is added on the root `<svg>` when absent.
 * Re-registering `aliwangwang` preserves its canonical outline and brand colour (v1.38 marks.js:9-11).
 * When called inside a Vue app (`app.use(UI)` + `app.runWithContext`, component `setup`, or with `app`), registrations stay isolated to that app.
 */
export function registerMarks(entries: Readonly<Record<string, J3MarkInput>>, app?: App): void {
  const store = resolveWriteStore(app);
  for (const [name, entry] of Object.entries(entries)) {
    const svg = entry?.svg;
    if (typeof svg !== "string") {
      throw new TypeError(`Expected a complete SVG for ${name}`);
    }
    let validated: string;
    try {
      validated = validateSvgMarkup(svg).trimmed;
    } catch {
      throw new TypeError(`Expected a complete SVG for ${name}`);
    }
    const key = name.toLowerCase();
    const mark = key === "aliwangwang" ? maskSvg("aliwangwang") : validated;
    store.set(key, {
      url: toSvgDataUrl(mark),
      color: key === "aliwangwang" ? TOKEN_BRAND_COLOURS.aliwangwang : entry.color || "currentColor",
    });
  }
}

export function getRegisteredMark(
  name: string,
  appStore?: Map<string, RegisteredMarkEntry> | null,
  appContext?: object | null,
  isSsr = false,
): RegisteredMarkEntry | undefined {
  if (!name) return undefined;
  const key = name.toLowerCase();
  if (appStore) {
    const found = appStore.get(key);
    if (found) return found;
    return key === "aliwangwang" ? getBuiltInAliwangwang() : undefined;
  }
  if (appContext) {
    // Always initialise and track the per-app store on first lookup so later registerMarks(entries, app)
    // or sibling setup() registrations update already-mounted marks reactively.
    const ctxStore = getAppContextStore(appContext, true)!;
    const found = ctxStore.get(key);
    if (found) return found;
  }
  if (!isSsr) {
    const found = getDefaultRegisteredMarks().get(key);
    if (found) return found;
  }
  return key === "aliwangwang" ? getBuiltInAliwangwang() : undefined;
}

export function hasBrandMark(name: string): boolean {
  const key = name.toLowerCase();
  if (!key) return false;
  if (Object.hasOwn(brandPaths, key)) return true;
  if (Object.hasOwn(platformPaths, key)) return true;
  const outlines = getReferenceOutlines();
  return Object.hasOwn(outlines, key);
}

export const BRAND_REGISTER_NAMES: readonly string[] = /*#__PURE__*/ Object.keys(brandColours);

/**
 * Resolves a built-in brand mark (`brand-paths.json`, `reference-icons.js`, or `icons-i6.js`) into
 * a deterministic SVG model with caller-scoped IDs (`useId()`) for SSR-safe hydration.
 */
export function resolveBrandSvg(
  name: string,
  size: number,
  brand: boolean,
  idPrefix: string,
): BrandSvgModel | null {
  const key = name.toLowerCase();
  if (!key) return null;

  if (Object.hasOwn(brandPaths, key)) {
    const spec = brandPaths[key];
    const special = !brand && spec.mono ? spec.mono : null;
    const viewBox = (special && spec.monoBox) || spec.box;
    const rawPaths: readonly BrandLayerTuple[] = typeof special === "string"
      ? [[special]]
      : special || spec.layers;
    const gradients: BrandSvgGradient[] = [];
    let plateRect: BrandSvgPlateRect | undefined;
    if (brand && spec.plate) {
      const [, , w, height] = viewBox.split(" ").map(Number);
      plateRect = { x: -8, y: -12, width: w + 16, height: height + 24, fill: "#fff", rx: 8 };
    }
    const hasCutMask = rawPaths.some(([, ink]) => ink === "cut");
    const layers: BrandSvgPath[] = rawPaths.map(([d, ink, transform], index) => {
      let fill = spec.white ? "#ffffff" : "currentColor";
      if (hasCutMask) fill = ink === "cut" ? "#000" : "#fff";
      if (brand || spec.fixedLayers?.includes(index)) {
        if (Array.isArray(ink)) {
          const id = `${idPrefix}${index}`;
          gradients.push({
            id,
            x1: 0,
            y1: 1,
            x2: 1,
            y2: 0,
            stops: ink.map((color, stopIndex) => [stopIndex, color] as const),
          });
          fill = `url(#${id})`;
        } else if (typeof ink === "string") {
          fill = ink;
        }
      }
      return {
        d,
        transform: transform || undefined,
        fill,
        fillRule: "evenodd",
      };
    });
    return {
      viewBox,
      width: size,
      height: size,
      overflow: brand && spec.plate ? "visible" : undefined,
      isBrandClass: Boolean(brand || spec.white),
      stroke: "none",
      plateRect,
      gradients,
      cutMaskId: hasCutMask ? `${idPrefix}cut` : undefined,
      cutMaskPaths: hasCutMask ? layers : [],
      paths: hasCutMask ? [] : layers,
    };
  }

  const outlines = getReferenceOutlines();
  if (Object.hasOwn(outlines, key)) {
    const { path, box, stroke, sub, tile, white } = outlines[key];
    const styleColor = brand && Object.hasOwn(TOKEN_BRAND_COLOURS, key) ? TOKEN_BRAND_COLOURS[key] : undefined;
    const gradientId = brand && key === "1688-app" ? `${idPrefix}app` : undefined;
    const short = Boolean(sub && size < 20);
    const gradients: BrandSvgGradient[] = gradientId
      ? [{ id: gradientId, x1: "0%", y1: "0%", x2: "100%", y2: "100%", stops: [[0, "#ff4b00"], [1, "#ff3a00"]] }]
      : [];
    const paths: BrandSvgPath[] = [{ d: brand && tile ? tile : path }];
    if (brand && white) paths.push({ d: white, fill: "#ffffff" });
    if (sub && !short) paths.push({ d: sub });
    return {
      viewBox: short ? "19 25 110 53" : box,
      width: size,
      height: size,
      isBrandClass: Boolean(brand),
      styleColor,
      fill: stroke ? "none" : gradientId ? `url(#${gradientId})` : "currentColor",
      fillRule: "evenodd",
      stroke: stroke ? "currentColor" : "none",
      strokeWidth: stroke,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      gradients,
      cutMaskPaths: [],
      paths,
    };
  }

  if (Object.hasOwn(platformPaths, key)) {
    const styleColor = brand && Object.hasOwn(TOKEN_BRAND_COLOURS, key) ? TOKEN_BRAND_COLOURS[key] : undefined;
    return {
      viewBox: "0 0 24 24",
      width: size,
      height: size,
      isBrandClass: Boolean(brand && styleColor),
      styleColor,
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.8,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      gradients: [],
      cutMaskPaths: [],
      paths: [{ d: platformPaths[key] }],
    };
  }

  return null;
}

/** Renders a built-in brand mark as a Vue VNode (shared helper for future J3Icon integration). */
export function renderBrandSvg(
  name: string,
  size: number,
  brand: boolean,
  idPrefix: string,
): VNode | null {
  const model = resolveBrandSvg(name, size, brand, idPrefix);
  if (!model) return null;
  const children: VNode[] = [];
  if (model.plateRect) {
    children.push(h("rect", model.plateRect));
  }
  if (model.gradients.length) {
    children.push(
      h(
        "defs",
        model.gradients.map((g) =>
          h(
            "linearGradient",
            { id: g.id, x1: g.x1, y1: g.y1, x2: g.x2, y2: g.y2 },
            g.stops.map(([offset, color]) => h("stop", { offset, "stop-color": color })),
          ),
        ),
      ),
    );
  }
  if (model.cutMaskId) {
    children.push(
      h("defs", [
        h(
          "mask",
          { id: model.cutMaskId },
          model.cutMaskPaths.map((p) => h("path", { d: p.d, transform: p.transform, fill: p.fill, "fill-rule": p.fillRule })),
        ),
      ]),
      h("rect", { width: "100%", height: "100%", mask: `url(#${model.cutMaskId})`, fill: "currentColor" }),
    );
  } else {
    for (const p of model.paths) {
      children.push(h("path", { d: p.d, transform: p.transform, fill: p.fill, "fill-rule": p.fillRule }));
    }
  }
  return h(
    "svg",
    {
      width: model.width,
      height: model.height,
      viewBox: model.viewBox,
      overflow: model.overflow,
      "aria-hidden": "true",
      focusable: "false",
      class: model.isBrandClass ? "j3-icon-brand" : undefined,
      style: model.styleColor ? { color: model.styleColor } : undefined,
      fill: model.fill,
      "fill-rule": model.fillRule,
      stroke: model.stroke,
      "stroke-width": model.strokeWidth,
      "stroke-linecap": model.strokeLinecap,
      "stroke-linejoin": model.strokeLinejoin,
    },
    children,
  );
}

/** Registers the shared brand renderer for J3Icon on a specific Vue AppContext (Analyst A40). App-scoped to prevent SSR cross-app leaks with zero import-time side effects. */
export function ensureBrandRenderer(appContext?: object | null): void {
  registerAppBrandRenderer(appContext, renderBrandSvg);
}
