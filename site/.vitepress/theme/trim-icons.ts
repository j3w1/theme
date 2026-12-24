import { nextTick, type Directive } from "vue";

const waiting = new Set<HTMLElement>();

/** Measures every waiting link before it changes one, so a page with many links is laid out once and not once per icon. */
const trimWaiting = (): void => {
  const changes: (() => void)[] = [];
  for (const link of waiting) {
    for (const svg of link.querySelectorAll("svg")) {
      const box = svg.getBBox();
      if (!box.width || !box.height) continue;
      const { stroke, strokeWidth } = getComputedStyle(svg);
      const pad = stroke === "none" ? 0 : (parseFloat(strokeWidth) || 0) / 2;
      const before = document.createRange();
      before.selectNodeContents(link);
      before.setEndBefore(svg);
      const side = before.toString().trim() ? "xMin" : "xMax";
      changes.push(() => {
        svg.setAttribute("viewBox", `${box.x - pad} ${box.y - pad} ${box.width + 2 * pad} ${box.height + 2 * pad}`);
        svg.setAttribute("preserveAspectRatio", `${side}YMid meet`);
      });
    }
  }
  waiting.clear();
  for (const change of changes) change();
};

const trim = (link: HTMLElement): void => {
  if (!waiting.size) void nextTick(trimWaiting);
  waiting.add(link);
};

/**
 * As v1.38 does for every link: an icon beside the text loses its empty sides. Its box becomes the drawing plus half its
 * line, set against the text. A directive and not a template ref, because its hooks run once the link is on the page;
 * before that a browser cannot measure a drawing.
 */
export const vTrimIcons: Directive<HTMLElement> = { mounted: trim, updated: trim };
