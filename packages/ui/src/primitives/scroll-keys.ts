import { onBeforeUnmount, onMounted, watch } from "vue";
import { entryId } from "./memory";

// Keys for areas that remember their scroll position. An area's key is its name
// (a scrollKey or a label) plus its order among the mounted areas with that name,
// in document order. Stored positions follow the areas: when an order changes, the
// area writes the position it shows under its new key, so the stored keys always
// match the document, and a reload with the same areas finds each its own. An area
// that mounts into an order another area of this document held in this history
// entry starts fresh and writes its own position there, instead of reading the
// other area's.

/** What a keyed area does when the registry settles its order. */
export interface AreaMemory {
  /** Write the position the area shows under its current key. */
  keep(): void;
  /** Read and show the position stored under its current key. */
  reread(): void;
}

interface Holder {
  name: string;
  order: number;
  joined: boolean;
  element: () => Element | null | undefined;
  memory: AreaMemory;
}

const holders = new Map<string, Holder[]>();
// Per name, how many orders areas of this document have used in the current entry.
const used = new Map<string, { entry: unknown; count: number }>();
const dirty = new Set<string>();
let queued = false;

/** Names with mounted keyed areas. */
export const keyedNames = () => [...holders.keys()];

function documentOrder(a: Holder, b: Holder) {
  const x = a.element();
  const y = b.element();
  if (x && y && x !== y && x.isConnected && y.isConnected) {
    return x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
  }
  // A detached (kept-alive) area keeps its order; a new one goes last.
  return (a.joined ? a.order : Number.MAX_SAFE_INTEGER) - (b.joined ? b.order : Number.MAX_SAFE_INTEGER);
}

function settle(name: string) {
  const list = holders.get(name);
  if (!list?.length) {
    holders.delete(name);
    used.delete(name);
    return;
  }
  const entry = entryId();
  const seen = used.get(name);
  // In another entry than last settled, only the areas still mounted have shown it.
  const count = seen && seen.entry === entry ? seen.count : list.filter((h) => h.joined).length;
  list.sort(documentOrder);
  const write: Holder[] = [];
  const read: Holder[] = [];
  list.forEach((holder, order) => {
    if (holder.joined) {
      if (holder.order !== order) write.push(holder);
    } else {
      holder.joined = true;
      (order < count ? write : read).push(holder);
    }
    holder.order = order;
  });
  used.set(name, { entry, count: Math.max(count, list.length) });
  for (const holder of write) holder.memory.keep();
  for (const holder of read) holder.memory.reread();
}

function mark(name: string) {
  dirty.add(name);
  if (queued) return;
  queued = true;
  // Mounts and unmounts of one patch settle together, after all their hooks.
  queueMicrotask(() => {
    queued = false;
    const names = [...dirty];
    dirty.clear();
    names.forEach(settle);
  });
}

/** Re-check the order of a name's areas, for a move that mounted nothing (a keyed reorder). */
export function recheck(name: string) {
  if ((holders.get(name)?.length ?? 0) > 1) mark(name);
}

/**
 * Hold an order for this area under name() while mounted. Returns the current
 * key, empty until the order is settled or when the name is empty.
 */
export function useAreaKey(name: () => string, element: () => Element | null | undefined, root: () => Element | null | undefined, memory: AreaMemory) {
  let holder: Holder | null = null;
  // A keyed move re-inserts the area without a hook of its own: watch its parent's children.
  let parent: Element | null = null;
  const moves = typeof MutationObserver === "function" ? new MutationObserver(() => {
    if (!holder) return;
    recheck(holder.name);
    follow();
  }) : null;
  function follow() {
    const next = root()?.parentElement ?? null;
    if (next === parent) return;
    moves?.disconnect();
    parent = next;
    if (parent) moves?.observe(parent, { childList: true });
  }
  function join(next: string) {
    if (!next) return;
    holder = { name: next, order: 0, joined: false, element, memory };
    const list = holders.get(next) ?? [];
    list.push(holder);
    holders.set(next, list);
    mark(next);
  }
  function leave() {
    if (!holder) return;
    const list = holders.get(holder.name) ?? [];
    list.splice(list.indexOf(holder), 1);
    mark(holder.name);
    holder = null;
  }
  onMounted(() => {
    follow();
    join(name());
    watch(name, (next) => {
      leave();
      join(next);
    });
  });
  onBeforeUnmount(() => {
    moves?.disconnect();
    leave();
  });
  return {
    key: () => (holder?.joined ? `${holder.name}#${holder.order}` : ""),
    recheck: () => holder && recheck(holder.name),
  };
}
