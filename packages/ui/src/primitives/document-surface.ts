// Single adapter isolating C2-02 J3Card (#202 / PR #499) and document helpers for C5-04.
import J3Card from "../components/J3Card.vue";
import { documentCardDefaults, type J3DocumentCardProps } from "../metadata/document-card";

export { J3Card };

export const DEFAULT_DOCUMENT_STATUS_LABEL = "Verified";

export function effectiveDocumentDisplay(item: {
  type?: string;
  title?: string;
  status?: J3DocumentCardProps["status"];
  statusLabel?: string;
  supersededBy?: string;
}) {
  const isSuperseded = Boolean(item.supersededBy);
  return {
    isSuperseded,
    type: item.type ?? documentCardDefaults.type,
    title: item.title ?? documentCardDefaults.title,
    status: item.status ?? documentCardDefaults.status,
    statusText: isSuperseded
      ? `Superseded ${item.supersededBy}`
      : (item.statusLabel || DEFAULT_DOCUMENT_STATUS_LABEL),
  };
}

const ALLOWED_THUMB_PROTOCOLS = new Set(["http:", "https:", "blob:"]);

/**
 * Validates a document thumbnail URL. Allows relative paths (./, ../, /), http(s), blob,
 * and safe data:image/* URIs; refuses javascript:, vbscript:, data:text/html, and control chars.
 */
export function safeThumbSrc(raw: string | undefined): string | undefined {
  if (typeof raw !== "string") return undefined;
  if (/[\u0000-\u001f\u007f-\u009f]/.test(raw)) return undefined;
  const trimmed = raw.trim();
  if (!trimmed || /^[/\\]{2}/.test(trimmed)) return undefined;
  if (/^data:image\/(?:svg\+xml|png|jpeg|jpg|webp|gif|avif)[;,]/i.test(trimmed)) {
    return trimmed;
  }
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return ALLOWED_THUMB_PROTOCOLS.has(parsed.protocol) ? trimmed : undefined;
    } catch {
      return undefined;
    }
  }
  return trimmed;
}

function foldSearchText(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/** Multi-token NFD-folded substring match matching v1.38 matches.js. */
export function matchesDocumentQuery(haystack: string, query: string): boolean {
  const words = foldSearchText(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const base = foldSearchText(haystack);
  return words.every((word) => base.includes(word));
}
