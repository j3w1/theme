import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

export interface J3ExampleFrameProps {
  /** Local playground hash target (with or without leading "#") for the "Open in Playground" link. */
  playground?: string;
  /** Vue source string rendered by the default J3Code block when the source slot is omitted. */
  code?: string;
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
  expanded: false,
  selectable: undefined,
} as const satisfies Partial<J3ExampleFrameProps>;

export const exampleFrameMetadata = {
  props: {
    playground: { required: false, type: "string" },
    code: { required: false, type: "string" },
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
