import type { Directive } from "vue";
import { matches } from "../metadata/display";
import { numberText } from "./money";

let pluralRules: Intl.PluralRules | undefined;
function getPluralRules(): Intl.PluralRules {
  return (pluralRules ??= new Intl.PluralRules("en"));
}

/** Formats a plain table cell value matching v1.38 data.js `cellText()`. */
export function formatTableCellText(value: unknown): string {
  if (value === "" || value == null) return "—";
  return numberText(value);
}

/** Formats a count with a space and proper English plural (Rulebook §2, v1.38 count.js). */
export function tableCountText(value: number, one: string, many = `${one}s`): string {
  const n = Number(value);
  return `${Number.isFinite(n) ? numberText(n) : String(value)} ${getPluralRules().select(n) === "one" ? one : many}`;
}

/** Exact-first then fuzzy filter matching v1.38 matches.js `filtered()`. */
export function filterTableRows<T>(items: readonly T[], query: string, toText: (item: T) => string): T[] {
  if (!query.trim()) return [...items];
  const direct = items.filter((item) => matches(toText(item), query, false));
  return direct.length ? direct : items.filter((item) => matches(toText(item), query, true));
}

// Table column flexibility and device-pixel header separator directive ported from frozen v1.38 rules.js:61-80.
// Marks the designated flexible column cells (and colSpan > 1 cells such as empty states) with data-flexible so
// narrow columns size to their longest content while one flexible column absorbs remaining width.

let pending: Set<HTMLTableElement> | undefined;
let cleanups: WeakMap<HTMLTableElement, () => void> | undefined;
let frameId: number | null = null;

function flush(): void {
  frameId = null;
  if (!pending) return;
  const writes: Array<() => void> = [];
  for (const table of pending) {
    measureTable(table, writes);
  }
  pending.clear();
  for (const write of writes) {
    write();
  }
}

export function scheduleTableRule(table: HTMLTableElement): void {
  if (typeof requestAnimationFrame !== "function") {
    const writes: Array<() => void> = [];
    measureTable(table, writes);
    for (const write of writes) write();
    return;
  }
  (pending ??= new Set()).add(table);
  if (frameId === null) {
    frameId = requestAnimationFrame(flush);
  }
}

function measureTable(table: HTMLTableElement, writes: Array<() => void>): void {
  if (!table.isConnected) return;
  const head = table.tHead?.rows[0];
  if (!head) return;
  const columns = Array.from(head.cells);
  if (!columns.length) return;

  let fill = Number(table.dataset.fill);
  if (!(Number.isInteger(fill) && fill >= 0 && fill < columns.length)) {
    fill = -1;
    for (let i = columns.length - 1; i >= 0; i -= 1) {
      if (!columns[i]!.classList.contains("j3-table-numeric")) {
        fill = i;
        break;
      }
    }
  }
  if (fill < 0) fill = columns.length - 1;

  for (const row of Array.from(table.rows)) {
    for (const cell of Array.from(row.cells)) {
      const isFill = cell.cellIndex === fill || cell.colSpan > 1;
      if (cell.hasAttribute("data-flexible") !== isFill) {
        writes.push(() => {
          cell.toggleAttribute("data-flexible", isFill);
        });
      }
    }
  }

  // Exact 1 device pixel for the header vertical separator gradient stop, matching v1.38 rules.js:78.
  if (typeof window !== "undefined") {
    const dpr = window.devicePixelRatio || 1;
    const nextPixel = `${1 / dpr}px`;
    if (head.style.getPropertyValue("--_j3-sep-pixel") !== nextPixel) {
      writes.push(() => {
        head.style.setProperty("--_j3-sep-pixel", nextPixel);
      });
    }
  }
}

function attachTable(table: HTMLTableElement): void {
  const map = (cleanups ??= new WeakMap());
  if (map.has(table)) return;
  const resize = typeof ResizeObserver === "function"
    ? new ResizeObserver(() => scheduleTableRule(table))
    : null;
  resize?.observe(table);

  const mutation = typeof MutationObserver === "function"
    ? new MutationObserver(() => scheduleTableRule(table))
    : null;
  mutation?.observe(table, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["data-fill", "colspan", "class"],
  });

  scheduleTableRule(table);

  let disposed = false;
  if (typeof document !== "undefined" && document.fonts?.ready) {
    void document.fonts.ready.then(() => {
      if (!disposed && table.isConnected) scheduleTableRule(table);
    });
  }

  map.set(table, () => {
    disposed = true;
    pending?.delete(table);
    resize?.disconnect();
    mutation?.disconnect();
  });
}

/** Vue directive applying v1.38 flexible-column and separator rules to a <table> element (SSR-safe). */
export const vTableRules: Directive<HTMLTableElement, void> = {
  mounted(el) {
    attachTable(el);
  },
  updated(el) {
    scheduleTableRule(el);
  },
  unmounted(el) {
    cleanups?.get(el)?.();
    cleanups?.delete(el);
  },
};
