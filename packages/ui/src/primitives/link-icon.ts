const waiting = new WeakSet<Element>();

function trim(link: Element): boolean {
  const svg = link.querySelector<SVGSVGElement>(":scope > .j3-icon > svg");
  if (!svg || typeof svg.getBBox !== "function") return true;
  const box = svg.getBBox();
  if (!box.width || !box.height) return false;
  const pad = (parseFloat(getComputedStyle(svg).strokeWidth) || 0) / 2;
  svg.setAttribute("viewBox", `${box.x - pad} ${box.y - pad} ${box.width + 2 * pad} ${box.height + 2 * pad}`);
  svg.setAttribute("preserveAspectRatio", "xMaxYMid meet");
  return true;
}

/**
 * Trims the empty sides of the icon at the start of a text link, as v1.38 does: its box becomes the drawing plus half
 * its line, set against the text. For a template ref on the link; a link that is folded away is trimmed when it is
 * first drawn.
 */
export function trimLinkIcon(link: unknown): void {
  if (!(link instanceof Element) || waiting.has(link) || trim(link) || typeof ResizeObserver !== "function") return;
  waiting.add(link);
  new ResizeObserver((entries, observer) => {
    const drawn = entries.some(({ contentRect }) => contentRect.width > 0);
    if (!drawn && link.isConnected) return;
    observer.disconnect();
    waiting.delete(link);
    if (drawn) trim(link);
  }).observe(link);
}
