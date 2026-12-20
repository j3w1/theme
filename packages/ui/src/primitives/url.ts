// Safe link rule from v1.38 (design/build/v138/url.js): shared by every component that renders an href.
// Allowed: http: and https: with a host, mailto:, #anchor, query-only (?q=1), root-relative (/x),
// dot-relative (./x, ../x) and bare relative paths (x/y.md). Schemes match case-insensitively.
// Everything else (javascript:, data:, vbscript:, file:, ftp:, tel:, blob:, network-path //host and \\host,
// and any value holding a C0/C1 control character) is refused.
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
const EDGE = /^[\u0000- ]+|[\u0000- ]+$/g;
const SCHEME = /^([a-z][a-z0-9+.-]*):/i;

export interface J3LinkAttrs {
  href: string;
  target?: "_blank";
  rel?: "noopener noreferrer";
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

export function isExternalUrl(url: string | null | undefined): boolean {
  return /^https?:/i.test(url ?? "");
}

export function linkAttrs(raw: unknown): J3LinkAttrs | null {
  const href = safeUrl(raw);
  if (href == null) return null;
  return isExternalUrl(href) ? { href, target: "_blank", rel: "noopener noreferrer" } : { href };
}
