import { onActivated, onMounted, onBeforeUnmount, shallowRef, watch, type Ref } from "vue";

interface Sidebar {
  groups: readonly string[];
  current: string | number | null;
  top: number;
}
interface Position { top: number; left: number }

const changed = "j3:entry-change";
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;
const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);

// Opaque router state cannot be extended. Prefer navigation or router keys.
// Without either key, browsers that clone opaque objects get per-clone memory.
// Repeated primitive values at one URL also need a key to distinguish visits.
// This fallback lives only in the document and cannot survive a full reload.
const fallback = new WeakMap<object, Map<string, unknown>>();

function cacheAddress(key: string, state: unknown, routerKey?: () => string) {
  const navigation = (window as Window & { navigation?: { currentEntry?: { key: string } } }).navigation;
  const id = navigation?.currentEntry?.key || routerKey?.();
  if (id) return { owner: window, field: JSON.stringify([key, id]) };
  if (state !== null && typeof state === "object") return { owner: state, field: key };
  return { owner: window, field: JSON.stringify([key, window.location.href, typeof state, String(state)]) };
}

// Every history write goes through one budget. Browsers limit history calls
// (Safari allows 100 in 30 s and throws beyond it; Chrome drops calls after 200
// in 10 s), and the limit counts the app's own pushState too, so a scroll burst
// must never use it up. A bucket of 50 writes refills one a second, so at most
// 80 go out in any 30 s. Scroll positions may not use the last 5 tokens;
// those are kept for urgent writes: a sidebar change, and the pending value a
// press or key flushes before it can navigate. Writes that find no token are
// merged into the next one. A waiting write goes out as the document leaves.
const CAPACITY = 50;
const RESERVE = 5;
const REFILL = 1000;
let tokens = CAPACITY;
let refilled = -Infinity;
interface Pending { value: unknown; owner: object; field: string }
const pending = new Map<string, Pending>();
let pendingEntry: unknown;
let pendingUrgent = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let listening = false;

const entryId = () =>
  (window as Window & { navigation?: { currentEntry?: { key: string } } }).navigation?.currentEntry?.key ?? window.history.state;

// Our own replaceState writes produce a new history.state object for the same entry.
// Track those transitions so entry identity and fallback owners follow the current object.
const aliases = new WeakMap<object, object>();
function latestState(entry: unknown): unknown {
  let cur = entry;
  while (cur !== null && typeof cur === "object" && aliases.has(cur)) cur = aliases.get(cur);
  return cur;
}

interface EntryTarget {
  entry: unknown;
  owner: object;
  field: string;
}

function currentOwner(target: EntryTarget): object {
  return target.owner === target.entry ? (latestState(target.owner) as object) : target.owner;
}

function remember(owner: object, field: string, value: unknown) {
  const entries = fallback.get(owner) ?? new Map<string, unknown>();
  entries.set(field, value);
  fallback.set(owner, entries);
}

// The document is leaving: write what waits even without a token. The token is
// owed, so with the back-forward cache at most one write per leave goes over the
// bound until the debt is refilled.
function leaving() {
  if (!pending.size) return;
  tokens -= 1;
  flush();
}

function flush() {
  window.removeEventListener("beforeunload", leaving);
  clearTimeout(timer);
  timer = undefined;
  pendingUrgent = false;
  if (!pending.size) return;
  const writes = [...pending];
  pending.clear();
  const state = window.history.state;
  // The entry changed before the write went out: keep the values for that entry
  // in the document cache instead of writing them onto the new one.
  if (latestState(pendingEntry) !== entryId() || !(state == null || record(state))) {
    for (const [, { owner, field, value }] of writes) {
      const liveOwner = owner === pendingEntry ? (latestState(owner) as object) : owner;
      remember(liveOwner, field, value);
    }
    return;
  }
  const next: Record<string, unknown> = { ...state };
  for (const [key, { value }] of writes) next[key] = value;
  try {
    window.history.replaceState(next, "");
  } catch {
    // Handled below like a dropped write.
  }
  const stored = window.history.state;
  if (state !== null && typeof state === "object" && stored !== null && typeof stored === "object" && state !== stored && latestState(stored) !== state) {
    aliases.set(state, stored);
  }
  for (const [key, { owner, field, value }] of writes) {
    if (record(stored) && JSON.stringify(stored[key]) === JSON.stringify(value)) fallback.get(owner)?.delete(field);
    else remember(owner, field, value);
  }
}

function schedule(urgent: boolean) {
  if (!listening) {
    listening = true;
    // A held key repeats: only its first press may use the reserve.
    const press = (event: Event) => pending.size && schedule(!(event as KeyboardEvent).repeat);
    for (const type of ["pointerdown", "keydown"]) window.addEventListener(type, press, true);
    window.addEventListener("pagehide", leaving);
  }
  pendingUrgent ||= urgent;
  const now = performance.now();
  const earned = Math.floor((now - refilled) / REFILL);
  if (earned > 0) {
    tokens = Math.min(CAPACITY, tokens + earned);
    refilled = tokens === CAPACITY ? now : refilled + earned * REFILL;
  }
  if (tokens >= (pendingUrgent ? 1 : RESERVE + 1)) {
    tokens -= 1;
    flush();
  } else if (!timer) {
    // Chromium keeps a write made in beforeunload across a reload, but not one
    // made in pagehide. Listen only while a write waits, so the back-forward
    // cache stays available otherwise.
    window.addEventListener("beforeunload", leaving);
    timer = setTimeout(() => {
      timer = undefined;
      schedule(false);
    }, Math.max(0, refilled + REFILL - now));
  }
}

interface EntryOptions<T> {
  /** Writes that may use the reserve: rare, user-driven changes. */
  urgent?: boolean;
  /** What the caller shows now, kept for an entry it leaves without writing there. */
  current?: () => T | undefined;
}

type Navigation = EventTarget & { currentEntry?: { key: string } };
const navigationApi = () => (window as Window & { navigation?: Navigation }).navigation;

// name may be a function: the key is resolved on every read and write, and an
// empty key reads and writes nothing.
function useEntry<T>(name: string | (() => string), parse: (value: unknown) => T, routerKey?: () => string, options: EntryOptions<T> = {}) {
  const value = shallowRef<T>(parse(null));
  const stored = shallowRef(false);
  let mounted = false;
  const keyOf = () => (typeof name === "string" ? name : name());
  // Where this caller last read or wrote, to keep what it showed there on leaving.
  let seen: EntryTarget | null = null;
  function read() {
    const key = keyOf();
    if (!mounted) return;
    if (!key) {
      stored.value = false;
      value.value = parse(null);
      seen = null;
      return;
    }
    const state = window.history.state;
    const { owner, field } = cacheAddress(key, state, routerKey);
    seen = { entry: entryId(), owner, field };
    const waiting = pending.get(key);
    if (waiting && entryId() === latestState(pendingEntry)) {
      stored.value = true;
      value.value = parse(waiting.value);
      return;
    }
    const cached = fallback.get(owner)?.get(field);
    const raw = cached !== undefined ? cached : (record(state) ? state[key] : undefined);
    stored.value = record(raw);
    value.value = parse(raw ?? null);
  }
  function save(next: T) {
    const key = keyOf();
    if (!mounted || !key) return;
    const clean = parse(next);
    if (pending.size && latestState(pendingEntry) !== entryId()) flush();
    if (!pending.size) pendingEntry = entryId();
    const { owner, field } = cacheAddress(key, window.history.state, routerKey);
    seen = { entry: entryId(), owner, field };
    pending.set(key, { value: clean, owner, field });
    stored.value = true;
    value.value = clean;
    schedule(!!options.urgent);
    window.dispatchEvent(new CustomEvent(changed, { detail: key }));
  }
  function target(): EntryTarget | null {
    return seen ? { ...seen } : null;
  }
  // Bind a snapshot to the specific entry whose state the DOM still shows, so a
  // release right after traversal never overwrites the destination entry.
  function saveFor(dest: EntryTarget, next: T) {
    const key = keyOf();
    if (!mounted || !key) return;
    const clean = parse(next);
    if (latestState(dest.entry) === entryId()) {
      save(clean);
      return;
    }
    if (pending.size && latestState(pendingEntry) !== entryId()) flush();
    remember(currentOwner(dest), dest.field, clean);
  }
  // Leaving an entry, even one this caller never wrote (a push it stayed on),
  // keeps what it showed there in the document, so a traversal back finds it.
  function keep(owner: object, field: string) {
    const live = options.current?.();
    if (live !== undefined) remember(owner, field, parse(live));
  }
  const left = (event: Event) => {
    const from = (event as Event & { from?: { key: string } }).from;
    const key = keyOf();
    if (key && from && from.key !== navigationApi()?.currentEntry?.key) keep(window, JSON.stringify([key, from.key]));
  };
  // Without the Navigation API only an entry this caller last read or wrote is known.
  const traverse = () => {
    if (!navigationApi() && seen && latestState(seen.entry) !== entryId()) keep(currentOwner(seen), seen.field);
    read();
  };
  const sync = (event: Event) => {
    if ((event as CustomEvent).detail === keyOf()) read();
  };
  onMounted(() => {
    mounted = true;
    read();
    window.addEventListener(changed, sync);
    window.addEventListener("popstate", traverse);
    window.addEventListener("pageshow", read);
    if (options.current) navigationApi()?.addEventListener("currententrychange", left);
  });
  onBeforeUnmount(() => {
    mounted = false;
    window.removeEventListener(changed, sync);
    window.removeEventListener("popstate", traverse);
    window.removeEventListener("pageshow", read);
    navigationApi()?.removeEventListener("currententrychange", left);
  });
  // Only call restore after pushState. Unlike traversal it starts fresh,
  // even if a router spread the previous entry into the new one.
  return { state: value, stored, save, saveFor, target, read, restore: () => save(parse(null)) };
}

// id may be a string or a function. A string id always prefixes `j3:sidebar:${id}` (including an empty string,
// leaving string calls unchanged). A function id is resolved on every read and write, and an empty function
// result ("") resolves to "" so nothing is read or kept (J3SidebarNav passes its held scrollKey, so its open
// groups follow the same key as its scroll position).
export function useSidebarMemory(id: string | (() => string), routerKey?: () => string) {
  return useEntry<Sidebar>(typeof id === "string" ? `j3:sidebar:${id}` : () => (id() ? `j3:sidebar:${id()}` : ""), (data) => {
    const item = record(data) ? data : {};
    return {
      groups: Array.isArray(item.groups) ? item.groups.filter((g): g is string => typeof g === "string") : [],
      current: typeof item.current === "string" || finite(item.current) ? item.current : null,
      top: finite(item.top) ? item.top : 0,
    };
  }, routerKey, { urgent: true });
}

// onApply lets a caller tell that scroll event apart from one the reader caused.
// Content can arrive after mount, so a position the element cannot reach yet
// is retried each frame for up to 1.5 s, until the reader scrolls or presses.
// id may be a string (always prefixed `j3:scroll:${id}`, including an empty string)
// or a function resolved on every read and write where an empty function result ("")
// keeps nothing. The returned restore also carries reread (for a changed key) and
// save (to snapshot the latest scroll position before unmount or key release).
const RETRY = 1500;
export function useScrollMemory(
  id: string | (() => string),
  target: Readonly<Ref<HTMLElement | null | undefined>>,
  routerKey?: () => string,
  onApply?: () => void,
) {
  let element: HTMLElement | null = null;
  let snapshot = () => {};
  const shown = () => (element?.isConnected ? { top: element.scrollTop, left: element.scrollLeft } : undefined);
  const entry = useEntry<Position>(typeof id === "string" ? `j3:scroll:${id}` : () => (id() ? `j3:scroll:${id()}` : ""), (data) => ({
    top: record(data) && finite(data.top) ? data.top : 0,
    left: record(data) && finite(data.left) ? data.left : 0,
  }), routerKey, { current: shown });
  // A kept-alive element is detached while inactive; show its position again on return.
  onActivated(() => entry.read());
  onMounted(() => watch(target, (next, _, cleanup) => {
    element = next ?? null;
    if (!next) return;
    const el = next;
    let applied: Position | undefined;
    let appliedState: Position | undefined;
    let appliedTarget: EntryTarget | null = null;
    let frame = 0;
    const cancel = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const stop = watch(entry.state, (state) => {
      cancel();
      const { top, left } = state;
      const started = performance.now();
      const apply = () => {
        frame = 0;
        const before = { top: el.scrollTop, left: el.scrollLeft };
        el.scrollTop = top;
        el.scrollLeft = left;
        // A smaller pane can clamp either axis. Remember what the browser
        // applied so its queued scroll event cannot overwrite the shared value.
        applied = { top: el.scrollTop, left: el.scrollLeft };
        appliedState = state;
        appliedTarget = entry.target();
        if (applied.top !== before.top || applied.left !== before.left) onApply?.();
        const reached = Math.abs(applied.top - top) < 2 && Math.abs(applied.left - left) < 2;
        if (!reached && el.isConnected && performance.now() - started < RETRY) frame = requestAnimationFrame(() => el.isConnected && apply());
      };
      apply();
    }, { immediate: true, flush: "post" });
    const onScroll = () => {
      if (!applied || !appliedState) return;
      // Do not save a departing DOM offset onto the destination while a post-flush restore is queued.
      if (appliedState !== entry.state.value) return;
      const { scrollTop: top, scrollLeft: left } = el;
      if (top === applied.top && left === applied.left) return;
      cancel();
      const next = {
        top: top === applied.top ? appliedState.top : top,
        left: left === applied.left ? appliedState.left : left,
      };
      entry.save(next);
      applied = { top, left };
      appliedState = entry.state.value;
      appliedTarget = entry.target();
    };
    const releaseSnapshot = () => {
      if (!applied || !appliedState || !appliedTarget) return;
      const { scrollTop: top, scrollLeft: left } = el;
      if (top === applied.top && left === applied.left) return;
      cancel();
      const next = {
        top: top === applied.top ? appliedState.top : top,
        left: left === applied.left ? appliedState.left : left,
      };
      entry.saveFor(appliedTarget, next);
      applied = { top, left };
      appliedState = next;
    };
    snapshot = releaseSnapshot;
    const inputs = ["wheel", "pointerdown", "keydown", "touchstart"] as const;
    el.addEventListener("scroll", onScroll, { passive: true });
    for (const type of inputs) el.addEventListener(type, cancel, { passive: true });
    cleanup(() => {
      snapshot = () => {};
      element = null;
      stop();
      cancel();
      el.removeEventListener("scroll", onScroll);
      for (const type of inputs) el.removeEventListener(type, cancel);
    });
  }, { immediate: true }));
  return Object.assign(entry.restore, { reread: entry.read, save: () => snapshot() });
}
