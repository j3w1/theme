import { onActivated, onMounted, onBeforeUnmount, onUpdated, shallowRef, watch, type Ref } from "vue";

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

type Navigation = EventTarget & { currentEntry?: { key: string } };
const navigationApi = () => (window as Window & { navigation?: Navigation }).navigation;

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
let pendingEntry: EntryIdentity | undefined;
let pendingUrgent = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let listening = false;

const primitiveTag = (entry: unknown) => `${window.location.href}\0${typeof entry}\0${String(entry)}`;
const entryId = (): unknown => {
  const navKey = navigationApi()?.currentEntry?.key;
  if (navKey) return navKey;
  const state = window.history.state;
  if (state !== null && typeof state === "object") return state;
  return primitiveTag(state);
};

// Our own replaceState writes (and app-owned replaceState spreads on the same entry) produce a new
// history.state object for the same entry. Track those transitions so entry identity, canonical roots,
// and fallback owners follow the current object.
const aliases = new WeakMap<object, object>();
const roots = new WeakMap<object, object>();
function latestState(entry: unknown): unknown {
  let cur = entry;
  while (cur !== null && typeof cur === "object" && aliases.has(cur)) cur = aliases.get(cur);
  return cur;
}
function canonicalState(entry: unknown): unknown {
  return entry !== null && typeof entry === "object" ? (roots.get(entry) ?? entry) : entry;
}
function linkAliasState(from: object, to: object) {
  if (from === to || latestState(to) === from) return;
  aliases.set(from, to);
  roots.set(to, roots.get(from) ?? from);
  const carry = fallback.get(from);
  if (carry) {
    const dest = fallback.get(to) ?? new Map<string, unknown>();
    for (const [k, v] of carry) if (!dest.has(k)) dest.set(k, v);
    fallback.set(to, dest);
    fallback.delete(from);
  }
}

let inPopstate = false;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    inPopstate = true;
    queueMicrotask(() => { inPopstate = false; });
  });
}

interface EntryIdentity {
  navKey: string | undefined;
  state: unknown;
  href: string;
  length: number;
  key: string;
  hasKey: boolean;
  valueJson: string | undefined;
}

interface EntryTarget {
  entry: EntryIdentity;
  owner: object;
  field: string;
}

function snapshotEntry(key: string): EntryIdentity {
  const navKey = navigationApi()?.currentEntry?.key;
  const state = window.history.state;
  const hasKey = !!key && record(state) && key in state;
  return {
    navKey,
    state: navKey ? navKey : (state !== null && typeof state === "object" ? state : primitiveTag(state)),
    href: window.location.href,
    length: window.history.length,
    key,
    hasKey,
    valueJson: hasKey ? JSON.stringify(state[key]) : undefined,
  };
}

function sameEntry(target: EntryIdentity, link = false): boolean {
  const navKey = navigationApi()?.currentEntry?.key;
  if (target.navKey || navKey) return !!target.navKey && target.navKey === navKey;
  const state = window.history.state;
  const current = state !== null && typeof state === "object" ? state : primitiveTag(state);
  const tracked = latestState(target.state);
  const sameHref = window.location.href === target.href;
  const sameLength = window.history.length === target.length;
  if (tracked === current) return sameHref && sameLength;
  // An app-owned replaceState on the same entry (e.g. history.replaceState({ ...history.state, flag: true }, ""))
  // creates a new plain state object at the same URL and history length while keeping our stored key intact.
  if (sameHref && sameLength && record(state)) {
    const preserved = target.hasKey
      ? target.key in state && JSON.stringify(state[target.key]) === target.valueJson
      : !(target.key && target.key in state);
    if (preserved) {
      if (link && tracked !== null && typeof tracked === "object") {
        linkAliasState(tracked, state);
      }
      return true;
    }
  }
  return false;
}

function refersToCurrentEntry(target: EntryIdentity): boolean {
  const navKey = navigationApi()?.currentEntry?.key;
  if (target.navKey || navKey) return !!target.navKey && target.navKey === navKey;
  if (window.location.href !== target.href) return false;
  const state = window.history.state;
  const current = state !== null && typeof state === "object" ? state : primitiveTag(state);
  if (latestState(target.state) === current) return true;
  return target.hasKey && record(state) && target.key in state && JSON.stringify(state[target.key]) === target.valueJson;
}

function currentOwner(target: EntryTarget): object {
  return target.owner === target.entry.state ? (latestState(target.owner) as object) : target.owner;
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
  const entry = pendingEntry;
  pending.clear();
  pendingEntry = undefined;
  const state = window.history.state;
  // The entry changed before the write went out: keep the values for that entry
  // in the document cache instead of writing them onto the new one.
  if (!entry || !sameEntry(entry, true) || !(state == null || record(state))) {
    for (const [, { owner, field, value }] of writes) {
      const liveOwner = entry && owner === entry.state ? (latestState(owner) as object) : owner;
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
  if (state !== null && typeof state === "object" && stored !== null && typeof stored === "object") {
    linkAliasState(state, stored);
  }
  for (const [key, { owner, field, value }] of writes) {
    const liveOwner = owner === state && stored !== null && typeof stored === "object" ? stored : owner;
    if (record(stored) && JSON.stringify(stored[key]) === JSON.stringify(value)) {
      fallback.get(owner)?.delete(field);
      fallback.get(liveOwner)?.delete(field);
    } else {
      remember(liveOwner, field, value);
    }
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
  current?: (hasStored: boolean) => T | undefined;
  /** Called when a non-traversal entry change (e.g. push) moves the active entry forward. */
  onPush?: (atPushTime: boolean) => void;
}

// name may be a function: the key is resolved on every read and write, and an
// empty key reads and writes nothing.
function useEntry<T>(name: string | (() => string), parse: (value: unknown) => T, routerKey?: () => string, options: EntryOptions<T> = {}) {
  const value = shallowRef<T>(parse(null));
  const stored = shallowRef(false);
  let mounted = false;
  const keyOf = () => (typeof name === "string" ? name : name());
  // Where this caller last read or wrote, to keep what it showed there on leaving.
  let seen: EntryTarget | null = null;
  const visitedObjects = new WeakSet<object>();
  const visitedPrimitives = new Set<string>();
  const markVisited = (entry: unknown) => {
    const root = canonicalState(entry);
    if (root !== null && typeof root === "object") visitedObjects.add(root);
    else visitedPrimitives.add(String(root));
  };
  const hasVisited = (entry: unknown) => {
    const root = canonicalState(entry);
    if (root !== null && typeof root === "object") return visitedObjects.has(root);
    return visitedPrimitives.has(String(root));
  };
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
    const currentEntry = entryId();
    seen = { entry: snapshotEntry(key), owner, field };
    markVisited(currentEntry);
    const waiting = pending.get(key);
    if (waiting && pendingEntry && sameEntry(pendingEntry)) {
      stored.value = true;
      value.value = parse(waiting.value);
      return;
    }
    const cached = fallback.get(owner)?.get(field);
    const persisted = record(state) ? state[key] : undefined;
    const raw = cached !== undefined ? cached : persisted;
    stored.value = record(raw);
    value.value = parse(raw ?? null);
    // Promote a document-cache fallback into history.state once this same entry is active and writable,
    // so snapshots saved while departing the entry survive a full reload.
    if (cached !== undefined && (state == null || record(state))) {
      const clean = value.value;
      if (JSON.stringify(persisted) !== JSON.stringify(clean)) {
        if (pending.size && pendingEntry && !sameEntry(pendingEntry)) flush();
        if (!pending.size) pendingEntry = snapshotEntry(key);
        pending.set(key, { value: clean, owner, field });
        schedule(!!options.urgent);
        const afterState = window.history.state;
        const afterAddr = cacheAddress(key, afterState, routerKey);
        const afterEntry = entryId();
        seen = { entry: snapshotEntry(key), owner: afterAddr.owner, field: afterAddr.field };
        markVisited(afterEntry);
      } else {
        fallback.get(owner)?.delete(field);
      }
    }
  }
  function save(next: T) {
    const key = keyOf();
    if (!mounted || !key) return;
    const clean = parse(next);
    if (pending.size && pendingEntry && !sameEntry(pendingEntry)) flush();
    if (!pending.size) pendingEntry = snapshotEntry(key);
    const { owner, field } = cacheAddress(key, window.history.state, routerKey);
    seen = { entry: snapshotEntry(key), owner, field };
    markVisited(entryId());
    pending.set(key, { value: clean, owner, field });
    stored.value = true;
    value.value = clean;
    schedule(!!options.urgent);
    const afterState = window.history.state;
    const afterAddr = cacheAddress(key, afterState, routerKey);
    seen = { entry: snapshotEntry(key), owner: afterAddr.owner, field: afterAddr.field };
    markVisited(entryId());
    window.dispatchEvent(new CustomEvent(changed, { detail: key }));
  }
  function target(): EntryTarget | null {
    return seen ? { ...seen } : null;
  }
  function isPushedFrom(dest: EntryTarget): boolean {
    if (inPopstate || navigationApi()) return false;
    if (sameEntry(dest.entry)) return false;
    return !hasVisited(entryId());
  }
  // Bind a snapshot to the specific entry whose state the DOM still shows, so a
  // release right after traversal never overwrites the destination entry.
  function saveFor(dest: EntryTarget, next: T) {
    const key = keyOf();
    if (!mounted || !key) return;
    const clean = parse(next);
    if (!inPopstate && sameEntry(dest.entry, true)) {
      save(clean);
      return;
    }
    // If dest refers to the active entry (e.g. an unobserved push followed by Back to dest),
    // the DOM offset cannot be confirmed as belonging to dest, so do not overwrite it.
    if (refersToCurrentEntry(dest.entry)) return;
    if (pending.size && pendingEntry && !sameEntry(pendingEntry)) flush();
    remember(currentOwner(dest), dest.field, clean);
  }
  // Leaving an entry, even one this caller never wrote (a push it stayed on),
  // keeps what it showed there in the document, so a traversal back finds it.
  function keep(owner: object, field: string) {
    const live = options.current?.(stored.value);
    if (live !== undefined) remember(owner, field, parse(live));
  }
  const left = (event: Event) => {
    const navEvent = event as Event & { from?: { key: string }; navigationType?: string | null };
    const from = navEvent.from;
    const key = keyOf();
    const currentKey = navigationApi()?.currentEntry?.key;
    if (!key || !from || from.key === currentKey) return;
    keep(window, JSON.stringify([key, from.key]));
    const isNonTraverse = navEvent.navigationType ? navEvent.navigationType !== "traverse" : !hasVisited(currentKey);
    if (isNonTraverse) {
      if (pending.size && pendingEntry && !sameEntry(pendingEntry)) flush();
      const state = window.history.state;
      const { owner, field } = cacheAddress(key, state, routerKey);
      const currentEntry = entryId();
      seen = { entry: snapshotEntry(key), owner, field };
      markVisited(currentEntry);
      stored.value = record(state) && record(state[key]);
      options.onPush?.(true);
    }
  };
  function syncPush() {
    if (navigationApi() || inPopstate || !mounted) return;
    const key = keyOf();
    if (!key || !seen) return;
    if (sameEntry(seen.entry, true)) return;
    const currentEntry = entryId();
    if (hasVisited(currentEntry)) return;
    keep(currentOwner(seen), seen.field);
    if (pending.size && pendingEntry && !sameEntry(pendingEntry)) flush();
    const state = window.history.state;
    const { owner, field } = cacheAddress(key, state, routerKey);
    seen = { entry: snapshotEntry(key), owner, field };
    markVisited(currentEntry);
    stored.value = record(state) && record(state[key]);
    options.onPush?.(false);
  }
  // Without the Navigation API only an entry this caller last read or wrote is known.
  const traverse = () => {
    if (!navigationApi() && seen && !sameEntry(seen.entry) && !refersToCurrentEntry(seen.entry)) {
      keep(currentOwner(seen), seen.field);
    }
    read();
  };
  const sync = (event: Event) => {
    if ((event as CustomEvent).detail === keyOf()) read();
  };
  let navTarget: Navigation | undefined;
  onMounted(() => {
    mounted = true;
    read();
    window.addEventListener(changed, sync);
    window.addEventListener("popstate", traverse);
    window.addEventListener("pageshow", read);
    if (options.current) {
      navTarget = navigationApi();
      navTarget?.addEventListener("currententrychange", left);
    }
  });
  onBeforeUnmount(() => {
    mounted = false;
    window.removeEventListener(changed, sync);
    window.removeEventListener("popstate", traverse);
    window.removeEventListener("pageshow", read);
    navTarget?.removeEventListener("currententrychange", left);
    navTarget = undefined;
  });
  // Only call restore after pushState. Unlike traversal it starts fresh,
  // even if a router spread the previous entry into the new one.
  return { state: value, stored, save, saveFor, target, isPushedFrom, syncPush, read, restore: () => save(parse(null)) };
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
  let snapshot = () => {};
  let retarget: (atPushTime: boolean) => void = () => {};
  let capture: (hasStored: boolean) => Position | undefined = () => undefined;
  const entry = useEntry<Position>(typeof id === "string" ? `j3:scroll:${id}` : () => (id() ? `j3:scroll:${id()}` : ""), (data) => ({
    top: record(data) && finite(data.top) ? data.top : 0,
    left: record(data) && finite(data.left) ? data.left : 0,
  }), routerKey, { current: (hasStored) => capture(hasStored), onPush: (atPushTime) => retarget(atPushTime) });
  // A kept-alive element is detached while inactive; show its position again on return.
  onActivated(() => entry.read());
  // Detect history pushes at Vue update flush without patching History.prototype.pushState.
  onUpdated(() => entry.syncPush());
  onMounted(() => watch(target, (next, _, cleanup) => {
    if (!next) return;
    const el = next;
    let applied: Position | undefined;
    let appliedState: Position | undefined;
    let appliedRef: Position | undefined;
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
        appliedRef = state;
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
      if (appliedRef !== entry.state.value) return;
      const { scrollTop: top, scrollLeft: left } = el;
      if (top === applied.top && left === applied.left) return;
      cancel();
      const pushed = !!appliedTarget && entry.isPushedFrom(appliedTarget);
      const next = pushed
        ? { top, left }
        : {
            top: top === applied.top ? appliedState.top : top,
            left: left === applied.left ? appliedState.left : left,
          };
      entry.save(next);
      applied = { top, left };
      appliedState = entry.state.value;
      appliedRef = entry.state.value;
      appliedTarget = entry.target();
    };
    const releaseSnapshot = () => {
      if (!applied || !appliedState || !appliedTarget) return;
      const { scrollTop: top, scrollLeft: left } = el;
      if (top === applied.top && left === applied.left) return;
      cancel();
      const pushed = !inPopstate && appliedRef === entry.state.value && entry.isPushedFrom(appliedTarget);
      const next = pushed
        ? { top, left }
        : {
            top: top === applied.top ? appliedState.top : top,
            left: left === applied.left ? appliedState.left : left,
          };
      if (pushed) entry.save(next);
      else entry.saveFor(appliedTarget, next);
      applied = { top, left };
      appliedState = pushed ? entry.state.value : next;
      if (pushed) {
        appliedRef = entry.state.value;
        appliedTarget = entry.target();
      }
    };
    capture = (hasStored: boolean) => {
      if (!el.isConnected || !applied || !appliedState) return undefined;
      // Do not capture a departing DOM offset while a post-flush restore is queued.
      if (appliedRef !== entry.state.value) return undefined;
      const { scrollTop: top, scrollLeft: left } = el;
      const moved = top !== applied.top || left !== applied.left;
      const logical = {
        top: top === applied.top ? appliedState.top : top,
        left: left === applied.left ? appliedState.left : left,
      };
      if (moved) return logical;
      // Preserve a retained pane's non-zero logical position on a fresh pushed entry that has not been stored yet.
      if (!hasStored && (logical.top !== 0 || logical.left !== 0)) return logical;
      return undefined;
    };
    snapshot = releaseSnapshot;
    retarget = (atPushTime: boolean) => {
      cancel();
      appliedTarget = entry.target();
      if (applied && appliedState && appliedRef === entry.state.value) {
        if (atPushTime) {
          const { scrollTop: top, scrollLeft: left } = el;
          const logical = {
            top: top === applied.top ? appliedState.top : top,
            left: left === applied.left ? appliedState.left : left,
          };
          applied = { top, left };
          appliedState = logical;
        } else {
          // Drop any clamped logical offset from the departed entry without swallowing a pending real scroll.
          appliedState = { ...applied };
        }
      }
    };
    const inputs = ["wheel", "pointerdown", "keydown", "touchstart"] as const;
    el.addEventListener("scroll", onScroll, { passive: true });
    for (const type of inputs) el.addEventListener(type, cancel, { passive: true });
    cleanup(() => {
      snapshot = () => {};
      retarget = () => {};
      capture = () => undefined;
      stop();
      cancel();
      el.removeEventListener("scroll", onScroll);
      for (const type of inputs) el.removeEventListener(type, cancel);
    });
  }, { immediate: true }));
  return Object.assign(entry.restore, { reread: entry.read, save: () => snapshot() });
}
