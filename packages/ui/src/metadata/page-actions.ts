import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

export interface J3PageActionsProps {
  /** Markdown text copied to the clipboard by the Copy page as Markdown action. */
  text?: string;
  /** Whether the Markdown source view is currently active (syncs with toggle). */
  markdown?: boolean;
  /** Optional destination URL for "Edit on GitHub"; refused and omitted for unsafe schemes. */
  editHref?: string;
  /** Optional playground slug, hash, or safe path for "Open in Playground". */
  playground?: string;
  /** Controls text selection (chrome defaults to off). */
  selectable?: J3Selectable;
}

export interface J3PageActionsEvents {
  /** Emitted with the next boolean state whenever the reader toggles Markdown view. */
  toggle: [markdown: boolean];
  /** Forwarded when the Copy page as Markdown button copies the page text. */
  copy: [text: string];
}

export interface J3PageActionsSlots {}

export const pageActionsDefaults = {
  text: undefined,
  markdown: false,
  editHref: undefined,
  playground: undefined,
  selectable: undefined,
} as const satisfies Partial<J3PageActionsProps>;

export const pageActionsMetadata = {
  props: {
    text: { required: false, type: "string" },
    markdown: { required: false, type: "boolean", default: pageActionsDefaults.markdown },
    editHref: { required: false, type: "string" },
    playground: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    toggle: { payload: ["markdown: boolean"] },
    copy: { payload: ["text: string"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3PageActionsProps, J3PageActionsSlots, J3PageActionsEvents>;
