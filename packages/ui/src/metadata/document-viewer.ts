import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3Shortcut } from "./shortcuts-dialog.ts";

/** A titled group of text lines on a page. */
export interface J3DocumentViewerBlock {
  /** Heading above the lines. */
  title?: string;
  /** Lines of text, one paragraph each. */
  lines?: readonly string[];
}

/** One page of a document, as text the app (or readPdfPages from @j3w1/ui/documents) supplies. */
export interface J3DocumentViewerPage {
  /** Number shown on the page's thumbnail; its position in the list when omitted. */
  page?: number;
  /** Short name shown under the number on the page's thumbnail. */
  label?: string;
  /** Heading at the top of the page. */
  header?: string;
  /** Reference line under the heading. */
  ref?: string;
  /** Text blocks in reading order. */
  blocks?: readonly J3DocumentViewerBlock[];
  /** Small print at the bottom of the page. */
  footer?: string;
}

export interface J3DocumentViewerProps {
  /**
   * Identifies the document. With it, the viewer remembers page and zoom in this history entry, opens the page and zoom
   * of a ?doc=&page=&zoom= link to it, offers Copy link, and names the downloaded file. Give each mounted viewer its own.
   */
  docId?: string;
  /** Document name, shown in the bar and used as the viewer's accessible name. */
  title?: string;
  /** Pages of the document. With none, the viewer shows an empty state. */
  pages?: readonly J3DocumentViewerPage[];
  /** Pages of an earlier version. With any, the viewer offers a side-by-side comparison. */
  comparePages?: readonly J3DocumentViewerPage[];
  /** Page to open on, counted from 1, when neither this history entry nor a link names one. */
  initialPage?: number;
  /** Zoom to open on, in percent from 25 to 800, when neither this history entry nor a link names one. */
  initialZoom?: number;
  /** Shows a loading skeleton instead of the document. */
  loading?: boolean;
  /** Shows an error with a Retry button instead of the document. */
  error?: string;
  /** Overrides whether the viewer's text can be selected. */
  selectable?: J3Selectable;
}

export interface J3DocumentViewerEvents {
  /** Emitted with the page now shown, counted from 1, when it changes. */
  "page-change": [page: number];
  /** Emitted with the zoom now shown, in percent, when it changes. */
  "zoom-change": [zoom: number];
  /** Emitted when the error state's Retry button is activated. */
  retry: [];
}

export type J3DocumentViewerSlots = Record<never, never>;

export const documentViewerDefaults = {
  docId: undefined,
  title: "Document",
  pages: undefined,
  comparePages: undefined,
  initialPage: 1,
  initialZoom: 100,
  loading: false,
  error: undefined,
  selectable: undefined,
} as const satisfies Partial<J3DocumentViewerProps>;

/** v1.38's rows of the "?" sheet. */
export const DOCUMENT_VIEWER_SHORTCUTS: readonly J3Shortcut[] = [
  { label: "Previous / next page", keys: ["←", "→"] },
  { label: "Zoom in, zoom out, reset to 100%", keys: ["+", "−", "0"] },
  { label: "Rotate 90° clockwise", keys: ["R"] },
  { label: "Toggle side-by-side version compare", keys: ["C"] },
  { label: "Toggle full screen (focus-trapped)", keys: ["F"] },
  { label: "Show or hide keyboard shortcuts", keys: ["?"] },
  { label: "Close full screen or shortcuts", keys: ["Esc"] },
];

export const documentViewerMetadata = {
  props: {
    docId: { required: false, type: "string" },
    title: { required: false, type: "string", default: documentViewerDefaults.title },
    pages: { required: false, type: "readonly J3DocumentViewerPage[]" },
    comparePages: { required: false, type: "readonly J3DocumentViewerPage[]" },
    initialPage: { required: false, type: "number", default: documentViewerDefaults.initialPage },
    initialZoom: { required: false, type: "number", default: documentViewerDefaults.initialZoom },
    loading: { required: false, type: "boolean", default: documentViewerDefaults.loading },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "page-change": { payload: ["page: number"] },
    "zoom-change": { payload: ["zoom: number"] },
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3DocumentViewerProps, J3DocumentViewerSlots, J3DocumentViewerEvents>;
