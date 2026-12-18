import type { J3Selectable } from "../config";
import { DEFAULT_J3_CONFIG } from "./provider.ts";
import type { ComponentMetadata } from "./component";

export type J3ButtonVariant = "primary" | "secondary" | "tertiary" | "danger";

export interface J3ButtonProps {
  variant?: J3ButtonVariant;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  selectable?: J3Selectable;
}

export interface J3ButtonSlots {
  default?(): unknown;
}

export interface J3ButtonEvents {
  click: [event: MouseEvent];
}

export const buttonDefaults = {
  variant: "secondary",
  type: "button",
  disabled: false,
  selectable: undefined,
} as const satisfies Partial<J3ButtonProps>;

export const buttonMetadata = {
  props: {
    variant: { required: false, type: '"primary" | "secondary" | "tertiary" | "danger"', default: buttonDefaults.variant },
    type: { required: false, type: '"button" | "submit" | "reset"', default: buttonDefaults.type },
    disabled: { required: false, type: "boolean", default: buttonDefaults.disabled },
    selectable: { required: false, type: 'boolean | "all"', inherits: true, fallback: DEFAULT_J3_CONFIG.selectable },
  },
  slots: { default: { props: [] } },
  events: { click: { payload: ["event: MouseEvent"] } },
  methods: {},
} satisfies ComponentMetadata<J3ButtonProps, J3ButtonSlots, J3ButtonEvents>;
