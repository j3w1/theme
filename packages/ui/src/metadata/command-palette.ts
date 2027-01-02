import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import { matches } from "./display.ts";
import type { J3ChoiceOption } from "../primitives/options";

// J3CommandPalette: keyboard command launcher built on J3ScrollArea, from the frozen v1.38 kit
// (navigation.js:243 J3CommandPalette, Dialog.vue, ui.js J3TextField, fields.js J3SearchField).

/** One temporary scope chip that narrows J3CommandPalette results until removed or closed. */
export interface J3CommandPaletteScope {
  /** Scope identifier matched against item.scope or item.group. */
  readonly id: string;
  /** Short human label shown on the scope button/chip. */
  readonly label: string;
  /** Optional J3Icon name. */
  readonly icon?: string;
}

/** One command entry as an object. */
export interface J3CommandPaletteOption extends J3ChoiceOption {
  /** Group heading under which adjacent items are gathered. */
  group?: string;
  /** Scope identifier matched by `scopes` (falls back to `group`). */
  scope?: string;
  /** Marks an urgent item that needs human attention and sorts first when the query is empty. */
  needsYou?: boolean;
  /** Marks a recent item (higher numbers rank earlier) shown after `needsYou` when the query is empty. */
  recent?: boolean | number;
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
  /** Optional temporary scopes narrowed with Tab or tap; cleared automatically when the palette closes. */
  scopes?: readonly J3CommandPaletteScope[];
  /** Optional fallback Create row shown when a non-empty query has no matches (string prefix or formatter). */
  createLabel?: string | ((query: string) => string);
  /** Enable Ctrl+1..Ctrl+6 digit shortcuts on the first six visible results (defaults to false). */
  digitShortcuts?: boolean;
  selectable?: J3Selectable;
}

export interface J3CommandPaletteSlots {
  item?(scope: { item: J3CommandPaletteItem }): unknown;
}

export interface J3CommandPaletteEvents {
  "update:open": [open: boolean];
  select: [item: J3CommandPaletteItem];
  create: [query: string];
}

export const commandPaletteDefaults = {
  open: false,
  title: undefined,
  items: undefined,
  scopes: undefined,
  createLabel: undefined,
  digitShortcuts: false,
  selectable: undefined,
} as const satisfies Partial<J3CommandPaletteProps>;

export const commandPaletteMetadata = {
  props: {
    open: { required: false, type: "boolean", default: commandPaletteDefaults.open },
    title: { required: false, type: "string" },
    items: { required: false, type: "readonly J3CommandPaletteItem[]" },
    scopes: { required: false, type: "readonly J3CommandPaletteScope[]" },
    createLabel: { required: false, type: "string | ((query: string) => string)" },
    digitShortcuts: { required: false, type: "boolean", default: commandPaletteDefaults.digitShortcuts },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    item: { props: ["scope: { item: J3CommandPaletteItem }"] },
  },
  events: {
    "update:open": { payload: ["open: boolean"] },
    select: { payload: ["item: J3CommandPaletteItem"] },
    create: { payload: ["query: string"] },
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

export function commandScope(item: J3CommandPaletteItem): string | undefined {
  const option = commandOption(item);
  return option?.scope ?? option?.group;
}

export function commandKey(item: J3CommandPaletteItem, index: number): string {
  const option = commandOption(item);
  if (option) {
    const id = option.id ?? option.key ?? option.value;
    if (id !== undefined && id !== null && String(id) !== "") return String(id);
  }
  const label = commandLabel(item);
  return label ? `label:${label}:${index}` : `idx:${index}`;
}

export function resolveCreateLabel(
  createLabel: string | ((query: string) => string) | undefined,
  query: string,
): string | null {
  const trimmed = query.trim();
  if (!createLabel || !trimmed) return null;
  if (typeof createLabel === "function") {
    const formatted = createLabel(trimmed).trim();
    return formatted || null;
  }
  const prefix = createLabel.trim();
  return prefix ? `${prefix} "${trimmed}"` : null;
}

function emptyPriorityRank(item: J3CommandPaletteItem): [number, number] {
  const option = commandOption(item);
  if (option?.needsYou) {
    const rec = typeof option.recent === "number" && Number.isFinite(option.recent) ? option.recent : 0;
    return [0, -rec];
  }
  if (option?.recent !== undefined && option.recent !== false) {
    const rec = typeof option.recent === "number" && Number.isFinite(option.recent) ? option.recent : 0;
    return [1, -rec];
  }
  return [2, 0];
}

/** Captures the initial empty-query order (needs-you first, then recents) so live updates do not reorder rows while open. */
export function buildFrozenCommandOrder(items: readonly J3CommandPaletteItem[]): Map<string, number> {
  const enabled = items
    .map((item, idx) => ({ item, idx, key: commandKey(item, idx) }))
    .filter(({ item }) => !commandDisabled(item));
  const hasPriority = enabled.some(({ item }) => {
    const opt = commandOption(item);
    return Boolean(opt?.needsYou || (opt?.recent !== undefined && opt.recent !== false));
  });
  if (hasPriority) {
    enabled.sort((a, b) => {
      const [ta, ra] = emptyPriorityRank(a.item);
      const [tb, rb] = emptyPriorityRank(b.item);
      if (ta !== tb) return ta - tb;
      if (ra !== rb) return ra - rb;
      return a.idx - b.idx;
    });
  }
  const order = new Map<string, number>();
  enabled.forEach(({ key }, pos) => order.set(key, pos));
  return order;
}

function matchesActiveScopes(
  item: J3CommandPaletteItem,
  activeScopes: readonly string[],
  scopes?: readonly J3CommandPaletteScope[],
): boolean {
  if (!activeScopes.length) return true;
  const raw = commandScope(item)?.trim().toLowerCase();
  if (!raw) return false;
  for (const id of activeScopes) {
    const target = id.trim().toLowerCase();
    if (raw === target) return true;
    const def: J3CommandPaletteScope | undefined = scopes?.find((s) => s.id.toLowerCase() === target);
    if (def && raw === def.label.trim().toLowerCase()) return true;
  }
  return false;
}

/** Filters enabled items (direct match first, fuzzy fallback) and ranks by name match (v1.38 navigation.js:260). */
export function filterCommandItems(
  items: readonly J3CommandPaletteItem[],
  query: string,
  options?: {
    preserveGroups?: boolean;
    activeScopes?: readonly string[];
    scopes?: readonly J3CommandPaletteScope[];
    frozenOrder?: ReadonlyMap<string, number>;
  },
): J3CommandPaletteItem[] {
  const activeScopes = options?.activeScopes ?? [];
  const enabledEntries = items
    .map((item, idx) => ({ item, idx, key: commandKey(item, idx) }))
    .filter(({ item }) => !commandDisabled(item) && matchesActiveScopes(item, activeScopes, options?.scopes));
  const trimmed = query.trim();

  if (!trimmed) {
    const frozen = options?.frozenOrder;
    const hasPriority = enabledEntries.some(({ item }) => {
      const opt = commandOption(item);
      return Boolean(opt?.needsYou || (opt?.recent !== undefined && opt.recent !== false));
    });
    const sorted = enabledEntries.slice();
    if (frozen && frozen.size > 0) {
      sorted.sort((a, b) => {
        const fa = frozen.get(a.key);
        const fb = frozen.get(b.key);
        if (fa !== undefined && fb !== undefined) return fa - fb;
        if (fa !== undefined) return -1;
        if (fb !== undefined) return 1;
        return a.idx - b.idx;
      });
    } else if (hasPriority) {
      sorted.sort((a, b) => {
        const [ta, ra] = emptyPriorityRank(a.item);
        const [tb, rb] = emptyPriorityRank(b.item);
        if (ta !== tb) return ta - tb;
        if (ra !== rb) return ra - rb;
        return a.idx - b.idx;
      });
    }
    const list = sorted.map((entry) => entry.item);
    if (!options?.preserveGroups) return list;
    const groups = new Map<string | undefined, J3CommandPaletteItem[]>();
    for (const item of list) {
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

  const enabled = enabledEntries.map((entry) => entry.item);
  const direct = enabled.filter((item) => matches(searchHaystack(item), query, false));
  const matched = direct.length ? direct : enabled.filter((item) => matches(searchHaystack(item), query, true));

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
