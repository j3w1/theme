// One link rule for every component that renders an href, ported from the frozen v1.38 kit (url.js safeUrl,
// isExternal, linkAttrs). Allowed: http: and https: with a host, mailto:, #anchor, query-only (?q=1), root-relative
// (/x), dot-relative (./x, ../x) and bare relative paths (x/y.md), schemes matched in any case. Everything else
// (javascript:, data:, vbscript:, file:, blob:, any other scheme, a network path //host or \\host, a value holding a
// control character) is refused, and the component renders its text without a link. Leading and trailing spaces and
// C0 controls are trimmed first, as browsers do, so " javascript:" cannot pass as a relative path.
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
const EDGE = /^[\u0000- ]+|[\u0000- ]+$/g;
const SCHEME = /^([a-z][a-z0-9+.-]*):/i;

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
