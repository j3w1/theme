import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3DialogWidth } from "./dialog";

export interface J3LightboxProps {
  /** Controls visibility (v-model:open). */
  open?: boolean;
  /** Dialog heading (defaults to "Image preview"). */
  title?: string;
  /** Image address: relative path, http(s), blob:, or a PNG, JPEG, WebP, GIF, AVIF or SVG data URL. Anything else is refused. */
  src?: string;
  /** Text alternative, also shown as the caption (falls back to title). */
  alt?: string;
  /** Zero-based position of the image in its set. */
  index?: number;
  /** Size of the set. When it is above 0 the previous and next buttons and the "2 / 3" count appear. */
  total?: number;
  /** Zoom to 200 % of fit when true, back to fit when false (v-model:zoomed). */
  zoomed?: boolean;
  /** Addresses of the neighbouring images, loaded ahead while the lightbox is open. */
  preload?: readonly string[];
  /** Dialog width preset: sm (400 px), md (560 px) or lg (720 px). */
  width?: J3DialogWidth;
  /** Prevents Escape and backdrop presses from closing the lightbox. */
  persistent?: boolean;
  selectable?: J3Selectable;
}

export interface J3LightboxEvents {
  /** Emitted with false when the reader closes the lightbox. */
  "update:open": [open: boolean];
  /** Emitted when the image starts or stops being zoomed in. */
  "update:zoomed": [zoomed: boolean];
  /** Emitted when the reader asks for the previous image. */
  previous: [];
  /** Emitted when the reader asks for the next image. */
  next: [];
}

export interface J3LightboxSlots {
  /** Replaces the image, for example with a video. Zoom does not apply to it. */
  default?(): unknown;
}

export const lightboxDefaults = {
  open: false,
  title: undefined,
  src: undefined,
  alt: undefined,
  index: 0,
  total: 0,
  zoomed: false,
  preload: undefined,
  width: "sm" as J3DialogWidth,
  persistent: false,
  selectable: undefined,
} as const satisfies Partial<J3LightboxProps>;

export const lightboxMetadata = {
  props: {
    open: { required: false, type: "boolean", default: lightboxDefaults.open },
    title: { required: false, type: "string" },
    src: { required: false, type: "string" },
    alt: { required: false, type: "string" },
    index: { required: false, type: "number", default: lightboxDefaults.index },
    total: { required: false, type: "number", default: lightboxDefaults.total },
    zoomed: { required: false, type: "boolean", default: lightboxDefaults.zoomed },
    preload: { required: false, type: "readonly string[]" },
    width: { required: false, type: '"sm" | "md" | "lg"', default: lightboxDefaults.width },
    persistent: { required: false, type: "boolean", default: lightboxDefaults.persistent },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { default: { props: [] } },
  events: {
    "update:open": { payload: ["open: boolean"] },
    "update:zoomed": { payload: ["zoomed: boolean"] },
    previous: { payload: [] },
    next: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3LightboxProps, J3LightboxSlots, J3LightboxEvents>;
