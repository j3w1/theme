import { onActivated, onMounted, onBeforeUnmount, shallowRef, watch, type Ref } from "vue";

interface Sidebar {
  groups: readonly string[];
  current: string | null;
  top: number;
}
interface SidebarNavState {
  groups: readonly string[];
  current: string | number | null;
  top: number;
}
interface Position { top: number; left: number }

const changed = "j3:entry-change";
const json = JSON.stringify;
const isObj = (v: unknown): v is object => v !== null && typeof v === "object";
const record = (v: unknown): v is Record<string, unknown> => isObj(v) && Object.getPrototypeOf(v) === Object.prototype;
const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);

type Navigation = EventTarget & { currentEntry?: { key: string } };
const navApi = () => (window as Window & { navigation?: Navigation }).navigation;
const navKeyOf = () => navApi()?.currentEntry?.key;

// Opaque router state cannot be extended. Prefer navigation or router keys.
// Without either key, browsers that clone opaque objects get per-clone memory.
// Repeated primitive values at one URL also need a key to distinguish visits.
// This fallback lives only in the document and cannot survive a full reload.
const fallback = new WeakMap<object, Map<string, unknown>>();

function cacheAddress(key: string, state: unknown, routerKey?: () => string): readonly [object, string] {
  const id = navKeyOf() || routerKey?.();
  if (id) return [window, json([key, id])];
  if (isObj(state)) return [state, key];
  return [window, json([key, location.href, typeof state, String(state)])];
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
type Pending = readonly [unknown, object, string, ownerKey?: string];
const pending = new Map<string, Pending>();
let pendingEntry: unknown;
let pendingUrgent = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let listening = false;

const rawToken = (state = history.state, navKey = navKeyOf()): unknown =>
  navKey || (isObj(state) ? state : `${location.href}\0${typeof state}\0${String(state)}`);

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
  const state = history.state;
  // The entry changed before the write went out: keep the values for that entry
  // in the document cache instead of writing them onto the new one.
  if (rawToken(state) !== entry || !(state == null || record(state))) {
    for (const [, [value, owner, field]] of writes) {
      if (field) remember(owner, field, value);
    }
    return;
  }
  const next: Record<string, unknown> = { ...state };
  for (const [key, [value]] of writes) {
    if (value === undefined) delete next[key];
    else next[key] = value;
  }
  try {
    history.replaceState(next, "");
  } catch {
    // Handled below like a dropped write.
  }
  const stored = history.state;
  for (const [key, [value, owner, field, tag]] of writes) {
    if (!field) continue;
    const liveOwner = owner === state && isObj(stored) ? stored : owner;
    if (record(stored) && (!tag || stored[tag] === entry) && json(stored[key]) === json(value)) {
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

// name may be a function: the key is resolved on every read and write, and an
// empty key reads and writes nothing.
function useEntry<T>(
  name: string | (() => string),
  parse: (value: unknown) => T,
  routerKey?: () => string,
  urgent = false,
  current?: () => T | undefined,
) {
  const value = shallowRef<T>(parse(null));
  const hasStored = shallowRef(false);
  let mounted = false;
  const keyOf = () => (typeof name === "string" ? name : name());
  // Where this caller last read or wrote, to keep what it showed there on leaving.
  let seen: readonly [unknown, object, string] | null = null;
  function read() {
    const key = keyOf();
    if (!mounted) return;
    if (!key) {
      hasStored.value = false;
      value.value = parse(null);
      seen = null;
      return;
    }
    const state = history.state;
    const [owner, field] = cacheAddress(key, state, routerKey);
    seen = [rawToken(state), owner, field];
    const waiting = pending.get(key);
    if (waiting && rawToken(state) === pendingEntry) {
      hasStored.value = waiting[0] !== undefined;
      value.value = parse(waiting[0] ?? null);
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
    if (pending.size && rawToken() !== pendingEntry) flush();
    if (!pending.size) pendingEntry = rawToken();
    const [owner, field] = cacheAddress(key, history.state, routerKey);
    seen = [rawToken(), owner, field];
    pending.set(key, [clean, owner, field]);
    hasStored.value = true;
    value.value = clean;
    schedule(urgent);
    const after = history.state;
    const [afterOwner, afterField] = cacheAddress(key, after, routerKey);
    seen = [rawToken(after), afterOwner, afterField];
    window.dispatchEvent(new CustomEvent(changed, { detail: key }));
  }
  // Leaving an entry, even one this caller never wrote (a push it stayed on),
  // keeps what it showed there in the document, so a traversal back finds it.
  function keep(owner: object, field: string) {
    const live = current?.();
    if (live !== undefined) remember(owner, field, parse(live));
  }
  const left = (event: Event) => {
    const from = (event as Event & { from?: { key: string } }).from;
    const key = keyOf();
    if (key && from && from.key !== navKeyOf()) keep(window, json([key, from.key]));
  };
  // Without the Navigation API only an entry this caller last read or wrote is known.
  const traverse = () => {
    if (!navApi() && seen && seen[0] !== rawToken()) keep(seen[1], seen[2]);
    read();
  };
  const sync = (event: Event) => {
    if ((event as CustomEvent).detail === keyOf()) read();
  };
  const events: readonly [string, EventListener][] = [[changed, sync], ["popstate", traverse], ["pageshow", read]];
  let navTarget: Navigation | undefined;
  onMounted(() => {
    mounted = true;
    read();
    for (const [t, fn] of events) window.addEventListener(t, fn);
    if (current) (navTarget = navApi())?.addEventListener("currententrychange", left);
  });
  onBeforeUnmount(() => {
    mounted = false;
    for (const [t, fn] of events) window.removeEventListener(t, fn);
    navTarget?.removeEventListener("currententrychange", left);
    navTarget = undefined;
  });
  // Only call restore after pushState. Unlike traversal it starts fresh,
  // even if a router spread the previous entry into the new one.
  return { state: value, hasStored, save, read, restore: () => save(parse(null)) };
}

const parseSidebar = (data: unknown): Sidebar => {
  const item = record(data) ? data : {};
  return {
    groups: Array.isArray(item.groups) ? item.groups.filter((g): g is string => typeof g === "string") : [],
    current: typeof item.current === "string" ? item.current : null,
    top: finite(item.top) ? item.top : 0,
  };
};

const parseSidebarNav = (data: unknown): SidebarNavState => {
  const item = record(data) ? data : {};
  return {
    groups: Array.isArray(item.groups) ? item.groups.filter((g): g is string => typeof g === "string") : [],
    current: typeof item.current === "string" || finite(item.current) ? item.current : null,
    top: finite(item.top) ? item.top : 0,
  };
};

// id may be a string or a function. A string id always prefixes `j3:sidebar:${id}` (including an empty string,
// leaving string calls unchanged). A function id is resolved on every read and write, and an empty function
// result ("") resolves to "" so nothing is read or kept.
export function useSidebarMemory(id: string | (() => string), routerKey?: () => string) {
  return useEntry<Sidebar>(typeof id === "string" ? `j3:sidebar:${id}` : () => (id() ? `j3:sidebar:${id()}` : ""), parseSidebar, routerKey, true);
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
  const shown = () => (element?.isConnected ? { top: element.scrollTop, left: element.scrollLeft } : undefined);
  const entry = useEntry<Position>(typeof id === "string" ? `j3:scroll:${id}` : () => (id() ? `j3:scroll:${id()}` : ""), (data) => ({
    top: record(data) && finite(data.top) ? data.top : 0,
    left: record(data) && finite(data.left) ? data.left : 0,
  }), routerKey, false, shown);
  // A kept-alive element is detached while inactive; show its position again on return.
  onActivated(() => entry.read());
  onMounted(() => watch(target, (next, _, cleanup) => {
    element = next ?? null;
    if (!next) return;
    const el = next;
    let applied: Position;
    let frame = 0;
    const cancel = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const stop = watch(entry.state, ({ top, left }) => {
      cancel();
      const started = performance.now();
      const apply = () => {
        frame = 0;
        const before = { top: el.scrollTop, left: el.scrollLeft };
        el.scrollTop = top;
        el.scrollLeft = left;
        // A smaller pane can clamp either axis. Remember what the browser
        // applied so its queued scroll event cannot overwrite the shared value.
        applied = { top: el.scrollTop, left: el.scrollLeft };
        if (applied.top !== before.top || applied.left !== before.left) onApply?.();
        const reached = Math.abs(applied.top - top) < 2 && Math.abs(applied.left - left) < 2;
        if (!reached && el.isConnected && performance.now() - started < RETRY) frame = requestAnimationFrame(() => el.isConnected && apply());
      };
      apply();
    }, { immediate: true, flush: "post" });
    const save = () => {
      const { scrollTop: top, scrollLeft: left } = el;
      if (top === applied.top && left === applied.left) return;
      cancel();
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
    false,
    current,
  );
}

// Navigation-API-only scroll and disclosure memory for J3SidebarNav (shell.sidebar).
// On hosts without the Navigation API (no window.navigation.currentEntry.key), nothing is
// captured, written, restored or promoted; History-only memory is tracked in #452.
type NavTarget = readonly [string, string];

export function useSidebarScrollMemory(
  id: string | (() => string),
  target: Readonly<Ref<HTMLElement | null | undefined>>,
  currentSidebar?: (ensureActiveBranch?: boolean) => SidebarNavState | undefined,
  onPush?: (navKey: string, fragment: boolean) => void,
) {
  const parse = (data: unknown): Position => ({
    top: record(data) && finite(data.top) ? data.top : 0,
    left: record(data) && finite(data.left) ? data.left : 0,
  });
  const rawId = () => (typeof id === "string" ? id : id());
  const keyOf = () => {
    const k = rawId();
    return typeof id === "string" ? `j3:scroll:${k}` : (k ? `j3:scroll:${k}` : "");
  };
  const sidebarKeyOf = () => {
    const k = rawId();
    return typeof id === "string" ? `j3:sidebar:${k}` : (k ? `j3:sidebar:${k}` : "");
  };
  const value = shallowRef<Position>(parse(null));
  const stored = shallowRef(false);
  const sidebarState = shallowRef<SidebarNavState>(parseSidebarNav(null));
  const sidebarStored = shallowRef(false);
  let mounted = false;
  let selfDispatch = false;
  let seen: NavTarget | null = null;
  let pendingPushNavKey: string | null = null;
  const visited = new Set<string>();
  const flushOther = () => {
    if (pending.size && rawToken() !== pendingEntry) flush();
  };
  let snapshot = () => {};
  let retarget = () => {};
  let syncTarget = () => {};
  let capture: (hasStored: boolean) => Position | undefined = () => undefined;
  // A router can copy history.state while the drawer is closed. Associate each
  // sidebar field with its own entry, even if a later deletion is throttled.
  // Older untagged records keep their original shape and remain readable.
  const ownerKey = (field: string) => `j3:entry:${field}`;
  function readField(state: unknown, field: string, entry: string) {
    if (!record(state)) return undefined;
    const owner = state[ownerKey(field)];
    return owner === undefined || owner === entry ? state[field] : undefined;
  }
  const queueWrite = (storageKey: string, clean: unknown, field: string, urgent: boolean) => {
    const navKey = navKeyOf();
    if (!navKey) return;
    flushOther();
    if (!pending.size) pendingEntry = navKey;
    pending.set(storageKey, [clean, window, field, ownerKey(storageKey)]);
    pending.set(ownerKey(storageKey), [navKey, window, ""]);
    schedule(urgent);
  };
  const notify = (detail: string) => {
    selfDispatch = true;
    try {
      window.dispatchEvent(new CustomEvent(changed, { detail }));
    } finally {
      selfDispatch = false;
    }
  };
  const enterPush = (key: string, navKey: string) => {
    const gKey = sidebarKeyOf();
    const field = json([key, navKey]);
    seen = [navKey, field];
    visited.add(navKey);
    pendingPushNavKey = navKey;
    const state = history.state;
    const copiedScroll = record(state) && Object.prototype.hasOwnProperty.call(state, key);
    const copiedSidebar = Boolean(gKey && record(state) && Object.prototype.hasOwnProperty.call(state, gKey));
    stored.value = false;
    sidebarStored.value = false;
    if (copiedScroll || copiedSidebar) {
      flushOther();
      if (!pending.size) pendingEntry = navKey;
      for (const field of [copiedScroll && key, copiedSidebar && gKey]) {
        if (!field) continue;
        pending.set(field, [undefined, window, ""]);
        pending.set(ownerKey(field), [undefined, window, ""]);
      }
      schedule(true);
    }
    retarget();
    onPush?.(navKey, false);
  };
  function read() {
    const key = keyOf();
    const gKey = sidebarKeyOf();
    const navKey = navKeyOf();
    if (!mounted || !navKey) return;
    pendingPushNavKey = null;
    if (!key) {
      stored.value = false;
      value.value = parse(null);
      sidebarStored.value = false;
      sidebarState.value = parseSidebarNav(null);
      seen = null;
      return;
    }
    const field = json([key, navKey]);
    seen = [navKey, field];
    visited.add(navKey);
    const state = history.state;
    const waiting = pending.get(key);
    const cached = fallback.get(window)?.get(field);
    const persisted = readField(state, key, navKey);
    if (waiting && rawToken(state) === pendingEntry) {
      stored.value = waiting[0] !== undefined;
      value.value = parse(waiting[0] ?? null);
    } else {
      const raw = cached !== undefined ? cached : persisted;
      stored.value = record(raw);
      value.value = parse(raw ?? null);
      // Promote a document-cache fallback into history.state once this entry is active and writable,
      // so snapshots saved while departing the entry survive a full reload.
      if (cached !== undefined && (state == null || record(state))) {
        if (json(persisted) !== json(value.value)) queueWrite(key, value.value, field, false);
        else fallback.get(window)?.delete(field);
      }
    }
    if (!gKey) {
      sidebarStored.value = false;
      sidebarState.value = parseSidebarNav(null);
      return;
    }
    const gField = json([gKey, navKey]);
    const gWaiting = pending.get(gKey);
    const gCached = fallback.get(window)?.get(gField);
    const liveState = history.state;
    const gPersisted = readField(liveState, gKey, navKey);
    if (gWaiting && rawToken(liveState) === pendingEntry) {
      sidebarStored.value = gWaiting[0] !== undefined;
      sidebarState.value = parseSidebarNav(gWaiting[0] ?? null);
    } else {
      const gRaw = gCached !== undefined ? gCached : gPersisted;
      sidebarStored.value = record(gRaw);
      sidebarState.value = parseSidebarNav(gRaw ?? null);
      if (gCached !== undefined && (liveState == null || record(liveState))) {
        if (json(gPersisted) !== json(sidebarState.value)) queueWrite(gKey, sidebarState.value, gField, true);
        else fallback.get(window)?.delete(gField);
      }
    }
  }
  function save(next: Position) {
    const key = keyOf();
    const navKey = navKeyOf();
    if (!mounted || !key || !navKey) return;
    const clean = parse(next);
    const field = json([key, navKey]);
    seen = [navKey, field];
    visited.add(navKey);
    stored.value = true;
    value.value = clean;
    queueWrite(key, clean, field, false);
    syncTarget();
    notify(key);
  }
  function saveSidebar(next: SidebarNavState) {
    const gKey = sidebarKeyOf();
    const navKey = navKeyOf();
    if (!mounted || !gKey || !navKey) return;
    const clean = parseSidebarNav(next);
    const gField = json([gKey, navKey]);
    pendingPushNavKey = null;
    sidebarStored.value = true;
    sidebarState.value = clean;
    queueWrite(gKey, clean, gField, true);
    notify(gKey);
  }
  function saveFor(dest: NavTarget, next: Position) {
    const key = keyOf();
    const navKey = navKeyOf();
    if (!mounted || !key || !navKey) return;
    const clean = parse(next);
    if (dest[0] === navKey) {
      save(clean);
      return;
    }
    flushOther();
    remember(window, dest[1], clean);
  }
  function keep(fromKey: string) {
    const key = keyOf();
    if (key) {
      const live = capture(stored.value);
      if (live !== undefined) remember(window, json([key, fromKey]), parse(live));
    }
    const gKey = sidebarKeyOf();
    if (gKey) {
      if (sidebarStored.value) {
        remember(window, json([gKey, fromKey]), sidebarState.value);
      } else if (pendingPushNavKey === fromKey) {
        const liveSidebar = currentSidebar?.(true);
        if (liveSidebar !== undefined) remember(window, json([gKey, fromKey]), parseSidebarNav(liveSidebar));
      }
    }
    if (pendingPushNavKey === fromKey) pendingPushNavKey = null;
  }
  function preserveSidebarOnRelease() {
    const gKey = sidebarKeyOf();
    const navKey = navKeyOf();
    if (!mounted || !gKey || !navKey || !sidebarStored.value) return;
    if (seen && seen[0] !== navKey) return;
    const state = history.state;
    const missing = (state == null || record(state))
      && !(record(state) && Object.prototype.hasOwnProperty.call(state, gKey))
      && !pending.has(gKey);
    if (missing) queueWrite(gKey, sidebarState.value, json([gKey, navKey]), true);
  }
  const left = (event: Event) => {
    const { from, navigationType } = event as Event & { from?: { key: string }; navigationType?: string | null };
    const key = keyOf();
    const currentKey = navKeyOf();
    if (!key || !from || !currentKey || from.key === currentKey) return;
    flushOther();
    keep(from.key);
    if (navigationType ? navigationType === "push" : !visited.has(currentKey)) enterPush(key, currentKey);
  };
  const sync = (event: Event) => {
    if (selfDispatch) return;
    const detail = (event as CustomEvent).detail;
    if (detail === keyOf() || (detail && detail === sidebarKeyOf())) read();
  };
  const onShow = (event: Event) => {
    // A same-document fragment push also emits popstate. Its in-flight push
    // already owns the displayed pane, so do not reset it as a traversal.
    if (event.type === "popstate" && pendingPushNavKey && pendingPushNavKey === navKeyOf()) {
      onPush?.(pendingPushNavKey, true);
      return;
    }
    read();
  };
  const events: readonly [string, EventListener][] = [[changed, sync], ["popstate", onShow], ["pageshow", onShow]];
  let navTarget: Navigation | undefined;
  onMounted(() => {
    mounted = true;
    if (!navKeyOf()) return;
    read();
    for (const [t, fn] of events) window.addEventListener(t, fn);
    (navTarget = navApi())?.addEventListener("currententrychange", left);
  });
  onBeforeUnmount(() => {
    mounted = false;
    if (!navTarget) return;
    for (const [t, fn] of events) window.removeEventListener(t, fn);
    navTarget.removeEventListener("currententrychange", left);
    navTarget = undefined;
  });
  onActivated(() => read());
  onMounted(() => {
    if (!navKeyOf()) return;
    watch(target, (next, _, cleanup) => {
      if (!next) return;
      const el = next;
      let applied: Position | undefined;
      let appliedState: Position | undefined;
      let appliedRef: Position | undefined;
      let appliedTarget: NavTarget | null = null;
      let frame = 0;
      const cancel = () => {
        cancelAnimationFrame(frame);
        frame = 0;
      };
      const logicalPos = (top: number, left: number): Position => ({
        top: top === applied!.top ? appliedState!.top : top,
        left: left === applied!.left ? appliedState!.left : left,
      });
      const stop = watch(value, (state) => {
        cancel();
        const { top, left } = state;
        const started = performance.now();
        const apply = () => {
          frame = 0;
          el.scrollTop = top;
          el.scrollLeft = left;
          applied = { top: el.scrollTop, left: el.scrollLeft };
          appliedState = appliedRef = state;
          appliedTarget = seen;
          const reached = Math.abs(applied.top - top) < 2 && Math.abs(applied.left - left) < 2;
          if (!reached && el.isConnected && performance.now() - started < RETRY) frame = requestAnimationFrame(() => el.isConnected && apply());
        };
        apply();
      }, { immediate: true, flush: "post" });
      const commit = (fromRelease: boolean) => {
        if (!applied || !appliedState) return;
        if (fromRelease ? !appliedTarget : appliedRef !== value.value) return;
        const { scrollTop: top, scrollLeft: left } = el;
        const nextPos = logicalPos(top, left);
        const moved = top !== applied.top || left !== applied.left;
        if (!fromRelease) {
          if (!moved) return;
          cancel();
          if (!appliedTarget || appliedTarget[0] !== navKeyOf()) return;
          save(nextPos);
          applied = { top, left };
          appliedState = value.value;
          appliedRef = value.value;
          appliedTarget = seen;
        } else {
          const key = keyOf();
          const state = history.state;
          const onCurrentEntry = appliedTarget![0] === navKeyOf();
          const unstoredNonZero = !stored.value && (nextPos.top !== 0 || nextPos.left !== 0);
          const missingFromState = Boolean(
            key && onCurrentEntry && stored.value
            && (state == null || record(state))
            && !(record(state) && Object.prototype.hasOwnProperty.call(state, key))
            && !pending.has(key),
          );
          if (!moved && !unstoredNonZero && !missingFromState) return;
          cancel();
          saveFor(appliedTarget!, nextPos);
          applied = { top, left };
          appliedState = nextPos;
        }
      };
      const onScroll = () => commit(false);
      capture = (hasStored: boolean) => {
        if (!el.isConnected || !applied || !appliedState || appliedRef !== value.value) {
          return hasStored ? value.value : undefined;
        }
        const { scrollTop: top, scrollLeft: left } = el;
        const logical = logicalPos(top, left);
        if (hasStored || top !== applied.top || left !== applied.left || logical.top !== 0 || logical.left !== 0) {
          return logical;
        }
        return undefined;
      };
      snapshot = () => commit(true);
      syncTarget = () => {
        appliedTarget = seen;
      };
      retarget = () => {
        cancel();
        appliedTarget = seen;
        if (applied && appliedState && appliedRef === value.value) {
          const { scrollTop: top, scrollLeft: left } = el;
          applied = { top, left };
          appliedState = { top, left };
        }
      };
      const inputs = ["wheel", "pointerdown", "keydown", "touchstart"] as const;
      el.addEventListener("scroll", onScroll, { passive: true });
      for (const type of inputs) el.addEventListener(type, cancel, { passive: true });
      cleanup(() => {
        snapshot = () => {};
        retarget = () => {};
        syncTarget = () => {};
        capture = () => undefined;
        stop();
        cancel();
        el.removeEventListener("scroll", onScroll);
        for (const type of inputs) el.removeEventListener(type, cancel);
      });
    }, { immediate: true });
  });
  return Object.assign(() => save(parse(null)), {
    reread: () => read(),
    save: () => {
      snapshot();
      preserveSidebarOnRelease();
    },
    navKey: () => navKeyOf() ?? null,
    sidebar: { state: sidebarState, stored: sidebarStored, save: saveSidebar, read },
  });
}
