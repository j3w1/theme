import type { Directive } from "vue";

/**
 * As v1.38 does for every link: an icon beside the text loses its empty sides. Its box becomes the drawing plus half its
 * line, set against the text. A directive and not a template ref, because its hooks run once the link is on the page;
 * before that a browser cannot measure a drawing.
 */
const trim = (link: HTMLElement): void => {
  for (const svg of link.querySelectorAll("svg")) {
    const box = svg.getBBox();
    if (!box.width || !box.height) continue;
    const { stroke, strokeWidth } = getComputedStyle(svg);
    const pad = stroke === "none" ? 0 : (parseFloat(strokeWidth) || 0) / 2;
    const before = document.createRange();
    before.selectNodeContents(link);
    before.setEndBefore(svg);
    svg.setAttribute("viewBox", `${box.x - pad} ${box.y - pad} ${box.width + 2 * pad} ${box.height + 2 * pad}`);
    svg.setAttribute("preserveAspectRatio", `${before.toString().trim() ? "xMin" : "xMax"}YMid meet`);
  }
};

export const vTrimIcons: Directive<HTMLElement> = { mounted: trim, updated: trim };
