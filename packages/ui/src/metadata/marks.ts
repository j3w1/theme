import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3PlatformMark (C5 row 1): platform and brand marks from v1.38 (marks.js, brand-render.js, reference-icons.js, icons-i6.js).

export interface J3PlatformMarkProps {
  /** Platform or brand key resolved from registerMarks() or the built-in brand artwork set. */
  platform?: string;
  /** Alternate registry key used when platform is omitted. */
  name?: string;
  /** Square mark size in pixels (default 16). */
  size?: number;
  /** Renders real brand colours when true (default), or single theme colour currentColor when false (black-and-white marks stay white). */
  brand?: boolean;
  selectable?: J3Selectable;
}

export const platformMarkDefaults = {
  platform: undefined,
  name: undefined,
  size: 16,
  brand: true,
  selectable: undefined,
} as const satisfies Partial<J3PlatformMarkProps>;

export const platformMarkMetadata = {
  props: {
    platform: { required: false, type: "string" },
    name: { required: false, type: "string" },
    size: { required: false, type: "number", default: platformMarkDefaults.size },
    brand: { required: false, type: "boolean", default: platformMarkDefaults.brand },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3PlatformMarkProps, Record<never, never>, Record<never, never>>;

export function platformMarkSize(size: number | undefined): number {
  return typeof size === "number" && Number.isFinite(size) && size > 0 ? size : platformMarkDefaults.size;
}
