import type { J3Selectable } from "../config";
import { DEFAULT_J3_CONFIG } from "./provider.ts";
import type { J3ButtonVariant } from "./button";
import type { ComponentMetadata } from "./component";

// J3IconButton: the frozen v1.38 kit's icon-only action (actions.js J3IconButton), a J3Button with no label whose
// label prop becomes its aria-label. v1.38's default "ghost" is J3Button's tertiary level.

export interface J3IconButtonProps {
  /** The accessible name (aria-label). The button shows no text, so it always needs one. */
  label: string;
  /** A J3Icon name: 18 px in a 32 px square, 20 px in 36 px for primary. The icon slot takes priority. */
  icon?: string;
  variant?: J3ButtonVariant;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  /** Busy: the icon is hidden, one 12 px arc turns in its place, and activation is ignored. */
  loading?: boolean;
  selectable?: J3Selectable;
}

export interface J3IconButtonSlots {
  icon?(): unknown;
}

export interface J3IconButtonEvents {
  click: [event: MouseEvent];
}

export interface J3IconButtonMethods {
  focus(): void;
}

export const iconButtonDefaults = {
  icon: undefined,
  variant: "tertiary",
  type: "button",
  disabled: false,
  loading: false,
  selectable: undefined,
} as const satisfies Partial<J3IconButtonProps>;

export const iconButtonMetadata = {
  props: {
    label: { required: true, type: "string" },
    icon: { required: false, type: "string" },
    variant: { required: false, type: '"primary" | "secondary" | "tertiary" | "danger"', default: iconButtonDefaults.variant },
    type: { required: false, type: '"button" | "submit" | "reset"', default: iconButtonDefaults.type },
    disabled: { required: false, type: "boolean", default: iconButtonDefaults.disabled },
    loading: { required: false, type: "boolean", default: iconButtonDefaults.loading },
    selectable: { required: false, type: 'boolean | "all"', inherits: true, fallback: DEFAULT_J3_CONFIG.selectable },
  },
  slots: { icon: { props: [] } },
  events: { click: { payload: ["event: MouseEvent"] } },
  methods: { focus: { parameters: [], returns: "void" } },
} satisfies ComponentMetadata<J3IconButtonProps, J3IconButtonSlots, J3IconButtonEvents, J3IconButtonMethods>;
