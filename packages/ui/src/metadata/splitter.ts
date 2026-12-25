import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Splitter: two panes side by side with a divider the reader drags or moves with the keyboard, from the frozen
// v1.38 kit (layout.js J3Splitter, drag.js useDrag) and the final cascade of its stylesheet.

export interface J3SplitterProps {
  /** The first pane's share of the width, in percent. Use v-model. */
  modelValue?: number;
  /** The smallest share the divider allows, in percent. */
  min?: number;
  /** The largest share the divider allows, in percent. */
  max?: number;
  /** Names the divider for assistive technology. */
  label?: string;
  /** On a phone-width screen (600 px or less), show the panes as one column and hide the divider. */
  stack?: boolean;
  selectable?: J3Selectable;
}

export interface J3SplitterSlots {
  first?(): unknown;
  second?(): unknown;
}

export interface J3SplitterEvents {
  "update:modelValue": [value: number];
}

/** Geometry and words from the frozen v1.38 J3Splitter and its stylesheet; none of these is a colour. */
export const SPLITTER = /* @__PURE__ */ Object.freeze({
  /** Width of the divider's column, in pixels; the first pane gives up half of it. */
  handle: 10,
  /** Lowest height of the divider, in pixels. */
  minHeight: 60,
  /** The grip: three dots this many pixels across, this far apart centre to centre. */
  dot: 4,
  dotGap: 7,
  /** The divider line at rest, and on hover or while dragging, in pixels. */
  line: 1,
  lineActive: 2,
  /** Keyboard focus ring offset, in pixels: 2 px outside the divider (focus ring rule). */
  focusOffset: 2,
  /** Each pane's inset, in pixels (block, inline). */
  paneBlock: 8,
  paneInline: 12,
  /** The gap between stacked panes, in pixels, at or below the stack width. */
  stackGap: 12,
  /** Widest screen, in pixels, that stacks the panes when stack is set. */
  stackWidth: 600,
  /** How far Left and Right move the divider, in percentage points. */
  step: 2,
  /** The divider's name when no label is given. */
  label: "Resize panels",
});

export const splitterDefaults = {
  modelValue: 42,
  min: 15,
  max: 85,
  label: undefined,
  stack: false,
  selectable: undefined,
} as const satisfies Partial<J3SplitterProps>;

/** The share the divider may take: rounded to a whole percent and kept between min and max. */
export const splitterClamp = (value: number, min: number, max: number) => Math.round(Math.max(min, Math.min(max, value)));

/** Where a key moves the divider, or undefined for a key the divider does not use. */
export function splitterKey(key: string, props: Required<Pick<J3SplitterProps, "modelValue" | "min" | "max">>) {
  switch (key) {
    case "Home": return props.min;
    case "End": return props.max;
    case "ArrowLeft": return props.modelValue - SPLITTER.step;
    case "ArrowRight": return props.modelValue + SPLITTER.step;
    default: return undefined;
  }
}

export const splitterMetadata = {
  props: {
    modelValue: { required: false, type: "number", default: splitterDefaults.modelValue },
    min: { required: false, type: "number", default: splitterDefaults.min },
    max: { required: false, type: "number", default: splitterDefaults.max },
    label: { required: false, type: "string" },
    stack: { required: false, type: "boolean", default: splitterDefaults.stack },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { first: { props: [] }, second: { props: [] } },
  events: { "update:modelValue": { payload: ["value: number"] } },
  methods: {},
} satisfies ComponentMetadata<J3SplitterProps, J3SplitterSlots, J3SplitterEvents>;
