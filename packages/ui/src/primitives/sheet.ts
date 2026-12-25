import { computed, nextTick, onBeforeUnmount, onDeactivated, ref, shallowRef, watch, type Ref } from "vue";
import type { J3SheetRange, J3SheetSelection, J3SheetValue } from "../metadata/sheet-viewer";
import { indexOffset, virtualWindow } from "../metadata/virtual-list";
import { useDrag } from "./drag";
import { numberText } from "./money";

// Spreadsheet selection and its row window for J3SheetViewer, ported from v1.38 sheet.js.

interface Cell { r: number; c: number }
type Target = Readonly<Ref<HTMLElement | null>>;

/** A sheet with every row reachable: the headings are filled out to the longest row, so no value is hidden. */
export interface SheetGrid {
  name: string;
  columns: string[];
  rows: readonly (readonly J3SheetValue[])[];
  /** Columns whose first value is a number; their heading is right-aligned like the values under it. */
  numeric: boolean[];
  /** Decimal places shown per column: 4 for a rate, 2 for a heading that names a currency, else as given. */
  digits: (number | undefined)[];
}

/** The word "rate" or "rates", also beside "_" or a digit; v1.38 matches the letters anywhere, so "Crates" too. */
const RATE = /(?<![a-z])rates?(?![a-z])/i;

const list = (value: unknown): readonly any[] => (Array.isArray(value) ? value : []);

/** Reads one sheet from app data that may be missing or untyped. */
export function sheetGrid(sheet: unknown): SheetGrid | undefined {
  if (sheet === null || typeof sheet !== "object") return undefined;
  const { name, columns, rows } = sheet as Record<string, unknown>;
  const body = list(rows).map(list) as J3SheetValue[][];
  const width = body.reduce((most, row) => Math.max(most, row.length), list(columns).length);
  const headings = Array.from({ length: width }, (_, c) => String(list(columns)[c] ?? ""));
  return {
    name: String(name ?? ""),
    columns: headings,
    rows: body,
    numeric: headings.map((_, c) => typeof body.find(row => row[c] != null && row[c] !== "")?.[c] === "number"),
    digits: headings.map(text => (RATE.test(text) ? 4 : /\([A-Z]{3}\)/.test(text) ? 2 : undefined)),
  };
}

/** Spreadsheet column letters: 0 is A, 25 is Z, 26 is AA. */
export function columnLetter(column: number): string {
  let key = "";
  for (let i = column + 1; i > 0; i = Math.floor((i - 1) / 26)) key = String.fromCharCode(65 + ((i - 1) % 26)) + key;
  return key;
}

// A value holding a tab, a line break or a quote is quoted, so it lands in one cell when pasted.
const field = (value: unknown): string => {
  const text = String(value ?? "");
  return /[\t\r\n"]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

/** One cell as shown: grouped figures at the column's decimal places, a dash for no value, other values as text. */
export const cellText = (grid: SheetGrid, value: unknown, column: number): string => numberText(value, grid.digits[column]);

/** Longest line per column in characters, up to 40, counting a CJK character as two. */
export function columnWidths(grid: SheetGrid): number[] {
  const size = (text: string) => text.replace(/[^\u0000-\u10ff]/g, "  ").length;
  return grid.columns.map((heading, c) => Math.min(40, grid.rows.reduce(
    (most, row) => Math.max(most, size(cellText(grid, row[c], c))),
    size(`${columnLetter(c)} ${heading}`),
  )));
}

/** The whole sheet, headings first, as tab-separated text. */
export const sheetText = (grid: SheetGrid): string =>
  [grid.columns, ...grid.rows].map(row => row.map(field).join("\t")).join("\n");

const block = (a: Cell, b: Cell): J3SheetRange => ({
  top: Math.min(a.r, b.r), bottom: Math.max(a.r, b.r), left: Math.min(a.c, b.c), right: Math.max(a.c, b.c),
});
const inside = (ranges: readonly J3SheetRange[], r: number, c: number): boolean =>
  ranges.some(x => r >= x.top && r <= x.bottom && c >= x.left && c <= x.right);
const clamp = (value: number, max: number, min = 0): number => Math.max(min, Math.min(max, value));

/** Calls visit once per selected cell, row by row, however the blocks overlap. */
function eachCell(ranges: readonly J3SheetRange[], visit: (r: number, c: number) => void): void {
  const top = Math.min(...ranges.map(x => x.top));
  const bottom = Math.max(...ranges.map(x => x.bottom));
  for (let r = top; r <= bottom; r++) {
    const across = ranges.filter(x => r >= x.top && r <= x.bottom);
    if (!across.length) continue;
    const right = Math.max(...across.map(x => x.right));
    for (let c = Math.min(...across.map(x => x.left)); c <= right; c++) if (inside(across, r, c)) visit(r, c);
  }
}

/** Selected cells as tab-separated text. Every line starts at the selection's first column, so columns stay aligned. */
export function selectionText(rows: SheetGrid["rows"], ranges: readonly J3SheetRange[]): string {
  const left = Math.min(...ranges.map(x => x.left));
  const lines: string[][] = [];
  let line: string[] = [];
  let last = -1;
  eachCell(ranges, (r, c) => {
    if (r !== last) lines.push(line = []);
    last = r;
    while (line.length < c - left) line.push("");
    line.push(field(rows[r]?.[c]));
  });
  return lines.map(cells => cells.join("\t")).join("\n");
}

function selectionSummary(rows: SheetGrid["rows"], ranges: readonly J3SheetRange[]): string[] {
  let count = 0;
  let numbers = 0;
  let sum = 0;
  // Rounding lost by each addition, so a long column of prices adds up exactly.
  let lost = 0;
  if (rows.length) {
    eachCell(ranges, (r, c) => {
      const value = rows[r]?.[c];
      count++;
      if (typeof value !== "number" || !Number.isFinite(value)) return;
      numbers++;
      const next = sum + value;
      lost += Math.abs(sum) >= Math.abs(value) ? sum - next + value : value - next + sum;
      sum = next;
    });
  }
  sum += lost;
  return [
    `Count ${numberText(count)}`,
    `Sum ${numbers ? numberText(+sum.toFixed(8)) : "—"}`,
    `Average ${numbers ? numberText(sum / numbers, 2) : "—"}`,
  ];
}

/** Sheets longer than this draw only the rows near the view (A117's limit for J3DataTable). */
const WINDOW_FROM = 200;
/** One line of text, its padding and rule at the default text size, until a drawn row is measured. */
const ROW = 27;

/** The rows to draw. A short sheet is drawn whole; a long one keeps one view's height of rows on each side. */
export function useSheetWindow(count: () => number, view: Target) {
  const offset = ref(0);
  const height = ref(240);
  const row = ref(ROW);
  const windowed = computed(() => count() > WINDOW_FROM);
  const range = computed(() => windowed.value
    ? virtualWindow({
      count: count(), itemHeight: row.value, overscan: Math.ceil(height.value / row.value),
      offset: offset.value, viewport: height.value,
    })
    : { start: 0, end: count() });

  const drawn = () => view.value?.querySelectorAll<HTMLElement>("tbody > tr[data-row]");
  function sync(): void {
    const el = view.value;
    if (!el || !windowed.value) return;
    offset.value = el.scrollTop;
    height.value = el.clientHeight;
    const rows = drawn();
    if (!rows?.length) return;
    const size = (rows[rows.length - 1].getBoundingClientRect().bottom - rows[0].getBoundingClientRect().top) / rows.length;
    if (size > 0 && Math.abs(size - row.value) > 0.01) row.value = size;
  }
  /** Scrolls a row that may not be drawn into view, under the frozen heading. */
  function show(r: number): void {
    const el = view.value;
    if (!el || !windowed.value) return;
    const head = el.querySelector<HTMLElement>("thead")?.offsetHeight ?? 0;
    el.scrollTop = indexOffset(r, "nearest", {
      count: count(), itemHeight: row.value, offset: el.scrollTop, viewport: el.clientHeight - head,
    });
    sync();
  }

  watch([view, count], ([el], _, cleanup) => {
    if (!el) return;
    sync();
    el.addEventListener("scroll", sync, { passive: true });
    // The next frame, because a new row height changes the table this watches.
    let frame = 0;
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(sync);
    };
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(later) : undefined;
    observer?.observe(el);
    const table = el.querySelector("table");
    if (table) observer?.observe(table);
    cleanup(() => {
      el.removeEventListener("scroll", sync);
      cancelAnimationFrame(frame);
      observer?.disconnect();
    });
  }, { flush: "post" });

  return { range, row, windowed, show };
}

export interface SheetOptions {
  grid: Readonly<Ref<SheetGrid | undefined>>;
  /** Identifies the sheet on show; the selection returns to A1 when it changes. */
  sheet: () => unknown;
  /** Takes keyboard focus when a cell is pressed. */
  root: Target;
  /** The scrolling element around the table. */
  view: Target;
  /** Brings a row into the drawn window before it is measured. */
  show: (row: number) => void;
  select: (selection: J3SheetSelection) => void;
}

/** Spreadsheet selection: click, drag, Shift and Ctrl/⌘ blocks, whole rows and columns, touch handles and keys. */
export function useSheet({ grid, sheet, root, view, show, select }: SheetOptions) {
  const capture = useDrag();
  const anchor = shallowRef<Cell>({ r: 0, c: 0 });
  const cursor = shallowRef<Cell>({ r: 0, c: 0 });
  const prior = shallowRef<J3SheetRange[]>([]);
  /** Shown after a long press on touch, to extend the selection without fighting the scroll. */
  const handles = ref(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let leaving = false;
  /** One press at a time: a second finger is a pinch, which the browser takes over. */
  let held = false;
  // Loading, an error or a hidden KeepAlive page takes the grid away before the press can end.
  watch(view, element => { if (!element) capture.cancel(); });
  onDeactivated(() => capture.cancel());

  const last = (): Cell => ({
    r: Math.max(0, (grid.value?.rows.length ?? 0) - 1), c: Math.max(0, (grid.value?.columns.length ?? 0) - 1),
  });
  const ranges = computed(() => [...prior.value, block(anchor.value, cursor.value)]);
  // Copy text follows finished selections only, so dragging over a long sheet never rebuilds it.
  const settled = shallowRef<J3SheetRange[]>(ranges.value);
  /** The last finished selection, which a cancelled press puts back. A key may finish one during a press. */
  let finished = [anchor.value, cursor.value, prior.value] as const;
  const text = computed(() => (grid.value?.rows.length ? selectionText(grid.value.rows, settled.value) : ""));
  const summary = computed(() => selectionSummary(grid.value?.rows ?? [], ranges.value));
  const address = computed(() => columnLetter(cursor.value.c) + (cursor.value.r + 1));

  function start(a: Cell, b: Cell = a, append = false): void {
    prior.value = append ? ranges.value : [];
    anchor.value = a;
    cursor.value = b;
  }
  function settle(): void {
    settled.value = ranges.value;
    finished = [anchor.value, cursor.value, prior.value];
  }
  function reset(): void {
    capture.cancel();
    handles.value = false;
    start({ r: 0, c: 0 });
    settle();
  }
  watch(sheet, reset, { flush: "sync" });
  function fit(): void {
    const { r, c } = last();
    if (ranges.value.some(x => x.bottom > r || x.right > c)) reset();
  }
  // New rows for the same sheet keep the selection unless it no longer fits.
  watch(() => [last().r, last().c], fit, { flush: "sync" });

  function notify(): void {
    const { r, c } = cursor.value;
    settle();
    select({
      sheet: grid.value?.name ?? "", row: r, col: c, ref: address.value, value: grid.value?.rows[r]?.[c],
      ranges: ranges.value.map(range => ({ ...range })),
    });
  }

  /** Scrolls the active cell clear of the frozen heading and first column. */
  function reveal(): void {
    const el = view.value;
    const { r, c } = cursor.value;
    show(r);
    void nextTick(() => {
      const table = el?.querySelector("table");
      const row = table?.querySelector(`tbody > tr[data-row="${r}"]`)?.getBoundingClientRect();
      const heads = table?.querySelectorAll("thead th");
      const cell = heads?.[c + 1]?.getBoundingClientRect();
      if (!el || !heads || !row || !cell) return;
      const box = el.getBoundingClientRect();
      if (!c) el.scrollLeft = 0;
      else {
        el.scrollLeft += Math.min(0, cell.left - heads[1].getBoundingClientRect().right)
          + Math.max(0, cell.right - box.left - el.clientWidth + 12);
      }
      el.scrollTop += Math.min(0, row.top - heads[0].getBoundingClientRect().bottom)
        + Math.max(0, row.bottom - box.top - el.clientHeight + 12);
    });
  }

  /** Starts a selection from a press on the table. It listens on the table because a long sheet replaces its rows while a drag scrolls. */
  function press(event: PointerEvent): void {
    if (held) return;
    const table = event.currentTarget as HTMLTableElement;
    const target = event.target as Element;
    const pressed = target.closest<HTMLTableCellElement>("td, th");
    const line = pressed?.parentElement as HTMLTableRowElement | undefined;
    const box = view.value;
    if (event.button !== 0 || !pressed || !line || !box || !grid.value?.rows.length || line.hasAttribute("aria-hidden")) return;
    event.preventDefault();
    // Without focusVisible, Chromium shows the keyboard ring for focus moved by script, even on a mouse press.
    const quiet: FocusOptions & { focusVisible: boolean } = { preventScroll: true, focusVisible: false };
    root.value?.focus(quiet);
    leaving = false;
    const r = line.dataset.row === undefined ? -1 : Number(line.dataset.row);
    const c = pressed.cellIndex - 1;
    const edge = target.closest<HTMLElement>("[data-edge]")?.dataset.edge;
    const max = last();
    const pos = { r: Math.max(0, r), c: Math.max(0, c) };
    // A heading press takes the whole row or column; the corner takes every cell.
    const expand = (b: Cell): Cell => ({ r: r < 0 ? max.r : b.r, c: c < 0 ? max.c : b.c });
    const touch = event.pointerType === "touch" && !edge;
    clearTimeout(timer);
    if (!edge) handles.value = false;
    if (touch && r >= 0 && c >= 0) timer = setTimeout(() => { handles.value = true; }, 420);
    if (edge === "start") [anchor.value, cursor.value] = [cursor.value, anchor.value];
    if (edge || event.shiftKey) cursor.value = expand(pos);
    else start(pos, expand(pos), event.ctrlKey || event.metaKey);

    let point = event;
    let frame = 0;
    // Follow the pointer to the nearest cell in view and keep scrolling while it rests past an edge.
    const follow = (): void => {
      frame = 0;
      const area = box.getBoundingClientRect();
      const right = area.left + box.clientWidth;
      const bottom = area.top + box.clientHeight;
      const top = table.querySelector("thead")?.getBoundingClientRect().bottom ?? area.top;
      const dx = c < 0 ? 0 : point.clientX < area.left ? -36 : point.clientX > right ? 36 : 0;
      const dy = r < 0 ? 0 : point.clientY < top ? -24 : point.clientY > bottom ? 24 : 0;
      const from = [box.scrollLeft, box.scrollTop];
      box.scrollLeft += dx;
      box.scrollTop += dy;
      const tree = table.getRootNode() as Document | ShadowRoot;
      const cell = tree.elementsFromPoint(clamp(point.clientX, right - 2, area.left + 2), clamp(point.clientY, bottom - 2, top + 2))
        .find((node): node is HTMLTableCellElement => node.matches("td, th") && node.closest("table") === table);
      const row = (cell?.parentElement as HTMLElement | undefined)?.dataset.row;
      if (cell && row !== undefined) cursor.value = expand({ r: Number(row), c: Math.max(0, cell.cellIndex - 1) });
      if (from[0] !== box.scrollLeft || from[1] !== box.scrollTop) frame = requestAnimationFrame(follow);
    };
    held = capture(event, {
      move: next => {
        if (touch && !handles.value) {
          if (Math.hypot(next.clientX - event.clientX, next.clientY - event.clientY) > 8) clearTimeout(timer);
          return;
        }
        point = next;
        if (!frame) follow();
      },
      commit: () => { notify(); reveal(); },
      restore: () => {
        handles.value = false;
        [anchor.value, cursor.value, prior.value] = finished;
        // The sheet may have shrunk during the press.
        fit();
      },
      finish: () => {
        held = false;
        clearTimeout(timer);
        cancelAnimationFrame(frame);
      },
    });
  }

  /** Handles a spreadsheet key; false leaves it to the page. */
  function key(event: KeyboardEvent): boolean {
    if (!grid.value?.rows.length || event.altKey || event.isComposing) return false;
    if ((event.target as Element).closest("button, input, textarea, [role=tablist]")) return false;
    const mod = event.ctrlKey || event.metaKey;
    const edge = last();
    const step = event.shiftKey ? -1 : 1;
    let { r, c } = cursor.value;
    // Tab moves between cells, so Escape then Tab leaves the grid, as does Tab past either end.
    const leave = leaving;
    if (event.key !== "Shift") leaving = event.key === "Escape";
    if (mod && event.key.toLowerCase() === "a") {
      start({ r: 0, c: 0 }, edge);
      event.preventDefault();
      notify();
      return true;
    }
    switch (event.key) {
      case "ArrowDown": r = mod ? edge.r : r + 1; break;
      case "ArrowUp": r = mod ? 0 : r - 1; break;
      case "ArrowRight": c = mod ? edge.c : c + 1; break;
      case "ArrowLeft": c = mod ? 0 : c - 1; break;
      case "Home": c = 0; if (mod) r = 0; break;
      case "End": c = edge.c; if (mod) r = edge.r; break;
      case "Tab":
        if (mod || leave) return false;
        c += step;
        if (c > edge.c) { c = 0; r++; }
        if (c < 0) { c = edge.c; r--; }
        if (r < 0 || r > edge.r) return false;
        break;
      case "Enter": r += step; break;
      case "Escape":
        // Only a wider selection uses Escape; otherwise it closes whatever holds the viewer.
        if (ranges.value.length === 1 && anchor.value.r === r && anchor.value.c === c) return false;
        break;
      default: return false;
    }
    event.preventDefault();
    const next = { r: clamp(r, edge.r), c: clamp(c, edge.c) };
    handles.value = false;
    if (event.shiftKey && !["Enter", "Tab", "Escape"].includes(event.key)) cursor.value = next;
    else start(next);
    notify();
    reveal();
    return true;
  }

  onBeforeUnmount(() => clearTimeout(timer));

  return {
    anchor, cursor, address, text, summary, handles, press, key, reveal,
    has: (r: number, c: number) => inside(ranges.value, r, c),
  };
}
