import type { J3Selectable } from "../config";
import type { J3CommandPaletteItem } from "./command-palette";
import type { ComponentMetadata } from "./component";

export interface J3DocsSearchProps {
  /** Documentation entries searchable inside the command palette dialog. */
  items?: readonly J3CommandPaletteItem[];
  /** Controls the open state of the command palette (supports v-model:open); left unset, the component manages its own state. */
  open?: boolean;
  /** Accessible name for the trigger button and heading for the command palette dialog (default "Search docs"). */
  title?: string;
  /** Controls text selection inside the search control (chrome defaults to off). */
  selectable?: J3Selectable;
}

export interface J3DocsSearchEvents {
  /** Emitted when the command palette opens or closes. */
  "update:open": [open: boolean];
  /** Emitted with the chosen documentation entry when the reader selects a result. */
  select: [item: J3CommandPaletteItem];
}

export interface J3DocsSearchSlots {
  /** Optional custom row renderer forwarded to the underlying J3CommandPalette item slot. */
  item?(scope: { item: J3CommandPaletteItem }): unknown;
}

export const docsSearchDefaults = {
  items: undefined,
  open: undefined,
  title: "Search docs",
  selectable: undefined,
} as const satisfies Partial<J3DocsSearchProps>;

export const docsSearchMetadata = {
  props: {
    items: { required: false, type: "readonly J3CommandPaletteItem[]" },
    open: { required: false, type: "boolean" },
    title: { required: false, type: "string", default: docsSearchDefaults.title },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    item: { props: ["scope: { item: J3CommandPaletteItem }"] },
  },
  events: {
    "update:open": { payload: ["open: boolean"] },
    select: { payload: ["item: J3CommandPaletteItem"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3DocsSearchProps, J3DocsSearchSlots, J3DocsSearchEvents>;
