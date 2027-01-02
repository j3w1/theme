import { h, type VNode } from "vue";
import { STATUS_GLYPHS } from "../metadata/display";
import data from "./glyphs.json";

// v1.38's second icon table (ui.js art), for the names paths.json does not have (#656, A270). Each family keeps its own
// box: line icons are 16 units with a 1.35 stroke, role marks (rm-) and status glyphs (sg-) are filled with the text
// colour. The ten status glyphs J3Status draws come from STATUS_GLYPHS; glyphs.json holds only the other three.
// Only install() imports this file: J3Icon gets it through brand-registry.ts, so a component imported alone stays small.
// A kit component that needs one of these icons draws it itself instead of naming it to J3Icon (A278).

/** A path's d, or a tag with its attributes and children. */
type Shape = string | [tag: string, attrs: Record<string, string>, children?: Shape[]];

const own = <T>(table: Record<string, T>, name: string): T | undefined => Object.hasOwn(table, name) ? table[name] : undefined;
const draw = (shape: Shape): VNode => typeof shape === "string"
  ? h("path", { d: shape })
  : h(shape[0], shape[1], shape[2]?.map(draw));
const svg = (viewBox: string, paint: Record<string, string>, shapes: () => VNode[]) =>
  () => h("svg", { viewBox, ...paint, focusable: "false" }, shapes());
const filled = { fill: "currentColor", stroke: "none" };

const PR_LABELS: Record<string, string> = {
  "pr-draft": "Draft pull request",
  "pr-running": "Pull request checks running",
  "pr-failed": "Pull request checks failed",
  "pr-ready": "Pull request ready",
  "pr-merged": "Merged pull request",
  "pr-closed": "Closed pull request",
};

/** The drawing of a v1.38 name outside the kit's own path set, or null for any other name. */
export function glyphOf(name: string): (() => VNode) | null {
  const line = own(data.line as unknown as Record<string, Shape[]>, name);
  if (line) {
    const prLabel = own(PR_LABELS, name);
    if (prLabel) {
      return svg("0 0 24 24", {
        fill: "none", stroke: "currentColor", "stroke-width": "1.8", "stroke-linecap": "round", "stroke-linejoin": "round",
        class: "j3-icon-glyph", role: "img", "aria-label": prLabel,
      }, () => line.map(draw));
    }
    return svg("0 0 16 16", {
      fill: "none", stroke: "currentColor", "stroke-width": "1.35", "stroke-linecap": "round", "stroke-linejoin": "round",
    }, () => line.map(draw));
  }
  const key = name.slice(3);
  if (name.startsWith("rm-")) {
    const d = own<string>(data.role, key);
    return d ? svg("0 0 10 11", filled, () => [draw(d)]) : null;
  }
  if (name.startsWith("sg-")) {
    const shared = own<{ d: string; evenodd?: true }>(STATUS_GLYPHS, key);
    const d = shared?.d ?? own<string>(data.status, key);
    return d ? svg("0 0 10 10", filled, () => [h("path", { d, "fill-rule": shared?.evenodd ? "evenodd" : undefined })]) : null;
  }
  return null;
}
