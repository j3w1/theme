import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Thumbnail: the small image preview from the frozen v1.38 kit (messages.js J3Thumbnail).

export type J3ThumbnailFit = "cover" | "contain";
export type J3ThumbnailState = "loading" | "failed";

export interface J3ThumbnailProps {
  /** The image. Without one the box shows the empty text. */
  src?: string;
  /** Names the image: the button reads "Zoom " + alt. */
  alt?: string;
  /** How the image fills the 4:3 box: cover (default) crops, contain shows it whole. */
  fit?: J3ThumbnailFit;
  /** loading shows the busy box; failed shows "Preview unavailable". */
  state?: J3ThumbnailState;
  /** Text shown when there is no src. */
  empty?: string;
  disabled?: boolean;
  selectable?: J3Selectable;
}

export interface J3ThumbnailEvents {
  zoom: [src: string];
  error: [];
}

/** Geometry and words from the frozen v1.38 J3Thumbnail and its stylesheet; none of these is a colour. */
export const THUMBNAIL = /* @__PURE__ */ Object.freeze({
  /** Width of the image box, in pixels: v1.38's final cascade on .j3-thumb (A15, census v5 row 91); max-width 100 %. */
  width: 160,
  /** Aspect ratio of every box, as CSS writes it. */
  ratio: "4 / 3",
  /** Width of the fallback box (empty, failed or loading), in pixels. */
  emptyWidth: 100,
  /** Line height of the fallback text, in pixels at the 16 px default (CSS writes 0.9999998125rem, 1.230769rem * 0.8125 per D-061); its size is v5.type.font-caption. */
  emptyLine: 16,
  /** Keyboard focus ring offset, in pixels: the default 2 px outside the edge (focus ring rule; v1.38 .j3-thumb). */
  focusOffset: 2,
  /** The button's name is this word, a space and the alt text, else the image word. */
  zoom: "Zoom",
  image: "image",
  failed: "Preview unavailable",
  empty: "Name needed",
  /** Stands in for v1.38's J3Skeleton until J3Skeleton is promoted. */
  loading: "Loading preview",
});

export const thumbnailDefaults = {
  src: undefined,
  alt: undefined,
  fit: "cover",
  state: undefined,
  empty: undefined,
  disabled: false,
  selectable: undefined,
} as const satisfies Partial<J3ThumbnailProps>;

/** The accessible name of the zoom button. */
export const thumbnailLabel = (alt?: string) => `${THUMBNAIL.zoom} ${alt || THUMBNAIL.image}`;

export type J3ThumbnailView =
  | { kind: "image"; src: string }
  | { kind: "fallback"; reason: "loading" | "failed" | "empty"; text: string };

/** What the thumbnail shows: v1.38 checks loading, then a failure, then a missing src. */
export function thumbnailView(props: Pick<J3ThumbnailProps, "src" | "state" | "empty">, failed = false): J3ThumbnailView {
  if (props.state === "loading") return { kind: "fallback", reason: "loading", text: THUMBNAIL.loading };
  if (failed || props.state === "failed") return { kind: "fallback", reason: "failed", text: THUMBNAIL.failed };
  if (!props.src) return { kind: "fallback", reason: "empty", text: props.empty || THUMBNAIL.empty };
  return { kind: "image", src: props.src };
}

export const thumbnailMetadata = {
  props: {
    src: { required: false, type: "string" },
    alt: { required: false, type: "string" },
    fit: { required: false, type: '"cover" | "contain"', default: thumbnailDefaults.fit },
    state: { required: false, type: '"loading" | "failed"' },
    empty: { required: false, type: "string" },
    disabled: { required: false, type: "boolean", default: thumbnailDefaults.disabled },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: { zoom: { payload: ["src: string"] }, error: { payload: [] } },
  methods: {},
} satisfies ComponentMetadata<J3ThumbnailProps, Record<never, never>, J3ThumbnailEvents>;
