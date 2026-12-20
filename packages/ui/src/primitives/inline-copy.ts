// Top-layer positioning and context checks for inline J3Code copy chips (v1.38 copy-popup.js & inline.js).

const INSET = 8;
const GAP = 6;

const clamp = (x: number, min: number, max: number): number => Math.max(min, Math.min(x, max));

export interface CopyAnchor {
  line: number;
  x: number;
}

interface LineBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Returns true when an inline code chip sits inside an interactive ancestor or beside a J3CopyButton. */
export function isInlineCopyBlocked(chip: HTMLElement): boolean {
  if (chip.parentElement?.closest("a, button, [role='button'], .j3-copy-button--field")) return true;
  for (const peer of [chip.previousElementSibling, chip.nextElementSibling]) {
    if (!peer) continue;
    if (peer.matches(".j3-copy-button") || peer.querySelector(":scope > .j3-copy-button")) {
      return true;
    }
  }
  return false;
}

function lineBoxes(chip: HTMLElement): LineBox[] {
  const lines: LineBox[] = [];
  const rects = chip.getClientRects?.() ?? [];
  for (const rect of rects) {
    if (!rect.width || !rect.height) continue;
    const line = lines.find((l) => Math.abs(l.top - rect.top) < 1);
    if (line) {
      line.left = Math.min(rect.left, line.left);
      line.right = Math.max(rect.right, line.right);
      line.bottom = Math.max(rect.bottom, line.bottom);
    } else {
      lines.push({ left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom });
    }
  }
  return lines.sort((a, b) => a.top - b.top);
}

export function anchorInlineCopy(chip: HTMLElement, event: MouseEvent | KeyboardEvent): CopyAnchor | null {
  const lines = lineBoxes(chip);
  if (!lines.length) return null;
  if (event.type === "keydown" || ("detail" in event && event.detail === 0)) {
    return { line: 0, x: (lines[0].left + lines[0].right) / 2 };
  }
  const mouse = event as MouseEvent;
  const x = mouse.clientX;
  const y = mouse.clientY;
  const distance = (l: LineBox) => Math.hypot(x - clamp(x, l.left, l.right), y - clamp(y, l.top, l.bottom));
  const line = lines.reduce((best, item, idx) => (distance(item) < distance(lines[best]) ? idx : best), 0);
  return { line, x: clamp(x, lines[line].left, lines[line].right) };
}

function visibleArea(node: HTMLElement): LineBox {
  const doc = node.ownerDocument;
  const win = doc.defaultView;
  const vv = win?.visualViewport;
  const x = vv?.offsetLeft ?? 0;
  const y = vv?.offsetTop ?? 0;
  let left = x;
  let top = y;
  let right = x + (vv?.width ?? doc.documentElement.clientWidth);
  let bottom = y + (vv?.height ?? win?.innerHeight ?? 0);
  for (let a = node.parentElement; a && a !== doc.body; a = a.parentElement) {
    const s = getComputedStyle(a);
    if (!/auto|scroll/.test(`${s.overflowY} ${s.overflowX}`)) continue;
    const r = a.getBoundingClientRect();
    left = Math.max(left, r.left + a.clientLeft);
    right = Math.min(right, r.left + a.clientLeft + a.clientWidth);
    top = Math.max(top, r.top + a.clientTop);
    bottom = Math.min(bottom, r.top + a.clientTop + a.clientHeight);
  }
  return { left: left + INSET, top: top + INSET, right: right - INSET, bottom: bottom - INSET };
}

/**
 * Places the top-layer inline copy popup 6 px above (or below, or beside) the clicked line box.
 * Returns false only when a real browser viewport cannot fit the popup; in headless DOM environments
 * with zero layout boxes, leaves `data-side="above"` and returns true.
 */
export function placeInlinePopup(node: HTMLElement, chip: HTMLElement, anchor: CopyAnchor | null): boolean {
  const w = node.offsetWidth;
  const h = node.offsetHeight;
  if (!anchor || !w || !h) {
    node.dataset.side = "above";
    node.style.setProperty("--_j3-copy-rise", "4px");
    return true;
  }
  const lines = lineBoxes(chip);
  const line = lines[anchor.line];
  if (!line) return false;
  const bounds = visibleArea(chip);
  if (bounds.right - bounds.left < w || bounds.bottom - bounds.top < h) return false;
  const left = clamp(anchor.x - w / 2, bounds.left, bounds.right - w);
  const overlapping = lines.filter((r) => r.right > left && r.left < left + w);
  let above = line.top - GAP - h;
  let below = line.bottom + GAP;
  for (const r of overlapping.slice().reverse()) {
    if (r.top < line.top && r.bottom > above && r.top < above + h + 4) above = r.top - GAP - h;
  }
  for (const r of overlapping) {
    if (r.bottom > line.bottom && r.top < below + h + 4 && r.bottom > below) below = r.bottom + GAP;
  }
  let top = above;
  let side = "above";
  let x = left;
  if (above < bounds.top) {
    top = below;
    side = "below";
  }
  if (top + h > bounds.bottom) {
    const right = Math.max(...lines.map((l) => l.right)) + GAP;
    const start = Math.min(...lines.map((l) => l.left)) - GAP - w;
    if (right + w <= bounds.right) {
      x = right;
      side = "right";
    } else if (start >= bounds.left) {
      x = start;
      side = "left";
    } else {
      return false;
    }
    top = clamp((line.top + line.bottom - h) / 2, bounds.top, bounds.bottom - h);
  }
  node.dataset.side = side;
  node.dataset.line = String(anchor.line);
  node.style.left = `${x}px`;
  node.style.top = `${top}px`;
  node.style.setProperty("--_j3-copy-rise", `${Math.max(0, Math.min(4, bounds.bottom - top - h))}px`);
  return true;
}

export function readMotionMs(source: HTMLElement, token: string, fallback: number): number {
  const raw = getComputedStyle(source).getPropertyValue(token).trim();
  const match = /^(\d*\.?\d+)(ms|s)?$/i.exec(raw);
  const ms = match ? Number(match[1]) * (match[2]?.toLowerCase() === "s" ? 1000 : 1) : NaN;
  return Number.isFinite(ms) ? ms : fallback;
}
