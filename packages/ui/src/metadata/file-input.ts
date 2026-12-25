import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

/** A native file, optionally decorated by the uploader with its transfer state. */
export type J3FileInputFile = File & { progress?: number; done?: boolean; error?: string };

export interface J3FileInputProps {
  modelValue?: J3FileInputFile[];
  label?: string;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  error?: string;
  accept?: string;
  maxBytes?: number;
  maxFiles?: number;
  hint?: string;
  dragging?: boolean;
  multiple?: boolean;
  progress?: readonly number[];
  compact?: boolean;
  selectable?: J3Selectable;
}

export interface J3FileInputEvents {
  "update:modelValue": [files: J3FileInputFile[]];
  reject: [file: File];
  remove: [file: J3FileInputFile];
}

export const fileInputDefaults = {
  disabled: false, readonly: false, required: false, dragging: false, multiple: false, compact: false,
  selectable: undefined,
} as const satisfies Partial<J3FileInputProps>;

export const fileInputMetadata = {
  props: {
    modelValue: { required: false, type: "J3FileInputFile[]" },
    label: { required: false, type: "string" },
    disabled: { required: false, type: "boolean", default: fileInputDefaults.disabled },
    readonly: { required: false, type: "boolean", default: fileInputDefaults.readonly },
    required: { required: false, type: "boolean", default: fileInputDefaults.required },
    error: { required: false, type: "string" },
    accept: { required: false, type: "string" },
    maxBytes: { required: false, type: "number" },
    maxFiles: { required: false, type: "number" },
    hint: { required: false, type: "string" },
    dragging: { required: false, type: "boolean", default: fileInputDefaults.dragging },
    multiple: { required: false, type: "boolean", default: fileInputDefaults.multiple },
    progress: { required: false, type: "readonly number[]" },
    compact: { required: false, type: "boolean", default: fileInputDefaults.compact },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:modelValue": { payload: ["files: J3FileInputFile[]"] },
    reject: { payload: ["file: File"] },
    remove: { payload: ["file: J3FileInputFile"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3FileInputProps, Record<never, never>, J3FileInputEvents>;
