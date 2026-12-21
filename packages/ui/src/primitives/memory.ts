import { onActivated, onMounted, onBeforeUnmount, onUpdated, shallowRef, watch, type Ref } from "vue";

interface Sidebar {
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
type Pending = readonly [unknown, object, string];
const pending = new Map<string, Pending>();
let pendingEntry: unknown;
let pendingUrgent = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let listening = false;

const rawToken = (state = history.state, navKey = navKeyOf()): unknown =>
  navKey || (isObj(state) ? state : `${location.href}\0${typeof state}\0${String(state)}`);

// Optional hooks installed only when useSidebarScrollMemory is used, keeping J3ScrollArea/J3Popover tree-shakeable.
let onReplace: ((from: object, to: object) => void) | undefined;
let matchPending: ((entry: unknown, link?: boolean) => boolean) | undefined;
let pendingOwner: ((entry: unknown, owner: object) => object) | undefined;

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

const isPendingCurrent = (link = false) =>
  matchPending ? matchPending(pendingEntry, link) : rawToken() === pendingEntry;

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
  const same = matchPending ? matchPending(entry, true) : rawToken(state) === entry;
  if (!same || !(state == null || record(state))) {
    for (const [, [value, owner, field]] of writes) {
      if (field) remember(pendingOwner ? pendingOwner(entry, owner) : owner, field, value);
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
  if (onReplace && isObj(state) && isObj(stored)) onReplace(state, stored);
  for (const [key, [value, owner, field]] of writes) {
    if (!field) continue;
    const liveOwner = owner === state && isObj(stored) ? stored : owner;
    if (record(stored) && json(stored[key]) === json(value)) {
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
  const stored = shallowRef(false);
  let mounted = false;
  const keyOf = () => (typeof name === "string" ? name : name());
  // Where this caller last read or wrote, to keep what it showed there on leaving.
  let seen: readonly [unknown, object, string] | null = null;
  function read() {
    const key = keyOf();
    if (!mounted) return;
    if (!key) {
      stored.value = false;
      value.value = parse(null);
      seen = null;
      return;
    }
    const state = history.state;
    const [owner, field] = cacheAddress(key, state, routerKey);
    seen = [rawToken(state), owner, field];
    const waiting = pending.get(key);
    if (waiting && isPendingCurrent()) {
      stored.value = waiting[0] !== undefined;
      value.value = parse(waiting[0] ?? null);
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
    if (pending.size && !isPendingCurrent()) flush();
    if (!pending.size) pendingEntry = rawToken();
    const [owner, field] = cacheAddress(key, history.state, routerKey);
    seen = [rawToken(), owner, field];
    pending.set(key, [clean, owner, field]);
    stored.value = true;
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
  return { state: value, stored, save, read, restore: () => save(parse(null)) };
}

const parseSidebar = (data: unknown): Sidebar => {
  const item = record(data) ? data : {};
  return {
    groups: Array.isArray(item.groups) ? item.groups.filter((g): g is string => typeof g === "string") : [],
    current: typeof item.current === "string" || finite(item.current) ? item.current : null,
    top: finite(item.top) ? item.top : 0,
  };
};

// id may be a string or a function. A string id always prefixes `j3:sidebar:${id}` (including an empty string,
// leaving string calls unchanged). A function id is resolved on every read and write, and an empty function
// result ("") resolves to "" so nothing is read or kept (J3SidebarNav passes its held scrollKey, so its open
// groups follow the same key as its scroll position).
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
  return Object.assign(entry.restore, { reread: entry.read });
}

// Retained-pane scroll memory for J3SidebarNav: keeps full per-entry memory when the Navigation API is
// present; without it, writes and restores only for positively identified entries (own entry token in
// history.state or a route update at Vue update flush) without patching any global History method.
const ENTRY_TOKEN = "j3:entry";
let tokenSeq = 0;
let tokenPrefix: string | undefined;
const nextToken = () => `${(tokenPrefix ??= Math.random().toString(36).slice(2, 10))}-${++tokenSeq}`;
const tokenOf = (state: unknown): string | undefined =>
  record(state) && typeof state[ENTRY_TOKEN] === "string" && state[ENTRY_TOKEN] ? state[ENTRY_TOKEN] : undefined;

class EntryRef {
  constructor(
    public nav: string | undefined,
    public state: unknown,
    public href: string,
    public len: number,
    public token: string | undefined,
  ) {}
}

type RetainedTarget = readonly [EntryRef, object, string];
let aliases: WeakMap<object, object> | undefined;
let roots: WeakMap<object, object> | undefined;
let inPopstate = false;
let popstateBound = false;

function latest(entry: unknown): unknown {
  let cur = entry;
  while (isObj(cur) && aliases?.has(cur)) cur = aliases.get(cur);
  return cur;
}

const canonical = (entry: unknown): unknown => (isObj(entry) ? (roots?.get(entry) ?? entry) : entry);

function linkAlias(from: object, to: object) {
  if (from === to || latest(to) === from) return;
  (aliases ??= new WeakMap()).set(from, to);
  (roots ??= new WeakMap()).set(to, roots.get(from) ?? from);
  const carry = fallback.get(from);
  if (carry) {
    const dest = fallback.get(to) ?? new Map<string, unknown>();
    for (const [k, v] of carry) if (!dest.has(k)) dest.set(k, v);
    fallback.set(to, dest);
    fallback.delete(from);
  }
}

function snapshotEntry(token?: string): EntryRef {
  const navKey = navKeyOf();
  const state = history.state;
  return new EntryRef(navKey, rawToken(state, navKey), location.href, history.length, navKey ? undefined : (token ?? tokenOf(state)));
}

function sameEntry(target: EntryRef, link = false, requireLength = true, allowToken = true): boolean {
  const navKey = navKeyOf();
  if (target.nav || navKey) return !!target.nav && target.nav === navKey;
  if (location.href !== target.href || (requireLength && history.length !== target.len)) return false;
  const state = history.state;
  const tracked = latest(target.state);
  if (tracked === rawToken(state, undefined)) return true;
  if (allowToken && target.token && tokenOf(state) === target.token) {
    if (link && isObj(tracked) && isObj(state)) linkAlias(tracked, state);
    return true;
  }
  return false;
}

function initRetainedHooks() {
  onReplace = linkAlias;
  matchPending = (entry, link = false) =>
    entry instanceof EntryRef ? sameEntry(entry, link) : latest(entry) === rawToken();
  pendingOwner = (entry, owner) => {
    const key = entry instanceof EntryRef ? entry.state : entry;
    return owner === key ? (latest(owner) as object) : owner;
  };
  if (!popstateBound && typeof window !== "undefined") {
    popstateBound = true;
    window.addEventListener("popstate", () => {
      inPopstate = true;
      queueMicrotask(() => { inPopstate = false; });
    });
  }
}

export function useSidebarScrollMemory(
  id: string | (() => string),
  target: Readonly<Ref<HTMLElement | null | undefined>>,
  routerKey?: () => string,
  onApply?: () => void,
  routeKey?: () => unknown,
) {
  initRetainedHooks();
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
  const sidebarState = shallowRef<Sidebar>(parseSidebar(null));
  const sidebarStored = shallowRef(false);
  let mounted = false;
  let traversing = false;
  let entryIdentified = false;
  let selfDispatch = false;
  let lastRoute = routeKey?.();
  let seen: RetainedTarget | null = null;
  const seenObj = new WeakSet<object>();
  const seenPrim = new Set<string>();
  const seenTokens = new Set<string>();
  const visit = (entry: unknown, add?: 1) => {
    const root = canonical(entry);
    if (isObj(root)) return add ? (seenObj.add(root), true) : seenObj.has(root);
    const tag = String(root);
    return add ? (seenPrim.add(tag), true) : seenPrim.has(tag);
  };
  const isVisited = (state = history.state) => {
    if (visit(rawToken(state))) return true;
    const tok = tokenOf(state);
    return !!tok && seenTokens.has(tok);
  };
  const ownerOf = ([ref, owner]: RetainedTarget): object =>
    owner === ref.state ? (latest(owner) as object) : owner;
  const isActiveEntry = (entry: RetainedTarget | null): boolean =>
    !!navApi() || (entryIdentified && !!entry && sameEntry(entry[0], true));
  const canCapture = (entry: RetainedTarget): boolean =>
    !!navApi() || (entryIdentified && history.length === entry[0].len && !sameEntry(entry[0], false, false));
  const track = (key: string, token?: string, recordVisit = true): readonly [unknown, object, string] => {
    const state = history.state;
    const [owner, field] = cacheAddress(key, state, routerKey);
    const ref = snapshotEntry(token);
    seen = [ref, owner, field];
    if (recordVisit) {
      visit(rawToken(state), 1);
      if (ref.token) seenTokens.add(ref.token);
    }
    return [state, owner, field];
  };
  const flushOther = () => {
    if (pending.size && !isPendingCurrent()) flush();
  };
  let snapshot = () => {};
  let retarget: (atPushTime: boolean) => void = () => {};
  let syncTarget = () => {};
  let capture: (hasStored: boolean) => Position | undefined = () => undefined;
  const queueWrite = (storageKey: string, clean: unknown, owner: object, field: string, urgent: boolean, freshToken?: string) => {
    flushOther();
    const state = history.state;
    const writable = state == null || record(state);
    const token = !navApi() && writable ? (freshToken ?? tokenOf(state) ?? nextToken()) : undefined;
    if (!pending.size) pendingEntry = snapshotEntry();
    if (token) pending.set(ENTRY_TOKEN, [token, owner, ""]);
    pending.set(storageKey, [clean, owner, field]);
    schedule(urgent);
    const sKey = keyOf();
    if (sKey) {
      track(sKey, token);
      syncTarget();
    }
  };
  const notify = (detail: string) => {
    selfDispatch = true;
    try {
      window.dispatchEvent(new CustomEvent(changed, { detail }));
    } finally {
      selfDispatch = false;
    }
  };
  const enterPush = (key: string, atPushTime: boolean) => {
    flushOther();
    traversing = false;
    entryIdentified = true;
    const gKey = sidebarKeyOf();
    if (navApi()) {
      const [state] = track(key);
      stored.value = record(state) && record(state[key]);
      sidebarStored.value = !!gKey && record(state) && record(state[gKey]);
      retarget(atPushTime);
      return;
    }
    const state = history.state;
    const copied = record(state) && (ENTRY_TOKEN in state || key in state || (!!gKey && gKey in state));
    const tok = copied ? nextToken() : undefined;
    if (copied) {
      const [owner] = cacheAddress(key, state, routerKey);
      if (!pending.size) pendingEntry = snapshotEntry();
      pending.set(ENTRY_TOKEN, [tok, owner, ""]);
      if (key in state) pending.set(key, [undefined, owner, ""]);
      if (gKey && gKey in state) pending.set(gKey, [undefined, owner, ""]);
      schedule(true);
    }
    track(key, tok);
    stored.value = false;
    sidebarStored.value = false;
    retarget(atPushTime);
  };
  function read(fromTraverse = false, fromRoute = false) {
    const key = keyOf();
    const gKey = sidebarKeyOf();
    if (!mounted) return;
    if (!key) {
      stored.value = false;
      value.value = parse(null);
      sidebarStored.value = false;
      sidebarState.value = parseSidebar(null);
      seen = null;
      traversing = false;
      entryIdentified = false;
      return;
    }
    const state = history.state;
    const [owner, field] = cacheAddress(key, state, routerKey);
    const [gOwner, gField] = gKey ? cacheAddress(gKey, state, routerKey) : [owner, ""];
    const waiting = pending.get(key);
    const gWaiting = gKey ? pending.get(gKey) : undefined;
    const cached = fallback.get(owner)?.get(field);
    const gCached = gKey ? fallback.get(gOwner)?.get(gField) : undefined;
    const persisted = record(state) ? state[key] : undefined;
    const gPersisted = gKey && record(state) ? state[gKey] : undefined;
    const hasOwnData = !!tokenOf(state) || cached !== undefined || gCached !== undefined || record(persisted) || record(gPersisted);
    const identified = !!navApi()
      || fromRoute
      || hasOwnData
      || (!fromTraverse && (!seen || (entryIdentified && sameEntry(seen[0], true))));
    entryIdentified = identified;
    if (identified) traversing = false;
    track(key, undefined, identified);
    if (!identified) {
      stored.value = false;
      value.value = parse(null);
      sidebarStored.value = false;
      sidebarState.value = parseSidebar(null);
      return;
    }
    if (waiting && isPendingCurrent()) {
      stored.value = waiting[0] !== undefined;
      value.value = parse(waiting[0] ?? null);
    } else {
      const raw = cached !== undefined ? cached : persisted;
      stored.value = record(raw);
      value.value = parse(raw ?? null);
      // Promote a document-cache fallback into history.state once this same entry is active and writable,
      // so snapshots saved while departing the entry survive a full reload.
      if (cached !== undefined && (state == null || record(state))) {
        if (json(persisted) !== json(value.value)) queueWrite(key, value.value, owner, field, false);
        else fallback.get(owner)?.delete(field);
      }
    }
    if (!gKey) {
      sidebarStored.value = false;
      sidebarState.value = parseSidebar(null);
      return;
    }
    if (gWaiting && isPendingCurrent()) {
      sidebarStored.value = gWaiting[0] !== undefined;
      sidebarState.value = parseSidebar(gWaiting[0] ?? null);
    } else {
      const gRaw = gCached !== undefined ? gCached : gPersisted;
      sidebarStored.value = record(gRaw);
      sidebarState.value = parseSidebar(gRaw ?? null);
      const liveState = history.state;
      if (gCached !== undefined && (liveState == null || record(liveState))) {
        const [liveOwner, liveField] = cacheAddress(gKey, liveState, routerKey);
        const livePersisted = record(liveState) ? liveState[gKey] : undefined;
        if (json(livePersisted) !== json(sidebarState.value)) queueWrite(gKey, sidebarState.value, liveOwner, liveField, true);
        else {
          fallback.get(gOwner)?.delete(gField);
          fallback.get(liveOwner)?.delete(liveField);
        }
      }
    }
  }
  function save(next: Position, freshToken?: string) {
    const key = keyOf();
    if (!mounted || !key) return;
    const clean = parse(next);
    const [, owner, field] = track(key, freshToken);
    stored.value = true;
    value.value = clean;
    queueWrite(key, clean, owner, field, false, freshToken);
    notify(key);
  }
  function saveSidebar(next: Sidebar) {
    const gKey = sidebarKeyOf();
    if (!mounted || !gKey) return;
    if (!navApi() && !inPopstate && routeKey?.() !== lastRoute) syncPush(false);
    if (!isActiveEntry(seen)) {
      if (!navApi()) entryIdentified = false;
      return;
    }
    const clean = parseSidebar(next);
    const [gOwner, gField] = cacheAddress(gKey, history.state, routerKey);
    sidebarStored.value = true;
    sidebarState.value = clean;
    queueWrite(gKey, clean, gOwner, gField, true);
    notify(gKey);
  }
  function readSidebar() {
    if (!mounted) return;
    if (!navApi() && !inPopstate && routeKey?.() !== lastRoute) {
      syncPush(true);
      return;
    }
    read();
  }
  function saveFor(dest: RetainedTarget, next: Position) {
    const key = keyOf();
    if (!mounted || !key || traversing) return;
    const clean = parse(next);
    if (!inPopstate && isActiveEntry(dest)) {
      save(clean);
      return;
    }
    // If dest refers to the active entry (e.g. an unobserved push followed by Back to dest),
    // the DOM offset cannot be confirmed as belonging to dest, so do not overwrite it.
    if (sameEntry(dest[0], false, false)) return;
    // Without the Navigation API, never capture/write for an unidentified entry, after an
    // unobserved push changed history.length, or onto an unvisited entry.
    if (!navApi() && (!canCapture(dest) || !isVisited())) return;
    flushOther();
    remember(ownerOf(dest), dest[2], clean);
  }
  function keep(owner: object, field: string) {
    const live = capture(stored.value);
    if (live !== undefined) remember(owner, field, parse(live));
  }
  const left = (event: Event) => {
    const { from, navigationType } = event as Event & { from?: { key: string }; navigationType?: string | null };
    const key = keyOf();
    const currentKey = navKeyOf();
    if (!key || !from || from.key === currentKey) return;
    keep(window, json([key, from.key]));
    if (navigationType ? navigationType !== "traverse" : !visit(currentKey)) enterPush(key, true);
  };
  function syncPush(allowKeep = true) {
    if (navApi() || !mounted) return;
    if (inPopstate) {
      if (allowKeep) queueMicrotask(() => syncPush(true));
      return;
    }
    const nextRoute = routeKey?.();
    const routeChanged = nextRoute !== lastRoute;
    lastRoute = nextRoute;
    const key = keyOf();
    if (!key || !seen) return;
    if (!routeChanged) {
      if (entryIdentified && !sameEntry(seen[0], true)) entryIdentified = false;
      return;
    }
    if (traversing) {
      traversing = false;
      read(false, true);
      return;
    }
    if (sameEntry(seen[0], true, true, false) || visit(rawToken())) return;
    if (allowKeep && entryIdentified && history.length <= seen[0].len + 1) keep(ownerOf(seen), seen[2]);
    enterPush(key, false);
  }
  const traverse = () => {
    if (!navApi() && !traversing && seen && canCapture(seen)) {
      keep(ownerOf(seen), seen[2]);
    }
    traversing = !navApi();
    read(true);
  };
  const sync = (event: Event) => {
    if (selfDispatch) return;
    const detail = (event as CustomEvent).detail;
    if (detail === keyOf() || (detail && detail === sidebarKeyOf())) read();
  };
  const onShow = () => read();
  const events: readonly [string, EventListener][] = [[changed, sync], ["popstate", traverse], ["pageshow", onShow]];
  let navTarget: Navigation | undefined;
  if (routeKey) watch(routeKey, () => syncPush(true), { flush: "post" });
  onMounted(() => {
    mounted = true;
    lastRoute = routeKey?.();
    read();
    for (const [t, fn] of events) window.addEventListener(t, fn);
    (navTarget = navApi())?.addEventListener("currententrychange", left);
  });
  onBeforeUnmount(() => {
    mounted = false;
    for (const [t, fn] of events) window.removeEventListener(t, fn);
    navTarget?.removeEventListener("currententrychange", left);
    navTarget = undefined;
  });
  onActivated(() => read());
  onUpdated(() => syncPush(true));
  onMounted(() => watch(target, (next, _, cleanup) => {
    if (!next) return;
    const el = next;
    let applied: Position | undefined;
    let appliedState: Position | undefined;
    let appliedRef: Position | undefined;
    let appliedTarget: RetainedTarget | null = null;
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
        const before = { top: el.scrollTop, left: el.scrollLeft };
        el.scrollTop = top;
        el.scrollLeft = left;
        applied = { top: el.scrollTop, left: el.scrollLeft };
        appliedState = appliedRef = state;
        appliedTarget = seen;
        if (applied.top !== before.top || applied.left !== before.left) onApply?.();
        const reached = Math.abs(applied.top - top) < 2 && Math.abs(applied.left - left) < 2;
        if (!reached && el.isConnected && performance.now() - started < RETRY) frame = requestAnimationFrame(() => el.isConnected && apply());
      };
      apply();
    }, { immediate: true, flush: "post" });
    const commit = (fromRelease: boolean) => {
      if (!applied || !appliedState) return;
      if (fromRelease ? !appliedTarget : (inPopstate || appliedRef !== value.value)) return;
      const { scrollTop: top, scrollLeft: left } = el;
      if (top === applied.top && left === applied.left) return;
      cancel();
      if (!fromRelease) {
        if (!navApi() && !inPopstate && routeKey?.() !== lastRoute) syncPush(false);
        if (!isActiveEntry(appliedTarget)) {
          if (!navApi()) entryIdentified = false;
          return;
        }
        traversing = false;
        const next = logicalPos(top, left);
        save(next);
        applied = { top, left };
        appliedState = value.value;
        appliedRef = value.value;
        appliedTarget = seen;
      } else {
        const next = logicalPos(top, left);
        saveFor(appliedTarget!, next);
        applied = { top, left };
        appliedState = next;
      }
    };
    const onScroll = () => commit(false);
    capture = (hasStored: boolean) => {
      if (!el.isConnected || !applied || !appliedState || appliedRef !== value.value) return undefined;
      const { scrollTop: top, scrollLeft: left } = el;
      const logical = logicalPos(top, left);
      if (top !== applied.top || left !== applied.left || (!hasStored && (logical.top !== 0 || logical.left !== 0))) return logical;
      return undefined;
    };
    snapshot = () => {
      if (!navApi() && !inPopstate && routeKey?.() !== lastRoute) syncPush(false);
      commit(true);
    };
    syncTarget = () => {
      appliedTarget = seen;
    };
    retarget = (atPushTime: boolean) => {
      cancel();
      appliedTarget = seen;
      if (applied && appliedState && appliedRef === value.value) {
        if (atPushTime) {
          const { scrollTop: top, scrollLeft: left } = el;
          appliedState = logicalPos(top, left);
          applied = { top, left };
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
      syncTarget = () => {};
      capture = () => undefined;
      stop();
      cancel();
      el.removeEventListener("scroll", onScroll);
      for (const type of inputs) el.removeEventListener(type, cancel);
    });
  }, { immediate: true }));
  return Object.assign(() => save(parse(null)), {
    reread: () => read(),
    save: () => snapshot(),
    sidebar: { state: sidebarState, stored: sidebarStored, save: saveSidebar, read: readSidebar },
  });
}
