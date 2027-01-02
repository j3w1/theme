import { nextTick, onActivated, onDeactivated, onMounted, onUpdated, onBeforeUnmount, shallowRef, watch, type Ref } from "vue";

interface Sidebar {
  groups: readonly string[];
  current: string | null;
  top: number;
}
interface Position { top: number; left: number }

const changed = "j3:entry-change";
/** The field for J3SidebarNav's open groups in an entry's Navigation API state. */
export const GROUPS = "j3:groups";
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;
const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);

type Navigation = EventTarget & {
  currentEntry?: { key: string; getState?(): unknown };
  updateCurrentEntry?(options: { state: unknown }): void;
};
const navigationApi = () => (window as Window & { navigation?: Navigation }).navigation;
const navKey = () => navigationApi()?.currentEntry?.key;

// With the Navigation API each write marks the state with its entry's key. An app
// can copy a whole state into a new page; the mark then names another entry, and
// the scroll places in the copy don't count: a mounted pane saves its own there.
// Other memories save nothing after a push, so for them a copy still counts.
// Without that API a push gives no sign, so there a copy cannot be told apart.
const MARK = "j3:entry";
const SCROLL = /^j3:scroll:/;
const copied = (state: unknown) => {
  const mark = record(state) ? state[MARK] : undefined;
  const key = navKey();
  return !!mark && !!key && mark !== key;
};
const fieldOf = (key: string, id: string) => JSON.stringify([key, id]);

// Opaque router state cannot be extended. Prefer navigation or router keys.
// Without them, browsers that clone opaque objects get per-clone memory.
// Repeated primitive values at one URL also need a key to distinguish visits.
// This fallback lives only in the document and cannot survive a full reload.
const fallback = new WeakMap<object, Map<string, unknown>>();

function cacheAddress(key: string, state: unknown, routerKey?: () => string) {
  const id = navKey() || routerKey?.();
  if (id) return { owner: window, field: fieldOf(key, id) };
  if (state !== null && typeof state === "object") return { owner: state, field: key };
  return { owner: window, field: JSON.stringify([key, window.location.href, typeof state, String(state)]) };
}

// Every history write goes through one budget. Browsers limit history calls
// (Safari allows 100 in 30 s and throws beyond it; Chrome drops calls after 200
// in 10 s), and the limit counts the app's own pushState too, so a scroll burst
// must never use it up. A bucket of 50 calls refills one a second, so at most
// 80 go out in any 30 s. A write takes a second call where the app keeps entry
// state (keepEntryState). Scroll positions may not use the last 5 tokens;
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

const entryId = () => navKey() ?? window.history.state;

function remember(owner: object, field: string, value: unknown) {
  const entries = fallback.get(owner) ?? new Map<string, unknown>();
  entries.set(field, value);
  fallback.set(owner, entries);
}

function entryState() {
  try {
    return navigationApi()?.currentEntry?.getState?.();
  } catch {
    return undefined;
  }
}

// history.replaceState clears the entry's Navigation API state. After a write of
// ours, put back what the app had there. What was written during the replace wins.
// Browsers may count that call too, so it takes a token of its own. An app can
// push a page while it hears of the replace; that page keeps its own state.
function keepEntryState(before: unknown, entry: unknown) {
  if (before == null || navKey() !== entry) return;
  try {
    const now = entryState();
    let state = before;
    if (now != null) {
      if (!record(now)) return;
      // The open groups put themselves back during the replace, with a call of their own.
      if (Object.hasOwn(now, GROUPS)) tokens -= 1;
      if (record(before)) {
        if (Object.keys(before).every((key) => Object.hasOwn(now, key))) return;
        state = { ...before, ...now };
      } else if (Object.keys(now).some((key) => key !== GROUPS)) return;
    }
    tokens -= 1;
    navigationApi()?.updateCurrentEntry?.({ state });
  } catch {
    // The scroll position is saved; the entry takes no state.
  }
}

// The document is leaving: write what waits even without a token. The token is
// owed, so with the back-forward cache at most one write per leave (two calls
// where the app keeps entry state) goes over the bound until the debt is refilled.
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
  if (copied(state)) for (const key of Object.keys(next)) if (SCROLL.test(key)) delete next[key];
  for (const [key, { value }] of writes) next[key] = value;
  const entry = navKey();
  if (entry) next[MARK] = entry;
  const app = entryState();
  try {
    window.history.replaceState(next, "");
    keepEntryState(app, entry);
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
  if (tokens >= (pendingUrgent ? 1 : RESERVE + (entryState() == null ? 1 : 2))) {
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
  /** What to keep for an entry the caller leaves. own: the entry it last read or wrote, whose stored value it holds. */
  current?: (own: boolean) => T | undefined;
  /** The entry changed while the caller stays mounted: the app pushed a page, or the reader went back or forward (Navigation API only). */
  moved?: (push: boolean) => void;
}

// name may be a function: the key is resolved on every read and write, and an
// empty key reads and writes nothing.
function useEntry<T>(name: string | (() => string), parse: (value: unknown) => T, routerKey?: () => string, options: EntryOptions<T> = {}) {
  const value = shallowRef<T>(parse(null));
  const hasStored = shallowRef(false);
  let mounted = false;
  const keyOf = () => (typeof name === "string" ? name : name());
  // Where this caller last read or wrote, to keep what it showed there on leaving.
  let seen: { entry: unknown; owner: object; field: string } | null = null;
  const look = (key: string) => {
    const { owner, field } = cacheAddress(key, window.history.state, routerKey);
    on = navKey();
    return (seen = { entry: entryId(), owner, field });
  };
  // False on a page the app pushed since: the value held is still the page's before it.
  const own = () => !navKey() || !seen || seen.entry === navKey();
  // The entry the caller shows, as far as it has heard; none from Back or Forward until the next read, when it still
  // shows the page left. An app can close it at any moment in between.
  let on: string | undefined;
  const here = () => !!on && on === navKey();
  // The document kept a place for this entry that its own record does not have.
  let late = false;
  // How the document reached the entry it is on, where the browser tells (the Navigation API).
  let arrival: string | undefined;
  function read() {
    const key = keyOf();
    if (!mounted || !key) {
      hasStored.value = false;
      return;
    }
    const { owner, field } = look(key);
    const state = window.history.state;
    const stored = record(state) && Object.hasOwn(state, key) && !(SCROLL.test(key) && copied(state)) ? state[key] : undefined;
    late = false;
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
      late = JSON.stringify(parse(stored ?? null)) !== JSON.stringify(value.value);
      return;
    }
    hasStored.value = stored !== undefined;
    value.value = parse(stored ?? null);
  }
  function save(next: T) {
    const key = keyOf();
    if (!mounted || !key) return;
    const clean = parse(next);
    if (pending.size && entryId() !== pendingEntry) flush();
    if (!pending.size) pendingEntry = entryId();
    const { owner, field } = look(key);
    pending.set(key, { value: clean, owner, field });
    hasStored.value = true;
    value.value = clean;
    schedule(!!options.urgent);
    window.dispatchEvent(new CustomEvent(changed, { detail: key }));
  }
  // Leaving an entry, even one this caller never wrote (a push it stayed on),
  // keeps its place there in the document, so a traversal back finds it.
  function keep(owner: object, field: string, mine: boolean) {
    const live = options.current?.(mine);
    if (live !== undefined) remember(owner, field, parse(live));
  }
  const left = (event: Event) => {
    const { from, navigationType } = event as Event & { from?: { key: string }; navigationType?: string };
    const key = keyOf();
    const now = navKey();
    // An app that pushes from its own listener makes these events arrive inner first: go by the entry shown, not by from.
    if (!from || from.key === now || on === now) return;
    arrival = navigationType;
    // A write that still waits for the page left is older than what the caller shows now.
    if (pending.size && entryId() !== pendingEntry) flush();
    if (key && on) keep(window, fieldOf(key, on), seen?.entry === on);
    on = navigationType === "traverse" ? undefined : now;
    options.moved?.(navigationType === "push");
  };
  // On an entry whose last place never reached its record: write it now, so a reload finds it too.
  const resume = () => {
    read();
    if (late && options.moved && navKey()) save(value.value);
  };
  // Without the Navigation API only an entry this caller last read or wrote is known.
  const traverse = () => {
    if (!navigationApi() && seen && seen.entry !== entryId()) keep(seen.owner, seen.field, true);
    // A fragment link also fires popstate, on a new entry: what is shown stays, as after pushState.
    if (arrival === "push") hasStored.value = false;
    else resume();
  };
  const sync = (event: Event) => {
    if ((event as CustomEvent).detail === keyOf()) read();
  };
  onMounted(() => {
    mounted = true;
    resume();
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
  /** Whether the page's own state still has this field; an app can replace that state without copying it. */
  const kept = () => window.history.state?.[keyOf()] !== undefined;
  // Only call restore after pushState. Unlike traversal it starts fresh,
  // even if a router spread the previous entry into the new one.
  return { state: value, hasStored, save, read, resume, own, here, kept, keyed: keyOf, pushed: () => arrival === "push", restore: () => save(parse(null)) };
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

const anchors = new WeakMap<HTMLElement, { holds: number; value: string; top: number; tell?: () => void }>();
/** Keeps the browser from moving a pane for content that changes above what it shows, until the returned function runs.
 *  With tell, content can move the pane meanwhile; tell runs before the one scroll event that follows, which the reader
 *  did not cause. */
export function holdAnchor(el: HTMLElement, tell?: () => void) {
  const { style } = el;
  const held = anchors.get(el) ?? { holds: 0, value: style.getPropertyValue("overflow-anchor"), top: el.scrollTop };
  held.holds += 1;
  held.tell ??= tell;
  anchors.set(el, held);
  style.setProperty("overflow-anchor", "none");
  // Chromium keeps the row it last anchored to meanwhile, and would jump back to it at the next change. Only a scroll
  // makes it forget; that would stop a scroll of the reader, so it waits until the pane rests.
  let last: number | undefined;
  let still = 0;
  const settle = () => {
    if (held.holds || anchors.get(el) !== held) return;
    const top = el.scrollTop;
    // A wheel turn or a key can take a few frames to move the pane.
    still = top === last ? still + 1 : 0;
    if (el.isConnected && still < 6) {
      last = top;
      requestAnimationFrame(settle);
      return;
    }
    anchors.delete(el);
    // An empty value removes the property. A value the app has set meanwhile stays.
    if (style.getPropertyValue("overflow-anchor") === "none") style.setProperty("overflow-anchor", held.value);
    // Without tell, a pane that is somewhere else was scrolled.
    if (!top || (!held.tell && top !== held.top)) return;
    held.tell?.();
    el.scrollTop = top - 1;
    el.scrollTop = top;
  };
  return () => {
    held.holds -= 1;
    settle();
  };
}

// onApply lets a caller tell that scroll event apart from one the reader caused.
// Content can arrive after mount, so a position the element cannot reach yet
// is retried each frame for up to 1.5 s, until the reader presses or turns the
// wheel, and after that whenever the content grows, until the reader scrolls.
// id may be a function, resolved on every read and write; an empty id keeps
// nothing. The returned restore also carries reread, for a changed key, close,
// to call before the area gives up its key, and jumped, to call right after a
// scroll by script: a pane that waits may already be there, so no event tells.
const RETRY = 1500;
const retryMs = () => {
  const override = (globalThis as { __J3_SCROLL_RETRY_MS__?: unknown }).__J3_SCROLL_RETRY_MS__;
  return typeof override === "number" && Number.isFinite(override) && override > 0 ? override : RETRY;
};
export function useScrollMemory(
  id: string | (() => string),
  target: Readonly<Ref<HTMLElement | null | undefined>>,
  routerKey?: () => string,
  onApply?: () => void,
  refreshing?: () => boolean,
) {
  let element: HTMLElement | null = null;
  let lastElement: HTMLElement | null = null;
  // What the last apply reached; an axis still there keeps its stored place, also
  // when the pane is too short to show it.
  let applied: Position = { top: 0, left: 0 };
  // The stored value the pane shows. A newer one that is not applied yet can belong to another page.
  let showing: Position | undefined;
  const at = (el: HTMLElement): Position => ({ top: el.scrollTop, left: el.scrollLeft });
  const place = (el: HTMLElement): Position => ({
    top: el.scrollTop === applied.top ? entry.state.value.top : el.scrollTop,
    left: el.scrollLeft === applied.left ? entry.state.value.left : el.scrollLeft,
  });
  const hidden = (el: HTMLElement) => el.isConnected && el.checkVisibility?.() === false;
  // Not displayed: it has no box, reads 0, and is back where it was when it shows again. In a closed details a pane still has a box and does move.
  const gone = (el: HTMLElement) => hidden(el) && !el.getClientRects().length;
  // The content shrank below what the pane showed, so the browser put the pane at its new end.
  const cut = (was: number, cur: number, size: number, room: number) =>
    Math.abs(was) > size - room + 1 && Math.abs(Math.abs(cur) - size + room) <= 1;
  const fresh = (when: number) => performance.now() - when < 100;
  // After a push the stored place is still the entry's before it: there only what the pane shows counts.
  // A pane that is not displayed reads 0 and shows nothing. The browser moves a pane by itself too: to its start when its
  // element moves in the document, and to its new end when its content shrinks. No scroll event tells yet, so there a
  // position only replaces a place right after the reader's own input.
  const shown = (own: boolean) => {
    const el = element;
    if (!el?.isConnected || hidden(el)) return undefined;
    const { top, left } = at(el);
    if (!own) return { top, left };
    if (entry.state.value !== showing) return undefined;
    const pushedBack = (!top && !left && (applied.top || applied.left))
      || (top < applied.top && top >= el.scrollHeight - el.clientHeight - 1)
      || (Math.abs(left) < Math.abs(applied.left) && Math.abs(left) >= el.scrollWidth - el.clientWidth - 1);
    return pushedBack && !fresh(acted) ? undefined : place(el);
  };
  let retry = 0;
  let settling = 0;
  // Ends the wait for content that gives the stored place room.
  let rest = () => {};
  let jumped = () => {};
  // The address the pane was last put in place at. Without the Navigation API nothing else tells of another page.
  let page = "";
  // The pane was still there a frame after a push, so the reader saw it on the new page.
  let stayed = false;
  let acted = -Infinity;
  // Save what no scroll event will: a scroll in the last frame before the pane closes, a place the app dropped from the
  // page's state, and the place a pane shows on a page the app pushed under it.
  const close = () => {
    // Only on the page the pane shows; without the Navigation API nothing tells.
    if (!entry.here() || !entry.keyed()) return;
    const own = entry.own();
    const now = shown(own);
    if (own && !entry.kept() && window.location.href === page) {
      // Also from a pane that is hidden or already taken out: its place is known.
      const known = now ?? entry.state.value;
      if (known.top || known.left) entry.save(known);
    } else if (element && now) {
      const { top, left } = at(element);
      if (own ? top !== applied.top || left !== applied.left : stayed && (top || left)) entry.save(now);
    }
  };
  const moved = (push: boolean) => {
    stayed = false;
    cancelAnimationFrame(settling);
    if (!push) return;
    // The stored place belongs to the page left.
    rest();
    settling = requestAnimationFrame(() => {
      stayed = true;
      if (!retry) close();
    });
  };
  const entry = useEntry<Position>(typeof id === "string" ? `j3:scroll:${id}` : () => (id() ? `j3:scroll:${id()}` : ""), (data) => ({
    top: record(data) && finite(data.top) ? data.top : 0,
    left: record(data) && finite(data.left) ? data.left : 0,
  }), routerKey, { current: shown, moved });
  // A kept-alive element is detached while inactive; show its position again on return.
  let inactive = false;
  onDeactivated(() => { inactive = true; });
  onActivated(() => {
    inactive = false;
    entry.resume();
  });
  onMounted(() => watch(target, (next, previous, cleanup) => {
    element = next ?? null;
    if (!next) return;
    const el = next;
    // The place reached belongs to the element before. Vue clears the ref to null in between, so compare with the last element.
    if (lastElement && lastElement !== el) applied = { top: 0, left: 0 };
    lastElement = el;
    const cancel = () => {
      cancelAnimationFrame(retry);
      retry = 0;
    };
    let release: (() => void) | undefined;
    let less = 0;
    let opening = false;
    // 0: idle, 1: refreshing is true, 2: refresh ended while hidden or gliding and will finish once visible and settled.
    let hold: 0 | 1 | 2 = 0;
    let savingHold: Position | null = null;
    let canceled: Position | null = null;
    // Where a smooth jump to the top has come, until it is there, hidden or the reader does something.
    let from = 0;
    let glide = 0;
    let still = 0;
    const stopGlide = () => {
      cancelAnimationFrame(glide);
      glide = from = still = 0;
    };
    const watchGlide = () => {
      cancelAnimationFrame(glide);
      if (!from || !el.scrollTop) return stopGlide();
      const prev = el.scrollTop;
      glide = requestAnimationFrame(() => {
        glide = 0;
        if (!from || !el.isConnected) return;
        if (hidden(el)) {
          stopGlide();
          if (!hold) {
            started = performance.now();
            opening = true;
          }
          return apply();
        }
        if (!el.scrollTop || (still = el.scrollTop === prev ? still + 1 : 0) >= 6) {
          stopGlide();
          if (release) again();
        } else watchGlide();
      });
    };
    let clicked = -Infinity;
    const input = () => {
      acted = performance.now();
      less = 0;
      if (from && hold === 2) stopWait();
      stopGlide();
      cancel();
    };
    // What the reader opens or closes in the pane changes right after the click. Then they are using what it shows.
    const click = (event: Event) => {
      if (event.isTrusted) clicked = performance.now();
    };
    const same = () => entry.keyed() && entry.own() && window.location.href === page;
    const tell = () => onApply?.();
    const stopWait = () => {
      hold = 0;
      savingHold = null;
      opening = false;
      cancel();
      wait(false);
    };
    const keep = (pos: Position) => {
      stopWait();
      if (entry.keyed()) page = window.location.href;
      entry.save(pos);
      canceled = entry.state.value;
    };
    jumped = () => {
      if (!entry.keyed()) return;
      const left = gone(el) ? entry.state.value.left : place(el).left;
      if (!gone(el)) applied = at(el);
      stopGlide();
      // A hidden pane cannot smoothly animate; apply() puts it at { top: 0, left } when shown.
      from = hidden(el) ? 0 : el.scrollTop;
      keep({ top: 0, left });
    };
    const added = new Set<Element>();
    let rw = 0;
    let rh = 0;
    // A frame later, a scroll made together with the growth has told of itself.
    // If an earlier ResizeObserver (such as J3ScrollArea mounting a second gutter) already shrank el this frame,
    // either the last laid-out size or the gathered contentRect exceeds clientWidth/clientHeight so the queued scroll stays browser-caused.
    const sizes = window.ResizeObserver && new ResizeObserver((entries) => {
      if (!release) return;
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      if (cw || ch) {
        let w = rw;
        let h = rh;
        for (const e of entries) if (e.target === el) {
          const r = e.contentRect;
          if (r.width > w) w = r.width;
          if (r.height > h) h = r.height;
        }
        if (w > cw + 1 || h > ch + 1) less = 2;
        rw = cw;
        rh = ch;
      }
      again();
    });
    const changes = window.MutationObserver && new MutationObserver((records) => {
      for (const rec of records) {
        if (rec.target === el) {
          for (const node of rec.addedNodes) if (node.nodeType === 1) added.add(node as Element);
          for (const node of rec.removedNodes) if (node.nodeType === 1) sizes?.unobserve(node as Element);
        }
        if (!gone(el) && (rec.removedNodes.length || rec.type === "characterData")) less = 2;
      }
      again();
    });
    const wait = (on: boolean) => {
      if (on === !!release) return;
      added.clear();
      less = 0;
      rw = on ? el.clientWidth : 0;
      rh = on ? el.clientHeight : 0;
      if (on) {
        release = holdAnchor(el, tell);
        for (const box of [el, ...el.children]) sizes?.observe(box);
        changes?.observe(el, { childList: true, subtree: true, characterData: true });
      } else {
        release?.();
        release = undefined;
        sizes?.disconnect();
        changes?.disconnect();
      }
    };
    rest = () => {
      hold = 0;
      if (!retry || !opening) stopWait();
    };
    const again = () => {
      if (retry) return;
      retry = requestAnimationFrame(() => {
        retry = 0;
        if (!el.isConnected) return;
        if (fresh(clicked) && !hidden(el)) keep(at(el));
        else apply();
      });
    };
    let started = 0;
    const apply = (finishing = false) => {
      const { top, left } = entry.state.value;
      const late = performance.now() - started >= retryMs();
      const ok = same();
      if (hold && !ok) {
        hold = 0;
        if (!opening) {
          stopWait();
          return close();
        }
        if (finishing) return;
      }
      const done = finishing || (hold === 2 && !hidden(el) && !from);
      if (!hold && !done && (late ? !ok : window.location.href !== page && !navKey())) {
        stopWait();
        return close();
      }
      for (const box of added) if (box.parentElement === el) sizes?.observe(box);
      added.clear();
      const read = () => {
        if (gone(el)) less && (less -= 1);
        else {
          less = 0;
          applied = at(el);
        }
      };
      // After the first tries (or while refreshing), wait until there is room for the saved place —
      // unless a refresh just finished, in which case move as far as the new content allows and stop waiting.
      if ((hold === 1 || late) && !done
        && (el.scrollHeight - el.clientHeight < Math.abs(top) - 1 || el.scrollWidth - el.clientWidth < Math.abs(left) - 1)) {
        // The browser's own move after content went. Its scroll event can come when the content is back.
        if (less) {
          read();
          if (less) again();
        }
        return;
      }
      const before = at(el);
      // Assigning scrollLeft while a smooth vertical jump runs cancels the browser's animation.
      if (!from) {
        el.scrollTop = top;
        el.scrollLeft = left;
      }
      // A smaller pane can clamp either axis. Remember what the browser
      // applied so its queued scroll event cannot overwrite the shared value.
      read();
      if (el.scrollTop !== before.top || el.scrollLeft !== before.left) tell();
      // A hidden pane reads 0, also when that is the place: the browser brings back another one as it shows.
      const reached = !entry.keyed() || (!hidden(el) && (from > 0 || Math.abs(applied.top - top) < 2) && Math.abs(applied.left - left) < 2);
      if (reached) opening = false;
      if (done) hold = !reached && (hidden(el) || from) ? 2 : 0;
      wait(el.isConnected && (hold > 0 || (!reached && opening)));
      if (release && opening && !late) again();
      else if (!entry.own()) close();
    };
    // The reader can scroll a page from the server before it hydrates. Without a stored place, that one stays. Only the
    // run at mount has no previous target (null when there was none): a target that arrives later is not the server's.
    const stays = previous === undefined && !entry.hasStored.value && (el.scrollTop || el.scrollLeft);
    if (stays) entry.save(at(el));
    // An area without a key stores nothing, so it has no place to apply here.
    const stop = watch(entry.state, (stored) => {
      showing = stored;
      if (stored === savingHold) {
        savingHold = null;
        return;
      }
      const cancelled = stored === canceled;
      canceled = null;
      stopWait();
      started = performance.now();
      page = window.location.href;
      if (cancelled && from && !hidden(el)) watchGlide();
      else stopGlide();
      opening = true;
      if (!cancelled && refreshing?.() && same() && (stored.top || stored.left)) {
        hold = 1;
        wait(true);
      }
      apply();
    }, { immediate: !stays || entry.hasStored.value, flush: "post" });
    const stopRefresh = refreshing && watch(refreshing, (on) => {
      if (on) {
        if (!same()) return;
        const next = !inactive && !release && (el.scrollTop !== applied.top || el.scrollLeft !== applied.left) && shown(true);
        if (next) {
          stopGlide();
          keep(next);
        }
        const cur = entry.state.value;
        if (!opening && !cur.top && !cur.left) return;
        if (canceled === cur) {
          canceled = null;
          if (!inactive && !gone(el)) applied = at(el);
          savingHold = cur;
          if (from) watchGlide();
        }
        hold = 1;
        wait(true);
        return;
      }
      void nextTick(() => {
        if (hold !== 1 || refreshing() || !el.isConnected) return;
        cancel();
        apply(true);
      });
    }, { flush: "sync" });
    const save = () => {
      const { top, left } = at(el);
      if (gone(el)) {
        less = 0;
        return;
      }
      if (top === applied.top && left === applied.left) return;
      if (from && top <= from) {
        applied.top = top;
        from = top;
        if (!from) {
          stopGlide();
          if (release) again();
        }
        if (left === applied.left) return;
      } else {
        stopGlide();
      }
      // Content that shrinks while the pane waits, such as a placeholder that goes, doesn't end the wait.
      const browsers = (was: number, cur: number, size: number, room: number) =>
        cur === was || (less > 0 && !fresh(acted) && Math.abs(cur) < Math.abs(was)) || cut(was, cur, size, room);
      if (release && !fresh(clicked) && browsers(applied.top, top, el.scrollHeight, el.clientHeight)
        && browsers(applied.left, left, el.scrollWidth, el.clientWidth)) {
        applied = { top, left };
        return;
      }
      // Clamping a settled pane leaves Chromium's scroll anchor on the old row, which would pull the pane back when content grows.
      const clamped = !release && top > 0 && cut(applied.top, top, el.scrollHeight, el.clientHeight);
      keep(entry.own() ? place(el) : { top, left });
      if (clamped) holdAnchor(el, tell)();
    };
    const inputs = ["wheel", "pointerdown", "keydown", "touchstart"] as const;
    el.addEventListener("scroll", save, { passive: true });
    for (const type of inputs) el.addEventListener(type, input, { passive: true });
    el.addEventListener("click", click, true);
    cleanup(() => {
      element = null;
      stop();
      stopRefresh?.();
      stopGlide();
      stopWait();
      cancelAnimationFrame(settling);
      el.removeEventListener("scroll", save);
      for (const type of inputs) el.removeEventListener(type, input);
      el.removeEventListener("click", click, true);
    });
  }, { immediate: true }));
  // Without its key the pane has nothing to wait for.
  onUpdated(() => entry.keyed() || rest());
  return Object.assign(entry.restore, { reread: entry.resume, jumped: () => jumped(), restored: entry.hasStored, pushed: entry.pushed, close });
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

export interface DocumentPlace {
  page: number;
  zoom: number;
}

/** Page and zoom of a document viewer. key is resolved on every read and write; an empty key keeps nothing. */
export function useDocumentMemory(key: () => string, current: () => DocumentPlace | undefined, routerKey?: () => string) {
  return useEntry<DocumentPlace | null>(
    key,
    (data) => (record(data) && finite(data.page) && finite(data.zoom) ? { page: data.page, zoom: data.zoom } : null),
    routerKey,
    { current },
  );
}
