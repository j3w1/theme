// Shared messaging helpers ported from v1.38 url.js, count.js and chat-i6.js.
// Tree-shakeable pure functions with zero side effects.
import { toRaw, type InjectionKey } from "vue";

/** Internal injection key so J3MessageList owns role="listitem" without nested listitems on J3MessageBubble. */
export const MESSAGE_LIST_ITEM_KEY: InjectionKey<boolean> = Symbol("j3-message-list-item");

/** Internal symbol tagging J3MessageList's fallback zoom forwarder so J3MessageBubble checks live listeners at click time (a8.5). */
export const MESSAGE_LIST_ZOOM_BRIDGE: unique symbol = Symbol("j3-message-list-zoom-bridge");

function hasListenerValue(listener: unknown): boolean {
  if (!listener) return false;
  if (Array.isArray(listener)) return listener.some(hasListenerValue);
  if (typeof listener === "function") {
    const bridge = (listener as { [MESSAGE_LIST_ZOOM_BRIDGE]?: () => boolean })[MESSAGE_LIST_ZOOM_BRIDGE];
    return bridge ? bridge() : true;
  }
  return false;
}

function sameListenerRef(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
    for (let i = 0; i < a.length; i += 1) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }
  return false;
}

/** Whether vnodeProps has an active consumer zoom listener (evaluating bridged J3MessageList listeners live at click time, a8.5). */
export function hasActiveZoomListener(vnodeProps: Record<string, unknown> | null | undefined): boolean {
  if (!vnodeProps) return false;
  return hasListenerValue(vnodeProps.onZoom) || hasListenerValue(vnodeProps.onZoomOnce);
}

export interface ZoomListenerTracker {
  /** Whether an unspent external zoom listener is active on vnodeProps (does not consume onZoomOnce). */
  hasActive(vnodeProps: Record<string, unknown> | null | undefined): boolean;
  /** Checks and consumes an active zoom listener for this activation; returns true when an external listener handles it. */
  consume(vnodeProps: Record<string, unknown> | null | undefined): boolean;
}

/**
 * Per-instance zoom listener tracker so spent Vue `.once` listeners (`onZoomOnce`, retained on `vnode.props`
 * after first emit) stop suppressing the built-in viewer on subsequent clicks (a10.4).
 */
export function createZoomListenerTracker(): ZoomListenerTracker {
  let consumedOnceRef: unknown = undefined;

  function syncOnceRef(onceProp: unknown): void {
    if (consumedOnceRef !== undefined && !sameListenerRef(onceProp, consumedOnceRef)) {
      consumedOnceRef = undefined;
    }
  }

  function hasActive(vnodeProps: Record<string, unknown> | null | undefined): boolean {
    if (!vnodeProps) {
      consumedOnceRef = undefined;
      return false;
    }
    const onceProp = vnodeProps.onZoomOnce;
    syncOnceRef(onceProp);
    if (hasListenerValue(vnodeProps.onZoom)) return true;
    return !sameListenerRef(onceProp, consumedOnceRef) && hasListenerValue(onceProp);
  }

  function consume(vnodeProps: Record<string, unknown> | null | undefined): boolean {
    if (!vnodeProps) {
      consumedOnceRef = undefined;
      return false;
    }
    const onceProp = vnodeProps.onZoomOnce;
    syncOnceRef(onceProp);
    const regularActive = hasListenerValue(vnodeProps.onZoom);
    const onceActive = !sameListenerRef(onceProp, consumedOnceRef) && hasListenerValue(onceProp);
    if (onceActive) {
      consumedOnceRef = Array.isArray(onceProp) ? [...onceProp] : onceProp;
    }
    return regularActive || onceActive;
  }

  return { hasActive, consume };
}

let anonymousMessageIds: WeakMap<object, number> | undefined;
let nextAnonymousMessageId = 0;
let anonymousDocToken: string | undefined;

/** Lazily generates a per-document token so persisted anonymous row keys never collide across page reloads (a8.3). */
export function currentAnonymousDocToken(): string {
  if (!anonymousDocToken) {
    anonymousDocToken = (Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 12) || "0";
  }
  return anonymousDocToken;
}

/** Whether a persisted rowKey is durable (explicit id) or belongs to the current live document (a8.3). */
export function isMatchableRowKey(rowKey: string): boolean {
  if (!rowKey.startsWith("anon:")) return true;
  return Boolean(anonymousDocToken && rowKey.startsWith(`anon:${anonymousDocToken}:`));
}

function anonymousMessageKey(item: object): string {
  const raw = toRaw(item);
  if (!anonymousMessageIds) anonymousMessageIds = new WeakMap<object, number>();
  let seq = anonymousMessageIds.get(raw);
  if (seq === undefined) {
    seq = ++nextAnonymousMessageId;
    anonymousMessageIds.set(raw, seq);
  }
  return `anon:${currentAnonymousDocToken()}:${seq}`;
}

/**
 * Builds collision-free internal row identity keys separating explicit item.id values
 * (typed and disambiguated if duplicated) from stable per-object identities for anonymous items (a4.6, a6.2).
 */
export function buildMessageRowKeys(items: readonly { id?: string | number }[]): string[] {
  const seen = new Map<string, number>();
  const keys = new Array<string>(items.length);
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const id = item?.id;
    let base: string;
    if (id == null) {
      base = item && typeof item === "object" ? anonymousMessageKey(item) : `idx:${i}`;
    } else {
      base = `id:${typeof id}:${JSON.stringify(String(id))}`;
    }
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    keys[i] = count === 0 ? base : `${base}#${count}`;
  }
  return keys;
}

/** Analyst A57: measured variable-height windowing activates strictly above 200 messages. */
export const MESSAGE_WINDOW_THRESHOLD = 200;
export const MESSAGE_ROW_ESTIMATE = 56;
export const MESSAGE_DAY_ESTIMATE = 28;
export const MESSAGE_UNREAD_ESTIMATE = 34;
/** Difference between ungrouped (.j3-message-list-slot, 8px) and grouped (--grouped, 2px) margin-top (a8.4, a10.3). */
export const MESSAGE_GROUP_GAP_DELTA = 6;
/** Estimated height of the incoming bubble sender header (.j3-message-bubble-sender, 18px line-height) (a10.3). */
export const MESSAGE_SENDER_HEADER_ESTIMATE = 18;

export interface MessageWindow {
  start: number;
  end: number;
  topSpacer: number;
  bottomSpacer: number;
  totalHeight: number;
  firstVisible: number;
}

/** Builds prefix-sum offsets (length count + 1) where prefix[i] is the top offset of row i. */
export function buildRowOffsets(heights: readonly number[]): Float64Array {
  const count = heights.length;
  const prefix = new Float64Array(count + 1);
  let sum = 0;
  for (let i = 0; i < count; i += 1) {
    sum += heights[i];
    prefix[i + 1] = sum;
  }
  return prefix;
}

/** First row index i in [0, count - 1] whose bottom (prefix[i + 1]) is greater than offset. */
export function findFirstRowEndingAfter(prefix: ArrayLike<number>, count: number, offset: number): number {
  if (count <= 0 || offset <= 0) return 0;
  let lo = 0;
  let hi = count - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (prefix[mid + 1] <= offset) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** First row index j in [0, count] whose top (prefix[j]) is at least offset. */
export function findFirstRowStartingAtOrAfter(prefix: ArrayLike<number>, count: number, offset: number): number {
  if (count <= 0 || offset <= 0) return 0;
  if (offset >= prefix[count]) return count;
  let lo = 0;
  let hi = count;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (prefix[mid] < offset) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Computes the rendered row window [start, end) with one viewport of overscan above and below
 * (Analyst A57).
 */
export function computeMessageWindow(
  prefix: ArrayLike<number>,
  count: number,
  scrollTop: number,
  viewportHeight: number,
): MessageWindow {
  const totalHeight = count > 0 ? prefix[count] : 0;
  if (count <= 0) {
    return { start: 0, end: 0, topSpacer: 0, bottomSpacer: 0, totalHeight: 0, firstVisible: 0 };
  }
  const view = Math.max(0, Number.isFinite(viewportHeight) ? viewportHeight : 0);
  const maxScroll = Math.max(0, totalHeight - view);
  const clampedTop = Math.min(Math.max(0, Number.isFinite(scrollTop) ? scrollTop : 0), maxScroll);
  const overscanTop = Math.max(0, clampedTop - view);
  const overscanBottom = clampedTop + view * 2;
  const firstVisible = findFirstRowEndingAfter(prefix, count, clampedTop);
  const start = findFirstRowEndingAfter(prefix, count, overscanTop);
  const end = Math.max(start + 1, Math.min(count, findFirstRowStartingAtOrAfter(prefix, count, overscanBottom)));
  const topSpacer = prefix[start];
  const bottomSpacer = Math.max(0, totalHeight - prefix[end]);
  return { start, end, topSpacer, bottomSpacer, totalHeight, firstVisible };
}

const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
const EDGE = /^[\u0000- ]+|[\u0000- ]+$/g;
const SCHEME = /^([a-z][a-z0-9+.-]*):/i;
const NETWORK_PATH = /^[\\/]{2}/;
const HTTP_HOST = /^https?:[\\/]{2}[^\\/?#\s]/i;

/**
 * Validates a URL for messaging links (v1.38 url.js safeUrl): allows http(s) with a host,
 * mailto:, #anchor, ?query, and relative paths; refuses javascript:, data:, vbscript:, file:,
 * ftp:, tel:, blob:, network-path //host and \\host, and any control character.
 */
export function safeUrl(raw: unknown): string | null {
  if (raw == null || typeof raw === "object") return null;
  const url = String(raw).replace(EDGE, "");
  if (!url || CONTROL.test(url)) return null;
  if (NETWORK_PATH.test(url)) return null;
  const scheme = url.match(SCHEME)?.[1].toLowerCase();
  if (scheme == null) return url;
  if (scheme === "mailto") return url.length > 7 ? url : null;
  if ((scheme === "http" || scheme === "https") && HTTP_HOST.test(url)) return url;
  return null;
}

/** Whether a validated URL is an absolute http(s) external link. */
export function isExternalUrl(url: string | null | undefined): boolean {
  return /^https?:/i.test(url ?? "");
}

export interface J3SafeLinkAttrs {
  href: string;
  external: boolean;
  target?: "_blank";
  rel?: "noopener noreferrer";
}

/** Safe anchor attributes for a URL, or null when refused (render plain text instead). */
export function linkAttrs(raw: unknown): J3SafeLinkAttrs | null {
  const href = safeUrl(raw);
  if (href == null) return null;
  if (isExternalUrl(href)) {
    return { href, external: true, target: "_blank", rel: "noopener noreferrer" };
  }
  return { href, external: false };
}

/** Six distinct approved v5 sender name colour roles (v1.38 chat-i6.js:16). */
export const SENDER_HUES = [
  "var(--color-v5-bright)",
  "var(--color-v5-rose)",
  "var(--color-v5-heading)",
  "var(--color-v5-status-quiet)",
  "var(--color-v5-string)",
  "var(--color-v5-violet)",
] as const;

/** Stable per-sender colour token chosen by unsigned 31-multiplier hash (v1.38 chat-i6.js:17). */
export function senderColour(name: string | undefined): string {
  let hash = 0;
  for (const ch of String(name ?? "")) {
    hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  }
  return SENDER_HUES[hash % SENDER_HUES.length];
}

let pluralEn: Intl.PluralRules | undefined;

/** Formats an unread message count with Intl.PluralRules and Intl.NumberFormat. */
export function unreadText(count: number | undefined, locale = "en"): string {
  if (!count) return "Unread messages";
  const n = Number(count);
  const formatted = Number.isFinite(n) ? new Intl.NumberFormat(locale).format(n) : String(count);
  if (!pluralEn) pluralEn = new Intl.PluralRules("en");
  return `${formatted} ${pluralEn.select(n) === "one" ? "unread message" : "unread messages"}`;
}

/** Extracts display text for a reaction chip (string or labelled object, v1.38 parts.js label). */
export function reactionLabel(item: unknown): string {
  if (item != null && typeof item === "object") {
    const rec = item as { label?: unknown; title?: unknown; name?: unknown; count?: unknown };
    const text = rec.label ?? rec.title ?? rec.name;
    if (text != null) {
      return rec.count != null ? `${String(text)} ${String(rec.count)}` : String(text);
    }
  }
  return String(item ?? "");
}
