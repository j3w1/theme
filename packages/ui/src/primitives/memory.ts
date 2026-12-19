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

function useEntry<T>(key: string, parse: (value: unknown) => T, routerKey?: () => string) {
  const value = shallowRef<T>(parse(null));
  let mounted = false;
  function read() {
    if (!mounted) return;
    const state = window.history.state;
    const { owner, field } = cacheAddress(key, state, routerKey);
    const cached = fallback.get(owner)?.get(field);
    value.value = parse(cached ?? (record(state) ? state[key] : null));
  }
  function save(next: T) {
    if (!mounted) return;
    const state = window.history.state;
    const clean = parse(next);
    const { owner, field } = cacheAddress(key, state, routerKey);
    let persisted = false;
    if (state == null || record(state)) {
      try {
        window.history.replaceState({ ...state, [key]: clean }, "");
        persisted = true;
      } catch {
        // Rate-limited writes use the same fallback as opaque entries.
      }
    }
    if (persisted) {
      fallback.get(owner)?.delete(field);
    } else {
      const entries = fallback.get(owner) ?? new Map<string, unknown>();
      entries.set(field, clean);
      fallback.set(owner, entries);
    }
    window.dispatchEvent(new CustomEvent(changed, { detail: key }));
  }
  const sync = (event: Event) => {
    if ((event as CustomEvent).detail === key) read();
  };
  onMounted(() => {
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
  }, routerKey);
}

// onApply runs only when a remembered position actually moved the element,
// so a caller can tell that scroll event apart from one the reader caused.
export function useScrollMemory(
  id: string,
  target: Readonly<Ref<HTMLElement | null | undefined>>,
  routerKey?: () => string,
  onApply?: () => void,
) {
  const entry = useEntry<Position>(`j3:scroll:${id}`, (data) => ({
    top: record(data) && finite(data.top) ? data.top : 0,
    left: record(data) && finite(data.left) ? data.left : 0,
  }), routerKey);
  onMounted(() => watch(target, (element, _, cleanup) => {
    if (!element) return;
    let applied: Position;
    const stop = watch(entry.state, ({ top, left }) => {
      const before = { top: element.scrollTop, left: element.scrollLeft };
      element.scrollTop = top;
      element.scrollLeft = left;
      // A smaller pane can clamp either axis. Remember what the browser
      // applied so its queued scroll event cannot overwrite the shared value.
      applied = { top: element.scrollTop, left: element.scrollLeft };
      if (applied.top !== before.top || applied.left !== before.left) onApply?.();
    }, { immediate: true, flush: "post" });
    const save = () => {
      const { scrollTop: top, scrollLeft: left } = element;
      if (top === applied.top && left === applied.left) return;
      entry.save({
        top: top === applied.top ? entry.state.value.top : top,
        left: left === applied.left ? entry.state.value.left : left,
      });
    };
    element.addEventListener("scroll", save, { passive: true });
    cleanup(() => {
      stop();
      element.removeEventListener("scroll", save);
    });
  }, { immediate: true }));
  return entry.restore;
}
