import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

export const DEFAULT_COLOR_SWATCHES = [
  "#f73f35",
  "#ffa2a7",
  "#82d9a0",
  "#82b4ff",
  "#e5c07b",
  "#000000",
] as const;

export const DEFAULT_COLOR_NAMES: Readonly<Record<string, string>> = {
  "#ffa2a7": "Rose",
  "#f73f35": "Red",
  "#82d9a0": "Green",
  "#82b4ff": "Blue",
  "#e5c07b": "Gold",
  "#000000": "Black",
  "#f4eeee": "White",
  "#e99499": "Text",
  "#d9a6ff": "Violet",
};

export const INVALID_HEX_MESSAGE = "Enter #rrggbb or #rrggbbaa.";

export interface J3ColorFieldProps {
  /** Selected hex colour (#rrggbb or #rrggbbaa), for v-model. Invalid text stays in the input while the model keeps the last valid colour. */
  modelValue?: string;
  /** Visible label above the field (defaults to "Colour" when standalone; suppressed inside a J3Field, which draws its own label). */
  label?: string;
  /** Placeholder shown when the hex input is empty (defaults to "#rrggbb"). */
  placeholder?: string;
  /** Skipped by Tab and dimmed to 38 %. An enclosing J3Field or J3Fieldset can disable it too. */
  disabled?: boolean;
  /** Keeps the hex input focusable and copyable while blocking edits, swatches and the picker popover. */
  readonly?: boolean;
  /** Marks the control required for assistive technology; an enclosing J3Field's required does the same. */
  required?: boolean;
  /** Custom error shown under the field when the typed hex is valid; invalid hex syntax shows its own alert. */
  error?: string;
  /** Solid swatch palette shown in the radiogroup under the field. Invalid hex entries are ignored. */
  colors?: readonly string[];
  /** Keep the alpha byte (#rrggbbaa) even at 100 % opacity when adjusting in the colour picker. */
  opacity?: boolean;
  /** Hide the hex input and colour picker popover, rendering only the named swatch radiogroup. */
  swatchesOnly?: boolean;
  /** Map of hex strings to accessible colour names used for swatch labels and tooltips. */
  names?: Readonly<Record<string, string>>;
  selectable?: J3Selectable;
}

export interface J3ColorFieldEvents {
  "update:modelValue": [value: string | undefined];
}

export interface J3ColorFieldMethods {
  focus(): void;
}

export const colorFieldDefaults = {
  modelValue: undefined,
  label: undefined,
  placeholder: undefined,
  disabled: false,
  readonly: false,
  required: false,
  error: undefined,
  colors: undefined,
  opacity: false,
  swatchesOnly: false,
  names: undefined,
  selectable: undefined,
} as const satisfies Partial<J3ColorFieldProps>;

export const colorFieldMetadata = {
  props: {
    modelValue: { required: false, type: "string" },
    label: { required: false, type: "string" },
    placeholder: { required: false, type: "string" },
    disabled: { required: false, type: "boolean", default: colorFieldDefaults.disabled },
    readonly: { required: false, type: "boolean", default: colorFieldDefaults.readonly },
    required: { required: false, type: "boolean", default: colorFieldDefaults.required },
    error: { required: false, type: "string" },
    colors: { required: false, type: "readonly string[]" },
    opacity: { required: false, type: "boolean", default: colorFieldDefaults.opacity },
    swatchesOnly: { required: false, type: "boolean", default: colorFieldDefaults.swatchesOnly },
    names: { required: false, type: "Readonly<Record<string, string>>" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:modelValue": { payload: ["value: string | undefined"] },
  },
  methods: {
    focus: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<J3ColorFieldProps, Record<never, never>, J3ColorFieldEvents, J3ColorFieldMethods>;

const HEX_COLOR_RE = /^#[\da-f]{6}([\da-f]{2})?$/i;

export function isValidHexColor(value: string): boolean {
  return HEX_COLOR_RE.test(value);
}

function rgbUnit(hex: string): [number, number, number] {
  return [
    Number.parseInt(hex.slice(1, 3), 16) / 255,
    Number.parseInt(hex.slice(3, 5), 16) / 255,
    Number.parseInt(hex.slice(5, 7), 16) / 255,
  ];
}

function byteToHex(unit: number): string {
  return Math.round(Math.max(0, Math.min(1, unit)) * 255)
    .toString(16)
    .padStart(2, "0");
}

/** Relative luminance composited over true black, matching v1.38's dark-ring (< 0.1) and check-contrast (> 0.179) thresholds. */
export function relativeLuminance(hex: string): number {
  if (!isValidHexColor(hex)) return 0;
  const alpha = hex.length === 9 ? Number.parseInt(hex.slice(7, 9), 16) / 255 : 1;
  const [r, g, b] = rgbUnit(hex);
  const weights = [0.2126, 0.7152, 0.0722] as const;
  return [r, g, b].reduce((sum, channel, idx) => {
    const premul = channel * alpha;
    const linear = premul <= 0.04045 ? premul / 12.92 : ((premul + 0.055) / 1.055) ** 2.4;
    return sum + weights[idx] * linear;
  }, 0);
}

export function resolveSwatchName(hex: string, names?: Readonly<Record<string, string>>): string {
  const lower = hex.toLowerCase();
  const label = names?.[hex] ?? names?.[lower] ?? DEFAULT_COLOR_NAMES[lower] ?? "Colour";
  return `${label} ${hex}`;
}

export interface HsvaColor {
  h: number;
  s: number;
  v: number;
  a: number;
}

export function hexToHsva(hex: string, currentHue = 0): HsvaColor {
  const [r, g, b] = rgbUnit(hex);
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  let h = currentHue;
  if (delta) {
    const sector = max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta;
    h = Math.round((360 + 60 * sector) % 360) % 360;
  }
  const s = max ? delta / max : 0;
  const v = max;
  const a = hex.length === 9 ? Math.round(Number.parseInt(hex.slice(7, 9), 16) / 2.55) : 100;
  return { h, s, v, a };
}

export function alphaPercentToHex(alpha: number): string {
  return byteToHex(Math.max(0, Math.min(100, Math.round(alpha))) / 100);
}

export function hsvaToHex(
  h: number,
  s: number,
  v: number,
  a: number,
  includeAlpha: boolean,
  alphaByte?: string,
): string {
  const sat = Math.max(0, Math.min(1, s));
  const val = Math.max(0, Math.min(1, v));
  const hue = ((h % 360) + 360) % 360;
  const alpha = Math.max(0, Math.min(100, Math.round(a)));
  const c = val * sat;
  const sector = hue / 60;
  const x = c * (1 - Math.abs((sector % 2) - 1));
  const table: readonly [number, number, number][] = [
    [c, x, 0],
    [x, c, 0],
    [0, c, x],
    [0, x, c],
    [x, 0, c],
    [c, 0, x],
  ];
  const [r1, g1, b1] = table[Math.floor(sector) % 6];
  const m = val - c;
  const alphaHex = includeAlpha || alpha !== 100 ? (alphaByte ?? alphaPercentToHex(alpha)) : "";
  return `#${byteToHex(r1 + m)}${byteToHex(g1 + m)}${byteToHex(b1 + m)}${alphaHex}`;
}
