import { onBeforeUnmount } from "vue";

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
