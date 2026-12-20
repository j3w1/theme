import { onBeforeUnmount, onMounted, warn, watch } from "vue";

// Scroll memory keys. An area remembers its position only under a scrollKey the
// app gives it, so a key never depends on which other areas are mounted. Two
// mounted areas never share one: an area whose key another mounted area holds
// waits for it and remembers nothing meanwhile. Keys can move between areas in
// one update (a list rendered by index), so a released key goes to the area
// waiting for it, and development builds warn only about an area still waiting
// once the update is done.

interface Holder {
  /** The key this area holds, or waits for. */
  want: string;
  key: string;
  /** Runs when the area gets a key after it asked for it. */
  got: () => void;
  /** Runs while the area still holds its key, just before releasing it on unmount or key change. */
  beforeRelease?: () => void;
}

const held = new Map<string, Holder>();
const waiting = new Map<string, Holder[]>();

/** Keys held by mounted areas. */
export const heldKeys = () => [...held.keys()];
/** Keys that mounted areas wait for. */
export const waitedKeys = () => [...waiting.keys()];

function give(holder: Holder, key: string) {
  held.set(key, holder);
  holder.key = key;
}

function release(holder: Holder) {
  const key = holder.key;
  if (key && held.get(key) === holder) holder.beforeRelease?.();
  holder.key = "";
  if (!key || held.get(key) !== holder) return;
  held.delete(key);
  const queue = waiting.get(key);
  const next = queue?.shift();
  if (!queue?.length) waiting.delete(key);
  if (next) {
    give(next, key);
    next.got();
  }
}

function unwait(holder: Holder) {
  const queue = waiting.get(holder.want);
  if (!queue) return;
  const at = queue.indexOf(holder);
  if (at >= 0) queue.splice(at, 1);
  if (!queue.length) waiting.delete(holder.want);
}

/**
 * Hold name() for this area while mounted. Returns the key, empty when the name
 * is empty or another mounted area holds it. onChange runs whenever the area
 * gets a key after mount: a changed name, or a key handed on by another area.
 * onBeforeRelease runs while the key is still held, right before release on unmount or key change.
 */
export function useAreaKey(name: () => string, onChange: () => void, onBeforeRelease?: () => void) {
  const holder: Holder = { want: "", key: "", got: onChange, beforeRelease: onBeforeRelease };
  function ask(next: string): boolean {
    holder.want = next;
    if (!next) return false;
    if (!held.has(next)) {
      give(holder, next);
      return true;
    }
    waiting.set(next, [...(waiting.get(next) ?? []), holder]);
    // A key moving between areas in one update reaches this one before the
    // update ends; only an area still waiting then shares a key by mistake.
    queueMicrotask(() => {
      if (holder.want === next && !holder.key) {
        warn(`J3ScrollArea: scrollKey "${next}" is already used by a mounted area, so this area does not remember its position until that area unmounts. Give each area its own scrollKey.`);
      }
    });
    return false;
  }
  onMounted(() => {
    ask(name());
    watch(name, (next) => {
      unwait(holder);
      release(holder);
      if (ask(next)) onChange();
    });
  });
  onBeforeUnmount(() => {
    unwait(holder);
    release(holder);
    holder.want = "";
  });
  return () => holder.key;
}
