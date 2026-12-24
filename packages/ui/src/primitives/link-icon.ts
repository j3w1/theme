/**
 * Trims the empty sides of the icon at the start of a text link, as v1.38 does: its box becomes the drawing plus half
 * its line, set against the text. For a template ref on the link; a link that is not drawn is left as it is.
 */
export function trimLinkIcon(link: unknown): void {
  const svg = link instanceof Element ? link.querySelector<SVGSVGElement>(":scope > .j3-icon > svg") : null;
  if (!svg || typeof svg.getBBox !== "function") return;
  const box = svg.getBBox();
  if (!box.width || !box.height) return;
  const pad = (parseFloat(getComputedStyle(svg).strokeWidth) || 0) / 2;
  svg.setAttribute("viewBox", `${box.x - pad} ${box.y - pad} ${box.width + 2 * pad} ${box.height + 2 * pad}`);
  svg.setAttribute("preserveAspectRatio", "xMaxYMid meet");
}
