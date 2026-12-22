import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

export interface J3ImageViewerItem {
  /** Your own identifier; the viewer does not read it. */
  readonly id?: string;
  /** Heading in the toolbar and label in the thumbnail strip. */
  readonly title?: string;
  /** Image address: relative path, http(s), blob:, or a PNG, JPEG, WebP, GIF, AVIF or SVG data URL. Anything else is refused. */
  readonly src?: string;
  /** Text alternative (falls back to title). */
  readonly alt?: string;
  /** Rows of the Image details panel, in order. */
  readonly meta?: Readonly<Record<string, string | number>>;
}

export interface J3ImageViewerProps {
  /** Images to inspect, in order. */
  items?: readonly J3ImageViewerItem[];
  /** Zero-based index of the shown image (v-model). */
  modelValue?: number;
  /** Replaces the viewer with a two-line J3Skeleton. */
  loading?: boolean;
  /** Replaces the viewer with a J3ErrorState that shows this message and a Retry button. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3ImageViewerEvents {
  /** Emitted with the new zero-based index when the reader moves to another image. */
  "update:modelValue": [index: number];
  /** Emitted when the Retry button of the error state is pressed. */
  retry: [];
}

export interface J3ImageViewerSlots {}

export const imageViewerDefaults = {
  items: undefined,
  modelValue: 0,
  loading: false,
  error: undefined,
  selectable: undefined,
} as const satisfies Partial<J3ImageViewerProps>;

export const imageViewerMetadata = {
  props: {
    items: { required: false, type: "readonly J3ImageViewerItem[]" },
    modelValue: { required: false, type: "number", default: imageViewerDefaults.modelValue },
    loading: { required: false, type: "boolean", default: imageViewerDefaults.loading },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:modelValue": { payload: ["index: number"] },
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3ImageViewerProps, J3ImageViewerSlots, J3ImageViewerEvents>;
