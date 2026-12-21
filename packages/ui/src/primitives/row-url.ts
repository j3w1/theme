// URL safety helper (v1.38 url.js, F01): one link rule for components that render an href.
// Allowed: http(s)://host, mailto:, #anchor, ?query, root-relative (/x), dot-relative (./x, ../x),
// and bare relative paths. Refuses javascript:, data:, vbscript:, file:, ftp:, tel:, blob:,
// network-path //host and \\host, objects, and any control characters.

const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
const EDGE_SPACE = /^ +| +$/g;
const SCHEME = /^([a-z][a-z0-9+.-]*):/i;
const NETWORK_PATH = /^[\\/]{2}/;
const HTTP_HOST = /^https?:[\\/]{2}[^\\/?#\s]/i;

export interface J3LinkAttrs {
  href: string;
  external: boolean;
  target?: "_blank";
  rel?: "noopener noreferrer";
}

export function safeUrl(raw: unknown): string | null {
  if (raw == null || typeof raw === "object") return null;
  const text = String(raw);
  if (CONTROL.test(text)) return null;
  const url = text.replace(EDGE_SPACE, "");
  if (!url) return null;
  if (NETWORK_PATH.test(url)) return null;
  const scheme = url.match(SCHEME)?.[1].toLowerCase();
  if (scheme == null) return url;
  if (scheme === "mailto") return url.length > 7 ? url : null;
  if ((scheme === "http" || scheme === "https") && HTTP_HOST.test(url)) return url;
  return null;
}

export function isExternal(url: string | null | undefined): boolean {
  return /^https?:/i.test(url ?? "");
}

export function linkAttrs(raw: unknown): J3LinkAttrs | null {
  const href = safeUrl(raw);
  if (href == null) return null;
  return isExternal(href)
    ? { href, external: true, target: "_blank", rel: "noopener noreferrer" }
    : { href, external: false };
}
