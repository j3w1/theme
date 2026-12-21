import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

export interface J3DocsLayoutProps {
  /** Expands the reading area to wide-example mode. */
  wide?: boolean;
  /** Controls text selection on the layout content and descendants. */
  selectable?: J3Selectable;
}

export interface J3DocsLayoutSlots {
  /** Left navigation rail content; defaults to "Contents". */
  navigation?(): unknown;
  /** Main article content; defaults to a J3Prose "Guide content" block. */
  default?(): unknown;
  /** Right outline rail content; defaults to "On this page". */
  outline?(): unknown;
}

export const docsLayoutDefaults = {
  wide: false,
  selectable: undefined,
} as const satisfies Partial<J3DocsLayoutProps>;

export const docsLayoutMetadata = {
  props: {
    wide: { required: false, type: "boolean", default: docsLayoutDefaults.wide },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    navigation: { props: [] },
    default: { props: [] },
    outline: { props: [] },
  },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3DocsLayoutProps, J3DocsLayoutSlots, Record<string, never>>;

export interface J3DocsOutlineItem {
  /** Section anchor identifier (without leading "#"). */
  id: string;
  /** Visible heading text; falls back to label or id. */
  text?: string;
  /** Alias for text when supplied by callers using label/id items. */
  label?: string;
}

export interface J3DocsOutlineMarker {
  /** Vertical offset in pixels from the top of the outline list. */
  top: number;
  /** Indicator height in pixels. */
  height: number;
}

export interface J3DocsOutlineProps {
  /** Ordered list of article sections to link in the outline. */
  items?: readonly J3DocsOutlineItem[];
  /** Currently active section id (sets data-active="true" and aria-current="location"). */
  active?: string;
  /** Optional active-section marker geometry ({ top, height } in px). */
  marker?: J3DocsOutlineMarker;
  /** Optional prefix prepended to each item's anchor id. */
  prefix?: string;
  /** Controls text selection on the outline and descendants. */
  selectable?: J3Selectable;
}

export interface J3DocsOutlineEvents {
  /** Emitted with the target section id when an outline link is activated. */
  navigate: [id: string];
}

export interface J3DocsOutlineSlots {
  /** Extra links or actions rendered below the section list. */
  extra?(): unknown;
}

export const docsOutlineDefaults = {
  items: () => [] as readonly J3DocsOutlineItem[],
  active: undefined,
  marker: undefined,
  prefix: undefined,
  selectable: undefined,
} as const;

export const docsOutlineMetadata = {
  props: {
    items: { required: false, type: "readonly J3DocsOutlineItem[]", default: "[]" },
    active: { required: false, type: "string" },
    marker: { required: false, type: "J3DocsOutlineMarker" },
    prefix: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    extra: { props: [] },
  },
  events: {
    navigate: { payload: ["id: string"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3DocsOutlineProps, J3DocsOutlineSlots, J3DocsOutlineEvents>;

export interface J3PagerLink {
  /** Destination anchor slug or relative/HTTP(S) URL. */
  id?: string;
  /** Explicit destination URL (overrides id when provided). */
  href?: string;
  /** Visible destination page title. */
  label: string;
}

export interface J3PagerProps {
  /** Previous page destination in the reading order. */
  previous?: J3PagerLink;
  /** Next page destination in the reading order. */
  next?: J3PagerLink;
  /** Controls text selection on the pager links. */
  selectable?: J3Selectable;
}

export const pagerDefaults = {
  previous: undefined,
  next: undefined,
  selectable: undefined,
} as const satisfies Partial<J3PagerProps>;

export const pagerMetadata = {
  props: {
    previous: { required: false, type: "J3PagerLink" },
    next: { required: false, type: "J3PagerLink" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3PagerProps, Record<string, never>, Record<string, never>>;

export type J3ApiTableRow = readonly [name: string, typeAndDefault: string, description?: string];

export interface J3ApiTableProps {
  /** Component or interface name used for the table's accessible label. */
  name?: string;
  /** Rows of [name, typeAndDefault, description]. */
  rows?: readonly J3ApiTableRow[];
  /** Renders an interface contract table ("Type" header instead of "Type and default"). */
  contract?: boolean;
  /** Controls text selection on the API table and descriptions. */
  selectable?: J3Selectable;
}

export const apiTableDefaults = {
  name: undefined,
  rows: () => [] as readonly J3ApiTableRow[],
  contract: false,
  selectable: undefined,
} as const;

export const apiTableMetadata = {
  props: {
    name: { required: false, type: "string" },
    rows: { required: false, type: "readonly J3ApiTableRow[]", default: "[]" },
    contract: { required: false, type: "boolean", default: apiTableDefaults.contract },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3ApiTableProps, Record<string, never>, Record<string, never>>;

export interface J3DosAndDontsProps {
  /** Recommended practice text shown under "✓ Do". */
  good?: string;
  /** Counter-example text shown under "× Don’t". */
  bad?: string;
  /** Controls text selection on both guidance cards. */
  selectable?: J3Selectable;
}

export const dosAndDontsDefaults = {
  good: undefined,
  bad: undefined,
  selectable: undefined,
} as const satisfies Partial<J3DosAndDontsProps>;

export const dosAndDontsMetadata = {
  props: {
    good: { required: false, type: "string" },
    bad: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3DosAndDontsProps, Record<string, never>, Record<string, never>>;

export type J3CalloutKind = "note" | "tip" | "warning" | "danger" | "error";

export interface J3CalloutProps {
  /** Visual tone and default glyph/title ("note" | "tip" | "warning" | "danger" | "error"). */
  kind?: J3CalloutKind;
  /** Optional heading overriding the default tone label. */
  title?: string;
  /** Plain body copy used when the default slot is omitted. */
  text?: string;
  /** Controls text selection on the callout and its icon. */
  selectable?: J3Selectable;
}

export interface J3CalloutSlots {
  /** Rich callout body content replacing the text prop. */
  default?(): unknown;
}

export const calloutDefaults = {
  kind: "note" as J3CalloutKind,
  title: undefined,
  text: undefined,
  selectable: undefined,
} as const satisfies Partial<J3CalloutProps>;

export const calloutMetadata = {
  props: {
    kind: { required: false, type: '"note" | "tip" | "warning" | "danger" | "error"', default: calloutDefaults.kind },
    title: { required: false, type: "string" },
    text: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: [] },
  },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3CalloutProps, J3CalloutSlots, Record<string, never>>;

const CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f]/;

/**
 * Resolves a safe docs anchor or relative/HTTP(S) link href.
 * Rejects control chars, protocol-relative network paths (//, \\), and non-HTTP(S) schemes.
 * Bare slugs normalize to "#<slug>" to match v1.38's anchor links.
 */
export function resolveDocsLinkHref(raw: string | undefined): string | undefined {
  if (typeof raw !== "string" || CONTROL_CHARS.test(raw)) return undefined;
  const trimmed = raw.trim();
  if (!trimmed || /^[/\\]{2}/.test(trimmed)) return undefined;
  if (trimmed.startsWith("#")) {
    return trimmed.length > 1 ? trimmed : undefined;
  }
  if (trimmed.startsWith("/") || trimmed.startsWith("./") || trimmed.startsWith("../")) {
    return trimmed;
  }
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === "http:" || parsed.protocol === "https:" ? trimmed : undefined;
    } catch {
      return undefined;
    }
  }
  return `#${trimmed}`;
}
