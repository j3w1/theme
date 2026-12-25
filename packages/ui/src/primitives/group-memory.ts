// Open groups per history entry (#452, Analyst A177). They live in this document, and in the entry's own Navigation API
// state for a reload. history.pushState starts without that state, but a fragment link can copy it. history.state and
// web storage stay untouched. A browser without the API remembers no groups. These writes follow a click or a
// navigation, so the scroll budget leaves them out.

import { GROUPS } from "./memory";

export interface GroupSnapshot {
  /** Every group the nav has shown, by path. */
  open: Record<string, boolean>;
  /** The current item then. */
  current?: string | number;
  /** The path of the group that item was in, once known; empty outside a group. */
  at?: string;
}
interface Entry { key: string; getState(): unknown }
type Navigation = EventTarget & { currentEntry?: Entry | null; updateCurrentEntry(options: { state: unknown }): void };

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;

function navigationApi(): (Navigation & { currentEntry: Entry }) | null {
  const api = (window as Window & { navigation?: Partial<Navigation> }).navigation;
  return api?.currentEntry && typeof api.currentEntry.getState === "function" && typeof api.updateCurrentEntry === "function"
    ? api as Navigation & { currentEntry: Entry } : null;
}

function parse(value: unknown): GroupSnapshot | undefined {
  if (!record(value) || !record(value.open)) return undefined;
  const open = Object.fromEntries(Object.entries(value.open).filter((pair): pair is [string, boolean] => typeof pair[1] === "boolean"));
  const { current, at } = value;
  if (typeof current !== "string" && typeof current !== "number") return { open };
  return typeof at === "string" ? { open, current, at } : { open, current };
}

const kept = new Map<string, Record<string, GroupSnapshot>>();
/** Written in the next task, to the entry that is current then: see writeGroupsNext. */
const due = new Map<string, GroupSnapshot>();

/** Mirrors what this document keeps for the current entry into the entry's state, beside the app's own fields. */
function mirror() {
  const api = navigationApi();
  const mine = api && kept.get(api.currentEntry.key);
  if (!mine) return;
  const state = api.currentEntry.getState();
  // State that cannot take a field, or a field that is not ours, belongs to the app.
  if (state != null && (!record(state) || (state[GROUPS] !== undefined && !record(state[GROUPS])))) return;
  const stored = (state?.[GROUPS] ?? {}) as Record<string, unknown>;
  const next = { ...stored, ...mine };
  if (JSON.stringify(next) === JSON.stringify(stored)) return;
  try {
    api.updateCurrentEntry({ state: { ...state, [GROUPS]: next } });
  } catch {
    // The document still has it.
  }
}

// history.replaceState drops the entry's state, whoever calls it.
let listening: EventTarget | undefined;
const replaced = (event: Event) => {
  const { navigationType } = event as Event & { navigationType?: string };
  if (navigationType === "replace") mirror();
  // Back or Forward came first: a choice made on the page left is not for the one reached.
  else if (navigationType === "traverse") due.clear();
};

export const canKeepGroups = () => navigationApi() !== null;

export function readGroups(key: string): GroupSnapshot | undefined {
  const api = navigationApi();
  if (!api || !key) return undefined;
  if (listening !== api) {
    listening?.removeEventListener("currententrychange", replaced);
    api.addEventListener("currententrychange", replaced);
    listening = api;
  }
  const { key: entry } = api.currentEntry;
  const known = due.get(key) ?? kept.get(entry)?.[key];
  if (known) return known;
  const state = api.currentEntry.getState();
  const stored = record(state) && record(state[GROUPS]) && Object.hasOwn(state[GROUPS], key) ? parse(state[GROUPS][key]) : undefined;
  if (stored) kept.set(entry, { ...kept.get(entry), [key]: stored });
  return stored;
}

export function writeGroups(key: string, snapshot: GroupSnapshot) {
  const api = navigationApi();
  if (!api || !key) return;
  if (due.has(key)) {
    due.set(key, snapshot);
    return;
  }
  const { key: entry } = api.currentEntry;
  kept.set(entry, { ...kept.get(entry), [key]: snapshot });
  mirror();
}

/**
 * For a nav that goes away right after a choice: its link navigates only after that, so by the next task the current
 * entry is the one the choice belongs to. Until then a nav that takes its place reads and changes this record.
 */
export function writeGroupsNext(key: string, snapshot: GroupSnapshot) {
  if (!due.size) {
    setTimeout(() => {
      const all = [...due];
      due.clear();
      for (const [name, value] of all) writeGroups(name, value);
    });
  }
  due.set(key, snapshot);
}
