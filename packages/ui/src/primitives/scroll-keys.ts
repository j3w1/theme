import { onBeforeUnmount, onMounted, warn, watch } from "vue";

// Scroll memory keys. An area remembers its position only under a scrollKey the
// app gives it, so a key never depends on which other areas are mounted. Two
// mounted areas never share one: while a key is held, a later area with the same
// key remembers nothing, and development builds warn about it.

const held = new Set<string>();

/** Keys held by mounted areas. */
export const heldKeys = () => [...held];

/**
 * Hold name() for this area while mounted. Returns the key, empty when the name
 * is empty or another mounted area holds it. onChange runs after the key changes.
 */
export function useAreaKey(name: () => string, onChange: () => void) {
  let key = "";
  function take(next: string) {
    if (!next) return;
    if (held.has(next)) {
      warn(`J3ScrollArea: scrollKey "${next}" is already used by a mounted area, so this area does not remember its position. Give each area its own scrollKey.`);
      return;
    }
    held.add(next);
    key = next;
  }
  function release() {
    if (key) held.delete(key);
    key = "";
  }
  onMounted(() => {
    take(name());
    watch(name, (next) => {
      release();
      take(next);
      onChange();
    });
  });
  onBeforeUnmount(release);
  return () => key;
}
