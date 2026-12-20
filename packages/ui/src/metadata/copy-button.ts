import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

export type J3CopyButtonState = "copied" | "error";

export interface J3CopyButtonProps {
  /** Copied as-is when the button stands alone. */
  text?: string;
  /** Show this value in a selectable rail and copy it instead of text. */
  value?: string | number;
  label?: string;
  showLabel?: boolean;
  disabled?: boolean;
  /** Preview a result without writing to the clipboard. */
  state?: J3CopyButtonState;
  selectable?: J3Selectable;
}

export interface J3CopyButtonEvents {
  copy: [value: string];
  error: [error: unknown];
}

export const copyButtonDefaults = {
  label: "Copy",
  showLabel: false,
  disabled: false,
  selectable: undefined,
} as const satisfies Partial<J3CopyButtonProps>;

export const copyButtonMetadata = {
  props: {
    text: { required: false, type: "string" },
    value: { required: false, type: "string | number" },
    label: { required: false, type: "string", default: copyButtonDefaults.label },
    showLabel: { required: false, type: "boolean", default: copyButtonDefaults.showLabel },
    disabled: { required: false, type: "boolean", default: copyButtonDefaults.disabled },
    state: { required: false, type: '"copied" | "error"' },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  events: { copy: { payload: ["value: string"] }, error: { payload: ["error: unknown"] } },
  slots: {},
  methods: {},
} satisfies ComponentMetadata<J3CopyButtonProps, Record<never, never>, J3CopyButtonEvents>;
