import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3StatusState } from "./display";

export type J3DocumentCardView = "grid" | "list";

export interface J3DocumentCardProps {
  /** Stable unique identifier emitted by open and select. */
  id?: string;
  /** Document type tag rendered in the corner badge (for example PDF, PNG, JPG, XLSX, TEXT). */
  type?: string;
  /** Display title for the financial or trade document. */
  title?: string;
  /** Counterparty summary joined into the metadata line. */
  parties?: string;
  /** Short date text joined into the metadata line. */
  date?: string;
  /** Masked account suffix joined into the metadata line. */
  account?: string;
  /** Optional positive monetary amount rendered via J3Money. */
  amount?: number;
  /** ISO currency code passed to J3Money (default "USD"). */
  currency?: string;
  /** Status state passed to J3Status when the document is not superseded (default "ok"). */
  status?: J3StatusState;
  /** Explicit status label (default "Verified"). */
  statusLabel?: string;
  /** Newer revision reference; switches the footer to a warning Superseded status and dims J3Money. */
  supersededBy?: string;
  /** Thumbnail image URL (relative path, http(s), blob, or data:image/*). */
  thumb?: string;
  /** Keep the preview blurred until the reveal control is held (default true). */
  redacted?: boolean;
  /** Marks the card selected and checks its corner selection box. */
  selected?: boolean;
  /** Marks the card as the active keyboard target inside a gallery. */
  active?: boolean;
  /** Card layout: vertical grid card or side-by-side list row (default "grid"). */
  view?: J3DocumentCardView;
  /** Active search query highlighted inside the title and metadata line via J3Match. */
  query?: string;
  /** Replaces the card body with a three-line J3Skeleton placeholder. */
  loading?: boolean;
  selectable?: J3Selectable;
}

export interface J3DocumentCardEvents {
  /** Emitted when the card is clicked or Enter is pressed on it. */
  open: [id: string | undefined];
  /** Emitted when Space is pressed on the card or its selection checkbox toggles. */
  select: [id: string | undefined];
}

export interface J3DocumentCardSlots {}

export const documentCardDefaults = {
  id: undefined,
  type: "PDF",
  title: "Document",
  parties: undefined,
  date: undefined,
  account: undefined,
  amount: undefined,
  currency: "USD",
  status: "ok",
  statusLabel: undefined,
  supersededBy: undefined,
  thumb: undefined,
  redacted: true,
  selected: false,
  active: false,
  view: "grid",
  query: undefined,
  loading: false,
  selectable: undefined,
} as const satisfies Partial<J3DocumentCardProps>;

export const documentCardMetadata = {
  props: {
    id: { required: false, type: "string" },
    type: { required: false, type: "string", default: documentCardDefaults.type },
    title: { required: false, type: "string", default: documentCardDefaults.title },
    parties: { required: false, type: "string" },
    date: { required: false, type: "string" },
    account: { required: false, type: "string" },
    amount: { required: false, type: "number" },
    currency: { required: false, type: "string", default: documentCardDefaults.currency },
    status: { required: false, type: "J3StatusState", default: documentCardDefaults.status },
    statusLabel: { required: false, type: "string" },
    supersededBy: { required: false, type: "string" },
    thumb: { required: false, type: "string" },
    redacted: { required: false, type: "boolean", default: documentCardDefaults.redacted },
    selected: { required: false, type: "boolean", default: documentCardDefaults.selected },
    active: { required: false, type: "boolean", default: documentCardDefaults.active },
    view: { required: false, type: '"grid" | "list"', default: documentCardDefaults.view },
    query: { required: false, type: "string" },
    loading: { required: false, type: "boolean", default: documentCardDefaults.loading },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    selectionActions: { props: ["scope: { selected: readonly string[]; clear: () => void }"] },
  },
  events: {
    open: { payload: ["id: string | undefined"] },
    select: { payload: ["id: string | undefined"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3DocumentCardProps, J3DocumentCardSlots, J3DocumentCardEvents>;

export interface J3DocumentGalleryItem {
  readonly id: string;
  readonly type?: string;
  readonly kind?: string;
  readonly title?: string;
  readonly parties?: string;
  readonly date?: string;
  readonly account?: string;
  readonly amount?: number;
  readonly currency?: string;
  readonly status?: J3StatusState;
  readonly statusLabel?: string;
  readonly supersededBy?: string;
  readonly thumb?: string;
  readonly redacted?: boolean;
  readonly version?: string;
  readonly pages?: number;
}

export interface J3DocumentGalleryBulkPayload {
  readonly action: "compare";
  readonly ids: string[];
}

export interface J3DocumentGalleryProps {
  /** Documents with stable unique ids rendered in the virtualized grid or list. */
  items?: readonly J3DocumentGalleryItem[];
  /** Enables standard multi-select with hidden-until-hover checkboxes, selection mode, Shift ranges, touch long-press and Escape/Done (default false). */
  multiSelect?: boolean;
  /** Selected document ids for multi-select and bulk actions (`v-model:selected`). */
  selected?: readonly string[];
  /** Active layout mode ("grid" or "list", default "grid"). */
  view?: J3DocumentCardView;
  /** Scroll viewport height in pixels (default 420). */
  height?: number;
  /** Accessible name for the scrollable gallery region (default "Document gallery"). */
  label?: string;
  /** Replaces the gallery with a two-line J3Skeleton placeholder. */
  loading?: boolean;
  /** Replaces the gallery with a J3ErrorState showing the message and a Retry button. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3DocumentGalleryEvents {
  /** Emitted when the selected document id list changes. */
  "update:selected": [ids: string[]];
  /** Emitted when the reader switches between grid and list layout. */
  "update:view": [view: J3DocumentCardView];
  /** Emitted with the clicked or Enter-activated document record. */
  open: [item: J3DocumentGalleryItem];
  /** Emitted when a bulk action button runs with the current selected ids. */
  bulk: [payload: J3DocumentGalleryBulkPayload];
  /** Emitted when the error state Retry button is activated. */
  retry: [];
}

export interface J3DocumentGallerySlots {
  selectionActions?(scope: { selected: readonly string[]; clear: () => void }): unknown;
}

export const documentGalleryDefaults = {
  items: undefined,
  multiSelect: false,
  selected: undefined,
  view: "grid",
  height: 420,
  label: "Document gallery",
  loading: false,
  error: undefined,
  selectable: undefined,
} as const satisfies Partial<J3DocumentGalleryProps>;

export const documentGalleryMetadata = {
  props: {
    items: { required: false, type: "readonly J3DocumentGalleryItem[]" },
    multiSelect: { required: false, type: "boolean", default: documentGalleryDefaults.multiSelect },
    selected: { required: false, type: "readonly string[]" },
    view: { required: false, type: '"grid" | "list"', default: documentGalleryDefaults.view },
    height: { required: false, type: "number", default: documentGalleryDefaults.height },
    label: { required: false, type: "string", default: documentGalleryDefaults.label },
    loading: { required: false, type: "boolean", default: documentGalleryDefaults.loading },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    selectionActions: { props: ["scope: { selected: readonly string[]; clear: () => void }"] },
  },
  events: {
    "update:selected": { payload: ["ids: string[]"] },
    "update:view": { payload: ["view: J3DocumentCardView"] },
    open: { payload: ["item: J3DocumentGalleryItem"] },
    bulk: { payload: ["payload: J3DocumentGalleryBulkPayload"] },
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3DocumentGalleryProps, J3DocumentGallerySlots, J3DocumentGalleryEvents>;
