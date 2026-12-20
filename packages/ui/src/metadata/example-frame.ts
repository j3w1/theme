import type { J3Selectable } from "../config";
import type { J3CodeTab } from "./code";
import type { ComponentMetadata } from "./component";

export interface J3ExampleFrameProps {
  /** Playground destination for the "Open in Playground" link: a real href/path (e.g. "/theme/playground/?pick=j3button") or a local hash target (with or without leading "#"). */
  playground?: string;
  /** Source string rendered by the default J3Code block when the source slot is omitted. */
  code?: string;
  /** Grammar name forwarded to the default J3Code block (default "vue"). */
  lang?: string;
  /** Optional multi-part source tabs (e.g. Script and Template) forwarded to the default J3Code block. */
  tabs?: readonly J3CodeTab[];
  /** Optional header label forwarded to the default J3Code block. */
  label?: string;
  /** Shows line numbers in the default J3Code block. */
  lineNumbers?: boolean;
  /** Optional 1-based highlighted line numbers forwarded to the default J3Code block. */
  highlights?: readonly number[];
  /** Enables the copy button in the default J3Code block (default true). */
  copyable?: boolean;
  /** Wraps long lines in the default J3Code block instead of scrolling horizontally. */
  wrap?: boolean;
  /** Shows the collapsible source panel initially; updates reactively when changed by the parent. */
  expanded?: boolean;
  /** Controls text selection on the example content (content selectable by default; action bar chrome stays non-selectable). */
  selectable?: J3Selectable;
}

export interface J3ExampleFrameEvents {
  /** Emitted with the next open state whenever the user toggles the source panel. */
  toggle: [shown: boolean];
}

export interface J3ExampleFrameSlots {
  /** Live example content shown above the action bar; falls back to a "Live example" span. */
  default?(): unknown;
  /** Optional custom source panel content replacing the default J3Code block. */
  source?(): unknown;
}

export const exampleFrameDefaults = {
  playground: undefined,
  code: undefined,
  lang: "vue",
  tabs: undefined,
  label: undefined,
  lineNumbers: false,
  highlights: undefined,
  copyable: true,
  wrap: false,
  expanded: false,
  selectable: undefined,
} as const satisfies Partial<J3ExampleFrameProps>;

/** Resolves a safe playground href: preserves real paths/URLs (/, ./, ../, http(s)://) and normalises bare slugs to #slug. */
export function resolvePlaygroundHref(raw: string | undefined): string {
  const value = raw?.trim();
  if (!value) return "";
  if (value.startsWith("#")) {
    return value.length > 1 ? value : "";
  }
  if (value.startsWith("/") || value.startsWith("./") || value.startsWith("../") || /^https?:\/\//i.test(value)) {
    return value;
  }
  if (/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(value)) {
    return "";
  }
  return `#${value}`;
}

export const exampleFrameMetadata = {
  props: {
    playground: { required: false, type: "string" },
    code: { required: false, type: "string" },
    lang: { required: false, type: "string", default: exampleFrameDefaults.lang },
    tabs: { required: false, type: "readonly J3CodeTab[]" },
    label: { required: false, type: "string" },
    lineNumbers: { required: false, type: "boolean", default: exampleFrameDefaults.lineNumbers },
    highlights: { required: false, type: "readonly number[]" },
    copyable: { required: false, type: "boolean", default: exampleFrameDefaults.copyable },
    wrap: { required: false, type: "boolean", default: exampleFrameDefaults.wrap },
    expanded: { required: false, type: "boolean", default: exampleFrameDefaults.expanded },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: [] },
    source: { props: [] },
  },
  events: {
    toggle: { payload: ["shown: boolean"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3ExampleFrameProps, J3ExampleFrameSlots, J3ExampleFrameEvents>;
