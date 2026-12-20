// v1.38's one link rule (url.js) for components that render an href: http and https with a host, mailto, #anchor,
// ?query, /root, ./dot, ../up and bare relative paths. Everything else (javascript:, data:, vbscript:, file:, any
// other scheme, network paths //host and \\host, and any value holding a control character) is refused, and the
// component renders no link. Leading and trailing spaces and C0 controls are trimmed first, as browsers do.
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
const EDGE = /^[\u0000- ]+|[\u0000- ]+$/g;
const SCHEME = /^([a-z][a-z0-9+.-]*):/i;

export function safeUrl(raw: unknown): string | null {
  if (raw == null || typeof raw === "object") return null;
  const url = String(raw).replace(EDGE, "");
  if (!url || CONTROL.test(url) || /^[\\/]{2}/.test(url)) return null;
  const scheme = url.match(SCHEME)?.[1].toLowerCase();
  if (scheme == null) return url;
  if (scheme === "mailto") return url.length > 7 ? url : null;
  if ((scheme === "http" || scheme === "https") && /^https?:[\\/]{2}[^\\/?#\s]/i.test(url)) return url;
  return null;
}

/** An anchor's attributes, or null for a refused destination. An absolute http(s) link opens in a new tab. */
export function linkAttrs(raw: unknown): { href: string; target?: string; rel?: string } | null {
  const href = safeUrl(raw);
  if (href == null) return null;
  return /^https?:/i.test(href) ? { href, target: "_blank", rel: "noopener noreferrer" } : { href };
}
