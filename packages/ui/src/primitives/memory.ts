import { onActivated, onMounted, onBeforeUnmount, shallowRef, watch, type Ref } from "vue";

interface Sidebar {
  groups: readonly string[];
  current: string | null;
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
  if (entryId() !== pendingEntry || !(state == null || record(state))) {
    for (const [, { owner, field, value }] of writes) remember(owner, field, value);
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
      // A test environment can remove its document while this waits (#521); there is no history left to write to.
      if (typeof window !== "undefined") schedule(false);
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
  const hasStored = shallowRef(false);
  let mounted = false;
  const keyOf = () => (typeof name === "string" ? name : name());
  // Where this caller last read or wrote, to keep what it showed there on leaving.
  let seen: { entry: unknown; owner: object; field: string } | null = null;
  function read() {
    const key = keyOf();
    if (!mounted || !key) {
      hasStored.value = false;
      return;
    }
    const state = window.history.state;
    const { owner, field } = cacheAddress(key, state, routerKey);
    seen = { entry: entryId(), owner, field };
    const waiting = pending.get(key);
    if (waiting && entryId() === pendingEntry) {
      hasStored.value = true;
      value.value = parse(waiting.value);
      return;
    }
    const cached = fallback.get(owner)?.get(field);
    if (cached !== undefined) {
      hasStored.value = true;
      value.value = parse(cached);
      return;
    }
    const fromHistory = record(state) && Object.prototype.hasOwnProperty.call(state, key) ? state[key] : undefined;
    hasStored.value = fromHistory !== undefined;
    value.value = parse(fromHistory ?? null);
  }
  function save(next: T) {
    const key = keyOf();
    if (!mounted || !key) return;
    const clean = parse(next);
    if (pending.size && entryId() !== pendingEntry) flush();
    if (!pending.size) pendingEntry = entryId();
    const { owner, field } = cacheAddress(key, window.history.state, routerKey);
    seen = { entry: entryId(), owner, field };
    pending.set(key, { value: clean, owner, field });
    hasStored.value = true;
    value.value = clean;
    schedule(!!options.urgent);
    window.dispatchEvent(new CustomEvent(changed, { detail: key }));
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
    if (!navigationApi() && seen && seen.entry !== entryId()) keep(seen.owner, seen.field);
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
  return { state: value, hasStored, save, read, restore: () => save(parse(null)) };
}

export function useSidebarMemory(id: string, routerKey?: () => string) {
  return useEntry<Sidebar>(`j3:sidebar:${id}`, (data) => {
    const item = record(data) ? data : {};
    return {
      groups: Array.isArray(item.groups) ? item.groups.filter((g): g is string => typeof g === "string") : [],
      current: typeof item.current === "string" ? item.current : null,
      top: finite(item.top) ? item.top : 0,
    };
  }, routerKey, { urgent: true });
}

// onApply lets a caller tell that scroll event apart from one the reader caused.
// Content can arrive after mount, so a position the element cannot reach yet
// is retried each frame for up to 1.5 s, until the reader scrolls or presses.
// id may be a function, resolved on every read and write; an empty id keeps
// nothing. The returned restore also carries reread, for a changed key.
const RETRY = 1500;
export function useScrollMemory(
  id: string | (() => string),
  target: Readonly<Ref<HTMLElement | null | undefined>>,
  routerKey?: () => string,
  onApply?: () => void,
) {
  let element: HTMLElement | null = null;
  // The pane is too short, or has no box, for the place stored under its key (#582). Only then this memory waits for it
  // to grow, and leaving keeps the stored place, unless the reader scrolls first.
  let short = false;
  const shown = () => {
    if (!element?.isConnected) return undefined;
    return short ? entry.state.value : { top: element.scrollTop, left: element.scrollLeft };
  };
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
    let applied: Position;
    let frame = 0;
    let boxed = true;
    let anchor = "";
    const cancel = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const grown = () => {
      if (!short || !el.isConnected) return;
      if (!entry.hasStored.value) wait(false);
      // A scroll in the same task as the growth has not reported itself yet.
      save();
      if (short) place();
    };
    const sizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(grown);
    const observe = () => {
      sizes?.disconnect();
      for (const box of [el, ...el.children]) sizes?.observe(box);
    };
    const rows = new MutationObserver(() => {
      observe();
      grown();
    });
    const wait = (next: boolean) => {
      if (short === next) return;
      short = next;
      if (next) {
        // Rows that load above what is visible must not move the pane.
        anchor = el.style.overflowAnchor;
        el.style.overflowAnchor = "none";
        observe();
        rows.observe(el, { childList: true, subtree: true });
      } else {
        el.style.overflowAnchor = anchor;
        sizes?.disconnect();
        rows.disconnect();
      }
    };
    /** Shows the stored place as far as the pane reaches. */
    const place = () => {
      const { top, left } = entry.state.value;
      const before = { top: el.scrollTop, left: el.scrollLeft };
      el.scrollTop = top;
      el.scrollLeft = left;
      // A smaller pane can clamp either axis. Remember what the browser
      // applied so its queued scroll event cannot overwrite the shared value.
      applied = { top: el.scrollTop, left: el.scrollLeft };
      boxed = !el.isConnected || el.getClientRects().length > 0;
      if (applied.top !== before.top || applied.left !== before.left) onApply?.();
      const reached = Math.abs(applied.top - top) < 2 && Math.abs(applied.left - left) < 2;
      wait(!reached && entry.hasStored.value);
      return reached;
    };
    const stop = watch(entry.state, () => {
      cancel();
      const started = performance.now();
      const apply = () => {
        frame = 0;
        if (!place() && el.isConnected && performance.now() - started < RETRY) frame = requestAnimationFrame(() => el.isConnected && apply());
      };
      apply();
    }, { immediate: true, flush: "post" });
    const save = () => {
      const { scrollTop: top, scrollLeft: left } = el;
      if (top === applied.top && left === applied.left) return;
      // The browser moved the pane: it had no box, or its content shrank further.
      const cut = el.scrollHeight > 0 && top <= applied.top && left <= applied.left
        && (top === applied.top || top >= el.scrollHeight - el.clientHeight - 1)
        && (left === applied.left || left >= el.scrollWidth - el.clientWidth - 1);
      if (short && (!boxed || cut)) {
        place();
        return;
      }
      cancel();
      wait(false);
      entry.save({
        top: top === applied.top ? entry.state.value.top : top,
        left: left === applied.left ? entry.state.value.left : left,
      });
    };
    const inputs = ["wheel", "pointerdown", "keydown", "touchstart"] as const;
    el.addEventListener("scroll", save, { passive: true });
    for (const type of inputs) el.addEventListener(type, cancel, { passive: true });
    cleanup(() => {
      element = null;
      stop();
      cancel();
      el.removeEventListener("scroll", save);
      // Leaving after this still keeps the stored place: only the observers and the inline style go.
      const kept = short;
      wait(false);
      short = kept;
      for (const type of inputs) el.removeEventListener(type, cancel);
    });
  }, { immediate: true }));
  return Object.assign(entry.restore, { reread: entry.read, restored: entry.hasStored });
}

export interface MessageScrollAnchor {
  rowKey: string;
  index: number;
  offsetInRow: number;
  below: boolean;
  top: number;
}

/**
 * Persists a lightweight message-list viewport anchor keyed by scrollKey alongside the
 * shared history/fallback entry budget so tall variable-height windowed threads restore
 * to the exact saved message without raw-pixel clamping loss (a4.3).
 */
export function useMessageAnchorMemory(
  id: string | (() => string),
  current?: () => MessageScrollAnchor | undefined,
  routerKey?: () => string,
) {
  return useEntry<MessageScrollAnchor | null>(
    typeof id === "string" ? `j3:msg-anchor:${id}` : () => (id() ? `j3:msg-anchor:${id()}` : ""),
    (data) => {
      if (!record(data) || typeof data.rowKey !== "string" || !data.rowKey) return null;
      return {
        rowKey: data.rowKey,
        index: finite(data.index) ? Math.max(0, Math.floor(data.index)) : 0,
        offsetInRow: finite(data.offsetInRow) ? Math.max(0, data.offsetInRow) : 0,
        below: Boolean(data.below),
        top: finite(data.top) ? Math.max(0, data.top) : 0,
      };
    },
    routerKey,
    { current },
  );
}
