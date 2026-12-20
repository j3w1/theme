import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

export type J3WizardStep = string | number | { label?: string; title?: string; name?: string; [key: string]: unknown };

export interface J3WizardProps {
  steps?: readonly J3WizardStep[];
  /** Zero-based index controlled by the parent. */
  modelValue?: number;
  /** Prevents advancing or finishing. Back remains available. */
  disabled?: boolean;
  /** Holds the current step while the forward action runs. */
  busy?: boolean;
  backLabel?: string;
  nextLabel?: string;
  finishLabel?: string;
  selectable?: J3Selectable;
}

export interface J3WizardSlots {
  default?(scope: { index: number; step: J3WizardStep | undefined }): unknown;
  actions?(): unknown;
}

export interface J3WizardEvents {
  "update:modelValue": [index: number];
  finish: [];
}

export const wizardDefaults = {
  steps: (): J3WizardStep[] => [],
  modelValue: 0,
  disabled: false,
  busy: false,
  backLabel: "Back",
  nextLabel: "Next",
  finishLabel: "Finish",
  selectable: undefined,
} as const;

export const wizardMetadata = {
  props: {
    steps: { required: false, type: "readonly J3WizardStep[]" },
    modelValue: { required: false, type: "number", default: wizardDefaults.modelValue },
    disabled: { required: false, type: "boolean", default: wizardDefaults.disabled },
    busy: { required: false, type: "boolean", default: wizardDefaults.busy },
    backLabel: { required: false, type: "string", default: wizardDefaults.backLabel },
    nextLabel: { required: false, type: "string", default: wizardDefaults.nextLabel },
    finishLabel: { required: false, type: "string", default: wizardDefaults.finishLabel },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: ["scope: { index: number; step: J3WizardStep | undefined }"] },
    actions: { props: [] },
  },
  events: { "update:modelValue": { payload: ["index: number"] }, finish: { payload: [] } },
  methods: {},
} satisfies ComponentMetadata<J3WizardProps, J3WizardSlots, J3WizardEvents>;
