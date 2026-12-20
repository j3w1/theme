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
type EntryIdentity = readonly [string | undefined, unknown, string, number, string, string | undefined];
type EntryTarget = readonly [EntryIdentity, object, string];
type Pending = readonly [unknown, object, string];
const pending = new Map<string, Pending>();
let pendingEntry: EntryIdentity | undefined;
let pendingUrgent = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let listening = false;

const rawToken = (state = history.state, navKey = navKeyOf()): unknown =>
  navKey || (isObj(state) ? state : `${location.href}\0${typeof state}\0${String(state)}`);

// Our own replaceState writes (and app-owned replaceState spreads on the same entry) produce a new
// history.state object for the same entry. Track those transitions so entry identity, canonical roots,
// and fallback owners follow the current object.
const aliases = new WeakMap<object, object>();
const roots = new WeakMap<object, object>();
function latest(entry: unknown): unknown {
  let cur = entry;
  while (isObj(cur) && aliases.has(cur)) cur = aliases.get(cur);
  return cur;
}
const canonical = (entry: unknown): unknown => (isObj(entry) ? (roots.get(entry) ?? entry) : entry);

function linkAlias(from: object, to: object) {
  if (from === to || latest(to) === from) return;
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

function snapshotEntry(key: string): EntryIdentity {
  const navKey = navKeyOf();
  const state = history.state;
  const val = key && record(state) && key in state ? json(state[key]) : undefined;
  return [navKey, rawToken(state, navKey), location.href, history.length, key, val];
}

function sameEntry(target: EntryIdentity, link = false, requireLength = true): boolean {
  const [tNav, tState, tHref, tLen, tKey, tVal] = target;
  const navKey = navKeyOf();
  if (tNav || navKey) return !!tNav && tNav === navKey;
  if (location.href !== tHref || (requireLength && history.length !== tLen)) return false;
  const state = history.state;
  const tracked = latest(tState);
  if (tracked === rawToken(state, undefined)) return true;
  if (!record(state)) return false;
  const preserved = tVal !== undefined
    ? tKey in state && json(state[tKey]) === tVal
    : requireLength && !(tKey && tKey in state);
  if (preserved && link && isObj(tracked)) linkAlias(tracked, state);
  return preserved;
}

const currentOwner = ([entry, owner]: EntryTarget): object =>
  owner === entry[1] ? (latest(owner) as object) : owner;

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
  if (!entry || !sameEntry(entry, true) || !(state == null || record(state))) {
    for (const [, [value, owner, field]] of writes) {
      remember(entry && owner === entry[1] ? (latest(owner) as object) : owner, field, value);
    }
    return;
  }
  const next: Record<string, unknown> = { ...state };
  for (const [key, [value]] of writes) next[key] = value;
  try {
    history.replaceState(next, "");
  } catch {
    // Handled below like a dropped write.
  }
  const stored = history.state;
  if (isObj(state) && isObj(stored)) linkAlias(state, stored);
  for (const [key, [value, owner, field]] of writes) {
    const liveOwner = owner === state && isObj(stored) ? stored : owner;
    if (record(stored) && json(stored[key]) === json(value)) {
      fallback.get(owner)?.delete(field);
      fallback.get(liveOwner)?.delete(field);
    } else {
      remember(liveOwner, field, value);
    }
  }
}

const flushOther = () => {
  if (pending.size && pendingEntry && !sameEntry(pendingEntry)) flush();
};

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
  current?: (hasStored: boolean) => T | undefined,
  onPush?: (atPushTime: boolean) => void,
) {
  const value = shallowRef<T>(parse(null));
  const stored = shallowRef(false);
  let mounted = false;
  const keyOf = () => (typeof name === "string" ? name : name());
  // Where this caller last read or wrote, to keep what it showed there on leaving.
  let seen: EntryTarget | null = null;
  const seenObj = new WeakSet<object>();
  const seenPrim = new Set<string>();
  const visit = (entry: unknown, add?: 1) => {
    const root = canonical(entry);
    if (isObj(root)) return add ? (seenObj.add(root), true) : seenObj.has(root);
    const tag = String(root);
    return add ? (seenPrim.add(tag), true) : seenPrim.has(tag);
  };
  const track = (key: string): readonly [unknown, object, string] => {
    const state = history.state;
    const [owner, field] = cacheAddress(key, state, routerKey);
    seen = [snapshotEntry(key), owner, field];
    visit(rawToken(state), 1);
    return [state, owner, field];
  };
  const queueWrite = (key: string, clean: T, owner: object, field: string) => {
    flushOther();
    if (!pending.size) pendingEntry = snapshotEntry(key);
    pending.set(key, [clean, owner, field]);
    schedule(urgent);
    track(key);
  };
  const enterPush = (key: string, atPushTime: boolean) => {
    flushOther();
    const [state] = track(key);
    stored.value = record(state) && record(state[key]);
    onPush?.(atPushTime);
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
    const [state, owner, field] = track(key);
    const waiting = pending.get(key);
    if (waiting && pendingEntry && sameEntry(pendingEntry)) {
      stored.value = true;
      value.value = parse(waiting[0]);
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
      if (json(persisted) !== json(value.value)) queueWrite(key, value.value, owner, field);
      else fallback.get(owner)?.delete(field);
    }
  }
  function save(next: T) {
    const key = keyOf();
    if (!mounted || !key) return;
    const clean = parse(next);
    const [, owner, field] = track(key);
    stored.value = true;
    value.value = clean;
    queueWrite(key, clean, owner, field);
    window.dispatchEvent(new CustomEvent(changed, { detail: key }));
  }
  const isPushedFrom = (dest: EntryTarget): boolean =>
    !inPopstate && !navApi() && !sameEntry(dest[0]) && !visit(rawToken());
  // Bind a snapshot to the specific entry whose state the DOM still shows, so a
  // release right after traversal never overwrites the destination entry.
  function saveFor(dest: EntryTarget, next: T) {
    const key = keyOf();
    if (!mounted || !key) return;
    const clean = parse(next);
    if (!inPopstate && sameEntry(dest[0], true)) {
      save(clean);
      return;
    }
    // If dest refers to the active entry (e.g. an unobserved push followed by Back to dest),
    // the DOM offset cannot be confirmed as belonging to dest, so do not overwrite it.
    if (sameEntry(dest[0], false, false)) return;
    flushOther();
    remember(currentOwner(dest), dest[2], clean);
  }
  // Leaving an entry, even one this caller never wrote (a push it stayed on),
  // keeps what it showed there in the document, so a traversal back finds it.
  function keep(owner: object, field: string) {
    const live = current?.(stored.value);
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
  function syncPush() {
    if (navApi() || inPopstate || !mounted) return;
    const key = keyOf();
    if (!key || !seen || sameEntry(seen[0], true) || visit(rawToken())) return;
    keep(currentOwner(seen), seen[2]);
    enterPush(key, false);
  }
  // Without the Navigation API only an entry this caller last read or wrote is known.
  const traverse = () => {
    if (!navApi() && seen && !sameEntry(seen[0]) && !sameEntry(seen[0], false, false)) {
      keep(currentOwner(seen), seen[2]);
    }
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
  return [
    { state: value, stored, save, read, restore: () => save(parse(null)) },
    saveFor,
    isPushedFrom,
    syncPush,
    (): EntryTarget | null => seen,
  ] as const;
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
  }, routerKey, true)[0];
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
  const [entry, saveFor, isPushedFrom, syncPush, targetOf] = useEntry<Position>(
    typeof id === "string" ? `j3:scroll:${id}` : () => (id() ? `j3:scroll:${id()}` : ""),
    (data) => ({
      top: record(data) && finite(data.top) ? data.top : 0,
      left: record(data) && finite(data.left) ? data.left : 0,
    }),
    routerKey,
    false,
    (hasStored) => capture(hasStored),
    (atPushTime) => retarget(atPushTime),
  );
  // A kept-alive element is detached while inactive; show its position again on return.
  onActivated(() => entry.read());
  // Detect history pushes at Vue update flush without patching History.prototype.pushState.
  onUpdated(() => syncPush());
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
    const logicalPos = (top: number, left: number): Position => ({
      top: top === applied!.top ? appliedState!.top : top,
      left: left === applied!.left ? appliedState!.left : left,
    });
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
        appliedState = appliedRef = state;
        appliedTarget = targetOf();
        if (applied.top !== before.top || applied.left !== before.left) onApply?.();
        const reached = Math.abs(applied.top - top) < 2 && Math.abs(applied.left - left) < 2;
        if (!reached && el.isConnected && performance.now() - started < RETRY) frame = requestAnimationFrame(() => el.isConnected && apply());
      };
      apply();
    }, { immediate: true, flush: "post" });
    const commit = (fromRelease: boolean) => {
      if (!applied || !appliedState) return;
      if (fromRelease ? !appliedTarget : appliedRef !== entry.state.value) return;
      const { scrollTop: top, scrollLeft: left } = el;
      if (top === applied.top && left === applied.left) return;
      cancel();
      const pushed = (!fromRelease || (!inPopstate && appliedRef === entry.state.value))
        && !!appliedTarget && isPushedFrom(appliedTarget);
      const next = pushed ? { top, left } : logicalPos(top, left);
      if (!fromRelease || pushed) entry.save(next);
      else saveFor(appliedTarget!, next);
      applied = { top, left };
      appliedState = !fromRelease || pushed ? entry.state.value : next;
      if (!fromRelease || pushed) {
        appliedRef = entry.state.value;
        appliedTarget = targetOf();
      }
    };
    const onScroll = () => commit(false);
    capture = (hasStored: boolean) => {
      if (!el.isConnected || !applied || !appliedState || appliedRef !== entry.state.value) return undefined;
      const { scrollTop: top, scrollLeft: left } = el;
      const logical = logicalPos(top, left);
      if (top !== applied.top || left !== applied.left || (!hasStored && (logical.top !== 0 || logical.left !== 0))) return logical;
      return undefined;
    };
    snapshot = () => commit(true);
    retarget = (atPushTime: boolean) => {
      cancel();
      appliedTarget = targetOf();
      if (applied && appliedState && appliedRef === entry.state.value) {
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
      capture = () => undefined;
      stop();
      cancel();
      el.removeEventListener("scroll", onScroll);
      for (const type of inputs) el.removeEventListener(type, cancel);
    });
  }, { immediate: true }));
  return Object.assign(entry.restore, { reread: entry.read, save: () => snapshot() });
}
