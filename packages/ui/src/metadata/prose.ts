import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Prose: one document style for all reading text (frozen v1.38 prose-i6.js and prose-i6.css).

/** The outer element. A closed list, so the element is always a plain container. */
export type J3ProseElement = "article" | "section" | "div" | "aside" | "main";

export interface J3ProseProps {
  /** Markdown to render with the kit's own safe subset. Left unset, J3Prose renders its default slot. */
  markdown?: string;
  /** Whether standalone inline code chips copy on click, Enter or Space (copy.inline). */
  copyable?: boolean;
  /** Compact (cards): 12 / 18 px body text with 6 px padding, for notes in cards and panels. */
  compact?: boolean;
  /** The outer element. */
  as?: J3ProseElement;
  selectable?: J3Selectable;
}

interface J3ProseSlots {
  default?(): unknown;
}

export const PROSE_ELEMENTS: readonly J3ProseElement[] = /*#__PURE__*/ Object.freeze(["article", "section", "div", "aside", "main"]);

export const proseDefaults = {
  copyable: true,
  compact: false,
  as: "article",
  selectable: undefined,
} as const satisfies Partial<J3ProseProps>;

export const proseMetadata = {
  props: {
    markdown: { required: false, type: "string" },
    copyable: { required: false, type: "boolean", default: proseDefaults.copyable },
    compact: { required: false, type: "boolean", default: proseDefaults.compact },
    as: { required: false, type: '"article" | "section" | "div" | "aside" | "main"', default: proseDefaults.as },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { default: { props: [] } },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3ProseProps, J3ProseSlots, Record<never, never>>;
