import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Button: the frozen v1.38 kit's button (ui.js J3Button), with the levels v1.38's API documents.
export type J3ButtonVariant = "primary" | "secondary" | "tertiary" | "danger";

export interface J3ButtonProps {
  variant?: J3ButtonVariant;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  /** Busy: the label is hidden at the same width, one 12 px arc turns in its place, and activation is ignored. */
  loading?: boolean;
  /** Milliseconds to wait before showing the busy arc on short actions (default 0; set 200 to defer spinner flashes per `feedback.loading-latch`). */
  loadingDelay?: number;
  /** A J3Icon name drawn before the label. The icon slot takes priority. */
  icon?: string;
  selectable?: J3Selectable;
}

export interface J3ButtonSlots {
  default?(): unknown;
  icon?(): unknown;
  /** A registered J3PlatformMark, drawn before the icon. */
  mark?(): unknown;
}

export interface J3ButtonEvents {
  click: [event: MouseEvent];
}

export interface J3ButtonMethods {
  focus(): void;
}

export const buttonDefaults = {
  variant: "secondary",
  type: "button",
  disabled: false,
  loading: false,
  loadingDelay: 0,
  icon: undefined,
  selectable: undefined,
} as const satisfies Partial<J3ButtonProps>;

export const buttonMetadata = {
  props: {
    variant: { required: false, type: '"primary" | "secondary" | "tertiary" | "danger"', default: buttonDefaults.variant },
    type: { required: false, type: '"button" | "submit" | "reset"', default: buttonDefaults.type },
    disabled: { required: false, type: "boolean", default: buttonDefaults.disabled },
    loading: { required: false, type: "boolean", default: buttonDefaults.loading },
    loadingDelay: { required: false, type: "number", default: buttonDefaults.loadingDelay },
    icon: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { default: { props: [] }, icon: { props: [] }, mark: { props: [] } },
  events: { click: { payload: ["event: MouseEvent"] } },
  methods: { focus: { parameters: [], returns: "void" } },
} satisfies ComponentMetadata<J3ButtonProps, J3ButtonSlots, J3ButtonEvents, J3ButtonMethods>;
