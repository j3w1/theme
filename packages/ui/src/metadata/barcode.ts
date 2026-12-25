import type { J3Selectable } from "../config";
import type {
  J3BarcodeLabelKind,
  J3BarcodeLanguage,
  J3BarcodeLogoSource,
  J3BarcodeRenderResult,
  J3BarcodeSymbology,
} from "../primitives/barcode";
import type { ComponentMetadata } from "./component";

// J3BarcodeLabel: print-resolution product barcode and A6 carton shipping mark from v1.38 barcode.js.

export interface J3BarcodeLabelProps {
  /** Label layout: "barcode" (40 × 20 mm product sticker) or "mark" (148.5 × 105 mm A6 carton mark). */
  kind?: J3BarcodeLabelKind;
  /** ASCII CODE128 text drawn as bars and inside the black code band. */
  code?: string;
  /** Optional RegExp or anchored pattern string restricting code format. */
  pattern?: string | RegExp;
  /** Short Spanish product name (up to 80 characters, uppercased on the barcode sticker). */
  name?: string;
  /** Short Chinese category (up to 30 characters, required for carton mark). */
  category?: string;
  /** Website line shown at top-left of the barcode sticker (up to 35 characters). */
  website?: string;
  /** Destination line shown at top-right of the barcode sticker (up to 25 characters). */
  destination?: string;
  /** Barcode symbology; only "CODE128" is supported. */
  symbology?: J3BarcodeSymbology;
  /** Override print width in millimetres (default 40 mm barcode, 148.5 mm mark). */
  widthMm?: number;
  /** Override print height in millimetres (default 20 mm barcode, 105 mm mark). */
  heightMm?: number;
  /** Scale factor applied to label typography (default 1). */
  textScale?: number;
  /** Caption language for carton mark fields ("zh", "es", or "en"). */
  language?: J3BarcodeLanguage;
  /** Print resolution in dots per inch, between 1 and 1,200 (default 300). */
  dpi?: number;
  /** Local logo artwork as a data:image/... URL, an image Blob/File, or an ImageBitmap. Never fetches URLs. */
  logo?: J3BarcodeLogoSource;
  /** Accessible name for the label canvas or fallback image. */
  label?: string;
  /** On-screen CSS display width in pixels (default 236 barcode, 420 mark); canvas keeps print resolution. */
  displayWidth?: number;
  selectable?: J3Selectable;
  /** Earlier print-image API: renders a supplied image directly on the white print surface instead of drawing a canvas. */
  src?: string;
}

export interface J3BarcodeLabelEvents {
  error: [message: string];
  render: [result: J3BarcodeRenderResult];
}

export interface J3BarcodeLabelMethods {
  render(): Promise<void>;
  toBlob(): Promise<Blob | null>;
  toSVG(): string;
}

export const barcodeDefaults = {
  kind: "barcode",
  code: "NP00012345",
  pattern: undefined,
  name: undefined,
  category: undefined,
  website: "northpier.example",
  destination: "LIM, PE",
  symbology: "CODE128",
  widthMm: undefined,
  heightMm: undefined,
  textScale: 1,
  language: "zh",
  dpi: 300,
  logo: undefined,
  label: undefined,
  displayWidth: undefined,
  selectable: undefined,
  src: undefined,
} as const satisfies Partial<J3BarcodeLabelProps>;

export const barcodeMetadata = {
  props: {
    kind: { required: false, type: '"barcode" | "mark"', default: barcodeDefaults.kind },
    code: { required: false, type: "string", default: barcodeDefaults.code },
    pattern: { required: false, type: "string | RegExp" },
    name: { required: false, type: "string" },
    category: { required: false, type: "string" },
    website: { required: false, type: "string", default: barcodeDefaults.website },
    destination: { required: false, type: "string", default: barcodeDefaults.destination },
    symbology: { required: false, type: '"CODE128"', default: barcodeDefaults.symbology },
    widthMm: { required: false, type: "number" },
    heightMm: { required: false, type: "number" },
    textScale: { required: false, type: "number", default: barcodeDefaults.textScale },
    language: { required: false, type: '"zh" | "es" | "en"', default: barcodeDefaults.language },
    dpi: { required: false, type: "number", default: barcodeDefaults.dpi },
    logo: { required: false, type: "string | Blob | ImageBitmap" },
    label: { required: false, type: "string" },
    displayWidth: { required: false, type: "number" },
    selectable: { required: false, type: 'boolean | "all"' },
    src: { required: false, type: "string" },
  },
  slots: {},
  events: {
    error: { payload: ["message: string"] },
    render: { payload: ["result: J3BarcodeRenderResult"] },
  },
  methods: {
    render: { parameters: [], returns: "Promise<void>" },
    toBlob: { parameters: [], returns: "Promise<Blob | null>" },
    toSVG: { parameters: [], returns: "string" },
  },
} satisfies ComponentMetadata<
  J3BarcodeLabelProps,
  Record<never, never>,
  J3BarcodeLabelEvents,
  J3BarcodeLabelMethods
>;
