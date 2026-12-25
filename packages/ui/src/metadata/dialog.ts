import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

/** Width presets for J3Dialog (sm = 400 px, md = 560 px, lg = 720 px; v1.38 Dialog.vue). */
export type J3DialogWidth = "sm" | "md" | "lg";

export interface J3DialogProps {
  /** Controls dialog visibility (v-model:open). */
  open?: boolean;
  /** Heading text shown in the header and referenced by aria-labelledby. */
  title?: string;
  /** Accessible name for the dialog when title is omitted (applied as aria-label; falls back to "Dialog"). */
  label?: string;
  /** Dialog width preset: sm (400 px), md (560 px), or lg (720 px). */
  width?: J3DialogWidth;
  /** Prevents Escape, backdrop presses, and drawer swipes from closing the dialog. */
  persistent?: boolean;
  /** Marks the dialog as busy (submitting): prevents dismissal while an async action runs. */
  busy?: boolean;
  /** Uses the full visible viewport on coarse-pointer phones, including for non-form content. */
  fullscreenMobile?: boolean;
  selectable?: J3Selectable;
}

export interface J3DialogSlots {
  default?(): unknown;
  "header-actions"?(scope: { close: () => void }): unknown;
  footer?(scope: { close: () => void }): unknown;
}

export interface J3DialogEvents {
  "update:open": [open: boolean];
}

export interface J3DialogMethods {
  /** Requests opening by emitting update:open(true) to the parent-owned model (v-model:open). */
  open(): void;
  /** Requests closing by emitting update:open(false) to the parent-owned model (v-model:open). */
  close(): void;
}

export const dialogDefaults = {
  open: false,
  title: undefined,
  label: undefined,
  width: "sm" as J3DialogWidth,
  persistent: false,
  busy: false,
  fullscreenMobile: false,
  selectable: undefined,
} as const satisfies Partial<J3DialogProps>;

export const dialogMetadata = {
  props: {
    open: { required: false, type: "boolean", default: dialogDefaults.open },
    title: { required: false, type: "string" },
    label: { required: false, type: "string" },
    width: { required: false, type: '"sm" | "md" | "lg"', default: dialogDefaults.width },
    persistent: { required: false, type: "boolean", default: dialogDefaults.persistent },
    busy: { required: false, type: "boolean", default: dialogDefaults.busy },
    fullscreenMobile: { required: false, type: "boolean", default: dialogDefaults.fullscreenMobile },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: [] },
    "header-actions": { props: ["scope: { close: () => void }"] },
    footer: { props: ["scope: { close: () => void }"] },
  },
  events: {
    "update:open": { payload: ["open: boolean"] },
  },
  methods: {
    open: { parameters: [], returns: "void" },
    close: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<J3DialogProps, J3DialogSlots, J3DialogEvents, J3DialogMethods>;
