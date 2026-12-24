import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import { buttonMetadata, type J3ButtonVariant } from "./button.ts";

export interface J3ButtonGroupProps {
  label?: string;
  selectable?: J3Selectable;
}

export interface J3ToggleButtonProps extends J3ButtonGroupProps {
  modelValue?: boolean;
  icon?: string;
  disabled?: boolean;
  variant?: J3ButtonVariant;
  loading?: boolean;
}

export interface J3ToggleButtonEvents {
  "update:modelValue": [value: boolean];
  click: [event: MouseEvent];
}

interface Slots {
  default?(): unknown;
}

export const groupDefaults = { selectable: undefined } as const;
// Literals, not buttonDefaults.x: a bundler keeps those reads, and the object, in imports that use neither button.
export const toggleDefaults = {
  ...groupDefaults,
  modelValue: false,
  disabled: false,
  loading: false,
} as const satisfies Partial<J3ToggleButtonProps>;

export const buttonGroupMetadata = {
  props: {
    label: { type: "string", required: false },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { default: { props: [] } },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3ButtonGroupProps, Slots, Record<never, never>>;

export const toggleButtonMetadata = () => ({
  props: {
    modelValue: { type: "boolean", required: false, default: toggleDefaults.modelValue },
    ...buttonGroupMetadata.props,
    icon: buttonMetadata.props.icon,
    disabled: buttonMetadata.props.disabled,
    variant: { type: buttonMetadata.props.variant.type, required: false },
    loading: buttonMetadata.props.loading,
  },
  slots: { default: { props: [] } },
  events: {
    "update:modelValue": { payload: ["value: boolean"] },
    click: { payload: ["event: MouseEvent"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3ToggleButtonProps, Slots, J3ToggleButtonEvents>);
