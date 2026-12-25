import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3DialogEvents, J3DialogMethods, J3DialogWidth } from "./dialog";

export interface J3ConfirmDialogProps {
  /** Controls dialog visibility (v-model:open). The parent closes it once the confirmed action succeeds. */
  open?: boolean;
  /** The question, shown as the heading and used as the dialog's name (defaults to "Confirm"). */
  title?: string;
  /** What happens on confirm, shown in the body when the default slot is empty. */
  message?: string;
  /** Label of the confirm button: a verb that names the action (defaults to "Confirm"). */
  confirm?: string;
  /** Label of the safe action, which comes first and takes the initial focus (defaults to "Cancel"). */
  cancel?: string;
  /** Destructive action: the confirm button is the filled danger button. */
  danger?: boolean;
  /** The confirmed action is running: the dialog cannot be dismissed, cancelled or confirmed again. */
  loading?: boolean;
  /** Dialog width preset: sm (400 px), md (560 px), or lg (720 px). */
  width?: J3DialogWidth;
  /** Prevents Escape and backdrop presses from closing the dialog. */
  persistent?: boolean;
  selectable?: J3Selectable;
}

export interface J3ConfirmDialogSlots {
  default?(): unknown;
}

export interface J3ConfirmDialogEvents extends J3DialogEvents {
  /** The confirm button was pressed. The dialog stays open until the parent closes it. */
  confirm: [];
  /** The safe action was pressed; update:open(false) follows. */
  cancel: [];
}

export type J3ConfirmDialogMethods = J3DialogMethods;

export const confirmDialogDefaults = {
  open: false,
  title: undefined,
  message: undefined,
  confirm: undefined,
  cancel: undefined,
  danger: false,
  loading: false,
  width: "sm" as J3DialogWidth,
  persistent: false,
  selectable: undefined,
} as const satisfies Partial<J3ConfirmDialogProps>;

export const confirmDialogMetadata = {
  props: {
    open: { required: false, type: "boolean", default: confirmDialogDefaults.open },
    title: { required: false, type: "string" },
    message: { required: false, type: "string" },
    confirm: { required: false, type: "string" },
    cancel: { required: false, type: "string" },
    danger: { required: false, type: "boolean", default: confirmDialogDefaults.danger },
    loading: { required: false, type: "boolean", default: confirmDialogDefaults.loading },
    width: { required: false, type: '"sm" | "md" | "lg"', default: confirmDialogDefaults.width },
    persistent: { required: false, type: "boolean", default: confirmDialogDefaults.persistent },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: [] },
  },
  events: {
    "update:open": { payload: ["open: boolean"] },
    confirm: { payload: [] },
    cancel: { payload: [] },
  },
  methods: {
    open: { parameters: [], returns: "void" },
    close: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<J3ConfirmDialogProps, J3ConfirmDialogSlots, J3ConfirmDialogEvents, J3ConfirmDialogMethods>;
