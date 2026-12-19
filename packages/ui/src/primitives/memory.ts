import { onMounted, onBeforeUnmount, shallowRef, watch, type Ref } from "vue";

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
// merged into the next one. pagehide writes once outside the budget, because
// the document is leaving and no navigation of its own follows.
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

function flush() {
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
    for (const type of ["pointerdown", "keydown"]) window.addEventListener(type, () => pending.size && schedule(true), true);
    window.addEventListener("pagehide", flush);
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
    timer = setTimeout(() => {
      timer = undefined;
      schedule(false);
    }, Math.max(0, refilled + REFILL - now));
  }
}

function useEntry<T>(name: string | (() => string), parse: (value: unknown) => T, routerKey?: () => string, urgent = false) {
  const value = shallowRef<T>(parse(null));
  let mounted = false;
  let key = typeof name === "string" ? name : "";
  function read() {
    if (!mounted) return;
    const waiting = pending.get(key);
    if (waiting && entryId() === pendingEntry) {
      value.value = parse(waiting.value);
      return;
    }
    const state = window.history.state;
    const { owner, field } = cacheAddress(key, state, routerKey);
    const cached = fallback.get(owner)?.get(field);
    value.value = parse(cached ?? (record(state) ? state[key] : null));
  }
  function save(next: T) {
    if (!mounted) return;
    const clean = parse(next);
    if (pending.size && entryId() !== pendingEntry) flush();
    if (!pending.size) pendingEntry = entryId();
    const { owner, field } = cacheAddress(key, window.history.state, routerKey);
    pending.set(key, { value: clean, owner, field });
    value.value = clean;
    schedule(urgent);
    window.dispatchEvent(new CustomEvent(changed, { detail: key }));
  }
  const sync = (event: Event) => {
    if ((event as CustomEvent).detail === key) read();
  };
  onMounted(() => {
    if (typeof name === "function") key = name();
    mounted = true;
    read();
    window.addEventListener(changed, sync);
    window.addEventListener("popstate", read);
    window.addEventListener("pageshow", read);
  });
  onBeforeUnmount(() => {
    mounted = false;
    window.removeEventListener(changed, sync);
    window.removeEventListener("popstate", read);
    window.removeEventListener("pageshow", read);
  });
  // Only call restore after pushState. Unlike traversal it starts fresh,
  // even if a router spread the previous entry into the new one.
  return { state: value, save, restore: () => save(parse(null)) };
}

export function useSidebarMemory(id: string, routerKey?: () => string) {
  return useEntry<Sidebar>(`j3:sidebar:${id}`, (data) => {
    const item = record(data) ? data : {};
    return {
      groups: Array.isArray(item.groups) ? item.groups.filter((g): g is string => typeof g === "string") : [],
      current: typeof item.current === "string" ? item.current : null,
      top: finite(item.top) ? item.top : 0,
    };
  }, routerKey, true);
}

// onApply runs only when a remembered position actually moved the element,
// so a caller can tell that scroll event apart from one the reader caused.
// Content can arrive after mount, so a position the element cannot reach yet
// is retried each frame for up to 1.5 s, until the reader scrolls or presses.
// id may be a function, read once at mount, for keys that need the document.
const RETRY = 1500;
export function useScrollMemory(
  id: string | (() => string),
  target: Readonly<Ref<HTMLElement | null | undefined>>,
  routerKey?: () => string,
  onApply?: () => void,
) {
  const entry = useEntry<Position>(typeof id === "string" ? `j3:scroll:${id}` : () => `j3:scroll:${id()}`, (data) => ({
    top: record(data) && finite(data.top) ? data.top : 0,
    left: record(data) && finite(data.left) ? data.left : 0,
  }), routerKey);
  onMounted(() => watch(target, (element, _, cleanup) => {
    if (!element) return;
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
        const before = { top: element.scrollTop, left: element.scrollLeft };
        element.scrollTop = top;
        element.scrollLeft = left;
        // A smaller pane can clamp either axis. Remember what the browser
        // applied so its queued scroll event cannot overwrite the shared value.
        applied = { top: element.scrollTop, left: element.scrollLeft };
        if (applied.top !== before.top || applied.left !== before.left) onApply?.();
        const reached = Math.abs(applied.top - top) < 2 && Math.abs(applied.left - left) < 2;
        if (!reached && performance.now() - started < RETRY) frame = requestAnimationFrame(() => element.isConnected && apply());
      };
      apply();
    }, { immediate: true, flush: "post" });
    const save = () => {
      const { scrollTop: top, scrollLeft: left } = element;
      if (top === applied.top && left === applied.left) return;
      cancel();
      entry.save({
        top: top === applied.top ? entry.state.value.top : top,
        left: left === applied.left ? entry.state.value.left : left,
      });
    };
    const inputs = ["wheel", "pointerdown", "keydown", "touchstart"] as const;
    element.addEventListener("scroll", save, { passive: true });
    for (const type of inputs) element.addEventListener(type, cancel, { passive: true });
    cleanup(() => {
      stop();
      cancel();
      element.removeEventListener("scroll", save);
      for (const type of inputs) element.removeEventListener(type, cancel);
    });
  }, { immediate: true }));
  return entry.restore;
}
