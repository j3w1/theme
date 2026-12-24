// v1.38 copy-popup.js: only the most recent request in a document may change feedback.
// A scroll, resize or closing overlay can invalidate the anchor while a write is pending.
const requests = new WeakMap<Document, AbortController>();
export function beginCopy(source: HTMLElement) {
  const doc = source.ownerDocument;
  requests.get(doc)?.abort();
  const request = new AbortController();
  requests.set(doc, request);
  const cancel = () => request.abort();
  request.signal.addEventListener("abort", () => requests.delete(doc), { once: true });
  const options = { capture: true, passive: true, signal: request.signal };
  for (const target of [doc.defaultView, doc.defaultView?.visualViewport]) {
    target?.addEventListener("scroll", cancel, options);
    target?.addEventListener("resize", cancel, options);
  }
  source.closest("dialog")?.addEventListener("close", cancel, options);
  source.closest("[popover]")?.addEventListener("beforetoggle", cancel, options);
  return request;
}

export function copyHold(source: HTMLElement) {
  const duration = getComputedStyle(source).getPropertyValue("--v5-motion-copy-hold").trim();
  const match = /^(\d*\.?\d+)(ms|s)?$/i.exec(duration);
  return match ? Number(match[1]) * (match[2]?.toLowerCase() === "s" ? 1000 : 1) : 1200;
}
