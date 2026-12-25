import { onBeforeUnmount, toRaw } from "vue";

// Pointer-capture drag transaction and list item identity helpers ported from v1.38 drag.js and parts.js.

export interface J3DragCallbacks {
  move?: (event: PointerEvent) => void;
  commit?: (event?: PointerEvent) => void;
  restore?: () => void;
  finish?: (result: "commit" | "cancel" | "lost") => void;
}

export type J3DragCapture = ((event: PointerEvent, callbacks: J3DragCallbacks) => boolean) & {
  cancel: () => void;
};

/** One pointer-capture drag transaction per pointer, with Escape cancellation, programmatic cancel, and unmount cleanup. */
export function useDrag(): J3DragCapture {
  const active = new Map<number, (event: PointerEvent | null, reason?: "commit" | "cancel" | "lost") => void>();

  function cancel(): void {
    for (const end of [...active.values()]) end(null, "cancel");
  }

  function onEscape(event: KeyboardEvent): void {
    if (event.key !== "Escape" || !active.size) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    cancel();
  }

  onBeforeUnmount(() => {
    for (const end of [...active.values()]) end(null, "lost");
  });

  function start(event: PointerEvent, { move, commit, restore, finish }: J3DragCallbacks): boolean {
    if (event.button !== 0 || active.has(event.pointerId)) return false;
    const node = event.currentTarget as HTMLElement | null;
    if (!node) return false;
    const id = event.pointerId;
    let captured = false;
    if (typeof node.setPointerCapture === "function") {
      try {
        node.setPointerCapture(id);
        captured = true;
      } catch {
        // Synthetic events without an active pointer may throw NotFoundError.
      }
    }

    const track = (next: PointerEvent): void => {
      if (next.pointerId === id) move?.(next);
    };

    const end = (next: PointerEvent | null, reason?: "commit" | "cancel" | "lost"): void => {
      if (!active.has(id) || (next && next.pointerId !== id)) return;
      active.delete(id);
      node.removeEventListener("pointermove", track);
      node.removeEventListener("pointerup", onEnd);
      node.removeEventListener("pointercancel", onEnd);
      node.removeEventListener("lostpointercapture", onEnd);
      if (!active.size && typeof window !== "undefined") {
        window.removeEventListener("keydown", onEscape, true);
      }
      if (typeof node.releasePointerCapture === "function") {
        const hasCapture = typeof node.hasPointerCapture === "function" ? node.hasPointerCapture(id) : captured;
        if (hasCapture) {
          try {
            node.releasePointerCapture(id);
          } catch {
            // Capture may already have been released externally.
          }
        }
      }
      const result: "commit" | "cancel" | "lost" =
        reason ?? (next?.type === "pointerup" ? "commit" : next?.type === "pointercancel" ? "cancel" : "lost");
      if (result === "commit") commit?.(next ?? undefined);
      if (result === "cancel") restore?.();
      finish?.(result);
    };

    const onEnd = (next: PointerEvent): void => end(next);

    active.set(id, end);
    node.addEventListener("pointermove", track);
    node.addEventListener("pointerup", onEnd);
    node.addEventListener("pointercancel", onEnd);
    node.addEventListener("lostpointercapture", onEnd);
    if (typeof window !== "undefined") {
      window.addEventListener("keydown", onEscape, true);
    }
    return true;
  }

  return Object.assign(start, { cancel });
}

/** Extracts display label from a list item (v1.38 parts.js label). */
export function listItemLabel(item: unknown): string {
  if (item !== null && typeof item === "object") {
    const record = item as Record<string, unknown>;
    if (record.label != null) return String(record.label);
    if (record.title != null) return String(record.title);
    if (record.name != null) return String(record.name);
  }
  return String(item ?? "");
}

/** Extracts namespaced stable key from a list item so numeric ids never collide with index fallbacks or string ids. */
export function listItemKey(item: unknown, index: number): string {
  if (item !== null && typeof item === "object") {
    const record = item as Record<string, unknown>;
    if (typeof record.id === "string" || (typeof record.id === "number" && Number.isFinite(record.id))) {
      return `id:${typeof record.id}:${record.id}`;
    }
    if (typeof record.key === "string" || (typeof record.key === "number" && Number.isFinite(record.key))) {
      return `key:${typeof record.key}:${record.key}`;
    }
  }
  return `idx:${index}`;
}

/** Assigns unique render identities across a list by disambiguating duplicate base keys with an occurrence counter. */
export function listItemRenderKeys(items: readonly unknown[]): string[] {
  const seen = new Map<string, number>();
  return items.map((item, index) => {
    const base = listItemKey(item, index);
    const occurrence = seen.get(base) ?? 0;
    seen.set(base, occurrence + 1);
    return `${base}#${occurrence}`;
  });
}

export interface ListKeyEntry {
  baseKey: string;
  hasExplicitKey: boolean;
  renderKey: string;
}

/**
 * Per-instance render key resolver for J3List.
 * - Unique explicit keys (id/key) stay deterministic across clones so cloned-item reorders preserve DOM/focus.
 * - Colliding object items receive stable per-instance WeakMap tokens (`dup-obj:<n>`) so sibling key mutations
 *   never shift keys between rows and same-ref reorders preserve row-local component state.
 * - Previously unique objects that later encounter a duplicate keep their existing render key while the new
 *   colliding object receives a fresh `dup-obj:<n>` token.
 * - Repeated identical object references (`[A, A]`) and colliding primitives are disambiguated per render so
 *   every rendered row always has a strictly unique Vue key.
 */
export function createListKeyResolver(): {
  resolve: (items: readonly unknown[]) => ListKeyEntry[];
  clear: () => void;
} {
  const objectTokens = new WeakMap<object, string>();
  let prevObjectKeys = new Map<object, { baseKey: string; renderKey: string }>();
  let tokenSeq = 0;

  function allocateToken(rawObj: object): string {
    let token = objectTokens.get(rawObj);
    if (!token) {
      tokenSeq += 1;
      token = `dup-obj:${tokenSeq}`;
      objectTokens.set(rawObj, token);
    }
    return token;
  }

  function claimUnique(candidate: string, used: Set<string>): string {
    if (!used.has(candidate)) {
      used.add(candidate);
      return candidate;
    }
    let suffix = 1;
    while (used.has(`${candidate}#${suffix}`)) {
      suffix += 1;
    }
    const unique = `${candidate}#${suffix}`;
    used.add(unique);
    return unique;
  }

  function resolve(items: readonly unknown[]): ListKeyEntry[] {
    const count = items.length;
    const baseKeys = new Array<string>(count);
    const hasExplicit = new Array<boolean>(count);
    const rawObjects = new Array<object | null>(count);
    const baseCounts = new Map<string, number>();

    for (let i = 0; i < count; i += 1) {
      const item = items[i];
      const base = listItemKey(item, i);
      baseKeys[i] = base;
      hasExplicit[i] = base.startsWith("id:") || base.startsWith("key:");
      rawObjects[i] = item !== null && typeof item === "object" ? toRaw(item) : null;
      baseCounts.set(base, (baseCounts.get(base) ?? 0) + 1);
    }

    const renderKeys = new Array<string>(count);
    const used = new Set<string>();

    // Pass 1: preserve stable keys for objects that already have a collision token in `objectTokens`,
    // or that rendered with the same explicit baseKey in the immediately preceding render.
    for (let i = 0; i < count; i += 1) {
      const rawObj = rawObjects[i];
      if (!rawObj) continue;
      const existingToken = objectTokens.get(rawObj);
      if (existingToken && !used.has(existingToken)) {
        renderKeys[i] = existingToken;
        used.add(existingToken);
        continue;
      }
      const prev = prevObjectKeys.get(rawObj);
      if (prev && hasExplicit[i] && prev.baseKey === baseKeys[i] && !used.has(prev.renderKey)) {
        renderKeys[i] = prev.renderKey;
        used.add(prev.renderKey);
      }
    }

    // Pass 2: assign keys to all remaining entries.
    for (let i = 0; i < count; i += 1) {
      if (renderKeys[i] !== undefined) continue;
      const base = baseKeys[i];
      const rawObj = rawObjects[i];
      const collides = (baseCounts.get(base) ?? 0) > 1 || used.has(base);
      if (rawObj && collides) {
        const token = allocateToken(rawObj);
        renderKeys[i] = claimUnique(token, used);
      } else {
        renderKeys[i] = claimUnique(base, used);
      }
    }

    const nextPrev = new Map<object, { baseKey: string; renderKey: string }>();
    for (let i = 0; i < count; i += 1) {
      const rawObj = rawObjects[i];
      if (rawObj && !nextPrev.has(rawObj)) {
        nextPrev.set(rawObj, { baseKey: baseKeys[i], renderKey: renderKeys[i] });
      }
    }
    prevObjectKeys = nextPrev;

    return baseKeys.map((baseKey, i) => ({
      baseKey,
      hasExplicitKey: hasExplicit[i],
      renderKey: renderKeys[i],
    }));
  }

  function clear(): void {
    prevObjectKeys = new Map();
  }

  return { resolve, clear };
}
