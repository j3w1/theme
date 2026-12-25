import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

export interface J3CodeTab {
  /** Tab label shown in the code block header strip. */
  label: string;
  /** Source text shown and copied when this tab is active. */
  text: string;
  /** Optional grammar override for lazy Shiki highlighting on this tab. */
  lang?: string;
  /** Optional display language override (and fallback grammar when lang is omitted). */
  language?: string;
  /** Optional 1-based highlighted line numbers for this tab. */
  highlights?: readonly number[];
}

export interface J3CodeProps {
  /** Source text displayed and copied (used when no tabs are active or in inline mode). */
  text?: string;
  /** Grammar name for lazy Shiki highlighting; omitted or "text" stays uncoloured. */
  lang?: string;
  /** Display language prefix in the header strip, and fallback grammar when lang is omitted. */
  language?: string;
  /** Header label and accessible name for the code region (default "Example"). */
  label?: string;
  /** Shows a non-selectable 3 ch line-number gutter beside each line. */
  lineNumbers?: boolean;
  /** 1-based line numbers tinted with the v5 selected surface. */
  highlights?: readonly number[];
  /** Multi-file or multi-part tabs rendered in the header strip with roving keyboard navigation. */
  tabs?: readonly J3CodeTab[];
  /** Renders a compact inline copyable code chip instead of a framed code block. */
  inline?: boolean;
  /** Enables copying via the header copy button (block mode) or click/Enter/Space (inline mode). */
  copyable?: boolean;
  /** Wraps long lines instead of scrolling horizontally. */
  wrap?: boolean;
  /** Controls text selection (defaults to content selectable). */
  selectable?: J3Selectable;
}

export interface J3CodeEvents {
  copy: [value: string];
  error: [error: unknown];
}

export interface J3CodeSlots {
  /** Extra header strip content placed between the label and the tabs or actions. */
  default?(): unknown;
}

export const codeDefaults = {
  text: undefined,
  lang: undefined,
  language: undefined,
  label: "Example",
  lineNumbers: false,
  highlights: undefined,
  tabs: undefined,
  inline: false,
  copyable: true,
  wrap: false,
  selectable: undefined,
} as const satisfies Partial<J3CodeProps>;

export const codeMetadata = {
  props: {
    text: { required: false, type: "string" },
    lang: { required: false, type: "string" },
    language: { required: false, type: "string" },
    label: { required: false, type: "string", default: codeDefaults.label },
    lineNumbers: { required: false, type: "boolean", default: codeDefaults.lineNumbers },
    highlights: { required: false, type: "readonly number[]" },
    tabs: { required: false, type: "readonly J3CodeTab[]" },
    inline: { required: false, type: "boolean", default: codeDefaults.inline },
    copyable: { required: false, type: "boolean", default: codeDefaults.copyable },
    wrap: { required: false, type: "boolean", default: codeDefaults.wrap },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: [] },
  },
  events: {
    copy: { payload: ["value: string"] },
    error: { payload: ["error: unknown"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3CodeProps, J3CodeSlots, J3CodeEvents>;
