/**
 * The one link rule for every component that renders a link (ported from v1.38 url.js; J3Prose uses it first).
 *
 * Allowed: http: and https: with a host, mailto:, #anchor, query-only (?q=1), root-relative (/x), dot-relative (./x,
 * ../x) and bare relative paths (x/y.md). Schemes are matched case-insensitively. Everything else is refused, and the
 * component renders its text without a link: javascript:, data:, vbscript:, file:, ftp:, tel:, blob:, any other
 * scheme, network-path //host and \\host, and any value holding a control character. Leading and trailing spaces and
 * C0 controls are trimmed first, as browsers do, so " javascript:" cannot slip past as a relative path.
 */
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
const EDGE = /^[\u0000- ]+|[\u0000- ]+$/g;
const SCHEME = /^([a-z][a-z0-9+.-]*):/i;
// One link rule for every component that renders an href, ported from the frozen v1.38 kit (url.js safeUrl,
// isExternal, linkAttrs). Allowed: http: and https: with a host, mailto:, #anchor, query-only (?q=1), root-relative
// (/x), dot-relative (./x, ../x) and bare relative paths (x/y.md), schemes matched in any case. Everything else
// (javascript:, data:, vbscript:, file:, blob:, any other scheme, a network path //host or \\host, a value holding a
// control character) is refused, and the component renders its text without a link. Leading and trailing spaces and
// C0 controls are trimmed first, as browsers do, so " javascript:" cannot pass as a relative path.
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
const EDGE = /^[\u0000- ]+|[\u0000- ]+$/g;
const SCHEME = /^([a-z][a-z0-9+.-]*):/i;

/** The destination to use as href, or null when it is refused. Never throws. */
export function safeUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const url = raw.replace(EDGE, "");
  if (!url || CONTROL.test(url)) return null;
  // //host, \\host, /\host: a network path.
  if (/^[\\/]{2}/.test(url)) return null;
  const scheme = url.match(SCHEME)?.[1]?.toLowerCase();
  // #anchor, ?query, /root, ./dot, ../up, bare/path.
  if (scheme == null) return url;
  if (scheme === "mailto") return url.length > 7 ? url : null;
  if ((scheme === "http" || scheme === "https") && /^https?:[\\/]{2}[^\\/?#\s]/i.test(url)) return url;
  return null;
}

/** External means absolute http(s): it opens in a new tab. */
export const isExternal = (url: string): boolean => /^https?:/i.test(url);

export interface J3LinkAttrs {
  href: string;
  external: boolean;
}

/** The anchor's destination and whether it is external, or null when the destination is refused. */
export function linkAttrs(raw: unknown): J3LinkAttrs | null {
  const href = safeUrl(raw);
  return href == null ? null : { href, external: isExternal(href) };
}

export function safeUrl(raw: unknown): string | null {
  if (raw == null || typeof raw === "object") return null;
  const url = String(raw).replace(EDGE, "");
  if (!url || CONTROL.test(url)) return null;
  if (/^[\\/]{2}/.test(url)) return null;
  const scheme = url.match(SCHEME)?.[1].toLowerCase();
  if (scheme == null) return url;
  if (scheme === "mailto") return url.length > 7 ? url : null;
  if ((scheme === "http" || scheme === "https") && /^https?:[\\/]{2}[^\\/?#\s]/i.test(url)) return url;
  return null;
}

/** External = absolute http or https, as v1.38 decides it (whatever the page's own origin). */
export const isExternal = (url: string | null): boolean => /^https?:/i.test(url ?? "");
