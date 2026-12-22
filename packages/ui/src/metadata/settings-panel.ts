import type { J3Selectable } from "../config";
import type { J3SegmentedOption } from "./segmented";
import type { ComponentMetadata } from "./component";

// J3SettingsPanel (C6 row 19, Developer tools > Settings): a two-pane searchable settings panel, or a simple framed
// panel when no sections are given, from the frozen v1.38 kit (data.js J3SettingsPanel, state-demo.js Dirty state).

/** The shipped control a row draws. A row with no control draws none. */
export type J3SettingsControl = "switch" | "checkbox" | "select" | "text" | "segmented" | "duration" | "button";

export type J3SettingsValue = string | number | boolean;

/** One choice of a select, segmented or duration row: its own text and value, or an object with both. */
export type J3SettingsOption = string | number | (J3SegmentedOption & { label: string; value: string | number });

export interface J3SettingsRow {
  /** Names the row in change, and in a dependant row's parent. */
  id: string;
  title: string;
  /** A small framed tag after the title, such as "Local only". */
  tag?: string;
  /** One or two lines under the title; they also describe the control. */
  help?: string;
  /** Extra words the search matches; never drawn. */
  meta?: string;
  /** The control at the end of the row. */
  control?: J3SettingsControl;
  /** The current value, owned by the caller: the panel only shows it and asks for a new one through change. */
  value?: J3SettingsValue;
  /** The choices of a select, segmented or duration row. A duration row without choices uses J3TimePicker's own list. A disabled choice of a duration row is left out, unless it is the current value. */
  options?: readonly J3SettingsOption[];
  /** Disables the control. */
  locked?: boolean;
  /** Why the row is locked; drawn only while it is. */
  lockedNote?: string;
  /** The id of the row this one depends on: it is indented, and dimmed and disabled while that row, or one that row depends on, has the value false. */
  parent?: string;
  /** The text of a button row; "Edit" when unset. */
  actionLabel?: string;
  /** List sections only: the group its filter offers. */
  kind?: string;
  /** List sections only: where the entry comes from, after the tag. */
  source?: string;
  /** List sections only: the entry's state in words, after the source. */
  status?: string;
  /** List sections only: a J3Icon name for the tile ("code" when unset). */
  icon?: string;
}

export interface J3SettingsSection {
  id: string;
  label: string;
  /** A caption drawn above the first of the neighbouring sections that share it. */
  group?: string;
  /** A J3Icon name; a settings glyph when unset. */
  icon?: string;
  /** "list" draws the rows as entries with a tile, a filter bar and an actions menu instead of controls. */
  variant?: "list";
  rows?: readonly J3SettingsRow[];
  /** List sections only: names summed up in one line under the entries. */
  includedItems?: readonly string[];
}

/** One row of the simple panel. */
export interface J3SettingsItem {
  label: string;
  help?: string;
}

export interface J3SettingsFooterLink {
  label: string;
  /** The destination. An unsafe one is refused and the label is drawn as text. */
  href: string;
  /** Opens a new tab and draws the external arrow; an http or https destination always does. */
  external?: boolean;
}

export interface J3SettingsChange {
  id: string;
  value: J3SettingsValue;
}

/** The row a button or an actions menu belongs to, with the menu's command. */
export interface J3SettingsAction extends J3SettingsRow {
  action?: "Configure" | "Disable" | "Remove";
}

export interface J3SettingsPanelProps {
  /** The simple panel's level 2 title, or the heading above the sections ("Settings" when unset). */
  title?: string;
  /** Rows of the simple panel, each with the control slot at its end. Ignored when there are sections or a default slot. */
  items?: readonly J3SettingsItem[];
  /** The sections of the two-pane panel. With none, the simple panel is drawn. */
  sections?: readonly J3SettingsSection[];
  /** The open section's id (v-model:active-section). Unset or unknown opens the first. */
  activeSection?: string;
  /** A quiet link at the bottom of the navigation. */
  footerLink?: J3SettingsFooterLink;
  /**
   * How many changes the caller holds unsaved. Set it, 0 included, when changes wait for Save: above 0 a bar shows the
   * count with Reset and Save changes, and the browser asks before the page is left. Leave it unset when changes apply at once.
   */
  unsaved?: number;
  selectable?: J3Selectable;
}

export interface J3SettingsPanelEvents {
  "update:activeSection": [id: string];
  /** A control asks for a new value. */
  change: [change: J3SettingsChange];
  /** A button row or an actions menu was used. */
  action: [row: J3SettingsAction];
  /** Save changes was pressed. */
  save: [];
  /** Reset was pressed: discard the unsaved changes. */
  reset: [];
}

export interface J3SettingsPanelSlots {
  /** The content of the simple panel, in place of items. */
  default?(): unknown;
  /** A row's control. In the two-pane panel it replaces the built-in one. */
  control?(scope: { item: J3SettingsRow | J3SettingsItem }): unknown;
}

export const settingsPanelDefaults = {
  title: undefined,
  items: undefined,
  sections: undefined,
  activeSection: undefined,
  footerLink: undefined,
  unsaved: undefined,
  selectable: undefined,
} as const satisfies Partial<J3SettingsPanelProps>;

export const settingsPanelMetadata = {
  props: {
    title: { required: false, type: "string" },
    items: { required: false, type: "readonly J3SettingsItem[]" },
    sections: { required: false, type: "readonly J3SettingsSection[]" },
    activeSection: { required: false, type: "string" },
    footerLink: { required: false, type: "J3SettingsFooterLink" },
    unsaved: { required: false, type: "number" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: [] },
    control: { props: ["scope: { item: J3SettingsRow | J3SettingsItem }"] },
  },
  events: {
    "update:activeSection": { payload: ["id: string"] },
    change: { payload: ["change: J3SettingsChange"] },
    action: { payload: ["row: J3SettingsAction"] },
    save: { payload: [] },
    reset: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3SettingsPanelProps, J3SettingsPanelSlots, J3SettingsPanelEvents>;

const list = <T extends object>(value: readonly T[] | null | undefined): T[] =>
  Array.isArray(value) ? value.filter((entry): entry is T => typeof entry === "object" && entry !== null) : [];

/** The sections with untyped input dropped: entries that are not objects go, and rows are always a list. */
export function settingsSections(sections: readonly J3SettingsSection[] | null | undefined) {
  return list(sections).map((section) => ({ ...section, rows: list(section.rows) }));
}

/** The simple panel's rows, without entries that are not objects. */
export const settingsItems = (items: readonly J3SettingsItem[] | null | undefined): J3SettingsItem[] => list(items);

/** Whether a row this one depends on, directly or through another, has the value false. A loop of parents ends. */
export function dependsOnOff(row: J3SettingsRow, rows: ReadonlyMap<string, J3SettingsRow>): boolean {
  const seen = new Set<string>();
  for (let id = row.parent; id && !seen.has(id); id = rows.get(id)?.parent) {
    if (rows.get(id)?.value === false) return true;
    seen.add(id);
  }
  return false;
}
