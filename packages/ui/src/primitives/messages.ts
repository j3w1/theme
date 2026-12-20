// Shared messaging helpers ported from v1.38 url.js, count.js and chat-i6.js.
// Tree-shakeable pure functions with zero side effects.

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

const pluralEn = new Intl.PluralRules("en");

/** Formats an unread message count with Intl.PluralRules and Intl.NumberFormat. */
export function unreadText(count: number | undefined, locale = "en"): string {
  if (!count) return "Unread messages";
  const n = Number(count);
  const formatted = Number.isFinite(n) ? new Intl.NumberFormat(locale).format(n) : String(count);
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

/** Whether history.state already stores a remembered scroll position for scrollKey. */
export function hasStoredScroll(scrollKey: string | undefined): boolean {
  if (!scrollKey || typeof window === "undefined") return false;
  const state = window.history.state;
  if (state == null || typeof state !== "object") return false;
  return Object.prototype.hasOwnProperty.call(state, `j3:scroll:${scrollKey}`);
}
