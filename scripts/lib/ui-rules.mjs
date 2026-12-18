import ui from "../../packages/ui/package.json" with { type: "json" };

const checkAvailable = false;
export const UI_RULES = [
  "Reuse shipped components, layouts, sidebars and tokens as they are.",
  "Extend only through props, slots, tokens and scoped styles.",
  "Do not restyle a core component. Fonts live in `fonts/`.",
  `Run \`j3w1-ui check\` before finishing consumer work${checkAvailable ? "" : " (available from 5.0.0)"}.`,
].join(" ");

const guidance = [
  `## ${ui.name} ${ui.version} reuse rules`, "", UI_RULES, "",
  "Read the shipped component briefs in `exports/ui/briefs/` and their matching JSON contracts in `exports/ui/contracts/`.",
].join("\n");

// Only whole lines delimit generated prose. Preserve the original line endings
// outside each block, including mixed endings in handwritten examples.
export const applyUiRules = (source, policy) => {
  const lines = source.split("\n");
  const markers = lines.map((line) => line.replace(/\r$/, ""));
  const index = (name, edge) => {
    const marker = `<!-- ${name}:${edge} -->`;
    const first = markers.indexOf(marker);
    if (first < 0 || first !== markers.lastIndexOf(marker)) throw new Error(`Expected one standalone marker: ${marker}`);
    return first;
  };
  const blocks = [["ui-rules", guidance]];
  if (policy !== undefined) blocks.push(["eligibility", policy]);
  const ranges = blocks.map(([name, body]) => ({
    start: index(name, "start"), end: index(name, "end"), body,
  })).sort((a, b) => b.start - a.start);
  let limit = lines.length;
  for (const { start, end, body } of ranges) {
    if (start >= end || end >= limit) throw new Error("Reversed or overlapping guide markers");
    const cr = lines[start].endsWith("\r") ? "\r" : "";
    lines.splice(start + 1, end - start - 1, ...body.split("\n").map((line) => line + cr));
    limit = start;
  }
  return lines.join("\n");
};
