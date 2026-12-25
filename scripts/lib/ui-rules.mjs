import { fromMarkdown } from "mdast-util-from-markdown";
import ui from "../../packages/ui/package.json" with { type: "json" };

const checkAvailable = true;
export const UI_REUSE = [
  "Reuse shipped components, layouts, sidebars and tokens as they are.",
  "Extend only through props, slots, tokens and scoped styles.",
  "Do not restyle a core component. Fonts live in `fonts/`.",
].join(" ");
export const UI_CHECK = `Run \`j3w1-ui check\` before finishing consumer work${checkAvailable ? "" : " (available from 5.0.0)"}.`;
export const UI_RULES = [UI_REUSE, UI_CHECK].join(" ");

export const UI_GUIDANCE = [
  `## ${ui.name} ${ui.version} reuse rules`, "", UI_RULES, "",
  "Read the shipped component briefs in `exports/ui/briefs/` and their matching JSON contracts in `exports/ui/contracts/`.",
].join("\n");
const guidance = UI_GUIDANCE;

// Only root HTML comments can mark a block. Use offsets in the original
// source so parsing never rewrites handwritten Markdown or its line endings.
export const applyUiRules = (source, policy) => {
  const bom = source.startsWith("\uFEFF") ? 1 : 0;
  const comments = fromMarkdown(source.slice(bom)).children.filter((node) =>
    node.type === "html" && node.position.start.column === 1);
  const marker = (name, edge) => {
    const text = `<!-- ${name}:${edge} -->`;
    const matches = comments.filter((node) => node.value === text);
    if (matches.length !== 1) throw new Error(`Expected one standalone marker: ${text}`);
    return matches[0].position;
  };
  const blocks = [["ui-rules", guidance]];
  if (policy !== undefined) blocks.push(["eligibility", policy]);
  const ranges = blocks.map(([name, body]) => ({
    start: bom + marker(name, "start").end.offset,
    end: bom + marker(name, "end").start.offset,
    body,
  })).sort((a, b) => b.start - a.start);
  let limit = source.length;
  for (const { start, end, body } of ranges) {
    if (start >= end || end >= limit) throw new Error("Reversed or overlapping guide markers");
    const newline = source.slice(start).match(/^(\r\n|\n|\r)/)?.[0];
    if (!newline) throw new Error("Expected newline after guide marker");
    source = source.slice(0, start) + newline + body.replaceAll("\n", newline) + newline + source.slice(end);
    limit = start;
  }
  return source;
};
