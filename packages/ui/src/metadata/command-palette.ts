import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import { matches } from "./display.ts";
import type { J3ChoiceOption } from "../primitives/options";

// J3CommandPalette: keyboard command launcher built on J3ScrollArea, from the frozen v1.38 kit
// (navigation.js:243 J3CommandPalette, Dialog.vue, ui.js J3TextField, fields.js J3SearchField).

/** One command entry as an object. */
export interface J3CommandPaletteOption extends J3ChoiceOption {
  /** Group heading under which adjacent items are gathered. */
  group?: string;
  /** Leading J3Icon name rendered in the 16 px icon slot. */
  icon?: string;
  /** Secondary description truncated with an ellipsis after the label. */
  details?: string;
  /** Extra search terms matched when filtering. */
  tags?: string | readonly string[];
  /** Up to four individual key names rendered as separate compact native `<kbd>` keycaps (e.g. ["Ctrl", "K"]). */
  shortcut?: readonly string[];
  /** @deprecated Use `shortcut`. Accepts individual string key names only. */
  keys?: string | readonly string[];
  /** @deprecated Use `shortcut`. */
  keycap?: string | readonly string[];
}

/** A command entry: a plain string or number, or a structured option object. */
export type J3CommandPaletteItem = string | number | J3CommandPaletteOption;

export interface J3CommandPaletteProps {
  /** Controls visibility (v-model:open). The page behind does not scroll while the palette is open. */
  open?: boolean;
  /** Dialog heading and search field label (defaults to "Commands"). */
  title?: string;
  /** Command items to search and select. Disabled items are omitted from results. */
  items?: readonly J3CommandPaletteItem[];
  /** Freezes base item order while the palette is open so live updates refresh labels and details in place without jumping (`shell.order-hold`, default true). */
  holdOrder?: boolean;
  selectable?: J3Selectable;
}

export interface J3CommandPaletteSlots {
  item?(scope: { item: J3CommandPaletteItem }): unknown;
}

export interface J3CommandPaletteEvents {
  "update:open": [open: boolean];
  select: [item: J3CommandPaletteItem];
}

export const commandPaletteDefaults = {
  open: false,
  title: undefined,
  items: undefined,
  holdOrder: true,
  selectable: undefined,
} as const satisfies Partial<J3CommandPaletteProps>;

export const commandPaletteMetadata = {
  props: {
    open: { required: false, type: "boolean", default: commandPaletteDefaults.open },
    title: { required: false, type: "string" },
    items: { required: false, type: "readonly J3CommandPaletteItem[]" },
    holdOrder: { required: false, type: "boolean", default: commandPaletteDefaults.holdOrder },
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
} satisfies ComponentMetadata<J3CommandPaletteProps, J3CommandPaletteSlots, J3CommandPaletteEvents>;

const KEY_TOKEN = /^[^\s]{1,16}$/u;
const COMPOUND_PLUS = /.+\+./;
const SHORTCUT_WARN = "J3CommandPalette expects shortcut to contain up to four individual key names. Deprecated keys accepts strings only.";

export function commandOption(item: J3CommandPaletteItem): J3CommandPaletteOption | undefined {
  return typeof item === "object" && item !== null ? item : undefined;
}

export function commandLabel(item: J3CommandPaletteItem): string {
  const option = commandOption(item);
  return option ? option.label ?? option.title ?? option.name ?? "" : String(item ?? "");
}

function commandDisabled(item: J3CommandPaletteItem): boolean {
  return Boolean(commandOption(item)?.disabled);
}

/** Validates item.shortcut (preferred) or deprecated item.keys / item.keycap (v1.38 navigation.js:246). */
export function resolveCommandShortcut(
  item: J3CommandPaletteItem,
  warned?: WeakSet<object>,
): readonly string[] | null {
  const option = commandOption(item);
  if (!option) return null;
  const legacy = option.shortcut == null;
  const raw = option.shortcut ?? option.keys ?? option.keycap;
  if (raw == null) return null;
  const list = legacy && typeof raw === "string" ? raw.trim().split(/\s+/) : raw;
  if (
    Array.isArray(list)
    && list.length <= 4
    && list.every((k): k is string => typeof k === "string" && KEY_TOKEN.test(k) && !COMPOUND_PLUS.test(k))
  ) {
    return list.length ? list : null;
  }
  if (warned && !warned.has(option)) {
    warned.add(option);
    console.warn(SHORTCUT_WARN);
  }
  return null;
}

const normalizeRank = (value: string) => value.toLowerCase().replace(/[\s_./-]+/g, "");

function searchHaystack(item: J3CommandPaletteItem): string {
  const option = commandOption(item);
  if (!option) return commandLabel(item);
  const tags = Array.isArray(option.tags) ? option.tags.join(" ") : option.tags;
  return [commandLabel(item), tags, option.details, option.group].join(" ");
}

/** Filters enabled items (direct match first, fuzzy fallback) and ranks by name match (v1.38 navigation.js:260). */
export function filterCommandItems(
  items: readonly J3CommandPaletteItem[],
  query: string,
  options?: { preserveGroups?: boolean },
): J3CommandPaletteItem[] {
  const enabled = items.filter((item) => !commandDisabled(item));
  const trimmed = query.trim();
  const matched = !trimmed
    ? enabled.slice()
    : (() => {
        const direct = enabled.filter((item) => matches(searchHaystack(item), query, false));
        return direct.length ? direct : enabled.filter((item) => matches(searchHaystack(item), query, true));
      })();

  const exact = normalizeRank(query);
  const score = (item: J3CommandPaletteItem) => {
    const name = normalizeRank(commandLabel(item)).replace(/^j3/, "");
    return name === exact ? 0 : name.startsWith(exact) ? 1 : name.includes(exact) ? 2 : 3;
  };
  matched.sort((a, b) => score(a) - score(b));

  if (!options?.preserveGroups) return matched;
  // Preserve the best match and the order within each section (v1.38 mobile Search docs).
  const groups = new Map<string | undefined, J3CommandPaletteItem[]>();
  for (const item of matched) {
    const group = commandOption(item)?.group;
    let bucket = groups.get(group);
    if (!bucket) {
      bucket = [];
      groups.set(group, bucket);
    }
    bucket.push(item);
  }
  return [...groups.values()].flat();
}

export function countResultsLabel(count: number, formatted: string): string {
  return `${formatted} ${count === 1 ? "result" : "results"}`;
}
